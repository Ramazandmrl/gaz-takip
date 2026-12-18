/* Gaz Takip Programı - "Konut fiyatı hesaplama" defteri ve anlatımı (v44, kullanıcı istedi: doğal gaz faturasının hesabı, TÜFE anlatımıyla aynı düzende ve hızda)
   Fiyatlar › SKB / Hizmet bedelleri sayfasında "TÜFE hesaplama"nın yanındaki düğme açar.
   Konut fiyatı = (Botaş konut fiyatı + ÖTV + SKB) × (1 + KDV); fatura = konut fiyatı × tüketim (Sm3).
   - Üç parçanın toplamı dağıtım şirketlerinin yayımladığı perakende satış fiyatıyla aynı kuruluştadır (örn. UDAŞ Ocak 2026: 7,771789 + 0,146800 + 2,682026 = 10,600615).
   - Konutta aylık tüketim ilin sınırını aşarsa ayın TAMAMI 2. kademeden faturalanır (Botaş, 4 Nisan 2026 uygulaması; sınırlar tarife-il.js'te).
   Örnek: Denizli, hem Botaş fiyatı hem SKB'si olan en son ay. Rakamların hepsi açıldığı anda programın verisinden gelir; seslendirmede rakam ve ay adı yoktur, yeni ayda da doğru kalır. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, T = GT.tarife, BR = GT.birim;
  const { KL, elCizimi, baski } = T.tahtaIc, { ok, tarihYazi } = T.ic;
  const SIRKET = 'Denizli', f6 = (v) => u.fmt(v, 6), kisaAy = (ay) => u.ayAd(ay).split(' ')[0];

  T.konutOrnek = function (ad = SIRKET) {
    const ay = [T.sonAy(), T.skbSonAy()].sort()[0], s = T.skbSirket(ad);
    if (!s || !ay) return null;
    const f1 = T.fiyat('konut', ay, 'f1'), o1 = T.fiyat('konut', ay, 'o1'), skb = T.skb(ad, ay, 1);
    if (![f1, o1, skb].every(ok)) return null;
    const kdv = GT.h.kdv(), sinir = T.konutSiniri(ad, ay), sm3 = ok(sinir) ? [100, 50, 20, 10].find((n) => n <= sinir) || 5 : 100;
    const f2 = T.fiyat('konut2', ay, 'f1'), ham = u.yuvarla(f1 + o1 + skb, 6), dahil = ham * (1 + kdv), e = T.olaylar('konut', 'f1').filter((x) => x.t <= ay + '-31').pop();
    return { s, ay, f1, o1, skb, ham, kdv, dahil, sm3, fatura: dahil * sm3, sinir: ok(sinir) ? sinir : null, f2: ok(f2) ? f2 : null, dahil2: ok(f2) ? (f2 + o1 + skb) * (1 + kdv) : null, tarih: e ? tarihYazi(e) : '' };
  };
  const kdvY = (d) => u.fmtYuzde(d.kdv, 0), kdvO = (d) => u.fmt(d.kdv, 2), tl = (v) => u.fmt(v, 2);
  const sinirY = (d) => `${d.s.ad}'de ${u.ayAd(d.ay)} sınırı ${u.fmt(d.sinir, 2)} Sm3`;

  // =====================================================================
  //  Defter
  // =====================================================================
  const mevzuatHtml = (d) => `<div class="df-mevzuat">
      ${d ? `<h4>${u.esc(d.s.ad)} · Konut, 1. Kademe</h4>
      <div class="df-mevcut tek"><span><i>Botaş fiyatı<small>${u.esc(d.tarih)} tarifesi</small></i><b>${f6(d.f1)}</b></span><span><i>ÖTV<small>özel tüketim vergisi</small></i><b>${f6(d.o1)}</b></span><span><i>SKB<small>sistem kullanım bedeli · ${u.ayAd(d.ay)}</small></i><b>${f6(d.skb)}</b></span><span><i>KDV</i><b>${kdvY(d)}</b></span></div>` : ''}
      <h4>Dayanak</h4>
      <p><b>Botaş fiyatı ve ÖTV</b><br>Botaş doğal gaz satış tarifesi<br><small>Fiyatlar › Botaş birim fiyatları giriş</small></p>
      <p><b>Sistem kullanım bedeli</b><br>EPDK Kurul Kararı 14544, 30.04.2026<br><small>Her ay Madde 26'ya göre TÜFE ile güncellenir (yandaki "TÜFE hesaplama").</small></p>
      <h4>Yöntem</h4>
      <div class="df-formul">(Botaş + ÖTV + SKB) × (1 + KDV) × Sm3<small>Önce 1 Sm3'ün fiyatı, sonra fatura tutarı</small></div>
      ${d && d.sinir ? `<p class="df-not"><b>Konutta 1. kademenin aylık sınırı var.</b> ${u.esc(sinirY(d))}. Tüketim bu sınırı aşarsa ayın tamamı 2. kademe fiyatından hesaplanır${d.dahil2 ? `: KDV dahil ${f6(d.dahil2)} TL/Sm3` : ''}.</p>` : ''}
    </div>`;
  function defterHtml(d) {
    if (!d) return '<div class="defter"><p>Örnek için yeterli kayıt yok.</p></div>';
    const sat = (ad, v, not = '', sinif = '') => `<tr class="${sinif}"><th>${ad}</th><td>${v}</td><td class="nt">${not}</td></tr>`;
    return `<div class="defter">
      <h4><span>${u.esc(d.s.ad)} · ${u.ayAd(d.ay)} konut fiyatı</span></h4>
      <p><i>1</i> 1 Sm3 gazın fiyatı <em>1. Kademe, TL/Sm3</em></p>
      <table class="df-top"><tbody>${sat('Botaş fiyatı', f6(d.f1), 'gazın kendi fiyatı')}${sat('+ ÖTV', f6(d.o1), 'her Sm3\'te sabit tutar')}${sat('+ SKB', f6(d.skb), 'şebekenin hizmet bedeli')}${sat('= KDV\'siz', f6(d.ham), '', 'cz')}${sat(`× (1 + ${kdvO(d)})`, u.fmt(1 + d.kdv, 2), `KDV ${kdvY(d)}`)}${sat('= KDV dahil', f6(d.dahil), `${f6(BR.kwh(d.dahil))} TL/kWh`, 'cz yn')}</tbody></table>
      <p><i>2</i> Fatura <em>bu ay ${d.sm3} Sm3 yakıldıysa</em></p>
      <p class="hs">${f6(d.dahil)} × ${d.sm3} Sm3 = <b class="bk">${tl(d.fatura)} TL</b></p>
      ${d.sinir ? `<p class="ok">✓ ${d.sm3} Sm3 sınırın altında: 1. kademe.</p>` : ''}
    </div>`;
  }
  const paylasModeli = (d) => ({
    ust: GT.ozet.baslik(), baslik: 'Konut fiyatı hesaplaması', vurgu: `${d.s.ad} · ${u.ayAd(d.ay)}`, alt: 'Konut 1. Kademe · TL/Sm3', dosya: `konut-fiyati-hesaplama-${d.ay}`,
    ozellik: [['Formül', '(Botaş fiyatı + ÖTV + SKB) × (1 + KDV) × Sm3']].concat(d.sinir ? [['1. kademe sınırı', `${u.fmt(d.sinir, 2)} Sm3 / ay`]] : []),
    bolumler: [{
      baslik: '1 Sm3 gazın fiyatı', kolonlar: [{ ad: 'Kalem' }, { ad: 'TL/Sm3' }, { ad: 'TL/kWh' }],
      satirlar: [['Botaş fiyatı', d.f1], ['ÖTV', d.o1], ['SKB (sistem kullanım bedeli)', d.skb]].map(([a, v]) => ({ tip: '', h: [a, f6(v), f6(BR.kwh(v))] }))
        .concat([{ tip: 'oran', h: [{ y: 'KDV hariç fiyat', kalin: true }, { y: f6(d.ham), kalin: true }, { y: f6(BR.kwh(d.ham)), kalin: true }] }, { tip: '', h: [`KDV ${kdvY(d)}`, f6(d.dahil - d.ham), f6(BR.kwh(d.dahil - d.ham))] }, { tip: 'oran', h: [{ y: 'KDV dahil fiyat', kalin: true, vurgu: true }, { y: f6(d.dahil), kalin: true, vurgu: true }, { y: f6(BR.kwh(d.dahil)), kalin: true, vurgu: true }] }]),
    }, { baslik: 'Örnek fatura', kolonlar: [{ ad: 'Tüketim' }, { ad: 'KDV dahil fiyat' }, { ad: 'Fatura, TL' }], satirlar: [{ tip: '', h: [`${d.sm3} Sm3`, f6(d.dahil), { y: tl(d.fatura), kalin: true, vurgu: true }] }] }],
    not: d.sinir ? `Aylık tüketim sınırı aşarsa ayın tamamı 2. kademe fiyatından hesaplanır${d.dahil2 ? ` (KDV dahil ${f6(d.dahil2)} TL/Sm3)` : ''}.` : '',
  });
  T.konutDefter = function () {
    const d = T.konutOrnek(), ic = u.el(`<div class="df">${mevzuatHtml(d)}<div class="df-sag"><div class="df-arac"></div>${defterHtml(d)}</div></div>`);
    T.sesHazirla(FILM.ses);
    if (d) ic.querySelector('.df-arac').append(T.izleDugmesi(FILM, d), GT.paylas.buton(() => paylasModeli(d)));
    return u.modal({ baslik: 'Konut fiyatı hesaplama', birim: u.birimRozet('fiyat'), icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: null }] });
  };

  // =====================================================================
  //  Anlatım
  // =====================================================================
  const ANLATIM = [
    [0.55, 'Evimizde yaktığımız doğal gazın faturası nasıl hesaplanır?'], [5.01, 'Gelin, adım adım birlikte yazalım.'],
    [7.75, 'Solda dayanağımız duruyor.'], [9.91, 'Botaş\'ın konut fiyatı.'], [12.31, 'Gazın ÖTV\'si.'], [14.79, 'Dağıtım şirketinin sistem kullanım bedeli.'], [18.12, 'Ve KDV oranı.'],
    [21.01, 'Önce Botaş fiyatını alıyoruz, tahtaya taşıyoruz.'], [25.96, 'Bu, gazın kendi fiyatı.'], [28.72, 'Altına ÖTV\'yi yazıyoruz.'], [32.38, 'ÖTV, her metreküpte aynı olan sabit bir tutar.'],
    [37.1, 'Sonra sistem kullanım bedelini ekliyoruz.'], [41, 'Yani gazı evimize getiren şebekenin hizmet bedeli.'],
    [45.26, 'Altına bir çizgi çekip, üçünü topluyoruz.'], [49.75, 'Bulduğumuz rakam, bir metreküp gazın KDV\'siz fiyatı.'],
    [54.95, 'Şimdi sıra KDV\'de.'], [57.54, 'Toplamı, bir artı KDV oranıyla çarpıyoruz.'], [62.55, 'Buradaki 1, fiyatın kendisi.'], [65.57, 'KDV ise üstüne gelen vergi.'], [69.06, 'İşte bir metreküp gazın, KDV dahil konut fiyatı.'],
    [74.33, 'Fatura için geriye tek bir şey kaldı.'], [77.28, 'Bu ay kaç metreküp gaz yaktık?'], [80.74, 'Fiyatı, yaktığımız metreküple çarpıyoruz.'], [84.81, 'Ve fatura tutarını buluyoruz.'],
    [88.18, 'Hepsini tek satırda yazalım.'], [90.8, 'Botaş fiyatı, artı ÖTV, artı hizmet bedeli.'], [96.11, 'Çarpı, bir artı KDV.'], [99.33, 'Çarpı, metreküp.'],
    [101.92, 'Bir de şunu unutmayalım.'], [104.15, 'Konutta 1. kademenin aylık bir sınırı var.'], [108.58, 'Bu sınırı aşarsak, o ayın tamamı 2. kademe fiyatından hesaplanır.'], [115.52, 'Doğal gaz faturası, işte böyle hesaplanır.'],
    [121, ''],
  ];
  /** Basılı pano: fiyatın parçaları → { svg, kut: dört kalemin çerçevesi, yer: kalemlerin [x sağ, y, punto] yeri, snr: sınır kutusu } */
  function pano(d, dik) {
    const y = baski, K = ' font-weight="800"', G = ' fill="#635b53"', SAG = ' text-anchor="end" font-weight="800"', snr = d.sinir ? `${u.fmt(d.sinir, 2)} Sm3` : '–';
    const KAL = [['Botaş fiyatı', f6(d.f1), `${d.tarih ? d.tarih + ' tarifesi' : 'Botaş tarifesi'}`], ['ÖTV', f6(d.o1), 'özel tüketim vergisi'], ['SKB', f6(d.skb), 'sistem kullanım (hizmet) bedeli'], ['KDV', kdvY(d), 'katma değer vergisi oranı']];
    if (!dik) {
      const ust = (i) => 226 + i * 148;
      return {
        svg: `<rect x="20" y="20" width="568" height="1020" rx="10" fill="#F7F5F2" stroke="#cfc7be" stroke-width="2.5"/>${y(48, 76, 38, 'Dayanak', K)}<path d="M48 92H560" stroke="#D9600C" stroke-width="5"/>
          ${y(48, 142, 31, `${d.s.ad} · Konut, 1. Kademe`, K)}${y(48, 180, 25, `${u.ayAd(d.ay)} · TL/Sm3`, G)}
          ${KAL.map(([a, v, n], i) => `<path d="M48 ${ust(i) - 22}H560" stroke="#cfc7be" stroke-width="2"/>${y(48, ust(i) + 40, 34, a, K)}${y(556, ust(i) + 44, 48, v, SAG)}${y(48, ust(i) + 84, 25, n, G)}`).join('')}
          <path d="M48 ${ust(4) - 22}H560" stroke="#cfc7be" stroke-width="2"/>${y(48, ust(4) + 34, 31, 'Konut 1. kademe sınırı', K)}${y(48, ust(4) + 86, 40, snr, K)}${y(330, ust(4) + 86, 25, `${u.ayAd(d.ay)}`, G)}
          ${y(48, 974, 21, 'SKB: EPDK Kurul Kararı 14544, Madde 26 (TÜFE)', G)}${y(48, 1004, 21, 'Sınır: Botaş aylık tüketim limitleri', G)}`,
        kut: KAL.map((_, i) => [34, ust(i) - 12, 540, 118]), yer: KAL.map((_, i) => [556, ust(i) + 44, 48]), snr: [34, ust(4) - 12, 540, 124],
      };
    }
    const yer = [[498, 154], [1042, 154], [498, 250], [1042, 250]];
    return {
      svg: `<rect x="14" y="14" width="1052" height="342" rx="10" fill="#F7F5F2" stroke="#cfc7be" stroke-width="2.5"/>${y(40, 64, 36, `${d.s.ad} · Konut, 1. Kademe`, K)}${y(1042, 64, 30, `${u.ayAd(d.ay)} · TL/Sm3`, `${G} text-anchor="end"`)}<path d="M40 82H1042" stroke="#D9600C" stroke-width="5"/>
        ${KAL.map(([a, v], i) => y(i % 2 ? 560 : 40, yer[i][1], i ? 35 : 31, i ? a : 'Botaş', K) + y(yer[i][0], yer[i][1], 45, v, SAG)).join('')}<path d="M529 96V282M40 188H1042M40 282H1042" stroke="#cfc7be" stroke-width="2"/>
        ${y(40, 332, 33, 'Konut 1. kademe sınırı', K)}${y(1042, 332, 37, `${snr} / ay`, SAG)}`,
      kut: yer.map(([x, yy]) => [x - 474, yy - 54, 490, 82]), yer: yer.map(([x, yy]) => [x, yy, 45]), snr: [24, 288, 1032, 60],
    };
  }
  function sahne(d, dik) {
    const E = elCizimi(), pn = pano(d, dik), l = [], yaz = (m, x, yy, y, b, r = KL.ink, h = 'start') => l.push({ m, x, yy, y, b, r, h }), yol = (m, yl, r = KL.ink, k = 4, ek = null) => l.push(Object.assign({ m, d: yl, r, k }, ek)), zemin = (m, x, y, w, h, r) => l.push({ m, z: [x, y, w, h], r });
    const GEC = { gec: true }, tasi = (m, i, x, yy, y, b, r) => l.push({ m, tas: pn.yer[i], x, yy, y, b, r, h: 'end' });
    /** Sayaç: yuvarlak köşeli kutu, göstergesinde tüketim */
    const sayac = (m, x, y, w, h) => { yol(m, E.kutu(x, y, w, h), KL.ink, 5); yol(m, E.kutu(x + w * 0.12, y + h * 0.16, w * 0.76, h * 0.42), KL.mavi, 4); yaz(m, x + w / 2, y + h * 0.48, String(d.sm3), h * 0.34, KL.mavi, 'middle'); yaz(m, x + w / 2, y + h * 0.86, 'Sm3', h * 0.24, KL.gri, 'middle'); };
    [3, 4, 5, 6].forEach((m, i) => yol(m, E.kutu(...pn.kut[i]), KL.kir, 6, GEC));
    if (d.sinir) yol(29, E.kutu(...pn.snr), KL.kir, 6, GEC);
    const bir = `1 Sm3`, s2 = d.f2 ? `${u.fmt(d.f2, 2)} TL` : '';
    if (!dik) {
      const X = 650, R = 1290, N = 1344;
      yaz(0, 1254, 78, 'Doğal gaz faturası nasıl hesaplanır?', 60, KL.ink, 'middle'); yol(1, E.dalga(840, 1668, 106), KL.kir, 6);
      tasi(7, 0, R, 190, f6(d.f1), 60, KL.mavi); yaz(7, X, 190, 'Botaş fiyatı', 54); yaz(8, N, 188, 'gazın kendi fiyatı', 38, KL.gri);
      tasi(9, 1, R, 262, f6(d.o1), 60, KL.mavi); yaz(9, X, 262, '+ ÖTV', 54); yaz(10, N, 260, 'her metreküpte sabit tutar', 38, KL.gri);
      tasi(11, 2, R, 334, f6(d.skb), 60, KL.mavi); yaz(11, X, 334, '+ SKB', 54); yaz(12, N, 332, 'şebekenin hizmet bedeli', 38, KL.gri);
      yol(13, E.cizgi(640, 360, 1300, 360, 2), KL.ink, 5); yaz(13, R, 422, f6(d.ham), 60, KL.ink, 'end'); yaz(14, X, 422, '= KDV\'siz', 54); yaz(14, N, 420, `${bir} gaz, KDV hariç`, 38, KL.gri);
      yol(15, E.kutu(...pn.kut[3]), KL.kir, 6, GEC);
      yaz(16, X, 498, `× (1 + KDV)`, 54); yaz(16, R, 498, `× (1 + ${kdvO(d)})`, 56, KL.ink, 'end'); yaz(17, N, 480, '1: fiyatın kendisi', 35, KL.gri); yaz(18, N, 520, `${kdvO(d)}: üstüne gelen vergi`, 35, KL.gri);
      zemin(19, 636, 538, 1244, 84, '#FFDDB8'); yol(19, E.cizgi(640, 530, 1300, 530, 2), KL.ink, 5); yaz(19, X, 600, '= KDV dahil', 54, KL.kir); yaz(19, R, 600, f6(d.dahil), 62, KL.kir, 'end'); yaz(19, N, 598, `TL/Sm3 · konut fiyatı`, 42, KL.kir);
      yol(20, E.cizgi(640, 650, 1880, 650, 2), '#a0968c', 3); yaz(20, X, 744, 'Fatura', 60, KL.kir);
      sayac(21, 900, 666, 150, 116); yaz(21, 1076, 742, 'bu ayki tüketim', 38, KL.gri);
      yaz(22, X, 838, `${f6(d.dahil)} × ${d.sm3} Sm3`, 56); yaz(23, 1274, 838, '=', 60, KL.kir); yaz(23, 1340, 838, `${tl(d.fatura)} TL`, 64, KL.kir); yol(23, E.halka(1514, 818, 200, 46), KL.kir, 6);
      zemin(24, 636, 880, 1244, 72, '#FFDDB8'); yol(24, E.kutu(636, 880, 1244, 72), KL.kir, 5);
      yaz(25, 662, 932, '(Botaş + ÖTV + SKB)', 49); yaz(26, 1146, 932, '× (1 + KDV)', 49); yaz(27, 1443, 932, '× Sm3 = Fatura', 49, KL.kir);
      if (d.sinir) { yaz(29, 640, 998, `1. kademe sınırı: ${kisaAy(d.ay)} ayında ${u.fmt(d.sinir, 2)} Sm3`, 38, KL.mavi); yaz(30, 640, 1042, `Aşarsak ayın tamamı 2. kademe fiyatından${s2 ? ` (Botaş ${s2})` : ''}`, 38, KL.kir); }
      yol(31, 'M1752 800L1780 832L1836 764', KL.yesil, 8);
      return { w: 1920, h: 1060, l, pano: pn.svg };
    }
    const X = 46, R = 700, N = 722;
    yaz(0, 540, 416, 'Faturamız nasıl hesaplanır?', 60, KL.ink, 'middle'); yol(1, E.dalga(200, 880, 438), KL.kir, 6);
    tasi(7, 0, R, 520, f6(d.f1), 62, KL.mavi); yaz(7, X, 520, 'Botaş fiyatı', 56); yaz(8, N, 518, 'gazın kendi fiyatı', 38, KL.gri);
    tasi(9, 1, R, 598, f6(d.o1), 62, KL.mavi); yaz(9, X, 598, '+ ÖTV', 56); yaz(10, N, 596, 'Sm3\'te sabit tutar', 36, KL.gri);
    tasi(11, 2, R, 676, f6(d.skb), 62, KL.mavi); yaz(11, X, 676, '+ SKB', 56); yaz(12, N, 674, 'hizmet bedeli', 38, KL.gri);
    yol(13, E.cizgi(40, 704, 712, 704, 2), KL.ink, 5); yaz(13, R, 772, f6(d.ham), 62, KL.ink, 'end'); yaz(14, X, 772, '= KDV\'siz', 56); yaz(14, N, 770, `${bir} gaz`, 38, KL.gri);
    yol(15, E.kutu(...pn.kut[3]), KL.kir, 6, GEC);
    yaz(16, X, 856, `× (1 + KDV)`, 56); yaz(16, R, 856, `× ${u.fmt(1 + d.kdv, 2)}`, 60, KL.ink, 'end'); yaz(17, N, 836, '1: fiyatın kendisi', 36, KL.gri); yaz(18, N, 878, `${kdvO(d)}: gelen vergi`, 36, KL.gri);
    zemin(19, 34, 896, 1012, 90, '#FFDDB8'); yol(19, E.cizgi(40, 888, 712, 888, 2), KL.ink, 5); yaz(19, X, 960, '= KDV dahil', 56, KL.kir); yaz(19, R, 960, f6(d.dahil), 64, KL.kir, 'end'); yaz(19, N, 958, 'konut fiyatı', 46, KL.kir);
    yol(20, E.cizgi(40, 1018, 1040, 1018, 2), '#a0968c', 3); yaz(20, X, 1112, 'Fatura', 62, KL.kir);
    sayac(21, 280, 1036, 160, 122); yaz(21, 470, 1112, 'bu ayki tüketim', 40, KL.gri);
    yaz(22, X, 1222, `${f6(d.dahil)} × ${d.sm3} Sm3`, 58); yaz(23, X, 1300, `= ${tl(d.fatura)} TL`, 70, KL.kir); yol(23, E.halka(300, 1278, 250, 50), KL.kir, 6);
    zemin(24, 34, 1346, 1012, 122, '#FFDDB8'); yol(24, E.kutu(34, 1346, 1012, 122), KL.kir, 5);
    yaz(25, 56, 1396, '(Botaş + ÖTV + SKB)', 52); yaz(26, 56, 1452, '× (1 + KDV)', 52); yaz(27, 370, 1452, '× Sm3 = Fatura', 52, KL.kir);
    if (d.sinir) { yaz(29, 46, 1516, `1. kademe sınırı: ayda ${u.fmt(d.sinir, 2)} Sm3`, 40, KL.mavi); yaz(30, 46, 1564, 'aşarsak ayın tamamı 2. kademeden', 40, KL.kir); }
    yol(31, 'M640 1276L672 1310L736 1236', KL.yesil, 9);
    return { w: 1080, h: 1580, l, pano: pn.svg };
  }
  const FILM = { ses: 'ses/konut-fiyat.mp3', sure: 121, anlatim: ANLATIM, sahne, baslik: (d) => `${d.s.ad} · ${u.ayAd(d.ay)} konut fiyatı ve fatura`, aciklama: (d) => `Beyaz tahtada ${d.s.ad} ${u.ayAd(d.ay)} konut doğal gaz fiyatının ve faturasının hesabı` };
})();
