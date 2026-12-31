/* Layar kode presentasi. Data demo tersimpan terenkripsi (AES-256-GCM); kuncinya diturunkan dari kode, jadi tanpa kode yang benar
   isi data tidak bisa dibaca walau berkasnya diunduh. Kode tidak pernah dikirim ke mana pun. */
(function (w) {
  const D = w.DEMO, C = w.DEMO_KUNCI, KS = 'demo-kunci', B = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const siap = w.SC_POV.siap; w.SC_POV.siap = k => { w.DEMO_K = k; siap(k); };
  async function buka(kunci) {   // melempar galat bila kunci salah
    const k = await crypto.subtle.importKey('raw', kunci, 'AES-GCM', false, ['decrypt']), e = B(C.pengguna);
    w.DEMO_PENGGUNA = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: e.slice(0, 12) }, k, e.slice(12))));
    D.mulai(kunci); const s = document.createElement('script'); s.src = 'demo/pilih.js'; s.onload = () => el.remove(); document.body.appendChild(s);
  }
  async function turunkan(kode) {
    const m = await crypto.subtle.importKey('raw', new TextEncoder().encode(kode), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: B(C.garam), iterations: C.putaran }, m, 256));
  }
  const el = document.createElement('div'); el.className = 'dk';
  el.innerHTML = '<style>.dk{position:fixed;inset:0;z-index:300;background:var(--blue);color:#fff;display:grid;place-items:center;padding:18px;overflow:auto}.dk form{width:100%;max-width:420px}.dk h1{font-size:clamp(26px,6vw,34px);line-height:1.1;margin:16px 0 8px}.dk p{margin:0 0 20px;font-size:16px;line-height:1.5}.dk label{display:block;font-size:14px;font-weight:600;margin-bottom:6px}.dk input{width:100%;height:54px;border:0;border-radius:10px;padding:0 14px;font:600 22px system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#1b2430;background:#fff}.dk button{width:100%;height:50px;margin-top:12px;border:0;border-radius:10px;background:var(--yellow);color:#1b2430;font:700 16px system-ui,sans-serif;cursor:pointer}.dk button:disabled{opacity:.7}.dk :focus-visible{outline:3px solid #ffcc00;outline-offset:2px}.dk output{display:block;min-height:24px;margin-top:12px;font-size:15px}</style>' +
    '<form><span class="mark">MITRA<b>10</b></span><h1>Demo Digital Sales Center</h1><p>Masukkan kode presentasi untuk membuka demo.</p><label for="dkKode">Kode presentasi</label><input id="dkKode" autocomplete="off" autocapitalize="characters" spellcheck="false" required><button>Buka demo</button><output role="status"></output></form>';
  document.body.appendChild(el);
  const f = el.querySelector('form'), i = el.querySelector('input'), b = el.querySelector('button'), o = el.querySelector('output');
  f.addEventListener('submit', async e => {
    e.preventDefault(); const kode = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!kode) return;
    b.disabled = true; o.textContent = 'Memeriksa kode…';
    try { const k = await turunkan(kode); await buka(k); try { sessionStorage.setItem(KS, [...k].join()); } catch (x) { /* abaikan */ } }
    catch (x) { o.textContent = x && x.name === 'OperationError' ? 'Kode salah. Periksa lagi hurufnya.' : 'Demo tidak bisa dibuka di browser ini.'; b.disabled = false; i.select(); }
  });
  let s = ''; try { s = sessionStorage.getItem(KS) || ''; } catch (e) { /* abaikan */ }
  if (s) buka(Uint8Array.from(s.split(','))).catch(() => { try { sessionStorage.removeItem(KS); } catch (e) { /* abaikan */ } }); else i.focus();
})(window);
