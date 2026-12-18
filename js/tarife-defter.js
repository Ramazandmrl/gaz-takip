/* Gaz Takip Programı - "TÜFE hesaplama" defteri ve anlatımı (v42; v43'te yavaşlatıldı; v44, kullanıcı istedi: yalnız konut için geçerli 1. kademe
   anlatılır ve "Kasım ayının hesabını yapacaksak iki önceki ayın TÜFE'sini kullanırız" adımı eklendi)
   SKB sayfasının sağ üstündeki düğmeye tıklayınca açılır: mevzuat ve formül, yanında küçük bir deftere elle hesaplar gibi Denizli'nin en son
   TÜFE ile değerlenen ayı (son hâliyle). "İzle": aynı hesap beyaz tahtada, sesli (2 dk 3 sn): önce formül, sonra hangi ayın TÜFE'si, sonra rakamlar, en son kısa yolu.
   Seslendirme Kasım / Ekim / Eylül aylarını ve %1,84'ü söyler: tahtadaki örnek bu yüzden hep Kasım 2026'dır; bedeller yine programın verisinden gelir.

   Mevzuat: "Doğal Gaz Dağıtım Şirketleri İçin Tarife Hesaplama Usul ve Esasları" (EPDK Kurul Kararı 7139, 22.06.2017; RG 01.07.2017 / 30111)
   madde 26, eşitlik 22: SKB z,m = SKB z-1,m × (1 + ΔTÜFE z-1); ΔTÜFE z-1: z-2 ayında gerçekleşen ve z-1 ayında açıklanan değişim.
   Denizli'nin bedelleri: EPDK Kurul Kararı 14544 (30.04.2026), 1 Mayıs 2026'dan itibaren. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, T = GT.tarife, BR = GT.birim;
  const { KL, elCizimi, EN, AS, tspan, baski } = T.tahtaIc;
  const SIRKET = 'Denizli', ORNEK = '2026-11'; // tahtadaki örnek: seslendirmede geçen ay
  const METIN = 'https://www.lexpera.com.tr/resmi-gazete/metin/RG801Y2017N30111S7139';
  const f6 = (v) => u.fmt(v, 6), kisaAy = (ay) => u.ayAd(ay).split(' ')[0];
  /** "Kasım'da", "Mart'ta", "Eylül'de" */
  const ayda = (ay) => `${kisaAy(ay)}'${['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'][+ay.slice(5, 7) - 1]}`;

  /** Örnek: şirketin TÜFE ile değerlenen en son ayı (ay verilirse ve uygunsa o ay). Altı kademede de önceki bedel × (1 + TÜFE) kayıtlı bedeli vermeli */
  T.defterOrnek = function (ad = SIRKET, ay = '') {
    const s = T.skbSirket(ad);
    if (!s) return null;
    const l = T.skbKayitlar(s);
    for (let i = l.length - 1; i > 0; i--) {
      const x = l[i], o = l[i - 1], f = GT.h.tufeUygulanan(x.ay);
      if ((ay && x.ay !== ay) || f === null || x.ai !== o.ai || x.ai !== 0 || o.ay !== u.ayKaydir(x.ay, -1)) continue;
      const yeni = o.v.map((v) => u.yuvarla(v * (1 + f), 6));
      if (!yeni.every((v, j) => Math.abs(v - x.v[j]) < 2e-6)) continue;
      const k = GT.h.tufeKaynakAy(x.ay), k0 = u.ayKaydir(k, -1), e = (a) => { const r = GT.h.tufeKayit(a); return r && r.endeks > 0 ? r.endeks : null; }, e1 = e(k), e0 = e(k0);
      // iki endeksin oranı açıklanan orana yuvarlanıyorsa bölme de gösterilir
      const bol = e1 && e0 && Math.abs(u.yuvarla(e1 / e0 - 1, 4) - f) < 5e-7;
      return { s, ay: x.ay, onceki: o.ay, f, carpan: 1 + f, kaynak: k, kaynak0: k0, aciklama: u.ayKaydir(k, 1), e1: bol ? e1 : null, e0: bol ? e0 : null, ar: x.ar, o: o.v, v: x.v };
    }
    return ay ? T.defterOrnek(ad) : null;
  };
  const yuzde = (f) => (f < 0 ? '−' : '') + u.fmtYuzde(Math.abs(f), 2);

  // =====================================================================
  //  Defter: yalnız konut için geçerli 1. kademe (v44, kullanıcı istedi)
  // =====================================================================
  const alt = (t) => `<sub>${t}</sub>`;
  const mevzuatHtml = (d) => `<div class="df-mevzuat">
      ${d ? `<h4>${u.esc(d.s.ad)}: mevcut SKB</h4>
      <div class="df-mevcut tek"><span><i>1. Kademe (Konut)<small>${u.ayAd(d.onceki)} · TL/Sm3</small></i><b>${f6(d.o[0])}</b></span></div>` : ''}
      <h4>Dayanak</h4>
      <p><b>Madde 26: Sistem kullanım bedellerinin güncellenmesi</b><br>Doğal Gaz Dağıtım Şirketleri İçin Tarife Hesaplama Usul ve Esasları<br><small>EPDK Kurul Kararı 7139, 22.06.2017 · Resmî Gazete 01.07.2017, sayı 30111 · <a href="${METIN}" target="_blank" rel="noopener noreferrer">metni aç ↗</a></small></p>
      <p><b>Denizli'nin bedelleri</b><br>EPDK Kurul Kararı 14544, 30.04.2026<br><small>1 Mayıs 2026'dan itibaren geçerli; sonraki aylar Madde 26'ya göre güncellenir.</small></p>
      <h4>Yöntem</h4>
      <div class="df-formul">SKB${alt('z,m')} = SKB${alt('z-1,m')} × (1 + ΔTÜFE${alt('z-1')})<small>Yeni bedel = önceki ayın bedeli × (1 + TÜFE)</small></div>
      <dl><dt>SKB${alt('z,m')}</dt><dd>m kademesinin yeni aydaki bedeli</dd><dt>SKB${alt('z-1,m')}</dt><dd>aynı kademenin önceki aydaki bedeli</dd><dt>ΔTÜFE${alt('z-1')}</dt><dd>iki ay önce gerçekleşen, önceki ay açıklanan TÜFE değişimi</dd></dl>
      ${d ? `<p class="df-not"><b>Hangi ayın TÜFE'si?</b> ${kisaAy(d.ay)} ayının hesabında 2 önceki ayın, yani ${kisaAy(d.kaynak)} ayının TÜFE'si kullanılır.</p>` : ''}
    </div>`;
  function defterHtml(d) {
    if (!d) return '<div class="defter"><p>Örnek için yeterli kayıt yok.</p></div>';
    const A = u.ayAd(d.ay);
    return `<div class="defter">
      <h4><span>${u.esc(d.s.ad)} · ${A} SKB · Konut</span></h4>
      <p><i>1</i> TÜFE oranı <em>2 önceki ay: ${u.ayAd(d.kaynak)}, ${ayda(d.aciklama)} açıklandı</em></p>
      ${d.e1 ? `<p class="hs">${u.fmt(d.e1, 2)} ÷ ${u.fmt(d.e0, 2)} = ${u.fmt(d.carpan, 4)} → <b>${yuzde(d.f)}</b> <em>${kisaAy(d.kaynak)} ÷ ${kisaAy(d.kaynak0)} endeksi</em></p>` : `<p class="hs"><b>${yuzde(d.f)}</b> <em>TÜİK'in açıkladığı değişim</em></p>`}
      <p><i>2</i> Çarpan</p>
      <p class="hs">1 ${d.f < 0 ? '−' : '+'} ${u.fmt(Math.abs(d.f), 4)} = <b>${u.fmt(d.carpan, 4)}</b></p>
      <p><i>3</i> Önceki ayın bedeli × çarpan <em>1. Kademe, TL/Sm3</em></p>
      <p class="hs">${f6(d.o[0])} × ${u.fmt(d.carpan, 4)} = <b class="bk">${f6(d.v[0])}</b> <em>${kisaAy(d.onceki)} bedeli × çarpan</em></p>
      <p class="hs kw">${f6(d.v[0])} ÷ ${u.fmt(BR.KATSAYI, 2)} = ${f6(BR.kwh(d.v[0]))} <em>TL/kWh</em></p>
      <p class="ok">✓ Sonuç, programdaki ${A} bedeliyle aynı.</p>
      <p class="sn">Öbür kademeler de aynı çarpanla güncellenir.</p>
    </div>`;
  }
  const paylasModeli = (d) => ({
    ust: GT.ozet.baslik(), baslik: 'SKB TÜFE hesaplaması', vurgu: `${d.s.ad} · ${u.ayAd(d.ay)}`, alt: '1. Kademe (Konut) · TL/Sm3 · KDV ve ÖTV hariç', dosya: `skb-tufe-hesaplama-${d.ay}`,
    ozellik: [['Formül', 'Yeni bedel = önceki ayın bedeli × (1 + TÜFE)'], ['TÜFE', `2 önceki ay, ${u.ayAd(d.kaynak)}${d.e1 ? `: ${u.fmt(d.e1, 2)} ÷ ${u.fmt(d.e0, 2)}` : ''} → ${yuzde(d.f)}`], ['Çarpan', u.fmt(d.carpan, 4)]],
    bolumler: [{
      baslik: `${u.ayAd(d.onceki)} bedeli × ${u.fmt(d.carpan, 4)}`,
      kolonlar: [{ ad: 'Kademe' }, { ad: u.ayAd(d.onceki) }, { ad: 'Çarpan' }, { ad: u.ayAd(d.ay) }, { ad: 'TL/kWh' }],
      satirlar: [{ tip: '', h: ['1. Kademe (Konut)', f6(d.o[0]), `× ${u.fmt(d.carpan, 4)}`, { y: f6(d.v[0]), kalin: true, vurgu: true }, f6(BR.kwh(d.v[0]))] }],
    }],
    not: 'Öbür kademeler de aynı çarpanla güncellenir. Dayanak: Doğal Gaz Dağıtım Şirketleri İçin Tarife Hesaplama Usul ve Esasları, madde 26 (EPDK Kurul Kararı 7139) ve EPDK Kurul Kararı 14544.',
  });

  T.defter = function () {
    const d = T.defterOrnek(), b = T.defterOrnek(SIRKET, ORNEK), ic = u.el(`<div class="df">${mevzuatHtml(d)}<div class="df-sag"><div class="df-arac"></div>${defterHtml(d)}</div></div>`);
    T.sesHazirla(FILM.ses);
    if (d) ic.querySelector('.df-arac').append(T.izleDugmesi(FILM, b, b.ay === d.ay ? '' : `${u.ayAd(b.ay)} örneği`), GT.paylas.buton(() => paylasModeli(d)));
    return u.modal({ baslik: 'TÜFE hesaplama', birim: u.birimRozet('fiyat', 'KDV ve ÖTV hariç'), icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: null }] });
  };

  // =====================================================================
  //  Anlatım: cümleler (altyazı) ve başladıkları saniye
  // =====================================================================
  const ANLATIM = [
    [0.55, 'Sistem kullanım bedeli her ay nasıl güncellenir?'], [4.33, 'Gelin, adım adım birlikte yazalım.'],
    [6.96, 'Solda dayanağımız duruyor.'], [9.08, 'Denizli\'nin 1. kademe bedeli.'], [12.01, 'Konutlar için geçerli olan kademe bu.'], [15.07, 'Bu bedelin dayandığı Kurul kararı.'], [18, 'Ve hesabın yöntemi.'],
    [20.55, 'Önce yeni bedelin simgesini alıyoruz, tahtaya taşıyoruz.'], [25.67, '"z" harfi hesapladığımız ayı, "m" harfi kademeyi gösterir.'],
    [30.86, 'Yanına eşittir işaretini çiziyoruz.'], [33.99, 'Eşitliğin öbür tarafına eski bedeli yazıyoruz.'], [38.02, '"z-1", bir önceki ay demek.'], [40.96, 'Yani elimizdeki mevcut bedel.'],
    [43.96, 'Şimdi bu bedeli, bir artı TÜFE ile çarpıyoruz.'], [48.8, 'Buradaki 1, bedelin kendisi.'], [51.78, 'TÜFE ise üstüne gelen artış.'], [54.85, 'Formülümüz tamam.'],
    [57.3, 'Peki, hangi ayın TÜFE\'sini alacağız?'], [61.02, 'Eğer Kasım ayının hesabını yapacaksak, 2 önceki ayın TÜFE\'sini kullanırız.'], [67.02, 'Yani Eylül ayının TÜFE\'sini.'], [69.92, 'Çünkü Eylül TÜFE\'si Ekim\'de açıklanır, Kasım\'da uygulanır.'],
    [75.3, 'Şimdi rakamları yerine koyalım.'], [77.83, '1. kademenin Ekim bedelini alıyoruz.'], [81.43, 'Bir artı TÜFE oranıyla çarpıyoruz.'], [84.82, 'Ve Kasım bedelini buluyoruz.'],
    [88.14, 'Bunun bir de en kısa yolu var.'], [90.8, 'TÜFE tablosunu açıyoruz.'], [93.92, 'Kasım ayının satırını buluyoruz.'], [96.85, 'Karşısında Eylül\'ün TÜFE\'si duruyor.'], [99.68, '%1,84.'],
    [102.49, 'Oranı çarpana çeviriyoruz.'], [104.65, '1,0184.'], [108.04, 'Mevcut bedeli doğrudan bu çarpanla çarpıyoruz.'], [112.5, 'Sonuç, yukarıdaki formülle aynı.'], [116.02, 'Konutun 1. kademe bedeli, her ay işte böyle güncellenir.'],
    [123, ''],
  ];
  const YENI = [['SKB'], ['z,m', 1]], ESKI = [['SKB'], ['z-1,m', 1]];
  /** TÜFE tablosunun satırları (en yeni üstte): hesaplanan ay, TÜFE ayı, oran; örnek ay içindedir (v: örnek) */
  function tufeSatirlari(d, n) {
    const fark = [1, 2, 3].find((i) => u.ayKaydir(d.kaynak, i) === d.ay) || 2, l = [];
    for (let k = u.ayKaydir(d.kaynak, 1), i = 0; l.length < n && i < 12; i++, k = u.ayKaydir(k, -1)) { const f = GT.h.tufeDegisim(k); if (f !== null && f !== undefined) l.push({ k, f, ay: u.ayKaydir(k, fark), v: k === d.kaynak }); }
    return l;
  }
  /** Basılı pano: Denizli'nin 1. kademe bedeli, Kurul kararı, yöntem. → { svg, kut: çerçevelenecek üç bölüm, knt: "Konut" yazısının altı, sim: formüldeki yeni bedel simgesi, bedel, yeni: yeni bedelin yeri } */
  function pano(d, dik) {
    const y = baski, K = ' font-weight="800"', G = ' fill="#4B5C76"', F1 = YENI.concat([[' =']]), F2 = ESKI.concat([[' × (1 + ΔTÜFE'], ['z-1', 1], [')']]), kad = `1. Kademe (Konut) · ${u.ayAd(d.onceki)}`;
    if (!dik) return {
      svg: `<rect x="20" y="20" width="568" height="1020" rx="10" fill="#EEF4FB" stroke="#BFCFE2" stroke-width="2.5"/>${y(48, 76, 38, 'Dayanak', K)}<path d="M48 92H560" stroke="#d7262e" stroke-width="5"/>
        ${y(48, 148, 32, `${d.s.ad}: mevcut SKB`, K)}${y(48, 190, 27, kad, G)}${y(48, 262, 62, f6(d.o[0]), K)}${y(388, 262, 28, 'TL/Sm3', G)}
        <path d="M48 366H560" stroke="#BFCFE2" stroke-width="2"/>${y(48, 416, 32, 'Kurul kararı', K)}${y(48, 460, 28, 'EPDK 14544 · 30.04.2026', ' font-weight="700"')}${y(48, 498, 25, '1 Mayıs 2026\'dan itibaren geçerli', G)}
        <path d="M48 532H560" stroke="#BFCFE2" stroke-width="2"/>${y(48, 582, 32, 'Yöntem', K)}${y(48, 620, 25, 'Madde 26 · Kurul Kararı 7139', G)}
        <rect x="46" y="642" width="516" height="132" rx="6" fill="#FFFFFF" stroke="#14233A" stroke-width="2.5"/>${y(64, 694, 35, F1, K)}${y(64, 748, 29, F2, K)}
        ${y(48, 820, 25, [['z', 0], [': hesaplanan ay', 0]], G)}${y(48, 858, 25, 'm: kademe', G)}${y(48, 896, 25, 'z-1: bir önceki ay', G)}${y(48, 934, 25, [['ΔTÜFE'], ['z-1', 1], [': 2 önceki ayın TÜFE\'si']], G)}
        ${y(48, 988, 21, 'Tarife Hesaplama Usul ve Esasları', G)}${y(48, 1016, 21, 'Resmî Gazete 01.07.2017, sayı 30111', G)}`,
      kut: [[34, 110, 540, 178], [34, 378, 540, 138], [34, 544, 540, 412]], knt: [50, 296, 203], sim: [64, 694, 35, 122], bedel: [48, 262, 62], yeni: [48, 340, 50],
    };
    return {
      svg: `<rect x="14" y="14" width="1052" height="342" rx="10" fill="#EEF4FB" stroke="#BFCFE2" stroke-width="2.5"/>
        ${y(40, 66, 37, `${d.s.ad}: mevcut SKB`, K)}${y(40, 106, 28, kad, G)}${y(40, 170, 56, f6(d.o[0]), K)}${y(344, 170, 28, 'TL/Sm3', G)}
        <path d="M40 254H500" stroke="#BFCFE2" stroke-width="2"/>${y(40, 296, 33, 'Kurul kararı', K)}${y(40, 334, 30, 'EPDK 14544 · 30.04.2026', ' font-weight="700"')}
        <path d="M526 36V336" stroke="#BFCFE2" stroke-width="2"/>${y(552, 66, 37, 'Yöntem', K)}${y(712, 66, 29, 'Madde 26', G)}
        <rect x="548" y="84" width="502" height="138" rx="6" fill="#FFFFFF" stroke="#14233A" stroke-width="2.5"/>${y(566, 140, 38, F1, K)}${y(566, 198, 28.5, F2, K)}
        ${y(552, 266, 29, 'z: ay · z-1: önceki ay · m: kademe', G)}${y(552, 310, 29, 'TÜFE: 2 önceki ayın oranı', G)}`,
      kut: [[26, 26, 488, 168], [26, 260, 488, 86], [538, 26, 518, 302]], knt: [42, 304, 118], sim: [566, 140, 38, 130], bedel: [40, 170, 56], yeni: [40, 236, 48],
    };
  }
  function sahne(d, dik) {
    const E = elCizimi(), pn = pano(d, dik), l = [], yaz = (m, x, yy, y, b, r = KL.ink, h = 'start') => l.push({ m, x, yy, y, b, r, h }), yol = (m, yl, r = KL.ink, k = 4, ek = null) => l.push(Object.assign({ m, d: yl, r, k }, ek)), zemin = (m, x, y, w, h, r) => l.push({ m, z: [x, y, w, h], r });
    const GEC = { gec: true }, KISA = { gec: true, kisa: true }, eksi = d.f < 0, fm = u.fmt(Math.abs(d.f), 4), crp = u.fmt(d.carpan, 4), W = (k, b) => EN[k] * b / 100, isr = eksi ? '−' : '+';
    const [sx, sy, sb, sw] = pn.sim, AD = [d.kaynak, d.aciklama, d.ay].map(kisaAy);
    const tasi = (m, tas, x, yy, y, b, r) => l.push({ m, tas, x, yy, y, b, r, h: 'start' });
    /** TÜFE tablosu: hesaplanan ay, TÜFE ayı, oran, çarpan (örnek ayın çarpanını kalem yazar) */
    const tablo = (x, y, k, sat, n) => {
      const st = tufeSatirlari(d, n), B = sat * (dik ? 0.58 : 0.52), w = k[3], bas = sat * 0.8, yy = (i) => y + bas + sat * i, t = (xx, yz, m, ek = '', b = B) => baski(xx, yz, b, m, ek), S2 = ' text-anchor="end"', o = Math.max(0, st.findIndex((q) => q.v));
      zemin(27, x, yy(o), w, sat, '#fdeeb4');
      l.push({ m: 26, svg: `<rect x="${x}" y="${y}" width="${w}" height="${bas + sat * st.length}" fill="none" stroke="#14233A" stroke-width="2.5"/><rect x="${x}" y="${y}" width="${w}" height="${bas}" fill="#14233A"/><g fill="#f5f1e8" font-weight="700">${t(x + 18, y + bas * 0.68, 'Hesaplanan ay', '', B * 0.8)}${t(x + k[0], y + bas * 0.68, 'TÜFE ayı', '', B * 0.8)}${t(x + k[1], y + bas * 0.68, 'TÜFE', S2, B * 0.8)}${t(x + w - 18, y + bas * 0.68, 'Çarpan', S2, B * 0.8)}</g>${st.map((q, i) => `${i ? `<path d="M${x} ${yy(i)}H${x + w}" stroke="#BFCFE2" stroke-width="2"/>` : ''}${t(x + 18, yy(i) + sat * 0.68, u.ayAd(q.ay), ' font-weight="700"')}${t(x + k[0], yy(i) + sat * 0.68, u.ayAd(q.k))}${t(x + k[1], yy(i) + sat * 0.68, yuzde(q.f), `${S2} font-weight="700"`)}`).join('')}` });
      yol(27, E.kutu(x - 6, yy(o) - 3, w + 12, sat + 6), KL.kir, 5);
      yol(28, E.cizgi(x + k[0], yy(o) + sat * 0.86, x + k[0] + B * 5.4, yy(o) + sat * 0.86, 2), KL.mavi, 5);
      yol(29, E.halka(x + k[1] - B * 1.5, yy(o) + sat * 0.5, B * 1.8, sat * 0.42), KL.mavi, 4);
      yaz(31, x + k[2], yy(o) + sat * 0.74, crp, sat * (dik ? 0.74 : 0.7), KL.kir);
      return yy(o);
    };
    /** Hangi ayın TÜFE'si: üç ay yan yana; hesaplanan aydan iki ay geri sayılır. x: kutuların solu, w: kutu eni, a: aralık */
    const zaman = (x, y, w, a, h, b, alti) => {
      const sol = [0, 1, 2].map((i) => x + (w + a) * i), or = sol.map((s) => s + w / 2), yay = (i, j) => { const x1 = or[i] - 16, x2 = or[j] + 16; return `M${x1} ${y - 6}Q${(x1 + x2) / 2} ${y - 74} ${x2} ${y - 8}M${x2 + 3} ${y - 30}L${x2} ${y - 8}L${x2 + 24} ${y - 12}`; };
      zemin(18, sol[2], y, w, h, '#fdeeb4'); yol(18, E.kutu(sol[2], y, w, h), KL.kir, 5); yaz(18, or[2], y + h * 0.7, AD[2], b, KL.kir, 'middle');
      yol(18, yay(2, 1), KL.mavi, 5); yaz(18, (or[1] + or[2]) / 2, y - 48, '1 önceki ay', b * 0.74, KL.gri, 'middle'); yol(18, E.kutu(sol[1], y, w, h), KL.ink, 4); yaz(18, or[1], y + h * 0.7, AD[1], b, KL.ink, 'middle');
      yol(18, yay(1, 0), KL.mavi, 5); yaz(18, (or[0] + or[1]) / 2, y - 48, '2 önceki ay', b * 0.82, KL.mavi, 'middle');
      zemin(19, sol[0], y, w, h, '#dcebf8'); yol(19, E.kutu(sol[0], y, w, h), KL.mavi, 5); yaz(19, or[0], y + h * 0.7, AD[0], b, KL.mavi, 'middle');
      yaz(19, or[0], alti, `TÜFE ${yuzde(d.f)}`, b * 0.86, KL.mavi, 'middle'); yaz(20, or[1], alti, 'açıklanır', b * 0.82, KL.ink, 'middle'); yaz(20, or[2], alti, 'uygulanır', b * 0.82, KL.kir, 'middle');
    };
    [3, 5, 6].forEach((m, i) => yol(m, E.kutu(...pn.kut[i]), KL.kir, 6, GEC));
    yol(4, E.cizgi(pn.knt[0], pn.knt[2], pn.knt[1], pn.knt[2], 2), KL.kir, 6, GEC);
    if (!dik) {
      const b = 72, y = 208, x1 = 648, x2 = x1 + W('SKB', b) + W('z', b * AS) + 26, x3 = x2 + W('es', b) + 26, x4 = x3 + W('SKB', b) + W('z1', b * AS) + 22, x5 = x4 + W('carpBir', b), x6 = x5 + W('tufe', b) + W('ust', b * AS) + W('par', b);
      const c1 = (x1 + x2 - 26) / 2, c3 = (x3 + x4 - 22) / 2, cb = x4 + W('carp', b) + W('bir', b) / 2, ct = (x5 + x6) / 2 + 22;
      zemin(16, x1 - 20, y - 76, x6 - x1 + 40, 116, '#fdeeb4');
      yaz(0, 1254, 78, 'SKB her ay nasıl güncellenir?', 62, KL.ink, 'middle'); yol(1, E.dalga(900, 1608, 106), KL.kir, 6);
      yol(7, E.halka(sx + sw / 2, sy - 10, sw / 2 + 16, 30), KL.kir, 5, KISA); tasi(7, [sx, sy, sb], x1, y, YENI, b, KL.kir);
      yol(8, E.ok(c1, 274, c1, 246), KL.gri, 3); yaz(8, c1, 310, 'yeni bedel', 38, KL.kir, 'middle'); yaz(8, c1, 348, 'z: ay, m: kademe', 32, KL.gri, 'middle');
      yol(9, E.cizgi(x2, y - 34, x2 + W('es', b) + 4, y - 34, 1.5), KL.ink, 7); yol(9, E.cizgi(x2, y - 13, x2 + W('es', b) + 4, y - 13, 1.5), KL.ink, 7);
      yaz(10, x3, y, ESKI, b);
      yol(11, E.ok(c3, 274, c3, 246), KL.gri, 3); yaz(11, c3, 348, 'z-1: önceki ay', 32, KL.gri, 'middle'); yaz(12, c3, 310, 'mevcut bedel', 38, KL.mavi, 'middle');
      yaz(13, x4, y, '× (1 + ', b); yaz(13, x5, y, [['ΔTÜFE'], ['z-1', 1], [')']], b);
      yol(14, E.ok(cb, 274, cb, 246), KL.gri, 3); yaz(14, cb - 14, 310, 'bedelin kendisi', 33, KL.ink, 'middle');
      yol(15, E.ok(ct, 274, ct, 246), KL.gri, 3); yaz(15, ct + 24, 310, 'üstüne gelen artış', 33, KL.ink, 'middle');
      yol(16, E.kutu(x1 - 20, y - 76, x6 - x1 + 40, 116), KL.kir, 6);
      yaz(17, 640, 462, 'Hangi ayın', 46, KL.kir); yaz(17, 640, 512, 'TÜFE\'si?', 46, KL.kir);
      zaman(944, 444, 270, 56, 64, 42, 546);
      yaz(21, 640, 596, `${d.s.ad} · ${u.ayAd(d.ay)} · 1. kademe`, 38, KL.gri);
      tasi(22, pn.bedel, 640, 658, f6(d.o[0]), 56, KL.mavi); yaz(23, 912, 658, `× (1 ${isr} ${fm})`, 56);
      yaz(24, 1318, 658, '=', 56); yaz(24, 1392, 658, `${f6(d.v[0])} TL/Sm3`, 52, KL.kir); yol(24, E.halka(1610, 640, 248, 42), KL.kir, 5);
      yol(25, E.cizgi(640, 708, 1880, 708, 2), '#A4B4C9', 3); yaz(25, 640, 768, 'En kısa yolu', 54, KL.kir);
      tablo(640, 792, [236, 568, 602, 742], 58, 3);
      yaz(32, 1424, 842, `${f6(d.o[0])} × ${crp}`, 47); yaz(32, 1424, 908, `= ${f6(d.v[0])}`, 56, KL.kir);
      yaz(33, 1424, 976, '✓ formülle aynı', 44, KL.yesil); yol(33, 'M1726 894C1812 900 1890 880 1890 790Q1888 730 1876 690M1863 706L1876 688L1890 702', KL.yesil, 5);
      yaz(34, pn.yeni[0], pn.yeni[1], `→ ${f6(d.v[0])}`, pn.yeni[2], KL.kir); yaz(34, pn.yeni[0] + 330, pn.yeni[1], AD[2], pn.yeni[2] * 0.8, KL.kir);
      return { w: 1920, h: 1060, l, pano: pn.svg };
    }
    const b = 74, y = 530, x1 = 60, x2 = x1 + W('SKB', b) + W('z', b * AS) + 50, x3 = x2 + W('es', b) + 50, x4 = 130, y2 = 694, x5 = x4 + W('carpBir', b), x6 = x5 + W('tufe', b) + W('ust', b * AS) + W('par', b), c1 = (x1 + x2 - 50) / 2, c3 = x3 + (W('SKB', b) + W('z1', b * AS)) / 2, cb = x4 + W('carp', b) + W('bir', b) / 2, ct = (x5 + x6) / 2;
    zemin(16, 34, 458, 1012, 302, '#fdeeb4');
    yaz(0, 540, 416, 'SKB her ay nasıl güncellenir?', 60, KL.ink, 'middle'); yol(1, E.dalga(200, 880, 438), KL.kir, 6);
    yol(7, E.halka(sx + sw / 2, sy - 12, sw / 2 + 18, 34), KL.kir, 6, KISA); tasi(7, [sx, sy, sb], x1, y, YENI, b, KL.kir);
    yaz(8, c1, 586, 'yeni bedel', 43, KL.kir, 'middle'); yaz(8, c1 + 24, 625, 'z: ay, m: kademe', 36, KL.gri, 'middle');
    yol(9, E.cizgi(x2, y - 36, x2 + 36, y - 36, 1.5), KL.ink, 7); yol(9, E.cizgi(x2, y - 14, x2 + 36, y - 14, 1.5), KL.ink, 7);
    yaz(10, x3, y, ESKI, b); yaz(11, c3, 625, 'z-1: önceki ay', 36, KL.gri, 'middle'); yaz(12, c3, 586, 'mevcut bedel', 43, KL.mavi, 'middle');
    yaz(13, x4, y2, '× (1 + ', b); yaz(13, x5, y2, [['ΔTÜFE'], ['z-1', 1], [')']], b);
    yaz(14, cb - 30, 746, 'bedelin kendisi', 39, KL.ink, 'middle'); yaz(15, ct + 70, 746, 'üstüne gelen artış', 39, KL.ink, 'middle');
    yol(16, E.kutu(34, 458, 1012, 302), KL.kir, 6);
    yaz(17, 50, 800, 'Hangi ayın TÜFE\'si?', 42, KL.kir);
    zaman(44, 894, 296, 52, 58, 46, 994);
    yaz(21, 50, 1044, `${u.ayAd(d.ay)} · 1. kademe`, 40, KL.gri); tasi(22, pn.bedel, 50, 1102, f6(d.o[0]), 60, KL.mavi); yaz(23, 336, 1102, `× (1 ${isr} ${fm})`, 60);
    yaz(24, 50, 1170, '=', 60); yaz(24, 140, 1170, `${f6(d.v[0])} TL/Sm3`, 58, KL.kir); yol(24, E.halka(386, 1150, 282, 44), KL.kir, 5);
    yol(25, E.cizgi(40, 1210, 1040, 1210, 2), '#A4B4C9', 3); yaz(25, 50, 1264, 'En kısa yolu', 52, KL.kir);
    tablo(40, 1284, [350, 730, 816, 1000], 60, 2);
    yaz(32, 50, 1506, `${f6(d.o[0])} × ${crp} =`, 54); yaz(32, 640, 1506, f6(d.v[0]), 58, KL.kir);
    yaz(33, 50, 1556, '✓ yukarıdaki formülle aynı', 44, KL.yesil);
    yaz(34, pn.yeni[0], pn.yeni[1], `→ ${f6(d.v[0])}`, pn.yeni[2], KL.kir); yaz(34, pn.yeni[0] + 320, pn.yeni[1], AD[2], pn.yeni[2] * 0.8, KL.kir);
    return { w: 1080, h: 1580, l, pano: pn.svg };
  }
  const FILM = { ses: 'ses/skb-tufe.mp3', sure: 123, anlatim: ANLATIM, sahne, baslik: (d) => `${d.s.ad} · ${u.ayAd(d.ay)} SKB`, aciklama: (d) => `Beyaz tahtada ${d.s.ad} ${u.ayAd(d.ay)} 1. kademe sistem kullanım bedelinin TÜFE ile hesabı` };
})();
