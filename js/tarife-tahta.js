/* Gaz Takip Programı - beyaz tahta: sesli, çizerek anlatım motoru (v42; v44'te ayrı dosya: iki anlatım kullanır)
   - tarife-defter.js: "TÜFE hesaplama" (SKB her ay nasıl güncellenir)
   - tarife-konut.js: "Konut fiyatı hesaplama" (doğal gaz faturası nasıl hesaplanır)
   Solda (telefonda üstte) basılı "Dayanak" panosu hep açık durur; kalem tahtaya yazar, panodaki simge ve bedel tahtaya taşınır.
   Saat seslendirmedir; ses yoksa kendi saatiyle yürür.
   Tahtadakiler (m: hangi cümleyle başlar): yazı { y, x, yy, b, r, h }, çizgi { d, r, k, gec: cümle sonunda silinir, kisa: çizilince silinir }, zemin { z: [x, y, w, h], r },
   basılı { svg } (belirir), taşınan { tas: [x, yy, b], x, yy, b, y } */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, T = GT.tarife;
  const NS = 'http://www.w3.org/2000/svg', KL = { ink: '#14233A', kir: '#d7262e', mavi: '#1f5fa6', gri: '#4B5C76', yesil: '#2e7d4a' };
  const sesUrl = {}; // telefonda (service worker) ses dosyası parça parça istenince çalmıyor: önceden indirilip bellekten çalınır
  /** el yazısı tipi de önceden istenir: telefonda geç gelirse tahta yazmaya geç başlıyordu */
  const tipYukle = () => (document.fonts && document.fonts.load ? document.fonts.load('40px "GT El Yazisi"', 'SKBışğ0123') : Promise.resolve());
  T.sesHazirla = (ses) => { tipYukle().catch(() => {}); if (!sesUrl[ses] && /^http/.test(location.protocol)) fetch(ses).then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b) sesUrl[ses] = URL.createObjectURL(b); }).catch(() => {}); };
  /** "İzle" düğmesi: film ve örneğin ayı */
  T.izleDugmesi = (film, d, ornek = '') => {
    const b = u.el(`<button type="button" class="btn ana df-izle"><svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M1 1l10 6-10 6z" fill="currentColor"/></svg>İzle <small>tahtada, ${ornek ? ornek + ', ' : ''}${Math.floor(film.sure / 60)} dk ${film.sure % 60} sn</small></button>`);
    b.onclick = () => T.tahta(film, d);
    return b;
  };
  /** El çizimi çizgiler: noktalar hafifçe oynatılır (her açılışta aynı) */
  function elCizimi() {
    let t = 7;
    const r = (g) => { t = (t * 16807) % 2147483647; return (t / 2147483647 - 0.5) * 2 * g; };
    const cizgi = (x1, y1, x2, y2, g = 3) => `M${(x1 + r(g)).toFixed(1)} ${(y1 + r(g)).toFixed(1)}Q${((x1 + x2) / 2 + r(g * 1.6)).toFixed(1)} ${((y1 + y2) / 2 + r(g * 1.6)).toFixed(1)} ${(x2 + r(g)).toFixed(1)} ${(y2 + r(g)).toFixed(1)}`;
    return {
      cizgi,
      kutu: (x, y, w, h) => [cizgi(x, y, x + w, y), cizgi(x + w, y, x + w, y + h), cizgi(x + w, y + h, x, y + h), cizgi(x, y + h, x, y)].map((s, i) => (i ? s.replace(/^M[^Q]+/, '') : s)).join(' ').replace(/ Q/g, 'Q'),
      dalga: (x1, x2, y) => { const n = 8, a = (x2 - x1) / n; let p = `M${x1} ${y}`; for (let i = 0; i < n; i++) p += `Q${(x1 + a * (i + 0.5)).toFixed(1)} ${y + (i % 2 ? 9 : -9)} ${(x1 + a * (i + 1)).toFixed(1)} ${y}`; return p; },
      halka: (cx, cy, rx, ry) => `M${cx - rx} ${cy + 4}C${cx - rx - 6} ${cy - ry * 1.25} ${cx + rx + 4} ${cy - ry * 1.35} ${cx + rx} ${cy}C${cx + rx - 4} ${cy + ry * 1.3} ${cx - rx + 8} ${cy + ry * 1.4} ${cx - rx + 2} ${cy - 10}`,
      /** kısa, düz ok (yukarı / aşağı) */
      ok: (x1, y1, x2, y2) => { const yon = Math.sign(y2 - y1); return `${cizgi(x1, y1, x2, y2, 1.5)}M${x2 - 11} ${y2 - yon * 13}L${x2} ${y2}L${x2 + 11} ${y2 - yon * 13}`; },
    };
  }
  // el yazısı tipinin genişlikleri (punto 100 iken): formülün parçaları bunlarla yan yana dizilir
  const EN = { SKB: 191, z: 172, z1: 273, es: 44, carp: 161, bir: 60, tufe: 296, ust: 155, par: 32, carpBir: 324 }, AS = 0.66;
  /** "SKB z-1,m" gibi alt simgeli yazı: [[metin, altSimge?]] → tspan */
  const tspan = (y, b) => { let alti = false; return y.map(([m, as]) => { const s = `<tspan${as ? ` dy="${b * 0.22}" font-size="${b * AS}"` : alti ? ` dy="${-b * 0.22}"` : ''}>${u.esc(m)}</tspan>`; alti = !!as; return s; }).join(''); };

  /** Anlatımı açar. film: { ses: dosya, sure: saniye, anlatim: [[başladığı saniye, altyazı]] (sonuncusu [sure, '']), sahne(d, dik) → { w, h, l, pano }, baslik(d), aciklama(d) } */
  T.tahta = function (film, d) {
    const SURE = film.sure, ANLATIM = film.anlatim, SES = film.ses, dik = window.innerWidth < 700, S = film.sahne(d, dik), no = 'th' + Math.random().toString(36).slice(2, 7), dk = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const ic = u.el(`<div class="tahta${dik ? ' dik' : ''}">
      <div class="th-yuzey"><svg viewBox="0 0 ${S.w} ${S.h}" role="img" aria-label="${u.esc(film.aciklama(d))}"><defs><pattern id="${no}n" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="1.6" fill="#d9d4c7"/></pattern></defs><rect width="${S.w}" height="${S.h}" fill="#FFFFFF"/><rect width="${S.w}" height="${S.h}" fill="url(#${no}n)"/><g class="th-b">${S.pano}</g><g class="th-k" visibility="hidden"></g>
        <g class="th-kalem" style="display:none"><ellipse cx="6" cy="6" rx="9" ry="4" opacity=".1"/><g transform="rotate(40)"><rect x="-9" y="-70" width="18" height="60" rx="3" fill="#f5b942" stroke="#14233A" stroke-width="2"/><polygon points="-9,-10 9,-10 0,4" fill="#f1d9b5" stroke="#14233A" stroke-width="2"/><polygon points="-3,-4 3,-4 0,4"/><rect x="-9" y="-80" width="18" height="12" rx="3" fill="#e57373" stroke="#14233A" stroke-width="2"/></g></g></svg></div>
      <p class="th-alt" aria-live="off"></p>
      <div class="th-arac"><button type="button" class="btn ana" data-th="oynat"></button><input type="range" min="0" max="${SURE}" step="0.1" value="0" aria-label="Anlatımın neresinde"><span class="th-sure"></span><button type="button" class="btn" data-th="ses"></button></div></div>`);
    const kat = ic.querySelector('.th-k'), kalem = ic.querySelector('.th-kalem'), altY = ic.querySelector('.th-alt'), cubuk = ic.querySelector('input'), sure = ic.querySelector('.th-sure'), oynatB = ic.querySelector('[data-th=oynat]'), sesB = ic.querySelector('[data-th=ses]');
    const yeni = (ad, o, ust) => { const n = document.createElementNS(NS, ad); for (const k in o) n.setAttribute(k, o[k]); if (ust) ust.appendChild(n); return n; };
    const ses = new Audio(sesUrl[SES] || SES);
    ses.preload = 'auto';
    let kapali = false, calisiyor = false, t = 0, son = 0, sesVar = false, hazir = false, kare = 0, sira = [];

    // elemanlar; yazılar soldan sağa açılan bir pencereyle, çizgiler uçtan uca çizilir
    const metin = (n, o) => { if (typeof o.y === 'string') n.textContent = o.y; else n.innerHTML = tspan(o.y, o.b); };
    const P = S.l.map((o, i) => {
      if (o.z) { const [x, y, w, h] = o.z; return Object.assign(o, { n: yeni('rect', { x, y, width: w, height: h, rx: 6, fill: o.r, opacity: 0 }, kat) }); }
      if (o.svg) { const n = yeni('g', { class: 'th-b', opacity: 0 }, kat); n.innerHTML = o.svg; return Object.assign(o, { n }); }
      if (o.d) return Object.assign(o, { n: yeni('path', { d: o.d, fill: 'none', stroke: o.r, 'stroke-width': o.k, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, kat) });
      if (o.tas) { const n = yeni('text', { x: 0, y: 0, 'font-size': o.b, fill: o.r, 'text-anchor': o.h }, kat); metin(n, o); return Object.assign(o, { n }); }
      const c = yeni('clipPath', { id: `${no}${i}` }, kat), pen = yeni('rect', { x: 0, y: o.yy - o.b * 1.1, width: 0, height: o.b * 1.6 }, c), n = yeni('text', { x: o.x, y: o.yy, 'font-size': o.b, fill: o.r, 'text-anchor': o.h, 'clip-path': `url(#${no}${i})` }, kat);
      metin(n, o);
      return Object.assign(o, { n, pen });
    });
    /** Taşınan simgenin p anındaki yeri: yumuşak kalkış ve iniş, hafif yay */
    const tasYer = (o, p) => { const q = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p), [x, y, b] = o.tas; return [x + (o.x - x) * q, y + (o.yy - y) * q - Math.sin(Math.PI * q) * 46, (b + (o.b - b) * q) / o.b]; };
    /** Yazı genişlikleri ancak yazı tipi yüklenince bilinir; süreler cümleye yayılır: kısa işler ağırdan alınır, uzunlar sığdırılır */
    const olc = () => {
      for (const o of P) {
        if (o.z) o.s = 0.4; else if (o.svg) o.s = 0.8; else if (o.tas) { const en = o.n.getBBox().width + 8; o.s = 2.4; o.uc = (p) => { const [x, y, k] = tasYer(o, p); return [o.h === 'end' ? x : x + en * k, y - 4]; }; } else if (o.d) { o.L = o.n.getTotalLength(); o.n.style.strokeDasharray = `${o.L} ${o.L + 20}`; o.s = Math.max(0.4, o.L / 1500); o.uc = (p) => { const q = o.n.getPointAtLength(o.L * p); return [q.x, q.y]; }; } else {
          const k = o.n.getBBox(), harf = o.n.textContent.length; o.kx = k.x - 4; o.kw = k.width + 10; o.pen.setAttribute('x', o.kx);
          o.s = Math.max(0.45, harf * 0.085); o.uc = (p) => [o.kx + o.kw * p, o.yy - o.b * (0.18 + 0.2 * Math.sin(p * harf * 2.6))];
        }
      }
      ANLATIM.forEach(([bas], m) => {
        const g = P.filter((o) => o.m === m); if (!g.length) return;
        const snr = ANLATIM[m + 1][0], yer = snr - bas - 0.35, top = g.reduce((a, o) => a + o.s + 0.12, 0), k = Math.min(1.35, yer / top); let z = bas;
        for (const o of g) { o.bas = z; o.son = z + o.s * k; z = o.son + 0.12 * k; if (o.gec) o.sil = o.kisa ? o.son + 0.5 : snr - 0.1; }
      });
      sira = P.filter((o) => o.uc).sort((a, b) => a.bas - b.bas);
      hazir = true; cizT(true);
      kat.removeAttribute('visibility'); // ölçüm bitene kadar tahta boş durur (telefonda çizgiler baştan görünüyordu)
    };
    const cizT = (zorla) => {
      if (!hazir) return;
      for (const o of P) {
        let p = t >= o.son ? 1 : t <= o.bas ? 0 : (t - o.bas) / (o.son - o.bas);
        if (o.sil && t > o.sil) p = -1; // geçici çerçeve silindi
        if (p === o.p && !zorla) continue;
        o.p = p;
        if (o.z || o.svg) o.n.setAttribute('opacity', p); else if (o.d) { o.n.style.strokeDashoffset = o.L * (1 - Math.max(0, p)); o.n.style.visibility = p > 0 ? '' : 'hidden'; } else if (o.tas) { const [x, y, k] = tasYer(o, p); o.n.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})`); o.n.style.visibility = p > 0 ? '' : 'hidden'; } else { o.pen.setAttribute('width', o.kw * Math.max(0, p)); o.n.style.visibility = p > 0 ? '' : 'hidden'; } // eni 0 olan pencereye güvenilmez: iPhone yazının tamamını gösterebiliyor
      }
      let akt = null, onc = null, snr = null, y = null;
      for (const o of sira) { if (t >= o.son) onc = o; else if (t > o.bas) akt = o; else if (!snr) snr = o; }
      if (akt) y = akt.uc((t - akt.bas) / (akt.son - akt.bas)); else if (onc && snr) { const a = onc.uc(1), b = snr.uc(0), q = Math.min(1, Math.max(0, (t - onc.son) / Math.max(0.01, Math.min(snr.bas - onc.son, 0.6)))); y = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; } else if (snr) y = snr.uc(0);
      kalem.style.display = y ? '' : 'none';
      if (y) kalem.setAttribute('transform', `translate(${y[0].toFixed(1)} ${y[1].toFixed(1)}) scale(1.35)`);
      let a = ''; for (const [bas, m] of ANLATIM) if (t >= bas) a = m;
      if (altY.textContent !== a) altY.textContent = a;
      cubuk.value = t; sure.textContent = `${dk(Math.min(SURE, t))} / ${dk(SURE)}`;
    };
    const dugme = () => { const bitti = t >= SURE - 0.05; oynatB.textContent = calisiyor ? '❚❚ Duraklat' : bitti ? '↻ Tekrar izle' : t > 0.1 ? '▶ Devam et' : '▶ İzle'; sesB.textContent = ses.muted ? '🔇 Ses kapalı' : '🔊 Ses açık'; };
    const adim = (n) => {
      if (!calisiyor || kapali) return;
      if (!ic.isConnected) { durdur(); return; }
      t += Math.min(0.25, (n - son) / 1000); son = n;
      if (sesVar && !ses.paused && Math.abs(ses.currentTime - t) > 0.12) t = ses.currentTime; // saat seslendirme
      if (t >= SURE) { t = SURE; calisiyor = false; ses.pause(); dugme(); }
      cizT();
      if (calisiyor) kare = requestAnimationFrame(adim);
    };
    const durdur = () => { calisiyor = false; cancelAnimationFrame(kare); ses.pause(); dugme(); };
    const oynat = () => {
      if (t >= SURE - 0.05) t = 0;
      calisiyor = true; son = performance.now();
      try { ses.currentTime = t; } catch (e) { /* ses henüz yüklenmedi */ }
      const p = ses.play(); // tıklamayla aynı anda başlatılmalı (telefon kuralı)
      if (p && p.then) p.then(() => { sesVar = true; if (!calisiyor) ses.pause(); else if (Math.abs(ses.currentTime - t) > 0.3) ses.currentTime = t; }).catch(() => { sesVar = false; });
      dugme(); cancelAnimationFrame(kare); kare = requestAnimationFrame(adim);
    };
    ses.addEventListener('error', () => { sesVar = false; sesB.disabled = true; sesB.textContent = '🔇 Ses yok'; });
    ic.tahta = { git: (x) => { t = x; try { ses.currentTime = Math.min(x, SURE - 0.1); } catch (e) { /* ses yok */ } cizT(); dugme(); }, durum: () => ({ t, calisiyor, sesVar, hazir, sesSuresi: ses.duration }), durdur };
    oynatB.onclick = () => (calisiyor ? durdur() : oynat());
    sesB.onclick = () => { ses.muted = !ses.muted; dugme(); };
    cubuk.oninput = () => ic.tahta.git(+cubuk.value);
    ic.querySelector('.th-yuzey').onclick = () => oynatB.click();
    const pencere = u.modal({ baslik: film.baslik(d), icerik: ic, genis: true, butonlar: [{ yazi: '← Deftere dön', tip: '', deger: null }] }).then(() => { kapali = true; durdur(); });
    oynat();
    setTimeout(() => oynatB.focus({ preventScroll: true }), 60); // pencere ilk kutuya (kaydırma çubuğu) odaklanmasın
    // yazı tipi gecikirse (en çok 1,5 sn) elde olanla ölçülür
    Promise.race([tipYukle(), new Promise((r) => setTimeout(r, 1500))]).then(olc, olc);
    return pencere;
  };

  /** Basılı yazı (pano ve tablolar) */
  const baski = (x, y, b, m, ek = '') => `<text x="${x}" y="${y}" font-size="${b}"${ek}>${typeof m === 'string' ? u.esc(m) : tspan(m, b)}</text>`;
  T.tahtaIc = { KL, elCizimi, EN, AS, tspan, baski };
})();
