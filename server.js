/*
  Pinoy Super Liga website server
  --------------------------------
  Serves the website and keeps all league data, photos and the admin password.
  Needs Node.js 18 or newer. No other packages are needed.

  Settings (environment variables):
    PORT            Port to listen on (default 3000; most hosts set this for you)
    DATA_DIR        Folder where data and photos are kept (default ./data).
                    On a host, point this at a persistent disk so nothing is lost on restarts.
    ADMIN_PASSWORD  The admin password. Used the first time the server starts.
                    Changing it later on your host resets the admin password to the new value
                    (use this if the password is forgotten).

  Commands:
    node server.js                         start the website
    node server.js import <backup.json>    load a "Download full backup" file into the database
    node server.js set-password <password> set a new admin password
*/
'use strict';
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const UPLOADS = path.join(DATA_DIR, 'uploads');
const BACKUPS = path.join(DATA_DIR, 'backups');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PORT = Number(process.env.PORT) || 3000;

/* ---------------- what can be read and written ---------------- */
// Everyone can read these. Only a signed-in admin can change them.
const PUBLIC_COLS = new Set(['seasons', 'teams', 'matches', 'photos', 'albums', 'decisions', 'news', 'joins', 'freeagents', 'partners', 'settings']);
// Only a signed-in admin can read or change these (contact details and team codes).
const ADMIN_COLS = new Set(['regs', 'teamcodes']);
// A visitor may write their OWN record (the one named with their browser id) in these.
const SELF_COLS = new Set(['regs', 'joins', 'freeagents']);
const ALL_COLS = new Set([...PUBLIC_COLS, ...ADMIN_COLS]);
const ID_RE = /^[\w.~:@+-]{1,200}$/;
const MAX_DOC = 400 * 1024;        // largest record, in bytes
const MAX_SELF_DOC = 60 * 1024;    // largest record a visitor can save
const MAX_UPLOAD = 15 * 1024 * 1024;
const SESSION_DAYS = 30;

/* ---------------- storage ---------------- */
fs.mkdirSync(UPLOADS, { recursive: true });
fs.mkdirSync(BACKUPS, { recursive: true });

function emptyDb() { return { cols: {}, meta: { clients: {}, sessions: {}, assets: {} } }; }
let DB = emptyDb();
if (fs.existsSync(DB_FILE)) {
  DB = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  DB.cols ||= {}; DB.meta ||= {}; DB.meta.clients ||= {}; DB.meta.sessions ||= {}; DB.meta.assets ||= {};
}
const col = name => (DB.cols[name] ||= {});

let saveTimer = null, saving = Promise.resolve();
function saveSoon() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => { saveTimer = null; saving = saving.then(saveNow).catch(e => console.error('SAVE FAILED', e)); }, 150);
}
async function saveNow() {
  const tmp = DB_FILE + '.tmp';
  const fh = await fsp.open(tmp, 'w');
  try { await fh.writeFile(JSON.stringify(DB)); await fh.sync(); } finally { await fh.close(); }
  await fsp.rename(tmp, DB_FILE);
}
function saveSync() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(DB)); fs.renameSync(tmp, DB_FILE);
}
// one copy of the database per day, the last 30 days kept
function dailyBackup() {
  try {
    if (!fs.existsSync(DB_FILE)) return;
    const f = path.join(BACKUPS, `db-${new Date().toISOString().slice(0, 10)}.json`);
    if (!fs.existsSync(f)) fs.copyFileSync(DB_FILE, f);
    const old = fs.readdirSync(BACKUPS).filter(n => /^db-\d{4}-\d\d-\d\d\.json$/.test(n)).sort().slice(0, -30);
    old.forEach(n => fs.unlinkSync(path.join(BACKUPS, n)));
  } catch (e) { console.error('backup failed', e); }
}

/* ---------------- passwords and sessions ---------------- */
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
function hashPassword(pw, salt = crypto.randomBytes(16).toString('base64'), iter = 210000) {
  return { salt, iter, hash: crypto.pbkdf2Sync(String(pw), Buffer.from(salt, 'base64'), iter, 32, 'sha256').toString('base64') };
}
function checkPassword(pw) {
  const a = DB.meta.admin; if (!a) return false;
  const h = crypto.pbkdf2Sync(String(pw), Buffer.from(a.salt, 'base64'), a.iter, 32, 'sha256');
  const want = Buffer.from(a.hash, 'base64');
  return h.length === want.length && crypto.timingSafeEqual(h, want);
}
function setPassword(pw) { DB.meta.admin = { ...hashPassword(pw), at: new Date().toISOString() }; DB.meta.sessions = {}; }
// ADMIN_PASSWORD from the host: used at first start, and again whenever its value is changed
if (process.env.ADMIN_PASSWORD) {
  const seen = sha('psl-env:' + process.env.ADMIN_PASSWORD);
  if (!DB.meta.admin || DB.meta.envSeen !== seen) {
    if (DB.meta.admin) console.log('ADMIN_PASSWORD changed on the host: admin password reset.');
    setPassword(process.env.ADMIN_PASSWORD); DB.meta.envSeen = seen; saveSync();
  }
}
function newSession() {
  const token = crypto.randomBytes(32).toString('base64url');
  DB.meta.sessions[sha(token)] = { exp: Date.now() + SESSION_DAYS * 864e5 };
  saveSoon(); return token;
}
function isAdmin(req) {
  const m = /^Bearer (\S+)$/.exec(req.headers.authorization || ''); if (!m) return false;
  const s = DB.meta.sessions[sha(m[1])];
  if (!s) return false;
  if (s.exp < Date.now()) { delete DB.meta.sessions[sha(m[1])]; saveSoon(); return false; }
  return true;
}
// a visitor's browser id: proven by a secret key kept in their browser, remembered on first save
function clientOf(req, register) {
  const id = String(req.headers['x-client-id'] || ''), key = String(req.headers['x-client-key'] || '');
  if (!/^c[\w-]{20,40}$/.test(id) || key.length < 20 || key.length > 100) return null;
  const known = DB.meta.clients[id];
  if (known) return known === sha(key) ? id : null;
  if (!register) return null;
  DB.meta.clients[id] = sha(key); saveSoon(); return id;
}
// login attempts: at most 8 a minute from one address
const tries = new Map();
function tooMany(ip) {
  const now = Date.now(), t = (tries.get(ip) || []).filter(x => now - x < 60000);
  t.push(now); tries.set(ip, t); return t.length > 8;
}

/* ---------------- live updates ---------------- */
const listeners = new Set();
function changed(c, id) {
  const msg = `event: change\ndata: ${JSON.stringify({ col: c, id })}\n\n`;
  for (const res of listeners) { try { res.write(msg); } catch { } }
}
setInterval(() => { for (const res of listeners) { try { res.write(': ping\n\n'); } catch { } } }, 25000);

/* ---------------- helpers ---------------- */
class HttpError extends Error { constructor(status, code, message) { super(message || code); this.status = status; this.code = code; } }
function send(res, status, body, headers = {}) {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(data);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { reject(new HttpError(413, 'too_large', 'That is too large.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJson(req, limit = MAX_DOC + 1024) {
  const b = await readBody(req, limit);
  try { return JSON.parse(b.toString('utf8') || '{}'); } catch { throw new HttpError(400, 'bad_json'); }
}
const isPlain = v => v && typeof v === 'object' && !Array.isArray(v);
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// a player may only join a team's roster with that team's code
function checkJoin(uid, next) {
  const prev = col('joins')[uid]?.seasons || {}, reg = col('regs')[uid] || {};
  for (const [sid, e] of Object.entries(next.seasons || {})) {
    if (!isPlain(e) || !e.teamId) throw new HttpError(400, 'invalid_argument', 'Bad roster entry.');
    if (prev[sid]?.teamId === e.teamId) continue;
    const t = col('teams')[e.teamId];
    if (!t || t.seasonId !== sid || !t.codeHash || !t.codeSalt) throw new HttpError(403, 'permission_denied', 'That team cannot be joined.');
    const code = normCode(reg.entries?.[sid]?.code);
    const h = crypto.pbkdf2Sync(code, Buffer.from(t.codeSalt, 'base64'), Number(t.codeIter) || 60000, 32, 'sha256').toString('base64');
    if (!code || h !== t.codeHash) throw new HttpError(403, 'permission_denied', 'That team code is not right.');
  }
}

/* ---------------- API ---------------- */
async function api(req, res, parts) {
  const admin = isAdmin(req);
  const [, what, c, id] = parts;           // /api/<what>/<c>/<id>
  const m = req.method;

  if (what === 'me' && m === 'GET') return send(res, 200, { admin });

  if (what === 'login' && m === 'POST') {
    const ip = req.socket.remoteAddress || '';
    if (tooMany(ip)) throw new HttpError(429, 'rate_limited', 'Too many tries. Wait a minute and try again.');
    const { password } = await readJson(req, 4096);
    if (!DB.meta.admin) throw new HttpError(503, 'no_password', 'No admin password has been set on the server yet.');
    if (!checkPassword(password || '')) { await new Promise(r => setTimeout(r, 600)); throw new HttpError(401, 'wrong_password', 'That password is not right.'); }
    return send(res, 200, { token: newSession() });
  }
  if (what === 'logout' && m === 'POST') {
    const t = /^Bearer (\S+)$/.exec(req.headers.authorization || '');
    if (t) { delete DB.meta.sessions[sha(t[1])]; saveSoon(); }
    return send(res, 200, { ok: true });
  }
  if (what === 'password' && m === 'POST') {
    if (!admin) throw new HttpError(401, 'unauthenticated', 'Sign in to admin first.');
    const { current, next } = await readJson(req, 4096);
    if (!checkPassword(current || '')) throw new HttpError(403, 'wrong_password', 'The current password is not right.');
    if (String(next || '').length < 8) throw new HttpError(400, 'invalid_argument', 'Use at least 8 characters.');
    setPassword(next); saveSoon();
    return send(res, 200, { token: newSession() });   // other admins are signed out; this one stays in
  }

  if (what === 'live' && m === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 3000\n\n'); listeners.add(res);
    req.on('close', () => listeners.delete(res)); return;
  }

  if (what === 'col' && m === 'GET') {
    if (!ALL_COLS.has(c)) throw new HttpError(404, 'not_found');
    if (ADMIN_COLS.has(c) && !admin) throw new HttpError(403, 'permission_denied');
    return send(res, 200, Object.entries(col(c)).map(([k, v]) => ({ id: k, data: v })));
  }

  if (what === 'doc') {
    if (c === 'adminlock') {   // kept for the admin page: the password itself now lives on the server
      if (m !== 'GET') throw new HttpError(403, 'permission_denied');
      return send(res, 200, admin ? { exists: true, data: { server: true } } : { exists: false });
    }
    if (!ALL_COLS.has(c) || !ID_RE.test(id || '')) throw new HttpError(404, 'not_found');
    if (c === 'settings' && id !== 'league') throw new HttpError(404, 'not_found');
    const self = SELF_COLS.has(c) ? clientOf(req, m !== 'GET') : null;
    const mine = self && self === id;
    if (m === 'GET') {
      if (ADMIN_COLS.has(c) && !admin && !mine) {
        // a visitor asking for their own record before they have saved anything: there is none yet
        if (SELF_COLS.has(c) && req.headers['x-client-id'] === id && !DB.meta.clients[id]) return send(res, 200, { exists: false });
        throw new HttpError(403, 'permission_denied');
      }
      const d = col(c)[id];
      return send(res, 200, d ? { exists: true, data: d } : { exists: false });
    }
    if (!admin && !mine) throw new HttpError(403, 'permission_denied', 'You do not have permission to do that.');
    if (m === 'DELETE') { delete col(c)[id]; saveSoon(); changed(c, id); return send(res, 200, { ok: true }); }
    if (m === 'PUT' || m === 'PATCH') {
      const raw = await readBody(req, MAX_DOC + 1024);
      if (!admin && raw.length > MAX_SELF_DOC) throw new HttpError(413, 'too_large', 'That is too large.');
      let data; try { data = JSON.parse(raw.toString('utf8')); } catch { throw new HttpError(400, 'bad_json'); }
      if (!isPlain(data)) throw new HttpError(400, 'invalid_argument');
      const cur = col(c)[id];
      if (m === 'PATCH' && !cur) throw new HttpError(404, 'not_found', 'That record no longer exists.');
      const next = m === 'PATCH' ? { ...cur, ...data } : data;
      if (!admin && c === 'joins') checkJoin(id, next);
      col(c)[id] = next; saveSoon(); changed(c, id);
      return send(res, 200, { ok: true });
    }
  }

  if (what === 'assets') {
    if (!admin) throw new HttpError(403, 'permission_denied', 'Sign in to admin first.');
    if (m === 'POST' && !c) {
      const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (!/^image\/(png|jpeg|gif|webp|svg\+xml|avif)$/.test(type)) throw new HttpError(415, 'unsupported_type', 'Use a PNG, JPG, GIF, WebP or SVG image.');
      const body = await readBody(req, MAX_UPLOAD);
      if (!body.length) throw new HttpError(400, 'invalid_argument', 'The file is empty.');
      const aid = crypto.randomBytes(16).toString('hex');
      await fsp.writeFile(path.join(UPLOADS, aid), body);
      DB.meta.assets[aid] = { type, size: body.length, at: new Date().toISOString(), name: String(req.headers['x-filename'] || '').slice(0, 200) };
      saveSoon(); return send(res, 200, { id: aid, url: '/_blob/' + aid });
    }
    if (m === 'DELETE' && /^[a-f0-9]{32}$/.test(c || '')) {
      delete DB.meta.assets[c]; await fsp.rm(path.join(UPLOADS, c), { force: true }); saveSoon();
      return send(res, 200, { ok: true });
    }
  }
  throw new HttpError(404, 'not_found');
}

/* ---------------- website files ---------------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.gif': 'image/gif', '.woff2': 'font/woff2' };
// clean page addresses: /schedule shows schedule.html
const PAGES = { '/': 'index.html', '/schedule': 'schedule.html', '/standings': 'standings.html', '/playoffs': 'playoffs.html', '/teams': 'teams.html', '/free-agents': 'free-agents.html', '/register': 'register.html', '/gallery': 'gallery.html', '/past-seasons': 'past-seasons.html', '/rules': 'rules.html', '/admin': 'admin.html' };
const SECURITY = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' };

async function serveFile(res, file, extra = {}) {
  const st = await fsp.stat(file).catch(() => null);
  if (!st || !st.isFile()) return false;
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const cache = /\.(html|js|css)$/.test(file) ? 'no-cache' : 'public, max-age=86400';
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': cache, ...SECURITY, ...extra });
  fs.createReadStream(file).pipe(res); return true;
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  let p = decodeURIComponent(url.pathname);
  try {
    if (p.startsWith('/api/')) return await api(req, res, p.split('/').slice(1).map(s => s || undefined));
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'method_not_allowed');
    const blob = /^\/_blob\/([a-f0-9]{32})$/.exec(p);
    if (blob) {
      const a = DB.meta.assets[blob[1]];
      if (a && await serveFile(res, path.join(UPLOADS, blob[1]), { 'Content-Type': a.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" })) return;
      throw new HttpError(404, 'not_found');
    }
    if (p.length > 1 && p.endsWith('/')) { res.writeHead(301, { Location: p.replace(/\/+$/, '') + url.search }); return res.end(); }
    if (p.endsWith('.html')) {   // old .html addresses go to the clean address
      const clean = Object.keys(PAGES).find(k => PAGES[k] === p.slice(1));
      if (clean) { res.writeHead(301, { Location: clean + url.search }); return res.end(); }
    }
    const page = PAGES[p.replace(/\/+$/, '') || '/'];
    const file = path.join(PUBLIC, page || p);
    if (!file.startsWith(PUBLIC + path.sep) || path.basename(file).startsWith('.')) throw new HttpError(404, 'not_found');
    if (await serveFile(res, file)) return;
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...SECURITY });
    res.end('<!doctype html><meta charset="utf-8"><title>Not found</title><p style="font-family:sans-serif">Page not found. <a href="/">Go to the home page</a></p>');
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e);
    if (!res.headersSent) send(res, e.status || 500, { error: e.code || 'server_error', message: e.status ? e.message : 'Something went wrong on the server.' });
    else res.end();
  }
}

/* ---------------- commands ---------------- */
const [cmd, arg] = process.argv.slice(2);
if (cmd === 'set-password') {
  if (!arg || arg.length < 8) { console.error('Give a password of at least 8 characters: node server.js set-password "new password"'); process.exit(1); }
  setPassword(arg); saveSync(); console.log('Admin password changed. Everyone signed in to admin has been signed out.');
  process.exit(0);
}
function importBackup(file) {
  const b = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!b.collections) throw new Error('That file is not a league backup.');
  if (fs.existsSync(DB_FILE)) fs.copyFileSync(DB_FILE, path.join(BACKUPS, `db-before-import-${Date.now()}.json`));
  let n = 0;
  for (const [c, rows] of Object.entries(b.collections)) {
    if (!ALL_COLS.has(c)) continue;
    DB.cols[c] = {};
    for (const r of rows) { const { id, ...d } = r; if (ID_RE.test(id || '')) { DB.cols[c][id] = d; n++; } }
  }
  if (b.settings) DB.cols.settings = { league: b.settings };
  // photos and logos that came with the backup (a folder named "uploads" beside it)
  const up = path.join(path.dirname(path.resolve(file)), 'uploads');
  const TYPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', avif: 'image/avif' };
  let pics = 0;
  if (fs.existsSync(up)) for (const f of fs.readdirSync(up)) {
    const mm = /^([a-f0-9]{32})\.(png|jpe?g|gif|webp|svg|avif)$/.exec(f); if (!mm) continue;
    const dest = path.join(UPLOADS, mm[1]);
    fs.copyFileSync(path.join(up, f), dest);
    DB.meta.assets[mm[1]] = { type: TYPE[mm[2]], size: fs.statSync(dest).size, at: new Date().toISOString() };
    pics++;
  }
  DB.meta.starterDone = true; saveSync();
  return `Imported ${n} records and the settings${pics ? `, plus ${pics} photos and logos` : ''}.`;
}
if (cmd === 'import') {
  if (!arg) { console.error('Usage: node server.js import "League backup.json"'); process.exit(1); }
  try { console.log(importBackup(arg)); } catch (e) { console.error(e.message); process.exit(1); }
  process.exit(0);
}
// very first start: load the league data that came with the website (starter-data folder)
const STARTER = path.join(ROOT, 'starter-data', 'League backup.json');
if (!DB.meta.starterDone && !Object.keys(DB.cols).length && fs.existsSync(STARTER)) {
  DB.meta.starterDone = true;
  try { console.log('First start: ' + importBackup(STARTER)); } catch (e) { console.error('Could not load starter data:', e.message); }
}

const server = http.createServer((req, res) => { handle(req, res); });
server.requestTimeout = 120000;
server.listen(PORT, () => {
  console.log(`Pinoy Super Liga website running on http://localhost:${PORT}`);
  console.log(`Data folder: ${DATA_DIR}`);
  if (!DB.meta.admin) console.log('No admin password yet: set ADMIN_PASSWORD, or run  node server.js set-password "your password"');
});
dailyBackup(); setInterval(dailyBackup, 6 * 3600e3);
// expired admin sign-ins are cleared once a day
setInterval(() => { const now = Date.now(); for (const [k, s] of Object.entries(DB.meta.sessions)) if (s.exp < now) delete DB.meta.sessions[k]; saveSoon(); }, 864e5);
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { try { saveSync(); } catch (e) { console.error(e); } process.exit(0); });
