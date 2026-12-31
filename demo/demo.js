/* Lapisan demo Sales Center. Dipasang sebagai skrip pertama di setiap halaman:
   1. semua permintaan ke server data dijawab mesin demo di browser (mesin.js), tidak ada yang keluar ke database toko;
   2. jam dan tanggal dikunci ke saat data disalin;
   3. login diganti pilihan level dan user (pilih.js, hanya di halaman portal). */
(function (w) {
  const BASE = 'https://demo.invalid', T0 = Date.UTC(2026, 11, 31, 6, 16);   // 31 Des 2026 13.16 WIB
  const cari = () => { let h = w; for (;;) { try { if (h.DEMO) return h.DEMO; if (h === h.parent) return null; h = h.parent; } catch (e) { return null; } } };
  let H = cari(); const portal = !H && !!document.querySelector('script[data-portal]');
  if (!H && !portal) { const s = document.currentScript.src; w.stop(); location.replace(new URL('../index.html', s).href); return; }

  /* ---- inti, hidup di halaman portal dan dipakai semua halaman di dalamnya ---- */
  if (portal) {
    const kini = Date.now(), simpan = new Map(), KS = 'demo-sales-center';
    try { Object.entries(JSON.parse(sessionStorage.getItem(KS) || '{}')).forEach(([k, v]) => simpan.set(k, v)); } catch (e) { /* abaikan */ }
    const tulis = () => { try { sessionStorage.setItem(KS, JSON.stringify(Object.fromEntries(simpan))); } catch (e) { /* abaikan */ } };
    ['sales-cache2', 'sales-cache', 'odol-antre'].forEach(n => { try { indexedDB.deleteDatabase('demo-' + n); } catch (e) { /* abaikan */ } });
    const file = new Map(), tunggu = new Map(), dengar = new Set(); let no = 0, st = { n: 0, dari: 0, siap: false, gagal: '' };
    const kabar = () => dengar.forEach(f => f(st));
    const src = new URL('mesin.js', document.currentScript.src).href;
    const wk = new Worker(src, { type: 'module' });
    wk.onerror = e => { st = { ...st, gagal: e.message || 'Mesin demo tidak bisa dijalankan di browser ini' }; kabar(); };
    wk.onmessage = e => { const d = e.data;
      if (d.jenis === 'muat') st = { ...st, n: d.n, dari: d.dari }; else if (d.jenis === 'siap') st = { ...st, siap: true }; else if (d.jenis === 'gagal') st = { ...st, gagal: d.pesan };
      else { const f = tunggu.get(d.id); tunggu.delete(d.id); if (f) f(d); return; } kabar(); };
    // versi berkode (kunci.js ada): mesin baru mulai setelah kode presentasi benar
    const mulai = kunci => wk.postMessage({ jenis: 'mulai', geser: kini - T0, ukuran: w.DEMO_UKURAN || 0, kunci }); if (!w.DEMO_KUNCI) mulai();
    H = w.DEMO = { mulai, geser: kini - T0, simpan, tulis, file, status: () => st, dengar: f => { dengar.add(f); f(st); },
      tanya: p => new Promise(ok => { const id = ++no; tunggu.set(id, ok); wk.postMessage({ ...p, id }); }) };
  }

  /* ---- jam terkunci ---- */
  const Asli = w.Date, kini = () => Asli.now() - H.geser;
  w.Date = class Date extends Asli { constructor(...a) { if (a.length) super(...a); else super(kini()); } static now() { return kini(); } };

  /* ---- penyimpanan terpisah: login aplikasi asli di HP yang sama tidak pernah tersentuh ---- */
  const toko = { getItem: k => H.simpan.has(String(k)) ? H.simpan.get(String(k)) : null, setItem: (k, v) => { H.simpan.set(String(k), String(v)); H.tulis(); }, removeItem: k => { H.simpan.delete(String(k)); H.tulis(); },
    clear: () => { H.simpan.clear(); H.tulis(); }, key: i => [...H.simpan.keys()][i] ?? null, get length() { return H.simpan.size; } };
  Object.defineProperty(w, 'localStorage', { configurable: true, get: () => toko });
  try { const P = w.IDBFactory.prototype, b = P.open, h = P.deleteDatabase; P.open = function (n, ...a) { return b.call(this, 'demo-' + n, ...a); }; P.deleteDatabase = function (n) { return h.call(this, 'demo-' + n); }; } catch (e) { /* abaikan */ }
  try { const diam = new Promise(() => {}); Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { register: () => diam, ready: diam, controller: null, addEventListener() {}, removeEventListener() {}, getRegistration: async () => undefined, getRegistrations: async () => [] } }); } catch (e) { /* abaikan */ }
  // beberapa penampil memblokir kotak konfirmasi bawaan (langsung menjawab "tidak"): di demo dianggap setuju
  const tanya = w.confirm && w.confirm.bind(w); w.confirm = t => { const a = performance.now(); let v = false; try { v = tanya(t); } catch (e) { /* diblokir */ } return v || performance.now() - a < 25; };

  /* ---- jaringan ---- */
  const asli = w.fetch.bind(w), J = (st, v) => new Response(st === 204 ? null : typeof v === 'string' ? v : JSON.stringify(v), { status: st, headers: { 'content-type': 'application/json' } });
  const akun = () => { try { return JSON.parse(H.simpan.get('absensi-auth') || 'null'); } catch (e) { return null; } };
  const FOTO = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#dfe6ef"/><path d="M200 320l80-100 60 70 40-45 70 75z" fill="#a9b8ca"/><circle cx="400" cy="180" r="26" fill="#a9b8ca"/><text x="320" y="390" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#4b5b70">Foto tidak disertakan di demo</text></svg>';
  async function server(url, m, h, body) {
    const u = new URL(url), p = u.pathname;
    if (p.startsWith('/rest/v1/')) {
      const t = (h.get('authorization') || '').split('.')[1]; let uid = ''; try { uid = JSON.parse(atob(t)).sub || ''; } catch (e) { /* tanpa login */ }
      if (p.endsWith('/rpc/pov_boleh')) return J(200, 'false');
      const satu = /vnd\.pgrst\.object/.test(h.get('accept') || '');
      const r = await H.tanya({ m, url, uid, body, pra: satu ? 'satu' : h.get('prefer') || '' }); return J(r.st, r.v);
    }
    if (p.startsWith('/auth/v1/')) { const s = akun(); if (p.endsWith('/logout')) return J(204); if (p.endsWith('/health')) return J(200, {}); if (!s) return J(400, { error: 'invalid_grant', message: 'Pilih user di halaman awal demo' }); return J(200, p.endsWith('/user') ? s.user : s); }
    if (p.startsWith('/storage/v1/object/')) {
      const k = p.slice(19).replace(/^(authenticated|public)\//, '');
      if (m === 'POST' && !k.startsWith('sign/')) { H.file.set(k, body); return J(200, { Key: k }); }
      if (k.startsWith('sign/')) return J(200, m === 'POST' && body ? (JSON.parse(body).paths || []).map(x => ({ path: x, signedURL: null, error: 'Tidak ada di demo' })) : {});
      if (m === 'DELETE') { H.file.delete(k); return J(200, []); }
      const f = H.file.get(k); return new Response(f || new Blob([FOTO], { type: 'image/svg+xml' }), { status: 200, headers: { 'content-type': f && f.type || 'image/svg+xml' } });
    }
    return J(200, {});
  }
  const LUAR = /^https:\/\/(cdn\.jsdelivr\.net|nominatim\.openstreetmap\.org|tile\.openstreetmap\.org)\//;
  w.fetch = async function (i, o) {
    const R = typeof Request !== 'undefined' && i instanceof Request, url = R ? i.url : String(i);
    if (url.startsWith(BASE)) { const h = new Headers(o && o.headers || (R ? i.headers : {})), m = (o && o.method || (R ? i.method : 'GET')).toUpperCase(); return server(url, m, h, o && o.body != null ? o.body : R && m !== 'GET' ? await i.text() : null); }
    if (/^https?:/.test(url) && new URL(url).origin !== location.origin && !LUAR.test(url)) throw new TypeError('Demo tidak tersambung ke layanan luar');
    return asli(i, o);
  };
})(window);
