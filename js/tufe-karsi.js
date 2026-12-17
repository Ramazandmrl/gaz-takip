/* TÜFE sayfası › Karşılaştır sekmesi (v47, kullanıcı istedi: "yılları ayları karşılaştırabileceğimiz bir ekran").
   Solda seçilen yıllar yan yana (TÜFE kırmızı, Yİ-ÜFE mavi); en yeni yıl solda, en yeni ay üstte. Altta yılın toplamı ve süren yılla
   aynı dönemin toplamı (Ocak–Kasım gibi), böylece yarım yıl tam yılla karşılaştırılmaz. Sağda iki ay: aradaki toplam artış ve çarpan. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, E = GT.endeks;
  const ok = (v) => typeof v === 'number' && isFinite(v), iki = (m) => String(m).padStart(2, '0');
  const yz = (v, d = 2) => (ok(v) ? (u.yuvarla(v, d + 2) < 0 ? '−' : '') + u.fmtYuzde(Math.abs(v), d) : '–');
  const en = (v) => (ok(v) ? u.fmt(v, 2) : '–');
  const AD = { tufe: 'TÜFE', ufe: 'Yİ-ÜFE' }, ALT = { tufe: 'tüketici fiyatları', ufe: 'üretici fiyatları' };
  const GOR = { aylik: 'Aylık değişim', yillik: 'Yıllık değişim', endeks: 'Endeks' };
  const puan = (f) => (ok(f) ? (Math.abs(f) < 5e-5 ? '0,00' : (f > 0 ? '+' : '−') + u.fmt(Math.abs(f) * 100, 2)) : '–');

  E.karsilastir = function (ay) {
    const app = GT.app, o = (app.durum.tufe = app.durum.tufe || {}), tel = !!app.salt;
    const son = E.sonAy('tufe'), sonYil = +son.slice(0, 4), EN = tel ? 4 : 8;
    if (!o.kYil || !o.kYil.length) o.kYil = Array.from({ length: tel ? 3 : 4 }, (_, i) => String(sonYil - i));
    if (!GOR[o.kGor]) o.kGor = 'aylik';
    const yillar = o.kYil.slice().sort().reverse(), gor = o.kGor, iy = yillar.length === 2;
    const deger = (seri, a) => (gor === 'aylik' ? E.aylik(seri, a) : gor === 'yillik' ? E.yillik(seri, a) : E.deger(seri, a)), yaz = gor === 'endeks' ? en : yz;
    const sonu = (seri, y) => { for (let m = 12; m; m--) if (ok(E.deger(seri, `${y}-${iki(m)}`))) return m; return 0; };
    const toplam = (seri, y, m) => (m && sonu(seri, y) >= m ? E.degisim(seri, `${y}-${iki(m)}`, m) : null);
    const ort = (seri, y) => { const n = sonu(seri, y); if (!n) return null; let t = 0; for (let m = 1; m <= n; m++) t += E.deger(seri, `${y}-${iki(m)}`); return t / n; };

    /** Bir endeksin karşılaştırma tablosu: satır = ay, sütun = yıl */
    function tabloVeri(seri) {
      const R = [], n = Math.min(...yillar.map((y) => sonu(seri, y)).filter((x) => x));
      const ff = (a, b) => (!ok(a) || !ok(b) ? '–' : gor === 'endeks' ? yz(a / b - 1) : puan(a - b));
      for (let m = 12; m; m--) {
        const v = yillar.map((y) => deger(seri, `${y}-${iki(m)}`));
        if (!v.some(ok)) continue;
        R.push({ ad: u.AYLAR[m - 1], v: v.map((x) => yaz(x)), f: iy ? ff(v[0], v[1]) : null });
      }
      const ekle = (ad, v, f) => R.push({ ad, v: v.map((x) => (f || yz)(x)), f: iy ? ff(v[0], v[1]) : null, top: true });
      if (gor === 'aylik') {
        if (n < 12) ekle(n === 1 ? 'Ocak' : `Ocak–${u.AYLAR[n - 1]} toplamı`, yillar.map((y) => toplam(seri, y, n)));
        if (yillar.some((y) => sonu(seri, y) === 12)) ekle('Yıl toplamı', yillar.map((y) => toplam(seri, y, 12)));
      } else if (gor === 'endeks') ekle('Yıl ortalaması', yillar.map((y) => ort(seri, y)), en);
      return R;
    }
    const fBas = gor === 'endeks' ? 'Fark<small>%</small>' : 'Fark<small>puan</small>';
    const eski = (seri) => (gor === 'endeks' && seri === 'tufe' ? (yillar.every((y) => y < '2003') ? '1994=100' : yillar.some((y) => y < '2003') ? '2003=100; 2002 ve öncesi 1994=100' : '2003=100') : gor === 'endeks' ? '2003=100' : ALT[seri]);
    const kart = (seri) => {
      const R = tabloVeri(seri), k = u.el(`<section class="te-kart ${seri}" aria-label="${AD[seri]} karşılaştırma"><header><div class="te-ad"><h3>${AD[seri]}</h3><span>${GOR[gor]} · ${eski(seri)}</span></div><span class="te-pay"></span></header>
        <div class="tablo-kap"><table class="tufe-tablo te-tablo te-kar"><thead><tr><th>Ay</th>${yillar.map((y) => `<th>${y}</th>`).join('')}${iy ? `<th class="te-fr">${fBas}</th>` : ''}</tr></thead>
        <tbody>${R.map((r) => `<tr class="${r.top ? 'yil' : ''}"><th>${r.ad}</th>${r.v.map((x, i) => `<td${i ? '' : ' class="te-o"'}>${x}</td>`).join('')}${iy ? `<td class="te-fr">${r.f}</td>` : ''}</tr>`).join('')}</tbody></table></div></section>`);
      k.querySelector('.te-pay').appendChild(GT.paylas.buton(() => model([seri])));
      return k;
    };
    const bolum = (seri) => ({ baslik: `${AD[seri]} · ${GOR[gor]}`, kolonlar: [{ ad: 'Ay' }].concat(yillar.map((y) => ({ ad: y })), iy ? [{ ad: 'Fark', alt: gor === 'endeks' ? '%' : 'puan' }] : []), satirlar: tabloVeri(seri).map((r) => ({ tip: r.top ? 'toplam' : '', h: [r.ad].concat(r.v, iy ? [r.f] : []) })) });
    const model = (l, ek) => ({ ust: GT.ozet.baslik(), baslik: l.length > 1 ? 'TÜFE ve Yİ-ÜFE karşılaştırma' : `${AD[l[0]]} karşılaştırma`, alt: `${GOR[gor]} · ${yillar.join(', ')}`, bolumler: l.map(bolum).concat(ek || []), not: 'Kaynak: TÜİK. En yeni yıl solda, en yeni ay üstte.', dosya: `tufe-ufe-karsilastirma-${yillar.join('-')}` });

    const ciz = (odak) => { app.ciz(); const x = odak && document.querySelector(`#icerik ${odak}`); if (x) x.focus({ preventScroll: true }); };
    // --- üstteki tek satır: yıllar ve ne gösterileceği ---
    const kalan = []; for (let y = sonYil; y >= 1994; y--) if (!yillar.includes(String(y))) kalan.push(String(y));
    const cubuk = u.el(`<div class="te-cubuk te-kcubuk"><span class="te-cet">Yıllar</span><span class="te-yillar">${yillar.map((y) => `<button type="button" class="te-yc" data-cikar="${y}"${yillar.length < 2 ? ' disabled' : ''} title="${y} yılını çıkar" aria-label="${y}, çıkar">${y}<i aria-hidden="true">✕</i></button>`).join('')}
      <select class="te-sc" data-yilekle aria-label="Yıl ekle"${yillar.length >= EN ? ' disabled' : ''}><option value="">＋ yıl ekle</option>${kalan.map((y) => `<option>${y}</option>`).join('')}</select></span>
      <span class="te-gor" role="group" aria-label="Gösterilen">${Object.entries(GOR).map(([k, v]) => `<button type="button" data-gor="${k}" aria-pressed="${k === gor}">${v}</button>`).join('')}</span></div>`);
    cubuk.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cikar) { o.kYil = yillar.filter((y) => y !== b.dataset.cikar); ciz('[data-yilekle]'); } else { o.kGor = b.dataset.gor; ciz(`[data-gor="${o.kGor}"]`); }
    });
    cubuk.querySelector('[data-yilekle]').onchange = (e) => { if (e.target.value) { o.kYil = yillar.concat(e.target.value); ciz('[data-yilekle]'); } };

    // --- iki ay ---
    if (!o.k2) o.k2 = [u.ayKaydir(ay <= son ? ay : son, -12), ay <= son ? ay : son];
    const ikiAy = () => {
      const [a, b] = o.k2.slice().sort(), n = u.ayFark(a, b), s = {};
      for (const q of ['tufe', 'ufe']) s[q] = { art: n ? E.degisim(q, b, n) : 0, r: [['Endeks', E.deger(q, b), E.deger(q, a), en], ['Aylık', E.aylik(q, b), E.aylik(q, a), yz], ['Yıllık', E.yillik(q, b), E.yillik(q, a), yz]] };
      return { a, b, n, s };
    };
    const secim = (i) => { const [y, m] = o.k2[i].split('-'); return `<select class="te-sc" data-k2="${i}" data-p="m" aria-label="${i ? 'Bitiş' : 'Başlangıç'} ayı">${u.AYLAR.map((x, j) => `<option value="${iki(j + 1)}"${iki(j + 1) === m ? ' selected' : ''}>${x}</option>`).join('')}</select><select class="te-sc" data-k2="${i}" data-p="y" aria-label="${i ? 'Bitiş' : 'Başlangıç'} yılı">${Array.from({ length: sonYil - 1993 }, (_, j) => sonYil - j).map((x) => `<option${String(x) === y ? ' selected' : ''}>${x}</option>`).join('')}</select>`; };
    const K = ikiAy(), tabanNot = K.a < '2003-01' ? ' TÜFE endeksi 2002 ve öncesinde 1994=100, sonrasında 2003=100 serisidir; toplam artış iki seri birleştirilerek hesaplanır.' : '';
    const ikiKart = u.el(`<section class="te-kart yer te-iki" aria-label="İki ayı karşılaştır"><header><div class="te-ad"><h3>İki ayı karşılaştır</h3><span>aradaki toplam artış ve çarpan</span></div><span class="te-pay"></span></header>
      <div class="te-iki-ic"><div class="te-ikisec"><span>Başlangıç</span>${secim(0)}<span>Bitiş</span>${secim(1)}</div>
      ${['tufe', 'ufe'].map((q) => `<div class="te-sonuc ${q}" data-sonuc="${q}"><b class="te-et ${q}">${AD[q]}</b><span><b>${yz(K.s[q].art)}</b><small>${K.n} ayda toplam</small></span><span><b>${ok(K.s[q].art) ? '× ' + u.fmt(1 + K.s[q].art, 4) : '–'}</b><small>çarpan</small></span>
        <table><thead><tr><th></th><th>${u.esc(u.ayKisa(K.b))}</th><th>${u.esc(u.ayKisa(K.a))}</th></tr></thead><tbody>${K.s[q].r.map((r) => `<tr><th>${r[0]}</th><td>${r[3](r[1])}</td><td>${r[3](r[2])}</td></tr>`).join('')}</tbody></table></div>`).join('')}
      <p class="te-not">${ok(K.s.tufe.art) ? `TÜFE ile değerleme: 100 TL (${u.esc(u.ayAd(K.a))}) → <b>${u.fmt(100 * (1 + K.s.tufe.art), 2)} TL</b> (${u.esc(u.ayAd(K.b))}).` : 'Seçilen aylardan birinin rakamı yok.'}${tabanNot}</p></div></section>`);
    ikiKart.addEventListener('change', (e) => {
      const s = e.target; if (s.dataset.k2 === undefined) return;
      const i = +s.dataset.k2, p = o.k2[i].split('-'); p[s.dataset.p === 'y' ? 0 : 1] = s.value;
      const y = p.join('-'); o.k2[i] = y > son ? son : y;
      if (y > son) u.toast(`${u.ayAd(y)} henüz açıklanmadı; ${u.ayAd(son)} alındı`, 'uyari');
      ciz(`[data-k2="${i}"][data-p="${s.dataset.p}"]`);
    });
    const ikiBolum = () => ({ baslik: `${u.ayAd(K.a)} → ${u.ayAd(K.b)} (${K.n} ay)`, kolonlar: [{ ad: '' }, { ad: 'Toplam artış' }, { ad: 'Çarpan' }, { ad: 'Endeks', alt: u.ayKisa(K.b) }, { ad: 'Endeks', alt: u.ayKisa(K.a) }], satirlar: ['tufe', 'ufe'].map((q) => ({ tip: '', h: [{ y: AD[q], kalin: true }, { y: yz(K.s[q].art), kalin: true }, ok(K.s[q].art) ? '× ' + u.fmt(1 + K.s[q].art, 4) : '–', en(K.s[q].r[0][1]), en(K.s[q].r[0][2])] })) });
    ikiKart.querySelector('.te-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'İki ayın karşılaştırması', alt: 'TÜFE ve Yİ-ÜFE', bolumler: [ikiBolum()], not: 'Kaynak: TÜİK.' + tabanNot, dosya: `tufe-ufe-${K.a}-${K.b}` })));

    const g = u.el('<div class="te-govde te-kgovde"><div class="te-alanlar esit"></div></div>');
    g.firstChild.append(kart('tufe'), kart('ufe')); g.appendChild(ikiKart);
    return { k: [cubuk, g], model: () => model(['tufe', 'ufe'], [ikiBolum()]) };
  };
})();
