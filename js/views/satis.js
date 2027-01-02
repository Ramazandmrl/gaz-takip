/* Gaz Takip Programı - Botaş Satışları sayfası (v49, kullanıcı istedi)
   Tahakkuk raporlarından şirket kodu bazında: toplam Sm3, Kar Merkezi Sm3, Ana Hesap / SKB Ana Hesap TL, Hesap Sınıfı,
   Tarife Tipi Sm3, 2. Kademe ve Taşıma abone detayı, Belge Tarihi gün toplamları. Veri: js/satis.js
   v50 (kullanıcı istedi): 2004 – Nisan 2017 yıl sonu gaz icmallerinden (yalnız Sm3), yeni yılların düzeninde, ayrı sınıf açmadan; kar merkezi kodlarının yanında SAP'deki adları; ana hesap ve SKB hesapları 1–6. kademe altında.
   v53 (kullanıcı istedi): dönemler takvime göre (3A çeyrek, 6A yarıyıl, 1Y takvim yılı, 3Y bu yıl ve önceki 2 yıl); kapsadığı dönem her tablonun başında; ay ve yıl eklenip çıkarılır.
   v52 (kullanıcı istedi: "yukarısı çok kalabalık"): dönem A (cari ay), 3A, 6A, 1Y, 3Y, 5Y, 10Y, Tüm düğmeleriyle; yıl, ay ve şirket listeleri açılır pencerede, notlar düğmenin altında.
   Renk anlam taşır (kullanıcının renk paletleri): Sm3 = Glacier Blue, TL = Pistachio. Kutuda, sütun başlığında, ölçü düğmesinde aynı. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, X = GT.satis;
  const AY3 = u.AYLAR.map((a) => a.slice(0, 3));
  const SEKME = [['ozet', 'Özet'], ['km', 'Kar Merkezi'], ['hesap', 'Ana Hesap ve SKB'], ['hs', 'Hesap Sınıfı'], ['tt', 'Tarife Tipi'], ['det', '2. Kademe ve Taşıma'], ['gun', 'Günlük']];
  const OLCU = { sm3: ['Sm3', 1], tutar: ['Tutar TL', 2], skb: ['SKB Tutar TL', 3] };
  const BR = { 1: 'Sm3', 2: 'TL', 3: 'TL' };
  const D = () => {
    const d = (GT.app.durum.satis = GT.app.durum.satis || { yil: null, ay: '', sure: 1, ozel: '', grup: '', kod: '', sekme: 'ozet', olcu: 'sm3', tur: '', ara: '', hepsi: false, acik: {}, ustAy: null });
    return d;
  };
  /** Dönem düğmeleri (v53, takvime göre): ay sayısı (0: hepsi), düğmede yazan, ne olduğu.
      A cari ay; 3A tamamlanmış son çeyrek; 6A tamamlanmış son yarıyıl; 1Y cari takvim yılı; 3Y, 5Y, 10Y cari yıl ve önceki yıllar */
  const SURE = [[1, 'A', 'Cari ay'], [3, '3A', 'Çeyrek'], [6, '6A', 'Yarıyıl'], [12, '1Y', 'Takvim yılı'], [36, '3Y', 'Bu yıl ve önceki 2 yıl'], [60, '5Y', 'Bu yıl ve önceki 4 yıl'], [120, '10Y', 'Bu yıl ve önceki 9 yıl'], [0, 'Tüm', 'Bütün yıllar']];
  /** Basılı düğme: ay sayısı, 0 (Tüm) ya da 'ozel' (eklenip çıkarılmış ay ve yıllar) */
  const mod = (d) => (d.ozel ? 'ozel' : !d.yil ? 0 : d.sure > 12 ? d.sure : !d.ay ? 12 : d.sure || 1);
  const iki = (n) => String(n).padStart(2, '0');
  /** yil + ay: dönemin son ayı (çeyrekte 03, 06, 09, 12); ay boşsa takvim yılı; yil boşsa bütün yıllar; ozel doluysa seçilen aylar */
  const donem = (d) => {
    const n = mod(d);
    if (n === 'ozel') return d.ozel; if (n === 0) return ''; if (n === 1) return `${d.yil}-${d.ay}`; if (n === 12) return d.yil;
    if (n > 12) return `${Math.max(+d.yil - n / 12 + 1, +X.uclar()[0].slice(0, 4))}-01..${d.yil}-12`;
    const b = Math.floor((+d.ay - 1) / n) * n + 1;
    return `${d.yil}-${iki(b)}..${d.yil}-${iki(b + n - 1)}`;
  };
  /** Cari ay: üstteki çalışma ayı; o ayın raporu yoksa son raporlu ay */
  const cari = () => (X.aylar(GT.app.ay).length ? GT.app.ay : X.uclar()[1]);
  /** Düğmenin bugünkü dönemi. Çeyrek ve yarıyıl bitmemişse bir öncekine gidilir: Kasım'da 3A → Temmuz – Eylül */
  const bugunku = (n) => {
    const c = cari(), y = c.slice(0, 4), e = Math.floor(+c.slice(5) / n) * n, o = { ozel: '', sure: n || 1 };
    if (!n) return Object.assign(o, { yil: null, ay: '' }); if (n === 1) return Object.assign(o, { yil: y, ay: c.slice(5) }); if (n >= 12) return Object.assign(o, { yil: y, ay: '' });
    return Object.assign(o, e ? { yil: y, ay: iki(e) } : { yil: String(+y - 1), ay: '12' });
  };
  /** Art arda sayılar: [1,2,3,6] → [[1,3],[6,6]] */
  const kosu = (l) => l.reduce((r, x) => { const g = r[r.length - 1]; if (g && g[1] === x - 1) g[1] = x; else r.push([x, x]); return r; }, []);
  const ayYaz = (l, kisa) => kosu(l).map(([b, s]) => (b === s ? (kisa ? AY3 : u.AYLAR)[b - 1] : kisa ? `${AY3[b - 1]}–${AY3[s - 1]}` : `${u.AYLAR[b - 1]} – ${u.AYLAR[s - 1]}`)).join(', ');
  const yilYaz = (l) => kosu(l.map(Number)).map(([b, s]) => (b === s ? b : `${b} – ${s}`)).join(', ');
  /** Seçilmiş aylar, yıllara göre toplu: "Ocak – Kasım 2025 – 2026", "2024 + Ocak – Mart 2026" */
  function ayListe(al) {
    const g = new Map();
    for (const y of [...new Set(al.map((a) => a.slice(0, 4)))]) { const m = al.filter((a) => a.startsWith(y)).map((a) => +a.slice(5)), q = m.length === X.aylar(y).length ? '' : ayYaz(m); if (!g.has(q)) g.set(q, []); g.get(q).push(y); }
    return [...g].map(([m, yl]) => (m ? `${m} ${yilYaz(yl)}` : yilYaz(yl))).join(' + ');
  }
  /** Dönemin adı: { y: "3. çeyrek 2026", k: "Temmuz – Eylül", s: "son rapor: Kasım" (dönem bitmemişse) } */
  function donAd(x) {
    const al = X.aylar(x), son = al[al.length - 1] || '', sonAy = son ? u.AYLAR[+son.slice(5) - 1] : '';
    if (!x) return { y: 'Bütün yıllar', k: `${u.ayAd(al[0])} – ${u.ayAd(son)}`, s: '' };
    if (x.length === 7) return { y: u.ayAd(x), k: x === cari() ? 'cari ay' : '', s: '' };
    if (x.length === 4) return { y: `${x} yılı`, k: 'Ocak – Aralık', s: son && son < `${x}-12` ? `son rapor: ${sonAy}` : '' };
    const r = /^(\d{4})-(\d\d)\.\.(\d{4})-(\d\d)$/.exec(x);
    if (r) {
      const [, y, b, y2, e] = r, n = +e - b + 1, kal = son && son < `${y2}-${e}`;
      if (y === y2) {
        const k = `${u.AYLAR[b - 1]} – ${u.AYLAR[e - 1]}`, s = kal ? `son rapor: ${sonAy}` : '';
        if (n === 3 && e % 3 === 0) return { y: `${e / 3}. çeyrek ${y}`, k, s };
        if (n === 6 && e % 6 === 0) return { y: `${e / 6}. yarıyıl ${y}`, k, s };
        if (b === '01') return { y: `${y} · ${+e} ay itibarıyla`, k, s };
      } else if (b === '01' && e === '12') return { y: `${y} – ${y2}`, k: `${+y2 - y + 1} takvim yılı`, s: kal ? `son rapor: ${u.ayAd(son)}` : '' };
    }
    return { y: ayListe(al), k: `${al.length} ay`, s: '' };
  }
  const donemAd = (x) => { const a = donAd(x); return a.y + (a.k ? ` · ${a.k}` : '') + (a.s ? ` (${a.s})` : ''); };
  /** Karşılaştırma kutusunda kısa ad: "Tem–Eyl 2025", "Oca 21–Kas 23" */
  const kisaAd = (al, kay = 12) => {
    const b = al[0], s = al[al.length - 1], a3 = (a) => AY3[+a.slice(5) - 1], y = b.slice(0, 4);
    if (al.length === 1) return u.ayAd(b);
    if (u.ayFark(b, s) + 1 !== al.length) return `${kay / 12} yıl önceki aynı aylar`;
    if (y !== s.slice(0, 4)) return b.endsWith('-01') && s.endsWith('-12') ? `${y}–${s.slice(0, 4)}` : `${a3(b)} ${b.slice(2, 4)}–${a3(s)} ${s.slice(2, 4)}`;
    return al.length === 12 ? y : `${a3(b)}–${a3(s)} ${y}`;
  };
  const gunYaz = (g) => `${g.slice(8)}.${g.slice(5, 7)}.${g.slice(0, 4)}`;
  /** Seçili şirket kodları: tek şirket, bir grup (Enerya, Büyük Marmara) ya da hepsi; kodlar() o dönemde raporu başlamamış olanları almaz */
  const secili = (d) => (d.kod ? [d.kod] : d.grup ? X.veri().kod.filter((k) => X.sirketGrup(k) === d.grup) : X.veri().kod);
  const kodlar = (d, don = donem(d)) => { if (d.kod) return [d.kod]; const v = X.kodlar(don); return secili(d).filter((k) => v.includes(k)); };
  const ad = (k) => X.sirketAd(k);
  const kaynak = (d) => { const e = X.eksikler(donem(d), kodlar(d)).ic; const ft = X.eksikler(donem(d), kodlar(d)).ft.length; return !e.length ? 'Tahakkuk raporlarından' : e.reduce((s, x) => s + x[1].length, 0) === X.aylar(donem(d)).reduce((s, a) => s + kodlar(d).filter((k) => X.veri().ay[a][k]).length, 0) ? 'Yıl sonu gaz icmallerinden' + (ft ? ' ve fatura listelerinden' : '') : ft ? 'Tahakkuk raporlarından, gaz icmallerinden ve fatura listelerinden' : 'Tahakkuk raporlarından ve gaz icmallerinden'; };
  const top4 = (m) => { const t = [0, 0, 0, 0]; for (const v of m.values()) v.forEach((x, i) => { t[i] += x; }); return t; };
  const ekle4 = (a, b) => b.forEach((x, i) => { a[i] += x; });
  /** Sütun başlığındaki dipnot: (1) kaynağı yalnız Sm3 veren ay var, (2) SKB payı hesaplanan ay var, (3) eski icmalden gelen ay var.
      Açıklaması uyarilar() içinde */
  const dip = (don, kl, sh = true) => { const e = X.eksikler(don, kl); return (e.oz.length ? '(1)' : '') + (sh && e.sh.length ? '(2)' : '') + (e.ic.length ? '(3)' : ''); };

  // ---------------------------------------------------------------------
  //  Tablo tanımı: { baslik, alt, kol: [{ ad, b: birim, sol, alt }], sat: [{ tip, h: [sayı | yazı | { y, k }], tik, ac }], not }
  //  Aynı tanımdan ekran tablosu, paylaşım modeli ve Excel sayfası üretilir (üçünde de aynı rakamlar)
  // ---------------------------------------------------------------------
  const yaz = (c) => (typeof c === 'number' ? (Math.abs(c) < 0.005 ? '–' : u.fmt(c, 2)) : c && typeof c === 'object' ? c.y : c === null || c === undefined ? '' : String(c));
  /** Rakamda kuruş hanesi soluk: binlik noktalar ve tam kısım önde kalsın */
  const kurus = (y) => u.esc(y).replace(/,(\d\d)$/, '<span class="kr">,$1</span>');
  const olcuSinif = (b) => (b === 'Sm3' ? 'o-sm3' : b === 'TL' ? 'o-tl' : '');
  function tablo(t, o = {}) {
    const el = u.el(`<div class="bs-sar${o.sinif ? ' ' + o.sinif : ''}"><table class="bs-t${t.kol.length > 11 ? ' sik' : ''}"><thead><tr>${t.kol.map((k) => `<th scope="col" class="${k.sol ? 'sol' : olcuSinif(k.b)}${k.yan ? ' bs-sut' : ''}">${k.renk ? `<i class="bs-nk" style="background:${k.renk}"></i>` : ''}${u.esc(k.ad)}${k.dip ? `<sup class="bs-dip">${k.dip}</sup>` : ''}${k.alt ? `<span class="kd">${u.esc(k.alt)}</span>` : ''}${k.b ? `<small>${k.b}</small>` : ''}</th>`).join('')}</tr></thead><tbody></tbody></table></div>`);
    const tb = el.querySelector('tbody');
    tb.innerHTML = t.sat.map((s, i) => `<tr${s.tip || s.tik ? ` class="${[s.tip, s.tik ? 'tik' : '', s.sec ? 'secili' : ''].filter(Boolean).join(' ')}"` : ''}${s.tik ? ` data-i="${i}" tabindex="0" role="button"${s.ac !== undefined ? ` aria-expanded="${!!s.ac}"` : ''}` : ''}>${s.h.map((c, j) => {
      const sol = t.kol[j].sol, kucuk = c && typeof c === 'object' && c.k ? `<span class="kd">${u.esc(c.k)}</span>` : '';
      const nk = c && typeof c === 'object' && c.renk ? `<i class="bs-nk" style="background:${c.renk}"></i>` : '';
      const ok = j === 0 && s.ac !== undefined ? `<span class="bs-ok" aria-hidden="true">${s.ac ? '▾' : '▸'}</span>` : '';
      const y = yaz(c);
      return `<${j ? 'td' : 'th scope="row"'} class="${sol ? 'sol' : ''}${y === '–' ? ' yok' : ''}">${ok}${nk}${typeof c === 'number' ? kurus(y) : u.esc(y)}${kucuk}</${j ? 'td' : 'th'}>`;
    }).join('')}</tr>`).join('');
    const tikla = (e) => { const r = e.target.closest('tr[data-i]'); if (r) t.sat[+r.dataset.i].tik(); };
    tb.addEventListener('click', tikla);
    tb.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tikla(e); } });
    return el;
  }
  const TIP = { toplam: 'toplam', ara: 'grup', grup: 'grup', alt: 'alt' };
  const bolum = (t, sinir) => ({
    baslik: t.baslik,
    kolonlar: t.kol.map((k) => ({ ad: k.ad + (k.dip ? ' ' + k.dip : ''), alt: [k.alt, k.b].filter(Boolean).join(' · '), sol: !!k.sol })),
    satirlar: (sinir && t.sat.length > sinir ? t.sat.slice(0, sinir).concat(t.sat.filter((s, i) => i >= sinir && s.tip === 'toplam')) : t.sat)
      .map((s) => ({ tip: TIP[s.tip] || '', h: s.h.map((c) => (c && typeof c === 'object' ? c.y + (c.k ? ' · ' + c.k : '') : yaz(c))) })),
  });
  /** Excel sayfası: rakamlar sayı olarak yazılır (biçim ekranda görünenle aynı) */
  const xlSayfa = (t, ust, not) => ({
    ad: (t.xl || t.baslik).slice(0, 31),
    satirlar: [[{ v: t.baslik, s: 'kalin' }], [ust], not ? [not] : [], t.kol.map((k) => k.ad + (k.dip ? ` ${k.dip}` : '') + (k.alt ? ` ${k.alt}` : '') + (k.b ? ` (${k.b})` : ''))].concat(t.sat.map((s) => {
      const kalin = s.tip === 'toplam' || s.tip === 'grup' || s.tip === 'ara';
      return s.h.map((c) => (typeof c === 'number' ? { v: Math.round(c * 100) / 100, s: kalin ? 'kalinSayi' : 'sayi' } : { v: c && typeof c === 'object' ? c.y + (c.k ? ' · ' + c.k : '') : c || '', s: kalin ? 'kalin' : undefined }));
    })),
    baslikSatiri: 3,
    genislik: t.kol.map((k, j) => (k.sol ? (j === 0 ? 34 : 24) : 19)),
  });

  // ---------------------------------------------------------------------
  //  Tablolar
  // ---------------------------------------------------------------------
  const sirketHucre = (k) => ({ y: k, k: ad(k), renk: X.sirketRenk(k) });
  /** Sm3 sütunları: dört tarife tipi; eski raporlardaki ötekiler (boş, EKMEK ÜRETİCİLERİ…) birden çoksa tek "Diğer" sütununda.
      Tarife Tipi sekmesinde hepsi ayrı satırdır. Yalova ve Çorlu'da hiç olmayan tip (Taşıma) sütun açmaz */
  const tarifeler = (g, d) => {
    const ana = X.TARIFE.filter((t) => g.has(t) || !d.kod || !X.marmara(d.kod)), bas = [...g.keys()].filter((t) => !X.TARIFE.includes(t));
    return ana.map((t) => ({ ad: X.tarifeAd(t), l: [t] })).concat(bas.length ? [{ ad: bas.length > 1 ? 'Diğer' : X.tarifeAd(bas[0]), l: bas }] : []);
  };
  /** Dönemin bütün aylarında kaynak yalnız Sm3 veriyor (Yalova, Çorlu) */
  const yalnizSm3 = (d) => X.yalnizSm3(donem(d), kodlar(d));

  /** Özet: şirket kodu başına toplam Sm3, tarife tipleri ve TL */
  function ozetTablo(d) {
    const g = X.grup(donem(d), kodlar(d), 'tt'), tl = tarifeler(g, d);
    // toplam ve TL şirket toplamından: eski aylarda (fatura listesi) TL tarife tiplerine bölünmüş değil, yalnız toplamda var
    const al = (k) => { const t = X.toplam(donem(d), [k]), tt = tl.map((x) => x.l.reduce((s, q) => s + ((g.get(q) || new Map()).get(k) || [0, 0, 0, 0])[1], 0)); return [t[1], ...tt, t[2], t[3], t[2] + t[3]]; };
    const l = kodlar(d).map((k) => ({ k, h: al(k) }));
    const topla = (m) => m.reduce((a, x) => (x.h.forEach((v, i) => { a[i] = (a[i] || 0) + v; }), a), []), top = topla(l);
    const gr = X.gruplar().map((a) => [a, l.filter((x) => X.sirketGrup(x.k) === a)]).filter((x) => x[1].length);
    return {
      baslik: 'Şirketlere göre toplam', xl: 'Özet',
      kol: [{ ad: 'Şirket kodu', sol: true }, { ad: 'Toplam', b: 'Sm3' }, ...tl.map((t) => ({ ad: t.ad, b: 'Sm3' })), { ad: 'Tutar', b: 'TL', dip: dip(donem(d), kodlar(d)) }, { ad: 'SKB Tutar', b: 'TL', dip: dip(donem(d), kodlar(d)) }, { ad: 'Tutar + SKB', b: 'TL', dip: dip(donem(d), kodlar(d), false) }],
      sat: gr.flatMap(([a, m]) => m.map((x) => ({ h: [sirketHucre(x.k), ...x.h], tik: d.kod ? undefined : () => sec({ kod: x.k }) })).concat(gr.length > 1 ? [{ tip: 'ara', h: [a, ...topla(m)], tik: () => sec({ grup: a }) }] : [])).concat(d.kod ? [] : [{ tip: 'toplam', h: ['Toplam', ...top] }]),
    };
  }
  /** Zaman: en yeni üstte. Tek ayda o yılın bütün ayları; çeyrek ve yarıyılda yıl başından o döneme kadarki çeyrekler (yarıyıllar) ve "9 ay toplamı";
      tek yılda aylar; birden çok yılda yıllar (aylar açılır). Tümü seçiliyken şirketler yan yana, tek şirkette tarife tipleri ve TL */
  function zamanTablo(d) {
    const don = donem(d), n = mod(d), cy = n === 3 || n === 6, zd = n === 1 ? d.yil : cy ? `${d.yil}-01..${don.slice(-7)}` : don;
    const tek = !!d.kod, dar = tek || !!d.grup, k = kodlar(d, zd), tum = X.aylar(zd, dar ? k : undefined), oi = OLCU[d.olcu][1], dn = (x) => dip(zd, x);
    const tl = tek ? tarifeler(X.grup(zd, k, 'tt'), d) : [];
    const satir = (don2) => {
      if (!tek) { const h = k.map((x) => X.toplam(don2, [x])[oi]); return [h.reduce((a, b) => a + b, 0), ...h]; }
      const g = X.grup(don2, k, 'tt'), t = X.toplam(don2, k);
      return [t[1], ...tl.map((x) => x.l.reduce((s, q) => s + (g.get(q) ? top4(g.get(q))[1] : 0), 0)), t[2], t[3]];
    };
    const ayAd = (a) => { const y = X.eksikler(a, k).yarim[0]; return { y: u.ayAd(a), k: y ? `${+y[1].slice(8)} ${AY3[+y[1].slice(5, 7) - 1]}'a kadar` : '' }; };
    const aylari = (al) => ayYaz(al.map((a) => +a.slice(5)), true), yl = [...new Set(tum.map((a) => a.slice(0, 4)))].reverse();
    const sat = [], aySat = (a) => sat.push({ tip: 'alt', sec: a === don, h: [ayAd(a), ...satir(a)], tik: () => sec({ ozel: '', yil: a.slice(0, 4), ay: a.slice(5), sure: 1 }) });
    /** Açılır başlık satırı: yalnız dönemin içinde kalan ayları toplar */
    const bas = (an, ilk, y, al, o = {}) => {
      const acik = d.acik[an] === undefined ? ilk : !!d.acik[an];
      sat.push(Object.assign({ tip: 'grup', h: [y, ...satir(X.sikistir(al))], ac: acik, tik: () => { d.acik[an] = !acik; GT.app.ciz(); } }, o));
      if (acik) al.slice().reverse().forEach(aySat);
    };
    const parca = cy ? [...new Set(tum.map((a) => Math.ceil(+a.slice(5) / n)))].reverse() : [];
    let baslik = 'Aylara göre';
    if (parca.length > 1) {
      baslik = n === 3 ? 'Çeyreklere göre' : 'Yarıyıllara göre';
      for (const p of parca) { const al = tum.filter((a) => Math.ceil(+a.slice(5) / n) === p), bu = p === Math.ceil(+d.ay / n); bas(`c${n}${d.yil}${p}`, bu, { y: `${p}. ${n === 3 ? 'çeyrek' : 'yarıyıl'}`, k: aylari(al) }, al, { sec: bu }); }
      sat.push({ tip: 'toplam', h: [`${tum.length} ay toplamı`, ...satir(zd)] });
    } else if (yl.length < 2) { sat.push({ tip: 'grup', h: [zd.length === 4 ? `${zd} toplamı` : `${tum.length} ay toplamı`, ...satir(zd)] }); tum.slice().reverse().forEach(aySat); } else {
      baslik = 'Yıllara ve aylara göre';
      for (const y of yl) { const al = tum.filter((a) => a.startsWith(y)); bas('z' + y, false, al.length < 12 ? { y, k: aylari(al) } : y, al); }
      sat.push({ tip: 'toplam', h: ['Toplam', ...satir(zd)] });
    }
    const tr = { ad: 'Toplam', b: tek ? 'Sm3' : BR[oi], dip: !tek && oi > 1 ? dn(k) : '' };
    return {
      baslik, don: zd, xl: 'Aylara göre', olculu: !tek,
      alt: tek ? '' : OLCU[d.olcu][0],
      kol: [{ ad: 'Dönem', sol: true }, tr, ...(tek ? tl.map((t) => ({ ad: t.ad, b: 'Sm3' })).concat([{ ad: 'Tutar', b: 'TL', dip: dn(k) }, { ad: 'SKB Tutar', b: 'TL', dip: dn(k) }]) : k.map((x) => ({ ad: x, alt: ad(x), b: BR[oi], yan: true, renk: X.sirketRenk(x), dip: oi > 1 ? dn([x]) : '' })))],
      sat,
    };
  }
  /** Bir sütunun toplamları. Tümü: şirketler yan yana (tek ölçü); tek şirket: Sm3, Tutar, SKB yan yana */
  function grupTablo(d, alan, o) {
    const k = kodlar(d), tek = !!d.kod, g = X.grup(donem(d), k, alan), oi = o.oi || OLCU[d.olcu][1];
    let l = [...g].map(([a, m]) => ({ a, m, t: top4(m) }));
    if (o.ayikla) l = l.filter((x) => o.ayikla(x));
    l.sort(o.sira || ((x, y) => y.t[oi] - x.t[oi] || y.t[1] - x.t[1]));
    // hesap tablolarında kaynağı yalnız Sm3 olan ay hiç yok; ötekilerde yalnız TL'si yok
    const dn = (i, kl) => (i > 1 || o.oi ? dip(donem(d), kl, i > 1) : '');
    const et = (a) => ({ y: (o.ad ? o.ad(a) : a) || '(boş)', k: o.alt ? o.alt(a) : '' });
    if (tek) {
      const ol = o.tekOlcu || [1, 2, 3], top = ol.map((i) => l.reduce((s, x) => s + x.t[i], 0));
      return {
        baslik: o.baslik, xl: o.xl,
        kol: [{ ad: o.kolon, sol: true }, ...ol.map((i) => ({ ad: i === 1 ? 'Miktar' : i === 2 ? 'Tutar' : 'SKB Tutar', b: BR[i], dip: dn(i, k) }))],
        sat: l.map((x) => ({ h: [et(x.a), ...ol.map((i) => x.t[i])] })).concat([{ tip: 'toplam', h: ['Toplam', ...top] }]),
      };
    }
    const sut = k.map((x) => l.reduce((s, y) => s + ((y.m.get(x) || [0, 0, 0, 0])[oi]), 0));
    return {
      baslik: o.baslik, xl: o.xl, alt: o.oi ? '' : OLCU[d.olcu][0], olculu: !o.oi,
      kol: [{ ad: o.kolon, sol: true }, { ad: 'Toplam', b: BR[oi], dip: dn(oi, k) }, ...k.map((x) => ({ ad: x, alt: ad(x), b: BR[oi], yan: true, renk: X.sirketRenk(x), dip: dn(oi, [x]) }))],
      sat: l.map((x) => ({ h: [et(x.a), x.t[oi], ...k.map((q) => (x.m.get(q) || [0, 0, 0, 0])[oi])] })).concat([{ tip: 'toplam', h: ['Toplam', sut.reduce((a, b) => a + b, 0), ...sut] }]),
    };
  }
  const tarifeTablo = (d) => grupTablo(d, 'tt', { baslik: 'Tarife tipine göre', xl: 'Tarife Tipi', kolon: 'Tarife tipi', ad: X.tarifeAd, alt: (a) => (X.tarifeAd(a) === a ? '' : a), sira: (x, y) => ((X.TARIFE.indexOf(x.a) + 9) % 9) - ((X.TARIFE.indexOf(y.a) + 9) % 9) });
  const sinifTablo = (d) => grupTablo(d, 'hs', { baslik: 'Hesap sınıfına göre', xl: 'Hesap Sınıfı', kolon: 'Hesap sınıfı', ad: (a) => X.sinifAd(a) || '(hesap sınıfı yazılmamış)' });
  const hesapSira = (x, y) => (x.a || 'z').localeCompare(y.a || 'z');
  /** Hesaplar EPDK kademesine göre 1–6 başlığı altında; başlık satırı o kademenin toplamı */
  function kademeli(t) {
    const g = new Map(), son = t.sat[t.sat.length - 1];
    for (const s of t.sat.slice(0, -1)) { const n = X.hesapKademe(s.h[0].y); if (!g.has(n)) g.set(n, []); g.get(n).push(s); }
    t.sat = [...g].sort((a, b) => a[0] - b[0]).flatMap(([n, l]) => [{ tip: 'grup', h: [n ? `${n}. Kademe` : 'Kademesiz', ...son.h.slice(1).map((_, i) => l.reduce((x, s) => x + s.h[i + 1], 0))] }, ...l.map((s) => ({ tip: 'alt', h: s.h }))]).concat([son]);
    return t;
  }
  const anaTablo = (d) => kademeli(grupTablo(d, 'ah', { baslik: 'Ana Hesap', xl: 'Ana Hesap', kolon: 'Kademe / ana hesap', alt: X.hesapTur, oi: 2, tekOlcu: [1, 2], sira: hesapSira }));
  const skbTablo = (d) => kademeli(grupTablo(d, 'sah', { baslik: 'SKB Ana Hesap', xl: 'SKB Ana Hesap', kolon: 'Kademe / SKB ana hesap', alt: X.hesapTur, oi: 3, tekOlcu: [1, 3], sira: hesapSira, ayikla: (x) => !!x.a }));
  /** Kar merkezi: her şirketin kendi kar merkezleri; şirket başlığı altında */
  function kmTablo(d, kod) {
    const g = X.grup(donem(d), [kod], 'km'), l = [...g].map(([a, m]) => ({ a, t: top4(m) })).sort((x, y) => y.t[1] - x.t[1]);
    const t = [0, 0, 0, 0]; l.forEach((x) => ekle4(t, x.t));
    return {
      baslik: `${kod} ${ad(kod)} · kar merkezleri`, xl: 'Kar Merkezi', kod,
      kol: [{ ad: 'Kar merkezi', sol: true }, { ad: 'Miktar', b: 'Sm3' }, { ad: 'Tutar', b: 'TL', dip: dip(donem(d), [kod]) }, { ad: 'SKB Tutar', b: 'TL', dip: dip(donem(d), [kod]) }],
      sat: l.map((x) => ({ h: [X.kmAd(x.a), x.t[1], x.t[2], x.t[3]] })).concat([{ tip: 'toplam', h: ['Toplam', t[1], t[2], t[3]] }]),
    };
  }
  function kmHepsi(d) {
    const sat = []; const g = [0, 0, 0];
    for (const k of kodlar(d)) { if (!X.aylar(donem(d), [k]).length) continue; const t = kmTablo(d, k), tp = t.sat[t.sat.length - 1].h.slice(1); sat.push({ tip: 'grup', h: [{ y: k, k: ad(k) }, ...tp] }, ...t.sat.slice(0, -1).map((s) => ({ tip: 'alt', h: s.h }))); tp.forEach((v, i) => { g[i] += v; }); }
    if (!d.kod) sat.push({ tip: 'toplam', h: ['Toplam', ...g] });
    return { baslik: 'Kar merkezine göre', xl: 'Kar Merkezi', kol: [{ ad: 'Şirket / kar merkezi', sol: true }, { ad: 'Miktar', b: 'Sm3' }, { ad: 'Tutar', b: 'TL', dip: dip(donem(d), kodlar(d)) }, { ad: 'SKB Tutar', b: 'TL', dip: dip(donem(d), kodlar(d)) }], sat };
  }
  /** 2. Kademe ve Taşıma: sözleşme hesabı, ad soyad */
  function detTablo(d) {
    let l = X.aboneler(donem(d), kodlar(d));
    const say = { '': l.length }; l.forEach((x) => { say[x.tt] = (say[x.tt] || 0) + 1; });
    if (d.tur) l = l.filter((x) => x.tt === d.tur);
    const q = d.ara.trim().toLocaleLowerCase('tr');
    if (q) l = l.filter((x) => `${x.soz} ${x.ad} ${x.hs} ${x.km.y} ${x.km.k} ${ad(x.kod)}`.toLocaleLowerCase('tr').includes(q));
    const uzun = donem(d).length !== 7, tp = l.reduce((a, x) => [a[0] + x.s, a[1] + x.t, a[2] + x.b], [0, 0, 0]);
    return {
      say, adet: l.length, baslik: '2. Kademe ve Taşıma detayı', xl: '2. Kademe ve Taşıma',
      kol: [{ ad: 'Sözleşme hesabı', sol: true }, { ad: 'Ad Soyad', sol: true }, { ad: 'Tarife tipi', sol: true }, ...(d.kod ? [] : [{ ad: 'Şirket', sol: true }]), { ad: 'Hesap sınıfı', sol: true }, { ad: 'Kar merkezi', sol: true }, ...(uzun ? [{ ad: 'Ay' }] : []), { ad: 'Miktar', b: 'Sm3', dip: dip(donem(d), kodlar(d), false) }, { ad: 'Tutar', b: 'TL', dip: dip(donem(d), kodlar(d)) }, { ad: 'SKB Tutar', b: 'TL', dip: dip(donem(d), kodlar(d)) }],
      sat: [{ tip: 'toplam', h: [`${u.fmt0(l.length)} sözleşme`, '', '', ...(d.kod ? [] : ['']), '', '', ...(uzun ? [''] : []), ...tp] }].concat(l.map((x) => ({ h: [x.soz, x.ad, X.tarifeAd(x.tt), ...(d.kod ? [] : [{ y: x.kod, k: ad(x.kod) }]), x.hs || '(boş)', x.km, ...(uzun ? [String(x.ay)] : []), x.s, x.t, x.b] }))),
    };
  }
  /** Belge tarihine göre gün toplamları; uzun dönemde aylar açılır */
  function gunTablo(d) {
    const k = kodlar(d), tek = !!d.kod, g = X.gunler(donem(d), k), gl = [...g.keys()].sort().reverse(), oi = OLCU[d.olcu][1], dn = (kl, tl2) => dip(donem(d), kl, tl2);
    const tl = tek ? tarifeler(X.grup(donem(d), k, 'tt'), d) : [];
    const al = (x) => { const m = g.get(x); if (tek) { const q = m.get(d.kod) || { t: [0, 0, 0, 0], tt: {} }; return [q.t[1], ...tl.map((t) => t.l.reduce((s, y) => s + (q.tt[y] || 0), 0)), q.t[2], q.t[3]]; } const h = k.map((c) => (m.get(c) ? m.get(c).t[oi] : 0)); return [h.reduce((a, b) => a + b, 0), ...h]; };
    const topla = (l) => l.map(al).reduce((a, h) => (h.forEach((v, i) => { a[i] = (a[i] || 0) + v; }), a), []);
    const gunAd = (x) => ({ y: gunYaz(x), k: new Date(x + 'T12:00:00').toLocaleDateString('tr', { weekday: 'long' }) });
    const sat = [], aylar = [...new Set(gl.map((x) => x.slice(0, 7)))], tekAy = donem(d).length === 7;
    for (const a of aylar) {
      const l = gl.filter((x) => x.startsWith(a)), acik = tekAy || !!d.acik['g' + a];
      if (!tekAy) sat.push({ tip: 'grup', ac: acik, tik: () => { d.acik['g' + a] = !acik; GT.app.ciz(); }, h: [{ y: u.ayAd(a), k: `${l.length} gün` }, ...topla(l)] });
      if (acik) l.forEach((x) => sat.push({ tip: tekAy ? '' : 'alt', h: [gunAd(x), ...al(x)] }));
    }
    sat.push({ tip: 'toplam', h: ['Toplam', ...topla(gl)] });
    return {
      baslik: 'Belge tarihine göre gün toplamları', xl: 'Günlük', olculu: !tek, alt: tek ? '' : OLCU[d.olcu][0],
      kol: [{ ad: 'Belge tarihi', sol: true }, { ad: 'Toplam', b: tek ? 'Sm3' : BR[oi], dip: dn(k, !tek && oi > 1) }, ...(tek ? tl.map((t) => ({ ad: t.ad, b: 'Sm3', dip: dn(k, false) })).concat([{ ad: 'Tutar', b: 'TL', dip: dn(k, true) }, { ad: 'SKB Tutar', b: 'TL', dip: dn(k, true) }]) : k.map((x) => ({ ad: x, alt: ad(x), b: BR[oi], yan: true, renk: X.sirketRenk(x), dip: dn([x], oi > 1) })))],
      sat,
    };
  }

  // ---------------------------------------------------------------------
  //  Ekran
  // ---------------------------------------------------------------------
  function sec(x, odak) {
    Object.assign(D(), x); if ('kod' in x || 'grup' in x || 'yil' in x || 'ay' in x) D().hepsi = false;
    GT.app.ciz();
    const o = odak && document.querySelector('.bs-secim ' + odak); if (o && !o.disabled) o.focus({ preventScroll: true });
  }
  const kapsam = (d, don = donem(d)) => `${donemAd(don)} · ${d.kod ? `${d.kod} ${ad(d.kod)}` : d.grup ? `${d.grup} şirketleri` : 'bütün şirket kodları'}`;
  const dosyaDon = (d) => { const x = donem(d); return x.includes(',') ? `ozel-${X.aylar(x).length}-ay` : x.replace('..', '_'); };
  const dosyaEk = (d) => (d.kod ? '-' + d.kod : d.grup ? '-' + d.grup.replace(/\s+/g, '-').replace(/ü/g, 'u').replace(/Ü/g, 'U').replace(/ı/g, 'i').replace(/ş/g, 's') : '');
  const model = (d, l, baslik, sinir) => ({ ust: GT.ozet.baslik(), baslik, vurgu: kapsam(d, l[0].don), alt: l.length === 1 && l[0].alt ? l[0].alt : kaynak(d), bolumler: l.map((t) => bolum(t, sinir)), not: uyariYazi(d), dosya: `botas-satis-${dosyaDon(d) || 'tum'}${dosyaEk(d)}` });
  const doluMu = (t) => t.sat.some((s) => s.tip !== 'toplam');
  /** Kart: başlık + (ölçü seçimi) + Paylaş + tablo */
  function kart(d, t, o = {}) {
    const k = u.el(`<section class="kart bs-kart${o.sinif ? ' ' + o.sinif : ''}"><div class="bs-bas"><div><h3>${o.renk ? `<i class="bs-nk" style="background:${o.renk}"></i>` : ''}${u.esc(t.baslik)}</h3><p class="bs-dn">${u.esc(donemAd(t.don === undefined ? donem(d) : t.don))}</p></div>${t.olculu ? `<div class="bs-olcu" role="group" aria-label="Gösterilen rakam">${Object.entries(OLCU).map(([x, [a]]) => `<button type="button" class="${x === 'sm3' ? 'o-sm3' : 'o-tl'}" data-o="${x}" aria-pressed="${d.olcu === x}">${a}</button>`).join('')}</div>` : ''}<span class="bs-pay"></span></div></section>`);
    const ol = k.querySelector('.bs-olcu'); if (ol) ol.onclick = (e) => { const b = e.target.closest('[data-o]'); if (b) sec({ olcu: b.dataset.o }); };
    k.querySelector('.bs-pay').appendChild(GT.paylas.buton(() => model(d, [t], t.baslik, o.sinir)));
    k.appendChild(doluMu(t) ? tablo(t, o) : u.el(`<p class="bs-bos">${yalnizSm3(d) || !o.bos ? 'Bu dönemin kaynak dosyasında bu bilgi yok: yalnız Sm3 var.' : o.bos}</p>`));
    return k;
  }

  /** Düğmenin altında açılan pencere: dışına tıklayınca ya da Esc ile kapanır (tarayıcının kendi penceresi) */
  function pencere(dugme, sinif, doldur) {
    const p = u.el(`<div class="bs-pen ${sinif}" popover></div>`);
    p.addEventListener('beforetoggle', (e) => { if (e.newState === 'open') doldur(p); });
    p.addEventListener('toggle', (e) => {
      const ac = e.newState === 'open'; dugme.setAttribute('aria-expanded', ac); if (!ac) return;
      const r = dugme.getBoundingClientRect(), w = document.documentElement.clientWidth;
      p.style.left = Math.max(8, Math.min(r.left, w - p.offsetWidth - 8)) + window.scrollX + 'px'; p.style.top = r.bottom + window.scrollY + 6 + 'px';
    });
    dugme.popoverTargetElement = p;
    return p;
  }
  /** Ok: A'da bir ay, 3A'da bir çeyrek, 6A'da bir yarıyıl, 1Y ve uzununda bir takvim yılı ileri / geri. Gidilecek yerde rapor yoksa null */
  function adim(d, yon) {
    const n = mod(d), l = X.aylar(), [ilk, son] = X.uclar();
    if (!n || n === 'ozel') return null;
    if (n >= 12) { const y = String(+d.yil + yon); return y >= ilk.slice(0, 4) && y <= son.slice(0, 4) ? { yil: y, ay: '', sure: n } : null; }
    const s = `${d.yil}-${d.ay}`, h = n === 1 ? (yon > 0 ? l.find((a) => a > s) : l.filter((a) => a < s).pop()) : u.ayKaydir(donem(d).slice(-7), yon * n);
    if (!h) return null;
    const x = { yil: h.slice(0, 4), ay: h.slice(5), sure: n };
    return X.aylar(donem(x)).length ? x : null;
  }
  /** Tek satır: dönem düğmeleri, dönemin adı, ay ekle / çıkar, şirket, not */
  function secimKart(d) {
    const sk = d.kod || d.grup ? secili(d) : undefined, don = donem(d), n = mod(d), c = cari(), cy = c.slice(0, 4), da0 = n === 'ozel' ? { y: 'Özel seçim', k: `${X.aylar(don).length} ay` } : donAd(don);
    const buMu = n !== 'ozel' && don === donem(bugunku(n)), [oncesi, sonrasi] = [adim(d, -1), adim(d, 1)];
    const ipucu = (x, a) => (x ? `${a}: ${donemAd(donem(bugunku(x)))}` : donemAd(''));
    const ok = (h, yon, ad2) => { const a = h ? `${ad2}: ${u.esc(donemAd(donem(h)))}` : ad2; return `<button type="button" class="ok" data-ok="${yon}" aria-label="${a}"${h ? ` title="${a}"` : ' disabled'}>${yon < 0 ? '‹' : '›'}</button>`; };
    const sirk = d.kod ? `<i class="bs-nk" style="background:${X.sirketRenk(d.kod)}"></i>${d.kod} <span>${u.esc(ad(d.kod))}</span>` : d.grup ? `${u.esc(d.grup)} <span>şirketleri</span>` : 'Bütün şirketler';
    const el = u.el(`<div class="bs-secim">
      <div class="bs-sure" role="group" aria-label="Dönem">${SURE.map(([x, k, a]) => `<button type="button" data-n="${x}" aria-pressed="${n === x}" title="${u.esc(ipucu(x, a))}" aria-label="${k}, ${u.esc(ipucu(x, a))}">${k}</button>`).join('')}</div>
      <div class="bs-don">${ok(oncesi, -1, 'Önceki')}<button type="button" class="ac" aria-haspopup="dialog" aria-expanded="false" title="Başka dönem seç">${u.esc(da0.y)}${da0.k ? ` <span>${u.esc(da0.k)}</span>` : ''}</button>${ok(sonrasi, 1, 'Sonraki')}</div>
      <button type="button" class="bs-ekle" aria-haspopup="dialog" aria-expanded="false" aria-pressed="${n === 'ozel'}" title="Döneme ay ya da yıl ekle, içinden çıkar">Ay / yıl ekle, çıkar</button>
      <div class="bs-sir"><button type="button" class="ac" aria-haspopup="dialog" aria-expanded="false" title="Şirket seç">${sirk}</button>${d.kod || d.grup ? '<button type="button" class="ok" data-g="" aria-label="Bütün şirketlere dön" title="Bütün şirketlere dön">✕</button>' : ''}</div>
      ${buMu ? '' : `<button type="button" class="bs-cari" data-cari title="${u.esc(donemAd(donem(bugunku(n === 'ozel' ? 1 : n))))}">Cari döneme dön</button>`}</div>`);
    const da = el.querySelector('.bs-don .ac'), ea = el.querySelector('.bs-ekle'), sa = el.querySelector('.bs-sir .ac');
    // dönem penceresi: A'da yıl ve ay, 3A'da yıl ve çeyrek, 6A'da yıl ve yarıyıl, 1Y ve uzununda yalnız (son) yıl
    const pn = n && n !== 'ozel' ? n : 1, yv = new Set(X.yillar(sk)); let py;
    const ciz = (p) => {
      const varmi = new Set(X.aylar(py, sk)), yarim = (a) => X.eksikler(a, X.veri().kod).yarim.length > 0, adet = 12 / pn;
      const dugme = (i) => {
        const e = iki((i + 1) * pn), x = donem({ yil: py, ay: e, sure: pn }), vr = X.aylar(x).some((a) => varmi.has(a)), y = pn === 1 ? u.AYLAR[i] : `${i + 1}. ${pn === 3 ? 'çeyrek' : 'yarıyıl'}`, a = donAd(x);
        return `<button type="button" data-a="${e}" aria-pressed="${x === don}"${vr ? '' : ' disabled title="Raporu yok"'}>${y}${pn > 1 ? ` <span>${a.k}${vr && a.s ? ` · ${a.s}` : ''}</span>` : vr && yarim(x) ? '<i title="Ay sonuna kadar gitmeyen rapor">*</i>' : ''}</button>`;
      };
      p.innerHTML = `<div class="yil" role="group" aria-label="Yıl">${X.yillar().map((y) => `<button type="button" data-y="${y}" aria-pressed="${y === py}"${yv.has(y) ? '' : ' disabled title="Bu şirketin bu yıl raporu yok"'}>${y}</button>`).join('')}</div>${pn >= 12 ? `<p class="acik">${pn === 12 ? 'Takvim yılını seçin' : `${pn / 12} yıl, seçtiğiniz yılda biter`}</p>` : `<div class="ayl"><p>${py} ${pn === 1 ? 'ayları' : pn === 3 ? 'çeyrekleri' : 'yarıyılları'}</p><div class="ay${pn > 1 ? ' uzun' : ''}" role="group">${Array.from({ length: adet }, (_, i) => dugme(i)).join('')}</div>
        <button type="button" class="tam" data-tam>${py} yılının tamamı</button></div>`}`;
    };
    const pa = pencere(da, 'bs-aypen' + (pn >= 12 ? ' yalniz' : ''), (p) => { py = d.yil || cy; if (n === 'ozel') py = X.aylar(don).pop().slice(0, 4); ciz(p); });
    pa.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.y && pn >= 12) sec({ ozel: '', yil: b.dataset.y, ay: '', sure: pn }, '.bs-don .ac');
      else if (b.dataset.y) { py = b.dataset.y; ciz(pa); pa.querySelector(`[data-y="${py}"]`).focus(); } else sec({ ozel: '', yil: py, ay: b.dataset.a || '', sure: b.dataset.a ? pn : 12 }, '.bs-don .ac');
    };
    const pe = ekleCikar(ea, d, sk);
    // şirket penceresi: grup başlığı kendisi de seçilir, altında şirket kodları
    const ps = pencere(sa, 'bs-sirpen', (p) => { const i = p.querySelector('[aria-pressed="true"]'); if (i) i.autofocus = true; });
    ps.innerHTML = `<button type="button" data-g="" aria-pressed="${!d.kod && !d.grup}">Bütün şirketler</button>${X.gruplar().map((g) => `<button type="button" class="gr" data-g="${u.esc(g)}" aria-pressed="${!d.kod && d.grup === g}">${u.esc(g)} <span>şirketleri</span></button><div role="group" aria-label="${u.esc(g)}">${X.veri().kod.filter((k) => X.sirketGrup(k) === g).map((k) => `<button type="button" data-k="${k}" aria-pressed="${d.kod === k}"><i class="bs-nk" style="background:${X.sirketRenk(k)}"></i>${k} <span>${u.esc(ad(k))}</span></button>`).join('')}</div>`).join('')}`;
    ps.onclick = (e) => { const b = e.target.closest('button'); if (b) sec(b.dataset.k ? { kod: b.dataset.k } : { kod: '', grup: b.dataset.g }, '.bs-sir .ac'); };
    el.append(pa, pe, ps);
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled || b.closest('.bs-pen')) return;
      if (b.dataset.n !== undefined) sec(bugunku(+b.dataset.n), `[data-n="${b.dataset.n}"]`);
      else if (b.dataset.ok) sec(adim(d, +b.dataset.ok), `[data-ok="${b.dataset.ok}"]`);
      else if (b.dataset.cari !== undefined) sec(bugunku(n === 'ozel' ? 1 : n), '.bs-don .ac');
      else if (b.dataset.g === '') sec({ kod: '', grup: '' }, '.bs-sir .ac');
    };
    return el;
  }
  /** Ay ekle / çıkar: yıllar satır, aylar sütun. Pencere o anki dönem işaretli açılır; "Göster"e basınca uygulanır */
  function ekleCikar(dugme, d, sk) {
    const varmi = X.aylar('', sk), vs = new Set(varmi), yl = X.yillar(sk); let s;
    const p = pencere(dugme, 'bs-mat', () => { s = new Set(X.aylar(donem(d)).filter((a) => vs.has(a))); yenile(); });
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Ay ve yıl ekle, çıkar');
    p.innerHTML = `<p><b>Aya</b> tıklayın: eklenir ya da çıkar. <b>Yıla</b> tıklayın: yılın tamamı. <b>Üstteki ay adına</b> tıklayın: o ay, seçili yılların hepsinde.</p>
      <div class="mt"><table><thead><tr><td></td>${AY3.map((a, i) => `<th scope="col"><button type="button" data-m="${iki(i + 1)}" aria-label="${u.AYLAR[i]}, seçili yılların hepsinde">${a}</button></th>`).join('')}</tr></thead>
      <tbody>${yl.map((y) => `<tr><th scope="row"><button type="button" data-y="${y}" aria-label="${y} yılının tamamı">${y}</button></th>${AY3.map((_, i) => { const a = `${y}-${iki(i + 1)}`; return `<td>${vs.has(a) ? `<button type="button" data-a="${a}" aria-label="${u.ayAd(a)}"></button>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="alt"><span aria-live="polite"></span><button type="button" data-sil>Temizle</button><button type="button" class="goster" data-goster>Göster</button></div>`;
    const yenile = () => {
      p.querySelectorAll('[data-a]').forEach((b) => b.setAttribute('aria-pressed', s.has(b.dataset.a)));
      p.querySelectorAll('[data-y]').forEach((b) => { const l = varmi.filter((a) => a.startsWith(b.dataset.y)), n = l.filter((a) => s.has(a)).length; b.setAttribute('aria-pressed', n === l.length ? 'true' : n ? 'mixed' : 'false'); });
      const l = [...s].sort(); p.querySelector('.alt span').textContent = l.length ? `${l.length} ay: ${ayListe(l)}` : 'Hiç ay seçilmedi'; p.querySelector('.goster').disabled = !l.length; p.querySelector('[data-sil]').disabled = !l.length;
    };
    /** Hepsi seçiliyse çıkar, değilse eksikleri ekler */
    const cevir = (l) => { const hep = l.every((a) => s.has(a)); l.forEach((a) => (hep ? s.delete(a) : s.add(a))); };
    p.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.a) cevir([b.dataset.a]); else if (b.dataset.y) cevir(varmi.filter((a) => a.startsWith(b.dataset.y)));
      else if (b.dataset.m) { const y = new Set([...s].map((a) => a.slice(0, 4))); cevir(varmi.filter((a) => a.endsWith('-' + b.dataset.m) && (!y.size || y.has(a.slice(0, 4))))); } else if (b.dataset.sil !== undefined) s.clear(); else {
        // tek ay ya da tek yılın bütün ayları kalmışsa olağan dönem düğmesine döner
        const l = [...s].sort(), y = l[0].slice(0, 4);
        sec(l.length === 1 ? { ozel: '', yil: y, ay: l[0].slice(5), sure: 1 } : l.join() === X.aylar(y).join() ? { ozel: '', yil: y, ay: '', sure: 12 } : { ozel: X.sikistir(l) }, '.bs-ekle'); return;
      }
      yenile();
    };
    return p;
  }
  const adlar = (kl) => kl.map((k) => `${k} ${ad(k)}`).join(', ');
  const sonrakiAy = (a) => (a.slice(5) === '12' ? `${+a.slice(0, 4) + 1}-01` : `${a.slice(0, 5)}${String(+a.slice(5) + 1).padStart(2, '0')}`);
  /** Art arda gelen ve şirketleri aynı olan aylar tek satırda: [[kod…], [ay…]] */
  const ardarda = (l) => { const r = []; for (const [a, kl] of l) { const g = r[r.length - 1]; if (g && g[0].join() === kl.join() && sonrakiAy(g[1][g[1].length - 1]) === a) g[1].push(a); else r.push([kl, [a]]); } return r; };
  const aralik = (al) => { const a = al[0], b = al[al.length - 1]; return a === b ? u.ayAd(a) : a.slice(0, 4) === b.slice(0, 4) ? `${u.AYLAR[+a.slice(5) - 1]} – ${u.ayAd(b)}` : `${u.ayAd(a)} – ${u.ayAd(b)}`; };
  /** Seçilen dönemde eksik, yarım ya da başka düzende gelen rapor varsa açıkça yazılır; her biri bir satır */
  function uyarilar(d) {
    const tum = kodlar(d), e = X.eksikler(donem(d), tum), l = [];
    const asil = X.veri().kod.filter((k) => !(X.veri().bas || {})[k]), kim = (kl) => (kl.length === tum.length ? 'bütün şirketler' : kl.join() === asil.join() ? 'Enerya şirketleri' : adlar(kl));
    for (const [a, g, kl] of e.yarim) l.push(`${u.ayAd(a)} raporu ${gunYaz(g)} tarihine kadar (${d.kod ? d.kod : kim(kl)}); ayın kalan günleri klasörde yok.`);
    for (const [kl, al] of ardarda(e.yok)) { const var2 = tum.filter((k) => !kl.includes(k) && X.veri().ay[al[0]][k]); l.push(kl.length > 4 && var2.length && var2.length < 4 ? `${aralik(al)}: klasörde yalnız ${adlar(var2)} raporu var.` : `${aralik(al)}: ${adlar(kl)} raporu klasörde yok.`); }
    for (const [a, n, kl] of e.tas) l.push(`${u.ayAd(a)} raporunda ${n} Taşıma sözleşmesinin Sm3'ü yok denecek kadar az, tutarı normal (${adlar(kl)}): Taşıma miktarı eksik görünüyor.`);
    for (const [kl, al] of ardarda(e.oz)) l.push(`(1) ${adlar(kl)} · ${aralik(al)}: kaynak dosya yalnız Sm3 veriyor; TL, hesap, gün ve abone bilgisi yok; hesap sınıfı Konut yazıldı.`);
    if (e.ic.length) {
      const al = e.ic.map((x) => x[0]), bol = ardarda(al.map((a) => [a, []])).map(([, q]) => aralik(q)).join(', ');
      // v51: TL o ayın fatura listelerinden (ft: 1); bulunamayan aylar ayrıca yazılır
      const tlYok = ardarda(e.ic.map(([a, kl]) => [a, kl.filter((k) => !X.veri().ay[a][k].ft)]).filter((x) => x[1].length));
      const tlYazi = !e.ft.length ? ' Bu aylarda TL yok.' : ` Tutar o ayın fatura listelerinden: KDV hariç gaz bedeli, SKB içinde (2017'den önce faturada ayrı yazılmazdı). Fatura listesinde olmayan satışın (çoğu taşıma) tutarı yok. TL yalnız şirket toplamında; tarife tipi, kar merkezi ve hesap kırılımlarında yok.${tlYok.length ? ` Fatura listesi bulunamayan aylar (TL yok): ${tlYok.map(([kl, q]) => `${adlar(kl)} · ${aralik(q)}`).join('; ')}.` : ''}`;
      l.push(`(3) ${bol}: tahakkuk raporu yok. Sm3 yıl sonu gaz icmallerinden; abone satışı Konut'a (ticari de içinde), Sanayi ve Serbest tüketici 2. Kademe'ye yazıldı.${al.some((a) => a.endsWith('-01') && a < '2016') ? ' İcmalin Ocak satışından düştüğü önceki Aralık tahakkuku geri eklendi.' : ''}${tlYazi} Ayrıntı: Ayarlar › Satış eşleştirme.`);
    }
    for (const [kl, al] of ardarda(e.sh)) l.push(`(2) ${adlar(kl)} · ${aralik(al)}: fatura listesinde SKB ayrı yazılmamış. SKB payı tarifeden hesaplandı; Tutar + SKB toplamı listedeki tutardır.`);
    return l;
  }
  const uyariYazi = (d) => uyarilar(d).join(' ');
  /** Karşılaştırmaya girmeyen şirketler (yalnız ekranda: kutulardaki * işareti) */
  function haricNot(d) {
    const k = kodlar(d), don = donem(d), l = [[1, 'Sm3'], [2, 'TL'], [4, 'Tutar + SKB']].map(([i, a]) => [a, kiyas(don, k, i)]).filter((x) => x[1] && x[1].haric.length).map(([a, c]) => [a, adlar(c.haric)]);
    if (!l.length) return '';
    const ayni = l.length > 1 && l[l.length - 1][1] === l[l.length - 2][1] ? l.slice(0, -1) : l;
    return `* Önceki dönemle karşılaştırmada hariç: ${ayni.map(([a, y]) => `${a} için ${y}`).join('; ')}. İki dönemin birinde raporu eksik ya da kaynağında TL yok.`;
  }
  function uyariKutu(d) {
    const l = uyarilar(d); if (!l.length) return null;
    const e = X.eksikler(donem(d), kodlar(d)), yok = e.yok.some(([, kl]) => kl.some((k) => !(X.veri().bas || {})[k])), hn = haricNot(d);
    // düğmede yazan: ayı yarım, miktarı ya da raporu eksik dönem açıkça; yalnız dipnot varsa sayısı
    const onemli = e.yarim.length ? 'Ayı tamamlanmamış rapor var' : yok ? 'Eksik rapor var' : e.tas.length ? 'Eksik miktar var' : '';
    const el = u.el(`<div class="uyari-ozet bs-uyari${onemli ? '' : ' bilgi'}" id="bs-notlar"${d.notAcik ? '' : ' hidden'}><ul>${l.concat(hn || []).map((x) => `<li>${u.esc(x)}</li>`).join('')}</ul></div>`);
    const dg = u.el(`<button type="button" class="bs-notd${onemli ? ' onemli' : ''}" aria-expanded="${!!d.notAcik}" aria-controls="bs-notlar">${onemli ? `<b aria-hidden="true">!</b>${onemli}` : `<b aria-hidden="true">i</b>${l.length + (hn ? 1 : 0)} not`}</button>`);
    dg.onclick = () => { d.notAcik = !d.notAcik; el.hidden = !d.notAcik; dg.setAttribute('aria-expanded', d.notAcik); };
    return { el, dg };
  }
  /** Geçen yılın aynı aylarıyla; birden çok yıllık dönem kendinden önceki aynı sayıda yılla karşılaştırılır (3Y: 2024 – 2026 ile 2021 – 2023).
      Yıl bitmemişse önceki dönemde de yalnız aynı aylar alınır. İki dönemde de raporu tam olan şirketler girer. i: 1 Sm3, 2 Tutar, 3 SKB, 4 Tutar + SKB */
  function kiyas(don, k, i) {
    const al = don ? X.aylar(don) : []; if (!al.length) return null;
    const v = X.veri().ay, kay = (+al[al.length - 1].slice(0, 4) - al[0].slice(0, 4) + 1) * 12, bir = (a) => u.ayKaydir(a, -kay), gec = al.map(bir);
    if (!gec.every((a) => v[a])) return null;
    const uy = k.filter((x) => al.every((a) => [v[a][x], v[bir(a)][x]].every((q) => q && !q.yarim && (i === 1 || !q.oz || (i === 4 && q.ft)))));
    if (!uy.length) return null;
    const al2 = (x) => { const t = X.toplam(x, uy); return i === 4 ? t[2] + t[3] : t[i]; }, g = al2(X.sikistir(gec));
    return g ? { gec, kay, g, f: al2(don) / g - 1, haric: k.filter((x) => !uy.includes(x)) } : null;
  }
  /** Üstteki toplamlar; altında önceki dönem, çeyrek ve yarıyılda yıl başından o döneme kadarki toplam ("9 ay itibarıyla") */
  function kutular(d) {
    const k = kodlar(d), don = donem(d), t = X.toplam(don, k), n = mod(d), al = X.aylar('', d.kod || d.grup ? k : undefined);
    const kd = (n === 3 || n === 6) && !don.startsWith(`${d.yil}-01`) ? `${d.yil}-01..${don.slice(-7)}` : '', kt = kd && X.toplam(kd, k);
    const kut = [['Toplam miktar', (x) => x[1], 'Sm3', 1, ''], ['Ana hesap tutarı', (x) => x[2], 'TL', 2, dip(don, k)], ['SKB ana hesap tutarı', (x) => x[3], 'TL', 3, dip(don, k)], ['Tutar + SKB', (x) => x[2] + x[3], 'TL', 4, dip(don, k, false)]];
    return u.el(`<div class="bs-kutular">${kut.map(([b, f, br, i, dn]) => {
      const c = kiyas(don, k, i), v = f(t);
      const alt = c ? `${kisaAd(c.gec, c.kay)}: ${u.fmt(c.g, 2)} ${br} <i>${c.f >= 0 ? '▲' : '▼'} %${u.fmt(Math.abs(c.f) * 100, 1)}${c.haric.length ? `<abbr title="Karşılaştırmada hariç: ${u.esc(adlar(c.haric))}">*</abbr>` : ''}</i>` : don ? '' : `${al[0].slice(0, 4)} – ${al[al.length - 1].slice(0, 4)}`;
      return `<div class="${i === 1 ? 'k-sm3' : i === 4 ? 'k-top' : 'k-tl'}"><span>${b}${dn ? `<sup class="bs-dip">${dn}</sup>` : ''}</span><b>${Math.abs(v) < 0.005 ? '–' : kurus(u.fmt(v, 2))} <small>${br}</small></b><em>${alt}</em>${kt ? `<em class="kum" title="${u.esc(donemAd(kd))}">${X.aylar(kd).length} ay itibarıyla: ${Math.abs(f(kt)) < 0.005 ? '–' : `${u.fmt(f(kt), 2)} ${br}`}</em>` : ''}</div>`;
    }).join('')}</div>`);
  }
  /** Seçilen dönemde raporu olmayan şirket: boş tablolar yerine nedeni ve son raporlu ayı */
  function raporYok(d) {
    const l = X.aylar('', secili(d)), son = l[l.length - 1], kim = d.kod ? `${d.kod} ${ad(d.kod)}` : `${d.grup} şirketleri`, ilk = secili(d).map(X.ilkAy).sort()[0], b = u.el(`<section class="kart bs-kart bs-yok"><h3>${u.esc(kim)} · ${u.esc(donAd(donem(d)).y || 'bu dönemin')} raporu klasörde yok</h3><p>${ilk > donem(d) ? `${d.kod ? 'Bu şirketin' : 'Bu şirketlerin'} raporları ${u.ayAd(l[0])} ayından başlıyor.` : `Klasördeki son raporu ${u.ayAd(son)}.`}</p><button type="button" class="btn ana">${u.ayAd(son)} raporunu aç</button></section>`);
    b.querySelector('button').onclick = () => sec({ ozel: '', yil: son.slice(0, 4), ay: son.slice(5), sure: 1 });
    return b;
  }

  function detaySekmesi(kap, d) {
    const t = detTablo(d), SINIR = 250, kisa = !d.hepsi && t.sat.length > SINIR + 1;
    const g = kisa ? Object.assign({}, t, { sat: t.sat.slice(0, SINIR + 1) }) : t;
    const k = kart(d, g, { sinir: 60, sinif: 'bs-det', bos: 'Bu seçimde 2. Kademe ya da Taşıma satırı yok.' });
    const ar = u.el(`<div class="bs-ara"><div class="bs-olcu" role="group" aria-label="Tarife tipi">${[['', 'İkisi birden'], ['MALHIZMET2', '2. Kademe'], ['TASIMA', 'Taşıma']].map(([x, a]) => `<button type="button" data-t="${x}" aria-pressed="${d.tur === x}">${a} <span>${u.fmt0(t.say[x] || 0)}</span></button>`).join('')}</div><input type="search" placeholder="Sözleşme hesabı, ad, hesap sınıfı ara" aria-label="Sözleşme hesabı, ad ya da hesap sınıfı ara" value="${u.esc(d.ara)}"></div>`);
    ar.onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) sec({ tur: b.dataset.t }); };
    const inp = ar.querySelector('input');
    inp.oninput = u.debounce(() => { const p = inp.selectionStart; D().ara = inp.value; D().hepsi = false; GT.app.ciz(); const y = document.querySelector('.bs-ara input'); if (y) { y.focus({ preventScroll: true }); y.setSelectionRange(p, p); } }, 250);
    if (!yalnizSm3(d)) k.insertBefore(ar, k.querySelector('.bs-sar, .bs-bos'));
    if (kisa) { const b = u.el(`<button type="button" class="btn bs-hepsi">Kalan ${u.fmt0(t.sat.length - 1 - SINIR)} sözleşmeyi de göster</button>`); b.onclick = () => sec({ hepsi: true }); k.appendChild(b); }
    kap.appendChild(k);
  }

  const CIZ = {
    ozet(kap, d) {
      if (!d.kod) { kap.append(kart(d, ozetTablo(d)), kart(d, zamanTablo(d))); return; }
      const iz = u.el('<div class="bs-iz"><div></div><div></div></div>'), [a, b] = iz.children;
      const dolu = (...l) => l.filter(doluMu).map((t) => kart(d, t));
      a.append(...dolu(tarifeTablo(d), kmTablo(d, d.kod), anaTablo(d), skbTablo(d)));
      b.append(...dolu(sinifTablo(d)));
      kap.append(iz, kart(d, zamanTablo(d)));
    },
    km(kap, d) {
      if (d.kod) { kap.append(kart(d, kmTablo(d, d.kod), { sinif: 'bs-dar' })); return; }
      const iz = u.el('<div class="bs-km"></div>');
      for (const k of kodlar(d)) if (X.aylar(donem(d), [k]).length) iz.appendChild(kart(d, kmTablo(d, k), { renk: X.sirketRenk(k) }));
      kap.appendChild(iz);
    },
    hesap(kap, d) {
      const l = [kart(d, anaTablo(d)), kart(d, skbTablo(d))];
      if (d.kod) { const iz = u.el('<div class="bs-iki"></div>'); iz.append(...l); kap.append(iz); } else kap.append(...l);
    },
    hs(kap, d) { kap.append(kart(d, sinifTablo(d), { sinif: d.kod ? 'bs-dar' : '' })); },
    tt(kap, d) { kap.append(kart(d, tarifeTablo(d), { sinif: d.kod ? 'bs-dar' : '' }), kart(d, zamanTablo(d))); },
    det: detaySekmesi,
    gun(kap, d) { kap.append(kart(d, gunTablo(d))); },
  };
  /** Seçilen dönem ve şirketin bütün tabloları tek Excel dosyasında */
  function excel(d) {
    const ust = (t) => `${kapsam(d, t.don)} · ${kaynak(d)}${t.alt ? ` · ${t.alt}` : ''}`, dh = Object.assign({}, d, { tur: '', ara: '' });
    const l = [ozetTablo(d), zamanTablo(d), kmHepsi(d), anaTablo(d), skbTablo(d), sinifTablo(d), tarifeTablo(d), detTablo(dh), gunTablo(Object.assign({}, d, { acik: new Proxy({}, { get: () => true }) }))];
    GT.xlsx.indir(`Botas-Satislari-${dosyaDon(d) || 'butun-yillar'}${dosyaEk(d)}`, l.map((t) => xlSayfa(t, ust(t), uyariYazi(d))));
    u.toast('Excel dosyası indirildi: ' + l.length + ' sayfa', 'ok');
  }

  /** Karta sığan tabloda başlık satırı kaydırınca üstte kalır; sığmayan tablo kendi içinde yana kayar (ikisi birlikte olmuyor).
      Az farkla taşan tablo bir adım küçük yazıyla sığıyorsa öyle gösterilir */
  const sigar = () => document.querySelectorAll('#icerik[data-sayfa="satis"] .bs-sar').forEach((s) => {
    const t = s.querySelector('.bs-t'), sig = () => s.scrollWidth <= s.clientWidth;
    s.classList.remove('sigar'); t.classList.remove('dar');
    if (!sig()) { t.classList.add('dar'); if (!sig()) t.classList.remove('dar'); }
    s.classList.toggle('sigar', sig());
  });
  window.addEventListener('resize', u.debounce(sigar, 150));

  GT.sayfalar.satis = {
    // açılış görünümü (js/gorunum.js): dönem bugünkü çeyrek / yıl … ise öyle saklanır (seneye o günün çeyreği gelir), değilse seçilen dönem
    gorunum: {
      durum: D,
      al(d) { if (!X.var() || !d.ustAy) return null; const n = mod(d), b = n === 'ozel' ? null : bugunku(n); return b && (b.yil || '') === (d.yil || '') && (b.ay || '') === (d.ay || '') ? { n: String(n) } : { yil: d.yil, ay: d.ay, sure: d.sure, ozel: d.ozel }; },
      ver(d, o) { if (o.n !== undefined) { d.ustAy = null; d.acilisN = +o.n; } else Object.assign(d, { yil: o.yil, ay: o.ay, sure: o.sure, ozel: o.ozel, ustAy: GT.app.ay }); },
    },
    ciz(kap) {
      const app = GT.app, d = D();
      if (!X.var()) {
        app.baslik(kap, 'Botaş Satışları', 'Tahakkuk raporlarından, şirket kodu bazında', []);
        const b = u.el('<div class="yukleniyor">Satış raporlarının toplamları okunuyor…</div>'); kap.appendChild(b);
        X.getir().then((ok) => {
          if (app.sayfa !== 'satis') return;
          if (ok) { app.ciz(); return; }
          b.replaceWith(u.el(`<div class="kart bs-bilgi"><h3>Satış bilgileri bu cihazda yok</h3><p>Bu sayfadaki toplamlar ve abone adları yalnız bilgisayardaki programda (<b>veri\\satis.js</b> dosyasında) durur; internete ve telefona gönderilmez.</p></div>`));
        });
        return;
      }
      // açılışta üstteki çalışma ayı; o ayın raporu yoksa son raporlu ay
      if (d.ustAy !== app.ay) { const n = d.ustAy ? mod(d) : d.acilisN === undefined ? 1 : d.acilisN; d.ustAy = app.ay; Object.assign(d, bugunku(n === 'ozel' ? 1 : n)); }
      if (!CIZ[d.sekme]) d.sekme = 'ozet';
      app.baslik(kap, 'Botaş Satışları', `${kaynak(d)}, şirket kodu bazında`, [{ yazi: '⬇ Excel', ipucu: 'Seçilen dönem ve şirketin bütün tabloları tek Excel dosyasında', tik: () => excel(d) }]);
      const ust = secimKart(d); kap.appendChild(ust);
      if (!X.aylar(donem(d), secili(d)).length) { kap.appendChild(raporYok(d)); return; }
      const uy = uyariKutu(d); if (uy) { ust.insertBefore(uy.dg, ust.querySelector('.bs-pen')); kap.appendChild(uy.el); }
      kap.appendChild(kutular(d));
      const s = u.el(`<div class="sekmeler bs-sekme">${SEKME.map(([x, a]) => `<button type="button" data-s="${x}"${x === d.sekme ? ' class="aktif" aria-current="true"' : ''}>${a}</button>`).join('')}</div>`);
      s.onclick = (e) => { const b = e.target.closest('button'); if (b && b.dataset.s !== d.sekme) sec({ sekme: b.dataset.s }); };
      kap.appendChild(s);
      CIZ[d.sekme](kap, d);
      u.birimVurgula(kap); // birim etiketleri genişliği değiştirir: ölçmeden önce konur
      sigar();
      if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(sigar);
    },
  };
})();
