/* Mesin data demo: database Postgres kecil (PGlite) yang berjalan di browser penonton, berisi salinan data yang sudah dikunci.
   Tidak ada sambungan ke database toko. Setiap perubahan hanya ada di browser ini dan hilang saat halaman dimuat ulang. */
let siap, FUNGSI = new Map(), geser = 0;
const Asli = Date;
class DemoDate extends Asli { constructor(...a) { if (a.length) super(...a); else super(Asli.now() - geser); } static now() { return Asli.now() - geser; } }
self.Date = DemoDate;

let ISI = null;   // versi berkode: semua berkas data berasal dari satu berkas terenkripsi
async function ambil(nama, total, lapor) {
  if (ISI && ISI.has(nama)) return ISI.get(nama);
  const r = await fetch(new URL(nama, self.location.href)); if (!r.ok) throw new Error('Berkas demo ' + nama + ' tidak bisa diunduh (' + r.status + ')');
  const b = r.body.getReader(), isi = []; for (;;) { const { done, value } = await b.read(); if (done) break; isi.push(value); lapor(value.length); }
  return new Blob(isi);
}
async function mulai(o) {
  geser = o.geser; let n = 0; const lapor = k => { n += k; self.postMessage({ jenis: 'muat', n, dari: o.ukuran }); };
  if (o.kunci) {
    const e = await (await ambil('isi.bin', 0, lapor)).arrayBuffer(), k = await crypto.subtle.importKey('raw', o.kunci, 'AES-GCM', false, ['decrypt']);
    const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: e.slice(0, 12) }, k, e.slice(12));
    const b = await new Response(new Blob([p]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0), isi = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
    let i = 4 + n; ISI = new Map(); for (const [f, z] of isi) { ISI.set(f, new Blob([b.slice(i, i + z)])); i += z; }
  }
  const teks = n => ambil(n, 0, lapor).then(b => b.text());
  const [mod, wasm, pustaka, kripto, awal, akhir, daftar, fungsi] = await Promise.all([import('./pglite/index.js'), ambil('pglite/pglite.wasm', 0, lapor), rakitPustaka(lapor), rakitKripto(lapor), teks('struktur-awal.txt'), teks('struktur-akhir.txt'), teks('data/daftar.json').then(JSON.parse), teks('fungsi.json').then(JSON.parse)]);
  const isi = daftar.map(d => ambil('data/' + d.f, 0, lapor)); isi.forEach(x => x.catch(() => {}));
  for (const f of fungsi) { if (!FUNGSI.has(f.n)) FUNGSI.set(f.n, []); FUNGSI.get(f.n).push(f); }
  const pg = new mod.PGlite({ wasmModule: await WebAssembly.compile(await wasm.arrayBuffer()), fsBundle: pustaka,
    extensions: { pgcrypto: { name: 'pgcrypto', setup: async () => ({ bundlePath: new URL(URL.createObjectURL(kripto)) }) } } });
  await pg.waitReady; await pg.exec("set timezone='UTC'"); await pg.exec(awal); await pg.exec('set session_replication_role=replica');
  for (let i = 0; i < daftar.length; i++) await pg.query(`copy ${daftar[i].t}(${daftar[i].kol}) from '/dev/blob' with (format csv, header)`, [], { blob: await isi[i] });
  await pg.exec(akhir); await pg.exec('set session_replication_role=origin'); await pg.exec('analyze'); return pg;
}
// berkas pendukung PGlite, disimpan terpisah menurut jenisnya (modul .wasm, teks di .json), disusun kembali di sini
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function isiBerkas(daftar, lapor) {
  return Promise.all(daftar.map(async f => ({ ...f, b: f.w ? new Uint8Array(await (await ambil('pglite/' + f.w, 0, lapor)).arrayBuffer()) : f.x ? b64(f.x) : new TextEncoder().encode(f.t) })));
}
async function rakitPustaka(lapor) {
  const p = JSON.parse(await (await ambil('pglite/berkas.json', 0, lapor)).text()), u = new Uint8Array(p.besar);
  for (const f of await isiBerkas(p.berkas, lapor)) u.set(f.b, f.di); return new Blob([u]);
}
async function rakitKripto(lapor) {   // ekstensi pgcrypto dimuat PGlite dalam bentuk tar.gz
  const p = JSON.parse(await (await ambil('pglite/pgcrypto.json', 0, lapor)).text()), k = [], T = s => new TextEncoder().encode(s);
  for (const f of await isiBerkas(p, lapor)) {
    const h = new Uint8Array(512); h.set(T(f.n)); h.set(T('0000644\0' + '0000000\0'.repeat(2) + f.b.length.toString(8).padStart(11, '0') + '\0' + '00000000000\0' + '        0'), 100); h.set(T('ustar\x0000'), 257);
    h.set(T(h.reduce((a, x) => a + x, 0).toString(8).padStart(6, '0') + '\0 '), 148); k.push(h, f.b, new Uint8Array((512 - f.b.length % 512) % 512));
  }
  k.push(new Uint8Array(1024)); return new Response(new Blob(k).stream().pipeThrough(new CompressionStream('gzip'))).blob();
}

const q = s => '"' + String(s).replace(/"/g, '""') + '"', lit = s => "'" + String(s).replace(/'/g, "''") + "'";
class Galat extends Error { constructor(st, code, m) { super(m); this.st = st; this.code = code; } }

function sqlRpc(nama, args) {
  const k = Object.keys(args), f = (FUNGSI.get(nama) || []).find(f => k.every(x => (f.a || []).some(a => a[0] === x)));
  if (!f) throw new Galat(404, 'PGRST202', 'Fungsi ' + nama + ' tidak ada di demo');
  const isi = (f.a || []).filter(a => k.includes(a[0])), t = 'public.' + q(nama) + '(' + isi.map(a => q(a[0]) + ' => a_.' + q(a[0])).join(',') + ')';
  const dari = isi.length ? 'json_to_record($1::json) as a_(' + isi.map(a => q(a[0]) + ' ' + a[1]).join(',') + ')' : '(select $1::text) a_';
  return { f, sql: f.s ? `select coalesce(json_agg(t_),'[]')::text v from ${dari}, lateral ${t} t_` : `select ${f.r === 'void' ? `${t}::text` : `to_json(${t})::text`} v from ${dari}` };
}
// saringan PostgREST yang dipakai aplikasi: eq, neq, gt(e), lt(e), in, is, like, ilike, or
function saring(kol, s) {
  const i = s.indexOf('.'), op = s.slice(0, i), v = s.slice(i + 1), K = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' };
  if (op === 'not') return 'not (' + saring(kol, v) + ')';
  if (K[op]) return q(kol) + K[op] + lit(v);
  if (op === 'is') return q(kol) + ' is ' + (/^(null|true|false)$/.test(v) ? v : 'null');
  if (op === 'in') return q(kol) + ' in (' + (v.slice(1, -1).match(/"(?:[^"\\]|\\.)*"|[^,]+/g) || ['']).map(x => lit(x.replace(/^"|"$/g, ''))).join(',') + ')';
  if (op === 'like' || op === 'ilike') return q(kol) + ' ' + op + ' ' + lit(v.replace(/\*/g, '%'));
  throw new Galat(400, 'PGRST100', 'Saringan ' + op + ' belum didukung demo');
}
function sqlTabel(m, tabel, sp, body) {
  const w = []; let kol = '*', urut = '', batas = '';
  for (const [k, v] of sp) {
    if (k === 'select') kol = v === '*' || !v ? '*' : v.split(',').map(q).join(',');
    else if (k === 'order') urut = ' order by ' + v.split(',').map(x => { const [c, ...a] = x.split('.'); return q(c) + (a.includes('desc') ? ' desc' : '') + (a.includes('nullslast') ? ' nulls last' : a.includes('nullsfirst') ? ' nulls first' : ''); }).join(',');
    else if (k === 'limit' || k === 'offset') batas += ' ' + k + ' ' + (+v || 0);
    else if (k === 'or') w.push('(' + v.slice(1, -1).split(',').map(x => { const i = x.indexOf('.'); return saring(x.slice(0, i), x.slice(i + 1)); }).join(' or ') + ')');
    else if (k !== 'columns' && k !== 'on_conflict') w.push(saring(k, v));
  }
  const W = w.length ? ' where ' + w.join(' and ') : '', T = 'public.' + q(tabel);
  if (m === 'GET' || m === 'HEAD') return `select coalesce(json_agg(t_),'[]')::text v from (select ${kol} from ${T}${W}${urut}${batas}) t_`;
  if (m === 'PATCH') { const b = JSON.parse(body); return `with u_ as (update ${T} set ${Object.keys(b).map(k => q(k) + '=' + (b[k] === null ? 'null' : lit(b[k]))).join(',')}${W} returning *) select coalesce(json_agg(u_),'[]')::text v from u_`; }
  if (m === 'DELETE') return `with u_ as (delete from ${T}${W} returning *) select coalesce(json_agg(u_),'[]')::text v from u_`;
  const b = JSON.parse(body), R = Array.isArray(b) ? b : [b], c = Object.keys(R[0]);
  return `with u_ as (insert into ${T}(${c.map(q).join(',')}) select ${c.map(q).join(',')} from json_populate_recordset(null::${T}, ${lit(JSON.stringify(R))}::json) returning *) select coalesce(json_agg(u_),'[]')::text v from u_`;
}
async function jawab({ m, url, uid, body, pra }) {
  const pg = await siap, u = new URL(url), p = u.pathname.replace('/rest/v1/', '');
  let v, st = 200;
  await pg.transaction(async tx => {
    await tx.query("select set_config('demo.uid',$1,true), set_config('request.jwt.claims',$2,true)", [uid || '', JSON.stringify(uid ? { sub: uid, role: 'authenticated' } : {})]);
    await tx.exec('set local role ' + (uid ? 'authenticated' : 'anon'));
    if (p.startsWith('rpc/')) {
      const nama = p.slice(4), a = m === 'GET' ? Object.fromEntries(u.searchParams) : JSON.parse(body || '{}'), { f, sql } = sqlRpc(nama, a);
      v = (await tx.query(sql, [JSON.stringify(a)])).rows.map(r => r.v)[0]; if (f.r === 'void') { st = 204; v = null; } else if (v == null) v = 'null';
    } else {
      v = (await tx.query(sqlTabel(m, p, u.searchParams, body))).rows[0].v; if (m !== 'GET' && !/return=representation/.test(pra || '')) { st = 204; v = null; }
      if (pra === 'satu') { const d = JSON.parse(v); v = JSON.stringify(d[0] || null); }
    }
  });
  return { st, v };
}
let antre = Promise.resolve();
self.onmessage = e => {
  const d = e.data;
  if (d.jenis === 'mulai') { siap = mulai(d); siap.then(() => self.postMessage({ jenis: 'siap' }), x => self.postMessage({ jenis: 'gagal', pesan: String(x && x.message || x) })); return; }
  antre = antre.then(() => jawab(d)).then(r => self.postMessage({ jenis: 'jawab', id: d.id, ...r }), x => {
    const c = x.code || '', st = x.st || (c === '42501' ? 403 : c === '42883' ? 404 : 400);
    self.postMessage({ jenis: 'jawab', id: d.id, st, v: JSON.stringify({ code: c, message: x.message, details: x.detail || null, hint: x.hint || null }) });
  });
};
