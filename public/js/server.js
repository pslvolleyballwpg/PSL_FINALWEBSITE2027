/* Pinoy Super Liga: connects the pages to the league's own server (server.js).
   Gives the rest of the site its data, live updates, photo uploads, file downloads and the admin sign-in. */
(() => {
  'use strict';
  const store = (() => { try { const k = '__t'; localStorage.setItem(k, k); localStorage.removeItem(k); return localStorage; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();
  const rnd = n => { const a = crypto.getRandomValues(new Uint8Array(n)); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

  // this browser's own id (used for the visitor's registration) and its secret key
  let me = null; try { me = JSON.parse(store.getItem('psl-client') || 'null'); } catch { }
  if (!me || !/^c[\w-]{20,40}$/.test(me.id || '') || !me.key) { me = { id: 'c' + rnd(18), key: rnd(30) }; store.setItem('psl-client', JSON.stringify(me)); }
  let token = store.getItem('psl-admin') || '';

  const err = (code, message) => Object.assign(new Error(message || code), { code });
  async function req(method, url, body, headers = {}) {
    const h = { 'X-Client-Id': me.id, 'X-Client-Key': me.key, ...headers };
    if (token) h.Authorization = 'Bearer ' + token;
    if (body !== undefined && !(body instanceof Blob) && !(body instanceof ArrayBuffer)) { h['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
    let r;
    try { r = await fetch(url, { method, headers: h, body, cache: 'no-store' }); }
    catch { throw err('unavailable', 'Could not reach the league server.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 401 && token && j.error === 'unauthenticated') { token = ''; store.removeItem('psl-admin'); }
      throw err(j.error === 'permission_denied' ? 'invalid_argument' : (j.error || 'server_error'), j.message);
    }
    return j;
  }

  /* ---------- live updates: the server says which part changed, the page fetches it again ---------- */
  const watchers = new Map();   // collection name -> Set of refresh functions
  let es = null, wasDown = false;
  function live() {
    if (es || typeof EventSource === 'undefined') return;
    es = new EventSource('/api/live');
    es.addEventListener('change', e => { let d = {}; try { d = JSON.parse(e.data); } catch { } (watchers.get(d.col) || []).forEach(f => f(d.id)); });
    es.onerror = () => { wasDown = true; };
    es.onopen = () => { if (wasDown) { wasDown = false; watchers.forEach(set => set.forEach(f => f())); } };
  }
  function watch(c, f) { if (!watchers.has(c)) watchers.set(c, new Set()); watchers.get(c).add(f); live(); return () => watchers.get(c).delete(f); }
  const later = f => { let t = 0; return id => { clearTimeout(t); t = setTimeout(() => f(id), 60); }; };

  const docSnap = (id, r) => ({ id, exists: !!r.exists, data: () => (r.exists ? JSON.parse(JSON.stringify(r.data)) : undefined), metadata: { fromCache: false } });
  const colSnap = rows => ({ docs: rows.map(x => ({ id: x.id, exists: true, data: () => x.data })), size: rows.length, empty: !rows.length, metadata: { fromCache: false } });
  const enc = s => s.split('/').map(encodeURIComponent).join('/');

  function doc(p) {
    const [c, id] = String(p).split('/'), url = '/api/doc/' + enc(c + '/' + id);
    return {
      id,
      get: async () => docSnap(id, await req('GET', url)),
      set: async d => { await req('PUT', url, d); },
      update: async d => { await req('PATCH', url, d); },
      delete: async () => { await req('DELETE', url); },
      onSnapshot(next, onErr) {
        let gone = false;
        const pull = async () => { try { const s = docSnap(id, await req('GET', url)); if (!gone) next(s); } catch (e) { if (!gone) onErr?.(e); } };
        const stop = watch(c, later(changedId => { if (changedId === undefined || changedId === id) pull(); }));
        pull(); return () => { gone = true; stop(); };
      }
    };
  }
  function collection(c) {
    const url = '/api/col/' + encodeURIComponent(c);
    return {
      get: async () => colSnap(await req('GET', url)),
      onSnapshot(next, onErr) {
        let gone = false;
        const pull = async () => { try { const s = colSnap(await req('GET', url)); if (!gone) next(s); } catch (e) { if (!gone) onErr?.(e); } };
        const stop = watch(c, later(pull));
        pull(); return () => { gone = true; stop(); };
      }
    };
  }
  const db = { doc, collection };

  // is this browser signed in to admin? asked once when the page opens
  const adminCheck = token ? req('GET', '/api/me').then(r => { if (!r.admin) { token = ''; store.removeItem('psl-admin'); } return !!r.admin; }).catch(() => false) : Promise.resolve(false);
  const user = {
    canEdit: () => adminCheck,
    isOwner: () => adminCheck,
    id: async () => me.id,
    email: async () => null
  };

  const assets = {
    async upload(file) {
      return req('POST', '/api/assets', file, { 'Content-Type': file.type || 'application/octet-stream', 'X-Filename': encodeURIComponent(file.name || '') });
    },
    async delete(id) { await req('DELETE', '/api/assets/' + encodeURIComponent(id)); }
  };

  const downloads = {
    async save({ filename, data, mimeType }) {
      const type = mimeType || (/\.xlsx$/i.test(filename) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : /\.json$/i.test(filename) ? 'application/json' : 'application/octet-stream');
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
      const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  };

  window.claude = { use: async name => ({ db, user, assets, downloads })[name] || null };

  // admin sign-in with the league's shared admin password
  window.PSL = {
    async login(password) { const r = await req('POST', '/api/login', { password }); token = r.token; store.setItem('psl-admin', token); },
    async logout() { try { await req('POST', '/api/logout'); } catch { } token = ''; store.removeItem('psl-admin'); },
    async changePassword(current, next) { const r = await req('POST', '/api/password', { current, next }); token = r.token; store.setItem('psl-admin', token); }
  };
})();
