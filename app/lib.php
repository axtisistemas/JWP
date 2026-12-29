<?php
// Funciones compartidas por api.php e install.php
declare(strict_types=1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'lib.php') { http_response_code(403); exit; }

function cfg(): array {
    // Usa config.php si existe; si no (por ejemplo en Docker), toma los datos de variables de entorno.
    static $c = null;
    if ($c === null) {
        if (is_file(__DIR__ . '/config.php')) $c = require __DIR__ . '/config.php';
        else $c = ['db_host' => getenv('DB_HOST') ?: 'localhost', 'db_name' => getenv('DB_NAME') ?: 'jwprogramas',
                   'db_user' => getenv('DB_USER') ?: 'jwprogramas', 'db_pass' => getenv('DB_PASS') ?: ''];
        if (getenv('DB_PORT')) $c['db_port'] = getenv('DB_PORT');
    }
    return $c;
}
function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = cfg();
    $pdo = new PDO("mysql:host={$c['db_host']}" . (!empty($c['db_port']) ? ";port={$c['db_port']}" : '') . ";dbname={$c['db_name']};charset=utf8mb4", $c['db_user'], $c['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

// La base de datos se actualiza sola: para una versión futura, agrega un paso y sube SCHEMA_VERSION.
const SCHEMA_VERSION = 1;
function migrate(): void {
    $v = 0;
    try { $v = (int) db()->query("SELECT v FROM meta WHERE k='schema'")->fetchColumn(); } catch (Throwable $e) { $v = 0; }
    if ($v >= SCHEMA_VERSION) return;
    $t = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    if ($v < 1) {
        db()->exec("CREATE TABLE IF NOT EXISTS meta (k VARCHAR(40) PRIMARY KEY, v VARCHAR(200) NOT NULL) $t");
        db()->exec("CREATE TABLE IF NOT EXISTS settings (k VARCHAR(60) PRIMARY KEY, v MEDIUMTEXT NOT NULL) $t");
        db()->exec("CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(60) NOT NULL UNIQUE, name VARCHAR(120) NOT NULL DEFAULT '',
            pass_hash VARCHAR(255) NOT NULL, is_admin TINYINT NOT NULL DEFAULT 0, perms VARCHAR(120) NOT NULL DEFAULT '',
            active TINYINT NOT NULL DEFAULT 1, fail_count INT NOT NULL DEFAULT 0, fail_until BIGINT NOT NULL DEFAULT 0, created BIGINT NOT NULL) $t");
        db()->exec("CREATE TABLE IF NOT EXISTS sessions (
            id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, token_hash CHAR(64) NOT NULL UNIQUE,
            created BIGINT NOT NULL, last_used BIGINT NOT NULL, INDEX (user_id)) $t");
        // Todo lo que se programa vive aquí, un registro por área y semana (rev = número de cambio)
        db()->exec("CREATE TABLE IF NOT EXISTS docs (
            kind VARCHAR(10) NOT NULL, id VARCHAR(40) NOT NULL, data MEDIUMTEXT NOT NULL, deleted TINYINT NOT NULL DEFAULT 0,
            rev BIGINT NOT NULL, user_id INT NOT NULL DEFAULT 0, updated BIGINT NOT NULL, PRIMARY KEY (kind,id), INDEX (rev)) $t");
        db()->exec("CREATE TABLE IF NOT EXISTS activity (
            id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, kind VARCHAR(10) NOT NULL, doc_id VARCHAR(40) NOT NULL,
            at BIGINT NOT NULL, INDEX (at)) $t");
        db()->exec("INSERT IGNORE INTO meta (k,v) VALUES ('rev','0')");
    }
    db()->prepare("REPLACE INTO meta (k,v) VALUES ('schema', ?)")->execute([(string) SCHEMA_VERSION]);
}
function now_ms(): int { return (int) floor(microtime(true) * 1000); }
