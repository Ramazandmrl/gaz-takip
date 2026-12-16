/* Gaz Takip Programı - "TÜFE hesaplama" defteri ve beyaz tahta (v42, kullanıcı istedi)
   SKB sayfasının sağ üstündeki kareye tıklayınca açılır: mevzuat ve formül, yanında küçük bir deftere elle hesaplar gibi Denizli'nin en son
   TÜFE ile değerlenen ayı (son hâliyle). "İzle": aynı hesap beyaz tahtaya 30 saniyede yazılarak, sesli anlatılır.
   Rakamların hepsi açıldığı anda programın verisinden gelir; seslendirmede aya özel rakam yoktur, bu yüzden yeni ayda da doğru kalır.

   Mevzuat: "Doğal Gaz Dağıtım Şirketleri İçin Tarife Hesaplama Usul ve Esasları" (EPDK Kurul Kararı 7139, 22.06.2017; RG 01.07.2017 / 30111)
   madde 26, eşitlik 22: SKB z,m = SKB z-1,m × (1 + ΔTÜFE z-1); ΔTÜFE z-1: z-2 ayında gerçekleşen ve z-1 ayında açıklanan değişim.
   Denizli'nin bedelleri: EPDK Kurul Kararı 14544 (30.04.2026), 1 Mayıs 2026'dan itibaren. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, T = GT.tarife, BR = GT.birim;
  const SIRKET = 'Denizli', SES = 'ses/skb-tufe.mp3', SURE = 30;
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
  const mevzuatHtml = () => `<div class="df-mevzuat">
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
    const d = T.defterOrnek(), ic = u.el(`<div class="df">${mevzuatHtml()}<div class="df-sag"><div class="df-arac"></div>${defterHtml(d)}</div></div>`);
    sesHazirla();
    if (d) {
      const arac = ic.querySelector('.df-arac'), izle = u.el(`<button type="button" class="btn ana df-izle"><svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M1 1l10 6-10 6z" fill="currentColor"/></svg>İzle <small>tahtada, ${SURE} sn</small></button>`);
      izle.onclick = () => T.tahta(d);
      arac.append(izle, GT.paylas.buton(() => paylasModeli(d)));
    }
    return u.modal({ baslik: 'TÜFE hesaplama', birim: u.birimRozet('fiyat', 'KDV ve ÖTV hariç'), icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: null }] });
  };

  // =====================================================================
  //  Beyaz tahta: SVG üzerinde harf harf yazılır, kalem ucu yazıyı izler. Saat seslendirmedir; ses yoksa kendi saatiyle yürür
  // =====================================================================
  const NS = 'http://www.w3.org/2000/svg', KL = { ink: '#1e1e1e', kir: '#d7262e', mavi: '#1f5fa6', gri: '#6e6556', yesil: '#2e7d4a' };
  /** Seslendirme cümleleri (altyazı) ve başladıkları saniye */
  const ANLATIM = [
    [0.4, 'Sistem kullanım bedeli nasıl güncellenir?'], [2.8, 'Denizli\'nin son ayına birlikte bakalım.'],
    [5.38, 'Dayanağımız, EPDK\'nın tarife metodolojisi, 26. madde.'],
    [10.2, 'Kural basit: Önceki ayın bedeli, bir artı TÜFE oranıyla çarpılır.'],
    [14.94, 'TÜFE iki ay öncenindir.'], [16.49, 'Çünkü ertesi ay açıklanır, sonraki ay uygulanır.'],
    [19.8, 'İki endeksi böler, oranı buluruz.'], [21.96, 'Sonra birinci kademenin bedelini bu çarpanla çarparız.'],
    [25.51, 'İşte yeni bedel!'], [26.54, 'Aynı oran, altı kademenin hepsine uygulanır.'], [29.5, ''],
  ];
  /** El çizimi çizgiler: noktalar hafifçe oynatılır (her açılışta aynı) */
  function elCizimi() {
    let t = 7;
    const r = (g) => { t = (t * 16807) % 2147483647; return (t / 2147483647 - 0.5) * 2 * g; };
    const cizgi = (x1, y1, x2, y2, g = 3) => `M${(x1 + r(g)).toFixed(1)} ${(y1 + r(g)).toFixed(1)}Q${((x1 + x2) / 2 + r(g * 1.6)).toFixed(1)} ${((y1 + y2) / 2 + r(g * 1.6)).toFixed(1)} ${(x2 + r(g)).toFixed(1)} ${(y2 + r(g)).toFixed(1)}`;
    return {
      cizgi,
      kutu: (x, y, w, h) => [cizgi(x, y, x + w, y), cizgi(x + w, y, x + w, y + h), cizgi(x + w, y + h, x, y + h), cizgi(x, y + h, x, y)].map((s, i) => (i ? s.replace(/^M[^Q]+/, '') : s)).join(' ').replace(/ Q/g, 'Q'),
      ok: (x1, y1, x2, y2) => `${cizgi(x1, y1, x2, y2, 2)}M${x2 - 20} ${y2 - 14}L${x2} ${y2}L${x2 - 20} ${y2 + 14}`,
      dalga: (x1, x2, y) => { const n = 8, a = (x2 - x1) / n; let p = `M${x1} ${y}`; for (let i = 0; i < n; i++) p += `Q${(x1 + a * (i + 0.5)).toFixed(1)} ${y + (i % 2 ? 9 : -9)} ${(x1 + a * (i + 1)).toFixed(1)} ${y}`; return p; },
      halka: (cx, cy, rx, ry) => `M${cx - rx} ${cy + 4}C${cx - rx - 6} ${cy - ry * 1.25} ${cx + rx + 4} ${cy - ry * 1.35} ${cx + rx} ${cy}C${cx + rx - 4} ${cy + ry * 1.3} ${cx - rx + 8} ${cy + ry * 1.4} ${cx - rx + 2} ${cy - 10}`,
    };
  }
  /** Tahtadakiler: { m: hangi cümleyle başlar, y: yazı (ya da [[metin, altSimge?]]), x, yy, b: punto, r: renk, h: hiza } ya da { m, d: yol, r, k: kalınlık } ya da { m, z: [x, y, w, h], r: zemin } */
  function sahne(d, dik) {
    const E = elCizimi(), l = [], yaz = (m, x, yy, y, b, r = KL.ink, h = 'start') => l.push({ m, x, yy, y, b, r, h }), yol = (m, yl, r = KL.ink, k = 4) => l.push({ m, d: yl, r, k }), zemin = (m, x, y, w, h, r) => l.push({ m, z: [x, y, w, h], r });
    const A = u.ayAd(d.ay), F = [['SKB'], ['z,m', 1], [' = SKB'], ['z-1,m', 1], [' × (1 + ΔTÜFE'], ['z-1', 1], [')']];
    const bolme = d.e1 ? `${u.fmt(d.e1, 2)} ÷ ${u.fmt(d.e0, 2)}` : u.ayAd(d.kaynak), orYaz = `TÜFE ${yuzde(d.f)}`, crp = u.fmt(d.carpan, 4);
    const uc = [[u.ayAd(d.kaynak), 'TÜFE ölçülür'], [u.ayAd(d.aciklama), 'TÜİK açıklar'], [A, 'bedele uygulanır']];
    if (!dik) {
      yaz(0, 960, 112, 'SKB nasıl güncellenir?', 88, KL.ink, 'middle'); yol(0, E.dalga(520, 1400, 146), KL.kir, 6);
      yaz(1, 960, 222, `${d.s.ad} · ${A}`, 56, KL.kir, 'middle');
      zemin(2, 80, 268, 560, 232, '#e6eef8'); yol(2, E.kutu(80, 268, 560, 232), KL.mavi); yaz(2, 112, 328, 'Dayanak', 44, KL.mavi); yaz(2, 112, 386, 'EPDK tarife metodolojisi', 42); yaz(2, 112, 438, 'Madde 26, eşitlik 22', 42); yaz(2, 112, 480, 'Kurul Kararı 7139', 32, KL.gri);
      zemin(3, 716, 290, 1124, 108, '#fdeeb4'); yaz(3, 748, 365, 'Yeni SKB = Önceki SKB × (1 + TÜFE)', 60); yaz(3, 748, 462, F, 44, KL.gri);
      [[80, 4], [725, 5], [1370, 5]].forEach(([x, m], i) => { if (i) yol(m, E.ok(x - 165, 610, x - 12, 610), KL.ink, 5); yol(m, E.kutu(x, 545, 470, 130), i === 2 ? KL.kir : KL.ink); yaz(m, x + 235, 600, uc[i][0], 44, i === 2 ? KL.kir : KL.ink, 'middle'); yaz(m, x + 235, 654, uc[i][1], 38, KL.gri, 'middle'); });
      if (d.e1) { yaz(6, 80, 772, `${bolme} = ${crp}`, 54); yaz(6, 1010, 772, `→ ${orYaz}`, 54, KL.kir); } else yaz(6, 80, 772, `${bolme}: ${orYaz}`, 54, KL.kir);
      yaz(7, 80, 872, `1. kademe: ${f6(d.o[0])} × ${crp} =`, 54);
      yaz(8, 1010, 874, `${f6(d.v[0])} TL/Sm3`, 62, KL.kir); yol(8, E.halka(1278, 852, 306, 50), KL.kir, 5);
      d.v.slice(1).forEach((v, j) => { yaz(9, 80 + j * 365, 984, `${j + 2}. ${f6(v)} ✓`, 42, KL.yesil); });
      return { w: 1920, h: 1040, l };
    }
    yaz(0, 540, 98, 'SKB nasıl güncellenir?', 78, KL.ink, 'middle'); yol(0, E.dalga(170, 910, 130), KL.kir, 6);
    yaz(1, 540, 200, `${d.s.ad} · ${A}`, 56, KL.kir, 'middle');
    zemin(2, 50, 240, 980, 190, '#e6eef8'); yol(2, E.kutu(50, 240, 980, 190), KL.mavi); yaz(2, 82, 298, 'Dayanak', 46, KL.mavi); yaz(2, 82, 352, 'EPDK tarife metodolojisi', 46); yaz(2, 82, 406, 'Madde 26, eşitlik 22', 46);
    zemin(3, 50, 466, 980, 158, '#fdeeb4'); yaz(3, 82, 530, 'Yeni SKB =', 56); yaz(3, 82, 600, 'Önceki SKB × (1 + TÜFE)', 56); yaz(3, 82, 686, F, 44, KL.gri);
    [[50, 4], [390, 5], [730, 5]].forEach(([x, m], i) => { if (i) yol(m, E.ok(x - 36, 800, x - 6, 800), KL.ink, 5); yol(m, E.kutu(x, 735, 298, 132), i === 2 ? KL.kir : KL.ink); yaz(m, x + 149, 792, uc[i][0], 40, i === 2 ? KL.kir : KL.ink, 'middle'); yaz(m, x + 149, 846, uc[i][1], 35, KL.gri, 'middle'); });
    if (d.e1) { yaz(6, 60, 955, `${bolme} = ${crp}`, 54); yaz(6, 60, 1022, `→ ${orYaz}`, 54, KL.kir); } else yaz(6, 60, 985, `${bolme}: ${orYaz}`, 54, KL.kir);
    yaz(7, 60, 1112, '1. kademe', 46, KL.gri); yaz(7, 60, 1174, `${f6(d.o[0])} × ${crp} =`, 54);
    yaz(8, 160, 1262, `${f6(d.v[0])} TL/Sm3`, 66, KL.kir); yol(8, E.halka(450, 1240, 336, 52), KL.kir, 5);
    d.v.slice(1).forEach((v, j) => { yaz(9, 60 + (j % 3) * 340, 1366 + Math.floor(j / 3) * 62, `${j + 2}. ${f6(v)}`, 44, KL.yesil); });
    return { w: 1080, h: 1460, l };
  }

  T.tahta = function (d) {
    const dik = window.innerWidth < 700, S = sahne(d, dik), no = 'th' + Math.random().toString(36).slice(2, 7);
    const ic = u.el(`<div class="tahta${dik ? ' dik' : ''}">
      <div class="th-yuzey"><svg viewBox="0 0 ${S.w} ${S.h}" role="img" aria-label="${u.esc(`Beyaz tahtada ${d.s.ad} ${u.ayAd(d.ay)} sistem kullanım bedelinin TÜFE ile hesabı`)}"><defs><pattern id="${no}n" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="1.6" fill="#d9d4c7"/></pattern></defs><rect width="${S.w}" height="${S.h}" fill="#fffdf7"/><rect width="${S.w}" height="${S.h}" fill="url(#${no}n)"/><g class="th-k"></g>
        <g class="th-kalem"><ellipse cx="6" cy="6" rx="9" ry="4" opacity=".1"/><g transform="rotate(40)"><rect x="-9" y="-70" width="18" height="60" rx="3" fill="#f5b942" stroke="#1e1e1e" stroke-width="2"/><polygon points="-9,-10 9,-10 0,4" fill="#f1d9b5" stroke="#1e1e1e" stroke-width="2"/><polygon points="-3,-4 3,-4 0,4"/><rect x="-9" y="-80" width="18" height="12" rx="3" fill="#e57373" stroke="#1e1e1e" stroke-width="2"/></g></g></svg></div>
      <p class="th-alt" aria-live="off"></p>
      <div class="th-arac"><button type="button" class="btn ana" data-th="oynat"></button><input type="range" min="0" max="${SURE}" step="0.1" value="0" aria-label="Anlatımın neresinde"><span class="th-sure"></span><button type="button" class="btn" data-th="ses"></button></div></div>`);
    const kat = ic.querySelector('.th-k'), kalem = ic.querySelector('.th-kalem'), altY = ic.querySelector('.th-alt'), cubuk = ic.querySelector('input'), sure = ic.querySelector('.th-sure'), oynatB = ic.querySelector('[data-th=oynat]'), sesB = ic.querySelector('[data-th=ses]');
    const yeni = (ad, o, ust) => { const n = document.createElementNS(NS, ad); for (const k in o) n.setAttribute(k, o[k]); if (ust) ust.appendChild(n); return n; };
    const ses = new Audio(sesUrl || SES);
    ses.preload = 'auto';
    let kapali = false, calisiyor = false, t = 0, son = 0, sesVar = false, hazir = false, kare = 0;

    // elemanlar; yazılar soldan sağa açılan bir pencereyle, çizgiler uçtan uca çizilir
    const P = S.l.map((o, i) => {
      if (o.z) { const [x, y, w, h] = o.z; return Object.assign(o, { n: yeni('rect', { x, y, width: w, height: h, rx: 6, fill: o.r, opacity: 0 }, kat) }); }
      if (o.d) return Object.assign(o, { n: yeni('path', { d: o.d, fill: 'none', stroke: o.r, 'stroke-width': o.k, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, kat) });
      const c = yeni('clipPath', { id: `${no}${i}` }, kat), pen = yeni('rect', { x: 0, y: o.yy - o.b * 1.1, width: 0, height: o.b * 1.6 }, c), n = yeni('text', { x: o.x, y: o.yy, 'font-size': o.b, fill: o.r, 'text-anchor': o.h, 'clip-path': `url(#${no}${i})` }, kat);
      if (typeof o.y === 'string') n.textContent = o.y; else { let alti = false; for (const [m, as] of o.y) { const ts = yeni('tspan', Object.assign(as ? { dy: o.b * 0.22, 'font-size': o.b * 0.66 } : alti ? { dy: -o.b * 0.22 } : {}), n); ts.textContent = m; alti = !!as; } }
      return Object.assign(o, { n, pen });
    });
    /** Yazı genişlikleri ancak yazı tipi yüklenince bilinir; süreler cümleye sığacak biçimde dağıtılır */
    const olc = () => {
      for (const o of P) {
        if (o.z) { o.s = 0.3; o.uc = () => [o.z[0], o.z[1]]; } else if (o.d) { o.L = o.n.getTotalLength(); o.n.style.strokeDasharray = `${o.L} ${o.L + 20}`; o.s = Math.max(0.35, o.L / 2200); o.uc = (p) => { const q = o.n.getPointAtLength(o.L * p); return [q.x, q.y]; }; } else {
          const k = o.n.getBBox(), harf = o.n.textContent.length; o.kx = k.x - 4; o.kw = k.width + 10; o.pen.setAttribute('x', o.kx);
          o.s = Math.max(0.35, harf * 0.055); o.uc = (p) => [o.kx + o.kw * p, o.yy - o.b * (0.18 + 0.2 * Math.sin(p * harf * 2.6))];
        }
      }
      ANLATIM.forEach(([bas], m) => {
        const g = P.filter((o) => o.m === m); if (!g.length) return;
        const yer = ANLATIM[m + 1][0] - bas - 0.15, top = g.reduce((a, o) => a + o.s + 0.1, 0), k = Math.min(1, yer / top); let z = bas;
        for (const o of g) { o.bas = z; o.son = z + o.s * k; z = o.son + 0.1 * k; }
      });
      hazir = true; cizT(true);
    };
    const cizT = (zorla) => {
      if (!hazir) return;
      let akt = null, onc = null, snr = null;
      for (const o of P) {
        const p = t >= o.son ? 1 : t <= o.bas ? 0 : (t - o.bas) / (o.son - o.bas);
        if (p > 0 && p < 1) akt = [o, p]; else if (p === 1) onc = o; else if (!snr) snr = o;
        if (p === o.p && !zorla) continue;
        o.p = p;
        if (o.z) o.n.setAttribute('opacity', p); else if (o.d) { o.n.style.strokeDashoffset = o.L * (1 - p); o.n.style.visibility = p ? '' : 'hidden'; } else o.pen.setAttribute('width', o.kw * p);
      }
      let y = null;
      if (akt) y = akt[0].uc(akt[1]); else if (onc && snr) { const a = onc.uc(1), b = snr.uc(0), q = Math.min(1, Math.max(0, (t - onc.son) / Math.max(0.01, Math.min(snr.bas - onc.son, 0.5)))); y = snr.bas - onc.son > 0.9 && q >= 1 ? b : [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; } else if (snr) y = snr.uc(0);
      kalem.style.display = y ? '' : 'none';
      if (y) kalem.setAttribute('transform', `translate(${y[0].toFixed(1)} ${y[1].toFixed(1)}) scale(1.35)`);
      let a = ''; for (const [bas, m] of ANLATIM) if (t >= bas) a = m;
      if (altY.textContent !== a) altY.textContent = a;
      cubuk.value = t; sure.textContent = `${Math.min(SURE, Math.floor(t))} / ${SURE} sn`;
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
