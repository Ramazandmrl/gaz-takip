/* Gaz Takip Programı - ana sayfa trendleri: hepsi rakam tablosu (çubuk yok); en yakın tarih üstte, yıllar yan yanaysa en yeni yıl solda
   - GT.grafik.trendKart: Botaş birim fiyatı (Konut kademeleri başta; üstte kademe düğmeleri), ödeme ve Sm3 (Botaş / LNG-CNG / toplam,
     yıl ara toplamları; ya da aylar × yıllar); iki ay / yıl arasında karşılaştırma (açılır)
   - GT.grafik.tufeKart: TÜFE aylık değişimleri rakam olarak (aylar satırda, yıllar sütunda); n-2 kuralıyla seçili aya uygulanan oran kırmızı
   - GT.grafik.hizmetKart: LNG/CNG birim hizmet bedelleri; üstte önce tedarikçi (birden çok), sonra dağıtım şirketi seçimi;
     tablonun başında seçili tedarikçi(ler) belirgin başlıkla; satırlarda il → lokasyon ağacı, sütunlarda yıl ve aylar (en yakın ay solda)
   - GT.grafik.fiyatDetay / tufeDetay: ana sayfa "Hızlı bilgi" pencereleri
   Ödeme ve Sm3 milyon olarak (6 sıfır atılmış) gösterilir.
   Trend tablolarında kolonlar standart aralıklı (eşit, sabit genişlik); Konut kademesi her zaman en solda.
   Bu tablolarda aya / rakama tıklamak sayfanın ayını değiştirmez (kullanıcı istedi). */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const g = (GT.grafik = {});
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const ayKisa = (a) => u.AYLAR[+a.slice(5) - 1].slice(0, 3);
  const ayYil = (a) => `${ayKisa(a)} ${a.slice(2, 4)}`;
  const iki = (m) => String(m).padStart(2, '0');
  const yeniOnce = (l) => l.slice().reverse();
  // ödeme ve Sm3 ana sayfada milyon olarak (6 sıfır atılmış) gösterilir: odemeAy / sm3Ay milyon döner
  const tl = (v) => (ok(v) ? u.fmt(v, 2) : '–');

  // Seri renkleri (karşılaştırma tablosundaki noktalar; kâğıt zemin için): mürekkep, kırmızı, petrol mavisi, hardal, zeytin, toprak grisi, mürdüm, pas.
  // Renk serinin listedeki sabit yerine bağlıdır; seçim değişince kalan seriler renk değiştirmez.
  const RENK = ['#1a1714', '#d7262e', '#2f6f8a', '#b8811c', '#6e7b2f', '#8c8270', '#7a3b5c', '#a9542a'];

  // ---- değişim yazıları ----
  /** Rakamın önündeki küçük ▲ / ▼ değişim (önceki değere göre); değişmediyse boş */
  const dgSpan = (v, w, b = 2) => {
    if (!ok(v) || !ok(w) || !w) return '';
    const f = v / w - 1;
    if (Math.abs(f) < 5e-5) return '';
    return `<span class="dg ${f > 0 ? 'artis' : 'azalis'}">${f > 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(f), b)}</span>`;
  };
  const oran = (a, b) => (ok(a) && ok(b) && a ? b / a - 1 : null);
  const oranYazi = (f, b = 2) => (f === null ? '–' : Math.abs(f) < 5e-5 ? '%0' : (f > 0 ? '▲ ' : '▼ ') + u.fmtYuzde(Math.abs(f), b));
  const oranHucre = (f) => `<td class="${f === null ? '' : f > 5e-5 ? 'artis' : f < -5e-5 ? 'azalis' : ''}">${oranYazi(f)}</td>`;
  const degisimYazi = (fk) => (fk === null ? '' : Math.abs(fk) < 5e-5 ? '<span class="soluk">değişmedi</span>' : `<span class="${fk > 0 ? 'artis' : 'azalis'}">${fk > 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(fk), 1)}</span>`);

  // ---------------------------------------------------------------------
  //  Veri: ölçüler ve seriler
  // ---------------------------------------------------------------------
  const h = () => GT.h;
  const MN = 1e6;
  const odemeAy = (a) => { const ob = h().odemeBotas(a), oc = h().odemeCng(a); return { botas: ob.toplam.J / MN, cng: oc.toplam.toplam / MN, toplam: (ob.toplam.J + oc.toplam.toplam) / MN }; };
  const sm3Ay = (a) => { const o = h().ozet(a); return { botas: o.botasSm3 / MN, cng: o.cngSm3 / MN, toplam: (o.botasSm3 + o.cngSm3) / MN }; };
  /** Aynı ay için tekrar hesaplamamak üzere (bir çizim boyunca) */
  const hafiza = (f) => { const m = new Map(); return (a) => { if (!m.has(a)) m.set(a, f(a)); return m.get(a); }; };
  /** Botaş kademeleri (CNG kopyaları ve taşıma hariç) */
  g.kademeler = () => (GT.S.ana.kategoriler || []).filter((k) => k.tip !== 'Taşıma' && !/^CNG\s/i.test(k.ad)).map((k) => k.ad);
  const kademeAd = (ad) => ad.replace(/^kademe\s*(\d)/i, 'Kademe $1');
  /** Kolon sırası: önce Konut kademeleri (Konut, Konut 2, Konut Şehit Ailesi), sonra Kademe 1 / 2, sonra diğerleri */
  function kademeSirasi() {
    const l = g.kademeler();
    const konut = l.filter((x) => /^konut/i.test(x)).sort((a, b) => (a === 'Konut' ? -1 : b === 'Konut' ? 1 : u.karsilastir(a, b)));
    const once = konut.concat(['kademe1', 'Kademe2'].filter((x) => l.includes(x)));
    return once.concat(l.filter((x) => !once.includes(x)));
  }
  g.kademeSirasi = kademeSirasi;
  g.kademeAd = kademeAd;
  /** Hep gösterilen (kaldırılamayan) kademe: Konut */
  const sabitKademe = (tum) => tum.find((x) => /^konut$/i.test(x.trim())) || tum.find((x) => /^konut/i.test(x)) || null;
  const lokasyonlar = () => (GT.S.ana.lokasyonlar || []).filter((l) => l.aktif !== false);

  const OLCULER = {
    botas: {
      // çubuk değil tablo: aylar alt alta (en yakın ay üstte), seçili kademeler yan yana, her rakamın yanında önceki aya göre değişim
      yazi: 'Botaş fiyatı', birim: 'TL/Sm3', topla: false, d: 4, kademe: true, tablo: true,
      seriler: () => kademeSirasi().map((k) => ({ id: k, ad: kademeAd(k) })),
      deger: (id, a) => { const f = h().botasFiyat(a, id); return f.yok ? null : f.f1; },
      vars: ['Konut', 'kademe1', 'Kademe2'],
      not: 'Botaş satış fiyatı (ÖTV hariç), 1. kademe · ▲▼ önceki aya göre değişim',
    },
    // ödeme ve Sm3: çubuk değil tablo; aylar alt alta, Botaş / LNG-CNG / toplam yan yana, yıl ara toplamları
    odeme: {
      yazi: 'Ödeme (mn TL)', ad: 'Ödeme', birim: 'mn TL', ust: 'mn TL · KDV dahil', topla: true, d: 2, tablo: true, sabit: true,
      seriler: () => [{ id: 'botas', ad: 'Botaş' }, { id: 'cng', ad: 'LNG / CNG' }, { id: 'toplam', ad: 'Toplam' }],
      aylik: odemeAy, deger: (id, a) => odemeAy(a)[id], vars: ['botas', 'cng', 'toplam'],
      not: 'KDV dahil ödenecek tutar, milyon TL · ▲▼ önceki aya göre',
    },
    sm3: {
      yazi: 'Alış (mn Sm3)', ad: 'Alış', birim: 'mn Sm3', ust: 'mn Sm3', topla: true, d: 2, tablo: true, sabit: true,
      seriler: () => [{ id: 'botas', ad: 'Botaş' }, { id: 'cng', ad: 'LNG / CNG' }, { id: 'toplam', ad: 'Toplam' }],
      aylik: sm3Ay, deger: (id, a) => sm3Ay(a)[id], vars: ['botas', 'cng', 'toplam'],
      not: 'Alınan gaz miktarı, milyon Sm3 · ▲▼ önceki aya göre',
    },
  };
  /** Bir ölçünün seri listesi; renk listedeki sabit sıraya göre */
  const seriListesi = (olcu) => OLCULER[olcu].seriler().map((s, i) => Object.assign(s, { renk: RENK[i % RENK.length] }));

  // ---------------------------------------------------------------------
  //  Hızlı bilgi ayrıntıları (ana sayfa sağ üst): gaz birim fiyatı ve TÜFE açılır pencereleri
  // ---------------------------------------------------------------------
  /** Ana sayfadaki hızlı bilgide gösterilen kademeler: Konut ve serbest tüketici (v24: "Kademe 1" ifadesi yazılmaz, kullanıcı istedi) */
  g.anaKademeler = function () {
    const l = kademeSirasi();
    const konut = sabitKademe(l);
    const tipi = new Map((GT.S.ana.kategoriler || []).map((k) => [k.ad, k.tip]));
    const serbest = l.find((x) => /^kademe\s*1$/i.test(x)) || l.find((x) => tipi.get(x) === 'Serbest' && /kademe/i.test(x)) || l.find((x) => tipi.get(x) === 'Serbest');
    return [konut && { id: konut, ad: 'Konut' }, serbest && { id: serbest, ad: 'Serbest tüketici' }].filter(Boolean);
  };
  const ayniFiyat = (x, y) => (x === null && y === null) || (ok(x) && ok(y) && Math.abs(x - y) < 5e-7);
  g.ayniFiyat = ayniFiyat;
  /** Kademenin bir aydaki değeri: alan 'f1' fiyat (ÖTV hariç), 'o1' ÖTV, 'top' fiyat + ÖTV (ÖTV dahil) */
  const fiyatAl = (id, a, alan = 'f1') => { const x = h().botasFiyat(a, id); return x.yok ? null : alan === 'o1' ? x.o1 : alan === 'top' ? x.f1 + x.o1 : x.f1; };
  g.fiyatAl = fiyatAl;
  /** Bir kademenin seçili aydaki fiyatı (ya da ÖTV'si), en son ne zaman değiştiği ve bir önceki değere göre değişim */
  g.fiyatOzet = function (id, ay, alan = 'f1') {
    const aylar = GT.store.veriAylari().filter((a) => a <= ay);
    const f = (a) => fiyatAl(id, a, alan);
    const v = f(ay);
    let i = aylar.length - 1;
    while (i > 0 && ayniFiyat(f(aylar[i - 1]), v)) i--;
    return { v, beri: aylar[i] || ay, onc: i > 0 ? f(aylar[i - 1]) : null, hepAyni: i === 0 };
  };
  /** Seçili aya kadar girilmiş en son TÜFE ("güncel TÜFE"): { ay, d } ya da null */
  g.tufeGuncel = function (ay) {
    const l = (GT.S.ana.tufe || []).map((t) => t.ay).filter((a) => a <= ay && ok(h().tufeDegisim(a))).sort();
    return l.length ? { ay: l[l.length - 1], d: h().tufeDegisim(l[l.length - 1]) } : null;
  };
  /** Gaz birim fiyatları: kademeler alt alta; üstte yıllar, altında o yılın ayları (en yeni solda; fiyatı değişmeyen aylar da
      yazılır). Cari yıl açık, önceki yıllar kapalı: kapalı yıl tek sütunda yılın son fiyatını gösterir; yılın yanındaki + / − ile
      açılıp kapanır (kullanıcı istedi; seçim saklanır). ▲▼ sağındaki sütuna göre; sonda ilk aydan seçili aya toplam değişim.
      v24: üstte "Gösterilen" seçimi: fiyat (ÖTV hariç) / ÖTV / fiyat + ÖTV (ÖTV dahil). mod: 'haric' | 'otv' | 'dahil'.
      ÖTV'de bütün aylarda aynı olan kademeler tek satırda ("Tüm kademeler") */
  const FIYAT_YIL = 'gt.pn.fiyatYil';
  const FD_MOD = {
    haric: { y: 'Fiyat · ÖTV hariç', alan: 'f1', birim: 'TL/Sm3 · ÖTV hariç', baslik: 'Gaz birim fiyatları · ÖTV hariç' },
    otv: { y: 'ÖTV', alan: 'o1', birim: 'TL/Sm3 · özel tüketim vergisi', baslik: 'ÖTV · aylara göre' },
    dahil: { y: 'Fiyat · ÖTV dahil', alan: 'top', birim: 'TL/Sm3 · fiyat + ÖTV', baslik: 'Gaz birim fiyatları · ÖTV dahil' },
  };
  // v39 (kullanıcı istedi): kademe verilirse (hızlı bilgide tıklanan satır) pencere yalnız o kademeyi gösterir: ayları ve altında
  // fiyatının değiştiği aylar (önceki → yeni, fark, %). Üstteki "Kademe" seçiminden başka kademeye ya da "Tüm kademeler"e geçilir.
  // v40 (kullanıcı istedi): fiyat geçmişi 2005'e uzar; "Görünüm" seçimi yılları aşağı doğru dizen tablolar, değişim listesi ve grafik
  // ekler (tarife.js). "Aylar yan yana" önceki tablodur (yalnız programdaki aylar).
  g.fiyatDetay = function (ay, mod, kademe) {
    const TR = GT.tarife && GT.tarife.var() ? GT.tarife : null;
    let R = null; // tarife.js görünümü (yoksa "Aylar yan yana")
    const aylar = GT.store.veriAylari().filter((a) => a <= ay);
    let M = FD_MOD[mod] ? mod : 'haric';
    const deger = (id, a) => fiyatAl(id, a, FD_MOD[M].alan);
    const kadTum = kademeSirasi().filter((id) => aylar.some((a) => ok(fiyatAl(id, a))));
    const ana = g.anaKademeler().map((k) => k.id);
    const serbest = (g.anaKademeler()[1] || {}).id;
    let K = kadTum.includes(kademe) ? kademe : null;
    const ilk = aylar[0], son = aylar[aylar.length - 1];
    const yillar = Array.from(new Set(aylar.map((a) => a.slice(0, 4)))).sort().reverse(); // en yeni yıl solda
    const cari = ay.slice(0, 4);
    let Y = {};
    try { Y = JSON.parse(localStorage.getItem(FIYAT_YIL) || '{}') || {}; } catch (e) { Y = {}; }
    const acikMi = (y) => (Object.prototype.hasOwnProperty.call(Y, y) ? !!Y[y] : y === cari);
    /** Satırlar: { id (değeri okunan kademe), ad, alt }; ÖTV'de aynı seriye sahip kademeler birleşir */
    const satirlar = () => {
      if (K) return [{ id: K, ad: kademeAd(K), alt: K === serbest ? 'serbest tüketici' : '' }];
      if (M !== 'otv') return kadTum.map((id) => ({ id, ad: kademeAd(id) }));
      const gr = [];
      for (const id of kadTum) {
        const imza = aylar.map((a) => { const v = deger(id, a); return ok(v) ? v.toFixed(6) : '-'; }).join('|');
        const x = gr.find((z) => z.imza === imza);
        if (x) x.l.push(id); else gr.push({ imza, l: [id] });
      }
      return gr.map((x) => ({ id: x.l[0], ad: gr.length === 1 ? 'Tüm kademeler' : x.l.map(kademeAd).join(', '), alt: gr.length === 1 ? `${x.l.length} kademe` : '' }));
    };
    /** Seçili kademenin fiyatının (ÖTV'sinin) değiştiği aylar, en yeni üstte; en altta ilk kayıt (o: önceki değer, ilk kayıtta null) */
    const degisimler = () => aylar.map((a, i) => ({ a, v: deger(K, a), o: i ? deger(K, aylar[i - 1]) : null }))
      .filter((x) => ok(x.v) && !ayniFiyat(x.v, x.o)).reverse();
    const baslik = () => (K ? `${kademeAd(K)} · ${M === 'otv' ? 'ÖTV değişimleri' : 'fiyat değişimleri'}` : 'Gaz birim fiyatları ve ÖTV');
    const degisimHtml = () => {
      const l = degisimler(), n = l.filter((x) => x.o !== null).length, ne = M === 'otv' ? 'ÖTV' : 'Fiyat';
      return `<div class="fd-degisim"><h4>${ne} değişimleri<small>${n ? `${n} değişim · en yeni üstte` : `${u.esc(u.ayAd(l.length ? l[l.length - 1].a : ilk))} ayından bu yana değişmedi`}</small></h4>
        <table class="tufe-tablo fd-liste"><thead><tr><th>Ay</th><th>Önceki</th><th>Yeni</th><th>Fark</th><th>Değişim</th></tr></thead><tbody>${l.map((x) => `<tr class="${x.a === ay ? 'secili' : ''}"><th>${u.esc(u.ayAd(x.a))}</th>${x.o === null ? `<td class="bos">–</td><td><b>${u.fmt(x.v, 4)}</b></td><td class="bos" colspan="2">ilk kayıt</td>` : `<td>${u.fmt(x.o, 4)}</td><td><b>${u.fmt(x.v, 4)}</b></td><td>${x.v > x.o ? '+' : ''}${u.fmt(x.v - x.o, 4)}</td>${oranHucre(oran(x.o, x.v))}`}</tr>`).join('')}</tbody></table></div>`;
    };
    const gorunumler = () => (!TR ? [] : K ? (TR.olaylar(K, FD_MOD[M].alan).length ? TR.GORUNUM : []) : [{ id: 'agac-boru', ad: 'Yıllar aşağı', ipucu: 'Yıllar alt alta, kademeler yan yana; + ile aylar' }, { id: 'agac-cng', ad: 'Yıllar aşağı · CNG', ipucu: 'CNG kademeleri: yıllar alt alta' }]).concat(TR ? [{ id: 'yan', ad: 'Aylar yan yana', ipucu: 'Programdaki aylar soldan sağa' }] : []);
    const gorunum = () => { const l = gorunumler(), d = TR ? TR.secim() : {}, x = K ? d.pg : d.pgTum; return !l.length ? 'yan' : l.some((z) => z.id === x) ? x : K ? (l.some((z) => z.id === TR.ilkGorunum()) ? TR.ilkGorunum() : l[0].id) : 'yan'; };
    const ic = u.el(`<div class="fiyat-detay">
      <div class="pn-secenek"><div class="pn-grup fd-kademe" role="group" aria-label="Kademe"><span class="et">Kademe</span><button type="button" class="kd-cip" data-fdkad="">Tüm kademeler</button>${kadTum.map((id) => `<button type="button" class="kd-cip" data-fdkad="${u.esc(id)}"${id === serbest ? ' title="Serbest tüketici"' : ''}>${u.esc(kademeAd(id))}</button>`).join('')}</div><div class="pn-grup" role="group" aria-label="Gösterilen"><span class="et">Gösterilen</span>${Object.entries(FD_MOD).map(([k, x]) => `<button type="button" class="kd-cip" data-fdmod="${k}">${u.esc(x.y)}</button>`).join('')}</div><div class="pn-grup fd-gorunum" role="group" aria-label="Görünüm"></div></div>
      <div class="fd-arac"><span class="daktilo kucuk fd-birim"></span></div>
      <div class="fd-govde"></div>
      <div class="trend-not kucuk"></div></div>`);
    let sut = [], kad = [];
    // v25 (kullanıcı istedi): başlığın yanında birim rozeti (TL/Sm3 · ÖTV hariç / dahil)
    const birimRz = () => u.birimRozet('fiyat', M === 'haric' ? 'ÖTV hariç' : M === 'dahil' ? 'ÖTV dahil' : 'ÖTV');
    const ciz = () => {
      kad = satirlar();
      u.$$('[data-fdmod]', ic).forEach((b) => { const on = b.dataset.fdmod === M; b.classList.toggle('aktif', on); b.setAttribute('aria-pressed', on); });
      ic.querySelector('.fd-birim').textContent = `${FD_MOD[M].birim}${aylar.length ? ` · ${u.ayAd(ilk)} – ${u.ayAd(son)} · ${aylar.length} ay` : ''}`;
      u.$$('[data-fdkad]', ic).forEach((b) => { const on = b.dataset.fdkad === (K || ''); b.classList.toggle('aktif', on); b.setAttribute('aria-pressed', on); });
      const mb = ic.closest('.modal'); if (mb) { mb.querySelector('.modal-birim').innerHTML = birimRz(); mb.querySelector('.modal-bas h3').textContent = baslik(); }
      const G = gorunum(), gg = ic.querySelector('.fd-gorunum');
      gg.hidden = !TR;
      gg.innerHTML = `<span class="et">Görünüm</span>${gorunumler().map((x) => `<button type="button" class="kd-cip${x.id === G ? ' aktif' : ''}" data-fdgor="${x.id}" aria-pressed="${x.id === G}" title="${u.esc(x.ipucu)}">${u.esc(x.ad)}</button>`).join('')}`;
      R = null;
      if (G !== 'yan') {
        const alan = FD_MOD[M].alan;
        R = K ? TR.gorunum(K, G, { alan, ay, son: ay }) : TR.tumKademeler(G.slice(5), alan, ay, ay);
        TR.yerlestir(ic.querySelector('.fd-govde'), R);
        ic.querySelector('.fd-birim').textContent = `${FD_MOD[M].birim} · ${TR.aralikYazi(K, alan, ay)}`;
        ic.querySelector('.trend-not').textContent = R.not;
        return;
      }
      const ayniAy = aylar.filter((a, i) => i > 0 && kad.every((r) => ayniFiyat(deger(r.id, a), deger(r.id, aylar[i - 1])))).length;
      ic.querySelector('.trend-not').textContent = `Yıllar üstte: cari yıl açık, önceki yıllar kapalıyken yılın son ${M === 'otv' ? 'ÖTV\'sini' : 'fiyatını'} gösterir; yılın yanındaki + / − ile açıp kapatın${ayniAy ? ` · ${ayniAy} ayda bir önceki ayla aynı` : ''} · ▲▼ sağındaki sütuna göre · son sütun ${ayYil(ilk)}'dan bu yana toplam değişim · ${M === 'haric' ? 'ÖTV hariç 1. fiyat' : M === 'dahil' ? '1. fiyat + ÖTV' : 'ÖTV, 1. kademe'}.`;
      // sütunlar: açık yılın her ayı; kapalı yıl tek sütun (yılın son ayı; cari yılda seçili ay)
      const gr = yillar.map((y) => {
        const l = aylar.filter((a) => a.slice(0, 4) === y).reverse(), ac = acikMi(y);
        return { y, l, ac, s: ac ? l.map((a, i) => ({ a, y, kapali: false, yb: i === 0 })) : [{ a: l[0], y, kapali: true, yb: true }] };
      });
      sut = gr.flatMap((x) => x.s);
      const dgk = sut.length > 1 && aylar.length > 1;
      const yilBas = gr.map((x, i) => `<th colspan="${x.s.length}" class="fd-yil${x.ac ? ' acik' : ''}${i ? ' yb' : ''}" scope="colgroup"><button type="button" class="fd-ac" data-yil="${x.y}" aria-expanded="${x.ac}" title="${x.ac ? `${x.y}: yalnız yılın son fiyatı` : `${x.y}: bütün ayları aç`}">${x.ac ? '−' : '+'}</button>${x.y}<small>${x.ac ? `${x.l.length} ay` : `son fiyat · ${u.esc(ayKisa(x.l[0]))}`}</small></th>`).join('');
      const ayBas = sut.map((c, i) => `<th class="${c.a === ay ? 'secili' : ''}${c.kapali ? ' kapali' : ''}${c.yb && i ? ' yb' : ''}" title="${u.esc(u.ayAd(c.a))}${c.kapali ? ' · yılın son fiyatı' : ''}">${c.kapali ? `Son<small>${u.esc(ayKisa(c.a))}</small>` : u.esc(ayKisa(c.a))}</th>`).join('');
      ic.querySelector('.fd-govde').innerHTML = `<div class="tablo-kap"><table class="tufe-tablo kademe-tablo fd-tablo fd-yilli" style="--n:${sut.length}"><thead>
        <tr class="fd-yillar"><th>Yıl</th>${yilBas}${dgk ? `<th class="dgk" rowspan="2">Değişim<small>${u.esc(ayYil(ilk))} → ${u.esc(ayYil(son))}</small></th>` : ''}</tr>
        <tr class="fd-aylar"><th>${M === 'otv' ? 'ÖTV' : 'Kademe'}</th>${ayBas}</tr></thead>
        <tbody>${kad.map((r) => `<tr class="${K || (ana.includes(r.id) && M !== 'otv') ? 'ana' : ''}"><th>${u.esc(r.ad)}${r.alt ? `<small>${u.esc(r.alt)}</small>` : ''}</th>`
          + sut.map((c, i) => { const v = deger(r.id, c.a), o = sut[i + 1] ? deger(r.id, sut[i + 1].a) : null; return `<td class="${c.a === ay ? 'secili' : ''}${c.kapali ? ' kapali' : ''}${c.yb && i ? ' yb' : ''}">${dgSpan(v, o)}${ok(v) ? u.fmt(v, 4) : '<span class="bos">–</span>'}</td>`; }).join('')
          + (dgk ? oranHucre(oran(deger(r.id, ilk), deger(r.id, son))).replace('<td class="', '<td class="dgk ') : '') + '</tr>').join('')}</tbody></table></div>${K ? degisimHtml() : ''}`;
    };
    ic.addEventListener('click', (e) => {
      const kb = e.target.closest('[data-fdkad]');
      if (kb) { K = kb.dataset.fdkad || null; ciz(); return; }
      const gb = e.target.closest('[data-fdgor]');
      if (gb) { TR.sakla(K ? { pg: gb.dataset.fdgor } : { pgTum: gb.dataset.fdgor }); ciz(); const x = ic.querySelector(`[data-fdgor="${gb.dataset.fdgor}"]`); if (x) x.focus({ preventScroll: true }); return; }
      const od = R && TR.tik(e);
      if (od) { ciz(); const x = ic.querySelector(od); if (x) x.focus({ preventScroll: true }); return; }
      const mb = e.target.closest('[data-fdmod]');
      if (mb) { M = mb.dataset.fdmod; ciz(); return; }
      const b = e.target.closest('[data-yil]');
      if (!b) return;
      const y = b.dataset.yil;
      Y[y] = !acikMi(y);
      localStorage.setItem(FIYAT_YIL, JSON.stringify(Y));
      ciz();
      const nb = ic.querySelector(`[data-yil="${y}"]`);
      if (nb) nb.focus();
    });
    ciz();
    const sutAd = (c) => (c.kapali ? `${c.y} son (${ayKisa(c.a)})` : ayYil(c.a));
    const model = () => (R ? { ust: GT.ozet.baslik(), baslik: K ? baslik() : FD_MOD[M].baslik, alt: ic.querySelector('.fd-birim').textContent, bolumler: R.bolumler, not: TR.payNot(R), dosya: `${M === 'otv' ? 'otv' : 'gaz-birim-fiyatlari'}${M === 'dahil' ? '-otv-dahil' : ''}${K ? `-${K}` : ''}-gecmis-${ay}` } : {
      ust: GT.ozet.baslik(), baslik: K ? baslik() : FD_MOD[M].baslik, alt: `${FD_MOD[M].birim} · ${aylar.length ? `${u.ayAd(ilk)} – ${u.ayAd(son)}` : ''} · ▲▼ sağdaki sütuna göre`,
      bolumler: [{
        kolonlar: [{ ad: M === 'otv' ? 'ÖTV' : 'Kademe' }].concat(sut.map((c) => ({ ad: sutAd(c) }))).concat(sut.length > 1 && aylar.length > 1 ? [{ ad: 'Değişim' }] : []),
        satirlar: kad.map((r) => ({ tip: ana.includes(r.id) && M !== 'otv' ? 'grup' : '', h: [r.ad].concat(sut.map((c, i) => { const v = deger(r.id, c.a); return Object.assign({ y: ok(v) ? u.fmt(v, 4) : '–', vurgu: c.a === ay }, sut[i + 1] ? GT.paylas.degisim(v, deger(r.id, sut[i + 1].a), 2) : {}); })).concat(sut.length > 1 && aylar.length > 1 ? [oranYazi(oran(deger(r.id, ilk), deger(r.id, son)))] : []) })),
      }].concat(K ? [{
        baslik: `${M === 'otv' ? 'ÖTV' : 'Fiyat'} değişimleri`,
        kolonlar: [{ ad: 'Ay' }, { ad: 'Önceki' }, { ad: 'Yeni' }, { ad: 'Fark' }, { ad: 'Değişim' }],
        satirlar: degisimler().map((x) => ({ tip: x.a === ay ? 'vurgu' : '', h: x.o === null ? [u.ayAd(x.a), '–', u.fmt(x.v, 4), 'ilk kayıt', '–'] : [u.ayAd(x.a), u.fmt(x.o, 4), u.fmt(x.v, 4), (x.v > x.o ? '+' : '') + u.fmt(x.v - x.o, 4), oranYazi(oran(x.o, x.v))] })),
      }] : []),
      not: 'En yeni yıl ve ay solda; kapalı yıllar yılın son değeriyle.',
      dosya: `${M === 'otv' ? 'otv' : 'gaz-birim-fiyatlari'}${M === 'dahil' ? '-otv-dahil' : ''}${K ? `-${K}` : ''}-${ay}`,
    });
    ic.querySelector('.fd-arac').appendChild(GT.paylas.buton(model));
    return u.modal({ baslik: baslik(), birim: birimRz(), icerik: ic, genis: true, sigdir: true, acilinca: () => { if (R && R.baslat) ciz(); }, butonlar: (TR ? [{ yazi: 'Bütün geçmiş →', deger: 'gecmis' }] : []).concat(GT.app.salt ? [] : [{ yazi: 'Fiyatları düzenle →', deger: 'git' }]).concat([{ yazi: 'Kapat', tip: 'ana', deger: null }]) })
      .then((v) => { if (v === 'git') { GT.app.durum.fiyatlar = Object.assign(GT.app.durum.fiyatlar || {}, { sekme: 'botas' }); GT.app.git('fiyatlar'); } else if (v === 'gecmis') { const t = K && TR.bul(K); TR.sakla(t ? { kad: t.id, alan: FD_MOD[M].alan } : { kad: '', alan: FD_MOD[M].alan }); GT.app.durum.fiyatlar = Object.assign(GT.app.durum.fiyatlar || {}, { sekme: 'gecmis' }); GT.app.git('fiyatlar'); } });
  };
  /** TÜFE penceresi: ana sayfada Hızlı bilgi ve TÜFE kutucuğu aynı pencereyi açar (kullanıcı istedi).
      Üstte uygulanan oran (yıl görünümünde yılın birikimlisi) ve formül; görünüm: yıllar yan yana ya da endeks listesi; Paylaş */
  const TUFE_PN = 'gt.pn.tufe';
  const tufeGecikme = () => { const a0 = GT.S.ana.ayarlar || {}; return a0.tufeGecikme === undefined ? 2 : a0.tufeGecikme; };
  g.tufeDetay = function (ay, yil) {
    const H = h(), gec = tufeGecikme();
    const D = { g: 'yillar' };
    try { Object.assign(D, JSON.parse(localStorage.getItem(TUFE_PN) || '{}') || {}); } catch (e) { /* varsayılan */ }
    if (!['yillar', 'liste'].includes(D.g)) D.g = 'yillar';
    const yilAylari = yil ? GT.store.veriAylari().filter((a) => a.slice(0, 4) === yil) : [];
    const kaynak = H.tufeKaynakAy(ay), uyg = H.tufeUygulanan(ay);
    let ust;
    if (yil) {
      const l = yilAylari.map((a) => H.tufeUygulanan(a)).filter(ok);
      const b = l.length ? l.reduce((c, v) => c * (1 + v), 1) - 1 : null;
      ust = `<div class="tufe-buyuk">${b === null ? '–' : u.fmtYuzde(b, 2)}</div>
        <div><b>${u.esc(yil)}</b> hizmet bedellerine uygulanan birikimli${yilAylari.length ? ` · ${ayKisa(yilAylari[0])}–${ayKisa(yilAylari[yilAylari.length - 1])} (${yilAylari.length} ay)` : ''}</div>
        <div class="formul">Her ay: hizmet = önceki ay hizmet × (1 + ${gec} ay önceki TÜFE)</div>`;
    } else {
      // v24 (kullanıcı istedi): üstte güncel TÜFE (hangi ayın olduğu yazılır), altında cari aya etki eden TÜFE
      const gn = g.tufeGuncel(ay);
      ust = `<div class="td-iki">
          <div class="td-k"><span class="td-et">Güncel TÜFE · ${gn ? u.esc(u.ayAd(gn.ay)) : '–'}</span><div class="tufe-buyuk guncel">${gn ? u.fmtYuzde(gn.d, 2) : 'girilmedi'}</div><span class="td-alt">aylık değişim${gn && gn.ay !== kaynak ? ` · ${u.esc(u.ayAd(u.ayKaydir(gn.ay, gec)))} hizmet bedeline uygulanacak` : ''}</span></div>
          <div class="td-k etki"><span class="td-et">Cari aya etki eden TÜFE · ${u.esc(u.ayAd(kaynak))}</span><div class="tufe-buyuk">${uyg === null ? 'girilmedi' : u.fmtYuzde(uyg, 2)}</div><span class="td-alt"><b>${u.esc(u.ayAd(ay))}</b> hizmet bedeline uygulanan${uyg === null ? '' : ` · çarpan ${u.fmt(1 + uyg, 4)}`}</span></div></div>
        <div class="formul">${u.esc(u.ayAd(ay))} hizmet = ${u.esc(u.ayAd(u.ayKaydir(ay, -1)))} hizmet × (1 + ${u.esc(u.ayAd(kaynak))} TÜFE) · n-${gec} kuralı</div>`;
    }
    const ic = u.el(`<div class="tufe-detay pn"><div class="td-ust">${ust}</div>
      <div class="pn-secenek"><div class="pn-grup" role="group" aria-label="Görünüm"><span class="et">Görünüm</span>
        <button type="button" class="kd-cip" data-v="yillar">Yıllar yan yana</button><button type="button" class="kd-cip" data-v="liste">Endeks listesi</button></div></div>
      <div class="pn-arac"><span class="pn-aciklama"></span><span class="pn-sag"></span></div><div class="pn-govde"></div></div>`);
    let son = null;
    const ciz = () => {
      son = D.g === 'liste' ? tufeListe(ay, yil) : tufeYilTablo(ay, yil);
      u.$$('.pn-secenek .kd-cip', ic).forEach((b) => { const on = b.dataset.v === D.g; b.classList.toggle('aktif', on); b.setAttribute('aria-pressed', on); });
      ic.querySelector('.pn-aciklama').innerHTML = son.aciklama;
      ic.querySelector('.pn-govde').innerHTML = son.html + `<div class="pn-not">${son.not}</div>`;
    };
    ic.querySelector('.pn-sag').appendChild(GT.paylas.buton(() => son.model()));
    ic.querySelector('.pn-secenek').addEventListener('click', (e) => {
      const b = e.target.closest('.kd-cip');
      if (!b) return;
      D.g = b.dataset.v; localStorage.setItem(TUFE_PN, JSON.stringify(D)); ciz();
    });
    ciz();
    return u.modal({ baslik: 'TÜFE · güncel ve cari aya etki eden', birim: u.birimRozet('oran', 'aylık değişim'), icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'TÜFE sayfası →', deger: 'git' }, { yazi: 'Kapat', tip: 'ana', deger: null }] })
      .then((v) => { if (v === 'git') GT.app.git('tufe'); });
  };
  /** TÜFE kayıtları listesi: endeks, aylık değişim, uygulandığı ay ve çarpan (en yeni üstte; seçili aya uygulanan kırmızı) */
  function tufeListe(ay, yil) {
    const H = h(), gec = tufeGecikme();
    const hedef = new Set((yil ? GT.store.veriAylari().filter((a) => a.slice(0, 4) === yil) : [ay]).map((a) => H.tufeKaynakAy(a)));
    const kayit = (GT.S.ana.tufe || []).slice().sort((x, y) => x.ay.localeCompare(y.ay)).filter((t) => ok(t.endeks) || ok(H.tufeDegisim(t.ay)));
    const satir = kayit.slice(-24).reverse();
    const kime = yil ? `${yil} aylarına` : `${u.ayAd(ay)} ayına`;
    return {
      aciklama: `Son ${satir.length} kayıt · en yeni üstte`,
      html: `<div class="tablo-kap"><table class="tufe-tablo td-tablo"><thead><tr><th>TÜFE ayı</th><th>Endeks</th><th>Değişim</th><th>Uygulandığı ay</th><th>Çarpan</th></tr></thead>
        <tbody>${satir.map((t) => { const d = H.tufeDegisim(t.ay), k = hedef.has(t.ay); return `<tr class="${k ? 'secili' : ''}"><th>${u.esc(u.ayAd(t.ay))}</th><td>${ok(t.endeks) ? u.fmt(t.endeks, 2) : '–'}</td><td class="${k ? 'kaynak' : ''}">${ok(d) ? u.fmtYuzde(d, 2) : '–'}</td><td>${u.esc(u.ayAd(u.ayKaydir(t.ay, gec)))}</td><td>${ok(d) ? '× ' + u.fmt(1 + d, 4) : '–'}</td></tr>`; }).join('')}</tbody></table></div>`,
      not: `n-${gec} kuralı: bir ayın TÜFE değişimi ${gec} ay sonraki hizmet birim fiyatına uygulanır. Kırmızı satır ${u.esc(kime)} uygulanan TÜFE.`,
      model: () => ({
        ust: GT.ozet.baslik(), baslik: 'TÜFE endeksleri ve değişimler', alt: `Son ${satir.length} kayıt · kırmızı: ${kime} uygulanan`,
        bolumler: [{ kolonlar: [{ ad: 'TÜFE ayı' }, { ad: 'Endeks' }, { ad: 'Değişim' }, { ad: 'Uygulandığı ay' }, { ad: 'Çarpan' }],
          satirlar: satir.map((t) => { const d = H.tufeDegisim(t.ay); return { tip: hedef.has(t.ay) ? 'vurgu' : '', h: [u.ayAd(t.ay), ok(t.endeks) ? u.fmt(t.endeks, 2) : '–', ok(d) ? u.fmtYuzde(d, 2) : '–', u.ayAd(u.ayKaydir(t.ay, gec)), ok(d) ? '× ' + u.fmt(1 + d, 4) : '–'] }; }) }],
        not: `n-${gec} kuralı: bir ayın TÜFE değişimi ${gec} ay sonraki hizmet bedeline uygulanır.`,
        dosya: `tufe-endeksler-${yil || ay}`,
      }),
    };
  }

  // ---------------------------------------------------------------------
  //  Ana sayfa trend kartı
  // ---------------------------------------------------------------------
  const DURUM_ANAHTAR = 'gt.trend2';
  function durumOku() {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(DURUM_ANAHTAR) || '{}') || {}; } catch (e) { d = {}; }
    d.olcu = OLCULER[d.olcu] ? d.olcu : 'botas';
    d.mod = d.mod === 'yil' ? 'yil' : 'zaman';
    d.sec = d.sec || {};
    return d;
  }
  const durumYaz = (d) => localStorage.setItem(DURUM_ANAHTAR, JSON.stringify(d));

  /** ay: seçili ay; yil: "2026" (tüm yıl görünümü) ya da null */
  g.trendKart = function (ay, yil) {
    const D = durumOku();
    const k = u.el(`<div class="kart trend2">
      <div class="trend-bas"><h3>Trend</h3>
        <div class="seg olcu-sec" role="group" aria-label="Ölçü">${Object.entries(OLCULER).map(([a, o]) => `<button data-olcu="${a}">${u.esc(o.yazi)}</button>`).join('')}</div>
        <div class="seg mod-sec" role="group" aria-label="Görünüm"><button data-mod="zaman" title="Tüm aylar sırayla, en yakın ay üstte">Aylar</button><button data-mod="yil" title="Aynı aylar, yıllar yan yana">Yıllar yan yana</button></div>
      </div>
      <div class="kademe-sec gizli" role="group" aria-label="Kademe seçimi"></div>
      <div class="trend-grafik"></div>
      <div class="trend-not soluk kucuk"></div>
      <details class="kars-ac"><summary></summary><div class="kars"></div></details></div>`);
    const karsAc = k.querySelector('.kars-ac');
    karsAc.open = !!D.karsAcik;
    karsAc.addEventListener('toggle', () => { D.karsAcik = karsAc.open; durumYaz(D); });
    const veriAylari = () => GT.store.veriAylari();
    /** Gösterilen aylar (yıl görünümünde o yılın ayları), en yakın ay başta */
    const gorunenAylar = () => { const tum = veriAylari(); return yeniOnce(yil ? tum.filter((a) => a.slice(0, 4) === yil) : tum); };
    const seciliIdler = () => {
      const o = OLCULER[D.olcu];
      const tum = seriListesi(D.olcu).map((s) => s.id);
      if (o.sabit) return tum;
      let l = (D.sec[D.olcu] || o.vars).filter((id) => tum.includes(id));
      if (!l.length) l = o.vars.filter((id) => tum.includes(id));
      if (!l.length && tum.length) l = [tum[0]];
      // Konut her zaman tabloda ve en solda (kolon sırası kademeSirasi'ndan gelir)
      const sabit = o.kademe ? sabitKademe(tum) : null;
      if (sabit && !l.includes(sabit)) l = tum.filter((id) => id === sabit || l.includes(id));
      return l;
    };
    const fmt = () => { const o = OLCULER[D.olcu]; return (v) => (ok(v) ? u.fmt(v, o.d) + ' ' + o.birim : '–'); };

    function seriCiz() {
      const o = OLCULER[D.olcu];
      const sec = seciliIdler();
      const liste = seriListesi(D.olcu);
      u.$$('[data-olcu]', k).forEach((b) => b.classList.toggle('aktif', b.dataset.olcu === D.olcu));
      u.$$('[data-mod]', k).forEach((b) => b.classList.toggle('aktif', b.dataset.mod === D.mod));
      // Botaş fiyatında görünüm seçimi yerine üstte kademe düğmeleri
      k.querySelector('.mod-sec').classList.toggle('gizli', !!o.kademe);
      const kd = k.querySelector('.kademe-sec');
      kd.classList.toggle('gizli', !o.kademe);
      if (o.kademe) {
        const hepsi = liste.every((s) => sec.includes(s.id));
        const sabit = sabitKademe(liste.map((s) => s.id));
        kd.innerHTML = `<span class="et">Kademe</span>`
          + liste.map((s) => {
            const a = sec.includes(s.id);
            if (s.id === sabit) return `<button type="button" class="kd-cip aktif sabit" data-kd="${u.esc(s.id)}" aria-pressed="true" aria-disabled="true" title="Konut her zaman tabloda, en solda">${u.esc(s.ad)}</button>`;
            return `<button type="button" class="kd-cip ${a ? 'aktif' : ''}" data-kd="${u.esc(s.id)}" aria-pressed="${a}">${u.esc(s.ad)}</button>`;
          }).join('')
          + `<button type="button" class="kd-cip hepsi ${hepsi ? 'aktif' : ''}" data-kd="__hepsi" aria-pressed="${hepsi}" title="${hepsi ? 'Sık bakılan kademelere dön' : 'Tüm kademeleri göster'}">Hepsi</button>`;
      } else kd.innerHTML = '';
    }

    /** Botaş kademe fiyatları: TÜFE gibi rakamlar alt alta (en yakın ay üstte, kademeler sütunda), yanlarında önceki aya göre değişim */
    function kademeTablo(kap, liste, o) {
      const tum = veriAylari();
      const aylar = gorunenAylar();
      if (!aylar.length || !liste.length) { kap.innerHTML = '<div class="grafik-bos">Bu seçim için veri yok</div>'; return; }
      let govde = '', sonYil = null;
      for (const a of aylar) {
        const y = a.slice(0, 4);
        if (y !== sonYil) { govde += `<tr class="yil-satir"><th colspan="${liste.length + 1}">${y}</th></tr>`; sonYil = y; }
        const p = u.ayKaydir(a, -1), pVar = tum.includes(p);
        const sec = !yil && a === ay;
        govde += `<tr data-ay="${a}" class="${sec ? 'secili' : ''}" title="${u.esc(u.ayAd(a))}${sec ? ' · seçili ay' : ''}"><th>${u.AYLAR[+a.slice(5) - 1]}</th>`
          + liste.map((s) => { const v = o.deger(s.id, a); return `<td>${pVar ? dgSpan(v, o.deger(s.id, p)) : ''}${ok(v) ? u.fmt(v, o.d) : '–'}</td>`; }).join('') + '</tr>';
      }
      const ilk = aylar[aylar.length - 1], son = aylar[0];
      const alt = liste.map((s) => oranHucre(oran(o.deger(s.id, ilk), o.deger(s.id, son)))).join('');
      // standart kolon aralığı (--n kolon × sabit genişlik; sığmazsa eşit daralır): uzun kademe adı alt satıra iner,
      // değişim rakamın üstünde durur, kolonlar veriye göre kaymaz
      kap.innerHTML = `<div class="tablo-kap"><table class="tufe-tablo kademe-tablo std" style="--n:${liste.length}"><thead><tr><th>${o.birim}</th>${liste.map((s) => `<th>${u.esc(s.ad)}</th>`).join('')}</tr></thead>
        <tbody>${govde}</tbody><tfoot><tr><th>Toplam değişim<small>${ayYil(ilk)} → ${ayYil(son)}</small></th>${alt}</tr></tfoot></table></div>`;
    }

    /** Ödeme / Sm3 satırları (ekran ve paylaşım ortak): yıllar yeniden eskiye; her yılın ayları en yakın ay üstte; birden çok yılda ara toplam */
    function tabloVerisi() {
      const T = hafiza(OLCULER[D.olcu].aylik);
      const tum = veriAylari();
      const aylar = gorunenAylar();
      const yillar = Array.from(new Set(aylar.map((a) => a.slice(0, 4))));
      const satir = [];
      const genel = { botas: 0, cng: 0, toplam: 0 };
      for (const y of yillar) {
        const ya = aylar.filter((a) => a.slice(0, 4) === y);
        const ara = { botas: 0, cng: 0, toplam: 0 };
        satir.push({ tip: 'yil', y });
        for (const a of ya) {
          const v = T(a), p = u.ayKaydir(a, -1);
          satir.push({ tip: 'ay', a, v, onc: tum.includes(p) ? T(p).toplam : null });
          for (const x in ara) { ara[x] += v[x]; genel[x] += v[x]; }
        }
        if (yillar.length > 1) satir.push({ tip: 'ara', y, n: ya.length, v: ara });
      }
      return { satir, genel, n: aylar.length, ilk: aylar[aylar.length - 1], son: aylar[0], tekYil: yillar.length === 1 ? yillar[0] : null };
    }
    const KOL = ['botas', 'cng', 'toplam'];
    /** Ödeme / Sm3 tablosu: aylar alt alta (en yakın ay üstte); "Yıllar yan yana"da aylar × yıllar */
    function sabitTablo(kap) {
      const o = OLCULER[D.olcu];
      if (D.mod === 'yil') { yilMatrisCiz(kap); return; }
      const r = tabloVerisi();
      if (!r.n) { kap.innerHTML = '<div class="grafik-bos">Bu seçim için veri yok</div>'; return; }
      let govde = '';
      for (const s of r.satir) {
        if (s.tip === 'yil') govde += `<tr class="yil-satir"><th colspan="4">${s.y}</th></tr>`;
        else if (s.tip === 'ara') govde += `<tr class="ara-toplam"><th>${s.y} toplamı<small>${s.n} ay</small></th>${KOL.map((x) => `<td>${tl(s.v[x])}</td>`).join('')}</tr>`;
        else {
          const sec = !yil && s.a === ay;
          govde += `<tr data-ay="${s.a}" class="${sec ? 'secili' : ''}" title="${u.esc(u.ayAd(s.a))}${sec ? ' · seçili ay' : ''}"><th>${u.AYLAR[+s.a.slice(5) - 1]}</th><td>${tl(s.v.botas)}</td><td>${tl(s.v.cng)}</td><td class="top">${s.onc === null ? '' : dgSpan(s.v.toplam, s.onc, 1)}${tl(s.v.toplam)}</td></tr>`;
        }
      }
      const altBas = r.tekYil ? `${r.tekYil} toplamı` : 'Toplam';
      kap.innerHTML = `<div class="tablo-kap"><table class="tufe-tablo kademe-tablo odeme-tablo std" style="--n:3"><thead><tr><th>${o.ust}</th><th>Botaş</th><th>LNG / CNG</th><th>Toplam</th></tr></thead>
        <tbody>${govde}</tbody><tfoot><tr><th>${altBas}<small>${r.n} ay · ${ayYil(r.ilk)} → ${ayYil(r.son)}</small></th>${KOL.map((x) => `<td>${tl(r.genel[x])}</td>`).join('')}</tr></tfoot></table></div>`;
    }

    /** Yıllar yan yana: aylar satırda (Aralık üstte), en yeni yıl solda; her rakamın yanında bir önceki yılın aynı ayına göre değişim */
    function yilMatris(id) {
      const o = OLCULER[D.olcu];
      const tum = veriAylari();
      const yillar = yeniOnce(Array.from(new Set(tum.map((a) => a.slice(0, 4)))));
      const satirlar = [];
      for (let m = 12; m >= 1; m--) {
        const v = yillar.map((y) => { const a = `${y}-${iki(m)}`; return tum.includes(a) ? o.deger(id, a) : null; });
        if (v.some(ok)) satirlar.push({ m, v });
      }
      const top = yillar.map((y, i) => { const l = satirlar.map((s) => s.v[i]).filter(ok); return l.length ? { v: o.topla ? u.sum(l) : u.sum(l) / l.length, n: l.length } : null; });
      return { yillar, satirlar, top };
    }
    function yilMatrisCiz(kap) {
      const o = OLCULER[D.olcu];
      const mx = yilMatris('toplam');
      if (!mx.satirlar.length) { kap.innerHTML = '<div class="grafik-bos">Bu seçim için veri yok</div>'; return; }
      const govde = mx.satirlar.map((r) => `<tr><th>${u.AYLAR[r.m - 1]}</th>` + r.v.map((v, i) => {
        const a = `${mx.yillar[i]}-${iki(r.m)}`;
        if (!ok(v)) return '<td class="bos">–</td>';
        const sec = !yil && a === ay;
        return `<td data-ay="${a}" class="${sec ? 'kaynak' : ''}" title="${u.esc(u.ayAd(a))}${sec ? ' · seçili ay' : ''}">${dgSpan(v, r.v[i + 1], 1)}${u.fmt(v, o.d)}</td>`;
      }).join('') + '</tr>').join('');
      kap.innerHTML = `<div class="tablo-kap"><table class="tufe-tablo kademe-tablo odeme-tablo yil-matris std" style="--n:${mx.yillar.length}"><thead><tr><th>Toplam · ${o.birim}</th>${mx.yillar.map((y) => `<th>${y}</th>`).join('')}</tr></thead>
        <tbody>${govde}</tbody><tfoot><tr><th>Yıl toplamı</th>${mx.top.map((t) => (t ? `<td>${u.fmt(t.v, o.d)}<small>${t.n} ay</small></td>` : '<td>–</td>')).join('')}</tr></tfoot></table></div>`;
    }

    /** Paylaş: o an gösterilen trendi tablo olarak verir (ekrandaki sırayla: en yakın tarih üstte) */
    function trendModel() {
      const o = OLCULER[D.olcu];
      const sec = seciliIdler();
      const liste = seriListesi(D.olcu).filter((s) => sec.includes(s.id));
      const tum = veriAylari();
      const sayi = (v) => (ok(v) ? u.fmt(v, o.d) : '–');
      const ust = GT.ozet.baslik();
      const ad = o.yazi.replace(/\s*\(.*\)/, '');
      if (!o.kademe && D.mod === 'yil') {
        const s = o.sabit ? liste.find((x) => x.id === 'toplam') : liste[0];
        const mx = yilMatris(s.id);
        const satirlar = mx.satirlar.map((r) => ({ h: [u.AYLAR[r.m - 1]].concat(r.v.map((x, i) => Object.assign({ y: sayi(x), vurgu: !yil && `${mx.yillar[i]}-${iki(r.m)}` === ay }, GT.paylas.degisim(x, r.v[i + 1])))) }));
        satirlar.push({ tip: 'toplam', h: [o.topla ? 'Yıl toplamı' : 'Yıl ortalaması'].concat(mx.top.map((t) => (t ? sayi(t.v) : '–'))) });
        return { ust, baslik: `${o.ad || ad} · yıllar`, alt: `${o.sabit ? 'Botaş + LNG/CNG toplamı' : s.ad} · ${o.ust || o.birim} · ▲▼ bir önceki yılın aynı ayına göre`, bolumler: [{ kolonlar: [{ ad: 'Ay' }].concat(mx.yillar.map((y) => ({ ad: y }))), satirlar }], dosya: `${o.ad || D.olcu}-yillar` };
      }
      if (o.sabit) {
        const r = tabloVerisi();
        const satirlar = [];
        for (const s of r.satir) {
          if (s.tip === 'ara') satirlar.push({ tip: 'grup', h: [`${s.y} toplamı (${s.n} ay)`].concat(KOL.map((x) => tl(s.v[x]))) });
          else if (s.tip === 'ay') satirlar.push({ tip: !yil && s.a === ay ? 'vurgu' : '', h: [u.ayAd(s.a), tl(s.v.botas), tl(s.v.cng), Object.assign({ y: tl(s.v.toplam) }, s.onc === null ? {} : GT.paylas.degisim(s.v.toplam, s.onc))] });
        }
        satirlar.push({ tip: 'toplam', h: [`${r.tekYil ? r.tekYil + ' toplamı' : 'Toplam'} (${r.n} ay)`].concat(KOL.map((x) => tl(r.genel[x]))) });
        return {
          ust, baslik: `${o.ad} trendi`, alt: `${o.ust} · ${yil ? yil + ' yılı' : `${u.ayAd(r.ilk)} – ${u.ayAd(r.son)}`} · ▲▼ toplamın önceki aya göre değişimi`,
          bolumler: [{ kolonlar: [{ ad: 'Ay' }].concat(['Botaş', 'LNG / CNG', 'Toplam'].map((x) => ({ ad: `${x} (${o.birim})` }))), satirlar }],
          dosya: `${o.ad}-trendi-${yil || ay}`,
        };
      }
      const aylar = gorunenAylar();
      const satirlar = aylar.map((a) => {
        const p = u.ayKaydir(a, -1), pVar = tum.includes(p);
        return { tip: !yil && a === ay ? 'vurgu' : '', h: [u.ayAd(a)].concat(liste.map((s) => { const v = o.deger(s.id, a); return Object.assign({ y: sayi(v) }, pVar ? GT.paylas.degisim(v, o.deger(s.id, p), o.kademe ? 2 : 1) : {}); })) };
      });
      const ilk = aylar[aylar.length - 1], son = aylar[0];
      if (aylar.length > 1 && o.kademe) {
        satirlar.push({ tip: 'toplam', h: [`Değişim ${ayYil(ilk)} → ${ayYil(son)}`].concat(liste.map((s) => oranYazi(oran(o.deger(s.id, ilk), o.deger(s.id, son))))) });
      }
      const donem = yil ? `${yil} yılı` : `${u.ayAd(ilk)} – ${u.ayAd(son)}`;
      return {
        ust,
        baslik: o.kademe ? 'Botaş birim fiyatları' : `${ad} trendi`,
        alt: `${o.kademe ? 'TL/Sm3 · ÖTV hariç · 1. kademe' : o.birim} · ${donem} · ▲▼ önceki aya göre`,
        bolumler: [{ kolonlar: [{ ad: 'Ay' }].concat(liste.map((s) => ({ ad: s.ad }))), satirlar }],
        dosya: o.kademe ? `botas-fiyatlari-${yil || ay}` : `trend-${D.olcu}-${yil || ay}`,
      };
    }
    k.querySelector('.trend-bas').appendChild(GT.paylas.buton(trendModel));

    function grafikCiz() {
      const o = OLCULER[D.olcu];
      const sec = seciliIdler();
      const liste = seriListesi(D.olcu).filter((s) => sec.includes(s.id));
      const kap = k.querySelector('.trend-grafik');
      const yilYan = !o.kademe && D.mod === 'yil';
      k.querySelector('.trend-not').textContent = (o.not ? o.not + ' · ' : '') + (yilYan ? 'Aynı aylar, en yeni yıl solda.' : 'En yakın ay üstte.');
      if (o.kademe) kademeTablo(kap, liste, o);
      else sabitTablo(kap);
      karsCiz();
    }

    // ---- iki dönem karşılaştırma (açılır) ----
    function donemSecenekleri() {
      const aylar = veriAylari().slice().reverse();
      const yillar = Array.from(new Set(aylar.map((a) => a.slice(0, 4))));
      const o = OLCULER[D.olcu];
      return aylar.map((a) => ({ v: a, y: u.ayAd(a) })).concat(yillar.map((y) => ({ v: 'Y' + y, y: `${y} yılı (${yilAySayisi(y)} ay ${o.topla ? 'toplamı' : 'ortalaması'})` })));
    }
    const yilAySayisi = (y) => veriAylari().filter((a) => a.slice(0, 4) === y).length;
    function donemDeger(id, p) {
      const o = OLCULER[D.olcu];
      if (!p) return null;
      if (p[0] !== 'Y') return o.deger(id, p);
      const v = veriAylari().filter((a) => a.slice(0, 4) === p.slice(1)).map((a) => o.deger(id, a)).filter(ok);
      if (!v.length) return null;
      return o.topla ? u.sum(v) : u.sum(v) / v.length;
    }
    const donemAd = (p) => (!p ? '' : p[0] === 'Y' ? `${p.slice(1)} yılı (${yilAySayisi(p.slice(1))} ay)` : u.ayAd(p));
    function karsCiz() {
      const o = OLCULER[D.olcu];
      const secenek = donemSecenekleri();
      const aylar = veriAylari();
      const varsB = yil ? 'Y' + yil : ay;
      const varsA = yil ? 'Y' + String(+yil - 1) : u.ayKaydir(ay, -1);
      const gecerli = (p) => secenek.some((x) => x.v === p);
      let A = D.karsA && gecerli(D.karsA) ? D.karsA : gecerli(varsA) ? varsA : aylar[aylar.length - 2] || aylar[0];
      let B = D.karsB && gecerli(D.karsB) ? D.karsB : gecerli(varsB) ? varsB : aylar[aylar.length - 1];
      // seçili ay değişince karşılaştırma da ona göre gelsin (kullanıcı elle seçmediyse)
      if (!D.karsElle) { A = gecerli(varsA) ? varsA : A; B = gecerli(varsB) ? varsB : B; }
      const sec = seciliIdler();
      const liste = seriListesi(D.olcu).filter((s) => sec.includes(s.id));
      // özet satırındaki oran: toplam varsa toplamın, yoksa ilk serinin
      const anaId = liste.some((s) => s.id === 'toplam') ? 'toplam' : (liste[0] || {}).id;
      const f = fmt();
      let satir = '', ozetFk = null;
      liste.forEach((s) => {
        const a = donemDeger(s.id, A), b = donemDeger(s.id, B);
        const fark = ok(a) && ok(b) ? b - a : null, yz = ok(a) && ok(b) && a ? b / a - 1 : null;
        if (s.id === anaId) ozetFk = yz;
        satir += `<tr><th><i class="renk-nokta" style="--renk:${s.renk}"></i>${u.esc(s.ad)}</th><td>${f(a)}</td><td>${f(b)}</td><td class="${fark === null ? '' : fark > 0 ? 'artis' : fark < 0 ? 'azalis' : ''}">${fark === null ? '–' : (fark > 0 ? '+' : '') + u.fmt(fark, o.d)}</td><td class="${yz === null ? '' : yz > 0 ? 'artis' : yz < 0 ? 'azalis' : ''}">${yz === null ? '–' : Math.abs(yz) < 5e-5 ? '%0' : (yz > 0 ? '▲ ' : '▼ ') + u.fmtYuzde(Math.abs(yz), 1)}</td></tr>`;
      });
      karsAc.querySelector('summary').innerHTML = `<span class="et">⇄ Karşılaştır</span><span class="daktilo">${u.esc(donemAd(A))} → ${u.esc(donemAd(B))}</span>${degisimYazi(ozetFk)}<span class="ok">▾</span>`;
      const sel = (ad, v) => `<select data-k="${ad}" aria-label="${ad === 'A' ? 'İlk dönem' : 'İkinci dönem'}">${u.secenekler(secenek, v)}</select>`;
      karsAc.querySelector('.kars').innerHTML = `<div class="kars-bas">${sel('A', A)} <span class="soluk">ile</span> ${sel('B', B)}${D.karsElle ? ' <button class="btn kucuk" data-sifirla>Seçili aya göre</button>' : ''}</div>
        <div class="tablo-kap"><table class="mini-tablo"><thead><tr><th></th><th>${u.esc(donemAd(A))}</th><th>${u.esc(donemAd(B))}</th><th>Fark</th><th>Değişim</th></tr></thead><tbody>${satir || '<tr><td colspan="5" class="soluk">Seri seçin</td></tr>'}</tbody></table></div>`;
    }

    k.addEventListener('click', (e) => {
      const ol = e.target.closest('[data-olcu]');
      if (ol) { D.olcu = ol.dataset.olcu; durumYaz(D); seriCiz(); grafikCiz(); return; }
      const md = e.target.closest('[data-mod]');
      if (md) { D.mod = md.dataset.mod; durumYaz(D); seriCiz(); grafikCiz(); return; }
      if (e.target.closest('[data-sifirla]')) { delete D.karsA; delete D.karsB; delete D.karsElle; durumYaz(D); karsCiz(); return; }
      const kd = e.target.closest('[data-kd]');
      if (kd) {
        const tum = seriListesi(D.olcu).map((s) => s.id);
        if (kd.dataset.kd === sabitKademe(tum)) return; // Konut kaldırılamaz
        let l = seciliIdler();
        if (kd.dataset.kd === '__hepsi') l = l.length >= tum.length ? OLCULER[D.olcu].vars.filter((x) => tum.includes(x)) : tum.slice();
        else if (l.includes(kd.dataset.kd)) { if (l.length > 1) l = l.filter((x) => x !== kd.dataset.kd); }
        else l = l.concat(kd.dataset.kd);
        D.sec[D.olcu] = tum.filter((x) => l.includes(x)); // kolonlar her zaman aynı sırada
        durumYaz(D); seriCiz(); grafikCiz();
      }
    });
    k.addEventListener('change', (e) => {
      const ks = e.target.closest('.kars select');
      if (ks) { D['kars' + ks.dataset.k] = ks.value; const diger = k.querySelector(`.kars select[data-k="${ks.dataset.k === 'A' ? 'B' : 'A'}"]`); if (diger) D['kars' + diger.dataset.k] = diger.value; D.karsElle = true; durumYaz(D); karsCiz(); }
    });
    seriCiz();
    grafikCiz();
    return k;
  };

  // ---------------------------------------------------------------------
  //  TÜFE kartı: rakamlar alt alta (en yakın ay üstte), en yeni yıl solda
  // ---------------------------------------------------------------------
  g.tufeKart = function (ay, yil) {
    const t = tufeYilTablo(ay, yil);
    const k = u.el(`<div class="kart tufe-kart"><div class="trend-bas"><h3>TÜFE değişimi</h3></div>
      <div class="tufe-ust">${t.ust}</div>${t.html}<div class="trend-not soluk kucuk">${t.not}</div></div>`);
    k.querySelector('.trend-bas').appendChild(GT.paylas.buton(t.model));
    return k;
  };
  /** TÜFE aylık değişimleri: aylar alt alta (en yakın ay üstte), yıllar yan yana (en yeni solda), yıl birikimli satırı.
      Seçili aya (yıl görünümünde yılın aylarına) uygulanan değişim kırmızı. → { ust, aciklama, html, not, model } */
  function tufeYilTablo(ay, yil) {
    const H = GT.h;
    const gecikme = tufeGecikme();
    const kayit = (GT.S.ana.tufe || []).map((t) => t.ay).filter((a) => ok(H.tufeDegisim(a))).sort();
    const yilAylari = yil ? GT.store.veriAylari().filter((a) => a.slice(0, 4) === yil) : [];
    // kaynak ay (TÜFE'si kullanılan ay) → uygulandığı ay
    const kaynaklar = new Map();
    (yil ? yilAylari : [ay]).forEach((a) => kaynaklar.set(H.tufeKaynakAy(a), a));
    let yillar = Array.from(new Set(kayit.map((a) => a.slice(0, 4)))).slice(-3);
    for (const kA of kaynaklar.keys()) if (kayit.includes(kA) && !yillar.includes(kA.slice(0, 4))) yillar.push(kA.slice(0, 4));
    yillar = yillar.sort().reverse();
    const yz = (v) => u.fmt(v * 100, 2);
    // hiçbir yılda rakamı olmayan aylar en üstte boş satır olarak görünmesin
    let enUst = 12;
    while (enUst > 1 && !yillar.some((y) => ok(H.tufeDegisim(`${y}-${iki(enUst)}`)))) enUst--;

    // üstte büyük rakam: seçili aya (ya da yılın aylarına) uygulanan TÜFE
    let ust;
    if (yil) {
      const l = yilAylari.map((a) => H.tufeUygulanan(a)).filter(ok);
      const b = l.length ? l.reduce((c, v) => c * (1 + v), 1) - 1 : null;
      ust = `<div class="et">${yil} hizmet bedellerine uygulanan (birikimli${yilAylari.length ? `, ${ayKisa(yilAylari[0])}–${ayKisa(yilAylari[yilAylari.length - 1])}` : ''})</div><div class="tufe-buyuk">${b === null ? '–' : u.fmtYuzde(b, 2)}</div>`;
    } else {
      const uyg = H.tufeUygulanan(ay), kaynak = H.tufeKaynakAy(ay);
      ust = `<div class="et">${u.esc(u.ayAd(ay))} hizmet bedeline uygulanan</div><div class="tufe-buyuk">${uyg === null ? 'girilmedi' : u.fmtYuzde(uyg, 2)}</div>
        <div class="et">${u.esc(u.ayAd(kaynak))} TÜFE${uyg === null ? '' : ` · çarpan ${u.fmt(1 + uyg, 4)}`}</div>`;
    }

    let govde = '';
    for (let m = enUst; m >= 1; m--) {
      govde += `<tr><th>${u.AYLAR[m - 1]}</th>` + yillar.map((y) => {
        const a = `${y}-${iki(m)}`;
        const d = H.tufeDegisim(a);
        if (!ok(d)) return '<td class="bos">–</td>';
        const uyg = kaynaklar.get(a);
        const ipucu = `${u.ayAd(a)} TÜFE ${u.fmtYuzde(d, 2)} → ${u.ayAd(u.ayKaydir(a, gecikme))} hizmet bedeline uygulanır`;
        return `<td class="${uyg ? 'kaynak' : ''}" title="${u.esc(ipucu)}">${uyg ? `<span class="etk">→ ${ayKisa(uyg)}</span>` : ''}${yz(d)}</td>`;
      }).join('') + '</tr>';
    }
    const birikimV = yillar.map((y) => {
      const l = kayit.filter((a) => a.slice(0, 4) === y);
      if (!l.length) return null;
      return { v: l.reduce((c, a) => c * (1 + H.tufeDegisim(a)), 1) - 1, aralik: l.length < 12 ? `${ayKisa(l[0])}–${ayKisa(l[l.length - 1])}` : '' };
    });
    const birikim = birikimV.map((b) => (b ? `<td>${yz(b.v)}${b.aralik ? `<small>${b.aralik}</small>` : ''}</td>` : '<td>–</td>')).join('');
    const kimeYazi = yil ? yil + ' aylarına' : u.ayAd(ay) + ' ayına';
    const html = `<div class="tablo-kap"><table class="tufe-tablo"><thead><tr><th>Aylık %</th>${yillar.map((y) => `<th>${y}</th>`).join('')}</tr></thead>
        <tbody>${govde}</tbody><tfoot><tr><th>Yıl birikimli</th>${birikim}</tr></tfoot></table></div>`;
    const not = `En yakın ay üstte, en yeni yıl solda. n-${gecikme} kuralı: bir ayın TÜFE değişimi ${gecikme} ay sonraki hizmet bedeline uygulanır. Kırmızı rakam ${u.esc(kimeYazi)} uygulanan değişim.`;
    const model = () => {
      let alt;
      if (yil) {
        const l = yilAylari.map((a) => H.tufeUygulanan(a)).filter(ok);
        alt = l.length ? `${yil} hizmet bedellerine uygulanan birikimli: ${u.fmtYuzde(l.reduce((c, v) => c * (1 + v), 1) - 1, 2)}` : `${yil} hizmet bedelleri`;
      } else {
        const uyg = H.tufeUygulanan(ay);
        alt = uyg === null ? `${u.ayAd(ay)} için TÜFE girilmedi` : `${u.ayAd(ay)} hizmet bedeline uygulanan: ${u.fmtYuzde(uyg, 2)} (${u.ayAd(H.tufeKaynakAy(ay))} TÜFE · çarpan ${u.fmt(1 + uyg, 4)})`;
      }
      const satirlar = [];
      for (let m = enUst; m >= 1; m--) {
        satirlar.push({ h: [u.AYLAR[m - 1]].concat(yillar.map((y) => {
          const a = `${y}-${iki(m)}`, d = H.tufeDegisim(a);
          return ok(d) ? { y: yz(d), vurgu: kaynaklar.has(a) } : { y: '–', soluk: true };
        })) });
      }
      satirlar.push({ tip: 'toplam', h: ['Yıl birikimli'].concat(birikimV.map((b) => (b ? yz(b.v) + (b.aralik ? ` (${b.aralik})` : '') : '–'))) });
      return {
        ust: GT.ozet.baslik(), baslik: 'TÜFE aylık değişim (%)', alt,
        bolumler: [{ kolonlar: [{ ad: 'Ay' }].concat(yillar.map((y) => ({ ad: y }))), satirlar }],
        not: `n-${gecikme} kuralı: bir ayın TÜFE değişimi ${gecikme} ay sonraki hizmet bedeline uygulanır. Kırmızı hücre ${kimeYazi} uygulanan değişim.`,
        dosya: `tufe-${yil || ay}`,
      };
    };
    return { ust, html, not, model, aciklama: `Aylık değişim % · ${yillar.length} yıl yan yana · en yeni yıl solda` };
  }

  // ---------------------------------------------------------------------
  //  Hizmet bedelleri kartı: üstte tedarikçi ve dağıtım şirketi seçimi; satırlarda il → lokasyon ağacı.
  //  v24 (kullanıcı istedi): sütunlarda yıllar üstte, + / − ile açılıp kapanır (gaz birim fiyatı penceresindeki gibi).
  //  Cari yıl açık (ayları, en yakın ay solda), önceki yıllar kapalı: kapalı yıl tek sütunda yılın son bedelini gösterir
  //  (cari yıl kapatılırsa seçili ayın bedeli). Böylece en son cari ay ile önceki yılın son rakamı hep görünür.
  //  Başlıkta her ayın uygulanan TÜFE'si; ▲▼ yalnız TÜFE dışında değişen (elle girilen) bedellerde. İl satırında,
  //  o ildeki lokasyonların bedeli aynıysa o bedel. Dağıtım şirketleri il adıyla tutulduğu için il = lokasyonun şirketi.
  // ---------------------------------------------------------------------
  const HZ_SEC = 'gt.hizmetSec', HZ_KAPALI = 'gt.hizmetKapali', HZ_YIL = 'gt.pn.hizmetYil';
  g.hizmetKart = function (ay, yil) {
    const H = GT.h;
    const tum = GT.store.veriAylari();
    // gösterilen dönem: seçili aya kadar bütün aylar (yıl görünümünde o yılın sonuna kadar)
    const bitis = yil ? (tum.filter((a) => a.slice(0, 4) === yil).pop() || ay) : ay;
    const tumAy = tum.filter((a) => a <= bitis);
    const cari = bitis.slice(0, 4);
    const yillarL = Array.from(new Set(tumAy.map((a) => a.slice(0, 4)))).sort().reverse(); // en yeni yıl solda
    let YK = {};
    try { YK = JSON.parse(localStorage.getItem(HZ_YIL) || '{}') || {}; } catch (e) { YK = {}; }
    const acikMi = (y) => (Object.prototype.hasOwnProperty.call(YK, y) ? !!YK[y] : y === cari);
    /** Sütunlar: açık yılın ayları (en yeni solda); kapalı yıl tek sütun (yılın son ayı) */
    const sutunlar = () => yillarL.flatMap((y) => {
      const l = tumAy.filter((a) => a.slice(0, 4) === y).reverse();
      return acikMi(y) ? l.map((a, i) => ({ a, y, kapali: false, yb: i === 0 })) : [{ a: l[0], y, kapali: true, yb: true, n: l.length }];
    });
    let sut = sutunlar();
    const bellek = new Map();
    const hz = (a, id) => {
      const an = a + '|' + id;
      if (!bellek.has(an)) { const x = H.hizmet(a, id); bellek.set(an, x && x.h > 0 && !x.eksik ? x.h : null); }
      return bellek.get(an);
    };
    const tufeM = new Map();
    const tufe = (a) => { if (!tufeM.has(a)) tufeM.set(a, H.tufeUygulanan(a)); return tufeM.get(a); };
    /** Kapalı yılın birikimli uygulanan TÜFE'si (o yılın gösterilen aylarında) */
    const yilTufe = (y) => { const l = tumAy.filter((a) => a.slice(0, 4) === y).map(tufe).filter(ok); return l.length ? l.reduce((c, v) => c * (1 + v), 1) - 1 : null; };
    /** Önceki aya göre değişim; uygulanan TÜFE ile aynıysa null (yalnız elle girilen / farklı değişen bedeller işaretlenir).
        Excel'den gelen elle bedellerdeki yuvarlama farkları (0,05 puandan küçük) işaretlenmez: eşik 0,1 puan */
    const farkli = (v, p, a) => {
      if (!ok(v) || !ok(p) || !p) return null;
      const f = v / p - 1, t = tufe(a);
      return Math.abs(f - (ok(t) ? t : 0)) > 1e-3 ? f : null;
    };
    const fYazi = (f) => (Math.abs(f) < 5e-5 ? '= %0' : (f > 0 ? '▲ ' : '▼ ') + u.fmtYuzde(Math.abs(f), 2));
    const fSpan = (f) => (f === null ? '' : `<span class="dg ${Math.abs(f) < 5e-5 ? 'sabit' : f > 0 ? 'artis' : 'azalis'}" title="TÜFE dışında değişim (elle girilen bedel)">${fYazi(f)}</span>`);

    // gösterilen dönemde bedeli olan lokasyonlar
    const sirketSira = new Map(H.sirketler().map((s, i) => [s.ad, i]));
    const siraNo = (s) => (sirketSira.has(s) ? sirketSira.get(s) : 999);
    const ilSirala = (a, b) => siraNo(a) - siraNo(b) || u.karsilastir(a, b);
    const aday = lokasyonlar().filter((l) => l.ted && l.sirket && tumAy.some((a) => ok(hz(a, l.id))));
    const sirketler = Array.from(new Set(aday.map((l) => l.sirket))).sort(ilSirala);
    const tedSay = new Map();
    aday.forEach((l) => tedSay.set(l.ted, (tedSay.get(l.ted) || 0) + 1));
    const tedler = Array.from(tedSay.keys()).sort((a, b) => tedSay.get(b) - tedSay.get(a) || u.karsilastir(a, b));
    // seçim: önce tedarikçi (birden çok), sonra dağıtım şirketi (birden çok); boş liste = Tümü.
    // Tedarikçi değişince dağıtım şirketi Tümü olur: tedarikçinin bütün il ve lokasyonları görünür (kullanıcı istedi)
    let S = {};
    try { S = JSON.parse(localStorage.getItem(HZ_SEC) || '{}') || {}; } catch (e) { S = {}; }
    const listele = (v) => (Array.isArray(v) ? v : v ? [v] : []); // eski kayıt tek seçimdi (ted / sirket)
    S = { teds: listele(S.teds !== undefined ? S.teds : S.ted).filter((t) => tedler.includes(t)), iller: listele(S.iller !== undefined ? S.iller : S.sirket).filter((s) => sirketler.includes(s)) };
    let kapali = [];
    try { kapali = JSON.parse(localStorage.getItem(HZ_KAPALI) || '[]') || []; } catch (e) { kapali = []; }
    const uyar = (l, iller, teds) => (!iller.length || iller.includes(l.sirket)) && (!teds.length || teds.includes(l.ted));
    const say = (iller, teds) => aday.filter((l) => uyar(l, iller, teds)).length;

    /** İl → lokasyon ağacı (seçime göre). Her satırda v: sütun değerleri, p: açık sütunlarda bir önceki ayın değeri.
        İl satırının bedeli, lokasyonların hepsi aynıysa o bedel */
    function agac() {
      const m = new Map();
      for (const l of aday) {
        if (!uyar(l, S.iller, S.teds)) continue;
        if (!m.has(l.sirket)) m.set(l.sirket, []);
        m.get(l.sirket).push(l);
      }
      const ortak = (dizi) => (dizi.length && dizi.every((v) => ok(v) && Math.abs(v - dizi[0]) < 5e-5) ? dizi[0] : null);
      const oncAy = (c) => { const p = u.ayKaydir(c.a, -1); return !c.kapali && tum.includes(p) ? p : null; };
      return Array.from(m.keys()).sort(ilSirala).map((il) => {
        const satirlar = m.get(il).sort((a, b) => u.karsilastir(a.lokasyon, b.lokasyon) || u.karsilastir(a.ted, b.ted))
          .map((l) => ({ l, v: sut.map((c) => hz(c.a, l.id)), p: sut.map((c) => { const p = oncAy(c); return p ? hz(p, l.id) : null; }) }));
        return { il, satirlar, v: sut.map((_, i) => ortak(satirlar.map((s) => s.v[i]))), p: sut.map((_, i) => ortak(satirlar.map((s) => s.p[i]))) };
      });
    }
    /** satırdaki en eski (sağdaki) ve en yeni (soldaki) bedel arası toplam değişim */
    const donemFark = (r) => { const l = r.v.filter(ok); return l.length > 1 ? oran(l[l.length - 1], l[0]) : null; };
    const ekYazi = (l) => [S.teds.length === 1 ? '' : l.ted, l.gaz].filter(Boolean).join(' · ');
    const sutAd = (c) => (c.kapali ? `${c.y} son (${ayKisa(c.a)})` : ayYil(c.a));

    const k = u.el(`<div class="kart tufe-kart hizmet-kart"><div class="trend-bas"><h3>Hizmet bedelleri</h3><span class="soluk kucuk daktilo">LNG / CNG · birim bedel TL/Sm3 · KDV hariç</span></div>
      <div class="hz-sec pn-secenek">
        <div class="kademe-sec ted-sec birincil pn-grup" role="group" aria-label="Tedarikçi seçimi, birden çok seçilebilir" data-tur="ted"></div>
        <div class="kademe-sec ted-sec pn-grup" role="group" aria-label="Dağıtım şirketi seçimi, birden çok seçilebilir" data-tur="sirket"></div>
      </div>
      <div class="hz-tablo"></div>
      <div class="trend-not soluk kucuk">Önce tedarikçi seçin: o tedarikçinin bütün il ve lokasyonları gelir; birden çok tedarikçi seçilebilir. Dağıtım şirketi seçimi ili daraltır. Satırlarda il → lokasyon; üstte yıllar: cari yıl açık (aylar, en yakın ay solda), önceki yıllar kapalıyken yılın son bedelini gösterir, yılın yanındaki + / − ile açılıp kapanır. TÜFE satırı o ayın bedellerine uygulanan oran (kapalı yılda yılın birikimlisi); ▲▼ yalnız TÜFE dışında değişen (elle girilen) bedellerde. Değişim: en sağdaki sütundan seçili aya. İl satırındaki rakam, o ildeki bütün lokasyonların bedeli aynıysa yazılır. İl adına tıklayınca lokasyonlar açılır / kapanır.</div></div>`);

    // seçimle kesişmeyen dağıtım şirketi düğmesi soluk; tıklanırsa tedarikçi "Tümü" olur
    const cip = (tur, deger, yazi, n, aktif) => `<button type="button" class="kd-cip ${deger ? '' : 'hepsi'} ${aktif ? 'aktif' : ''} ${n ? '' : 'bos'}" data-${tur}="${u.esc(deger)}" aria-pressed="${aktif}"${n ? '' : ' title="Seçili tedarikçinin bu ilde lokasyonu yok; tıklayınca tedarikçi Tümü olur"'}>${aktif && deger ? '✓ ' : ''}${u.esc(yazi)} <small>${n}</small></button>`;
    /** Tablonun başındaki belirgin başlık: hangi tedarikçi(ler), hangi iller, kaç il / lokasyon */
    function baslikHtml(ag) {
      const nLok = ag.reduce((t, il) => t + il.satirlar.length, 0);
      let ad;
      if (!S.teds.length) ad = '<span class="hzb-et">Tedarikçi</span><b class="hzb-ad">Tüm tedarikçiler</b>';
      else if (S.teds.length === 1) ad = `<span class="hzb-et">Seçili tedarikçi</span><b class="hzb-ad">${u.esc(S.teds[0])}</b>`;
      else ad = `<span class="hzb-et">${S.teds.length} tedarikçi seçildi</span><span class="hzb-cipler">${S.teds.map((t) => `<b class="hzb-cip">${u.esc(t)} <small>${say(S.iller, [t])} lokasyon</small></b>`).join('<span class="hzb-arti">+</span>')}</span>`;
      const kapsam = S.iller.length ? `yalnız ${S.iller.map(u.esc).join(', ')}` : S.teds.length === 1 ? 'tedarikçinin bütün il ve lokasyonları' : S.teds.length ? 'seçili tedarikçilerin bütün il ve lokasyonları' : 'bütün il ve lokasyonlar';
      return `<div class="hz-baslik ${S.teds.length ? 'secimli' : ''}"><div class="hzb-sol">${ad}</div><div class="hzb-ozet">${kapsam} · <b>${ag.length} il · ${nLok} lokasyon</b></div></div>`;
    }
    function ciz() {
      sut = sutunlar();
      k.querySelector('[data-tur=ted]').innerHTML = '<span class="et">1 · Tedarikçi<small>birden çok seçilebilir</small></span>'
        + cip('ted', '', 'Tümü', aday.length, !S.teds.length) + tedler.map((t) => cip('ted', t, t, say([], [t]), S.teds.includes(t))).join('');
      k.querySelector('[data-tur=sirket]').innerHTML = '<span class="et">2 · Dağıtım şirketi<small>il</small></span>'
        + cip('sirket', '', 'Tümü', say([], S.teds), !S.iller.length) + sirketler.map((s) => cip('sirket', s, s, say([s], S.teds), S.iller.includes(s))).join('');
      const kap = k.querySelector('.hz-tablo');
      const ag = agac();
      if (!sut.length || !ag.length) { kap.innerHTML = baslikHtml([]) + '<div class="grafik-bos">Bu seçim için hizmet bedeli yok</div>'; return; }
      const ilk = sut[sut.length - 1].a, son = sut[0].a;
      const sec = (c) => (!yil && !c.kapali && c.a === ay ? 'sec' : '');
      const cls = (c, i) => [sec(c), c.kapali ? 'kapali' : '', c.yb && i ? 'yb' : ''].filter(Boolean).join(' ');
      const farkHucre = (f) => `<td class="dgk ${f === null ? '' : f > 5e-5 ? 'artis' : f < -5e-5 ? 'azalis' : ''}">${oranYazi(f)}</td>`;
      const hucre = (r, i) => {
        const c = sut[i], v = r.v[i];
        if (!ok(v)) return `<td class="${cls(c, i)}"><span class="bos">–</span></td>`;
        return `<td class="${cls(c, i)}"${c.kapali ? ` title="${u.esc(`${c.y} son bedel · ${u.ayAd(c.a)}`)}"` : ''}>${c.kapali ? '' : fSpan(farkli(v, r.p[i], c.a))}${u.fmt(v, 4)}</td>`;
      };
      let govde = '';
      for (const il of ag) {
        const kp = kapali.includes(il.il);
        govde += `<tr class="il-satir ${kp ? 'kapali' : ''}" data-il="${u.esc(il.il)}"><th title="Lokasyonları ${kp ? 'göster' : 'gizle'}"><button type="button" class="ac-kapa" aria-expanded="${!kp}">${kp ? '+' : '−'}</button>${u.esc(il.il)}<small>${il.satirlar.length} lokasyon</small></th>`
          + sut.map((c, i) => (ok(il.v[i]) ? hucre(il, i) : `<td class="${cls(c, i)} cesitli" title="Bu ildeki lokasyonların bedeli farklı"></td>`)).join('')
          + farkHucre(donemFark(il)) + '</tr>';
        il.satirlar.forEach((s, j) => {
          const ek = ekYazi(s.l);
          govde += `<tr class="lok-satir ${kp ? 'gizli' : ''}" data-ust="${u.esc(il.il)}"><th title="${u.esc(s.l.lokasyon + (ek ? ' · ' + ek : ''))}"><span class="dal">${j === il.satirlar.length - 1 ? '└' : '├'}</span>${u.esc(s.l.lokasyon)}${ek ? `<small>${u.esc(ek)}</small>` : ''}</th>`
            + sut.map((c, i) => hucre(s, i)).join('') + farkHucre(donemFark(s)) + '</tr>';
        });
      }
      const n = ag.reduce((t, il) => t + il.satirlar.length, 0);
      const hepsiKapali = ag.every((il) => kapali.includes(il.il));
      const gr = yillarL.map((y) => ({ y, l: sut.filter((c) => c.y === y), n: tumAy.filter((a) => a.slice(0, 4) === y).length, ac: acikMi(y) }));
      kap.innerHTML = `<div class="hz-arac">${baslikHtml(ag)}<button type="button" class="btn kucuk" data-hz="hepsi" title="${n} lokasyon">${hepsiKapali ? 'Lokasyonları aç' : 'Lokasyonları kapat'}</button></div>
        <div class="tablo-kap"><table class="tufe-tablo hizmet-tablo fd-yilli" style="--n:${sut.length}">
        <colgroup><col class="c-ad">${sut.map(() => '<col>').join('')}<col class="c-dg"></colgroup>
        <thead>
          <tr class="yil-bas fd-yillar"><th>Yıl</th>${gr.map((x, i) => `<th colspan="${x.l.length}" class="fd-yil${i ? ' yb' : ''}" scope="colgroup"><button type="button" class="fd-ac" data-hyil="${x.y}" aria-expanded="${x.ac}" title="${x.ac ? `${x.y}: yalnız yılın son bedeli` : `${x.y}: bütün ayları aç`}">${x.ac ? '−' : '+'}</button>${x.y}<small>${x.ac ? `${x.n} ay` : `son · ${u.esc(ayKisa(x.l[0].a))}`}</small></th>`).join('')}<th class="dgk">Değişim</th></tr>
          <tr class="ay-bas"><th>TL/Sm3</th>${sut.map((c, i) => `<th class="${[sec(c) ? 'secili' : '', c.kapali ? 'kapali' : '', c.yb && i ? 'yb' : ''].filter(Boolean).join(' ')}" title="${u.esc(u.ayAd(c.a))}${c.kapali ? ' · yılın son bedeli' : sec(c) ? ' · seçili ay' : ''}">${c.kapali ? `Son<small>${ayKisa(c.a)}</small>` : ayKisa(c.a)}</th>`).join('')}<th class="dgk"><small>${ayYil(ilk)} → ${ayYil(son)}</small></th></tr>
          <tr class="tufe-bas"><th>Uygulanan TÜFE</th>${sut.map((c, i) => { const t = c.kapali ? yilTufe(c.y) : tufe(c.a); return `<td class="${cls(c, i)}"${c.kapali ? ` title="${u.esc(`${c.y} yılında uygulanan birikimli TÜFE`)}"` : ''}>${ok(t) ? (c.kapali ? 'Σ ' : '') + u.fmtYuzde(t, 2) : '–'}</td>`; }).join('')}<td class="dgk"></td></tr>
        </thead><tbody>${govde}</tbody></table></div>`;
    }

    // paylaş: ekrandaki ağaç (bütün lokasyonlar açık) ve sütunlar (kapalı yıllar "son")
    const model = () => {
      const ag = agac();
      const ilk = sut.length ? sut[sut.length - 1].a : ay, son = sut.length ? sut[0].a : ay;
      const vurgu = (c) => !yil && !c.kapali && c.a === ay;
      const hucre = (r, i) => { const c = sut[i], v = r.v[i], f = c.kapali ? null : farkli(v, r.p[i], c.a); return Object.assign({ y: ok(v) ? u.fmt(v, 4) : '–', vurgu: vurgu(c) && ok(v), soluk: !ok(v) }, f === null ? {} : { d: fYazi(f), dTip: f > 0 ? 'artis' : 'azalis' }); };
      const satirlar = [{ tip: '', h: ['Uygulanan TÜFE'].concat(sut.map((c) => { const t = c.kapali ? yilTufe(c.y) : tufe(c.a); return { y: ok(t) ? (c.kapali ? 'Σ ' : '') + u.fmtYuzde(t, 2) : '–', soluk: true }; })).concat([{ y: '', soluk: true }]) }];
      for (const il of ag) {
        satirlar.push({ tip: 'grup', h: [`${il.il} · ${il.satirlar.length} lokasyon`].concat(sut.map((c, i) => (ok(il.v[i]) ? hucre(il, i) : { y: '', soluk: true }))).concat([oranYazi(donemFark(il))]) });
        for (const s of il.satirlar) {
          const ek = ekYazi(s.l);
          satirlar.push({ tip: 'alt', h: [`${s.l.lokasyon}${ek ? ` (${ek})` : ''}`].concat(sut.map((c, i) => hucre(s, i))).concat([oranYazi(donemFark(s))]) });
        }
      }
      const uyg = yil ? null : H.tufeUygulanan(ay);
      return {
        ust: GT.ozet.baslik(),
        baslik: `Hizmet bedelleri · ${S.teds.length ? S.teds.join(' + ') : 'tüm tedarikçiler'} · ${S.iller.length ? S.iller.join(', ') : 'bütün iller'}`,
        alt: `LNG / CNG birim hizmet bedeli · TL/Sm3 · KDV hariç · ${yil ? yil + ' yılı' : `${u.ayAd(ay)} bedellerine uygulanan TÜFE ${uyg === null ? 'girilmedi' : u.fmtYuzde(uyg, 2)}`}`,
        bolumler: [{ kolonlar: [{ ad: 'İl · lokasyon' }].concat(sut.map((c) => ({ ad: sutAd(c) }))).concat(sut.length ? [{ ad: `Değişim ${ayYil(ilk)} → ${ayYil(son)}` }] : []), satirlar }],
        not: 'En yeni ay solda; kapalı yıllar yılın son bedeliyle. ▲▼ yalnız TÜFE dışında değişen (elle girilen) bedellerde; il satırındaki rakam, o ildeki bütün lokasyonların bedeli aynıysa yazılır.',
        dosya: `hizmet-bedelleri-${S.teds.length ? S.teds.join('-') : 'tum'}-${S.iller.length ? S.iller.join('-') : 'tum'}-${yil || ay}`,
      };
    };
    k.querySelector('.trend-bas').appendChild(GT.paylas.buton(model));
    const seciKaydet = () => localStorage.setItem(HZ_SEC, JSON.stringify(S));
    const kapaliKaydet = () => localStorage.setItem(HZ_KAPALI, JSON.stringify(kapali));
    k.addEventListener('click', (e) => {
      const degistir = (l, v) => (!v ? [] : l.includes(v) ? l.filter((x) => x !== v) : l.concat(v));
      // yıl aç / kapa (+ / −): seçim saklanır, odak aynı düğmede kalır
      const yb = e.target.closest('[data-hyil]');
      if (yb) {
        const y = yb.dataset.hyil;
        YK[y] = !acikMi(y);
        localStorage.setItem(HZ_YIL, JSON.stringify(YK));
        ciz();
        const nb = k.querySelector(`[data-hyil="${y}"]`); if (nb) nb.focus();
        return;
      }
      const sb = e.target.closest('[data-sirket]');
      if (sb) {
        const v = sb.dataset.sirket;
        if (v && !S.iller.includes(v) && !say([v], S.teds)) S.teds = []; // seçili tedarikçinin o ilde lokasyonu yok
        S.iller = sirketler.filter((x) => degistir(S.iller, v).includes(x));
        seciKaydet(); ciz(); return;
      }
      const tb = e.target.closest('[data-ted]');
      if (tb) { S.teds = tedler.filter((x) => degistir(S.teds, tb.dataset.ted).includes(x)); S.iller = []; seciKaydet(); ciz(); return; }
      if (e.target.closest('[data-hz=hepsi]')) {
        const iller = agac().map((il) => il.il);
        kapali = iller.every((x) => kapali.includes(x)) ? kapali.filter((x) => !iller.includes(x)) : Array.from(new Set(kapali.concat(iller)));
        kapaliKaydet(); ciz(); return;
      }
      const ilr = e.target.closest('tr.il-satir th');
      if (ilr) { const ad = ilr.parentElement.dataset.il; kapali = kapali.includes(ad) ? kapali.filter((x) => x !== ad) : kapali.concat(ad); kapaliKaydet(); ciz(); }
      // aya tıklamak sayfanın ayını değiştirmez (kullanıcı istedi)
    });
    ciz();
    return k;
  };
})();
