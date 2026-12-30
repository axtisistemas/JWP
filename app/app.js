'use strict';
// ============================================================
//  JW Programas — interfaz
//  Datos: S.srv = lo confirmado por el servidor; S.docs = eso + cambios pendientes de guardar.
// ============================================================
const APP_V = '0.5.2';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const cmp = (a, b) => a.localeCompare(b, 'es');
const S = { user: null, srv: {}, docs: {}, rev: 0, pend: [], ver: 0, view: 'semana', week: '', strip: '', q: '', filt: 'todos', tab: '', print: 'mid', nweeks: 4, offline: false };

// ---------- Fechas (texto AAAA-MM-DD) ----------
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const pd = s => new Date(s + 'T00:00:00Z'), fd = d => d.toISOString().slice(0, 10);
const add = (s, n) => { const d = pd(s); d.setUTCDate(d.getUTCDate() + n); return fd(d); };
const today = () => { const d = new Date(); return fd(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); };
const monday = s => add(s, -((pd(s).getUTCDay() + 6) % 7));
const days = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const dm = s => pd(s).getUTCDate() + ' ' + MESES[pd(s).getUTCMonth()].slice(0, 3);
const dlong = s => DIAS[(pd(s).getUTCDay() + 6) % 7] + ' ' + pd(s).getUTCDate() + ' de ' + MESES[pd(s).getUTCMonth()];
function wlabel(w, year) {
  const a = pd(w), b = pd(add(w, 6)), m = d => MESES[d.getUTCMonth()], y = year ? ' de ' + b.getUTCFullYear() : '';
  return (a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()}–${b.getUTCDate()} de ${m(b)}` : `${a.getUTCDate()} de ${m(a)} – ${b.getUTCDate()} de ${m(b)}`) + y;
}
const clock = (t, min) => { const [a, b] = t.split(':').map(Number), x = a * 60 + b + min; return (Math.floor(x / 60) % 24) + ':' + String(x % 60).padStart(2, '0'); };

// ---------- Catálogos ----------
const AREAS = { mid: 'Entre semana', wkd: 'Fin de semana', dut: 'Tareas', svc: 'Predicación', cln: 'Limpieza y mantenimiento' };
const PERMS = { per: 'Personas y grupos', ...AREAS };
const PT = { // partes de la reunión de entre semana
  ttalk: ['T', 'Discurso', 10], gems: ['T', 'Busquemos perlas escondidas', 10], br: ['T', 'Lectura de la Biblia', 4],
  ic: ['M', 'Empiece conversaciones', 3], rv: ['M', 'Haga revisitas', 4], bs: ['M', 'Haga discípulos', 5], ex: ['M', 'Explique sus creencias', 4], st: ['M', 'Discurso', 5],
  liv: ['V', 'Nuestra vida cristiana', 15], cbs: ['V', 'Estudio bíblico de la congregación', 30] };
const SECS = { T: ['Tesoros de la Biblia', 't'], M: ['Seamos mejores maestros', 'm'], V: ['Nuestra vida cristiana', 'v'] };
const QUAL = { // [nombre, área]
  chair: ['Presidente', 'mid'], auxc: ['Consejero auxiliar', 'mid'], pray: ['Oraciones', 'mid'],
  ttalk: ['Discurso de Tesoros', 'mid'], gems: ['Perlas escondidas', 'mid'], br: ['Lectura de la Biblia', 'mid'],
  ic: ['Empiece conversaciones', 'mid'], rv: ['Haga revisitas', 'mid'], bs: ['Haga discípulos', 'mid'],
  ex: ['Explique sus creencias', 'mid'], st: ['Discurso de estudiante', 'mid'], as: ['Ayudante', 'mid'],
  liv: ['Partes de Vida cristiana', 'mid'], cbs: ['Conductor del estudio', 'mid'], cbsr: ['Lector del estudio', 'mid'],
  wchair: ['Presidente', 'wkd'], talk: ['Discurso público (local)', 'wkd'], out: ['Discurso público (sale)', 'wkd'],
  wtc: ['Conductor de La Atalaya', 'wkd'], wtr: ['Lector de La Atalaya', 'wkd'], hosp: ['Hospitalidad', 'wkd'],
  svc: ['Dirigir salida al servicio', 'svc'], mnt: ['Mantenimiento', 'cln'] };
const PRIV = { a: 'Anciano', s: 'Siervo ministerial', p: 'Publicador', n: 'Publicador no bautizado', e: 'Estudiante' };
const WTYPE = { '': 'Normal', co: 'Visita del superintendente', asm: 'Asamblea (sin reuniones)', mem: 'Conmemoración' };
const DEF = { cong: '', midDay: 3, midTime: '19:30', wkdDay: 6, wkdTime: '10:00', aux: false, co: '', dutyWeek: false, hospBy: 'p', hospLocal: true,
  duties: [{ id: 'aco', name: 'Acomodador', n: 2 }, { id: 'ent', name: 'Entrada', n: 1 }, { id: 'aud', name: 'Audio', n: 1 }, { id: 'vid', name: 'Video', n: 1 }, { id: 'pla', name: 'Plataforma', n: 1 }, { id: 'mic', name: 'Micrófono', n: 2 }],
  svc: [{ id: 's1', day: 5, time: '09:30', place: 'Salón del Reino' }], tasks: [] };
const cfg = () => ({ ...DEF, ...(D('cfg', 'main') || {}) });
const qualName = q => q.startsWith('d-') ? (cfg().duties.find(d => 'd-' + d.id === q)?.name || 'Tarea') : QUAL[q]?.[0] || q;

const IC = { pendientes: 'M9 6h11M9 12h11M9 18h11M3.5 6l1 1 2-2M3.5 12l1 1 2-2M4 18h1.5', mas: 'M5 12h.01M12 12h.01M19 12h.01', semana: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', personas: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 0 1 0 7M18 14c3 1 4 4 4 7', avisos: 'M4 5h16v11H9l-5 4z', discursos: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4', imprimir: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z', ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6', ojo: 'M12 3l9 16H3zM12 10v4M12 16.5v.5', izq: 'M15 5l-7 7 7 7', der: 'M9 5l7 7-7 7' };
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;

// ---------- Servidor ----------
async function api(action, p = {}) {
  if (window.JWP_DEMO) return window.JWP_DEMO(action, clone(p));
  let r, j;
  try {
    r = await fetch('api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'jwprog' }, body: JSON.stringify({ action, ...p }) });
    j = await r.json();
  } catch (e) { const x = new Error('Sin conexión con el servidor'); x.net = true; throw x; }
  if (!r.ok) { const x = new Error(j.error || 'No se pudo completar'); x.code = r.status; x.data = j; throw x; }
  return j;
}
const D = (k, id) => S.docs[k]?.[id] || null;
const all = k => Object.entries(S.docs[k] || {}).map(([id, d]) => ({ id, ...d }));
const srvData = (k, id) => S.srv[k + '/' + id]?.data || null;
function rebuild() { // vista = servidor + cambios pendientes
  const o = {};
  for (const key in S.srv) { const e = S.srv[key], i = key.indexOf('/'); if (e.data) (o[key.slice(0, i)] ??= {})[key.slice(i + 1)] = e.data; }
  for (const b of S.pend) for (const it of b.items) { const c = (o[it.kind] ??= {}), r = it.fn(clone(c[it.id] || blank(it.kind, it.id))); if (r) c[it.id] = r; else delete c[it.id]; }
  S.docs = o; S.ver++;
}
function take(docs) { for (const d of docs) S.srv[d.kind + '/' + d.id] = { data: d.data, rev: d.rev }; }
// items: [{kind,id,fn}] ; fn recibe una copia del registro y devuelve el nuevo (o null para borrarlo)
function mut(items) { S.pend.push({ items }); rebuild(); render(); flush(); }
let busy = false;
async function flush() {
  if (busy) return; busy = true;
  while (S.pend.length) {
    const b = S.pend[0], tmp = {};
    for (const it of b.items) { const k = it.kind + '/' + it.id; tmp[k] = it.fn(clone(tmp[k] || srvData(it.kind, it.id) || blank(it.kind, it.id))); }
    const items = Object.keys(tmp).map(k => { const i = k.indexOf('/'); return { kind: k.slice(0, i), id: k.slice(i + 1), data: tmp[k], base: S.srv[k]?.rev || 0 }; });
    try {
      const r = await api('save', { items });
      for (const s of r.saved) S.srv[s.kind + '/' + s.id] = { data: tmp[s.kind + '/' + s.id], rev: s.rev };
      S.pend.shift(); if (S.offline) { S.offline = false; toast('Conexión recuperada. Todo quedó guardado.'); }
    } catch (e) {
      if (e.code === 409) { take(e.data.stale); rebuild(); continue; }          // otro encargado cambió lo mismo: se aplica sobre lo nuevo
      if (e.net || e.code >= 500) { if (!S.offline) { S.offline = true; toast('Sin conexión. Tus cambios se guardarán al volver; no cierres esta página.'); } busy = false; setTimeout(flush, 5000); return; }
      S.pend.shift(); rebuild(); render(); toast(e.message);
      if (e.code === 401) { S.user = null; S.pend = []; render(); }
    }
  }
  busy = false; rebuild();
}
async function sync(quiet) {
  if (!S.user || busy || S.pend.length) return;
  try {
    const r = await api('sync', { since: S.rev });
    const perm = JSON.stringify(S.user) !== JSON.stringify(r.user); S.user = r.user; S.rev = r.rev;
    const nue = r.docs.filter(d => (S.srv[d.kind + '/' + d.id]?.rev || 0) < d.rev);
    if (nue.length || perm) { take(nue); rebuild(); if (!quiet || !($('.panel') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))) render(); }
  } catch (e) { if (e.code === 401) { S.user = null; render(); } else if (!quiet) toast(e.message); }
}
const can = k => !!S.user && (S.user.admin || S.user.perms.includes(k));

// ---------- Semanas, reuniones y espacios ----------
function blank(kind, id) {
  if (kind === 'mid') return { songs: ['', '', ''], reading: '', parts: ['ttalk', 'gems', 'br', 'ic', 'rv', 'bs', 'liv', 'cbs'].map((t, i) => ({ id: 'b' + i, t, title: PT[t][1], min: PT[t][2] })) };
  if (kind === 'svc') return { items: cfg().svc.map(s => ({ ...s })) };
  if (kind === 'cln') return { g: [], tasks: cfg().tasks.map((t, i) => ({ id: 'k' + i, title: t })) };
  return {};
}
const W = (k, w) => D(k, w) || blank(k, w);
function meets(w, mt) { const k = D('wk', w) || {}; if (k.type === 'asm') return false; return k[mt + 'Day'] !== 'no'; }
function mdate(w, mt) { const k = D('wk', w) || {}, v = k[mt + 'Day']; return add(w, v === undefined || v === '' || v === 'no' ? +cfg()[mt + 'Day'] : +v); }
// Hospitalidad: personas o grupos según Ajustes; lo ya asignado de la otra forma se respeta hasta que se quite
const hospG = w => { const d = D('wkd', w) || {}; return d.hospg?.length ? true : d.hosp ? false : cfg().hospBy === 'g'; };
const hasHosp = w => !isCO(w) && (D('wkd', w)?.mode === 'v' || cfg().hospLocal); // con orador local, según Ajustes
const gnames = L => (L || []).map(g => D('grp', g)?.name).filter(Boolean).join(', ');
const coName = () => cfg().co || 'Superintendente de circuito';
const outDate = (w, o) => o.day === undefined || o.day === '' ? mdate(w, 'wkd') : add(w, +o.day);
// Datos que faltan para dar por completo un discurso (el teléfono es opcional)
const TST = { '': 'Disponible', pau: 'Pausado', can: 'Cancelado' };
const talkOff = (no, date) => { const t = D('talk', no); return !t?.st || (t.st === 'pau' && ((t.until && date > t.until) || (t.from && date < t.from))) ? '' : TST[t.st].toLowerCase(); }; // la pausa solo cuenta entre sus fechas
const dy = d => dm(d) + ' ' + d.slice(0, 4), prange = t => t.from && t.until ? `del ${dy(t.from)} al ${dy(t.until)}` : t.from ? 'desde el ' + dy(t.from) : t.until ? 'hasta el ' + dy(t.until) : '';
const talkFix = (no, date) => { const x = no && date >= monday(today()) && talkOff(no, date); return x && `cambiar el bosquejo ${no} (${x})`; };
const talkRev = no => D('talk', no)?.rev ? 'usar la versión revisada ' + D('talk', no).rev : '';
const talkMiss = (d, w) => [d.mode === 'v' && !d.vname && 'nombre del visitante', d.mode === 'v' && !d.vcong && 'congregación', !d.no && !d.title && 'bosquejo', talkFix(d.no, mdate(w, 'wkd'))].filter(Boolean);
const noDay = o => o.day === undefined || o.day === '';
const outMiss = (o, w) => [!o.cong && 'congregación', noDay(o) && 'día', !o.time && 'hora', !o.no && 'número de bosquejo', talkFix(o.no, outDate(w, o))].filter(Boolean);
const isCO = w => D('wk', w)?.type === 'co';
function getP(d, p) { const [a, b, c] = p.split('/'), L = { p: 'parts', i: 'items', t: 'tasks', o: 'out' }[a]; if (c) return (L ? d[L]?.find(x => x.id === b) : d[a]?.[b])?.[c]; return b ? d[a]?.[b] : d[a]; }
function setP(d, p, v) {
  const [a, b, c] = p.split('/'), L = { p: 'parts', i: 'items', t: 'tasks', o: 'out' }[a]; let o, k;
  if (c) { o = d[L]?.find(x => x.id === b); k = c; } else if (b) { o = d[a] ??= {}; k = b; } else { o = d; k = a; }
  if (o) { if (v) o[k] = v; else delete o[k]; } return d;
}
function slots(w) { // todos los espacios de una semana: {kind,path,label,q,date,mt,pid}
  const c = cfg(), out = [], put = (kind, path, label, q, mt, date, doc) => out.push({ kind, id: w, path, label, q, mt, date, pid: getP(doc, path) || '' });
  if (meets(w, 'mid')) {
    const d = W('mid', w), dt = mdate(w, 'mid'), P = (p, l, q) => put('mid', p, l, q, 'mid', dt, d);
    P('chair', 'Presidente', 'chair'); if (c.aux) P('auxc', 'Consejero, sala auxiliar', 'auxc'); P('pray1', 'Oración inicial', 'pray');
    for (const x of d.parts) {
      if (x.t === 'cbs') { if (!isCO(w)) { P(`p/${x.id}/a`, 'Conductor del estudio', 'cbs'); P(`p/${x.id}/b`, 'Lector del estudio', 'cbsr'); } continue; }
      const M = PT[x.t][0] === 'M', two = M && x.t !== 'st' && !x.solo;
      P(`p/${x.id}/a`, x.title || PT[x.t][1], x.t); if (x.t === 'ex' && x.solo) out[out.length - 1].men = true; if (two) P(`p/${x.id}/b`, 'Ayudante: ' + (x.title || PT[x.t][1]), 'as');
      if (c.aux && (M || x.t === 'br')) { P(`p/${x.id}/a2`, (x.title || PT[x.t][1]) + ' (sala auxiliar)', x.t); if (x.t === 'ex' && x.solo) out[out.length - 1].men = true; if (two) P(`p/${x.id}/b2`, 'Ayudante, sala auxiliar', 'as'); }
    }
    P('pray2', 'Oración final', 'pray');
  }
  if (meets(w, 'wkd')) {
    const d = W('wkd', w), dt = mdate(w, 'wkd'), P = (p, l, q) => put('wkd', p, l, q, 'wkd', dt, d);
    P('chair', 'Presidente', 'wchair'); if (d.mode !== 'v' && !isCO(w)) P('speaker', 'Discurso público', 'talk');
    P('wtc', 'Conductor de La Atalaya', 'wtc'); if (!isCO(w)) P('wtr', 'Lector de La Atalaya', 'wtr'); P('pray2', 'Oración final', 'pray'); if (isCO(w) && !d.pray2) out[out.length - 1].def = coName(); // en la visita ora el superintendente, salvo que se elija a otro
    if (hasHosp(w) && !hospG(w)) P('hosp', 'Hospitalidad', 'hosp');
    for (const o of d.out || []) put('wkd', `o/${o.id}/who`, 'Discurso en ' + (o.cong || 'otra congregación'), 'out', 'wkd', outDate(w, o), d);
  }
  const du = W('dut', w);
  for (const m of c.dutyWeek ? ['w'] : ['mid', 'wkd']) {
    if (m === 'w' ? !meets(w, 'mid') && !meets(w, 'wkd') : !meets(w, m)) continue;
    for (const t of c.duties) for (let i = 0; i < t.n; i++) put('dut', `${m}/${t.id}${i}`, t.name + (t.n > 1 ? ' ' + (i + 1) : ''), 'd-' + t.id, m, mdate(w, m === 'w' ? (meets(w, 'mid') ? 'mid' : 'wkd') : m), du);
  }
  const sv = W('svc', w); for (const i of sv.items || []) put('svc', `i/${i.id}/cond`, 'Salida al servicio', 'svc', '', add(w, +i.day), sv);
  const cl = W('cln', w); for (const t of cl.tasks || []) put('cln', `t/${t.id}/who`, t.title || 'Mantenimiento', 'mnt', '', w, cl);
  return out;
}
function progress(w) { // [llenos, total] por área
  const r = {}; for (const k in AREAS) r[k] = [0, 0];
  for (const s of slots(w)) { r[s.kind][1]++; if (s.pid || s.def) r[s.kind][0]++; }
  if (meets(w, 'wkd')) for (const o of W('wkd', w).out || []) { r.wkd[1]++; if (!outMiss(o, w).length) r.wkd[0]++; }
  if (meets(w, 'wkd') && !isCO(w)) { const d = W('wkd', w); r.wkd[1]++; if (!talkMiss(d, w).length) r.wkd[0]++; if (hasHosp(w) && hospG(w)) { r.wkd[1]++; if (d.hospg?.length) r.wkd[0]++; } }
  if (all('grp').length) { r.cln[1]++; if (W('cln', w).g?.length) r.cln[0]++; }
  return r;
}
// Historial por persona (se recalcula solo cuando cambian los datos)
let _ix = null, _ixv = -1;
function buildIndex() {
  const ix = {}, ws = new Set(['mid', 'wkd', 'dut', 'svc', 'cln'].flatMap(k => Object.keys(S.docs[k] || {})));
  for (const w of ws) for (const s of slots(w)) if (s.pid) note(ix, s);
  return ix;
}
function note(ix, s) { const L = (ix[s.pid] ??= []), e = { ...s, key: s.kind + '/' + s.id + '/' + s.path }; L.push(e); if (s.mt === 'w' && meets(s.id, 'mid') && meets(s.id, 'wkd')) L.push({ ...e, date: mdate(s.id, 'wkd'), dup: true }); }
const index = () => { if (_ixv !== S.ver) { _ix = buildIndex(); _ixv = S.ver; } return _ix; };
const person = id => D('per', id), pname = id => person(id)?.name || 'Persona eliminada';

function warns(pid, s, ix = index()) { // avisos si se asigna a esta persona en este espacio
  const p = person(pid), r = [], key = s.kind + '/' + s.id + '/' + s.path; if (!p) return ['Ya no está en Personas'];
  if (s.men && p.sex === 'm') r.push('En formato de discurso lo presenta un hermano');
  const ds = s.mt === 'w' ? ['mid', 'wkd'].filter(m => meets(s.id, m)).map(m => mdate(s.id, m)) : [s.date];
  for (const a of p.away || []) if (ds.some(d => d >= a.from && d <= a.to)) r.push(`Fuera del ${dm(a.from)} al ${dm(a.to)}`);
  if (s.mt) { const o = [...new Set((ix[pid] || []).filter(e => e.key !== key && e.mt && ds.includes(e.date)).map(e => e.label))]; if (o.length) r.push('Ya tiene ese día: ' + o.join(', ')); }
  return r;
}
function near(pid, s, ix = index()) { // asignación más cercana del mismo tipo y de cualquier tipo
  const key = s.kind + '/' + s.id + '/' + s.path; let q = null, any = null, n = 0;
  for (const e of ix[pid] || []) { if (e.key === key) continue; const d = days(e.date, s.date); n++; if (any === null || Math.abs(d) < Math.abs(any)) any = d; if (e.q === s.q && (q === null || Math.abs(d) < Math.abs(q))) q = d; }
  return { q, any, n };
}
const ago = d => d === null ? 'Nunca' : Math.abs(d) < 7 ? 'Esta semana' : (d > 0 ? 'hace ' : 'en ') + Math.round(Math.abs(d) / 7) + ' sem';
const score = x => (x.q === null ? 60 : Math.min(60, Math.abs(x.q) / 7)) * 2 + (x.any === null ? 8 : Math.min(8, Math.abs(x.any) / 7)) * 1.5;
const eligible = q => all('per').filter(p => p.active !== false && (p.q || []).includes(q));
const partner = s => /\/b2?$/.test(s.path) && s.q === 'as' ? getP(W('mid', s.id), s.path.replace(/b(2?)$/, 'a$1')) : null; // estudiante de este ayudante
function ranked(s, ix, L) {
  return L.map(p => ({ p, x: near(p.id, s, ix), w: warns(p.id, s, ix) })).sort((a, b) => a.w.length - b.w.length || score(b.x) - score(a.x) || a.x.n - b.x.n || cmp(a.p.name, b.p.name));
}
function assign(list, msg) { // list: [{kind,id,path,pid}]
  const prev = list.map(a => ({ ...a, pid: getP(W(a.kind, a.id), a.path) || '' }));
  mut(list.map(a => ({ kind: a.kind, id: a.id, fn: d => setP(d, a.path, a.pid) })));
  if (msg) toast(msg, 'Deshacer', () => assign(prev));
}
// Grupos ordenados: primero el que lleva más tiempo sin esa asignación (mismo orden en la lista y en Completar)
function rankGroups(kind, path, w, picks = []) {
  const near = {}, see = (k, L) => { if (k !== w) for (const g of L || []) { const d = days(k, w); if (near[g] === undefined || Math.abs(d) < Math.abs(near[g])) near[g] = d; } };
  for (const [k, d] of Object.entries(S.docs[kind] || {})) see(k, d[path]);
  for (const p of picks) if (p.kind === kind && p.path === path) see(p.id, p.pid);
  return all('grp').map(g => ({ g, d: near[g.id] ?? null })).sort((a, b) => (b.d === null ? 1e9 : Math.abs(b.d)) - (a.d === null ? 1e9 : Math.abs(a.d)) || cmp(a.g.name, b.g.name));
}
function autofill(weeks, kinds) {
  const ix = buildIndex(), picks = []; let empty = 0, noprog = 0;
  for (const w of weeks) {
    if (kinds.includes('mid') && meets(w, 'mid') && !D('mid', w)) noprog++;
    const L = slots(w).filter(s => !s.pid && !s.def && kinds.includes(s.kind) && can(s.kind) && !['talk', 'out'].includes(s.q) && !(s.kind === 'mid' && !D('mid', w)));
    const cnt = {}; for (const s of L) cnt[s.q] ??= eligible(s.q).length;
    // Primero lo que menos personas pueden hacer; los ayudantes después de su estudiante
    L.sort((a, b) => (a.q === 'as') - (b.q === 'as') || cnt[a.q] - cnt[b.q]);
    const got = {};
    for (const s of L) {
      let C = eligible(s.q); const st = s.q === 'as' && (got[s.path.replace(/b(2?)$/, 'a$1')] || partner(s));
      if (st) C = C.filter(p => p.id !== st && p.sex === person(st)?.sex);
      const best = ranked(s, ix, C).find(c => !c.w.length);
      if (!best) { empty++; continue; }
      s.pid = best.p.id; got[s.path] = s.pid; note(ix, s); picks.push({ kind: s.kind, id: s.id, path: s.path, pid: s.pid });
    }
    const turn = (kind, path) => { const x = rankGroups(kind, path, w, picks)[0]; if (x) picks.push({ kind, id: w, path, pid: [x.g.id] }); };
    if (kinds.includes('cln') && can('cln') && !W('cln', w).g?.length) turn('cln', 'g');
    if (kinds.includes('wkd') && can('wkd') && meets(w, 'wkd') && hasHosp(w) && hospG(w) && !W('wkd', w).hospg?.length) turn('wkd', 'hospg');
  }
  const notes = [empty ? `${empty} quedaron vacíos por falta de personas disponibles` : '', noprog ? `${noprog} semana(s) de entre semana sin programa cargado` : ''].filter(Boolean).join('; ');
  if (!picks.length) return toast(notes ? 'Nada que asignar: ' + notes + '.' : 'No había espacios vacíos.');
  assign(picks, `${picks.length} asignaciones hechas${notes ? '; ' + notes : ''}.`);
}

// ---------- Interfaz base ----------
let tt; function toast(m, b, fn) { const t = $('#toast'); t.innerHTML = `<span>${h(m)}</span>` + (b ? `<button>${h(b)}</button>` : ''); if (b) $('button', t).onclick = () => { t.className = ''; fn(); }; t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => t.className = '', b ? 9000 : 5000); }
let back = null;
function panel(title, sub, body, foot = '', wide = false) {
  $('#toast').className = '';
  if (!$('.panel')) back = document.activeElement?.dataset?.k || null;
  $('#layer').innerHTML = `<div class="veil"><section class="panel ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${h(title)}"><header><div class="grow"><h2>${h(title)}</h2>${sub ? `<p class="mute sm">${h(sub)}</p>` : ''}</div><button class="x" data-a="close" aria-label="Cerrar">×</button></header><div class="body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</section></div>`;
  $('.x').focus({ preventScroll: true });
}
function close() { $('#layer').innerHTML = ''; if (back) { $(`[data-k="${CSS.escape(back)}"]`)?.focus({ preventScroll: true }); back = null; } }
let yes = null; function ask(t, sub, label, fn) { yes = fn; panel(t, '', `<p>${h(sub)}</p>`, `<button class="btn d" data-a="yes">${h(label)}</button><button class="btn" data-a="close">Cancelar</button>`); }
const NAV = [['semana', 'Semana'], ['pendientes', 'Pendientes'], ['personas', 'Personas'], ['avisos', 'Avisos'], ['discursos', 'Discursos'], ['imprimir', 'Imprimir'], ['ajustes', 'Ajustes']];
const opts = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${h(k)}" ${String(v ?? '') === k ? 'selected' : ''}>${h(n)}</option>`).join('');
const fld = (l, n, v, t = 'text', x = '') => `<label class="f"><span>${l}</span><input name="${n}" type="${t}" value="${h(v)}" ${x}></label>`;
const chk = (l, n, v, on) => `<label class="c"><input type="checkbox" name="${n}" value="${h(v)}" ${on ? 'checked' : ''}><span>${h(l)}</span></label>`;

function render() {
  const app = $('#app'), sx = $('.strip')?.scrollLeft;
  if (!S.user) { $('#layer').innerHTML = ''; app.innerHTML = `<div class="login"><form data-f="login"><img src="${window.JWP_ICON || 'icons/icon-192.png'}" alt=""><div><h1>JW Programas</h1><p class="mute">Programación de la congregación</p></div>${fld('Usuario', 'username', '', 'text', 'autocomplete="username" autocapitalize="none" required')}${fld('Contraseña', 'password', '', 'password', 'autocomplete="current-password" required')}<p class="err" role="alert"></p><button class="btn p">Entrar</button></form></div>`; return; }
  const nav = (L = NAV) => L.map(([k, n]) => `<button class="${S.view === k ? 'on' : ''}" data-a="go" data-v="${k}" ${S.view === k ? 'aria-current="page"' : ''}>${ico(k)}<span>${n}</span></button>`).join('');
  app.innerHTML = `<div class="shell"><aside class="side"><div class="brand"><img src="${window.JWP_ICON || 'icons/icon-192.png'}" alt="">JW Programas</div><nav class="nav" aria-label="Principal">${nav()}</nav><div class="who"><b>${h(S.user.name)}</b>${S.user.admin ? 'Administrador' : 'Encargado'}<br><button data-a="logout">Cerrar sesión</button><div class="ver">Versión ${APP_V}</div></div></aside><main class="main"><div class="page">${V[S.view]()}</div></main></div><nav class="bottom" aria-label="Principal">${nav(NAV.slice(0, 4))}<button class="${NAV.slice(4).some(n => n[0] === S.view) ? 'on' : ''}" data-a="more">${ico('mas')}<span>Más</span></button></nav>`;
  if (sx) $('.strip') && ($('.strip').scrollLeft = sx);
}

// ---------- Vista: semana ----------
const V = {};
const strip = () => {
  if (!S.strip || S.week < S.strip || days(S.strip, S.week) > 49) S.strip = add(S.week, -7);
  return `<div class="strip" role="group" aria-label="Semanas">${[...Array(8)].map((_, i) => { const w = add(S.strip, i * 7), p = progress(w), t = D('wk', w)?.type;
    return `<button class="wk ${w === S.week ? 'on' : ''}" data-a="week" data-w="${w}" ${w === S.week ? 'aria-current="date"' : ''} aria-label="Semana del ${h(wlabel(w))}, ${Object.values(p).reduce((a, x) => a + x[1] - x[0], 0)} espacios vacíos"><b>${dm(w)}</b><small>${t ? { co: 'Visita', asm: 'Asamblea', mem: 'Conmem.' }[t] : w === monday(today()) ? 'Esta semana' : 'al ' + dm(add(w, 6))}</small><span class="bars">${Object.values(p).map(([a, b]) => `<i class="${b && a === b ? 'full' : ''}"><u style="width:${b ? a / b * 100 : 0}%"></u></i>`).join('')}</span></button>`; }).join('')}</div>`;
};
const weekHead = (extra = '') => `<div class="head"><h1 class="grow">${h(wlabel(S.week, true))}</h1><div class="row"><button class="btn" data-a="mv" data-n="-7" aria-label="Semana anterior">${ico('izq')}</button><button class="btn" data-a="mv" data-n="0">Hoy</button><button class="btn" data-a="mv" data-n="7" aria-label="Semana siguiente">${ico('der')}</button>${extra}</div></div>`;
function slotBtn(s) {
  const w = s.pid ? warns(s.pid, s) : [], ed = can(s.kind);
  return `<button class="slot ${s.pid ? (w.length ? 'w' : '') : s.def ? '' : 'e'}" data-a="slot" data-k="${h(s.kind + '|' + s.path)}" ${ed ? '' : 'disabled'} title="${h(w.join('. '))}" aria-label="${h(s.label + ': ' + (s.pid ? pname(s.pid) : s.def || 'sin asignar') + (w.length ? '. Revisar: ' + w.join('. ') : ''))}"><span>${s.pid ? h(pname(s.pid)) : s.def ? h(s.def) : ed ? 'Asignar' : 'Sin asignar'}</span>${w.length ? ico('ojo') : ''}</button>`;
}
V.semana = () => {
  const w = S.week, L = slots(w), by = {}, k = D('wk', w) || {}; for (const s of L) by[s.kind + '|' + s.path] = s;
  const B = (kind, p) => by[kind + '|' + p] ? slotBtn(by[kind + '|' + p]) : '';
  const miss = L => L.length ? `<button class="miss" data-a="wkd" ${can('wkd') ? '' : 'disabled'}>${ico('ojo')}Falta: ${h(L.join(', '))}</button>` : '';
  const ln = (label, sub, btns, cls = 'k') => `<div class="ln ${cls}"><div class="lb">${label}${sub ? `<small>${sub}</small>` : ''}</div><div class="sl">${btns}</div></div>`;
  const area = (id, sub, act, body) => `<section class="area" id="a-${id}"><header><div class="grow"><h2>${AREAS[id]}</h2><p>${sub}</p></div>${can(id) ? act : ''}</header>${body}</section>`;
  const none = t => `<p class="empty">${t}</p>`, c = cfg();
  // Entre semana
  let mid; if (!meets(w, 'mid')) mid = none('No hay reunión de entre semana.');
  else {
    const d = W('mid', w), song = i => d.songs?.[i] ? 'Canción ' + h(d.songs[i]) : 'Canción';
    mid = ln('Presidente', '', B('mid', 'chair')) + (c.aux ? ln('Consejero, sala auxiliar', '', B('mid', 'auxc')) : '') + ln('Oración inicial', song(0), B('mid', 'pray1')); let sec = '';
    for (const x of d.parts) {
      const t = PT[x.t]; if (t[0] !== sec) { sec = t[0]; mid += `<h3 class="sec" style="--c:var(--${SECS[sec][1]})">${SECS[sec][0]}</h3>`; }
      if (x.t === 'cbs' && isCO(w)) { mid += ln('Discurso de servicio', '30 min', `<div class="slot"><span>${h(c.co || 'Superintendente de circuito')}</span></div>`); continue; }
      mid += ln(h(x.title || t[1]), `${h(x.min)} min${x.note ? ' · ' + h(x.note) : ''}`, B('mid', `p/${x.id}/a`) + B('mid', `p/${x.id}/b`) + (by[`mid|p/${x.id}/a2`] ? `<small class="mute">Sala auxiliar</small>` + B('mid', `p/${x.id}/a2`) + B('mid', `p/${x.id}/b2`) : ''), '');
    }
    mid += ln('Oración final', song(2), B('mid', 'pray2')); if (!D('mid', w)) mid = `<p class="note">Aún no se carga el programa de esta semana. ${can('mid') ? 'Usa «Programa» para pegarlo o capturarlo.' : ''}</p>` + mid;
  }
  // Fin de semana
  let wk; if (!meets(w, 'wkd')) wk = none('No hay reunión de fin de semana.');
  else {
    const d = W('wkd', w), tt = d.no || d.title ? `${d.no ? 'Núm. ' + h(d.no) : ''} ${h(d.title || D('talk', d.no)?.title || '')}${talkRev(d.no) ? ' · ' + h(talkRev(d.no)) : ''}` : '', tm = isCO(w) ? [] : talkMiss(d, w);
    wk = ln('Presidente', '', B('wkd', 'chair')) + ln('Discurso público' + miss(tm), tt, isCO(w) ? `<div class="slot"><span>${h(c.co || 'Superintendente de circuito')}</span></div>` : d.mode === 'v' ? `<button class="slot ${!d.vname ? 'e' : tm.length ? 'w' : ''}" data-a="wkd" data-k="v" ${can('wkd') ? '' : 'disabled'}><span>${h(d.vname || 'Orador visitante')} <small>${h(d.vcong || '')}</small></span></button>` : B('wkd', 'speaker'))
      + ln('Conductor de La Atalaya', '', B('wkd', 'wtc')) + (isCO(w) ? '' : ln('Lector de La Atalaya', '', B('wkd', 'wtr'))) + ln('Oración final', '', B('wkd', 'pray2')) + (hasHosp(w) ? ln('Hospitalidad', '', hospG(w) ? `<button class="slot ${gnames(d.hospg) ? '' : 'e'}" data-a="hospg" data-k="hg" ${can('wkd') ? '' : 'disabled'}><span>${h(gnames(d.hospg) || 'Elegir grupo')}</span></button>` : B('wkd', 'hosp')) : '')
      + (d.out || []).map(o => ln('Sale a ' + h(o.cong || 'otra congregación') + miss(outMiss(o, w)), h([noDay(o) ? '' : dlong(outDate(w, o)), o.time, o.no ? 'núm. ' + o.no : '', talkRev(o.no)].filter(Boolean).join(' · ')), B('wkd', `o/${o.id}/who`))).join('');
  }
  // Tareas
  const ms = c.dutyWeek ? [['w', 'Toda la semana']] : [['mid', 'Entre semana'], ['wkd', 'Fin de semana']].filter(m => meets(w, m[0]));
  let du = ''; for (const [m, n] of ms) { const X = c.duties.map(t => { const b = [...Array(t.n)].map((_, i) => B('dut', `${m}/${t.id}${i}`)).join(''); return b ? ln(h(t.name), '', b) : ''; }).join(''); if (X) du += (ms.length > 1 ? `<h3 class="sec" style="--c:var(--deep2);color:#fff">${n}, ${dm(mdate(w, m))}</h3>` : '') + X; }
  // Predicación, limpieza
  const sv = W('svc', w), its = [...(sv.items || [])].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
  const cl = W('cln', w), gs = gnames(cl.g);
  const cln = (all('grp').length ? ln('Limpieza del Salón', '', `<button class="slot ${gs ? '' : 'e'}" data-a="clng" data-k="g" ${can('cln') ? '' : 'disabled'}><span>${h(gs || 'Elegir grupo')}</span></button>`) : `<p class="empty">Da de alta los grupos en Ajustes para rotar la limpieza.</p>`)
    + (cl.tasks || []).map(t => ln(`<label class="c"><input type="checkbox" data-c="task" data-id="${h(t.id)}" ${t.done ? 'checked' : ''} ${can('cln') ? '' : 'disabled'}><span>${h(t.title)}</span></label>`, '', B('cln', `t/${t.id}/who`))).join('');
  const eb = (a, t) => `<button class="btn s" data-a="${a}">${t}</button>`;
  return weekHead(`${can('mid') || can('wkd') ? '<button class="btn" data-a="wtype">Tipo de semana</button>' : ''}${S.user.admin || S.user.perms.some(p => AREAS[p]) ? '<button class="btn p" data-a="fill">Completar</button>' : ''}`)
    + strip() + (k.type || k.note ? `<p class="note" style="margin-bottom:14px">${k.type ? h(WTYPE[k.type]) : ''}${k.type && k.note ? '. ' : ''}${h(k.note || '')}</p>` : '')
    + `<div class="jump">${Object.keys(AREAS).map(a => `<button data-a="jump" data-v="${a}">${AREAS[a].split(' y ')[0]}</button>`).join('')}</div>`
    + `<div class="cols"><div>${area('mid', meets(w, 'mid') ? h(dlong(mdate(w, 'mid')) + ', ' + c.midTime + (D('mid', w)?.reading ? ' · ' + D('mid', w).reading : '')) : '', meets(w, 'mid') ? eb('mid', 'Programa') : '', mid)}${area('svc', 'Salidas al servicio', eb('svc', 'Editar'), its.map(i => ln(h(DIAS[i.day][0].toUpperCase() + DIAS[i.day].slice(1) + ', ' + i.time), h([i.place, i.note].filter(Boolean).join(' · ')), B('svc', `i/${i.id}/cond`))).join('') || none('Sin salidas esta semana.'))}${area('cln', '', eb('task', 'Agregar trabajo'), cln)}</div>`
    + `<div>${area('wkd', meets(w, 'wkd') ? h(dlong(mdate(w, 'wkd')) + ', ' + c.wkdTime) : '', meets(w, 'wkd') ? eb('wkd', 'Discurso') : '', wk)}${area('dut', 'Acomodadores, audio y video, micrófonos', '', du || none('No hay reuniones esta semana.'))}</div></div>`;
};

// ---------- Elegir persona ----------
let P = null;
function picker(s) {
  P = { s, all: false, q: '' };
  panel(s.label, s.date === s.id && !s.mt ? 'Semana del ' + wlabel(s.id) : dlong(s.date), `<input type="search" id="pq" placeholder="Buscar" aria-label="Buscar persona"><div id="pl" style="margin-top:10px"></div>`, s.pid ? `<button class="btn d" data-a="unassign">Quitar a ${h(pname(s.pid).split(' ')[0])}</button>` : '');
  plist(); if (matchMedia('(min-width:821px)').matches) $('#pq').focus();
}
function plist() {
  const { s } = P, st = partner(s), q = norm(P.q), E = eligible(s.q); let L = P.all || (!E.length && q) ? all('per').filter(p => p.active !== false) : E;
  if (st) L = L.filter(p => p.id !== st); if (q) L = L.filter(p => norm(p.name).includes(q));
  const R = ranked(s, index(), L), sx = st && person(st)?.sex;
  if (sx) R.sort((a, b) => (a.p.sex !== sx) - (b.p.sex !== sx));
  $('#pl').innerHTML = (R.map(({ p, x, w }) => { const ww = [...w, ...(sx && p.sex !== sx ? ['No es del mismo sexo que el estudiante'] : []), ...((p.q || []).includes(s.q) ? [] : ['No tiene marcada esta asignación'])];
    return `<button class="cand ${p.id === s.pid ? 'on' : ''}" data-a="pick" data-id="${h(p.id)}"><span><b>${h(p.name)}</b>${ww.map(t => `<small class="w">${h(t)}</small>`).join('')}</span><span class="ago">${ago(x.q)}<small>${x.any === null ? 'sin asignaciones' : 'otra: ' + ago(x.any).toLowerCase()}</small></span></button>`; }).join('')
    || `<p class="empty">${q ? 'Nadie coincide con la búsqueda.' : `Nadie tiene marcada la asignación «${h(qualName(s.q))}». Márcala en Personas.`}</p>`)
    + `<label class="c" style="margin-top:10px"><input type="checkbox" data-c="pall" ${P.all ? 'checked' : ''}><span>Mostrar a todos, aunque no tengan marcada esta asignación</span></label>`;
}

// ---------- Paneles de cada área ----------
const psec = e => e && PT[$('[name=t]', e).value][0];
function renum() { // número de cada parte; las flechas solo mueven dentro de la sección
  $$('#parts>div').forEach((e, i) => { $('.pn', e).textContent = i + 1 + '.'; $('[data-a=up]', e).disabled = psec(e.previousElementSibling) !== psec(e); $('[data-a=down]', e).disabled = psec(e.nextElementSibling) !== psec(e); });
}
const partRow = x => `<div data-id="${h(x.id)}"><b class="pn"></b><select name="t" aria-label="Tipo de parte" style="flex:1 1 210px">${opts(Object.fromEntries(Object.entries(PT).map(([k, v]) => [k, SECS[v[0]][0].split(' ')[0] + ': ' + (k === 'liv' ? 'parte' : v[1])])), x.t)}</select><input name="min" type="number" min="1" max="60" value="${h(x.min)}" aria-label="Minutos" style="width:78px"><button type="button" class="btn s" data-a="up" aria-label="Subir">↑</button><button type="button" class="btn s" data-a="down" aria-label="Bajar">↓</button><button type="button" class="btn s d" data-a="rm">Quitar</button><input name="title" value="${h(x.title)}" placeholder="Título" aria-label="Título" style="flex:1 1 100%"><input name="note" value="${h(x.note || '')}" placeholder="Detalle (lección, escenario)" aria-label="Detalle" style="flex:1 1 60%">${`<label class="c sm"><input type="checkbox" name="solo" ${x.solo ? 'checked' : ''}>Sin ayudante (discurso)</label>`}</div>`;
function midPanel() {
  const d = W('mid', S.week);
  panel('Programa de entre semana', wlabel(S.week, true), `<form data-f="mid" id="fm" class="stack">
    <details ${D('mid', S.week) ? '' : 'open'}><summary><b>Pegar el programa</b></summary><p class="mute sm" style="margin:8px 0">Copia la semana de la Guía de actividades (JW Library o jw.org), pégala aquí y pulsa Leer. Revisa el resultado antes de guardar.</p><textarea id="paste" aria-label="Texto del programa"></textarea><button type="button" class="btn s" data-a="parse" style="margin-top:8px">Leer</button></details>
    <div class="grid2">${fld('Lectura semanal', 'reading', d.reading)}<div class="row" style="flex-wrap:nowrap">${[0, 1, 2].map(i => fld('Canción ' + (i + 1), 's' + i, d.songs?.[i], 'number', 'min="1" max="200"')).join('')}</div></div>
    <div class="edit" id="parts">${d.parts.map(partRow).join('')}</div><button type="button" class="btn" data-a="addpart">Agregar parte</button></form>`, '<button class="btn p" form="fm">Guardar programa</button>', true);
  renum();
}
function parseMid(txt) { // texto copiado de la Guía de actividades
  const L = txt.split(/\r?\n/).map(x => x.replace(/\u00a0/g, ' ').trim()).filter(Boolean), r = { songs: [], reading: '', parts: [] }; let sec = '';
  for (const l of L) {
    const n = norm(l);
    if (/^tesoros de la biblia$/.test(n)) { sec = 'T'; continue; } if (/^seamos mejores maestros$/.test(n)) { sec = 'M'; continue; } if (/^nuestra vida cristiana$/.test(n)) { sec = 'V'; continue; }
    const so = n.match(/cancion (\d{1,3})/); if (so && r.songs.length < 3) { r.songs.push(so[1]); if (!/^\d+\./.test(l)) continue; }
    if (!sec) { if (!r.reading && !/\d+\s*(-|–|a|al)\s*\d+ de |^\d+ de |palabras de/.test(n) && /[a-z]/.test(n) && /\d/.test(l)) r.reading = l; continue; }
    const p = l.match(/^(\d{1,2})\.\s*(.+)$/), mi = l.match(/\((\d{1,2})\s*mins?\.?\)/i);
    if (p) {
      let title = p[2].replace(/\(\d{1,2}\s*mins?\.?\).*$/i, '').trim(); const t = norm(title);
      let ty = sec === 'V' ? (/estudio biblico de (la )?congregacion/.test(t) ? 'cbs' : 'liv') : sec === 'T' ? (/perlas/.test(t) ? 'gems' : /lectura de la biblia/.test(t) ? 'br' : 'ttalk')
        : /empiece/.test(t) ? 'ic' : /revisita/.test(t) ? 'rv' : /discipulos/.test(t) ? 'bs' : /explique|que dirias/.test(t) ? 'ex' : /discurso/.test(t) ? 'st' : 'ic';
      r.parts.push({ id: uid() + r.parts.length, t: ty, title, min: PT[ty][2], ...(/que dirias/.test(t) ? { solo: true } : {}) });
    }
    const x = r.parts[r.parts.length - 1];
    if (mi && x && !/palabras de conclusion/.test(n) && !x.ok) { x.min = +mi[1]; x.ok = 1; const a = l.slice(l.indexOf(mi[0]) + mi[0].length).trim();
      if (sec === 'M') { const b = a.split(/\.\s/)[0].replace(/\.$/, ''), le = a.match(/\(([^()]*lecci[oó]n[^()]*|lmd[^()]*)\)/i); x.note = [b.length < 40 ? b : '', le ? le[1] : ''].filter(Boolean).join(', '); if (x.t === 'ex' && /^discurso/i.test(a)) x.solo = true; }
      if (x.t === 'br') x.note = a.replace(/\s*\(.*$/, '').slice(0, 60); }
  }
  r.parts.forEach(x => delete x.ok); return r;
}
const svcRow = i => `<div data-id="${h(i.id)}"><select name="day" aria-label="Día" style="flex:1 1 120px">${opts(Object.fromEntries(DIAS.map((d, n) => [n, d])), i.day)}</select><input name="time" type="time" value="${h(i.time)}" aria-label="Hora" style="flex:0 1 130px"><button type="button" class="btn s d" data-a="rm">Quitar</button><input name="place" value="${h(i.place)}" placeholder="Lugar o liga" aria-label="Lugar" style="flex:1 1 100%"></div>`;
function outGuess(o) { // si el día y la hora venían escritos entre paréntesis en la congregación, los separa
  const m = !o.time && String(o.cong || '').match(/^(.*?)\s*\(([^)]*)\)\s*$/), t = m && norm(m[2]), hr = t && t.match(/(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?\s*m|p\.?\s*m)?/); if (!hr || !/sab|dom/.test(t) || +hr[1] > 23) return o;
  let H = +hr[1]; if (/^p/.test(hr[3] || '') && H < 12) H += 12; if (/^a/.test(hr[3] || '') && H === 12) H = 0;
  return { ...o, cong: m[1], day: /sab/.test(t) ? 5 : 6, time: String(H).padStart(2, '0') + ':' + (hr[2] || '00') };
}
const outRow = x => { const o = outGuess(x); return `<div data-id="${h(o.id)}"><input name="cong" value="${h(o.cong)}" placeholder="Congregación" aria-label="Congregación" required style="flex:1 1 100%"><select name="day" aria-label="Día" style="flex:1 1 118px"><option value="">Día</option>${opts({ 5: 'Sábado', 6: 'Domingo' }, o.day)}</select><input name="time" type="time" value="${h(o.time)}" aria-label="Hora de la reunión" style="flex:1 1 118px"><input name="ono" type="number" value="${h(o.no)}" placeholder="Núm." aria-label="Número de discurso" style="flex:0 1 84px"><button type="button" class="btn s d" data-a="rm">Quitar</button></div>`; };
const talkOf = t => Object.entries(S.docs.talk || {}).find(([, d]) => norm(d.title) === norm(t))?.[0];
function wkdPanel() {
  const d = W('wkd', S.week), v = d.mode === 'v', title = d.title || D('talk', d.no)?.title || '', cu = !!(d.no || title) && !(D('talk', d.no) && norm(D('talk', d.no).title) === norm(title));
  panel('Discurso público', dlong(mdate(S.week, 'wkd')), `<form data-f="wkd" id="fw" class="stack" autocomplete="off"><div><div class="row" style="flex-wrap:nowrap;align-items:end">${fld('Número', 'no', d.no, 'number', 'min="1" style="width:100px" data-i="talkno"')}<div class="grow">${fld('Tema', 'title', title, 'text', 'data-i="talkt"')}</div></div><div id="topts" class="topts"></div><p class="mute sm" id="tlast" style="margin:8px 0"></p><button type="button" class="btn s" data-a="tcust" id="tcu" aria-pressed="${cu}">Personalizado</button></div>
    <fieldset><legend>Orador</legend><label class="c"><input type="radio" name="mode" value="l" ${v ? '' : 'checked'}>De la congregación</label><label class="c"><input type="radio" name="mode" value="v" ${v ? 'checked' : ''}>Visitante</label></fieldset>
    <div class="grid2" id="vis" ${v ? '' : 'hidden'}>${fld('Nombre del visitante', 'vname', d.vname)}${fld('Congregación', 'vcong', d.vcong)}${fld('Teléfono', 'vtel', d.vtel, 'tel')}</div>
    <fieldset><legend>Oradores que salen este fin de semana</legend><p class="mute sm">Pon el día y la hora de la reunión a la que van. Si aún no tienes algún dato, guarda y quedará marcado como pendiente.</p><div class="edit" id="outs">${(d.out || []).map(outRow).join('')}</div><button type="button" class="btn s" data-a="addout">Agregar salida</button></fieldset></form>`, '<button class="btn p" form="fw">Guardar</button>');
  talkMsg();
}
const isCust = () => $('#tcu').getAttribute('aria-pressed') === 'true';
function talkMsg() { // ayuda debajo de número y tema
  const f = $('#fw'), no = f.no.value, t = f.title.value.trim(), cu = isCust(); f.title.placeholder = cu ? 'Escribe el tema' : 'Escribe para buscar en tu lista';
  const off = no && talkOff(no, mdate(S.week, 'wkd')), x = D('talk', no) || {}; $('#tlast').style.color = off ? 'var(--bad)' : '';
  $('#tlast').textContent = off ? `El bosquejo ${no} está ${off}${x.st === 'pau' && prange(x) ? ' ' + prange(x) : ''}${x.ref ? ', ' + x.ref : ''}. ${x.note || ''} Elige otro.`.replace(/\s+/g, ' ') : cu ? 'Personalizado: escribe el tema libremente; el número es opcional.' : !Object.keys(S.docs.talk || {}).length ? 'Tu lista de temas está vacía. Agrégala en Discursos o usa Personalizado.' : no && !D('talk', no) ? 'Ese número no está en tu lista. Usa Personalizado para capturarlo.' : no ? [talkRev(no) && talkRev(no)[0].toUpperCase() + talkRev(no).slice(1) + '.', talkLast(no)].filter(Boolean).join(' ') : t ? 'Elige un tema de la lista.' : '';
}
function talkOpts(q) {
  const T = talkDates(), n = norm(q).split(/\s+/).filter(Boolean), dt = mdate(S.week, 'wkd'), F = n.length ? Object.entries(S.docs.talk || {}).filter(([, d]) => n.every(w => norm(d.title).includes(w))).sort((a, b) => a[0] - b[0]) : [], L = F.filter(([no]) => !talkOff(no, dt)), X = F.filter(([no]) => talkOff(no, dt));
  $('#topts').innerHTML = L.slice(0, 8).map(([no, d]) => { const l = (T[no] || []).filter(w => w !== S.week).pop(); return `<button type="button" class="cand" data-a="tpick" data-no="${h(no)}"><b>${h(no)}</b><span>${h(d.title)}</span><span class="ago"><small>${l ? tday(l) : 'Sin registro'}</small></span></button>`; }).join('') + (L.length > 8 ? `<p class="mute sm">Hay ${L.length - 8} más; sigue escribiendo.</p>` : n.length && !F.length ? '<p class="mute sm">Ningún tema de tu lista coincide.</p>' : '') + (X.length ? `<p class="sm" style="color:var(--warn)">No disponibles: ${X.slice(0, 5).map(([no, d]) => h(`${no} ${d.title} (${talkOff(no, dt)})`)).join('; ')}</p>` : '');
}
const talkDates = () => { const m = {}; for (const [w, d] of Object.entries(S.docs.wkd || {})) if (d.no) (m[d.no] ??= []).push(w); for (const k in m) m[k].sort(); return m; };
const tday = w => { const d = mdate(w, 'wkd'); return dm(d) + ' ' + d.slice(0, 4); };
const talkLast = no => { if (!no) return ''; const L = (talkDates()[no] || []).filter(w => w !== S.week); return L.length ? 'Este discurso también está el ' + L.slice(-3).map(tday).join(', ') + '.' : 'No aparece en otra fecha registrada.'; };

// ---------- Vista: pendientes ----------
function pending(from, to) { // [{w, kind, date, t, items:[{t, a, k}]}] ; a = panel que lo resuelve
  const out = [], up = x => x[0].toUpperCase() + x.slice(1);
  for (let w = monday(from); w <= to; w = add(w, 7)) {
    const L = slots(w).filter(s => !s.pid && !s.def), of = k => L.filter(s => s.kind === k), it = (s, t) => ({ t: t || s.label, a: 'slot', k: s.kind + '|' + s.path }), G = (kind, date, t, items) => { if (items.length && date >= from && date <= to) out.push({ w, kind, date, t, items }); };
    if (meets(w, 'mid')) { const d = D('mid', w), nm = s => { const x = d.parts.find(x => s.path === `p/${x.id}/a`); return x && { ttalk: 'Tesoros: ', liv: 'Vida cristiana: ' }[x.t] ? { ttalk: 'Tesoros: ', liv: 'Vida cristiana: ' }[x.t] + s.label : s.label; };
      G('mid', mdate(w, 'mid'), up(dlong(mdate(w, 'mid'))), d ? of('mid').map(s => it(s, nm(s))) : [{ t: 'Cargar el programa de la semana', a: 'mid' }]); }
    if (meets(w, 'wkd')) { const d = W('wkd', w), I = [];
      for (const s of of('wkd')) if (s.q !== 'talk' && s.q !== 'out') I.push(it(s));
      if (!isCO(w)) { const m = talkMiss(d, w); if (d.mode !== 'v' && !d.speaker) I.unshift({ t: 'Discurso público: orador', a: 'slot', k: 'wkd|speaker' }); if (m.length) I.unshift({ t: 'Discurso público: ' + m.join(', '), a: 'wkd' }); if (hasHosp(w) && hospG(w) && !d.hospg?.length) I.push({ t: 'Hospitalidad', a: 'hospg' }); }
      for (const o of d.out || []) { const m = outMiss(o, w); if (!o.who) I.push({ t: `Sale a Cong. ${o.cong}: orador`, a: 'slot', k: `wkd|o/${o.id}/who` }); if (m.length) I.push({ t: `Sale a Cong. ${o.cong}${o.who ? ' (' + pname(o.who) + ')' : ''}: ${m.join(', ')}`, a: 'wkd' }); }
      G('wkd', mdate(w, 'wkd'), up(dlong(mdate(w, 'wkd'))), I); }
    for (const m of ['mid', 'wkd', 'w']) { const I = of('dut').filter(s => s.mt === m); if (I.length) G('dut', I[0].date, m === 'w' ? 'Semana del ' + wlabel(w) : up(dlong(I[0].date)), I.map(s => it(s))); }
    const sv = of('svc'); for (const s of sv) { const i = W('svc', w).items.find(i => s.path === `i/${i.id}/cond`); G('svc', s.date, up(dlong(s.date)), [it(s, `Quién dirige la salida de las ${i.time}${i.place ? ', ' + i.place : ''}`)]); }
    const I = of('cln').map(s => it(s, s.label + ': encargado')); if (all('grp').length && !W('cln', w).g?.length) I.unshift({ t: 'Limpieza del Salón: grupo', a: 'clng' });
    G('cln', w < from ? from : w, 'Semana del ' + wlabel(w), I);
  }
  const K = Object.keys(AREAS); return out.sort((a, b) => a.date.localeCompare(b.date) || K.indexOf(a.kind) - K.indexOf(b.kind));
}
const pendRange = () => { S.pf ||= today(); S.pt ||= add(S.pf, 27); return pending(S.pf, S.pt); };
const pendText = L => L.map(g => `*${g.t}* (${AREAS[g.kind].toLowerCase()})\n${g.items.map(i => '• ' + i.t).join('\n')}`).join('\n\n');
V.pendientes = () => {
  const P = pendRange(), n = k => P.filter(g => !k || g.kind === k).reduce((a, g) => a + g.items.length, 0), k = S.pk || '', L = P.filter(g => !k || g.kind === k);
  return `<div class="head"><h1 class="grow">Pendientes</h1><div class="row pr"><label class="row sm">Del <input type="date" data-c="pf" value="${S.pf}"></label><label class="row sm">al <input type="date" data-c="pt" value="${S.pt}"></label>${L.length ? '<button class="btn p" data-a="pcopy" data-i="all">Copiar lista</button>' : ''}</div></div>
    <div class="tabs" role="tablist">${[['', 'Todo'], ...Object.entries(AREAS)].map(([a, t]) => `<button role="tab" aria-selected="${a === k}" class="${a === k ? 'on' : ''}" data-a="pk" data-v="${a}">${t} <span class="cnt ${n(a) ? '' : 'z'}">${n(a)}</span></button>`).join('')}</div>`
    + (L.length ? L.map((g, i) => `<section class="box pend"><header><div class="grow"><h2>${h(g.t)}</h2><span class="mute sm">${AREAS[g.kind]}</span></div><button class="btn s" data-a="pcopy" data-i="${i}">Copiar</button></header><div class="chips">${g.items.map(x => `<button data-a="pfix" data-w="${g.w}" data-t="${x.a}" data-p="${h(x.k || '')}" data-k="${h(g.w + x.a + (x.k || ''))}" ${can(g.kind) ? '' : 'disabled'}>${h(x.t)}</button>`).join('')}</div></section>`).join('') : `<div class="box"><h2>Todo completo</h2><p>No hay nada pendiente${k ? ' en ' + AREAS[k].toLowerCase() : ''} en estas fechas.</p></div>`);
};

// ---------- Vista: personas ----------
V.personas = () => {
  const G = Object.fromEntries(all('grp').map(g => [g.id, g.name])), F = { todos: 'Todos', a: 'Ancianos', s: 'Siervos ministeriales', sin: 'Sin asignaciones marcadas', baja: 'Inactivos' }, ix = index(), t = today();
  const L = all('per').filter(p => (S.filt === 'baja' ? p.active === false : p.active !== false) && (S.filt === 'todos' || S.filt === 'baja' || (S.filt === 'sin' ? !(p.q || []).length : p.priv === S.filt)) && norm(p.name).includes(norm(S.q))).sort((a, b) => cmp(a.name, b.name));
  return `<div class="head"><h1 class="grow">Personas</h1>${can('per') ? '<div class="row"><button class="btn p" data-a="per">Agregar persona</button></div>' : ''}</div>
    <div class="grid2" style="margin-bottom:14px"><input type="search" data-i="pers" value="${h(S.q)}" placeholder="Buscar por nombre" aria-label="Buscar por nombre"><select data-c="filt" aria-label="Filtro">${opts(F, S.filt)}</select></div>
    ${L.length ? `<div class="list">${L.map(p => { const nx = (ix[p.id] || []).filter(e => e.date >= t && !e.dup).sort((a, b) => a.date.localeCompare(b.date))[0], aw = (p.away || []).find(a => a.to >= t);
      return `<button class="it" data-a="per" data-id="${h(p.id)}" data-k="${h(p.id)}"><span class="grow"><b>${h(p.name)}</b><small>${h([PRIV[p.priv], G[p.group]].filter(Boolean).join(' · '))}</small></span>${aw ? `<span class="tag w">Fuera ${dm(aw.from)}–${dm(aw.to)}</span>` : ''}<span class="mute sm">${nx ? h(dm(nx.date)) + ', ' + h(nx.label.slice(0, 26)) : ''}</span></button>`; }).join('')}</div><p class="mute sm" style="margin-top:10px">${L.length} personas</p>`
    : `<div class="box"><h2>${all('per').length ? 'Nadie coincide' : 'Aún no hay personas'}</h2><p>${all('per').length ? 'Prueba con otro nombre o filtro.' : 'Agrégalas con «Agregar persona».'}</p></div>`}`;
};
const quals = () => { const o = {}; for (const [k, v] of Object.entries(QUAL)) (o[v[1]] ??= []).push([k, v[0]]); o.dut = cfg().duties.map(d => ['d-' + d.id, d.name]); return o; };
const awayRow = a => `<div><input type="date" name="from" value="${h(a.from)}" aria-label="Desde" style="flex:1 1 140px"><span>al</span><input type="date" name="to" value="${h(a.to)}" aria-label="Hasta" style="flex:1 1 140px"><button type="button" class="btn s d" data-a="rm">Quitar</button></div>`;
function perPanel(id) {
  const p = id ? person(id) : { q: [] }, ed = can('per'), Q = quals(), t = today(), H = (index()[id] || []).filter(e => !e.dup).sort((a, b) => b.date.localeCompare(a.date));
  const hist = H.length ? `<details ${ed ? '' : 'open'}><summary><b>Asignaciones (${H.length})</b></summary>${H.slice(0, 40).map(e => `<div class="row sm" style="padding:6px 0;border-top:1px solid var(--line)"><span style="width:104px">${dm(e.date)} ${e.date.slice(0, 4)}</span><span class="grow">${h(e.label)}</span>${e.date >= t ? '<span class="tag">Próxima</span>' : ''}</div>`).join('')}</details>` : '';
  panel(id ? p.name : 'Nueva persona', '', ed ? `<form data-f="per" id="fp" data-id="${h(id || '')}" class="stack">${fld('Nombre completo', 'name', p.name, 'text', 'required')}
    <div class="grid2"><label class="f"><span>Sexo</span><select name="sex">${opts({ h: 'Hermano', m: 'Hermana' }, p.sex || 'h')}</select></label><label class="f"><span>Privilegio</span><select name="priv">${opts(PRIV, p.priv || 'p')}</select></label><label class="f"><span>Grupo</span><select name="group">${opts({ '': 'Sin grupo', ...Object.fromEntries(all('grp').map(g => [g.id, g.name])) }, p.group)}</select></label>${fld('Teléfono (WhatsApp)', 'tel', p.tel, 'tel')}</div>
    ${Object.keys(AREAS).map(a => `<fieldset><legend>${AREAS[a]}</legend><div class="checks">${Q[a].map(([k, n]) => chk(n, 'q', k, (p.q || []).includes(k))).join('')}</div></fieldset>`).join('')}
    <fieldset><legend>Fechas en que no está disponible</legend><div class="edit" id="aways">${(p.away || []).map(awayRow).join('')}</div><button type="button" class="btn s" data-a="addaway">Agregar fechas</button></fieldset>
    <label class="f"><span>Notas (solo las ve quien administra Personas)</span><textarea name="notes" style="min-height:70px">${h(p.notes || '')}</textarea></label>${chk('Activo', 'active', '1', p.active !== false)}${hist}</form>` : hist || '<p class="empty">Sin asignaciones registradas.</p>',
    ed ? `<button class="btn p" form="fp">Guardar</button>${id ? `<button class="btn d" data-a="perdel" data-id="${h(id)}">Eliminar</button>` : ''}` : '', true);
}

// ---------- Vista: avisos ----------
function notices(w) {
  const m = {}; for (const s of slots(w)) if (s.pid && person(s.pid)) (m[s.pid] ??= []).push(s);
  return Object.entries(m).map(([pid, L]) => {
    const p = person(pid), tn = no => `, núm. ${no}` + (talkRev(no) ? ` (${talkRev(no)})` : ''), lines = L.map(s => { const st = partner(s), o = s.q === 'out' && W('wkd', w).out.find(x => s.path.includes('/' + x.id + '/')), i = s.kind === 'svc' && W('svc', w).items.find(x => s.path.includes('/' + x.id + '/')), x = s.kind === 'mid' && W('mid', w).parts.find(x => s.path.startsWith('p/' + x.id + '/')), hp = x && PT[x.t][0] === 'M' && /a2?$/.test(s.path) && getP(W('mid', w), s.path.replace(/a(2?)$/, 'b$1'));
      return '• ' + (s.mt === 'w' ? 'toda la semana' : s.kind === 'cln' ? 'semana del ' + wlabel(w) : o && noDay(o) ? 'fin de semana del ' + dlong(s.date).replace(/^\S+ /, '') + ' (día por confirmar)' : dlong(s.date) + (i ? ', ' + i.time + (i.place ? ', ' + i.place : '') : o ? ', ' + (o.time || 'hora por confirmar') : '')) + ': ' + s.label + (x?.note ? ` (${x.note})` : '') + (st ? ', con ' + pname(st) : hp ? ', con ' + pname(hp) + ' de ayudante' : '') + (o && o.no ? tn(o.no) : '') + (s.path === 'speaker' && W('wkd', w).no ? tn(W('wkd', w).no) : ''); });
    const text = `Hola, ${p.name.split(' ')[0]}. Te comparto lo que tienes asignado:\n\n${lines.join('\n')}\n\nSi no puedes atender alguna, avísame con tiempo para buscar a alguien más. ¡Gracias!`;
    let n = 0; for (const ch of lines.join()) n = (n * 31 + ch.charCodeAt(0)) | 0; return { pid, p, lines, text, hash: String(n) };
  }).sort((a, b) => cmp(a.p.name, b.p.name));
}
const wa = t => { let d = String(t || '').replace(/\D/g, ''); return d.length === 10 ? '52' + d : d; };
V.avisos = () => {
  const L = notices(S.week), sent = D('avi', S.week) || {}, ok = L.filter(n => sent[n.pid]?.h === n.hash).length;
  return weekHead() + strip() + `<p class="mute" style="margin-bottom:14px;max-width:70ch">Cada botón abre WhatsApp con el mensaje escrito; tú lo envías. Si después cambias una asignación, aquí verás a quién volver a avisar. ${L.length ? `<b>${ok} de ${L.length} avisados.</b>` : ''}</p>`
    + (L.length ? `<div class="list">${L.map(n => { const st = sent[n.pid]; return `<div class="it" style="align-items:flex-start;flex-wrap:wrap"><span class="grow" style="flex-basis:260px"><b>${h(n.p.name)}</b> ${st ? st.h === n.hash ? '<span class="tag">Avisado</span>' : '<span class="tag w">Cambió después del aviso</span>' : ''}${n.lines.map(l => `<small>${h(l.slice(2))}</small>`).join('')}</span><span class="row">${wa(n.p.tel) ? `<a class="btn s ${st?.h === n.hash ? '' : 'p'}" target="_blank" rel="noopener" href="https://wa.me/${wa(n.p.tel)}?text=${encodeURIComponent(n.text)}" data-a="sent" data-id="${h(n.pid)}">WhatsApp</a>` : '<span class="mute sm">Sin teléfono</span>'}<button class="btn s" data-a="copy" data-id="${h(n.pid)}">Copiar</button></span></div>`; }).join('')}</div>` : '<div class="box"><h2>Nadie tiene asignaciones esta semana</h2><p>Asigna partes en Semana y aquí aparecerán los avisos.</p></div>');
};

// ---------- Vista: discursos ----------
const NOUSAR = /[\s–:-]*\(?\s*no\s+usar\s*\)?[\s–:-]*/i;
function talkPanel(no) {
  const t = D('talk', no) || {}, D_ = (talkDates()[no] || []).slice().reverse(), ed = can('wkd'), now = monday(today());
  const log = (t.log || []).slice().reverse().map(x => `<div class="lg"><b>${dm(x.at)} ${x.at.slice(0, 4)}</b><span>${h(x.t)}${x.by ? `<small>${h(x.by)}</small>` : ''}</span></div>`).join('');
  const info = (log ? `<div><b>Historial de cambios</b>${log}</div>` : '') + `<div><b>Fechas en que se ha presentado aquí</b>${D_.map(w => `<div class="lg"><b>${tday(w)}</b><span>${h(D('wkd', w).mode === 'v' ? [D('wkd', w).vname, D('wkd', w).vcong].filter(Boolean).join(', ') : D('wkd', w).speaker ? pname(D('wkd', w).speaker) : 'Sin orador')}${w >= now ? ' <span class="tag">Programado</span>' : ''}</span></div>`).join('') || '<p class="mute sm">Sin registro.</p>'}</div>`;
  panel('Bosquejo ' + no, ed ? '' : t.title, ed ? `<form data-f="talk" id="ftk" data-no="${h(no)}" class="stack">${fld('Tema', 'title', t.title)}
    <fieldset><legend>Estado</legend>${[['', 'Disponible'], ['pau', 'Pausado: no usar por ahora'], ['can', 'Cancelado: ya no se presenta']].map(([v, n]) => `<label class="c"><input type="radio" name="st" value="${v}" ${(t.st || '') === v ? 'checked' : ''}>${n}</label>`).join('')}</fieldset>
    <div id="tun" ${t.st === 'pau' ? '' : 'hidden'}><div class="grid2">${fld('Desde', 'from', t.from, 'date')}${fld('Hasta', 'until', t.until, 'date')}</div><p class="mute sm" style="margin-top:6px">Los dos días cuentan como pausados. Si no sabes cuándo termina, deja vacío «Hasta».</p></div>
    <div class="grid2">${fld('Versión revisada', 'rev', t.rev, 'text', 'placeholder="Ej.: 5/26"')}${fld('Carta o formulario', 'ref', t.ref, 'text', 'placeholder="Ej.: S-147 26.05"')}</div>
    <label class="f"><span>Notas o motivo</span><textarea name="note" style="min-height:90px" placeholder="Por qué se pausó, canceló o actualizó">${h(t.note || '')}</textarea></label></form><div class="stack" style="margin-top:20px">${info}</div>` : `<div class="stack"><p>${TST[t.st || '']}${t.st === 'pau' ? ' ' + prange(t) : ''}${t.rev ? ', ' + h(talkRev(no)) : ''}. ${h([t.ref, t.note].filter(Boolean).join(' · '))}</p>${info}</div>`, ed ? `<button class="btn p" form="ftk">Guardar</button>${D('talk', no) ? `<button class="btn d" data-a="talkdel" data-no="${h(no)}">Quitar de la lista</button>` : ''}` : '');
}
// Cambia un bosquejo, anota el cambio en su historial y, si cambió el tema, lo actualiza en lo ya programado
function talkSave(no, v) {
  const o = D('talk', no) || {}, C = [], now = monday(today()), n = { ...o, ...v }; if (n.st !== 'pau') n.from = n.until = '';
  if (o.title && n.title !== o.title) C.push(`Tema: antes «${o.title}»`);
  if ((n.st || '') !== (o.st || '') || (n.until || '') !== (o.until || '') || (n.from || '') !== (o.from || '')) C.push((TST[n.st || ''] + ' ' + (n.st === 'pau' ? prange(n) : '')).trim());
  if ((n.rev || '') !== (o.rev || '')) C.push(n.rev ? 'Versión revisada ' + n.rev : 'Sin versión revisada');
  if ((n.ref || '') !== (o.ref || '') && n.ref) C.push(n.ref); if ((n.note || '') !== (o.note || '') && n.note) C.push(n.note);
  const e = C.length && (Object.keys(o).length || n.st || n.rev) ? { at: today(), t: C.join(' · '), by: S.user.name } : null;
  const it = [{ kind: 'talk', id: no, fn: d => ({ ...d, ...v, from: n.from || '', until: n.until || '', log: e ? [...(d.log || []), e].slice(-40) : d.log || [] }) }];
  if (o.title && n.title && n.title !== o.title) for (const [w, d] of Object.entries(S.docs.wkd || {})) if (w >= now && d.no === no && norm(d.title) === norm(o.title)) it.push({ kind: 'wkd', id: w, fn: x => ({ ...x, title: n.title }) });
  return it;
}
function pendTalks() { // desde esta semana, discursos ya empezados a los que les falta algún dato
  const out = [], m = monday(today());
  for (const [w, d] of Object.entries(S.docs.wkd || {})) { if (w < m || !meets(w, 'wkd')) continue;
    if (!isCO(w) && (d.mode === 'v' || d.speaker || d.no || d.title)) { const L = [...(d.mode !== 'v' && !d.speaker ? ['orador'] : []), ...talkMiss(d, w)]; if (L.length) out.push({ w, t: d.mode === 'v' ? 'Viene: ' + (d.vname || 'visitante') + (d.vcong ? ', ' + d.vcong : '') : 'Local: ' + (d.speaker ? pname(d.speaker) : 'sin orador'), L }); }
    for (const o of d.out || []) { const L = [...(o.who ? [] : ['orador']), ...outMiss(o, w)]; if (L.length) out.push({ w, t: 'Sale: ' + (o.who ? pname(o.who) + ', a ' : 'a ') + (o.cong || 'otra congregación'), L }); }
  }
  return out.sort((a, b) => a.w.localeCompare(b.w));
}
V.discursos = () => {
  const PL = pendTalks(), pl = PL.length ? `<section style="margin-bottom:22px"><h2 style="font-size:19px;margin-bottom:8px">Pendientes de completar (${PL.length})</h2><div class="list">${PL.map(x => `<button class="it" data-a="gotalk" data-w="${x.w}" style="flex-wrap:wrap"><b style="width:64px">${dm(mdate(x.w, 'wkd'))}</b><span class="grow" style="flex-basis:180px">${h(x.t)}</span><span class="tag w" style="white-space:normal">Falta: ${h(x.L.join(', '))}</span></button>`).join('')}</div></section>` : '';
  const T = talkDates(), t = S.docs.talk || {}, ks = [...new Set([...Object.keys(t), ...Object.keys(T)])], q = norm(S.q), now = today(), st = no => talkOff(no, now) ? t[no].st : '', ed = can('wkd');
  const all_ = ks.map(no => ({ no, title: t[no]?.title || '', s: st(no), rev: t[no]?.rev, p: t[no]?.st === 'pau' && !(t[no].until && t[no].until < now) ? t[no] : null, ref: t[no]?.ref, note: t[no]?.note, last: (T[no] || []).filter(w => mdate(w, 'wkd') <= now).pop(), next: (T[no] || []).find(w => mdate(w, 'wkd') > now) }));
  const FT = { '': 'Todos', ok: 'Disponibles', pau: 'Pausados', can: 'Cancelados', rev: 'Versión revisada' }, fits = (x, k) => !k || (k === 'ok' ? !x.s : k === 'rev' ? !!x.rev : k === 'pau' ? !!x.p : x.s === k), k = S.tf || '';
  const L = all_.filter(x => fits(x, k) && (!q || x.no === q || norm([x.title, x.ref, x.note].join(' ')).includes(q))).sort((a, b) => S.filt === 'num' ? a.no - b.no : (a.s ? 1 : 0) - (b.s ? 1 : 0) || (a.next ? 1 : 0) - (b.next ? 1 : 0) || (a.last || '').localeCompare(b.last || '') || a.no - b.no);
  const old = ed ? Object.entries(t).filter(([, d]) => NOUSAR.test(d.title)) : [];
  return `<div class="head"><h1 class="grow">Discursos públicos</h1>${ed ? '<button class="btn p" data-a="talks">Agregar temas</button>' : ''}</div>${old.length ? `<div class="box"><h2>${old.length === 1 ? 'Un bosquejo tiene' : old.length + ' bosquejos tienen'} «No usar» en el nombre</h2><p>Conviértelos a Pausado para que ya no se ofrezcan al programar. Se quita ese texto del nombre; después puedes abrir cada uno y anotar el motivo.</p><button class="btn p" data-a="tconv">Convertir a pausados</button></div>` : ''}${pl}
    <div class="tabs">${Object.entries(FT).map(([a, n]) => `<button class="${a === k ? 'on' : ''}" data-a="tf" data-v="${a}">${n} <span class="cnt z">${all_.filter(x => fits(x, a)).length}</span></button>`).join('')}</div>
    <div class="grid2" style="margin-bottom:14px"><input type="search" data-i="pers" value="${h(S.q)}" placeholder="Buscar por número, tema o carta" aria-label="Buscar discurso"><select data-c="filt" aria-label="Orden">${opts({ todos: 'Primero los que llevan más tiempo', num: 'Por número' }, S.filt)}</select></div>`
    + (L.length ? `<div class="list">${L.map(x => `<button class="it" data-a="talk" data-no="${h(x.no)}" data-k="t${h(x.no)}" style="flex-wrap:wrap"><b style="width:40px">${h(x.no)}</b><span class="grow" style="flex-basis:200px"><span ${x.s ? 'class="mute"' : ''}>${h(x.title || 'Sin tema capturado')}</span>${x.ref || x.note ? `<small>${h([x.ref, x.note].filter(Boolean).join(' · '))}</small>` : ''}</span>${x.s === 'can' ? '<span class="tag b">Cancelado</span>' : x.p ? `<span class="tag w">${x.s ? 'Pausado' : 'Se pausa'} ${prange(x.p)}</span>` : ''}${x.rev ? `<span class="tag">Revisado ${h(x.rev)}</span>` : ''}${x.next ? `<span class="tag">Programado ${dm(mdate(x.next, 'wkd'))}</span>` : ''}<span class="mute sm">${x.last ? 'Último: ' + tday(x.last) : 'Sin registro'}</span></button>`).join('')}</div>` : `<div class="box"><h2>${ks.length ? 'Ninguno coincide' : 'Sin discursos'}</h2><p>${ks.length ? 'Prueba con otra búsqueda o pestaña.' : 'Agrega tu lista de temas, uno por renglón con su número. Así, al programar basta con escribir el número y verás cuándo se presentó por última vez.'}</p></div>`);
};

// ---------- Hojitas S-89 ----------
// El formulario oficial lo carga un administrador (no viene en el repositorio). Se lee la posición de sus campos y se acomodan 4 por hoja carta.
function slipList(ws) { return ws.flatMap(w => meets(w, 'mid') ? W('mid', w).parts.flatMap((x, i) => PT[x.t][0] === 'M' || x.t === 'br' ? [['a', 'b', 0], ['a2', 'b2', 1]].filter(k => x[k[0]]).map(k => ({ w, x, n: i + 1, a: pname(x[k[0]]), b: x[k[1]] ? pname(x[k[1]]) : '', sala: k[2], f: dlong(mdate(w, 'mid')).replace(/^./, c => c.toUpperCase()) + ' de ' + mdate(w, 'mid').slice(0, 4) })) : []) : []); }
const SALA = ['Sala principal', 'Sala auxiliar núm. 1'];
const pdfLib = () => window.PDFLib ? Promise.resolve(window.PDFLib) : new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'vendor/pdf-lib.min.js?v=1.17.1'; e.onload = () => ok(window.PDFLib); e.onerror = () => no(new Error('No se pudo cargar el generador de PDF')); document.head.append(e); });
async function s89Read(b64) { // documento y posición de los 4 renglones y las casillas, de arriba abajo
  const L = await pdfLib(), doc = await L.PDFDocument.load(Uint8Array.from(atob(b64), c => c.charCodeAt(0))), tx = [], ck = [];
  const N = n => L.PDFName.of(n), an = doc.getPage(0).node.Annots(); // se leen de la página: en el S-89 los campos no vienen en el índice del formulario
  for (let i = 0; an && i < an.size(); i++) { const o = an.lookup(i, L.PDFDict), ft = String(o.lookup(N('FT')) || o.lookup(N('Parent'))?.lookup?.(N('FT')) || ''), R = o.lookup(N('Rect'), L.PDFArray).asRectangle(); if (ft === '/Tx') tx.push(R); else if (ft === '/Btn') ck.push(R); }
  tx.sort((a, b) => b.y - a.y); ck.sort((a, b) => b.y - a.y);
  if (doc.getPageCount() !== 1 || tx.length !== 4 || ck.length < 2) throw new Error('Ese PDF no parece el formulario S-89 individual con campos para llenar.');
  return { L, doc, tx, ck };
}
async function s89Pdf(list, b64) {
  const { L, doc, tx, ck } = await s89Read(b64), out = await L.PDFDocument.create(), [tpl] = await out.embedPdf(doc, [0]), font = await out.embedFont(L.StandardFonts.HelveticaBold), W0 = 612, H0 = 792, cw = W0 / 2, ch = H0 / 2, k = Math.min((cw - 14) / tpl.width, (ch - 14) / tpl.height), ink = L.rgb(.05, .15, .35);
  const safe = t => [...t].map(c => { try { font.encodeText(c); return c; } catch { return c.normalize('NFD').replace(/[^ -~]/g, '') || '?'; } }).join('');
  out.setTitle('Asignaciones S-89');
  list.forEach((s, i) => {
    const q = i % 4, pg = q ? out.getPage(out.getPageCount() - 1) : out.addPage([W0, H0]), x0 = (q % 2) * cw + (cw - tpl.width * k) / 2, y0 = (q < 2 ? ch : 0) + (ch - tpl.height * k) / 2;
    if (!q) for (const l of [[{ x: cw, y: 0 }, { x: cw, y: H0 }], [{ x: 0, y: ch }, { x: W0, y: ch }]]) pg.drawLine({ start: l[0], end: l[1], thickness: .5, color: L.rgb(.6, .6, .6), dashArray: [3, 4] }); // guía de corte
    pg.drawPage(tpl, { x: x0, y: y0, xScale: k, yScale: k });
    [s.a, s.b, s.f, String(s.n)].forEach((t, j) => { const b = tx[j], v = safe(t); let z = 11 * k; while (z > 5 && font.widthOfTextAtSize(v, z) > b.width * k - 4) z -= .25; pg.drawText(v, { x: x0 + b.x * k + 3, y: y0 + b.y * k + 2.8 * k, size: z, font, color: ink }); });
    const c = ck[s.sala], X = x0 + c.x * k, Y = y0 + c.y * k, S1 = c.width * k, ln = (a, b) => pg.drawLine({ start: { x: X + a[0] * S1, y: Y + a[1] * S1 }, end: { x: X + b[0] * S1, y: Y + b[1] * S1 }, thickness: 1.8, color: ink, lineCap: L.LineCapStyle.Round });
    ln([.22, .5], [.43, .25]); ln([.43, .25], [.82, .8]);
  });
  return out.save();
}

// ---------- Vista: imprimir ----------
const PR = { mid: 'Entre semana', wkd: 'Fin de semana', dut: 'Tareas', svc: 'Predicación', cln: 'Limpieza', slip: 'Asignaciones S-89' };
V.imprimir = () => {
  const ws = [...Array(+S.nweeks)].map((_, i) => add(S.week, i * 7)), c = cfg(), nm = id => id ? h(pname(id)) : '';
  const sheet = (t, b) => `<article class="sheet"><table class="pg"><thead><tr><th><div class="top"><h2>${t}</h2><b>${h(c.cong)}</b></div></th></tr></thead><tbody><tr><td>${b}</td></tr></tbody></table></article>` /* el thead se repite en cada hoja impresa */, wk = (w, d, b) => `<section class="week ${D('wk', w)?.type ? 'sp' : ''}"><h3>${h(d)}${D('wk', w)?.type ? '<span> · ' + h(WTYPE[D('wk', w).type]) + '</span>' : ''}</h3>${b}</section>`;
  const nomeet = '<p>No hay reunión.</p>', tr = (a, b, n) => `<tr><td class="h">${a}</td><td>${b}</td><td class="n">${n}</td></tr>`; let body = '';
  if (S.print === 'mid') body = sheet('Reunión de entre semana', '<div class="we mw">' + ws.map(w => {
    if (!meets(w, 'mid')) return wk(w, wlabel(w), nomeet);
    const d = W('mid', w), T = m => clock(c.midTime, m).replace(/^(\d+)/, x => x % 12 || 12), aux = c.aux, lb = (t, id) => nm(id) ? `<i>${t}</i> ${nm(id)}` : '', two = (a, b) => [nm(a), nm(b)].filter(Boolean).map(x => `<span>${x}</span>`).join(''); let m = 6, sec = '';
    // hora | parte | sala auxiliar | auditorio principal ; sin nombre en la auxiliar, la parte (o el nombre, con big) ocupa las dos columnas
    const row = (t, part, main, ax = '', k = '', big) => `<tr class="${k}"><td class="h">${t}</td><td ${ax || big ? '' : 'colspan="2"'}>${part}</td>${ax ? `<td class="sx">${ax}</td>` : ''}<td class="n" ${big && !ax ? 'colspan="2"' : ''}>${main}</td></tr>`, song = i => 'Canción ' + h(d.songs?.[i]);
    let b = row(T(0), song(0), lb('Oración', d.pray1), '', '', 1) + row(T(5), 'Palabras de introducción <small>(1 min)</small>', lb('Presidente', d.chair), aux ? lb('Consejero', d.auxc) : '', '', 1);
    d.parts.forEach((x, i) => { const s = PT[x.t][0], M = s === 'M', co = x.t === 'cbs' && isCO(w);
      if (s !== sec) { sec = s; const v = s === 'V', y = M && aux; b += `<tr class="hd" style="--c:var(--${SECS[s][1]})"><td class="h">${v ? T(m) : ''}</td><td ${y ? '' : 'colspan="2"'}>${SECS[s][0]}</td>${y ? '<td class="sx">Sala auxiliar</td>' : ''}<td class="n">${v ? song(1) : y ? 'Auditorio principal' : ''}</td></tr>`; if (v) m += 5; }
      b += row(T(m), `${i + 1}. ${co ? 'Discurso de servicio' : h(x.title || PT[x.t][1])} <small>(${h(x.min)} min)</small>`, co ? h(coName()) : x.t === 'cbs' ? [lb('Conductor', x.a), lb('Lector', x.b)].filter(Boolean).join('<br>') : two(x.a, x.b), aux ? two(x.a2, x.b2) : '', '', x.t === 'cbs' || M);
      m += +x.min + (M || x.t === 'br' ? 1 : 0); });
    b += row(T(m), 'Palabras de conclusión <small>(3 min)</small>', '', '', 'end') + row(T(Math.max(m + 3, 100)), song(2), lb('Oración', d.pray2), '', '', 1); // la canción final empieza 1 h 40 min después del inicio
    return wk(w, dlong(mdate(w, 'mid')) + (d.reading ? ' · ' + d.reading : ''), `<table><colgroup><col style="width:52px"><col><col style="width:${aux ? 27 : 14}%"><col style="width:29%"></colgroup>${b}</table>`); }).join('') + '</div>');
  if (S.print === 'wkd') body = sheet('Reunión de fin de semana', '<div class="we">' + ws.map(w => { if (!meets(w, 'wkd')) return wk(w, wlabel(w), nomeet); const d = W('wkd', w), r = (a, b, k = '') => b ? `<tr class="${k}"><td style="width:36%">${a}</td><td><b>${b}</b></td></tr>` : ''; return wk(w, dlong(mdate(w, 'wkd')), `<table>${r('Presidente', nm(d.chair))}${r('Tema', h(d.title || D('talk', d.no)?.title), 'tm')}${r('Orador', isCO(w) ? h(c.co) : d.mode === 'v' ? h([d.vname, d.vcong].filter(Boolean).join(', ')) : nm(d.speaker), 'tm')}${r('Conductor de La Atalaya', nm(d.wtc))}${isCO(w) ? '' : r('Lector de La Atalaya', nm(d.wtr))}${r('Oración final', nm(d.pray2) || (isCO(w) ? h(coName()) : ''))}${hasHosp(w) ? r('Hospitalidad', hospG(w) ? h(gnames(d.hospg)) : nm(d.hosp)) : ''}${(d.out || []).map(o => { const x = [o.no ? 'bosq. ' + o.no : '', [noDay(o) ? '' : DIAS[o.day], o.time].filter(Boolean).join(', ')].filter(Boolean).join(' | '); return r('Sale a Cong. ' + h(o.cong), `<span class="od"><span>${nm(o.who)}</span>${x ? `<small>(${h(x)})</small>` : ''}</span>`, 'sa'); }).join('')}</table>`); }).join('') + '</div>');
  if (S.print === 'dut') body = sheet('Tareas en las reuniones', `<table><thead><tr><th>Fecha</th>${c.duties.map(t => `<th>${h(t.name)}</th>`).join('')}</tr></thead><tbody>${ws.flatMap(w => (c.dutyWeek ? ['w'] : ['mid', 'wkd']).filter(m => m === 'w' || meets(w, m)).map(m => `<tr style="break-inside:avoid"><td><b>${m === 'w' ? h(wlabel(w)) : h(DIAS[(pd(mdate(w, m)).getUTCDay() + 6) % 7].slice(0, 3)) + ' ' + dm(mdate(w, m))}</b></td>${c.duties.map(t => `<td>${[...Array(t.n)].map((_, i) => nm(W('dut', w)[m]?.[t.id + i])).filter(Boolean).join('<br>')}</td>`).join('')}</tr>`)).join('')}</tbody></table>`);
  if (S.print === 'svc') body = sheet('Salidas al servicio', ws.map(w => wk(w, wlabel(w), `<table>${[...W('svc', w).items].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time)).map(i => `<tr><td style="width:34%">${h(DIAS[i.day])} ${dm(add(w, +i.day))}, ${h(i.time)}</td><td>${h(i.place)}</td><td class="n">${nm(i.cond)}</td></tr>`).join('')}</table>`)).join(''));
  if (S.print === 'cln') body = sheet('Limpieza y mantenimiento', `<table>${ws.map(w => { const d = W('cln', w); return `<tr><td style="width:36%"><b>${h(wlabel(w))}</b></td><td>${h((d.g || []).map(g => D('grp', g)?.name).filter(Boolean).join(', '))}</td><td>${(d.tasks || []).map(t => h(t.title) + (t.who ? ': <b>' + nm(t.who) + '</b>' : '')).join('<br>')}</td></tr>`; }).join('')}</table>`);
  const F89 = D('cfg', 's89'), slips = S.print === 'slip' ? slipList(ws) : [];
  if (S.print === 'slip') { const up = `<input type="file" accept="application/pdf" data-c="s89" aria-label="Formulario S-89 en PDF">`;
    body = !F89 ? `<div class="box"><h2>Carga el formulario S-89</h2><p>${S.user.admin ? 'Se hace una sola vez. Usa el PDF individual con campos para llenar; se guarda solo en tu servidor.' : 'Pídele a un administrador que lo cargue aquí.'}</p>${S.user.admin ? up : ''}</div>`
      : `<p class="mute" style="margin-bottom:12px">${slips.length ? `<b>${slips.length} asignaciones en ${Math.ceil(slips.length / 4)} ${slips.length > 4 ? 'hojas' : 'hoja'}</b>, 4 por hoja carta. Al imprimir elige tamaño real o 100 %.` : 'No hay asignaciones de estudiantes en estas semanas.'}</p>${slips.length ? `<div class="list">${slips.map(s => `<div class="it" style="flex-wrap:wrap"><b style="width:34px">${s.n}</b><span class="grow" style="flex-basis:220px"><b>${h(s.a)}</b>${s.b ? ' <span class="mute">con</span> ' + h(s.b) : ''}<small>${h(s.x.title || PT[s.x.t][1])}</small></span><span class="mute sm">${h(s.f)}${c.aux ? ', ' + SALA[s.sala].toLowerCase() : ''}</span></div>`).join('')}</div>` : ''}${S.user.admin ? `<details style="margin-top:16px"><summary>Cambiar el formulario S-89</summary><div style="margin-top:10px;max-width:420px">${up}</div></details>` : ''}`; }
  return `<div class="head"><h1 class="grow">Imprimir</h1><div class="row"><label class="row sm">Desde <input type="date" data-c="pfrom" value="${S.week}" style="width:160px"></label><select data-c="nweeks" aria-label="Semanas" style="width:140px">${opts({ 1: '1 semana', 2: '2 semanas', 4: '4 semanas', 5: '5 semanas', 8: '8 semanas', 13: '3 meses' }, S.nweeks)}</select>${S.print !== 'slip' ? '<button class="btn p" data-a="print">Imprimir o guardar PDF</button>' : F89 && slips.length ? '<button class="btn p" data-a="p89">Abrir PDF para imprimir</button>' : ''}</div></div><div class="tabs noprint">${Object.entries(PR).map(([k, n]) => `<button class="${S.print === k ? 'on' : ''}" data-a="ptab" data-v="${k}">${n}</button>`).join('')}</div>${body}`;
};

// ---------- Vista: ajustes ----------
let X = {}; // datos que se piden aparte (usuarios, actividad, actualizaciones)
const dutyRow = d => `<div data-id="${h(d.id)}"><input name="name" value="${h(d.name)}" placeholder="Nombre de la tarea" aria-label="Tarea" style="flex:1 1 170px"><label class="row sm">Hermanos <input name="n" type="number" min="1" max="8" value="${h(d.n)}" style="width:74px"></label><button type="button" class="btn s d" data-a="rm">Quitar</button></div>`;
V.ajustes = () => {
  const c = cfg(), T = { ...(S.user.admin ? { gral: 'Congregación' } : {}), ...(can('per') ? { grp: 'Grupos' } : {}), ...(S.user.admin ? { usr: 'Encargados', upd: 'Actualizaciones', bak: 'Respaldo', act: 'Actividad' } : {}), yo: 'Mi cuenta' }; if (!T[S.tab]) S.tab = Object.keys(T)[0];
  const D7 = Object.fromEntries(DIAS.map((d, i) => [i, d])); let b = '';
  if (S.tab === 'gral') b = `<form data-f="cfg"><div class="box"><h2>Reuniones</h2><p>Los días se pueden cambiar en una semana específica desde «Tipo de semana».</p><div class="grid2">${fld('Nombre de la congregación', 'cong', c.cong)}${fld('Superintendente de circuito', 'co', c.co)}<label class="f"><span>Día entre semana</span><select name="midDay">${opts(D7, c.midDay)}</select></label>${fld('Hora', 'midTime', c.midTime, 'time')}<label class="f"><span>Día fin de semana</span><select name="wkdDay">${opts(D7, c.wkdDay)}</select></label>${fld('Hora', 'wkdTime', c.wkdTime, 'time')}</div>${chk('Usamos sala auxiliar', 'aux', '1', c.aux)}</div>
    <div class="box"><h2>Hospitalidad</h2><p>Quién atiende al orador. Al cambiar entre personas y grupos, las semanas que ya tengan a alguien asignado se quedan igual hasta que lo quites.</p><label class="f" style="max-width:340px"><span>Se asigna a</span><select name="hospBy">${opts({ p: 'Personas', g: 'Grupos de predicación' }, c.hospBy)}</select></label>${chk('También cuando el orador es de la congregación', 'hospLocal', '1', c.hospLocal)}</div>
    <div class="box"><h2>Tareas en las reuniones</h2><p>Cambia los nombres o cuántos hermanos necesita cada una.</p><div class="edit" id="duties">${c.duties.map(dutyRow).join('')}</div><button type="button" class="btn s" data-a="addduty">Agregar tarea</button>${chk('Los mismos hermanos atienden las dos reuniones de la semana', 'dutyWeek', '1', c.dutyWeek)}</div>
    <div class="box"><h2>Salidas al servicio de cada semana</h2><p>Aparecen solas en todas las semanas que aún no tengan cambios.</p><div class="edit" id="svcs">${c.svc.map(svcRow).join('')}</div><button type="button" class="btn s" data-a="addsvc">Agregar salida</button></div>
    <div class="box"><h2>Mantenimiento de cada semana</h2><p>Un trabajo por renglón, si hay alguno que se repita todas las semanas.</p><textarea name="tasks" aria-label="Trabajos semanales">${h(c.tasks.join('\n'))}</textarea></div><button class="btn p">Guardar ajustes</button></form>`;
  if (S.tab === 'grp') { const n = {}; for (const p of all('per')) if (p.active !== false && p.group) n[p.group] = (n[p.group] || 0) + 1; b = `<div class="box"><h2>Grupos</h2><p>Se usan para rotar la limpieza, la hospitalidad y ordenar a las personas.</p><form data-f="grps"><div class="edit" id="grps">${all('grp').sort((a, b) => cmp(a.name, b.name)).map(g => grpRow(g, n[g.id])).join('')}</div><div class="row"><button type="button" class="btn" data-a="addgrp">Agregar grupo</button><button class="btn p">Guardar</button></div></form></div>`; }
  if (S.tab === 'usr') { load('usr', 'users'); b = `<div class="box"><div class="row"><h2 class="grow">Encargados</h2><button class="btn p" data-a="usr">Agregar encargado</button></div><p>Todos ven el programa completo; cada uno solo cambia las áreas que le marques.</p></div>${X.usr ? `<div class="list">${X.usr.users.map(u => `<button class="it" data-a="usr" data-id="${u.id}"><span class="grow"><b>${h(u.name)}</b><small>${h(u.username)}</small></span><span class="sm mute">${u.admin ? 'Administrador' : h(u.perms.map(p => PERMS[p]).join(', ') || 'Solo consulta')}</span>${u.active ? '' : '<span class="tag w">Sin acceso</span>'}</button>`).join('')}</div>` : '<p class="mute">Cargando…</p>'}`; }
  if (S.tab === 'upd') { load('upd', 'upd_get'); const u = X.upd, k = X.chk; b = u ? `<div class="box"><h2>Versión ${h(u.current)}</h2><p>${k ? (k.available ? `Hay una versión nueva: <b>${h(k.latest)}</b>` : 'Tienes la versión más reciente.') : 'La app se actualiza desde tu repositorio de GitHub. Antes de instalar guarda un respaldo de los archivos.'}</p>${!u.cap.zip || !u.cap.write || !u.cap.http ? `<p class="note">${[!u.cap.zip ? 'Falta la extensión zip de PHP.' : '', !u.cap.http ? 'Falta la extensión curl de PHP.' : '', !u.cap.write ? 'PHP no puede escribir en la carpeta de la app.' : ''].join(' ')}</p>` : ''}${k?.available ? `<pre style="white-space:pre-wrap;font:inherit;font-size:14.5px;max-height:260px;overflow:auto">${h(k.changelog.slice(0, 3000))}</pre>` : ''}<div class="row"><button class="btn ${k?.available ? '' : 'p'}" data-a="updchk">Buscar actualización</button>${k?.available ? '<button class="btn p" data-a="updgo">Instalar</button>' : ''}${u.has_backup ? '<button class="btn d" data-a="updback">Regresar a la anterior</button>' : ''}</div></div>
    <form class="box" data-f="upd"><h2>Repositorio</h2><p>La clave solo hace falta si el repositorio es privado.</p><div class="grid2">${fld('Repositorio', 'repo', u.repo)}${fld('Rama', 'branch', u.branch)}<label class="f"><span>Al haber versión nueva</span><select name="mode">${opts({ auto: 'Instalar sola', ask: 'Preguntarme', manual: 'No buscar' }, u.mode)}</select></label>${fld('Clave de GitHub (opcional)', 'token', '', 'password', `autocomplete="off" placeholder="${u.has_token ? 'Ya hay una guardada' : ''}"`)}</div><button class="btn" style="margin-top:14px">Guardar</button></form>` : '<p class="mute">Cargando…</p>'; }
  if (S.tab === 'bak') b = `<div class="box"><h2>Descargar respaldo</h2><p>Un archivo con personas, programas y ajustes. No incluye usuarios ni contraseñas. Contiene datos personales: guárdalo en un lugar privado.</p><button class="btn p" data-a="bak">Descargar</button></div><div class="box"><h2>Restaurar</h2><p>Reemplaza todo lo que hay ahora por lo que tenga el archivo.</p><input type="file" accept=".json" data-c="restore" aria-label="Archivo de respaldo"></div>`;
  if (S.tab === 'act') { load('act', 'activity'); const K = { ...PERMS, grp: 'Grupos', talk: 'Temas de discursos', wk: 'Tipo de semana', avi: 'Avisos', cfg: 'Ajustes' }; b = X.act ? `<div class="list">${X.act.items.map(a => `<div class="it"><span class="grow"><b>${h(a.name)}</b><small>${h(K[a.kind] || a.kind)}${/^\d{4}-/.test(a.id) ? ', semana del ' + h(dm(a.id)) : a.id[0] === '*' ? ', ' + h(a.id.slice(1)) + ' cambios juntos' : ''}</small></span><span class="mute sm">${h(new Date(+a.at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }))}</span></div>`).join('') || '<p class="it">Sin cambios todavía.</p>'}</div>` : '<p class="mute">Cargando…</p>'; }
  if (S.tab === 'yo') b = `<form class="box stack" data-f="pass" style="max-width:460px"><h2>Cambiar contraseña</h2>${fld('Contraseña actual', 'old', '', 'password', 'required autocomplete="current-password"')}${fld('Contraseña nueva (mínimo 8)', 'new', '', 'password', 'required minlength="8" autocomplete="new-password"')}<button class="btn p">Cambiar</button></form><button class="btn" data-a="logout">Cerrar sesión</button><p class="mute sm" style="margin-top:14px">Versión ${APP_V}</p>`;
  return `<div class="head"><h1>Ajustes</h1></div><div class="tabs">${Object.entries(T).map(([k, n]) => `<button class="${S.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${n}</button>`).join('')}</div>${b}`;
};
const grpRow = (g, n = 0) => `<div data-id="${h(g.id)}"><input name="name" value="${h(g.name)}" placeholder="Nombre del grupo" aria-label="Grupo" style="flex:1 1 200px"><span class="mute sm">${n} personas</span><button type="button" class="btn s d" data-a="rm">Quitar</button></div>`;
function load(k, action) { if (X[k] || X[k + '_']) return; X[k + '_'] = 1; api(action).then(r => { X[k] = r; delete X[k + '_']; render(); }).catch(e => toast(e.message)); }
function usrPanel(id) {
  const u = X.usr.users.find(x => x.id == id) || { perms: [], active: true };
  panel(id ? u.name : 'Nuevo encargado', '', `<form data-f="usr" id="fu" data-id="${id || ''}" class="stack">${fld('Nombre', 'name', u.name, 'text', 'required')}${fld('Usuario para entrar', 'username', u.username, 'text', 'required autocapitalize="none" autocomplete="off"')}${fld(id ? 'Contraseña nueva (vacío = no cambiar)' : 'Contraseña (mínimo 8)', 'password', '', 'password', `autocomplete="new-password" ${id ? '' : 'required'}`)}<fieldset><legend>Puede cambiar</legend>${Object.entries(PERMS).map(([k, n]) => chk(n, 'perms', k, u.perms.includes(k))).join('')}</fieldset>${chk('Administrador: puede cambiar todo, incluidos ajustes y encargados', 'admin', '1', u.admin)}${id ? chk('Tiene acceso', 'active', '1', u.active) : ''}<p class="err" role="alert"></p></form>`, `<button class="btn p" form="fu">Guardar</button>${id && id != S.user.id ? `<button class="btn d" data-a="usrdel" data-id="${id}">Eliminar</button>` : ''}`);
}

// ---------- Acciones ----------
const rows = (sel, f) => $$(sel + '>div').map(e => f(n => $(`[name=${n}]`, e), e)), addTo = (sel, html) => { $(sel).insertAdjacentHTML('beforeend', html); $(sel).lastElementChild.querySelector('input,select').focus(); };
const A = {
  more() { panel('Más', `Versión ${APP_V}`, NAV.slice(4).map(([k, n]) => `<button class="cand" data-a="go" data-v="${k}"><span style="width:24px;color:var(--acc)">${ico(k)}</span><b>${n}</b></button>`).join('')); },
  close, yes() { const f = yes; close(); f(); }, go(e) { $('#layer').innerHTML = ''; S.view = e.v; S.q = ''; S.filt = 'todos'; X = {}; render(); scrollTo(0, 0); }, week(e) { S.week = e.w; render(); }, mv(e) { S.week = +e.n ? add(S.week, +e.n) : monday(today()); render(); },
  jump(e) { $('#a-' + e.v).scrollIntoView({ behavior: 'smooth' }); }, tab(e) { S.tab = e.v; X = {}; render(); }, ptab(e) { S.print = e.v; render(); }, print() { window.JWP_DEMO ? toast('En la vista previa no se puede imprimir; en tu servidor abre la impresión.') : print(); },
  async p89(e, el) {
    const L = slipList([...Array(+S.nweeks)].map((_, i) => add(S.week, i * 7))), win = window.JWP_DEMO ? null : open('', '_blank'); el.disabled = true; // la ventana se abre antes para que el navegador no la bloquee
    try { const u = URL.createObjectURL(new Blob([await s89Pdf(L, D('cfg', 's89').pdf)], { type: 'application/pdf' })); if (win) win.location = u; else { const a = document.createElement('a'); a.href = u; a.download = 'Asignaciones S-89.pdf'; a.click(); } }
    catch (x) { win?.close(); toast(x.message); } el.disabled = false;
  },
  slot(e) { const s = slots(S.week).find(s => s.kind + '|' + s.path === e.k); if (s) picker(s); }, pick(e) { const s = P.s; close(); assign([{ kind: s.kind, id: s.id, path: s.path, pid: e.id }], `${pname(e.id)}: ${s.label}`); }, unassign() { const s = P.s; close(); assign([{ kind: s.kind, id: s.id, path: s.path, pid: '' }], 'Asignación quitada'); },
  pk(e) { S.pk = e.v; render(); }, pfix(e) { S.week = e.w; const s = e.t === 'slot' && slots(e.w).find(s => s.kind + '|' + s.path === e.p); s ? picker(s) : A[e.t]?.({}); },
  async pcopy(e) { const L = pendRange().filter(g => !S.pk || g.kind === S.pk); try { await navigator.clipboard.writeText('Pendientes de completar\n\n' + pendText(e.i === 'all' ? L : [L[+e.i]])); toast('Lista copiada'); } catch { toast('El navegador no permitió copiar'); } },
  tf(e) { S.tf = e.v; render(); }, talk(e) { talkPanel(e.no); }, talkdel(e) { ask('Quitar bosquejo ' + e.no, 'Se quita de tu lista junto con sus notas e historial. Si solo ya no se debe usar, es mejor marcarlo como Cancelado.', 'Quitar', () => mut([{ kind: 'talk', id: e.no, fn: () => null }])); },
  tconv() { const L = Object.entries(S.docs.talk || {}).filter(([, d]) => NOUSAR.test(d.title)); mut(L.flatMap(([no, d]) => talkSave(no, { title: d.title.replace(NOUSAR, ' ').trim(), st: d.st || 'pau', ...(d.st ? {} : { from: today() }) }))); toast(`${L.length} bosquejos pausados`); },
  gotalk(e) { S.view = 'semana'; S.week = e.w; S.q = ''; S.filt = 'todos'; render(); scrollTo(0, 0); if (can('wkd')) wkdPanel(); },
  mid: midPanel, wkd: wkdPanel, rm(e, el) { el.closest('.edit>div').remove(); renum(); },
  up(e, el) { const r = el.closest('.edit>div'), o = r.previousElementSibling; if (o) o.before(r); moved(r, el, 'down'); }, down(e, el) { const r = el.closest('.edit>div'), o = r.nextElementSibling; if (o) o.after(r); moved(r, el, 'up'); },
  addpart() { addTo('#parts', partRow({ id: uid(), t: 'liv', title: '', min: 15 })); renum(); }, addout() { addTo('#outs', outRow({ id: uid() })); }, addaway() { addTo('#aways', awayRow({})); }, addduty() { addTo('#duties', dutyRow({ id: 't' + uid(), n: 1 })); }, addsvc() { addTo('#svcs', svcRow({ id: 's' + uid(), day: 5, time: '09:30', place: '' })); }, addgrp() { addTo('#grps', grpRow({ id: 'g' + uid(), name: '' })); },
  parse() {
    const r = parseMid($('#paste').value); if (!r.parts.length) return toast('No encontré partes en ese texto. Debe incluir los títulos de sección y las partes numeradas.');
    const old = W('mid', S.week).parts, used = {}; for (const x of r.parts) { const L = old.filter(o => o.t === x.t), o = L[used[x.t] = (used[x.t] ?? -1) + 1]; if (o) x.id = o.id; } // conserva a los ya asignados
    $('#parts').innerHTML = r.parts.map(partRow).join(''); renum(); const f = $('#fm'); f.reading.value = r.reading; r.songs.forEach((s, i) => f['s' + i].value = s); toast(`${r.parts.length} partes leídas. Revísalas y guarda.`);
  },
  tpick(e) { const f = $('#fw'); f.no.value = e.no; f.title.value = D('talk', e.no).title; $('#topts').innerHTML = ''; talkMsg(); f.title.focus(); },
  tcust(e, el) { const on = !isCust(), f = $('#fw'); el.setAttribute('aria-pressed', on); $('#topts').innerHTML = ''; if (!on && !(D('talk', f.no.value) && norm(D('talk', f.no.value).title) === norm(f.title.value))) { f.no.value = ''; f.title.value = ''; } talkMsg(); f.title.focus(); },
  hospg() {
    const on = W('wkd', S.week).hospg || [], R = rankGroups('wkd', 'hospg', S.week);
    panel('Hospitalidad', dlong(mdate(S.week, 'wkd')), R.map(({ g, d }) => `<button class="cand ${on.includes(g.id) ? 'on' : ''}" data-a="gpick" data-id="${h(g.id)}"><b>${h(g.name)}</b><span class="ago">${ago(d)}</span></button>`).join('') || '<p class="empty">Primero da de alta los grupos en Ajustes.</p>', on.length ? `<button class="btn d" data-a="gpick" data-id="">Quitar</button>` : '');
  },
  gpick(e) { close(); assign([{ kind: 'wkd', id: S.week, path: 'hospg', pid: e.id ? [e.id] : '' }], e.id ? `${D('grp', e.id).name}: Hospitalidad` : 'Asignación quitada'); },
  svc() { panel('Salidas al servicio', wlabel(S.week, true), `<form data-f="svc" id="fs"><div class="edit" id="svcs">${W('svc', S.week).items.map(svcRow).join('')}</div><button type="button" class="btn s" data-a="addsvc">Agregar salida</button></form>`, '<button class="btn p" form="fs">Guardar</button>'); },
  clng() { grpPick('Limpieza del Salón', 'clng', W('cln', S.week).g); },
  task() { panel('Trabajos de mantenimiento', wlabel(S.week, true), `<form data-f="task" id="ft"><div class="edit" id="tasks">${W('cln', S.week).tasks.map(taskRow).join('')}</div><button type="button" class="btn s" data-a="addtask">Agregar otro</button></form>`, '<button class="btn p" form="ft">Guardar</button>'); A.addtask(); }, addtask() { addTo('#tasks', taskRow({ id: uid(), title: '' })); },
  wtype() { const k = D('wk', S.week) || {}, o = { '': 'Día habitual', no: 'No hay reunión', ...Object.fromEntries(DIAS.map((d, i) => [i, d])) }; panel('Tipo de semana', wlabel(S.week, true), `<form data-f="wtype" id="fk" class="stack"><label class="f"><span>Esta semana es</span><select name="type">${opts(WTYPE, k.type)}</select></label><label class="f"><span>Reunión de entre semana</span><select name="midDay">${opts(o, k.midDay)}</select></label><label class="f"><span>Reunión de fin de semana</span><select name="wkdDay">${opts(o, k.wkdDay)}</select></label>${fld('Nota para los encargados', 'note', k.note)}</form>`, '<button class="btn p" form="fk">Guardar</button>'); },
  fill() { panel('Completar espacios vacíos', 'Desde la semana del ' + wlabel(S.week), `<form data-f="fill" id="ff" class="stack"><p>Asigna a quien lleva más tiempo sin esa asignación y está disponible, sin repetir a nadie en la misma reunión. No cambia lo que ya asignaste ni elige oradores.</p><fieldset><legend>Áreas</legend>${Object.entries(AREAS).filter(([k]) => can(k)).map(([k, n]) => chk(n, 'a', k, true)).join('')}</fieldset><label class="f"><span>Semanas</span><select name="n">${opts({ 1: 'Solo esta', 4: '4 semanas', 8: '8 semanas', 13: '3 meses' }, '1')}</select></label></form>`, '<button class="btn p" form="ff">Completar</button>'); },
  per(e) { perPanel(e.id); }, perdel(e) { ask('Eliminar persona', `Se eliminará a ${pname(e.id)}. Sus asignaciones anteriores quedarán sin nombre. Si solo dejó de participar, es mejor desmarcar «Activo».`, 'Eliminar', () => mut([{ kind: 'per', id: e.id, fn: () => null }])); },
  sent(e) { const n = notices(S.week).find(n => n.pid === e.id), v = { h: n.hash, at: Date.now() }; mut([{ kind: 'avi', id: S.week, fn: d => ({ ...d, [e.id]: v }) }]); },
  async copy(e) { try { await navigator.clipboard.writeText(notices(S.week).find(n => n.pid === e.id).text); toast('Mensaje copiado'); } catch { toast('El navegador no permitió copiar'); } },
  talks() { panel('Agregar temas', '', `<form data-f="talks" id="fl"><p class="mute" style="margin-bottom:10px">Uno por renglón: el número y luego el tema.</p><textarea name="t" style="min-height:300px" aria-label="Temas"></textarea></form>`, '<button class="btn p" form="fl">Guardar</button>'); },
  usr(e) { usrPanel(e.id); }, usrdel(e) { ask('Eliminar encargado', 'Ya no podrá entrar. Lo que programó se conserva.', 'Eliminar', () => api('user_delete', { id: +e.id }).then(() => { X = {}; render(); }).catch(x => toast(x.message))); },
  async updchk() { try { X.chk = await api('upd_check', { force: true }); render(); } catch (e) { toast(e.message); } }, async updgo(e, el) { el.disabled = true; try { const r = await api('upd_install'); toast(`Versión ${r.version} instalada`); setTimeout(() => location.reload(), 1200); } catch (x) { toast(x.message); el.disabled = false; } }, updback() { ask('Regresar a la versión anterior', 'Se restauran los archivos de la app. Tus datos no cambian.', 'Regresar', () => api('upd_rollback').then(() => location.reload()).catch(x => toast(x.message))); },
  async bak() { try { const r = await api('backup'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: 'application/json' })); a.download = `respaldo-jwprogramas-${today()}.json`; a.click(); } catch (e) { toast(e.message); } },
  async logout() { try { await api('logout'); } catch {} location.reload(); } };
const grpPick = (t, f, on) => panel(t, wlabel(S.week, true), all('grp').length ? `<form data-f="${f}" id="fc">${all('grp').sort((a, b) => cmp(a.name, b.name)).map(g => chk(g.name, 'g', g.id, on?.includes(g.id))).join('')}</form>` : '<p class="empty">Primero da de alta los grupos en Ajustes.</p>', all('grp').length ? '<button class="btn p" form="fc">Guardar</button>' : '');
const moved = (r, el, other) => { renum(); r.scrollIntoView({ block: 'nearest' }); (el.disabled ? $(`[data-a=${other}]`, r) : el).focus({ preventScroll: true }); };
const taskRow = t => `<div data-id="${h(t.id)}"><input name="title" value="${h(t.title)}" placeholder="Ej.: revisar extintores" aria-label="Trabajo" style="flex:1 1 200px"><button type="button" class="btn s d" data-a="rm">Quitar</button></div>`;
const keep = (L, id) => L?.find(x => x.id === id) || {};
const F = {
  async login(f) { const er = $('.err', f), b = $('button', f); er.textContent = ''; b.disabled = true; try { const r = await api('login', { username: f.username.value, password: f.password.value }); S.user = r.user; S.srv = {}; S.rev = 0; await sync(); render(); autoUpd(); } catch (e) { er.textContent = e.message; b.disabled = false; } },
  mid(f) { const w = S.week, L = rows('#parts', (g, e) => ({ id: e.dataset.id, t: g('t').value, title: g('title').value.trim(), min: +g('min').value || 5, note: g('note').value.trim(), solo: g('solo').checked })), so = [f.s0.value, f.s1.value, f.s2.value], rd = f.reading.value.trim(); close();
    const O = { T: 0, M: 1, V: 2 }; L.sort((a, b) => O[PT[a.t][0]] - O[PT[b.t][0]]);
    mut([{ kind: 'mid', id: w, fn: d => ({ ...d, songs: so, reading: rd, parts: L.map(x => ({ ...keep(d.parts, x.id), ...x })) }) }]); toast('Programa guardado'); },
  wkd(f) {
    if (!isCust()) { const t = f.title.value.trim(), no = f.no.value || (t && talkOf(t)) || ''; if ((no || t) && !(D('talk', no) && norm(D('talk', no).title) === norm(t))) { toast('Elige el tema de la lista o usa Personalizado.'); return f.title.focus(); } f.no.value = no; if (no && no !== D('wkd', S.week)?.no && talkOff(no, mdate(S.week, 'wkd'))) { toast(`El bosquejo ${no} está ${talkOff(no, mdate(S.week, 'wkd'))}. Elige otro.`); return f.no.focus(); } }
    const w = S.week, v = Object.fromEntries(['no', 'title', 'vname', 'vcong', 'vtel'].map(k => [k, f[k].value.trim()])); v.mode = f.mode.value; const o = rows('#outs', (g, e) => ({ id: e.dataset.id, cong: g('cong').value.trim(), day: g('day').value === '' ? '' : +g('day').value, time: g('time').value, no: g('ono').value })); close();
    const it = [{ kind: 'wkd', id: w, fn: d => ({ ...d, ...v, out: o.map(x => ({ ...keep(d.out, x.id), ...x })) }) }]; if (v.no && v.title && !D('talk', v.no)) it.push({ kind: 'talk', id: v.no, fn: d => ({ ...d, title: v.title }) }); mut(it); },
  svc() { const w = S.week, L = svcRead(); close(); mut([{ kind: 'svc', id: w, fn: d => ({ ...d, items: L.map(x => ({ ...keep(d.items, x.id), ...x })) }) }]); },
  clng(f) { const g = $$('[name=g]:checked', f).map(x => x.value), w = S.week; close(); mut([{ kind: 'cln', id: w, fn: d => ({ ...d, g }) }]); },
  task() { const w = S.week, L = rows('#tasks', (g, e) => ({ id: e.dataset.id, title: g('title').value.trim() })).filter(x => x.title); close(); mut([{ kind: 'cln', id: w, fn: d => ({ ...d, tasks: L.map(x => ({ ...keep(d.tasks, x.id), ...x })) }) }]); },
  wtype(f) { const v = { type: f.type.value, midDay: f.midDay.value, wkdDay: f.wkdDay.value, note: f.note.value.trim() }, w = S.week; close(); mut([{ kind: 'wk', id: w, fn: () => Object.values(v).some(Boolean) ? v : null }]); },
  fill(f) { const k = $$('[name=a]:checked', f).map(x => x.value), n = +f.n.value; close(); autofill([...Array(n)].map((_, i) => add(S.week, i * 7)), k); },
  per(f) { const id = f.dataset.id || 'p' + uid(), nw = !f.dataset.id, v = Object.fromEntries(['name', 'sex', 'priv', 'group', 'tel', 'notes'].map(k => [k, f[k].value.trim()])); v.active = f.active.checked; v.q = $$('[name=q]:checked', f).map(x => x.value); v.away = rows('#aways', g => ({ from: g('from').value, to: g('to').value || g('from').value })).filter(a => a.from).map(a => a.to < a.from ? { from: a.to, to: a.from } : a);
    if (nw && all('per').some(p => norm(p.name) === norm(v.name))) return toast('Ya existe una persona con ese nombre'); close(); mut([{ kind: 'per', id, fn: d => ({ ...d, ...v }) }]); },
  grps() { const L = rows('#grps', (g, e) => ({ id: e.dataset.id, name: g('name').value.trim() })).filter(x => x.name), ids = L.map(x => x.id), it = [...L.filter(x => D('grp', x.id)?.name !== x.name).map(x => ({ kind: 'grp', id: x.id, fn: d => ({ ...d, name: x.name }) })), ...all('grp').filter(g => !ids.includes(g.id)).map(g => ({ kind: 'grp', id: g.id, fn: () => null }))]; if (it.length) mut(it); toast('Grupos guardados'); },
  cfg(f) { const v = { cong: f.cong.value.trim(), co: f.co.value.trim(), midDay: +f.midDay.value, midTime: f.midTime.value || '19:30', wkdDay: +f.wkdDay.value, wkdTime: f.wkdTime.value || '10:00', aux: f.aux.checked, hospBy: f.hospBy.value, hospLocal: f.hospLocal.checked, dutyWeek: f.dutyWeek.checked, tasks: f.tasks.value.split('\n').map(x => x.trim()).filter(Boolean), svc: svcRead(), duties: rows('#duties', (g, e) => ({ id: e.dataset.id, name: g('name').value.trim(), n: Math.min(8, Math.max(1, +g('n').value || 1)) })).filter(x => x.name) }; mut([{ kind: 'cfg', id: 'main', fn: d => ({ ...d, ...v }) }]); toast('Ajustes guardados'); },
  talk(f) {
    const no = f.dataset.no, v = Object.fromEntries(['title', 'rev', 'ref', 'note', 'from', 'until'].map(k => [k, f[k].value.trim()])); v.st = f.st.value;
    if (v.st === 'pau' && v.from && v.until && v.until < v.from) { toast('«Hasta» no puede ser antes que «Desde».'); return f.until.focus(); }
    const it = talkSave(no, v); close(); mut(it);
    const n = v.st ? Object.entries(S.docs.wkd || {}).reduce((a, [w, d]) => a + (d.no === no && talkFix(no, mdate(w, 'wkd')) ? 1 : 0) + (d.out || []).filter(o => o.no === no && talkFix(no, outDate(w, o))).length, 0) : 0;
    toast(n ? `Guardado. Ya estaba programado en ${n} ${n === 1 ? 'fecha' : 'fechas'}; quedó en Pendientes para cambiarlo.` : it.length > 1 ? 'Guardado. También se actualizó el tema en lo ya programado.' : 'Bosquejo guardado');
  },
  talks(f) { const it = f.t.value.split('\n').map(l => l.trim().match(/^(\d{1,3})[\s.,;:)\t-]+(.+)$/)).filter(Boolean).flatMap(m => talkSave(String(+m[1]), { title: m[2].trim() })); if (!it.length) return toast('Escribe al menos un renglón con número y tema'); close(); mut(it); toast(it.filter(x => x.kind === 'talk').length + ' temas guardados'); },
  async usr(f) { try { await api('user_save', { id: +f.dataset.id || 0, name: f.name_ ? '' : $('[name=name]', f).value, username: f.username.value, password: f.password.value, perms: $$('[name=perms]:checked', f).map(x => x.value), admin: f.admin.checked, active: f.active ? f.active.checked : true }); close(); X = {}; render(); toast('Encargado guardado'); } catch (e) { $('.err', f).textContent = e.message; } },
  async upd(f) { try { await api('upd_set', { repo: f.repo.value, branch: f.branch.value, mode: f.mode.value, token: f.token.value }); X = {}; render(); toast('Guardado'); } catch (e) { toast(e.message); } },
  async pass(f) { try { await api('password', { old: f.old.value, new: f.new.value }); f.reset(); toast('Contraseña cambiada. Se cerró la sesión en tus otros dispositivos.'); } catch (e) { toast(e.message); } } };
const svcRead = () => rows('#svcs', (g, e) => ({ id: e.dataset.id, day: +g('day').value, time: g('time').value || '09:30', place: g('place').value.trim() }));

document.addEventListener('click', e => { if (e.target.classList.contains('veil')) return close(); const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset, b); });
document.addEventListener('submit', e => { const f = e.target.dataset.f; if (f) { e.preventDefault(); F[f](e.target); } });
document.addEventListener('keydown', e => {
  const p = $('.panel'); if (!p) return; if (e.key === 'Escape') return close();
  const T = $$('#topts .cand'); if (T.length && (document.activeElement.name === 'title' || T.includes(document.activeElement))) { // teclado en la lista de temas
    const i = T.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); return (T[i + 1] || T[i]).focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); return (T[i - 1] || $('#fw').title).focus(); }
    if (e.key === 'Enter' && i < 0) { e.preventDefault(); return T[0].click(); }
  }
  if (e.key === 'Tab') { const L = $$('button,input,select,textarea,a,summary', p).filter(x => !x.disabled && x.offsetParent), a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
});
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'pq') { P.q = t.value; plist(); }
  if (t.dataset.i === 'pers') { S.q = t.value; const p = t.selectionStart; render(); const n = $('[data-i=pers]'); n.focus(); n.setSelectionRange(p, p); }
  if (t.dataset.i === 'talkno') { const x = D('talk', t.value); if (!isCust()) { t.form.title.value = x?.title || ''; $('#topts').innerHTML = ''; } talkMsg(); }
  if (t.dataset.i === 'talkt' && !isCust()) { t.form.no.value = ''; talkOpts(t.value); talkMsg(); }
});
document.addEventListener('change', async e => {
  const t = e.target, c = t.dataset.c; if (t.name === 'st' && $('#tun')) { $('#tun').hidden = t.value !== 'pau'; if (t.value === 'pau' && !t.form.from.value && !t.form.until.value) t.form.from.value = today(); } if (t.name === 'mode' && $('#vis')) $('#vis').hidden = t.value !== 'v';
  if (t.name === 't' && t.closest('#parts')) { const r = t.closest('.edit>div'), ti = $('[name=title]', r); if (!ti.value || Object.values(PT).some(p => p[1] === ti.value)) ti.value = PT[t.value][1]; $('[name=min]', r).value = PT[t.value][2];
    const O = 'TMV', k = O.indexOf(psec(r)), L = $$('#parts>div').filter(x => x !== r), a = L.filter(x => O.indexOf(psec(x)) <= k).pop(), pv = r.previousElementSibling, nx = r.nextElementSibling; // si cambió de sección, pasa al final de la nueva
    if ((pv && O.indexOf(psec(pv)) > k) || (nx && O.indexOf(psec(nx)) < k)) { a ? a.after(r) : L[0].before(r); r.scrollIntoView({ block: 'nearest' }); } renum(); }
  if (c === 'pall') { P.all = t.checked; plist(); } if (c === 'pf' && t.value) { S.pf = t.value; if (S.pt < S.pf) S.pt = add(S.pf, 27); render(); } if (c === 'pt' && t.value) { S.pt = t.value; if (S.pt < S.pf) S.pf = S.pt; if (days(S.pf, S.pt) > 366) { S.pt = add(S.pf, 366); toast('Se muestra un año como máximo'); } render(); } if (c === 'filt') { S.filt = t.value; render(); } if (c === 'nweeks') { S.nweeks = t.value; render(); } if (c === 'pfrom' && t.value) { S.week = monday(t.value); render(); }
  if (c === 'task') { const id = t.dataset.id, v = t.checked; mut([{ kind: 'cln', id: S.week, fn: d => { const x = d.tasks.find(x => x.id === id); if (x) x.done = v; return d; } }]); }
  if (c === 's89' && t.files[0]) {
    if (t.files[0].size > 140000) return toast('El archivo es demasiado grande para ser el S-89 individual.');
    try { let b = ''; for (const x of new Uint8Array(await t.files[0].arrayBuffer())) b += String.fromCharCode(x); const pdf = btoa(b); await s89Read(pdf); mut([{ kind: 'cfg', id: 's89', fn: () => ({ pdf }) }]); toast('Formulario S-89 guardado'); }
    catch (x) { toast(/^Ese PDF/.test(x.message) ? x.message : 'No se pudo leer ese PDF como formulario S-89.'); }
  }
  if (c === 'restore' && t.files[0]) { let j; try { j = JSON.parse(await t.files[0].text()); } catch {} if (!j?.docs) return toast('El archivo no es un respaldo de JW Programas'); ask('Restaurar respaldo', `Se reemplazará todo por el respaldo del ${String(j.at).slice(0, 10)} (${j.docs.length} registros).`, 'Reemplazar todo', async () => { try { await api('restore', { docs: j.docs }); S.srv = {}; S.rev = 0; await sync(); toast('Respaldo restaurado'); } catch (x) { toast(x.message); } }); }
});
addEventListener('beforeunload', e => { if (S.pend.length) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(true); });
setInterval(() => { if (!document.hidden) sync(true); }, 20000);

async function autoUpd() { // el administrador ve si hay versión nueva; en modo automático se instala sola
  if (!S.user?.admin || window.JWP_DEMO) return;
  try { const g = await api('upd_get'); if (g.mode === 'manual') return; const r = await api('upd_check'); if (!r.available) return;
    if (r.mode === 'auto') { await api('upd_install'); location.reload(); } else toast(`Hay una versión nueva: ${r.latest}`, 'Ver', () => { S.view = 'ajustes'; S.tab = 'upd'; X = { chk: r }; render(); }); } catch { /* sin repositorio o sin internet: no molestar */ }
}
(async () => {
  S.week = monday(today());
  try { const r = await api('boot'); if (r.install) { location.href = 'install.php'; return; } S.user = r.user; if (S.user) await sync(); render(); autoUpd(); }
  catch (e) { $('#app').innerHTML = `<div class="login"><form><h1>No se pudo abrir</h1><p class="err">${h(e.message)}</p><button class="btn p">Reintentar</button></form></div>`; }
})();
