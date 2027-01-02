/* Kayıt: muhasebe programına atılacak sonuç.
   - Fatura giriş (muhasebe fişi): şirket bazında dönem faturaları; Borç 153 (Konut / Serbest / LNG-CNG), Alacak karşı hesap.
     Tutarlar KDV hariç; sıfır satırlar yazılmaz; fiş kendi içinde dengelidir (borç = alacak).
   - LNG / CNG maliyet dağılımı: 621 gaz bedeli / 740 hizmet bedeli
   - Revize faturaları: bu muhasebe dönemine giren revize kayıtlarının 153 hesaplara etkisi
   - Mutabakat: fişin KDV dahil toplamı Ödemeler sayfasındaki dönem faturasıyla tutmalıdır (GT.kontrol)
   - İcmal: şirket bazında alış (Sm3) ve maliyet (TL) özeti (Excel'deki İcmal sayfası) */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const dolu = (v) => typeof v === 'number' && Math.abs(v) >= 0.005;
  const f2 = (v) => (dolu(v) ? u.fmt(v, 2) : '');
  const f0 = (v) => (dolu(v) ? u.fmt(v, 0) : '');

  function durum() {
    const d = (GT.app.durum.icmal = GT.app.durum.icmal || {});
    if (d.sirket === undefined) d.sirket = '';
    if (!d.sekme) d.sekme = 'fis';
    return d;
  }
  const secili = (dr) => (dr.sirket ? GT.h.sirketler().filter((s) => s.ad === dr.sirket) : GT.h.sirketler());

  /** Bir şirketin fişi: tedarikçi başına 153 satırları (borç) ve karşı hesap satırı (alacak) */
  function fis(ay, s) {
    const h = GT.h, ic = h.icmal(ay, s.ad), hs = GT.S.ana.ayarlar.hesaplar || {}, bh = h.botasHesap(), k = 1 + h.kdv(), b = ic.botas;
    const donem = u.ayAd(ay), satirlar = [];
    const grup = (ted, kalemler) => {
      const l = kalemler.filter((x) => dolu(x.tutar) || dolu(x.sm3));
      if (!l.length) return;
      const cari = h.tedarikci(ted).cari || '';
      let top = 0;
      for (const x of l) {
        top += x.tutar;
        satirlar.push({ sirket: s.ad, sk: s.sk, ted, cari, hesap: x.hesap || '', ack: x.ack, sm3: x.sm3, borc: x.tutar > 0 ? x.tutar : null, alacak: x.tutar < 0 ? -x.tutar : null, kdvli: x.tutar * k, tutar: x.tutar });
      }
      satirlar.push({ sirket: s.ad, sk: s.sk, ted, cari, hesap: hs.karsi || '', ack: `${ted} ${donem} alışı karşılığı`, sm3: null, borc: top < 0 ? -top : null, alacak: top > 0 ? top : null, karsi: true, tutar: 0 });
    };
    grup('BOTAŞ', [
      { hesap: bh.k153, ack: `${donem} doğal gaz alışı · Konut`, sm3: b.konutSm3, tutar: b.konutTL },
      { hesap: bh.s153, ack: `${donem} doğal gaz alışı · Serbest`, sm3: b.serbestSm3, tutar: b.serbestTL },
    ]);
    for (const c of ic.cng) grup(c.ted, [{ hesap: c.hesap || h.tedarikci(c.ted).hesap, ack: `${donem} ${c.gaz || 'LNG / CNG'} alışı`, sm3: c.sm3, tutar: c.tl }]);
    return { sirket: s.ad, sk: s.sk, satirlar, sm3: u.sum(satirlar, (r) => (r.karsi ? 0 : r.sm3)), borc: u.sum(satirlar, (r) => r.borc), alacak: u.sum(satirlar, (r) => r.alacak), net: u.sum(satirlar, (r) => r.tutar) };
  }
  /** Hesap kodu, altında adı (v83, kullanıcı istedi: 153, 621 ve 740 hesapları adlarıyla) */
  const hesapHtml = (kod) => `${u.esc(kod || '—')}${GT.h.hesapAd(kod) ? `<small class="kf-had">${u.esc(GT.h.hesapAd(kod))}</small>` : ''}`;
  const fisler = (ay, ss) => ss.map((s) => fis(ay, s)).filter((f) => f.satirlar.length);

  /** LNG / CNG tutarının 621 (gaz bedeli) ve 740 (hizmet bedeli) dağılımı */
  function dagilim(ay, ss) {
    const h = GT.h, l = [];
    for (const s of ss) for (const c of h.icmal(ay, s.ad).cng) {
      if (!dolu(c.tl)) continue;
      const t = h.tedarikci(c.ted);
      l.push({ sirket: s.ad, sk: s.sk, ted: c.ted, gaz: c.gaz, sm3: c.sm3, k621: t.hesap621 || '', h621: c.tl - c.hizmet, k740: t.hesap740 || '', h740: c.hizmet, toplam: c.tl });
    }
    return l;
  }

  /** Dağılım kartı (TÜFE sayfasındaki pencerede de açılır; js/tufe-pencere.js) */
  function dagilimKart(dg) {
    const sut = [{ b: 'Şirket', k: 'sirket' }, { b: 'Tedarikçi', k: 'ted' }, { b: 'Sm3', k: 'sm3', tip: 'num', d: 0 }, { b: '621 hesap', k: 'k621', html: (r) => hesapHtml(r.k621) }, { b: '621 · gaz bedeli', k: 'h621', tip: 'num' }, { b: '740 hesap', k: 'k740', html: (r) => hesapHtml(r.k740) }, { b: '740 · hizmet bedeli', k: 'h740', tip: 'num' }, { b: 'Toplam', k: 'toplam', tip: 'num' }];
    const k2 = u.el(`<div class="kart kf-dagilim"><h3>LNG / CNG maliyet dağılımı <span class="soluk kucuk">621 gaz bedeli · 740 hizmet bedeli · KDV hariç TL</span></h3>${GT.grid.tabloHtml(sut, dg, { toplam: 'Toplam' })}
      <p class="pn-not">Hizmet bedeli = Sm3 × lokasyonun hizmet birim fiyatı (TÜFE ile güncellenir). Gaz bedeli = fatura tutarı − hizmet bedeli.</p></div>`);
    k2.querySelector('.grid-sar').classList.add('uzun');
    return k2;
  }
  GT.kayitDagilim = (ay) => { const dg = dagilim(ay, GT.h.sirketler()); return dg.length ? dagilimKart(dg) : null; };

  /** Bu muhasebe dönemine giren revize faturaları: 153 hesaplara etkisi (KDV hariç, işaretli) */
  function revizeler(ay, ss) {
    const h = GT.h, bh = h.botasHesap(), k = 1 + h.kdv(), l = [];
    const tum = h.revizeTum().filter((x) => x.rec.mDonem === ay);
    for (const s of ss) {
      const ic = h.icmal(ay, s.ad), kendi = tum.filter((x) => x.rec.sirket === s.ad);
      const say = (ted, not) => kendi.filter((x) => u.trUpper(x.rec.ted) === ted && (!not || x.h.not === not)).length;
      const ekle = (ted, hesap, ack, tutar, sayi) => { if (dolu(tutar)) l.push({ sirket: s.ad, sk: s.sk, ted, hesap: hesap || '', ack, sayi, tutar, kdvli: tutar * k }); };
      ekle('BOTAŞ', bh.k153, "Enerya'nın kestiği fatura · Konut 153", ic.botas.konutTLRev, say('BOTAŞ', 'Enerya sm3 revize'));
      ekle('BOTAŞ', bh.s153, "Botaş'ın kestiği fatura · Serbest 153", ic.botas.serbestTLRev, say('BOTAŞ', 'Botaş sm3 revize'));
      for (const c of ic.cng) ekle(c.ted, c.hesap || h.tedarikci(c.ted).hesap, `${c.gaz || 'LNG / CNG'} revize faturası`, c.tlRev, say(c.ted, null));
    }
    return l;
  }

  // ---------------- Fatura giriş (muhasebe fişi) ----------------
  function fisTablo(fl) {
    const nokta = (ad) => `<i class="renk-nokta" style="--renk:${u.sirketRenk(ad)}"></i>`;
    let g = '';
    for (const f of fl) {
      g += `<tr class="grup-satir"><th colspan="3">${nokta(f.sirket)}${u.esc(f.sirket)}<small>şirket kodu ${u.esc(f.sk || '—')}</small></th><td>${f0(f.sm3)}</td><td>${f2(f.borc)}</td><td>${f2(f.alacak)}</td></tr>`;
      for (const r of f.satirlar) g += `<tr class="${r.karsi ? 'kf-karsi' : ''}"><th>${r.karsi ? '' : u.esc(r.ted)}</th><td class="sol kf-hesap">${hesapHtml(r.hesap)}</td><td class="sol kf-ack">${u.esc(r.ack)}</td><td>${r.karsi ? '' : f0(r.sm3)}</td><td>${f2(r.borc)}</td><td>${f2(r.alacak)}</td></tr>`;
    }
    const B = u.sum(fl, (f) => f.borc), A = u.sum(fl, (f) => f.alacak);
    const ayak = fl.length ? `<tr class="genel"><th colspan="3">${fl.length > 1 ? 'Genel toplam' : 'Toplam'}</th><td>${f0(u.sum(fl, (f) => f.sm3))}</td><td>${f2(B)}</td><td>${f2(A)}</td></tr>` : '';
    return { B, A, html: `<div class="kf-kap"><table class="pn-tablo kf-tablo"><thead><tr><th>Tedarikçi</th><th class="sol">Hesap</th><th class="sol">Açıklama</th><th>Sm3</th><th>Borç</th><th>Alacak</th></tr></thead><tbody>${g || '<tr><td colspan="6" class="sol soluk">Bu ay için kayıt yok</td></tr>'}</tbody><tfoot>${ayak}</tfoot></table></div>` };
  }
  function fisModel(ay, fl, kapsam) {
    const satirlar = [];
    for (const f of fl) {
      satirlar.push({ tip: 'grup', h: [{ y: `${f.sirket} · ${f.sk || ''}`, nokta: u.sirketRenk(f.sirket) }, '', '', f0(f.sm3), f2(f.borc), f2(f.alacak)] });
      for (const r of f.satirlar) satirlar.push({ tip: r.karsi ? 'alt' : '', h: [r.karsi ? '' : r.ted, r.hesap || '—', r.ack, r.karsi ? '' : f0(r.sm3), f2(r.borc), f2(r.alacak)] });
    }
    if (fl.length > 1) satirlar.push({ tip: 'toplam', h: ['Genel toplam', '', '', f0(u.sum(fl, (f) => f.sm3)), f2(u.sum(fl, (f) => f.borc)), f2(u.sum(fl, (f) => f.alacak))] });
    return { ust: u.ayAd(ay), baslik: 'Fatura giriş · muhasebe fişi', alt: `${kapsam} · KDV hariç TL`, bolumler: [{ kolonlar: [{ ad: 'Şirket / tedarikçi' }, { ad: 'Hesap', sol: true }, { ad: 'Açıklama', sol: true }, { ad: 'Sm3' }, { ad: 'Borç' }, { ad: 'Alacak' }], satirlar }], not: 'Borç 153 hesaplar, alacak karşı hesap. Tutarlar KDV hariçtir.', dosya: `muhasebe-fisi-${ay}` };
  }

  function fisSekmesi(kap, ay, dr) {
    const h = GT.h, ss = secili(dr), k = 1 + h.kdv();
    const fl = fisler(ay, ss), dg = dagilim(ay, ss), rv = revizeler(ay, ss);
    const kapsam = dr.sirket || 'Tüm şirketler';
    const ft = fisTablo(fl);
    const D = u.sum(fl, (f) => f.net), R = u.sum(rv, (r) => r.tutar);
    const maliyet = u.sum(ss, (s) => h.icmal(ay, s.ad).maliyet.toplam);
    const dengeli = Math.abs(ft.B - ft.A) < 0.005, icmalTutar = Math.abs(D + R - maliyet) < 0.5;
    const kn = GT.kontrol.calistir(ay);
    const mutTamam = kn.mutabakat.every((m) => m.tamam);
    const eksikHesap = fl.some((f) => f.satirlar.some((r) => !r.hesap));

    // özet şeridi: fişin toplamı, KDV, revize ve icmal maliyetle bağlantısı
    const kutu = (et, deger, alt, sinif = '') => `<div class="kf-kutu ${sinif}"><span class="et">${et}</span><b>${deger}</b><small>${alt}</small></div>`;
    kap.appendChild(u.el(`<div class="kf-ozet">
      ${kutu('Dönem faturaları', u.fmt(D, 2), 'KDV hariç · fişin borç toplamı')}
      ${kutu(`KDV %${Math.round(h.kdv() * 100)}`, u.fmt(D * (k - 1), 2), `KDV dahil ${u.fmt(D * k, 2)}`)}
      ${kutu('Revize faturaları', dolu(R) ? u.fmt(R, 2) : '0,00', `KDV hariç · ${u.sum(rv, (r) => r.sayi)} kayıt`)}
      ${kutu('İcmal maliyet', u.fmt(D + R, 2), icmalTutar ? '✓ dönem + revize = icmal' : '✗ icmal ile fark var', icmalTutar ? 'tamam' : 'hata')}
      ${dr.sirket ? '' : kutu('Mutabakat', mutTamam ? '✓ tutuyor' : '✗ fark var', 'Kayıt = Ödemeler (dönem faturası)', mutTamam ? 'tamam' : 'hata')}
    </div>`));
    if (eksikHesap) {
      const uy = u.el('<div class="uyari-kutu">Bazı satırlarda hesap kodu tanımlı değil (— ile gösterilir). <u style="cursor:pointer">Ayarlar sayfasından girin →</u></div>');
      uy.querySelector('u').onclick = () => GT.kabuk.ayarAc('tedarikciler');
      kap.appendChild(uy);
    }

    const k1 = u.el(`<div class="kart kf-kart"><h3>Fatura giriş · muhasebe fişi <span class="soluk kucuk">${u.esc(kapsam)} · ${u.ayAd(ay)} · KDV hariç TL</span><span class="araclar"></span></h3>${ft.html}
      <p class="pn-not"><b class="${dengeli ? 'kn-tamam' : 'kn-hata'}">${dengeli ? '✓ Borç = Alacak' : '✗ Borç ve alacak eşit değil'}</b> · Borç: 153 hesaplar (Botaş Konut / Serbest, LNG-CNG tedarikçi hesabı). Alacak: karşı hesap. Alışı olmayan tedarikçiler yazılmaz. Hesap kodları Ayarlar › Tedarikçiler'dedir.</p></div>`);
    k1.querySelector('.araclar').appendChild(GT.paylas.buton(() => fisModel(ay, fl, kapsam)));
    kap.appendChild(k1);

    if (dg.length) kap.appendChild(dagilimKart(dg));

    const sutR = [{ b: 'Şirket', k: 'sirket' }, { b: 'Tedarikçi', k: 'ted' }, { b: 'Hesap', k: 'hesap', html: (r) => hesapHtml(r.hesap) }, { b: 'Açıklama', k: 'ack' }, { b: 'Kayıt', k: 'sayi', tip: 'num', d: 0 }, { b: 'Fatura tutarı (KDV hariç)', k: 'tutar', tip: 'num' }, { b: 'KDV dahil', k: 'kdvli', tip: 'num' }];
    const k3 = u.el(`<div class="kart"><h3>Revize faturaları <span class="soluk kucuk">${u.ayAd(ay)} muhasebe dönemi · 153 hesaplara etkisi</span><span class="araclar"><button class="btn kucuk">Revize sayfası →</button></span></h3>${GT.grid.tabloHtml(sutR, rv, { toplam: 'Toplam', bos: 'Bu muhasebe döneminde revize faturası yok' })}
      <p class="pn-not">Eksi tutar hesabı azaltır (alacak), artı tutar artırır (borç). Enerya'nın kestiği faturanın tamamı Konut 153'ten, Botaş'ın kestiği faturanın tamamı Serbest 153 hesabına girilir. Dönem faturaları ${u.fmt(D, 2)} + revize ${u.fmt(R, 2)} = icmal maliyet ${u.fmt(D + R, 2)} TL.</p></div>`);
    k3.querySelector('.grid-sar').classList.add('uzun');
    k3.querySelector('button').onclick = () => GT.app.git('revize', { mDonem: ay });
    kap.appendChild(k3);

    if (!dr.sirket) kap.appendChild(u.el(`<div class="kart"><h3>Mutabakat <span class="soluk kucuk">Kayıt ↔ Ödemeler · tüm şirketler</span></h3>${GT.kontrol.mutabakatHtml(kn)}</div>`));
  }

  // ---------------- İcmal (alış ve maliyet) ----------------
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
    const h = GT.h, ss = h.sirketler(), ad = u.ayAd(ay);
    const fl = [];
    for (const f of fisler(ay, ss)) for (const r of f.satirlar) fl.push(Object.assign({ donem: ad }, r, { kdvli: r.karsi ? null : r.kdvli }));
    const kn = GT.kontrol.calistir(ay);
    GT.xlsx.indir(`Kayit_${ay}`, [
      GT.xlsx.tablo('Fatura Giriş', [{ b: 'Şirket kodu', k: 'sk' }, { b: 'Şirket', k: 'sirket' }, { b: 'Dönem', k: 'donem' }, { b: 'Tedarikçi', k: 'ted', w: 18 }, { b: 'Cari', k: 'cari' }, { b: 'Hesap', k: 'hesap' }, { b: 'Hesap adı', f: (r) => h.hesapAd(r.hesap), w: 34 }, { b: 'Açıklama', k: 'ack', w: 44 },
        { b: 'Sm3', k: 'sm3', tip: 'num' }, { b: 'Borç', k: 'borc', tip: 'num' }, { b: 'Alacak', k: 'alacak', tip: 'num' }, { b: 'KDV dahil', k: 'kdvli', tip: 'num' }], fl, { toplam: true, ust: [[`Fatura giriş (muhasebe fişi) – ${ad} · KDV hariç TL`]] }),
      GT.xlsx.tablo('LNG-CNG 621-740', [{ b: 'Şirket kodu', k: 'sk' }, { b: 'Şirket', k: 'sirket' }, { b: 'Tedarikçi', k: 'ted', w: 18 }, { b: 'Gaz', k: 'gaz' }, { b: 'Sm3', k: 'sm3', tip: 'num' }, { b: '621 hesap', k: 'k621' }, { b: '621 hesap adı', f: (r) => h.hesapAd(r.k621), w: 34 }, { b: '621 gaz bedeli', k: 'h621', tip: 'num' }, { b: '740 hesap', k: 'k740' }, { b: '740 hesap adı', f: (r) => h.hesapAd(r.k740), w: 34 }, { b: '740 hizmet bedeli', k: 'h740', tip: 'num' }, { b: 'Toplam', k: 'toplam', tip: 'num' }],
        dagilim(ay, ss), { toplam: true, ust: [[`LNG / CNG maliyet dağılımı – ${ad} · KDV hariç TL`]] }),
      GT.xlsx.tablo('Revize Faturaları', [{ b: 'Şirket kodu', k: 'sk' }, { b: 'Şirket', k: 'sirket' }, { b: 'Tedarikçi', k: 'ted', w: 18 }, { b: 'Hesap', k: 'hesap' }, { b: 'Hesap adı', f: (r) => h.hesapAd(r.hesap), w: 34 }, { b: 'Açıklama', k: 'ack', w: 40 }, { b: 'Kayıt', k: 'sayi' }, { b: 'Fatura tutarı (KDV hariç)', k: 'tutar', tip: 'num', w: 22 }, { b: 'KDV dahil', k: 'kdvli', tip: 'num' }],
        revizeler(ay, ss), { toplam: true, ust: [[`Revize faturaları – ${ad} muhasebe dönemi`]] }),
      GT.xlsx.tablo('İcmal Özet', OZET_SUT, ozet(ay), { toplam: true, ust: [[`İcmal – ${ad}`]] }),
      GT.xlsx.tablo('Mutabakat', [{ b: 'Kontrol (KDV dahil TL)', k: 'ad', w: 30 }, { b: 'Kayıt', k: 'kayit', tip: 'num' }, { b: 'Ödemeler', k: 'odeme', tip: 'num' }, { b: 'Fark', k: 'fark', tip: 'num' }, { b: 'Durum', f: (r) => (r.tamam ? 'tutuyor' : 'FARK VAR') }, { b: 'Açıklama', k: 'aciklama', w: 50 }],
        kn.mutabakat, { ust: [[`Mutabakat – ${ad}`]] }),
    ]);
  }

  /** "Kayıt" sayfası (eski #/icmal adresi buraya gelir) */
  GT.sayfalar.kayit = GT.sayfalar.icmal = {
    ciz(kap, ay) {
      const app = GT.app, dr = durum();
      app.baslik(kap, 'Kayıt', `${u.ayAd(ay)} · muhasebe programına atılacak kayıt: fatura giriş fişi, revize faturaları ve icmal`, [
        GT.kontrol.dugme(ay),
        { yazi: '🖨 Yazdır', ipucu: 'Sayfayı yazdır ya da PDF olarak kaydet', tik: () => window.print() },
        { yazi: '⬇ Excel (tüm şirketler)', tik: () => excel(ay) },
      ]);
      const sek = u.el('<div class="sekmeler"><button data-s="fis">Fatura giriş (muhasebe fişi)</button><button data-s="icmal">İcmal (alış ve maliyet)</button></div>');
      u.$$('button', sek).forEach((b) => { const on = b.dataset.s === dr.sekme; b.classList.toggle('aktif', on); if (on) b.setAttribute('aria-current', 'page'); });
      sek.onclick = (e) => { const b = e.target.closest('button'); if (b) { dr.sekme = b.dataset.s; app.ciz(); } };
      kap.appendChild(sek);
      const ara = u.el(`<div class="cizgi-ara"><label>Şirket <select>${u.secenekler(GT.h.sirketler().map((s) => s.ad), dr.sirket, 'Tüm şirketler')}</select></label></div>`);
      ara.querySelector('select').onchange = (e) => { dr.sirket = e.target.value; app.ciz(); };
      kap.appendChild(ara);
      if (dr.sekme === 'fis') { fisSekmesi(kap, ay, dr); return; }
      if (dr.sirket) { sirketIcmal(kap, ay, dr.sirket); return; }
      const k = u.el(`<div class="kart"><h3>Tüm şirketler <span class="soluk kucuk">dönem faturası + revize · Sm3 ve KDV hariç TL</span></h3>${GT.grid.tabloHtml(OZET_SUT, ozet(ay), { toplam: 'Genel toplam' })}</div>`);
      k.querySelector('.grid-sar').classList.add('uzun');
      kap.appendChild(k);
    },
  };
  GT.kayit = { fis, fisler, dagilim, revizeler };
})();
