/* İcmal: şirket bazında alış (Sm3) ve maliyet (TL) özeti, muhasebe fatura giriş tablosu */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;

  function durum() {
    const d = (GT.app.durum.icmal = GT.app.durum.icmal || {});
    if (d.sirket === undefined) d.sirket = '';
    return d;
  }

  function faturaGiris(ay, sirket) {
    const h = GT.h, ic = h.icmal(ay, sirket), hs = GT.S.ana.ayarlar.hesaplar || {}, k = 1 + h.kdv();
    const b = ic.botas;
    const satirlar = [
      { ted: 'BOTAŞ', hesap: hs.botasKonut, sm3: b.konutSm3, tutar: b.konutTL },
      { ted: '', hesap: hs.botasSerbest, sm3: b.serbestSm3, tutar: b.serbestTL },
      { ted: '', hesap: hs.karsi, sm3: b.konutSm3 + b.serbestSm3, tutar: b.konutTL + b.serbestTL, karsi: true },
    ];
    for (const c of ic.cng) {
      const t = h.tedarikci(c.ted);
      satirlar.push({ ted: c.ted, hesap: c.hesap || t.hesap, sm3: c.sm3, tutar: c.tl, h621: c.tl - c.hizmet, h740: c.hizmet, k621: t.hesap621, k740: t.hesap740 });
      satirlar.push({ ted: '', hesap: hs.karsi, sm3: c.sm3, tutar: c.tl, karsi: true });
    }
    satirlar.forEach((s) => { s.kdvli = s.tutar * k; });
    return satirlar;
  }

  function sirketIcmal(kap, ay, sirket) {
    const h = GT.h, ic = h.icmal(ay, sirket), b = ic.botas;
    const veri = [Object.assign({ ad: 'BOTAŞ', gaz: 'Boru Gazı' }, b)].concat(ic.cng.map((c) => ({ ad: c.ted, gaz: c.gaz, konutSm3: c.sm3, konutSm3Rev: c.sm3Rev, konutTL: c.tl, konutTLRev: c.tlRev })));
    const k1 = u.el(`<div class="kart"><h3>İcmal verisi · ${u.esc(sirket)}</h3>${GT.grid.tabloHtml([
      { b: 'Tedarikçi', k: 'ad' }, { b: 'Gaz', k: 'gaz' },
      { b: 'Sm3 Konut · Dönem Ft', k: 'konutSm3', tip: 'num' }, { b: 'Sm3 Konut · Revize', k: 'konutSm3Rev', tip: 'num' },
      { b: 'Sm3 Serbest · Dönem Ft', k: 'serbestSm3', tip: 'num' }, { b: 'Sm3 Serbest · Revize', k: 'serbestSm3Rev', tip: 'num' },
      { b: 'TL Konut · Dönem Ft', k: 'konutTL', tip: 'num' }, { b: 'TL Konut · Revize', k: 'konutTLRev', tip: 'num' },
      { b: 'TL Serbest · Dönem Ft', k: 'serbestTL', tip: 'num' }, { b: 'TL Serbest · Revize', k: 'serbestTLRev', tip: 'num' },
    ], veri, { toplam: 'Toplam' })}
      <p class="kucuk soluk">Revize faturalarda: Enerya'nın kestiği fatura tamamı Konut 153'ten, Botaş'ın kestiği fatura tamamı Serbest 153 hesabına girilir. Botaş revize Sm3: Konut'tan düşülen miktar serbeste eklenir.</p></div>`);
    k1.querySelector('.grid-sar').classList.add('uzun');
    kap.appendChild(k1);
    const iz = u.el('<div class="izgara2"></div>');
    const a = ic.alis, m = ic.maliyet;
    iz.appendChild(u.el(`<div class="kart"><h3>İcmal alış (Sm3)</h3>${GT.grid.tabloHtml([{ b: 'BOTAŞ Konut', k: 'konut', tip: 'num' }, { b: 'BOTAŞ Serbest', k: 'serbest', tip: 'num' }, { b: 'LNG-CNG', k: 'cng', tip: 'num' }, { b: 'Alış toplam', k: 'toplam', tip: 'num' }], [a])}</div>`));
    iz.appendChild(u.el(`<div class="kart"><h3>İcmal maliyet (TL)</h3>${GT.grid.tabloHtml([{ b: 'Konut maliyet', k: 'konut', tip: 'num' }, { b: 'Serbest maliyet', k: 'serbest', tip: 'num' }, { b: 'LNG-CNG maliyet', k: 'cng', tip: 'num' }, { b: 'Toplam maliyet', k: 'toplam', tip: 'num' }], [m])}</div>`));
    kap.appendChild(iz);
    const fg = faturaGiris(ay, sirket);
    const k3 = u.el(`<div class="kart"><h3>Fatura giriş (muhasebe) · ${u.esc(sirket)}</h3>${GT.grid.tabloHtml([
      { b: 'Tedarikçi', k: 'ted' }, { b: 'Hesap', k: 'hesap' }, { b: 'Sm3', k: 'sm3', tip: 'num' }, { b: 'Tutar', k: 'tutar', tip: 'num' }, { b: 'KDV dahil', k: 'kdvli', tip: 'num' },
      { b: '621 (gaz bedeli)', k: 'h621', tip: 'num' }, { b: '740 (hizmet bedeli)', k: 'h740', tip: 'num' }, { b: '621 / 740 hesap', f: (r) => (r.k621 || r.k740 ? `${r.k621 || ''} / ${r.k740 || ''}` : '') },
    ], fg, { satirSinif: (r) => (r.karsi ? 'pasif' : '') })}</div>`);
    k3.querySelector('.grid-sar').classList.add('uzun');
    kap.appendChild(k3);
  }

  function ozet(ay) {
    const h = GT.h;
    return h.sirketler().map((s) => { const ic = h.icmal(ay, s.ad); return { sirket: s.ad, aK: ic.alis.konut, aS: ic.alis.serbest, aC: ic.alis.cng, aT: ic.alis.toplam, mK: ic.maliyet.konut, mS: ic.maliyet.serbest, mC: ic.maliyet.cng, mT: ic.maliyet.toplam }; });
  }
  const OZET_SUT = [
    { b: 'Şirket', k: 'sirket', w: 16 }, { b: 'Alış Konut Sm3', k: 'aK', tip: 'num' }, { b: 'Alış Serbest Sm3', k: 'aS', tip: 'num' }, { b: 'Alış LNG-CNG Sm3', k: 'aC', tip: 'num' }, { b: 'Alış toplam Sm3', k: 'aT', tip: 'num' },
    { b: 'Konut maliyet', k: 'mK', tip: 'num' }, { b: 'Serbest maliyet', k: 'mS', tip: 'num' }, { b: 'LNG-CNG maliyet', k: 'mC', tip: 'num' }, { b: 'Toplam maliyet', k: 'mT', tip: 'num' },
  ];

  function excel(ay) {
    const h = GT.h;
    const sayfalar = [GT.xlsx.tablo('İcmal Özet', OZET_SUT, ozet(ay), { toplam: true, ust: [[`İcmal – ${u.ayAd(ay)}`]] })];
    const fg = [];
    for (const s of h.sirketler()) for (const r of faturaGiris(ay, s.ad)) fg.push(Object.assign({ sirket: s.ad }, r));
    sayfalar.push(GT.xlsx.tablo('Fatura Giriş', [{ b: 'Şirket', k: 'sirket' }, { b: 'Tedarikçi', k: 'ted' }, { b: 'Hesap', k: 'hesap' }, { b: 'Sm3', k: 'sm3', tip: 'num' }, { b: 'Tutar', k: 'tutar', tip: 'num' }, { b: 'KDV dahil', k: 'kdvli', tip: 'num' }, { b: '621', k: 'h621', tip: 'num' }, { b: '740', k: 'h740', tip: 'num' }], fg));
    GT.xlsx.indir(`Icmal_${ay}`, sayfalar);
  }

  /** "Kayıt" sayfası: İcmal bu sayfanın içinde (kullanıcı istedi; eski #/icmal adresi buraya gelir) */
  GT.sayfalar.kayit = GT.sayfalar.icmal = {
    ciz(kap, ay) {
      const app = GT.app, dr = durum();
      app.baslik(kap, 'Kayıt', `${u.ayAd(ay)} · İcmal: alış ve maliyet özeti, fatura giriş tablosu`, [{ yazi: '⬇ Excel (tüm şirketler)', tik: () => excel(ay) }]);
      kap.appendChild(u.el('<div class="sekmeler"><button class="aktif" aria-current="page">İcmal</button></div>'));
      const ara = u.el(`<div class="cizgi-ara"><label>Şirket <select>${u.secenekler(GT.h.sirketler().map((s) => s.ad), dr.sirket, 'Tüm şirketler (özet)')}</select></label></div>`);
      ara.querySelector('select').onchange = (e) => { dr.sirket = e.target.value; app.ciz(); };
      kap.appendChild(ara);
      if (dr.sirket) { sirketIcmal(kap, ay, dr.sirket); return; }
      const k = u.el(`<div class="kart"><h3>Tüm şirketler</h3>${GT.grid.tabloHtml(OZET_SUT, ozet(ay), { toplam: 'Genel toplam' })}</div>`);
      k.querySelector('.grid-sar').classList.add('uzun');
      kap.appendChild(k);
    },
  };
})();
