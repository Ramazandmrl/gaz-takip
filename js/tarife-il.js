/* Gaz Takip Programı - Fiyatlar › "İl bazlı fiyatlar" sekmesi (v43, kullanıcı istedi: il bazında kademeler ve kullanım amaçları bir tabloda)
   Üç görünüm:
   - İller bir arada: satırlar iller, sütunlar kullanım amaçları (Botaş fiyatı + seçilen EPDK kademesinin sistem kullanım bedeli)
   - İl tablosu: her il için satırlar kullanım amacı ve kademesi, sütunlar EPDK'nın altı kademesi
   - Konut kademe sınırı: konutta 1. kademenin il il, ay ay üst sınırı (Sm3/ay)
   Botaş fiyatı bütün illerde aynıdır; il farkı iki yerden gelir: sistem kullanım bedeli (şirkete göre) ve konut kademe sınırı (ile göre).

   Konut kademe sınırları resmî (herkese açık) BOTAŞ listeleridir, programın içindedir:
   - taban: 4 Nisan 2026'dan geçerli 12 aylık liste, https://www.botas.gov.tr/uploads/dosyaYoneticisi/325499-kfu_limitler.pdf
   - guncel: Kasım ve Aralık 2026 için 26.10.2026 tarihli liste, https://www.botas.gov.tr/uploads/dosyaYoneticisi/188939-aylik-tuketim-limitleri1.pdf
   Botaş yeni liste yayımlayınca "guncel"e o aylar eklenir, "taban" yenilenir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, T = GT.tarife, BR = GT.birim;
  const { ok, iki, cip, grupHtml, ayYil, D, sakla, sayiHtml, paySayi, tablo, cokCip, degistir, ortakTik, sayfaModeli, yerlestir, iskelet, basYaz, yokKutu, ayHtml, secilenAy, AY3 } = T.ic;

  // Ocak → Aralık, Sm3/ay
  const SINIR = {
    ilk: '2026-04', son: '2027-10',
    taban: {
      Aksaray: [268.33, 288.65, 278.15, 154.28, 92.14, 33.44, 24.97, 21.63, 22.14, 27.98, 95.41, 195.07],
      Antalya: [221.24, 230.02, 220.43, 124.95, 55.37, 21.61, 16.33, 14.09, 14.93, 16.94, 29.44, 106.89],
      Aydın: [273.05, 296.22, 268.08, 160.65, 66.24, 20.84, 16.54, 14.54, 15.23, 16.75, 39.29, 165.32],
      Denizli: [310.77, 307.46, 316.40, 185.61, 93.94, 31.05, 21.21, 18.88, 19.95, 25.48, 79.84, 218.21],
      Erzincan: [326.06, 328.83, 291.95, 185.29, 106.16, 45.87, 29.52, 25.32, 25.74, 36.21, 114.98, 238.68],
      Karaman: [275.47, 298.24, 300.65, 178.90, 101.17, 36.72, 22.98, 20.62, 21.35, 29.82, 102.73, 207.43],
      Konya: [348.34, 381.40, 357.33, 233.08, 124.71, 44.40, 29.23, 26.30, 26.06, 37.15, 125.42, 263.13],
      Nevşehir: [296.07, 306.37, 313.06, 192.29, 118.95, 42.33, 25.22, 20.86, 22.38, 36.96, 127.68, 233.57],
      Niğde: [347.66, 342.02, 364.58, 221.13, 128.01, 39.94, 25.73, 22.87, 24.50, 33.37, 128.82, 264.04],
      Tekirdağ: [253.00, 256.31, 284.32, 179.25, 108.89, 36.14, 25.08, 24.12, 23.24, 35.11, 90.48, 175.26],
      Yalova: [213.06, 244.86, 228.71, 197.89, 111.14, 31.62, 42.91, 33.72, 25.78, 27.74, 66.73, 145.41],
    },
    guncel: {
      '2026-11': { Aksaray: 265.79, Antalya: 41.86, Aydın: 86.42, Denizli: 128.03, Erzincan: 350.56, Karaman: 264.15, Konya: 301.56, Nevşehir: 297.43, Niğde: 312.17, Tekirdağ: 172.17, Yalova: 156.63 },
      '2026-12': { Aksaray: 411.69, Antalya: 157.94, Aydın: 206.50, Denizli: 260.93, Erzincan: 509.43, Karaman: 406.18, Konya: 454.56, Nevşehir: 437.94, Niğde: 445.73, Tekirdağ: 294.96, Yalova: 250.86 },
    },
  };
  /** Dağıtım bölgesinin ili: yalnız adı il adı olmayanlar */
  const ILI = { Ereğli: 'Konya', Çorlu: 'Tekirdağ' };
  const ilAdi = (ad) => ILI[ad] || ad;
  /** Bir ilde bir ayın konut 1. kademe sınırı (Sm3/ay); liste o ayı kapsamıyorsa null */
  T.konutSiniri = function (ad, ay) {
    const il = ilAdi(ad), g = SINIR.guncel[ay];
    if (g && ok(g[il])) return g[il];
    return ay >= SINIR.ilk && ay <= SINIR.son && SINIR.taban[il] ? SINIR.taban[il][+ay.slice(5) - 1] : null;
  };
  const KISA = { konut: 1, konut2: 2, sehit: 3, kademe1: 4, kademe2: 5, elektrik: 6, ekmek: 7, ibadethane: 8 };

  const GOR = [
    { id: 'bir', ad: 'İller bir arada', ipucu: 'Satırlar iller, sütunlar kullanım amaçları' },
    { id: 'il', ad: 'İl tablosu', ipucu: 'Her il için kullanım amaçları alt alta, altı EPDK kademesi yan yana' },
    { id: 'sinir', ad: 'Konut kademe sınırı', ipucu: 'Konutta 1. kademenin il il, ay ay üst sınırı' },
  ];
  // miktar (Sm3) seçili birimde: kWh = Sm3 × 10,64
  const mik = (v) => u.fmt(BR.kwhMi() ? v * BR.KATSAYI : v, 2), mikAlt = (v) => (BR.iki() ? u.fmt(v * BR.KATSAYI, 2) : '');
  const mikBirim = () => (BR.kwhMi() ? 'kWh' : 'Sm3'), mikHtml = (v) => mik(v) + (mikAlt(v) ? `<span class="kw">${mikAlt(v)}</span>` : '');

  /** Programdaki dağıtım bölgeleri (SKB kaydı olanlar): [{ ad, il, alt, skb: SKB şirketi, grup }] */
  function bolgeler() {
    return GT.h.sirketler().map((s) => ({ s, k: T.skbSirket(s.ad) })).filter((x) => x.k).map(({ s, k }) => {
      const il = ilAdi(s.ad);
      return { ad: s.ad, il, grup: s.grup && s.grup !== 'Diğer' ? s.grup : 'Büyük Marmara', skb: k, alt: [il !== s.ad ? `${il} ili` : '', k.ad !== s.ad ? `${k.ad} bedeli` : ''].filter(Boolean).join(' · ') };
    });
  }
  /** Ayın kullanım amaçları ve Botaş fiyatları (TL/Sm3), konut grubu başta */
  function amaclar(ay, alan) {
    return T.seriler().filter((s) => s.grup !== 'cng').map((s) => ({ s, a: u.amac(s.ad), f: T.fiyat(s, ay, alan) })).filter((x) => ok(x.f) && x.f > 0).sort((x, y) => (KISA[x.s.id] || 50) - (KISA[y.s.id] || 50));
  }

  function ekran(kart, ay) {
    const ic = iskelet();
    kart.appendChild(ic);
    const B = bolgeler(), idler = B.map((b) => b.ad), ar = T.skbAraliklar(), N6 = ar.map((_, i) => i + 1);
    const son = [T.sonAy(), T.skbSonAy()].sort()[0], ilk = '2018-01', bugun = ay > son ? son : ay < ilk ? ilk : ay;
    const gruplar = Array.from(new Set(B.map((b) => b.grup))).map((g) => ({ ad: g, l: B.filter((b) => b.grup === g).map((b) => b.ad) }));
    let sAy = bugun, tablolar = [], p = null;
    const secili = () => { const l = (D().ili || []).filter((x) => idler.includes(x)); return l.length ? idler.filter((x) => l.includes(x)) : idler; };
    const ALAN = { f1: 'ÖTV hariç', top: 'ÖTV dahil' };

    const ciz = (odak) => {
      const d = D(), g = GOR.some((x) => x.id === d.ilg) ? d.ilg : 'bir', sl = secili(), S = B.filter((b) => sl.includes(b.ad)), hepsi = sl.length === idler.length, alan = d.ilalan === 'top' ? 'top' : 'f1', kad = N6.includes(d.ilk) ? d.ilk : 1, tel = GT.app.telefon;
      const tam = gruplar.find((x) => x.l.length > 1 && x.l.length === sl.length && x.l.every((z) => sl.includes(z))), adlar = hepsi ? 'Bütün iller' : tam ? tam.ad : S.length > 4 ? `${S.length} il` : S.map((b) => b.ad).join(', ');
      const ilSec = grupHtml('İl', cip('ilh', '*', 'Hepsi', hepsi) + gruplar.map((x, i) => cip('ilh', i, x.ad, !hepsi && x === tam)).join('') + '<span class="tg-ara" aria-hidden="true"></span>' + B.map((b) => cokCip('ili', b.ad, b.ad, sl.includes(b.ad), hepsi, b.alt)).join(''));
      const ac = ic.querySelector('details.tg-kadsec'), acikti = ac && ac.open;
      ic.dataset.g = 'ay';
      ic.querySelector('.pn-secenek').innerHTML = (tel ? `<details class="tg-kadsec"${acikti ? ' open' : ''}><summary><span class="et">İl</span><b>${u.esc(adlar)}</b></summary>${ilSec}</details>` : ilSec)
        + (g === 'bir' ? grupHtml('Kademe', N6.map((n) => cip('ilkad', n, `${n}. Kademe`, n === kad, `${T.aralikYazi(ar[n - 1])} Sm3 / yıl`)).join('') + `<span class="kucuk soluk">${u.esc(T.aralikYazi(ar[kad - 1]))} Sm3 / yıl</span>`, '', 'SKB (EPDK)') : '')
        + (g === 'sinir' ? '' : `<div class="tg-iki">${ayHtml(sAy, ilk, son, bugun)}${grupHtml('Fiyat', Object.keys(ALAN).map((k) => cip('ilalan', k, ALAN[k], k === alan)).join(''))}</div>`);
      ic.querySelector('.tg-arac').innerHTML = `<div class="tg-sekme" role="group" aria-label="Görünüm">${GOR.map((x) => `<button type="button" data-ilg="${x.id}" class="${x.id === g ? 'aktif' : ''}" aria-pressed="${x.id === g}" title="${u.esc(x.ipucu)}">${u.esc(x.ad)}</button>`).join('')}</div>`;
      const t = g === 'sinir' ? sinirTablosu(S) : g === 'il' ? ilTablosu(S, alan) : birTablosu(S, alan, kad);
      tablolar = [Object.assign(t, { ad: adlar, gor: GOR.find((x) => x.id === g).ad })];
      p = { tur: g === 'sinir' ? 'Konut 1. kademe sınırı' : 'İl bazlı fiyatlar', secim: adlar, dosya: g === 'sinir' ? 'konut-kademe-siniri' : 'il-bazli-fiyatlar',
        alt: g === 'sinir' ? `${BR.iki() ? 'Sm3 ve kWh' : mikBirim()} / ay · Botaş listesi` : `${BR.ad()} · Botaş fiyatı + SKB · ${ALAN[alan]}, KDV hariç · ${u.ayAd(sAy)}`,
        ozellik: [['İl', hepsi || tam ? adlar : S.map((b) => b.ad).join(', ')], ['Görünüm', tablolar[0].gor]].concat(g === 'sinir' ? [] : [['Ay', u.ayAd(sAy)], ['Fiyat', `Botaş fiyatı (${ALAN[alan]}) + sistem kullanım bedeli`]], g === 'bir' ? [['SKB kademesi', `${kad} (${T.aralikYazi(ar[kad - 1])} Sm3 / yıl)`]] : []) };
      ic.querySelector('.trend-not').textContent = t.not;
      basYaz(ic, p);
      yerlestir(ic.querySelector('.tg-govde'), tablolar, () => p);
      if (odak) { const b = ic.querySelector(odak); if (b && !b.disabled) b.focus({ preventScroll: true }); }
    };

    const ilTh = (b, sinif = '') => `<th class="${sinif}">${u.esc(b.ad)}${b.alt ? `<small>${u.esc(b.alt)}</small>` : ''}</th>`;
    const paket = (S) => gruplar.map((x) => ({ ad: x.ad, l: S.filter((b) => b.grup === x.ad) })).filter((x) => x.l.length);
    const SNR = 'Konut sınırı: ilde aylık tüketim bu miktara kadar 1. kademeden, aşarsa ayın tamamı 2. kademeden faturalanır';
    const ortNot = (sinirVar) => `Fiyat = Botaş fiyatı (bütün illerde aynı) + dağıtım şirketinin sistem kullanım bedeli (SKB).${sinirVar ? ` ${SNR} (Botaş).` : ''}`;

    /** Satırlar iller, sütunlar kullanım amaçları; SKB tek kademeden */
    function birTablosu(S, alan, kad) {
      const A = amaclar(sAy, alan), L = S.map((b) => ({ b, s: T.skb(b.ad, sAy, kad), k: T.konutSiniri(b.ad, sAy) })).filter((x) => ok(x.s)), pk = paket(S), snr = L.some((x) => ok(x.k)), n = A.length + 2 + (snr ? 1 : 0);
      const al = (v) => BR.al(v), bas = BR.bas(6);
      if (!L.length || !A.length) return bos();
      const sat = (x) => `<tr>${ilTh(x.b)}${snr ? `<td class="mk">${ok(x.k) ? mikHtml(x.k) : '<span class="bos">–</span>'}</td>` : ''}<td class="onc">${sayiHtml(al(x.s), bas)}</td>${A.map((a) => `<td class="gn">${sayiHtml(al(a.f + x.s), bas)}</td>`).join('')}</tr>`;
      const kaplar = pk.map((g) => ({ ad: g.ad, l: L.filter((x) => x.b.grup === g.ad) })).filter((g) => g.l.length);
      return {
        donem: u.ayAd(sAy), ust: `Botaş fiyatı + SKB ${kad}. Kademe`, payNot: ortNot(snr), not: ortNot(snr),
        html: tablo('tg-skb tg-il', `<tr><th>İl</th>${snr ? `<th>Konut sınırı<small>${mikBirim()} / ay</small></th>` : ''}<th>SKB<small>${kad}. Kademe</small></th>${A.map((a) => `<th>${u.esc(a.a.amac)}${a.a.alt ? `<small>${u.esc(a.a.alt)}</small>` : ''}</th>`).join('')}</tr>`,
          `<tr class="ort"><th>Botaş fiyatı</th>${snr ? '<td></td>' : ''}<td></td>${A.map((a) => `<td>${sayiHtml(al(a.f), bas)}</td>`).join('')}</tr>`
          + kaplar.map((g) => (kaplar.length > 1 ? `<tr class="yil"><th colspan="${n}">${u.esc(g.ad)}</th></tr>` : '') + g.l.map(sat).join('')).join('')),
        bolumler: [{
          kolonlar: [{ ad: 'İl' }].concat(snr ? [{ ad: 'Konut sınırı', alt: `${mikBirim()} / ay` }] : [], [{ ad: 'SKB', alt: `${kad}. Kademe` }], A.map((a) => ({ ad: a.a.amac, alt: a.a.alt }))),
          satirlar: [{ tip: 'oran', h: [{ y: 'Botaş fiyatı', kalin: true }].concat(snr ? [''] : [], [''], A.map((a) => paySayi(al(a.f), bas, { kalin: true }))) }].concat(kaplar.flatMap((g) => (kaplar.length > 1 ? [{ tip: 'grup', h: [g.ad].concat(Array(n - 1).fill('')) }] : [])
            .concat(g.l.map((x) => ({ tip: kaplar.length > 1 ? 'alt' : '', h: [{ y: x.b.ad, kalin: true }].concat(snr ? [ok(x.k) ? { y: mik(x.k), y2: mikAlt(x.k) } : '–'] : [], [paySayi(al(x.s), bas, { soluk: true })], A.map((a) => paySayi(al(a.f + x.s), bas, { kalin: true }))) }))))),
        }],
      };
    }
    /** Her il: kullanım amaçları alt alta, EPDK'nın altı kademesi yan yana */
    function ilTablosu(S, alan) {
      const A = amaclar(sAy, alan), L = S.map((b) => ({ b, s: T.skb(b.ad, sAy), k: T.konutSiniri(b.ad, sAy) })).filter((x) => x.s && x.s.ai === 0), snr = L.some((x) => ok(x.k)), al = (v) => BR.al(v), bas = BR.bas(6);
      if (!L.length || !A.length) return bos();
      const sinirY = (a, k) => (a.a.amac !== 'Konut' || !ok(k) ? '' : a.a.no === 1 ? `ayda ${mik(k)} ${BR.kwhMi() ? "kWh'ye" : "Sm3'e"} kadar` : `ayda ${mik(k)} ${BR.kwhMi() ? "kWh'yi" : "Sm3'ü"} aşarsa`);
      const ilAd = (x) => `${x.b.ad}${x.b.alt ? ` (${x.b.alt})` : ''}`;
      return {
        donem: u.ayAd(sAy), ust: 'Botaş fiyatı + SKB', payNot: ortNot(snr), not: ortNot(snr),
        html: tablo('tg-skb tg-il', `<tr><th>Kullanım amacı</th><th>Botaş fiyatı</th>${ar.map((a, i) => `<th>${i + 1}. Kademe<small>${u.esc(T.aralikYazi(a))}</small></th>`).join('')}</tr>`,
          L.map((x) => `<tr class="yil"><th colspan="8">${u.esc(x.b.ad)}${x.b.alt ? `<small>${u.esc(x.b.alt)}</small>` : ''}</th></tr><tr class="ort"><th>Sistem kullanım bedeli</th><td></td>${x.s.v.map((v) => `<td>${sayiHtml(al(v), bas)}</td>`).join('')}</tr>`
            + A.map((a) => `<tr><th class="ayad">${u.esc(a.a.ad)}${sinirY(a, x.k) ? `<small>${u.esc(sinirY(a, x.k))}</small>` : ''}</th><td class="onc">${sayiHtml(al(a.f), bas)}</td>${x.s.v.map((v) => `<td class="gn">${sayiHtml(al(a.f + v), bas)}</td>`).join('')}</tr>`).join('')).join('')),
        bolumler: [{
          kolonlar: [{ ad: 'Kullanım amacı' }, { ad: 'Botaş fiyatı' }].concat(ar.map((a, j) => ({ ad: `${j + 1}. Kademe`, alt: T.aralikYazi(a) }))),
          satirlar: L.flatMap((x) => [{ tip: 'grup', h: [ilAd(x)].concat(Array(7).fill('')) }, { tip: 'oran', h: [{ y: 'Sistem kullanım bedeli', kalin: true }, ''].concat(x.s.v.map((v) => paySayi(al(v), bas, { kalin: true }))) }].concat(A.map((a) => ({ tip: 'alt', h: [{ y: a.a.ad + (sinirY(a, x.k) ? ` (${sinirY(a, x.k)})` : ''), kalin: true }, paySayi(al(a.f), bas, { soluk: true })].concat(x.s.v.map((v) => paySayi(al(a.f + v), bas, { kalin: true }))) })))),
        }],
      };
    }
    /** Konutta 1. kademenin üst sınırı: satırlar iller, sütunlar aylar (son ay solda). Aynı ildeki bölgeler bir satırdır */
    function sinirTablosu(S) {
      const iller = Array.from(new Set(S.map((b) => b.il))).filter((il) => SINIR.taban[il]), N12 = AY3.map((_, i) => 12 - i);
      const yil = Object.keys(SINIR.guncel).sort().pop().slice(0, 4), say = (m) => !!SINIR.guncel[`${yil}-${iki(m)}`], gun = N12.filter(say);
      const ay = (m) => `${yil}-${iki(m)}`, al = (il, m) => (say(m) ? SINIR.guncel[ay(m)][il] : SINIR.taban[il][m - 1]), secA = (m) => (ay(m) === bugun ? 'secili' : '');
      const bolge = (il) => S.filter((b) => b.il === il && b.ad !== il).map((b) => b.ad).join(', ');
      const gunYazi = gun.slice().reverse().map((m) => u.AYLAR[m - 1]).join(' ve ');
      const not = `Konutta aylık tüketim bu sınıra kadar 1. kademeden, sınırı aşarsa ayın tamamı 2. kademeden faturalanır. Sınır, ildeki konutların son 5 yıllık aylık ortalama tüketiminin %75 fazlasıdır. Kaynak: Botaş'ın 4 Nisan 2026'dan geçerli listesi; ${gunYazi} ${yil} için 26 Ekim 2026 tarihli yeni liste. İbadethaneler ile şehit ve gazi aileleri bu uygulamanın dışındadır.`;
      return {
        birimler: ['Sm3', 'kWh'], donem: yil, ust: `${gunYazi}: güncellenen sınır`, payNot: not, not,
        html: tablo('tg-skb tg-sinir', `<tr><th>İl</th>${N12.map((m) => `<th class="${secA(m)}">${AY3[m - 1]}</th>`).join('')}</tr>`,
          iller.map((il) => `<tr><th>${u.esc(il)}${bolge(il) ? `<small>${u.esc(bolge(il))}</small>` : ''}</th>${N12.map((m) => `<td class="${say(m) ? 'gn' : ''} ${secA(m)}">${mikHtml(al(il, m))}</td>`).join('')}</tr>`).join('')),
        bolumler: [{ kolonlar: [{ ad: 'İl' }].concat(N12.map((m) => ({ ad: AY3[m - 1] }))), satirlar: iller.map((il) => ({ tip: '', h: [{ y: il + (bolge(il) ? ` (${bolge(il)})` : ''), kalin: true }].concat(N12.map((m) => ({ y: mik(al(il, m)), y2: mikAlt(al(il, m)), kalin: say(m), vurgu: !!secA(m) }))) })) }],
      };
    }
    const bos = () => ({ html: '<div class="grafik-bos">Bu ay için kayıt yok.</div>', bolumler: [], donem: u.ayAd(sAy), not: '' });

    ic.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset;
      if (v.ilg !== undefined) { sakla({ ilg: v.ilg }); ciz(`[data-ilg="${v.ilg}"]`); }
      else if (v.ili !== undefined) { const l = degistir(secili(), v.ili, idler); sakla({ ili: l.length === idler.length ? [] : l }); ciz(`[data-ili="${CSS.escape(v.ili)}"]`); }
      else if (v.ilh !== undefined) { sakla({ ili: v.ilh === '*' ? [] : gruplar[+v.ilh].l }); ciz(`[data-ilh="${v.ilh}"]`); }
      else if (v.ilkad !== undefined) { sakla({ ilk: +v.ilkad }); ciz(`[data-ilkad="${v.ilkad}"]`); }
      else if (v.ilalan !== undefined) { sakla({ ilalan: v.ilalan }); ciz(`[data-ilalan="${v.ilalan}"]`); }
      else if (v.tgay !== undefined) { sAy = v.tgay === '0' ? bugun : u.ayKaydir(sAy, +v.tgay); ciz(`[data-tgay="${v.tgay}"]`); }
      else { const x = ortakTik(b); if (x) ciz(x); }
    });
    ic.addEventListener('dblclick', (e) => { const b = e.target.closest('[data-ili]'); if (b) { sakla({ ili: [b.dataset.ili] }); ciz(`[data-ili="${CSS.escape(b.dataset.ili)}"]`); } });
    ic.addEventListener('change', (e) => { if (['tga', 'tgy'].includes(e.target.name)) { sAy = secilenAy(ic, ilk, son); ciz(`[name=${e.target.name}]`); } });
    ciz();
    return () => sayfaModeli(p, tablolar);
  }

  /** Sekmeyi yazar; ekranın tamamını paylaşan modeli veren işlevi döndürür (veri yoksa null) */
  T.ilSayfasi = function (kap, ay) {
    if (!T.var() || !T.skbVar()) { kap.appendChild(yokKutu()); return null; }
    const kart = u.el('<div class="kart tg-kart"></div>');
    kap.appendChild(kart);
    return ekran(kart, ay);
  };
})();
