/* Layar depan demo: pilih level, lalu pilih user. Tidak ada kata sandi. Daftarnya dari pengguna.js (karyawan pada saat data dikunci). */
(function (w) {
  const D = w.DEMO, U = w.DEMO_PENGGUNA, esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = [
    ['store_manager', 'Store Manager', 'Seluruh toko: semua zona, margin, stok, persetujuan'],
    ['manager', 'Manager', 'Seluruh toko: laporan semua zona dan persetujuan'],
    ['hr', 'HR', 'Laporan toko (hanya melihat) dan data absensi'],
    ['team_leader', 'Team Leader', 'Zona atau bagiannya sendiri dan timnya'],
    ['sales', 'Sales', 'Target, nota, dan brand miliknya sendiri'],
    ['staff', 'Staff bagian lain', 'Gudang, Kasir, Admin, CS-PnD, LP: inventory dan absensi'],
    ['tamu', 'Tamu', 'Membaca semua laporan, tidak bisa mengubah']];
  const lv = u => u.r === 'staff' && u.d === 'Sales' ? 'sales' : u.r, NAMA = Object.fromEntries(L.map(x => [x[0], x[1]]));
  const css = document.createElement('style');
  css.textContent = 'body.pilih{overflow:hidden}.install,.a2hs{display:none!important}' +
    '.dm{position:fixed;inset:0;z-index:200;background:#f4f6fa;overflow-y:auto;display:none}.pilih .dm{display:block}' +
    '.dm-a{background:var(--blue);color:#fff}.dm-w{max-width:1100px;margin:0 auto;padding:0 18px}.dm-a .dm-w{padding-top:22px;padding-bottom:22px}' +
    '.dm-a h1{font-size:clamp(24px,4vw,34px);line-height:1.12;margin:14px 0 6px}.dm-a p{margin:0;max-width:62ch;font-size:15px;line-height:1.5}.dm-a .stripe{margin:0}' +
    '.dm-m{padding-top:20px;padding-bottom:40px;display:grid;grid-template-columns:minmax(260px,330px) minmax(0,1fr);gap:24px;align-items:start}' +
    '.dm h2{font-size:17px;margin:0 0 10px}.dm-l{display:grid;gap:8px}' +
    '.dm-l button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;text-align:left;width:100%;border:1px solid #cfd8e3;background:#fff;color:var(--ink);border-radius:12px;padding:11px 14px;font:inherit;cursor:pointer;min-height:44px}' +
    '.dm-l b{font-size:15px}.dm-l small{grid-column:1/-1;font-size:13px;line-height:1.4;color:var(--muted)}.dm-l i{font-style:normal;font-size:13px;color:var(--muted)}' +
    '.dm-l button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}.dm-l button[aria-pressed=true] :is(small,i){color:#dbe7f8}' +
    '.dm-u{background:#fff;border:1px solid #cfd8e3;border-radius:14px;padding:16px}.dm-u input{width:100%;height:46px;border:1px solid #b9c5d4;border-radius:10px;padding:0 12px;font:16px system-ui,sans-serif;margin-bottom:6px}' +
    '.dm-u h3{font-size:13px;color:var(--muted);margin:14px 0 6px;font-weight:600}.dm-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}' +
    '.dm-g button{display:flex;align-items:center;gap:10px;min-height:56px;text-align:left;border:1px solid var(--line);background:#fff;color:inherit;border-radius:10px;padding:7px 10px;font:inherit;cursor:pointer}.dm-g button:hover:enabled{border-color:var(--blue);background:#f1f6fd}.dm-g button:disabled{color:#5d6b7c;background:#f6f8fb;cursor:default}' +
    '.dm-g .uav{background:var(--blue);color:#fff;width:34px;height:34px;font-size:12px}.dm-g button:disabled .uav{background:#8c99a9}.dm-g span:last-child{min-width:0}.dm-g b{display:block;font-size:14px;line-height:1.25;overflow-wrap:anywhere}.dm-g small{font-size:12.5px;color:var(--muted)}' +
    '.dm :focus-visible,.dm-b :focus-visible{outline:3px solid #ffcc00;outline-offset:1px}' +
    '.dm-s{position:sticky;bottom:0;background:#073a7a;color:#fff;font-size:14px}.dm-s .dm-w{padding-top:10px;padding-bottom:10px}.dm-s div div{height:6px;border-radius:3px;background:rgba(255,255,255,.25);margin-top:6px;overflow:hidden}.dm-s i{display:block;height:100%;background:var(--yellow);width:0}.dm-s.ok{display:none}' +
    '.dm-b{display:flex;align-items:center;gap:10px;background:var(--yellow);color:#1b2430;padding:0 12px;height:44px;font-size:13px;line-height:1.2}.dm-b div{flex:1;min-width:0}.dm-b b,.dm-b span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dm-b b{font-size:13.5px}' +
    '.dm-b button{flex:none;height:34px;border:0;border-radius:8px;background:#1b2430;color:#fff;font:600 13px system-ui,sans-serif;padding:0 12px;cursor:pointer}' +
    '.viewer.emb iframe{height:calc(100vh - 110px)!important;height:calc(100dvh - 110px)!important}' +
    '@media (max-width:760px){.dm-m{grid-template-columns:minmax(0,1fr);gap:18px}.dm-l{grid-template-columns:repeat(2,minmax(0,1fr))}.dm-l small{display:none}.dm-l button{padding:10px 12px;align-items:center}.dm-g{grid-template-columns:minmax(0,1fr)}.dm-a p{font-size:14.5px}}';
  document.head.appendChild(css);

  let level = 'store_manager', q = '', K = w.DEMO_K || null, masuk = null;
  const dm = document.createElement('div'); dm.className = 'dm'; dm.setAttribute('role', 'dialog'); dm.setAttribute('aria-label', 'Pilih user demo');
  dm.innerHTML = '<div class="dm-a"><div class="dm-w"><span class="mark">MITRA<b>10</b></span><h1>Demo Digital Sales Center</h1><p>Pilih level, lalu pilih user. Aplikasi langsung terbuka seperti yang dilihat orang itu, tanpa login. Data dikunci pada 31 Desember 2026 pukul 13.16 WIB dan terpisah dari aplikasi toko.</p></div><div class="stripe"></div></div>' +
    '<div class="dm-w dm-m"><section><h2>1. Masuk sebagai level</h2><div class="dm-l"></div></section><section><h2>2. Pilih user</h2><div class="dm-u"><input id="dmCari" type="search" placeholder="Cari nama, NIK, atau brand" aria-label="Cari user" autocomplete="off"><div id="dmDaftar"></div></div></section></div>' +
    '<div class="dm-s" role="status"><div class="dm-w"><span></span><div><i></i></div></div></div>';
  document.body.appendChild(dm);
  const $ = s => dm.querySelector(s), ini = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  const jml = l => U.filter(u => lv(u) === l && u.u).length;
  function gambar() {
    $('.dm-l').innerHTML = L.map(x => '<button type="button" data-l="' + x[0] + '" aria-pressed="' + (x[0] === level) + '"><b>' + x[1] + '</b><i>' + (jml(x[0]) > 1 ? jml(x[0]) + ' user' : '') + '</i><small>' + x[2] + '</small></button>').join('');
    daftar();
  }
  function daftar() {
    // saat mencari, semua level ikut dicari supaya nama siapa pun ketemu
    const A = U.filter(u => q ? (u.n + ' ' + u.k + ' ' + (u.b || '') + ' ' + (u.z || '')).toLowerCase().includes(q) : lv(u) === level), G = new Map();
    for (const u of A) { const g = q ? NAMA[lv(u)] : !u.u ? 'Belum aktivasi akun' : u.t === 0 ? 'Belum ada target bulan ini' : /^ZONA|PROJECT/.test(u.z || '') ? u.z.replace('ZONA', 'Zona').replace('PROJECT', 'Project') : lv(u) === 'sales' ? 'Sales lainnya' : u.d; if (!G.has(g)) G.set(g, []); G.get(g).push(u); }
    $('#dmDaftar').innerHTML = [...G].sort((a, b) => /^(Belum|Sales l)/.test(a[0]) - /^(Belum|Sales l)/.test(b[0]) || (a[0] < b[0] ? -1 : 1)).map(([g, a], i, S) => (S.length > 1 || q ? '<h3>' + esc(g) + '</h3>' : '') + '<div class="dm-g">' + a.sort((x, y) => !!y.u - !!x.u || (x.n < y.n ? -1 : 1)).map(u =>
      '<button type="button" data-u="' + esc(u.u || '') + '"' + (u.u ? '' : ' disabled') + '><span class="uav">' + esc(ini(u.n)) + '</span><span><b>' + esc(u.n) + '</b><small>' + esc(u.u ? (lv(u) === 'sales' ? u.b || 'Sales' : lv(u) === 'tamu' ? 'Hanya melihat' : NAMA[u.r] === undefined || u.r === 'staff' ? u.d : NAMA[u.r]) : 'Belum aktivasi akun') + '</small></span></button>').join('') + '</div>').join('') || '<p style="padding:18px 0;margin:0;color:var(--muted)">Tidak ada user yang cocok.</p>';
  }
  dm.addEventListener('click', e => {
    const l = e.target.closest('[data-l]'), b = e.target.closest('[data-u]');
    if (l) { level = l.dataset.l; q = $('#dmCari').value = ''; gambar(); if (innerWidth <= 760) $('.dm-u').scrollIntoView({ block: 'start' }); }
    else if (b && b.dataset.u) pakai(U.find(u => u.u === b.dataset.u));
  });
  $('#dmCari').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); daftar(); });

  const PERAN = { store_manager: 'Store Manager', manager: 'Manager', hr: 'HR', team_leader: 'Team Leader', staff: 'Staff' }, b64 = o => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  function sesi(u) {
    const email = u.r === 'tamu' ? 'tamu@tamu.mitra10pb.app' : u.k.toLowerCase() + '@karyawan.mitra10pb.app', exp = 4102444800;
    const s = w.localStorage; ['absensi-auth', 'absensi-profil', 'sc-akses', 'sc-inv', 'odol-tamu'].forEach(k => s.removeItem(k));
    s.setItem('absensi-auth', JSON.stringify({ access_token: b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: u.u, role: 'authenticated', email, exp, aud: 'authenticated' }) + '.demo', refresh_token: 'demo', token_type: 'bearer', expires_in: 3e8, expires_at: exp,
      user: { id: u.u, aud: 'authenticated', role: 'authenticated', email, app_metadata: {}, user_metadata: {}, created_at: '2026-12-07T00:00:00Z' } }));
    if (u.r !== 'tamu') s.setItem('absensi-profil', JSON.stringify({ uid: u.u, nik: u.k, name: u.n, role_label: PERAN[u.r], department: u.d }));
    s.setItem('demo-user', u.u);
  }
  let menunggu = null;
  function pakai(u) {
    if (!D.status().siap) { menunggu = u; status(D.status()); return; }
    menunggu = null; masuk = u; sesi(u); pita(); document.body.classList.remove('pilih');
    // kembali ke beranda portal dan lupakan data user sebelumnya
    try { history.replaceState(null, '', '#/'); } catch (e) { location.hash = '#/'; }
    K.ganti();
  }
  const band = document.createElement('div'); band.className = 'dm-b';
  function pita() {
    band.innerHTML = '<div><b>' + esc(masuk.r === 'tamu' ? 'Tamu' : masuk.n + ' · ' + NAMA[lv(masuk)]) + '</b><span>Demo, data 31 Des 2026 13.16 WIB</span></div><button type="button">Ganti user</button>';
    band.querySelector('button').onclick = buka; if (!band.parentNode) document.querySelector('header').appendChild(band);
  }
  function buka() { if (masuk) level = lv(masuk); gambar(); document.body.classList.add('pilih'); dm.scrollTop = 0; }
  function status(s) {
    const el = $('.dm-s'), t = el.querySelector('span'), p = s.dari ? Math.min(100, Math.round(s.n / s.dari * 100)) : 0;
    el.classList.toggle('ok', s.siap && !s.gagal); el.querySelector('i').style.width = p + '%';
    t.textContent = s.gagal ? 'Demo gagal dimuat: ' + s.gagal + '. Muat ulang halaman ini.' : (menunggu ? 'Membuka sebagai ' + menunggu.n + '. ' : '') + (p < 100 ? 'Mengunduh data demo ' + p + '%' : 'Menyiapkan data demo…');
    if (s.siap && menunggu) pakai(menunggu);
  }
  // tombol "Keluar dari akun ini" di aplikasi membuka pilihan user
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#uOut')) { e.stopPropagation(); e.preventDefault(); document.getElementById('acct').classList.remove('open'); buka(); } }, true);
  // portal menyerahkan pegangannya lewat SC_POV.siap; dipakai untuk berganti user tanpa memuat ulang
  const siap = w.SC_POV.siap; w.SC_POV.siap = k => { K = k; siap(k); };
  const lama = U.find(u => u.u && u.u === w.localStorage.getItem('demo-user')); if (lama) { masuk = lama; sesi(lama); pita(); } else buka();
  gambar(); D.dengar(status);
})(window);
