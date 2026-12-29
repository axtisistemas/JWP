<?php
// JW Programas — API (JSON). Cada petición: POST {action, ...}
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/update.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const COOKIE = 'jwprog';
const SESSION_DAYS = 60;
// Áreas que se pueden permitir a un encargado, y qué registros edita cada una
const PERMS = ['per', 'mid', 'wkd', 'dut', 'svc', 'cln'];
const KINDS = ['per' => ['per'], 'grp' => ['per'], 'mid' => ['mid'], 'wkd' => ['wkd'], 'talk' => ['wkd'], 'dut' => ['dut'],
               'svc' => ['svc'], 'cln' => ['cln'], 'wk' => ['mid', 'wkd'], 'avi' => PERMS, 'cfg' => []];

function out($d, int $code = 200): never { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail(string $m, int $code = 400): never { out(['error' => $m], $code); }
function perms(array $u): array { return array_values(array_intersect(PERMS, explode(',', (string) $u['perms']))); }
function can(array $u, string $kind): bool {
    if ($u['is_admin']) return isset(KINDS[$kind]);
    return isset(KINDS[$kind]) && (bool) array_intersect(KINDS[$kind], perms($u));
}
function public_user(array $u): array {
    return ['id' => (int) $u['id'], 'username' => $u['username'], 'name' => $u['name'], 'admin' => (bool) $u['is_admin'], 'perms' => perms($u), 'active' => (bool) $u['active']];
}
function is_https(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}
function put_cookie(string $v, int $exp): void {
    setcookie(COOKIE, $v, ['expires' => $exp, 'path' => rtrim(dirname($_SERVER['SCRIPT_NAME']), '/\\') . '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Strict']);
}
function auth(bool $need = true): ?array {
    $t = (string) ($_COOKIE[COOKIE] ?? '');
    if ($t !== '') {
        $st = db()->prepare('SELECT u.*, s.id sid, s.last_used FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND u.active=1 AND s.last_used>?');
        $st->execute([hash('sha256', $t), now_ms() - SESSION_DAYS * 86400000]);
        if ($u = $st->fetch()) {
            if ($u['last_used'] < now_ms() - 3600000) {
                db()->prepare('UPDATE sessions SET last_used=? WHERE id=?')->execute([now_ms(), $u['sid']]);
                put_cookie($t, time() + SESSION_DAYS * 86400);
            }
            return $u;
        }
    }
    if ($need) fail('Inicia sesión', 401);
    return null;
}
function admin(): array { $u = auth(); if (!$u['is_admin']) fail('Solo un administrador puede hacer esto', 403); return $u; }
function next_rev(): int { // dentro de una transacción: bloquea el contador
    db()->exec("UPDATE meta SET v=v+1 WHERE k='rev'");
    return (int) db()->query("SELECT v FROM meta WHERE k='rev'")->fetchColumn();
}
function row_out(array $r, array $u): array {
    $d = $r['deleted'] ? null : json_decode($r['data'], true);
    // Las notas personales solo las ve quien administra Personas
    if ($d !== null && $r['kind'] === 'per' && !can($u, 'per')) unset($d['notes']);
    return ['kind' => $r['kind'], 'id' => $r['id'], 'data' => $d, 'rev' => (int) $r['rev']];
}
function clean_user(array $in, bool $new): array {
    $n = strtolower(trim((string) ($in['username'] ?? '')));
    if (!preg_match('/^[a-z0-9._-]{3,60}$/', $n)) fail('El usuario debe tener de 3 a 60 caracteres: letras sin acento, números, punto o guion');
    $p = (string) ($in['password'] ?? '');
    if (($new || $p !== '') && strlen($p) < 8) fail('La contraseña debe tener al menos 8 caracteres');
    $perms = implode(',', array_intersect(PERMS, (array) ($in['perms'] ?? [])));
    return [$n, mb_substr(trim((string) ($in['name'] ?? '')) ?: $n, 0, 120), $p, empty($in['admin']) ? 0 : 1, $perms];
}
function store(string $kind, string $id, $data, int $uid): int {
    $rev = next_rev();
    db()->prepare('REPLACE INTO docs (kind,id,data,deleted,rev,user_id,updated) VALUES (?,?,?,?,?,?,?)')
        ->execute([$kind, $id, $data === null ? '{}' : json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $data === null ? 1 : 0, $rev, $uid, now_ms()]);
    return $rev;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Método no permitido', 405);
// Encabezado propio: impide que otra página web envíe peticiones a nombre del usuario
if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'jwprog') fail('Petición no válida', 403);
$in = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($in)) fail('Petición no válida');

try {
migrate();
switch ($in['action'] ?? '') {

case 'boot': {
    if (!(int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn()) out(['install' => true]);
    $u = auth(false);
    out(['user' => $u ? public_user($u) : null, 'version' => local_version()]);
}
case 'login': {
    $n = strtolower(trim((string) ($in['username'] ?? '')));
    $st = db()->prepare('SELECT * FROM users WHERE username=?'); $st->execute([$n]); $u = $st->fetch();
    if ($u && $u['fail_until'] > now_ms()) fail('Demasiados intentos. Espera unos minutos y vuelve a probar.', 429);
    $ok = password_verify((string) ($in['password'] ?? ''), $u ? $u['pass_hash'] : '$2y$10$abcdefghijklmnopqrstuuW5n6pQ0m1v8o3p9x7y5z1a2b3c4d5e6');
    if (!$u || !$ok || !$u['active']) {
        if ($u) {
            $f = (int) $u['fail_count'] + 1;
            db()->prepare('UPDATE users SET fail_count=?, fail_until=? WHERE id=?')->execute([$f >= 6 ? 0 : $f, $f >= 6 ? now_ms() + 600000 : 0, $u['id']]);
        }
        fail('Usuario o contraseña incorrectos', 401);
    }
    db()->prepare('UPDATE users SET fail_count=0, fail_until=0 WHERE id=?')->execute([$u['id']]);
    db()->prepare('DELETE FROM sessions WHERE last_used<?')->execute([now_ms() - SESSION_DAYS * 86400000]);
    $t = bin2hex(random_bytes(32));
    db()->prepare('INSERT INTO sessions (user_id,token_hash,created,last_used) VALUES (?,?,?,?)')->execute([$u['id'], hash('sha256', $t), now_ms(), now_ms()]);
    put_cookie($t, time() + SESSION_DAYS * 86400);
    out(['user' => public_user($u), 'version' => local_version()]);
}
case 'logout': {
    $u = auth();
    db()->prepare('DELETE FROM sessions WHERE id=?')->execute([$u['sid']]); put_cookie('', 1);
    out(['ok' => true]);
}
case 'password': {
    $u = auth();
    if (!password_verify((string) ($in['old'] ?? ''), $u['pass_hash'])) fail('La contraseña actual no es correcta');
    if (strlen((string) ($in['new'] ?? '')) < 8) fail('La contraseña nueva debe tener al menos 8 caracteres');
    db()->prepare('UPDATE users SET pass_hash=? WHERE id=?')->execute([password_hash((string) $in['new'], PASSWORD_DEFAULT), $u['id']]);
    db()->prepare('DELETE FROM sessions WHERE user_id=? AND id<>?')->execute([$u['id'], $u['sid']]);
    out(['ok' => true]);
}

// ---------- Datos ----------
case 'sync': {
    $u = auth(); $since = (int) ($in['since'] ?? 0);
    $st = db()->prepare('SELECT * FROM docs WHERE rev>?' . ($since ? '' : ' AND deleted=0') . ' ORDER BY rev'); $st->execute([$since]);
    $rows = $st->fetchAll();
    $rev = $rows ? (int) end($rows)['rev'] : $since;
    out(['rev' => $rev, 'docs' => array_map(fn($r) => row_out($r, $u), $rows), 'user' => public_user($u)]);
}
case 'save': { // items: [{kind,id,data|null,base}] — se guardan todos o ninguno
    $u = auth(); $items = $in['items'] ?? null;
    if (!is_array($items) || !$items || count($items) > 2000) fail('Petición no válida');
    $pdo = db(); $pdo->beginTransaction();
    $pdo->query("SELECT v FROM meta WHERE k='rev' FOR UPDATE")->fetchColumn();
    $get = $pdo->prepare('SELECT * FROM docs WHERE kind=? AND id=?'); $res = []; $stale = [];
    foreach ($items as $it) {
        $k = (string) ($it['kind'] ?? ''); $id = (string) ($it['id'] ?? ''); $data = $it['data'] ?? null;
        if (!can($u, $k)) fail('No tienes permiso para cambiar esta área', 403);
        if (!preg_match('/^[A-Za-z0-9_-]{1,40}$/', $id) || ($data !== null && !is_array($data))) fail('Datos no válidos');
        if (strlen((string) json_encode($data)) > 200000) fail('El registro es demasiado grande');
        $get->execute([$k, $id]); $cur = $get->fetch();
        if ((int) ($cur['rev'] ?? 0) !== (int) ($it['base'] ?? 0) && !($cur && $cur['deleted'] && empty($it['base']))) { $stale[] = row_out($cur ?: ['kind' => $k, 'id' => $id, 'deleted' => 1, 'data' => '{}', 'rev' => 0], $u); continue; }
        if (!$stale) $res[] = ['kind' => $k, 'id' => $id, 'rev' => store($k, $id, $data, (int) $u['id'])];
    }
    if ($stale) { $pdo->rollBack(); out(['stale' => $stale], 409); }
    $log = $pdo->prepare('INSERT INTO activity (user_id,kind,doc_id,at) VALUES (?,?,?,?)');
    foreach (count($res) > 20 ? array_slice($res, 0, 1) : $res as $r) $log->execute([$u['id'], $r['kind'], count($res) > 20 ? '*' . count($res) : $r['id'], now_ms()]);
    $pdo->commit();
    out(['saved' => $res]);
}
case 'activity': {
    admin();
    db()->prepare('DELETE FROM activity WHERE at<?')->execute([now_ms() - 180 * 86400000]);
    out(['items' => db()->query('SELECT a.kind, a.doc_id id, a.at, COALESCE(u.name, "Usuario eliminado") name FROM activity a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 60')->fetchAll()]);
}
case 'backup': {
    $u = admin();
    out(['app' => 'jw-programas', 'version' => local_version(), 'at' => date('c'),
         'docs' => array_map(fn($r) => ['kind' => $r['kind'], 'id' => $r['id'], 'data' => json_decode($r['data'], true)], db()->query('SELECT * FROM docs WHERE deleted=0')->fetchAll())]);
}
case 'restore': { // reemplaza todo el contenido por el del respaldo
    $u = admin(); $docs = $in['docs'] ?? null;
    if (!is_array($docs) || !$docs) fail('El archivo no es un respaldo de JW Programas');
    foreach ($docs as $d) if (!isset(KINDS[$d['kind'] ?? '']) || !preg_match('/^[A-Za-z0-9_-]{1,40}$/', (string) ($d['id'] ?? '')) || !is_array($d['data'] ?? null)) fail('El respaldo tiene datos no válidos; no se cambió nada');
    $pdo = db(); $pdo->beginTransaction();
    $keep = []; foreach ($docs as $d) $keep[$d['kind'] . '/' . $d['id']] = 1;
    foreach ($pdo->query('SELECT kind,id FROM docs WHERE deleted=0')->fetchAll() as $r) if (!isset($keep[$r['kind'] . '/' . $r['id']])) store($r['kind'], $r['id'], null, (int) $u['id']);
    foreach ($docs as $d) store($d['kind'], (string) $d['id'], $d['data'], (int) $u['id']);
    $pdo->commit();
    out(['ok' => true, 'n' => count($docs)]);
}

// ---------- Usuarios ----------
case 'users': { admin(); out(['users' => array_map('public_user', db()->query('SELECT * FROM users ORDER BY name')->fetchAll())]); }
case 'user_save': {
    $me = admin(); $id = (int) ($in['id'] ?? 0); [$n, $name, $p, $adm, $perms] = clean_user($in, !$id);
    $st = db()->prepare('SELECT id FROM users WHERE username=? AND id<>?'); $st->execute([$n, $id]);
    if ($st->fetch()) fail('Ese usuario ya existe');
    if (!$id) {
        db()->prepare('INSERT INTO users (username,name,pass_hash,is_admin,perms,active,created) VALUES (?,?,?,?,?,1,?)')->execute([$n, $name, password_hash($p, PASSWORD_DEFAULT), $adm, $perms, now_ms()]);
        out(['ok' => true]);
    }
    $active = empty($in['active']) ? 0 : 1;
    if ($id === (int) $me['id'] && (!$adm || !$active)) fail('No puedes quitarte a ti mismo el acceso de administrador');
    db()->prepare('UPDATE users SET username=?, name=?, is_admin=?, perms=?, active=? WHERE id=?')->execute([$n, $name, $adm, $perms, $active, $id]);
    if ($p !== '') db()->prepare('UPDATE users SET pass_hash=?, fail_until=0 WHERE id=?')->execute([password_hash($p, PASSWORD_DEFAULT), $id]);
    if (!$active || $p !== '') db()->prepare('DELETE FROM sessions WHERE user_id=? AND id<>?')->execute([$id, $me['sid']]);
    out(['ok' => true]);
}
case 'user_delete': {
    $me = admin(); $id = (int) ($in['id'] ?? 0);
    if ($id === (int) $me['id']) fail('No puedes eliminar tu propio usuario');
    db()->prepare('DELETE FROM sessions WHERE user_id=?')->execute([$id]);
    db()->prepare('DELETE FROM users WHERE id=?')->execute([$id]);
    out(['ok' => true]);
}

// ---------- Actualizaciones desde GitHub ----------
case 'upd_get': { admin(); $c = upd_config(); out(['mode' => $c['mode'], 'repo' => $c['repo'], 'branch' => $c['branch'], 'has_token' => $c['token'] !== '', 'current' => local_version(), 'cap' => upd_capabilities(), 'has_backup' => (string) setting('upd_backup', '') !== '']); }
case 'upd_set': {
    admin();
    if (isset($in['mode'])) { if (!in_array($in['mode'], ['auto', 'ask', 'manual'], true)) fail('Modo no válido'); setting_set('upd_mode', $in['mode']); }
    if (isset($in['repo'])) { $r = trim((string) $in['repo']); if (!preg_match('#^[\w.-]+/[\w.-]+$#', $r)) fail('Escribe el repositorio como usuario/nombre'); setting_set('upd_repo', $r); }
    if (isset($in['branch'])) { $b = trim((string) $in['branch']); if (!preg_match('#^[\w./-]{1,100}$#', $b)) fail('Rama no válida'); setting_set('upd_branch', $b); }
    if (!empty($in['token'])) setting_set('upd_token', mb_substr(trim((string) $in['token']), 0, 300));
    setting_set('upd_last', null);
    out(['ok' => true]);
}
case 'upd_check': { admin(); out(upd_check(!empty($in['force'])) + ['mode' => upd_config()['mode']]); }
case 'upd_install': { admin(); @set_time_limit(180); out(upd_install()); }
case 'upd_rollback': { admin(); out(upd_rollback()); }
default: fail('Acción desconocida', 404);
}
} catch (PDOException $e) {
    error_log('JW Programas: ' . $e->getMessage());
    fail('No se pudo usar la base de datos. Revisa config.php y que el servidor de base de datos esté activo.', 500);
} catch (RuntimeException $e) { fail($e->getMessage()); }
