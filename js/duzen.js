/* Gaz Takip Programı - kutuların yeri ve boyu (v78, kullanıcı istedi: "kutular taşınabilmeli, büyüyüp küçülebilmeli, tüm yapıda")
   Kutular on iki kolonluk ızgarada durur. Üst ortadaki çizgiden tutulup taşınır, sağ alt köşeden büyür ya da küçülür; genişleyen kutu yeri
   sağındakinden alır, daralan ona verir. Klavyeyle: çizgi seçiliyken oklar taşır, Shift ve oklar boyunu değiştirir. Köşeye ya da çizgiye
   çift tıklanınca o kutu ilk boyuna döner. Sıra ve boy bu cihazda kalır (gt.yDuzen); veriye ve diğer cihazlara dokunmaz.
   Telefonda kutular alt alta olduğu için yalnız yerleri değişir.
   Grup adı: "ana:ust" (sayfa:bölüm) ya da "p-alis" (açılan pencere). { s: [kutu sırası], b: { kutu: [kolon, yükseklik] } } */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, app = GT.app, K = GT.kabuk, esc = u.esc;
  const AD = 'gt.yDuzen', ARA = 14, KOLON = 12;
  let DZ = {}; try { DZ = JSON.parse(localStorage.getItem(AD) || '{}') || {}; } catch (e) { DZ = {}; }
  const yaz = () => { try { localStorage.setItem(AD, JSON.stringify(DZ)); } catch (e) { /* saklanamazsa yalnız bu oturumda geçerli */ } };
  const grupDz = (g) => { const d = (DZ[g] = DZ[g] || {}); d.b = d.b || {}; return d; };

  /** Dar ekranda bir satıra daha az kutu sığar: ≤ 1330 px'te en az yarım (üçte bir ve üçte iki kalır), ≤ 1130 px'te yarım ya da tam */
  const orta = (k) => (k < 4 ? 6 : [4, 6, 8, 12].includes(k) ? k : k < 6 ? 6 : 12), dar = (k) => (k <= 6 ? 6 : 12);
  const kip = (k) => (innerWidth <= 1130 ? dar(k) : innerWidth <= 1330 ? orta(k) : k);
  const stil = (k, h) => `--k:${k};--k2:${orta(k)};--k3:${dar(k)}${h ? `;--h:${h}px` : ''}`;
  const stilVer = (c, k, h) => { c.style.cssText = stil(k, h); c.dataset.kk = k; c.dataset.kh = h || ''; c.classList.toggle('boylu', !!h); };

  /** Saklanan sıra; sonradan gelen kutu varsayılan sırada kendinden önceki kutunun arkasına girer */
  function sirala(idler, s) {
    if (!s) return idler; const r = s.filter((x) => idler.includes(x));
    idler.forEach((x, i) => { if (r.includes(x)) return; const o = idler.slice(0, i).reverse().find((z) => r.includes(z)); r.splice(o === undefined ? 0 : r.indexOf(o) + 1, 0, x); });
    return r;
  }
  /** l: [{ id, k: kolon (1–12), min, ad, sinif, html }]. grup boşsa kutular sabittir */
  K.izgara = function (grup, l, sinif = '') {
    const d = DZ[grup] || {}, by = new Map(); l.forEach((x) => { let id = x.id, n = 2; while (by.has(id)) id = x.id + '~' + n++; by.set(id, x); });
    return `<div class="y-kg ${sinif}"${grup ? ` data-ygrup="${esc(grup)}"` : ''}>${sirala([...by.keys()], d.s).map((id) => {
      const x = by.get(id), [k, yk] = (d.b && d.b[id]) || [], g = k || x.k, ad = String(x.ad || '').replace(/<[^>]+>/g, '');
      return `<div class="y-hc${x.sinif ? ' ' + x.sinif : ''}${yk ? ' boylu' : ''}" data-ykut="${esc(id)}" data-yk="${x.k}" data-ymn="${x.min || 2}" data-kk="${g}" data-kh="${yk || ''}" style="${stil(g, yk)}">${x.html}${grup ? `<button type="button" class="y-tut" aria-label="${esc(ad)}: kutuyu taşı. Oklar yerini, Shift ve oklar boyunu değiştirir" title="Tutup taşıyın"></button><span class="y-kose" title="Köşeden büyütün ya da küçültün" aria-hidden="true"></span>` : ''}</div>`;
    }).join('')}</div>`;
  };
  const benim = (g, s) => g.startsWith(s + ':');
  /** s: sayfa adı ya da pencere grubu. Yeri ya da boyu değişmiş kutu var mı */
  K.duzenVar = (s) => Object.keys(DZ).some((g) => benim(g, s) && (DZ[g].s || Object.keys(DZ[g].b || {}).length));
  K.duzenSil = (s) => { Object.keys(DZ).forEach((g) => { if (!s || benim(g, s)) delete DZ[g]; }); yaz(); };

  const hucreler = (g) => [...g.children].filter((x) => x.classList.contains('y-hc'));
  const ciz = (c) => (c.closest('.y-perde') ? K.penCiz() : K.yenile());
  /** Görünen kutuların yeni sırası saklanır; o an görünmeyenler (ör. yalnız Sm3 seçiliyken Toplam Ödenecek) yerinde kalır */
  function siraYaz(g) {
    const d = grupDz(g.dataset.ygrup), yeni = hucreler(g).map((x) => x.dataset.ykut), eski = (d.s || yeni).slice(), k = yeni.slice();
    d.s = eski.map((x) => (yeni.includes(x) ? k.shift() : x)).concat(k); yaz();
  }
  function boyYaz(g, l) {
    const d = grupDz(g.dataset.ygrup);
    for (const c of l) { const k = +c.dataset.kk, h = +c.dataset.kh || 0; if (k === +c.dataset.yk && !h) delete d.b[c.dataset.ykut]; else d.b[c.dataset.ykut] = h ? [k, h] : [k]; }
    yaz();
  }
  /** Düzen ilk kez değişince başlıkta "Düzeni Sıfırla" çıksın diye ekran yeniden çizilir */
  const bitti = (c) => { const id = c.dataset.ykut, pen = !!c.closest('.y-perde'); ciz(c); const t = document.querySelector(`${pen ? '.y-perde:not(.gider)' : '#icerik'} [data-ykut="${CSS.escape(id)}"] .y-tut`); if (t && K.klavyeMi()) t.focus({ preventScroll: true }); };

  // ---------------- sürükleme ----------------
  function izle(e, sinif, oyna, bit) {
    const id = e.pointerId, kok = document.documentElement; kok.classList.add('y-surukle', sinif);
    const o = (ev) => { if (ev.pointerId === id) { ev.preventDefault(); oyna(ev); } };
    const b = (ev) => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', o); window.removeEventListener('pointerup', b); window.removeEventListener('pointercancel', b); kok.classList.remove('y-surukle', sinif); bit(); };
    window.addEventListener('pointermove', o, { passive: false }); window.addEventListener('pointerup', b); window.addEventListener('pointercancel', b);
  }
  const hareketAz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tasi(c, e) {
    const g = c.parentElement, x0 = e.clientX, y0 = e.clientY, r0 = c.getBoundingClientRect(), ox = x0 - r0.left, oy = y0 - r0.top, olcek = r0.width > 520 ? 460 / r0.width : 0.98;
    const kay = c.closest('.y-pen-ic'), sira = hucreler(g); let son = e, basladi = false, tur = 0;
    const altinda = () => { c.style.transform = 'none'; const r = c.getBoundingClientRect(); c.style.transform = `translate(${son.clientX - ox - r.left}px, ${son.clientY - oy - r.top}px) scale(${olcek})`; };
    const yerlestir = () => {
      const gr = g.getBoundingClientRect(), px = son.clientX - gr.left, py = son.clientY - gr.top, i = sira.indexOf(c);
      const h = sira.find((x) => x !== c && px >= x.offsetLeft && px <= x.offsetLeft + x.offsetWidth && py >= x.offsetTop && py <= x.offsetTop + x.offsetHeight); if (!h) return;
      const j = sira.indexOf(h), ileri = j > i, ayniSatir = h.offsetTop === c.offsetTop, gecti = ayniSatir ? px - h.offsetLeft - h.offsetWidth / 2 : py - h.offsetTop - h.offsetHeight / 2;
      if (ileri ? gecti <= 0 : gecti >= 0) return; // ortası geçilmeden yer değişmez: kutular gidip gelmez
      const once = sira.map((x) => [x.offsetLeft, x.offsetTop]);
      const eski = new Map(sira.map((x, n) => [x, once[n]])); sira.splice(i, 1); sira.splice(j, 0, c); sira.forEach((x, n) => { x.style.order = n; });
      if (!hareketAz()) for (const x of sira) { if (x === c) continue; const [l, t] = eski.get(x), dx = l - x.offsetLeft, dy = t - x.offsetTop; if (dx || dy) x.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    };
    const dongu = () => { // kenara gelince sayfa kayar
      const y = son.clientY, h = y < 96 ? -14 : y > innerHeight - 56 ? 14 : 0; if (h) { if (kay) kay.scrollTop += h; else scrollBy(0, h); altinda(); yerlestir(); }
      tur = requestAnimationFrame(dongu);
    };
    izle(e, 'y-tasiniyor', (ev) => {
      son = ev; if (!basladi) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return; basladi = true; c.classList.add('tasinan'); c.style.transformOrigin = `${ox}px ${oy}px`; tur = requestAnimationFrame(dongu); }
      yerlestir(); altinda();
    }, () => {
      cancelAnimationFrame(tur); if (!basladi) return;
      const kaydirma = new Map([...g.querySelectorAll('.y-mat')].map((m) => [m, [m.scrollLeft, m.scrollTop]]));
      c.classList.remove('tasinan'); c.style.transform = ''; c.style.transformOrigin = ''; sira.forEach((x) => { x.style.order = ''; g.appendChild(x); }); kaydirma.forEach((k, m) => { [m.scrollLeft, m.scrollTop] = k; });
      siraYaz(g); bitti(c);
    });
  }

  /** Kutunun genişliği s kolon olur; aynı satırda sağındakiler yer verir ya da alır */
  function genislet(c, s, sag, ilk) {
    const min = (x) => kip(+x.dataset.ymn), uygun = (n, x) => { let r = 0; for (let k = 1; k <= KOLON; k++) if (kip(k) <= n && kip(k) >= min(x)) r = Math.max(r, kip(k)); return r; };
    const bas = Math.round(c.offsetLeft / ((c.parentElement.clientWidth + ARA) / KOLON)), bos = KOLON - bas - s, t0 = sag.map((x) => ilk.get(x)), yeni = t0.slice(); let fark = bos - t0.reduce((a, b) => a + b, 0);
    if (fark < 0) for (let i = 0; i < sag.length && fark < 0; i++) { const n = uygun(Math.max(min(sag[i]), t0[i] + fark), sag[i]); fark += t0[i] - n; yeni[i] = n; }
    if (sag.length && s < ilk.get(c)) yeni[0] = uygun(t0[0] + ilk.get(c) - s, sag[0]) || t0[0];
    if (fark < 0) yeni.splice(0, yeni.length, ...t0); // sığmıyor: sağdakiler alt satıra iner
    sag.forEach((x, i) => { if (yeni[i] !== kip(+x.dataset.kk)) stilVer(x, yeni[i], +x.dataset.kh || 0); });
    if (s !== kip(+c.dataset.kk)) stilVer(c, s, +c.dataset.kh || 0);
  }
  const satirSag = (c) => { const l = hucreler(c.parentElement), i = l.indexOf(c); return l.slice(i + 1).filter((x, n, a) => x.offsetTop === c.offsetTop && a.slice(0, n).every((z) => z.offsetTop === c.offsetTop)); };
  const adimlar = (c) => { const m = kip(+c.dataset.ymn), s = new Set(); for (let k = 1; k <= KOLON; k++) if (kip(k) >= m) s.add(kip(k)); return [...s].sort((a, b) => a - b); };

  function boyla(c, e) {
    const g = c.parentElement, x0 = e.clientX, y0 = e.clientY, w0 = c.offsetWidth, h0 = c.offsetHeight, kolon = (g.clientWidth + ARA) / KOLON, sag = satirSag(c), hepsi = [c, ...sag], ilk = new Map(hepsi.map((x) => [x, kip(+x.dataset.kk)])), ad = adimlar(c); let degisti = false;
    izle(e, 'y-boylaniyor', (ev) => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!degisti && Math.hypot(dx, dy) < 5) return; degisti = true; c.classList.add('boylanan');
      const ist = (w0 + dx + ARA) / kolon, s = ad.reduce((a, b) => (Math.abs(b - ist) < Math.abs(a - ist) ? b : a)); genislet(c, s, sag, ilk);
      if (Math.abs(dy) > 8 || +c.dataset.kh) stilVer(c, +c.dataset.kk, Math.max(96, Math.round((h0 + dy) / 8) * 8));
    }, () => { c.classList.remove('boylanan'); if (!degisti) return; boyYaz(g, hepsi); bitti(c); });
  }
  /** Klavye: yon -1 | 1 */
  function klavyeBoy(c, yatay, yon) {
    const sag = satirSag(c), hepsi = [c, ...sag], ilk = new Map(hepsi.map((x) => [x, kip(+x.dataset.kk)]));
    if (yatay) { const ad = adimlar(c), s = ad[ad.indexOf(ilk.get(c)) + yon]; if (!s) return; genislet(c, s, sag, ilk); } else stilVer(c, +c.dataset.kk, Math.max(96, Math.round(c.offsetHeight / 8) * 8 + yon * 24));
    boyYaz(c.parentElement, hepsi); bitti(c);
  }

  document.addEventListener('pointerdown', (e) => {
    const t = e.button === 0 && e.target.closest && e.target.closest('.y-tut, .y-kose'); if (!t) return;
    K.balonKapat(); if (e.pointerType === 'mouse') e.preventDefault();
    (t.classList.contains('y-tut') ? tasi : boyla)(t.closest('.y-hc'), e);
  });
  document.addEventListener('dblclick', (e) => {
    const t = e.target.closest('.y-tut, .y-kose'); if (!t) return; const c = t.closest('.y-hc'), d = DZ[c.parentElement.dataset.ygrup];
    if (d && d.b && d.b[c.dataset.ykut]) { delete d.b[c.dataset.ykut]; if (!d.s && !Object.keys(d.b).length) delete DZ[c.parentElement.dataset.ygrup]; yaz(); bitti(c); }
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target.closest && e.target.closest('.y-tut'), yon = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!t || !yon) return;
    e.preventDefault(); const c = t.closest('.y-hc'), g = c.parentElement;
    if (e.shiftKey) { if (!app.telefon) klavyeBoy(c, /Left|Right/.test(e.key), yon); return; }
    const l = hucreler(g), i = l.indexOf(c), j = i + yon; if (j < 0 || j >= l.length) return;
    g.insertBefore(c, yon < 0 ? l[j] : l[j].nextSibling); siraYaz(g); bitti(c);
  });
})();
