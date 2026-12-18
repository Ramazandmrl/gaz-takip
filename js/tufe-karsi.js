/* TÜFE sayfası › Karşılaştır sekmesi. v47'de geldi; v56'da kullanıcı istedi: "ilgili yıl ve ayları seçince yapsın, seçimi kolaylaştır,
   hazır karşılaştırma kutuları yap".
   - En üstte hazır kutular: sonucu üzerinde yazar, tıklayınca yılları ve ayları aşağıda kendisi seçer (o.kH). Kutular son açıklanan aya göre kayar.
   - Altında seçim: yıllara ve aylara tıklanır (o.kYil, o.kAy; o.kAy boşsa bütün aylar). Tek ay seçilince aylık, yıllık ve endeks birlikte görünür.
   - Tablolar: TÜFE ve Yİ-ÜFE ayrı; en yeni yıl solda, en yeni ay üstte. Art arda aylarda toplam yazılır; süren yılla aynı dönemin toplamı da verilir,
     böylece yarım yıl tam yılla karşılaştırılmaz.
   - İki ay arası: toplam artış ve çarpan (o.k2), hazır süreleriyle. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, E = GT.endeks;
  const ok = (v) => typeof v === 'number' && isFinite(v), iki = (m) => String(m).padStart(2, '0');
  const yz = (v, d = 2) => (ok(v) ? (u.yuvarla(v, d + 2) < 0 ? '−' : '') + u.fmtYuzde(Math.abs(v), d) : '–');
  const en = (v) => (ok(v) ? u.fmt(v, 2) : '–');
  const SERI = ['tufe', 'ufe'], AD = { tufe: 'TÜFE', ufe: 'Yİ-ÜFE' }, ALT = { tufe: 'tüketici fiyatları', ufe: 'üretici fiyatları' };
  const GOR = { aylik: 'Aylık değişim', yillik: 'Yıllık değişim', endeks: 'Endeks' };
  const KISA = u.AYLAR.map((x) => x.slice(0, 3)), BUTUN = Array.from({ length: 12 }, (_, i) => i + 1);
  const puan = (f) => (ok(f) ? (Math.abs(f) < 5e-5 ? '0,00' : (f > 0 ? '+' : '−') + u.fmt(Math.abs(f) * 100, 2)) : '–');
  const aralik = (a, b) => (a === b ? u.AYLAR[a - 1] : `${u.AYLAR[a - 1]}–${u.AYLAR[b - 1]}`);
  const sinir = () => (GT.app.salt ? 4 : 8);

  // ---------------------------------------------------------------------
  //  Hazır karşılaştırmalar: s = sütunlar [başlık, (seri) => değer], sec = aşağıda seçilecek yıllar, aylar ve gösterim
  // ---------------------------------------------------------------------
  function hazirlar() {
    const son = E.sonAy('tufe'), y = +son.slice(0, 4), m = +son.slice(5), ky = (a) => u.ayKisa(a), once = u.ayKaydir(son, -1), gecen = u.ayKaydir(son, -12);
    const yb = (yil, ay) => [`${ay === 1 ? KISA[0] : ay === 12 ? '' : `${KISA[0]}–${KISA[ay - 1]}`} ${ay === 12 ? yil : iki(yil % 100)}`.trim(), (q) => E.degisim(q, `${yil}-${iki(ay)}`, ay)];
    const tam = m === 12 ? y : y - 1, yil = (n, ilk = y) => Array.from({ length: n }, (_, i) => String(ilk - i));
    const ayl = (a) => [ky(a), (q) => E.aylik(q, a)], yll = (a) => [ky(a), (q) => E.yillik(q, a)];
    return [
      { id: 'onceki', ad: 'Geçen aya göre', s: [ayl(son), ayl(once)], sec: { yil: Array.from(new Set([son, once].map((a) => a.slice(0, 4)))), ay: [m, +once.slice(5)], gor: 'aylik' } },
      { id: 'ayni', ad: 'Geçen yılın aynı ayı', s: [ayl(son), ayl(gecen)], sec: { yil: yil(2), ay: [m], gor: 'aylik' } },
      { id: 'yilbasi', ad: 'Yılbaşından bu yana', s: [yb(y, m), yb(y - 1, m)], sec: { yil: yil(2), ay: m === 12 ? [] : BUTUN.slice(0, m), gor: 'aylik' } },
      { id: 'yillik', ad: 'Yıllık enflasyon', s: [yll(son), yll(gecen)], sec: { yil: yil(2), ay: [], gor: 'yillik' } },
      { id: 'tam', ad: 'Tam yıllar', s: [yb(tam, 12), yb(tam - 1, 12)], sec: { yil: yil(2, tam), ay: [], gor: 'aylik' } },
      { id: 'dort', ad: 'Son dört yıl', genis: true, s: [yb(y, m), yb(y - 1, 12), yb(y - 2, 12), yb(y - 3, 12)], sec: { yil: yil(4), ay: [], gor: 'aylik' } },
    ];
  }
  /** Sayfanın seçimi: hazır kutu (o.kH) ya da elle seçilen yıllar / aylar */
  function secim(o) {
    const h = hazirlar();
    if (!o.kH && !(o.kYil && o.kYil.length)) o.kH = 'dort';
    const z = o.kH && h.find((x) => x.id === o.kH);
    if (z) { o.kYil = z.sec.yil.slice(0, sinir()); o.kAy = z.sec.ay.slice(); o.kGor = z.sec.gor; } else o.kH = '';
    if (!GOR[o.kGor]) o.kGor = 'aylik';
    const ay = (o.kAy && o.kAy.length ? o.kAy.slice() : BUTUN.slice()).sort((a, b) => a - b);
    return { hazir: h, yillar: o.kYil.slice().sort().reverse(), aylar: ay, hepsi: ay.length === 12, gor: o.kGor };
  }
  // ---- sayfanın kayıtlı açılış görünümü (views/tufe.js › gorunum) ----
  const sonu2 = () => { const s = E.sonAy('tufe'); return GT.app.ay <= s ? GT.app.ay : s; };
  E.karsiAl = (o) => {
    const x = secim(o), k = (o.k2 || []).slice().sort(), n = k.length ? u.ayFark(k[0], k[1]) : 12;
    return Object.assign(o.kH ? { kH: o.kH } : { kYil: x.yillar, kAy: x.hepsi ? [] : x.aylar, kGor: x.gor }, { k2: !k.length || (k[1] === sonu2() && n === 12) ? '' : k[1] === sonu2() ? String(n) : k.join() });
  };
  E.karsiVer = (o, v) => {
    for (const a of ['kH', 'kYil', 'kAy', 'kGor', 'k2']) delete o[a];
    if (v.kH) o.kH = v.kH; else if (v.kYil && v.kYil.length) { o.kYil = v.kYil.map(String); o.kAy = v.kAy || []; o.kGor = v.kGor; }
    const k2 = String(v.k2 || ''); // (dizi de gelse '2024-12,2025-12' olur)
    if (/^\d+$/.test(k2)) o.k2 = [u.ayKaydir(sonu2(), -k2), sonu2()]; else if (/^\d{4}-\d\d,\d{4}-\d\d$/.test(k2)) o.k2 = k2.split(',');
  };

  /** İki ay arasındaki artış ve çarpan. o.k2: seçili iki ay, ciz(odak): seçim değişince yeniden çizer (sayfa ya da js/tufe-pencere.js) */
  E.ikiAy = function (o, ciz) {
    const son = E.sonAy('tufe'), hepYil = Array.from({ length: +son.slice(0, 4) - 1993 }, (_, i) => String(+son.slice(0, 4) - i));
    const s2 = sonu2(); if (!o.k2) o.k2 = [u.ayKaydir(s2, -12), s2];
    const [a, b] = o.k2.slice().sort(), n = u.ayFark(a, b), K = {};
    for (const q of SERI) K[q] = { art: n ? E.degisim(q, b, n) : 0, r: [['Endeks', E.deger(q, b), E.deger(q, a), en], ['Aylık', E.aylik(q, b), E.aylik(q, a), yz], ['Yıllık', E.yillik(q, b), E.yillik(q, a), yz]] };
    const SURE = [[3, 'Son 3 ay'], [6, 'Son 6 ay'], [12, 'Son 12 ay'], [+son.slice(5), 'Yılbaşından'], [60, 'Son 5 yıl']].filter((x, i, l) => l.findIndex((y) => y[0] === x[0]) === i);
    const kutu2 = (i) => { const [y, m] = o.k2[i].split('-'); return `<select class="te-sc" data-k2="${i}" data-p="m" aria-label="${i ? 'Bitiş' : 'Başlangıç'} ayı">${u.AYLAR.map((x, j) => `<option value="${iki(j + 1)}"${iki(j + 1) === m ? ' selected' : ''}>${x}</option>`).join('')}</select><select class="te-sc" data-k2="${i}" data-p="y" aria-label="${i ? 'Bitiş' : 'Başlangıç'} yılı">${hepYil.map((x) => `<option${x === y ? ' selected' : ''}>${x}</option>`).join('')}</select>`; };
    const tabanNot = a < '2003-01' ? ' TÜFE endeksi 2002 ve öncesinde 1994=100, sonrasında 2003=100 serisidir; toplam artış iki seri birleştirilerek hesaplanır.' : '';
    const ikiKart = u.el(`<section class="te-kart yer te-iki" aria-label="İki ay arasındaki artış"><header><div class="te-ad"><h3>İki ay arasındaki artış</h3><span>toplam artış ve çarpan</span></div><span class="te-pay"></span></header>
      <div class="te-iki-ic"><div class="te-sure" role="group" aria-label="Hazır süreler">${SURE.map(([x, ad]) => `<button type="button" class="te-yc" data-sure2="${x}" aria-pressed="${b === son && n === x}">${ad}</button>`).join('')}</div>
      <div class="te-ikisec"><span>Başlangıç</span>${kutu2(0)}<span>Bitiş</span>${kutu2(1)}</div>
      ${SERI.map((q) => `<div class="te-sonuc ${q}" data-sonuc="${q}"><b class="te-et ${q}">${AD[q]}</b><span><b>${yz(K[q].art)}</b><small>${n} ayda toplam</small></span><span><b>${ok(K[q].art) ? '× ' + u.fmt(1 + K[q].art, 4) : '–'}</b><small>çarpan</small></span>
        <table><thead><tr><th></th><th>${u.esc(u.ayKisa(b))}</th><th>${u.esc(u.ayKisa(a))}</th></tr></thead><tbody>${K[q].r.map((r) => `<tr><th>${r[0]}</th><td>${r[3](r[1])}</td><td>${r[3](r[2])}</td></tr>`).join('')}</tbody></table></div>`).join('')}
      <p class="te-not">${ok(K.tufe.art) ? `TÜFE ile değerleme: 100 TL (${u.esc(u.ayAd(a))}) → <b>${u.fmt(100 * (1 + K.tufe.art), 2)} TL</b> (${u.esc(u.ayAd(b))}).` : 'Seçilen aylardan birinin rakamı yok.'}${tabanNot}</p></div></section>`);
    ikiKart.addEventListener('click', (e) => { const x = e.target.closest('[data-sure2]'); if (x) { o.k2 = [u.ayKaydir(son, -x.dataset.sure2), son]; ciz(`[data-sure2="${x.dataset.sure2}"]`); } });
    ikiKart.addEventListener('change', (e) => {
      const s = e.target; if (s.dataset.k2 === undefined) return;
      const i = +s.dataset.k2, p = o.k2[i].split('-'); p[s.dataset.p === 'y' ? 0 : 1] = s.value;
      const y = p.join('-'); o.k2[i] = y > son ? son : y;
      if (y > son) u.toast(`${u.ayAd(y)} henüz açıklanmadı; ${u.ayAd(son)} alındı`, 'uyari');
      ciz(`[data-k2="${i}"][data-p="${s.dataset.p}"]`);
    });
    const ikiBolum = () => ({ baslik: `${u.ayAd(a)} → ${u.ayAd(b)} (${n} ay)`, kolonlar: [{ ad: '' }, { ad: 'Toplam artış' }, { ad: 'Çarpan' }, { ad: 'Endeks', alt: u.ayKisa(b) }, { ad: 'Endeks', alt: u.ayKisa(a) }], satirlar: SERI.map((q) => ({ tip: '', h: [{ y: AD[q], kalin: true }, { y: yz(K[q].art), kalin: true }, ok(K[q].art) ? '× ' + u.fmt(1 + K[q].art, 4) : '–', en(K[q].r[0][1]), en(K[q].r[0][2])] })) });
    ikiKart.querySelector('.te-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'İki ay arasındaki artış', alt: 'TÜFE ve Yİ-ÜFE', bolumler: [ikiBolum()], not: 'Kaynak: TÜİK.' + tabanNot, dosya: `tufe-ufe-${a}-${b}` })));
    return { kart: ikiKart, bolum: ikiBolum };
  };
  E.karsilastir = function () {
    const app = GT.app, o = (app.durum.tufe = app.durum.tufe || {});
    const son = E.sonAy('tufe'), sonYil = +son.slice(0, 4), EN = sinir();
    const { hazir, yillar, aylar, hepsi, gor } = secim(o), ikiYil = yillar.length === 2, tekAy = aylar.length === 1;
    const m1 = aylar[0], m2 = aylar[aylar.length - 1], dizi = m2 - m1 + 1 === aylar.length; // aylar art arda mı
    const F = { aylik: E.aylik, yillik: E.yillik, endeks: E.deger }, YAZ = { aylik: yz, yillik: yz, endeks: en };
    const sonu = (seri, y) => { for (let m = 12; m; m--) if (ok(E.deger(seri, `${y}-${iki(m)}`))) return m; return 0; };
    const toplam = (seri, y, a, b) => (sonu(seri, y) >= b ? E.degisim(seri, `${y}-${iki(b)}`, b - a + 1) : null);
    const ort = (seri, y) => { const l = aylar.map((m) => E.deger(seri, `${y}-${iki(m)}`)).filter(ok); return l.length ? l.reduce((t, x) => t + x, 0) / l.length : null; };
    const fark = (g, a, b) => (!ok(a) || !ok(b) ? '–' : g === 'endeks' ? yz(a / b - 1) : puan(a - b));

    /** Bir endeksin karşılaştırma tablosu: satır = ay (tek ayda ölçü), sütun = yıl */
    function tabloVeri(seri) {
      const R = [], ekle = (ad, v, g, top) => R.push({ ad, v: v.map((x) => YAZ[g](x)), f: ikiYil ? fark(g, v[0], v[1]) : null, top });
      if (tekAy) { for (const g of Object.keys(GOR)) ekle(GOR[g].replace(' değişim', ''), yillar.map((y) => F[g](seri, `${y}-${iki(m1)}`)), g); return R; }
      for (const m of aylar.slice().reverse()) { const v = yillar.map((y) => F[gor](seri, `${y}-${iki(m)}`)); if (v.some(ok)) ekle(u.AYLAR[m - 1], v, gor); }
      if (gor === 'aylik' && dizi) {
        const n = Math.min(m2, ...yillar.map((y) => sonu(seri, y)).filter((x) => x));
        for (const b of Array.from(new Set([n, m2]))) if (b > m1 && yillar.some((y) => sonu(seri, y) >= b)) ekle(m1 === 1 && b === 12 ? 'Yıl toplamı' : `${aralik(m1, b)} toplamı`, yillar.map((y) => toplam(seri, y, m1, b)), 'aylik', true);
      } else if (gor === 'endeks') ekle(hepsi ? 'Yıl ortalaması' : 'Ortalama', yillar.map((y) => ort(seri, y)), 'endeks', true);
      return R;
    }
    const ayYazi = hepsi ? 'bütün aylar' : dizi ? aralik(m1, m2) : aylar.map((m) => u.AYLAR[m - 1]).join(', ');
    const taban = (seri) => (seri === 'ufe' || yillar.every((y) => y >= '2003') ? '2003=100' : yillar.every((y) => y < '2003') ? '1994=100' : '2003=100; 2002 ve öncesi 1994=100');
    const alt = (seri) => (tekAy ? `${ALT[seri]} · endeks ${taban(seri)}` : `${GOR[gor]} · ${gor === 'endeks' ? taban(seri) : ALT[seri]}`);
    const ilkBas = tekAy ? u.AYLAR[m1 - 1] : 'Ay', fAlt = tekAy ? '' : gor === 'endeks' ? '%' : 'puan';
    const fYaz = (r) => (tekAy && r.f !== '–' && r.ad !== 'Endeks' ? `${r.f} puan` : r.f);
    const kart = (seri) => {
      const R = tabloVeri(seri), k = u.el(`<section class="te-kart ${seri}" aria-label="${AD[seri]} karşılaştırma"><header><div class="te-ad"><h3>${AD[seri]}</h3><span>${alt(seri)}</span></div><span class="te-pay"></span></header>
        <div class="tablo-kap"><table class="tufe-tablo te-tablo te-kar${yillar.length > 4 ? ' sik' : ''}"><thead><tr><th>${ilkBas}</th>${yillar.map((y) => `<th>${y}</th>`).join('')}${ikiYil ? `<th class="te-fr">Fark${fAlt ? `<small>${fAlt}</small>` : ''}</th>` : ''}</tr></thead>
        <tbody>${R.map((r) => `<tr class="${r.top ? 'yil' : ''}"><th>${r.ad}</th>${r.v.map((x, i) => `<td${i ? '' : ' class="te-o"'}>${x}</td>`).join('')}${ikiYil ? `<td class="te-fr">${fYaz(r)}</td>` : ''}</tr>`).join('')}</tbody></table></div></section>`);
      k.querySelector('.te-pay').appendChild(GT.paylas.buton(() => model([seri])));
      return k;
    };
    const bolum = (seri) => ({ baslik: `${AD[seri]} · ${tekAy ? u.AYLAR[m1 - 1] : GOR[gor]}`, kolonlar: [{ ad: ilkBas }].concat(yillar.map((y) => ({ ad: y })), ikiYil ? [{ ad: 'Fark', alt: fAlt }] : []), satirlar: tabloVeri(seri).map((r) => ({ tip: r.top ? 'toplam' : '', h: [r.ad].concat(r.v, ikiYil ? [fYaz(r)] : []) })) });
    const model = (l, ek) => ({ ust: GT.ozet.baslik(), baslik: l.length > 1 ? 'TÜFE ve Yİ-ÜFE karşılaştırma' : `${AD[l[0]]} karşılaştırma`, alt: `${tekAy ? '' : GOR[gor] + ' · '}${yillar.join(', ')} · ${ayYazi}`, bolumler: l.map(bolum).concat(ek || []), not: 'Kaynak: TÜİK. En yeni yıl solda, en yeni ay üstte.', dosya: `tufe-ufe-karsilastirma-${yillar.join('-')}` });

    const ciz = (odak) => { app.ciz(); const x = odak && document.querySelector(`#icerik ${odak}`); if (x) x.focus({ preventScroll: true }); };
    const elle = (d) => { o.kH = ''; o.kYil = d.yil || yillar; o.kAy = d.ay || (hepsi ? [] : aylar); o.kGor = d.gor || gor; };

    // --- hazır kutular ---
    const hz = u.el(`<div class="te-hazir" role="group" aria-label="Hazır karşılaştırmalar">${hazir.map((z) => `<button type="button" class="te-hz${z.genis ? ' genis' : ''}" data-hz="${z.id}" aria-pressed="${z.id === o.kH}" style="--n:${z.s.length}"><b>${z.ad}</b><span class="te-hz-t"><i></i>${z.s.map((x) => `<i>${u.esc(x[0])}</i>`).join('')}${SERI.map((q) => `<em class="${q}">${AD[q]}</em>${z.s.map((x) => `<u class="${q}">${yz(x[1](q))}</u>`).join('')}`).join('')}</span></button>`).join('')}</div>`);
    hz.addEventListener('click', (e) => { const b = e.target.closest('[data-hz]'); if (b) { o.kH = b.dataset.hz; ciz(`[data-hz="${o.kH}"]`); } });

    // --- kendiniz seçin: yıllar ve aylar ---
    const hepYil = Array.from({ length: sonYil - 1993 }, (_, i) => String(sonYil - i)), YENI = app.salt ? 8 : 12, eski = !!o.kEski || yillar.some((y) => +y <= sonYil - YENI);
    const dg = (ek, s, yazi, ad = '') => `<button type="button" class="te-yc" ${ek} aria-pressed="${s}"${ad ? ` aria-label="${ad}"` : ''}>${yazi}</button>`;
    const ks = u.el(`<section class="te-ksec" aria-label="Yılları ve ayları seçin">
      <div class="te-ks"><span class="te-cet">Yıllar</span><span class="te-yillar">${(eski ? hepYil : hepYil.slice(0, YENI)).map((y) => dg(`data-ky="${y}"`, yillar.includes(y), y)).join('')}${yillar.some((y) => +y <= sonYil - YENI) ? '' : `<button type="button" class="te-daha" data-eski aria-expanded="${eski}">${eski ? 'Eski yılları gizle' : `${hepYil[YENI]} ve öncesi`}</button>`}</span></div>
      <div class="te-ks"><span class="te-cet">Aylar</span><span class="te-yillar">${dg('data-ka="0"', hepsi, 'Bütün aylar')}${BUTUN.map((m) => dg(`data-ka="${m}"`, !hepsi && aylar.includes(m), app.salt ? KISA[m - 1] : u.AYLAR[m - 1], u.AYLAR[m - 1])).join('')}</span></div>
      ${tekAy ? '' : `<div class="te-ks"><span class="te-cet">Gösterilen</span><span class="te-gor" role="group" aria-label="Gösterilen">${Object.entries(GOR).map(([k, v]) => `<button type="button" data-gor="${k}" aria-pressed="${k === gor}">${v}</button>`).join('')}</span>${gor === 'aylik' && !dizi ? '<span class="te-kipucu">Toplam, art arda gelen aylarda yazılır.</span>' : ''}</div>`}</section>`);
    ks.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('eski' in d) { o.kEski = !eski; ciz('[data-eski]'); return; }
      if (d.gor) { elle({ gor: d.gor }); ciz(`[data-gor="${d.gor}"]`); return; }
      if (d.ky) {
        const var1 = yillar.includes(d.ky);
        if (var1 && yillar.length === 1) { u.toast('En az bir yıl seçili kalmalı. Önce başka bir yıl seçin.'); return; }
        if (!var1 && yillar.length >= EN) { u.toast(`En çok ${EN} yıl yan yana karşılaştırılır. Önce bir yılı kaldırın.`, 'uyari'); return; }
        elle({ yil: var1 ? yillar.filter((y) => y !== d.ky) : yillar.concat(d.ky) }); ciz(`[data-ky="${d.ky}"]`); return;
      }
      // aylar: hepsi seçiliyken bir aya tıklamak yalnız o ayı seçer, sonraki tıklamalar ekler / çıkarır
      const m = +d.ka, l = !m ? [] : hepsi ? [m] : aylar.includes(m) ? aylar.filter((x) => x !== m) : aylar.concat(m);
      elle({ ay: l.length === 12 ? [] : l }); ciz(`[data-ka="${m}"]`);
    });

    const { kart: ikiKart, bolum: ikiBolum } = E.ikiAy(o, ciz);
    const g = u.el(`<div class="te-govde te-kgovde"><div class="te-alanlar esit${gor === 'endeks' && yillar.length > 6 ? ' altalta' : ''}"></div></div>`);
    g.firstChild.append(...SERI.map(kart)); g.appendChild(ikiKart);
    return { k: [hz, ks, g], model: () => model(SERI, [ikiBolum()]) };
  };
})();
