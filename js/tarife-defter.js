/* Gaz Takip Programı - "TÜFE hesaplama" defteri ve beyaz tahta (v42; anlatım v43'te yavaşlatıldı, kullanıcı istedi)
   SKB sayfasının sağ üstündeki kareye tıklayınca açılır: mevzuat ve formül, yanında küçük bir deftere elle hesaplar gibi Denizli'nin en son
   TÜFE ile değerlenen ayı (son hâliyle). "İzle": aynı hesap beyaz tahtaya yazılarak, sesli anlatılır (1 dk 48 sn): önce formül, sonra rakamlar, en son kısa yolu (TÜFE tablosu).
   Rakamların hepsi açıldığı anda programın verisinden gelir; seslendirmede aya özel rakam yoktur, bu yüzden yeni ayda da doğru kalır.

   Mevzuat: "Doğal Gaz Dağıtım Şirketleri İçin Tarife Hesaplama Usul ve Esasları" (EPDK Kurul Kararı 7139, 22.06.2017; RG 01.07.2017 / 30111)
   madde 26, eşitlik 22: SKB z,m = SKB z-1,m × (1 + ΔTÜFE z-1); ΔTÜFE z-1: z-2 ayında gerçekleşen ve z-1 ayında açıklanan değişim.
   Denizli'nin bedelleri: EPDK Kurul Kararı 14544 (30.04.2026), 1 Mayıs 2026'dan itibaren. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, T = GT.tarife, BR = GT.birim;
  const SIRKET = 'Denizli', SES = 'ses/skb-tufe.mp3', SURE = 108;
  const METIN = 'https://www.lexpera.com.tr/resmi-gazete/metin/RG801Y2017N30111S7139';
  const f6 = (v) => u.fmt(v, 6), kisaAy = (ay) => u.ayAd(ay).split(' ')[0];
  /** "Kasım'da", "Mart'ta", "Eylül'de" */
  const ayda = (ay) => `${kisaAy(ay)}'${['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'][+ay.slice(5, 7) - 1]}`;

  /** Örnek: şirketin TÜFE ile değerlenen en son ayı. Altı kademede de önceki bedel × (1 + TÜFE) kayıtlı bedeli vermeli */
  T.defterOrnek = function (ad = SIRKET) {
    const s = T.skbSirket(ad);
    if (!s) return null;
    const l = T.skbKayitlar(s);
    for (let i = l.length - 1; i > 0; i--) {
      const x = l[i], o = l[i - 1], f = GT.h.tufeUygulanan(x.ay);
      if (f === null || x.ai !== o.ai || x.ai !== 0 || o.ay !== u.ayKaydir(x.ay, -1)) continue;
      const yeni = o.v.map((v) => u.yuvarla(v * (1 + f), 6));
      if (!yeni.every((v, j) => Math.abs(v - x.v[j]) < 2e-6)) continue;
      const k = GT.h.tufeKaynakAy(x.ay), k0 = u.ayKaydir(k, -1), e = (a) => { const r = GT.h.tufeKayit(a); return r && r.endeks > 0 ? r.endeks : null; }, e1 = e(k), e0 = e(k0);
      // iki endeksin oranı açıklanan orana yuvarlanıyorsa bölme de gösterilir
      const bol = e1 && e0 && Math.abs(u.yuvarla(e1 / e0 - 1, 4) - f) < 5e-7;
      return { s, ay: x.ay, onceki: o.ay, f, carpan: 1 + f, kaynak: k, kaynak0: k0, aciklama: u.ayKaydir(k, 1), e1: bol ? e1 : null, e0: bol ? e0 : null, ar: x.ar, o: o.v, v: x.v };
    }
    return null;
  };
  const yuzde = (f) => (f < 0 ? '−' : '') + u.fmtYuzde(Math.abs(f), 2);

  // =====================================================================
  //  Defter
  // =====================================================================
  const alt = (t) => `<sub>${t}</sub>`;
  const mevzuatHtml = (d) => `<div class="df-mevzuat">
      ${d ? `<h4>${u.esc(d.s.ad)}: mevcut SKB</h4>
      <div class="df-mevcut"><small>${u.ayAd(d.onceki)} · TL/Sm3</small>${d.o.map((v, j) => `<span><i>${j + 1}. kademe</i><b>${f6(v)}</b></span>`).join('')}</div>` : ''}
      <h4>Dayanak</h4>
      <p><b>Madde 26: Sistem kullanım bedellerinin güncellenmesi</b><br>Doğal Gaz Dağıtım Şirketleri İçin Tarife Hesaplama Usul ve Esasları<br><small>EPDK Kurul Kararı 7139, 22.06.2017 · Resmî Gazete 01.07.2017, sayı 30111 · <a href="${METIN}" target="_blank" rel="noopener noreferrer">metni aç ↗</a></small></p>
      <p><b>Denizli'nin bedelleri</b><br>EPDK Kurul Kararı 14544, 30.04.2026<br><small>1 Mayıs 2026'dan itibaren geçerli; sonraki aylar Madde 26'ya göre güncellenir.</small></p>
      <h4>Yöntem</h4>
      <div class="df-formul">SKB${alt('z,m')} = SKB${alt('z-1,m')} × (1 + ΔTÜFE${alt('z-1')})<small>Yeni bedel = önceki ayın bedeli × (1 + TÜFE)</small></div>
      <dl><dt>SKB${alt('z,m')}</dt><dd>m kademesinin yeni aydaki bedeli</dd><dt>SKB${alt('z-1,m')}</dt><dd>aynı kademenin önceki aydaki bedeli</dd><dt>ΔTÜFE${alt('z-1')}</dt><dd>iki ay önce gerçekleşen, önceki ay açıklanan TÜFE değişimi</dd></dl>
      <p class="df-not">Kurul kararlarında (14544 dahil) SKB beş kademedir ve ilki 0 – 100.000 Sm3'tür. Burada bu kademe 1. ve 2. kademe olarak ikiye ayrılır; bedelleri aynıdır.</p>
    </div>`;
  function defterHtml(d) {
    if (!d) return '<div class="defter"><p>Örnek için yeterli kayıt yok.</p></div>';
    const A = u.ayAd(d.ay);
    return `<div class="defter">
      <h4><span>${u.esc(d.s.ad)} · ${A} SKB</span></h4>
      <p><i>1</i> TÜFE oranı <em>${u.ayAd(d.kaynak)} TÜFE'si, ${ayda(d.aciklama)} açıklandı</em></p>
      ${d.e1 ? `<p class="hs">${u.fmt(d.e1, 2)} ÷ ${u.fmt(d.e0, 2)} = ${u.fmt(d.carpan, 4)} → <b>${yuzde(d.f)}</b> <em>${kisaAy(d.kaynak)} ÷ ${kisaAy(d.kaynak0)} endeksi</em></p>` : `<p class="hs"><b>${yuzde(d.f)}</b> <em>TÜİK'in açıkladığı değişim</em></p>`}
      <p><i>2</i> Çarpan</p>
      <p class="hs">1 ${d.f < 0 ? '−' : '+'} ${u.fmt(Math.abs(d.f), 4)} = <b>${u.fmt(d.carpan, 4)}</b></p>
      <p><i>3</i> Önceki ayın bedeli × çarpan <em>TL/Sm3</em></p>
      <table><thead><tr><th>Kademe</th><th class="gz">Sm3 / yıl</th><th>${u.ayAd(d.onceki)}</th><th></th><th>${A}</th><th class="kw">kWh</th></tr></thead><tbody>${d.v.map((v, j) => `<tr><th>${j + 1}.</th><td class="gz ar">${u.esc(T.aralikYazi(d.ar[j]))}</td><td>${f6(d.o[j])}</td><td class="cr">× ${u.fmt(d.carpan, 4)} =</td><td class="yn">${f6(v)}</td><td class="kw">${f6(BR.kwh(v))}</td></tr>`).join('')}</tbody></table>
      <p class="ok">✓ Sonuç, programdaki ${A} bedeliyle aynı.<em>kWh = Sm3 bedeli ÷ ${u.fmt(BR.KATSAYI, 2)}</em></p>
    </div>`;
  }
  const paylasModeli = (d) => ({
    ust: GT.ozet.baslik(), baslik: 'SKB TÜFE hesaplaması', vurgu: `${d.s.ad} · ${u.ayAd(d.ay)}`, alt: 'TL/Sm3 · KDV ve ÖTV hariç', dosya: `skb-tufe-hesaplama-${d.ay}`,
    ozellik: [['Formül', 'Yeni bedel = önceki ayın bedeli × (1 + TÜFE)'], ['TÜFE', `${u.ayAd(d.kaynak)}${d.e1 ? `: ${u.fmt(d.e1, 2)} ÷ ${u.fmt(d.e0, 2)}` : ''} → ${yuzde(d.f)}`], ['Çarpan', u.fmt(d.carpan, 4)]],
    bolumler: [{
      baslik: `${u.ayAd(d.onceki)} bedeli × ${u.fmt(d.carpan, 4)}`,
      kolonlar: [{ ad: 'Kademe' }, { ad: 'Sm3 / yıl', sol: true }, { ad: u.ayAd(d.onceki) }, { ad: 'Çarpan' }, { ad: u.ayAd(d.ay) }, { ad: 'TL/kWh' }],
      satirlar: d.v.map((v, j) => ({ tip: '', h: [`${j + 1}. Kademe`, T.aralikYazi(d.ar[j]), f6(d.o[j]), `× ${u.fmt(d.carpan, 4)}`, { y: f6(v), kalin: true, vurgu: true }, f6(BR.kwh(v))] })),
    }],
    not: 'Dayanak: Doğal Gaz Dağıtım Şirketleri İçin Tarife Hesaplama Usul ve Esasları, madde 26 (EPDK Kurul Kararı 7139) ve EPDK Kurul Kararı 14544.',
  });

  let sesUrl = ''; // telefonda (service worker) ses dosyası parça parça istenince çalmıyor: önceden indirilip bellekten çalınır
  const sesHazirla = () => { if (!sesUrl && /^http/.test(location.protocol)) fetch(SES).then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b) sesUrl = URL.createObjectURL(b); }).catch(() => {}); };

  T.defter = function () {
    const d = T.defterOrnek(), ic = u.el(`<div class="df">${mevzuatHtml(d)}<div class="df-sag"><div class="df-arac"></div>${defterHtml(d)}</div></div>`);
    sesHazirla();
    if (d) {
      const arac = ic.querySelector('.df-arac'), izle = u.el(`<button type="button" class="btn ana df-izle"><svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M1 1l10 6-10 6z" fill="currentColor"/></svg>İzle <small>tahtada, ${Math.floor(SURE / 60)} dk ${SURE % 60} sn</small></button>`);
      izle.onclick = () => T.tahta(d);
      arac.append(izle, GT.paylas.buton(() => paylasModeli(d)));
    }
    return u.modal({ baslik: 'TÜFE hesaplama', birim: u.birimRozet('fiyat', 'KDV ve ÖTV hariç'), icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: null }] });
  };

  // =====================================================================
  //  Beyaz tahta (v43): SVG. Solda (telefonda üstte) basılı "Dayanak" panosu hep açık durur; kalem tahtaya yazar, panodaki simge ve bedel
  //  tahtaya taşınır. Saat seslendirmedir; ses yoksa kendi saatiyle yürür
  // =====================================================================
  const NS = 'http://www.w3.org/2000/svg', KL = { ink: '#1e1e1e', kir: '#d7262e', mavi: '#1f5fa6', gri: '#6e6556', yesil: '#2e7d4a' };
  /** Seslendirme cümleleri (altyazı) ve başladıkları saniye. Ses aya özel rakam söylemez; %1,84 → 1,0184 her ay geçerli bir örnektir */
  const ANLATIM = [
    [0.55, 'Sistem kullanım bedeli her ay nasıl güncellenir?'], [4.49, 'Gelin, adım adım birlikte yazalım.'],
    [7.14, 'Solda dayanağımız duruyor.'], [9.22, 'Denizli\'nin mevcut bedeli.'], [11.69, 'Bu bedelin dayandığı Kurul kararı.'], [14.62, 'Ve hesabın yöntemi.'],
    [17.27, 'Önce yeni bedelin simgesini alıyoruz, tahtaya taşıyoruz.'], [22.47, '"z" harfi hesapladığımız ayı, "m" harfi kademeyi gösterir.'],
    [27.72, 'Yanına eşittir işaretini çiziyoruz.'], [30.9, 'Eşitliğin öbür tarafına eski bedeli yazıyoruz.'], [35.01, '"z-1", bir önceki ay demek.'], [37.86, 'Yani elimizdeki mevcut bedel.'],
    [40.93, 'Şimdi bu bedeli, bir artı TÜFE ile çarpıyoruz.'], [45.86, 'Buradaki 1, bedelin kendisi.'], [48.82, 'TÜFE ise üstüne gelen artış.'], [51.85, 'Formülümüz tamam.'],
    [54.37, 'Şimdi rakamları yerine koyalım.'], [57.28, 'Birinci kademenin mevcut bedelini alıyoruz.'], [60.88, 'Bir artı TÜFE oranıyla çarpıyoruz.'], [64.36, 'Ve yeni bedeli buluyoruz.'],
    [67.53, 'Bunun bir de en kısa yolu var.'], [70.34, 'TÜFE tablosunu açıyoruz.'], [73.48, 'Bedelini hesaplayacağımız ayın satırını buluyoruz.'], [77.36, 'Bu oran, iki ay öncesinin TÜFE\'si.'], [80.39, 'Bir ay önce açıklandı.'],
    [82.6, 'Oranı çarpana çeviriyoruz.'], [85.44, 'Mesela %1,84 ise, çarpan 1,0184.'], [92.34, 'Mevcut bedeli doğrudan bu çarpanla çarpıyoruz.'], [96.83, 'Sonuç, yukarıdaki formülle aynı.'],
    [100.5, 'Aynı çarpanı bütün kademelere uyguluyoruz.'], [104.67, 'Hesap bu kadar.'], [SURE, ''],
  ];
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
  const YENI = [['SKB'], ['z,m', 1]], ESKI = [['SKB'], ['z-1,m', 1]];
  /** TÜFE tablosunun satırları (en yeni üstte): TÜFE ayı, oranı ve uygulandığı ay; örnekteki Eylül 2026 (%1,84) hep bulunur */
  function tufeSatirlari(d, n) {
    let fark = 1; while (fark < 6 && u.ayKaydir(d.kaynak, fark) !== d.ay) fark++;
    const l = Array.from({ length: n }, (_, i) => u.ayKaydir(d.kaynak, -i)), ORNEK = '2026-09';
    if (!l.includes(ORNEK)) l[n - 1] = ORNEK;
    return l.map((k) => ({ k, f: k === d.kaynak ? d.f : GT.h.tufeDegisim(k), ay: u.ayKaydir(k, fark), ornek: k === ORNEK })).filter((x) => x.f !== null && x.f !== undefined);
  }
  /** Basılı pano: Denizli'nin mevcut bedelleri, Kurul kararı, yöntem. → { svg, kut: çerçevelenecek üç bölüm, sim: formüldeki yeni bedel simgesi, bedel: 1. kademe, yeni(j): yeni bedelin yeri } */
  function pano(d, dik) {
    const y = (x, yy, b, m, ek = '') => `<text x="${x}" y="${yy}" font-size="${b}"${ek}>${typeof m === 'string' ? u.esc(m) : tspan(m, b)}</text>`, K = ' font-weight="800"', G = ' fill="#6e6556"', SAG = ' text-anchor="end" font-weight="700"';
    const F1 = YENI.concat([[' =']]), F2 = ESKI.concat([[' × (1 + ΔTÜFE'], ['z-1', 1], [')']]), donem = `${u.ayAd(d.onceki)} · TL/Sm3`;
    if (!dik) return {
      svg: `<rect x="20" y="20" width="568" height="1020" rx="10" fill="#f7f0df" stroke="#cdbf9f" stroke-width="2.5"/>${y(48, 76, 38, 'Dayanak', K)}<path d="M48 92H560" stroke="#d7262e" stroke-width="5"/>
        ${y(48, 146, 31, `${d.s.ad}: mevcut SKB`, K)}${y(48, 182, 24, `Kademe · ${donem}`, G)}${d.o.map((v, j) => y(48, 234 + j * 48, 30, `${j + 1}.`) + y(268, 234 + j * 48, 33, f6(v), SAG)).join('')}
        <path d="M48 506H560" stroke="#cdbf9f" stroke-width="2"/>${y(48, 554, 31, 'Kurul kararı', K)}${y(48, 596, 27, 'EPDK 14544 · 30.04.2026', ' font-weight="700"')}${y(48, 632, 24, '1 Mayıs 2026\'dan itibaren geçerli', G)}
        <path d="M48 664H560" stroke="#cdbf9f" stroke-width="2"/>${y(48, 712, 31, 'Yöntem', K)}${y(48, 748, 24, 'Madde 26 · Kurul Kararı 7139', G)}
        <rect x="46" y="768" width="516" height="128" rx="6" fill="#fffdf7" stroke="#1a1714" stroke-width="2.5"/>${y(64, 818, 34, F1, K)}${y(64, 870, 29, F2, K)}
        ${y(48, 934, 24, [['z', 0], [': hesaplanan ay · ', 0], ['m', 0], [': kademe', 0]], G)}${y(48, 970, 24, 'z-1: bir önceki ay', G)}${y(48, 1006, 24, [['ΔTÜFE'], ['z-1', 1], [': iki ay öncesinin TÜFE\'si']], G)}`,
      kut: [[34, 112, 540, 380], [34, 516, 540, 138], [34, 674, 540, 354]], sim: [64, 818, 34, 118], bedel: [96, 234, 33], yeni: (j) => [292, 236 + j * 48, 43],
    };
    return {
      svg: `<rect x="14" y="14" width="1052" height="446" rx="10" fill="#f7f0df" stroke="#cdbf9f" stroke-width="2.5"/>
        ${y(40, 66, 37, `${d.s.ad}: mevcut SKB`, K)}${y(40, 104, 29, donem, G)}${d.o.map((v, j) => y(40, 160 + j * 52, 34, `${j + 1}.`) + y(270, 160 + j * 52, 37, f6(v), SAG)).join('')}
        <path d="M526 36V440" stroke="#cdbf9f" stroke-width="2"/>${y(552, 66, 37, 'Kurul kararı', K)}${y(552, 110, 33, 'EPDK 14544 · 30.04.2026', ' font-weight="700"')}
        <path d="M552 142H1040" stroke="#cdbf9f" stroke-width="2"/>${y(552, 190, 37, 'Yöntem', K)}${y(712, 190, 29, 'Madde 26', G)}
        <rect x="548" y="208" width="502" height="138" rx="6" fill="#fffdf7" stroke="#1a1714" stroke-width="2.5"/>${y(566, 264, 38, F1, K)}${y(566, 322, 28.5, F2, K)}
        ${y(552, 388, 29, 'z: ay · z-1: önceki ay · m: kademe', G)}${y(552, 430, 29, 'TÜFE: iki ay öncesinin oranı', G)}`,
      kut: [[26, 26, 488, 424], [538, 26, 518, 106], [538, 152, 518, 298]], sim: [566, 264, 38, 130], bedel: [96, 160, 37], yeni: (j) => [290, 162 + j * 52, 44],
    };
  }
  /** Tahtadakiler; m: hangi cümleyle başlar. Yazı { y, x, yy, b, r, h }, çizgi { d, r, k, gec: cümle sonunda silinir }, zemin { z: [x, y, w, h], r }, basılı { svg } (belirir), taşınan { tas: [x, yy, b], x, yy, b, y } */
  function sahne(d, dik) {
    const E = elCizimi(), pn = pano(d, dik), l = [], yaz = (m, x, yy, y, b, r = KL.ink, h = 'start') => l.push({ m, x, yy, y, b, r, h }), yol = (m, yl, r = KL.ink, k = 4, gec = false) => l.push({ m, d: yl, r, k, gec }), zemin = (m, x, y, w, h, r) => l.push({ m, z: [x, y, w, h], r });
    const A = u.ayAd(d.ay), eksi = d.f < 0, fm = u.fmt(Math.abs(d.f), 4), crp = u.fmt(d.carpan, 4), W = (k, b) => EN[k] * b / 100, isr = eksi ? '−' : '+';
    const [sx, sy, sb, sw] = pn.sim, [bx, by, bb] = pn.bedel, kut = (m, i) => yol(m, E.kutu(...pn.kut[i]), KL.kir, 6, true);
    const tasi = (m, tas, x, yy, y, b, r) => l.push({ m, tas, x, yy, y, b, r, h: 'start' });
    /** TÜFE tablosu: TÜFE ayı, oran, hangi ayın bedeli, çarpan (çarpanı kalem yazar) */
    const tablo = (x, y, k, sat, n) => {
      const st = tufeSatirlari(d, n), B = sat * (dik ? 0.56 : 0.5), w = k[4], bas = sat * 0.8, yy = (i) => y + bas + sat * i, t = (xx, yz, m, ek = '', b = B) => `<text x="${xx}" y="${yz}" font-size="${b}"${ek}>${u.esc(m)}</text>`, S2 = ' text-anchor="end"';
      zemin(22, x, yy(0), w, sat, '#fdeeb4');
      l.push({ m: 21, svg: `<rect x="${x}" y="${y}" width="${w}" height="${bas + sat * st.length}" fill="none" stroke="#1a1714" stroke-width="2.5"/><rect x="${x}" y="${y}" width="${w}" height="${bas}" fill="#1a1714"/><g fill="#f5f1e8" font-weight="700">${t(x + 18, y + bas * 0.68, 'TÜFE ayı', '', B * 0.8)}${t(x + k[1], y + bas * 0.68, 'TÜFE', S2, B * 0.8)}${t(x + k[2], y + bas * 0.68, 'Bedelin ayı', '', B * 0.8)}${t(x + w - 18, y + bas * 0.68, 'Çarpan', S2, B * 0.8)}</g>${st.map((q, i) => `${i ? `<path d="M${x} ${yy(i)}H${x + w}" stroke="#cdbf9f" stroke-width="2"/>` : ''}${t(x + 18, yy(i) + sat * 0.68, u.ayAd(q.k))}${t(x + k[1], yy(i) + sat * 0.68, yuzde(q.f), `${S2} font-weight="700"`)}${t(x + k[2], yy(i) + sat * 0.68, u.ayAd(q.ay))}`).join('')}` });
      yol(22, E.kutu(x - 6, yy(0) - 3, w + 12, sat + 6), KL.kir, 5);
      yol(23, E.cizgi(x + 18, yy(0) + sat * 0.86, x + k[1], yy(0) + sat * 0.86, 2), KL.mavi, 5);
      const c = (m, i, r) => yaz(m, x + k[3], yy(i) + sat * 0.72, u.fmt(1 + st[i].f, 4), sat * (dik ? 0.72 : 0.66), r), o = st.findIndex((q) => q.ornek);
      c(25, 0, KL.kir); if (o > 0) { yol(26, E.halka(x + k[1] - B * 1.5, yy(o) + sat * 0.5, B * 1.8, sat * 0.42), KL.mavi, 4, true); c(26, o, KL.mavi); }
      return (i) => yy(i);
    };
    [3, 4, 5].forEach((m, i) => kut(m, i));
    if (!dik) {
      const b = 76, y = 236, x1 = 648, x2 = x1 + W('SKB', b) + W('z', b * AS) + 26, x3 = x2 + W('es', b) + 26, x4 = x3 + W('SKB', b) + W('z1', b * AS) + 22, x5 = x4 + W('carpBir', b), x6 = x5 + W('tufe', b) + W('ust', b * AS) + W('par', b);
      const c1 = (x1 + x2 - 26) / 2, c3 = (x3 + x4 - 22) / 2, cb = x4 + W('carp', b) + W('bir', b) / 2, ct = (x5 + x6) / 2 + 22;
      zemin(15, x1 - 20, y - 80, x6 - x1 + 40, 122, '#fdeeb4');
      yaz(0, 1254, 92, 'SKB her ay nasıl güncellenir?', 66, KL.ink, 'middle'); yol(1, E.dalga(880, 1628, 122), KL.kir, 6);
      yol(6, E.halka(sx + sw / 2, sy - 10, sw / 2 + 16, 30), KL.kir, 5, true); tasi(6, [sx, sy, sb], x1, y, YENI, b, KL.kir);
      yol(7, E.ok(c1, 306, c1, 274), KL.gri, 3); yaz(7, c1, 344, 'yeni bedel', 40, KL.kir, 'middle'); yaz(7, c1, 386, 'z: ay, m: kademe', 33, KL.gri, 'middle');
      yol(8, E.cizgi(x2, y - 36, x2 + W('es', b) + 4, y - 36, 1.5), KL.ink, 7); yol(8, E.cizgi(x2, y - 14, x2 + W('es', b) + 4, y - 14, 1.5), KL.ink, 7);
      yaz(9, x3, y, ESKI, b);
      yol(10, E.ok(c3, 306, c3, 274), KL.gri, 3); yaz(10, c3, 386, 'z-1: önceki ay', 33, KL.gri, 'middle'); yaz(11, c3, 344, 'mevcut bedel', 40, KL.mavi, 'middle');
      yaz(12, x4, y, '× (1 + ', b); yaz(12, x5, y, [['ΔTÜFE'], ['z-1', 1], [')']], b);
      yol(13, E.ok(cb, 306, cb, 274), KL.gri, 3); yaz(13, cb - 14, 344, 'bedelin kendisi', 34, KL.ink, 'middle');
      yol(14, E.ok(ct, 306, ct, 274), KL.gri, 3); yaz(14, ct + 24, 344, 'üstüne gelen artış', 34, KL.ink, 'middle');
      yol(15, E.kutu(x1 - 20, y - 80, x6 - x1 + 40, 122), KL.kir, 6);
      yaz(16, 640, 474, `${d.s.ad} · ${A} · 1. kademe`, 42, KL.gri);
      tasi(17, [bx, by, bb], 640, 552, f6(d.o[0]), 58, KL.mavi); yaz(18, 922, 552, `× (1 ${isr} ${fm})`, 58);
      yaz(19, 1342, 552, '=', 58); yaz(19, 1424, 552, `${f6(d.v[0])} TL/Sm3`, 52, KL.kir); yol(19, E.halka(1644, 533, 250, 46), KL.kir, 5);
      yol(20, E.cizgi(640, 612, 1880, 612, 2), '#b9ae98', 3); yaz(20, 640, 682, 'En kısa yolu', 58, KL.kir);
      const yy = tablo(640, 712, [0, 366, 398, 606, 742], 62, 4);
      yaz(23, 1410, yy(0) + 2, 'iki ay öncesi,', 36, KL.mavi); yaz(24, 1410, yy(0) + 44, 'bir ay önce açıklandı', 36, KL.mavi);
      yaz(27, 1410, 880, `${f6(d.o[0])} × ${crp}`, 49); yaz(27, 1410, 948, `= ${f6(d.v[0])}`, 58, KL.kir);
      yaz(28, 1410, 1018, '✓ formülle aynı', 46, KL.yesil); yol(28, 'M1722 932C1812 938 1896 916 1893 790Q1890 690 1882 590M1871 606L1882 590L1896 604', KL.yesil, 5);
      d.v.forEach((v, j) => { const [x, yz, bz] = pn.yeni(j); yaz(29, x, yz, `→ ${f6(v)}`, bz, KL.kir); });
      return { w: 1920, h: 1060, l, pano: pn.svg };
    }
    const b = 74, y = 646, x1 = 60, x2 = x1 + W('SKB', b) + W('z', b * AS) + 50, x3 = x2 + W('es', b) + 50, x4 = 130, y2 = 816, x5 = x4 + W('carpBir', b), x6 = x5 + W('tufe', b) + W('ust', b * AS) + W('par', b), c1 = (x1 + x2 - 50) / 2, c3 = x3 + (W('SKB', b) + W('z1', b * AS)) / 2, cb = x4 + W('carp', b) + W('bir', b) / 2, ct = (x5 + x6) / 2;
    zemin(15, 34, 574, 1012, 312, '#fdeeb4');
    yaz(0, 540, 528, 'SKB her ay nasıl güncellenir?', 60, KL.ink, 'middle'); yol(1, E.dalga(200, 880, 552), KL.kir, 6);
    yol(6, E.halka(sx + sw / 2, sy - 12, sw / 2 + 18, 34), KL.kir, 6, true); tasi(6, [sx, sy, sb], x1, y, YENI, b, KL.kir);
    yaz(7, c1, 704, 'yeni bedel', 44, KL.kir, 'middle'); yaz(7, c1 + 24, 744, 'z: ay, m: kademe', 37, KL.gri, 'middle');
    yol(8, E.cizgi(x2, y - 36, x2 + 36, y - 36, 1.5), KL.ink, 7); yol(8, E.cizgi(x2, y - 14, x2 + 36, y - 14, 1.5), KL.ink, 7);
    yaz(9, x3, y, ESKI, b); yaz(10, c3, 744, 'z-1: önceki ay', 37, KL.gri, 'middle'); yaz(11, c3, 704, 'mevcut bedel', 44, KL.mavi, 'middle');
    yaz(12, x4, y2, '× (1 + ', b); yaz(12, x5, y2, [['ΔTÜFE'], ['z-1', 1], [')']], b);
    yaz(13, cb - 30, 870, 'bedelin kendisi', 40, KL.ink, 'middle'); yaz(14, ct + 70, 870, 'üstüne gelen artış', 40, KL.ink, 'middle');
    yol(15, E.kutu(34, 574, 1012, 312), KL.kir, 6);
    yaz(16, 50, 934, `${A} · 1. kademe`, 42, KL.gri); tasi(17, [bx, by, bb], 50, 996, f6(d.o[0]), 60, KL.mavi); yaz(18, 336, 996, `× (1 ${isr} ${fm})`, 60);
    yaz(19, 50, 1066, '=', 60); yaz(19, 140, 1066, `${f6(d.v[0])} TL/Sm3`, 58, KL.kir); yol(19, E.halka(386, 1046, 282, 46), KL.kir, 5);
    yol(20, E.cizgi(40, 1104, 1040, 1104, 2), '#b9ae98', 3); yaz(20, 50, 1162, 'En kısa yolu', 54, KL.kir);
    yaz(23, 420, 1162, 'iki ay öncesi,', 38, KL.mavi); yaz(24, 650, 1162, 'bir ay önce açıklandı', 38, KL.gri);
    tablo(40, 1184, [0, 440, 480, 820, 1000], 60, 3);
    yaz(27, 50, 1474, `${f6(d.o[0])} × ${crp} =`, 56); yaz(27, 624, 1474, f6(d.v[0]), 60, KL.kir);
    yaz(28, 50, 1538, '✓ yukarıdaki formülle aynı', 46, KL.yesil);
    d.v.forEach((v, j) => { const [x, yz, bz] = pn.yeni(j); yaz(29, x, yz, f6(v), bz, KL.kir); });
    return { w: 1080, h: 1560, l, pano: pn.svg };
  }

  T.tahta = function (d) {
    const dik = window.innerWidth < 700, S = sahne(d, dik), no = 'th' + Math.random().toString(36).slice(2, 7), dk = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const ic = u.el(`<div class="tahta${dik ? ' dik' : ''}">
      <div class="th-yuzey"><svg viewBox="0 0 ${S.w} ${S.h}" role="img" aria-label="${u.esc(`Beyaz tahtada ${d.s.ad} ${u.ayAd(d.ay)} sistem kullanım bedelinin TÜFE ile hesabı`)}"><defs><pattern id="${no}n" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="1.6" fill="#d9d4c7"/></pattern></defs><rect width="${S.w}" height="${S.h}" fill="#fffdf7"/><rect width="${S.w}" height="${S.h}" fill="url(#${no}n)"/><g class="th-b">${S.pano}</g><g class="th-k"></g>
        <g class="th-kalem"><ellipse cx="6" cy="6" rx="9" ry="4" opacity=".1"/><g transform="rotate(40)"><rect x="-9" y="-70" width="18" height="60" rx="3" fill="#f5b942" stroke="#1e1e1e" stroke-width="2"/><polygon points="-9,-10 9,-10 0,4" fill="#f1d9b5" stroke="#1e1e1e" stroke-width="2"/><polygon points="-3,-4 3,-4 0,4"/><rect x="-9" y="-80" width="18" height="12" rx="3" fill="#e57373" stroke="#1e1e1e" stroke-width="2"/></g></g></svg></div>
      <p class="th-alt" aria-live="off"></p>
      <div class="th-arac"><button type="button" class="btn ana" data-th="oynat"></button><input type="range" min="0" max="${SURE}" step="0.1" value="0" aria-label="Anlatımın neresinde"><span class="th-sure"></span><button type="button" class="btn" data-th="ses"></button></div></div>`);
    const kat = ic.querySelector('.th-k'), kalem = ic.querySelector('.th-kalem'), altY = ic.querySelector('.th-alt'), cubuk = ic.querySelector('input'), sure = ic.querySelector('.th-sure'), oynatB = ic.querySelector('[data-th=oynat]'), sesB = ic.querySelector('[data-th=ses]');
    const yeni = (ad, o, ust) => { const n = document.createElementNS(NS, ad); for (const k in o) n.setAttribute(k, o[k]); if (ust) ust.appendChild(n); return n; };
    const ses = new Audio(sesUrl || SES);
    ses.preload = 'auto';
    let kapali = false, calisiyor = false, t = 0, son = 0, sesVar = false, hazir = false, kare = 0, sira = [];

    // elemanlar; yazılar soldan sağa açılan bir pencereyle, çizgiler uçtan uca çizilir
    const metin = (n, o) => { if (typeof o.y === 'string') n.textContent = o.y; else n.innerHTML = tspan(o.y, o.b); };
    const P = S.l.map((o, i) => {
      if (o.z) { const [x, y, w, h] = o.z; return Object.assign(o, { n: yeni('rect', { x, y, width: w, height: h, rx: 6, fill: o.r, opacity: 0 }, kat) }); }
      if (o.svg) { const n = yeni('g', { class: 'th-b', opacity: 0 }, kat); n.innerHTML = o.svg; return Object.assign(o, { n }); }
      if (o.d) return Object.assign(o, { n: yeni('path', { d: o.d, fill: 'none', stroke: o.r, 'stroke-width': o.k, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, kat) });
      if (o.tas) { const n = yeni('text', { x: 0, y: 0, 'font-size': o.b, fill: o.r }, kat); metin(n, o); return Object.assign(o, { n }); }
      const c = yeni('clipPath', { id: `${no}${i}` }, kat), pen = yeni('rect', { x: 0, y: o.yy - o.b * 1.1, width: 0, height: o.b * 1.6 }, c), n = yeni('text', { x: o.x, y: o.yy, 'font-size': o.b, fill: o.r, 'text-anchor': o.h, 'clip-path': `url(#${no}${i})` }, kat);
      metin(n, o);
      return Object.assign(o, { n, pen });
    });
    /** Taşınan simgenin p anındaki yeri: yumuşak kalkış ve iniş, hafif yay */
    const tasYer = (o, p) => { const q = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p), [x, y, b] = o.tas; return [x + (o.x - x) * q, y + (o.yy - y) * q - Math.sin(Math.PI * q) * 46, (b + (o.b - b) * q) / o.b]; };
    /** Yazı genişlikleri ancak yazı tipi yüklenince bilinir; süreler cümleye yayılır: kısa işler ağırdan alınır, uzunlar sığdırılır */
    const olc = () => {
      for (const o of P) {
        if (o.z) o.s = 0.4; else if (o.svg) o.s = 0.8; else if (o.tas) { const en = o.n.getBBox().width + 8; o.s = 2.4; o.uc = (p) => { const [x, y, k] = tasYer(o, p); return [x + en * k, y - 4]; }; } else if (o.d) { o.L = o.n.getTotalLength(); o.n.style.strokeDasharray = `${o.L} ${o.L + 20}`; o.s = Math.max(0.4, o.L / 1500); o.uc = (p) => { const q = o.n.getPointAtLength(o.L * p); return [q.x, q.y]; }; } else {
          const k = o.n.getBBox(), harf = o.n.textContent.length; o.kx = k.x - 4; o.kw = k.width + 10; o.pen.setAttribute('x', o.kx);
          o.s = Math.max(0.45, harf * 0.085); o.uc = (p) => [o.kx + o.kw * p, o.yy - o.b * (0.18 + 0.2 * Math.sin(p * harf * 2.6))];
        }
      }
      ANLATIM.forEach(([bas], m) => {
        const g = P.filter((o) => o.m === m); if (!g.length) return;
        const snr = ANLATIM[m + 1][0], yer = snr - bas - 0.35, top = g.reduce((a, o) => a + o.s + 0.12, 0), k = Math.min(1.35, yer / top); let z = bas;
        for (const o of g) { o.bas = z; o.son = z + o.s * k; z = o.son + 0.12 * k; if (o.gec) o.sil = o.tas || m === 6 ? o.son + 0.5 : snr - 0.1; }
      });
      sira = P.filter((o) => o.uc).sort((a, b) => a.bas - b.bas);
      hazir = true; cizT(true);
    };
    const cizT = (zorla) => {
      if (!hazir) return;
      for (const o of P) {
        let p = t >= o.son ? 1 : t <= o.bas ? 0 : (t - o.bas) / (o.son - o.bas);
        if (o.sil && t > o.sil) p = -1; // geçici çerçeve silindi
        if (p === o.p && !zorla) continue;
        o.p = p;
        if (o.z || o.svg) o.n.setAttribute('opacity', p); else if (o.d) { o.n.style.strokeDashoffset = o.L * (1 - Math.max(0, p)); o.n.style.visibility = p > 0 ? '' : 'hidden'; } else if (o.tas) { const [x, y, k] = tasYer(o, p); o.n.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})`); o.n.style.visibility = p > 0 ? '' : 'hidden'; } else o.pen.setAttribute('width', o.kw * p);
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
    const pencere = u.modal({ baslik: `${d.s.ad} · ${u.ayAd(d.ay)} SKB`, icerik: ic, genis: true, butonlar: [{ yazi: '← Deftere dön', tip: '', deger: null }] }).then(() => { kapali = true; durdur(); });
    oynat();
    setTimeout(() => oynatB.focus({ preventScroll: true }), 60); // pencere ilk kutuya (kaydırma çubuğu) odaklanmasın
    // yazı tipi gecikirse (en çok 1,5 sn) elde olanla ölçülür
    const yt = document.fonts && document.fonts.load ? document.fonts.load('40px "GT El Yazisi"', 'SKBışğ0123') : Promise.resolve();
    Promise.race([yt, new Promise((r) => setTimeout(r, 1500))]).then(olc, olc);
    return pencere;
  };
})();
