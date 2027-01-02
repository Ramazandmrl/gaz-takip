/* Gaz Takip Programı - fiyat geçmişi: veri, ortak görünümler ve Botaş fiyat geçmişi (v40; ekranları v41 ve v42'de yenilendi, kullanıcı istedi)
   LNG/CNG hizmet bedeli ve sistem kullanım bedeli ekranları tarife-hizmet.js'te, "TÜFE hesaplama" defteri tarife-defter.js'tedir.
   Kaynak: "AYLIK GAZ FİYATLARI" klasöründeki fiyat hesaplama dosyaları (2005'ten bugüne). Veri veri/tarife.json'dadır
   (şirket verisi: kod deposuna girmez). Masaüstünde veri\tarife.js'ten okunur, telefona GitHub senkronuyla gelir.

   Veri: { surum, ilk, son, fiyat: [{ id, ad, grup: 'boru'|'cng'|'kapali', kat: [programdaki kategori], d: [[tarih, TL/Sm3]], ayni, bit, not }],
           otv: [[tarih, TL/Sm3]],
           skb: { araliklar: [[kademe aralığı]], sirketler: [{ id, ad, kod, sirketler, d: [[tarih, aralık no, SKB…]], eski: { ad, d: [[ay, TL, cent, kur]] | sifir } }] } }

   Başka sayfaların kullanacağı işlevler (hepsi TL/Sm3 verir; ekrandaki Sm3 | kWh seçiminden etkilenmez):
   - GT.tarife.fiyat('Konut', '2012-05')   → o ayın Botaş fiyatı (ÖTV hariç); üçüncü değer 'o1' ÖTV, 'top' ÖTV dahil
   - GT.tarife.skb('Konya', '2026-11')     → { v: [6 kademe], ar: [kademe aralıkları], t, hesap } (KDV ve ÖTV hariç)
   - GT.tarife.skb('Konya', '2026-11', 3)  → 3. kademenin bedeli (sayı). v42: kademeler EPDK kademesidir (1-6); dosyalardaki ilk kademe
                                             (0-100.000 Sm3) 1. ve 2. kademeye ayrılır, bedelleri aynıdır */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const T = (GT.tarife = {});
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const iki = (n) => String(n).padStart(2, '0');
  const veri = () => GT.S.tarife;
  T.var = () => !!(veri() && Array.isArray(veri().fiyat));
  T.skbVar = () => !!(veri() && veri().skb && Array.isArray(veri().skb.sirketler));

  // ---------------------------------------------------------------------
  //  Yükleme: yalnız masaüstü programı (file://) ve yerel sunucuda; daha yeni sürümse depoya yazılır ve senkronla paylaşılır
  // ---------------------------------------------------------------------
  T.yerel = () => location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  T.getir = async function () {
    if (GT.store.bosMu() || !T.yerel()) return false;
    const yeni = await new Promise((coz) => {
      const s = document.createElement('script');
      const bitti = () => { clearTimeout(z); s.remove(); coz(window.GT_TARIFE || null); };
      const z = setTimeout(bitti, 10000);
      s.onload = bitti; s.onerror = bitti;
      s.src = '../veri/tarife.js?t=' + Date.now();
      document.head.appendChild(s);
    });
    delete window.GT_TARIFE;
    if (!yeni || !Array.isArray(yeni.fiyat)) return false;
    if (veri() && String(veri().surum || '') >= String(yeni.surum || '')) return false;
    const m = GT.S.meta[GT.store.TARIFE];
    await GT.store.dosyaYaz(GT.store.TARIFE, yeni, { sha: m ? m.sha : null, dirty: true });
    return true;
  };

  // ---------------------------------------------------------------------
  //  Tarih yazıları
  // ---------------------------------------------------------------------
  const AY3 = u.AYLAR.map((a) => a.slice(0, 3));
  const gunAy = (t) => `${+t.slice(8, 10)} ${AY3[+t.slice(5, 7) - 1]}`;
  /** '2026-04-04' → '4 Nisan 2026'; ayın 1'i ya da günü bilinmeyen → 'Nisan 2026' */
  const tarihYazi = (x) => (x.gunsuz || +x.t.slice(8, 10) === 1 ? u.ayAd(x.t.slice(0, 7)) : `${+x.t.slice(8, 10)} ${u.ayAd(x.t.slice(0, 7))}`);
  const es = (x, y) => Math.abs(x - y) < 2e-6;

  // ---------------------------------------------------------------------
  //  Fiyat serileri: dosyalardaki geçmiş + programdaki aylar
  //  Programda o ay için girilmiş fiyat dosyadakiyle aynıysa değişimin günü korunur; farklıysa programdaki geçerlidir.
  //  Programda açılan yeni aylar geçmişe kendiliğinden eklenir.
  // ---------------------------------------------------------------------
  const GRUP = ['boru', 'cng', 'kapali']; // boru hattı kademeleri, CNG kademeleri, kapanan tarifeler
  T.seriler = function () {
    const l = T.var() ? veri().fiyat.slice() : [];
    // programda sonradan eklenen kademeler (dosyada yok) de listelenir
    for (const k of (GT.S.ana && GT.S.ana.kategoriler) || []) {
      if (k.tip === 'Taşıma' || l.some((s) => (s.kat || []).includes(k.ad))) continue;
      l.push({ id: k.ad, ad: k.ad, grup: /^CNG\s/i.test(k.ad) ? 'cng' : 'boru', kat: [k.ad], d: [] });
    }
    return l;
  };
  T.bul = (id) => T.seriler().find((s) => s.id === id || (s.kat || []).includes(id)) || null;
  const hamSeri = (s) => (s.ayni ? (veri().fiyat.find((x) => x.id === s.ayni) || {}).d || [] : s.d || []);
  /** Programda o kademe için girilmiş (devralınmamış) fiyatlar: [{ ay, a: 1. fiyat, b: 2. fiyat ya da null }] */
  function programdan(s, otv) {
    const l = [], D = GT.S.donem;
    for (const ay of Object.keys(D).sort()) {
      const bf = D[ay] && D[ay].botasFiyat;
      const f = bf && (s.kat || []).map((k) => bf[k]).find(Boolean);
      if (!f) continue;
      const a = otv ? f.o1 : f.f1, b = otv ? f.o2 : f.f2;
      if (ok(a) && a > 0) l.push({ ay, a, b: ok(b) && b > 0 ? b : null });
    }
    return l;
  }
  function birlestir(taban, prog) {
    let l = taban.map((x) => ({ t: x[0], v: x[1] }));
    const gecerli = (g) => { let v = null; for (const x of l) if (x.t <= g) v = x.v; else break; return v; };
    for (const p of prog) {
      const b = p.ay + '-01', s = p.ay + '-31', g0 = gecerli(b), ic = l.filter((x) => x.t > b && x.t <= s);
      const var1 = (v) => (g0 !== null && es(g0, v)) || ic.some((x) => es(x.v, v));
      const aUy = var1(p.a) || (g0 === null && ic.length > 0); // kademe ay içinde başlamış: ilk fiyat önceki tarifeden
      if (aUy && (p.b === null || var1(p.b))) continue;
      l = l.filter((x) => !(x.t >= b && x.t <= s));
      l.push({ t: b, v: p.a });
      if (p.b !== null && !es(p.a, p.b)) l.push({ t: p.ay + '-15', v: p.b, gunsuz: true });
      l.sort((x, y) => (x.t < y.t ? -1 : 1));
    }
    return l;
  }
  /** Değer değişmeyen kayıtları atar; o: önceki değer (ilk kayıtta null) */
  function sadelestir(l) {
    const s = [];
    for (const x of l) { const o = s.length ? s[s.length - 1].v : null; if (o === null || !es(o, x.v)) s.push(Object.assign({}, x, { o })); }
    return s;
  }
  /** Bir kademenin bütün değişimleri, eskiden yeniye: [{ t, v, o }]. alan: 'f1' fiyat (ÖTV hariç), 'o1' ÖTV, 'top' ÖTV dahil */
  T.olaylar = function (id, alan = 'f1') {
    const s = typeof id === 'object' ? id : T.bul(id);
    if (!s) return [];
    const fiyat = birlestir(hamSeri(s), programdan(s, false));
    if (!fiyat.length) return [];
    const kes = (l) => (s.bit ? l.filter((x) => x.t <= s.bit) : l);
    if (alan === 'f1') return kes(sadelestir(fiyat));
    const otv = birlestir((T.var() && veri().otv) || [], programdan(s, true));
    const al = (l, t) => { let v = null; for (const x of l) if (x.t <= t) v = x.v; else break; return v; };
    const ilk = fiyat[0].t;
    const gunler = new Map();
    for (const x of fiyat.concat(otv)) if (x.t >= ilk) gunler.set(x.t, gunler.get(x.t) === false ? false : !!x.gunsuz);
    gunler.set(ilk, !!fiyat[0].gunsuz);
    const l = Array.from(gunler.keys()).sort().map((t) => {
      const f = al(fiyat, t), o = al(otv, t);
      return { t, v: alan === 'o1' ? o : ok(f) && ok(o) ? u.yuvarla(f + o, 6) : f, gunsuz: gunler.get(t) };
    }).filter((x) => ok(x.v));
    return kes(sadelestir(l));
  };
  /** Geçmişin son ayı: programdaki son ay ile dosyaların son ayından büyük olan */
  T.sonAy = () => { const a = GT.store.veriAylari().pop() || '', b = (T.var() && veri().son) || ''; return a > b ? a : b; };
  /** Değişimlerden ay ay liste: ayın gün'ünde ('-15' ya da '-31') geçerli değer o ayın değeridir.
      [{ ay, v, o: önceki ayın değeri, ev: bu ayın değişimleri }] */
  function aylaraBol(ol, son, gun) {
    const l = [];
    if (!ol.length) return l;
    let ay = ol[0].t.slice(0, 7), i = 0, v = null;
    if (ol[0].t > ay + gun) ay = u.ayKaydir(ay, 1);
    for (; ay <= son; ay = u.ayKaydir(ay, 1)) {
      const ev = [], o = v;
      while (i < ol.length && ol[i].t <= ay + gun) { ev.push(ol[i]); v = ol[i].v; i++; }
      l.push({ ay, v, o, ev });
    }
    return l;
  }
  /** Bir kademenin ay ay fiyatları: ayın 15'inde geçerli fiyat (ayın son günü değişen fiyat ertesi ayın değişimidir) */
  T.aylar = function (id, alan, son = T.sonAy()) {
    const s = typeof id === 'object' ? id : T.bul(id);
    return s ? aylaraBol(T.olaylar(s, alan), s.bit && s.bit.slice(0, 7) < son ? s.bit.slice(0, 7) : son, '-15') : [];
  };
  /** Bir kademenin bir aydaki fiyatı (bkz. dosya başı) */
  T.fiyat = function (id, ay, alan = 'f1') {
    const x = T.aylar(id, alan, ay).pop();
    return x && x.ay === ay ? x.v : null;
  };

  // ---------------------------------------------------------------------
  //  Sm3 | kWh | Sm3 + kWh (v42-v43, kullanıcı istedi): fiyat yazan ekranların tepesindeki düğme. "Sm3 + kWh"de iki birim alt alta yazar. kWh fiyatı = Sm3 fiyatı ÷ 10,64 (Botaş tarifesi ve
  //  fiyat dosyalarındaki katsayı), virgülden sonra 6 hane (kullanıcı istedi). Yuvarlanmamış değer tutulur: oranlar kaymaz.
  //  Seçim bu cihazda saklanır (gt.birim) ve bütün fiyat ekranlarında geçerlidir
  // ---------------------------------------------------------------------
  const BIRIM = 'gt.birim';
  let birimMod = null;
  const BR = (GT.birim = {
    KATSAYI: 10.64,
    /** 'sm3' | 'kwh' | 'iki' (üstte Sm3, altında kWh) */
    mod() { if (birimMod === null) { let v = ''; try { v = localStorage.getItem(BIRIM); } catch (e) { /* kapalı */ } birimMod = v === 'kwh' || v === 'iki' ? v : 'sm3'; } return birimMod; },
    yenile() { birimMod = null; },
    sec(v) { birimMod = v === 'kwh' || v === 'iki' ? v : 'sm3'; try { localStorage.setItem(BIRIM, birimMod); } catch (e) { /* dolu */ } },
    /** fn'i verilen birimle çalıştırır: giriş sekmelerinin Sm3 ⇄ kWh simgesi buradaki genel seçimden ayrıdır (v44) */
    ile(v, fn) { const e = BR.mod(); birimMod = v; try { return fn(); } finally { birimMod = e; } },
    kwhMi: () => BR.mod() === 'kwh',
    iki: () => BR.mod() === 'iki',
    kwh: (v) => (ok(v) ? v / 10.64 : v),
    /** Seçili birimdeki değer */
    al: (v) => (BR.kwhMi() ? BR.kwh(v) : v),
    /** Üstte yazan rakamın birimi */
    tek: () => (BR.kwhMi() ? 'TL/kWh' : 'TL/Sm3'),
    ad: () => (BR.iki() ? 'TL/Sm3 ve TL/kWh' : BR.tek()),
    /** "Sm3 + kWh"de rakamın altına yazılan kWh karşılığı (v: TL/Sm3); öbür seçimlerde boş */
    altYazi: (v) => (BR.iki() && ok(v) ? u.fmt(BR.kwh(v), 6) : ''),
    altHtml: (v) => { const y = BR.altYazi(v); return y ? `<span class="kw">${y}</span>` : ''; },
    /** Tablonun üstündeki açıklama: hangi rakam hangi birim */
    acikla: ([ust, alt] = ['TL/Sm3', 'TL/kWh']) => (BR.iki() ? `<span class="tg-bracik">üstte <b>${ust}</b> · altında <b class="kw">${alt}</b></span>` : ''),
    /** Basamak: Sm3'te verilen, kWh'te hep 6 */
    bas: (b) => (BR.kwhMi() ? 6 : b),
    rozet: (ek) => (BR.iki() ? u.birimRozet('fiyat') + u.birimRozet('kwh', ek) : u.birimRozet(BR.kwhMi() ? 'kwh' : 'fiyat', ek)),
    /** Dar kutu başlığı (Hızlı bilgi): ikisi bir arada seçiliyken birimler rakamların yanında yazar, başlıkta yalnız ek kalır */
    rozetKisa: (ek) => (BR.iki() ? `<span class="hb-ek">${u.esc(ek || '')}</span>` : BR.rozet(ek)),
    simge: '<svg viewBox="0 0 12 16" width="9" height="12" aria-hidden="true"><path d="M7 0 0 9h4.5L4 16l8-10H7z" fill="currentColor"/></svg>',
    cevirSimge: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2.5 5.5h10M9.8 2.6l2.9 2.9-2.9 2.9M13.5 10.5h-10M6.2 7.6l-2.9 2.9 2.9 2.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    /** Sm3 | ⚡ kWh | Sm3 + kWh düğmesi; tıklama: closest('[data-birim]') → BR.sec(...) */
    dugme: () => `<span class="birim-sec" role="group" aria-label="Fiyat birimi">${[['sm3', 'Sm3', 'Fiyatları Sm3 başına göster'], ['kwh', BR.simge + 'kWh', 'Fiyatları kWh başına göster (Sm3 fiyatı ÷ 10,64)'], ['iki', 'Sm3 + kWh', 'İkisini alt alta göster: üstte Sm3, altında kWh fiyatı']].map(([v, y, i]) => `<button type="button" data-birim="${v}" class="${v === BR.mod() ? 'aktif' : ''}" aria-pressed="${v === BR.mod()}" title="${i}">${y}</button>`).join('')}</span>`,
  });

  // ---------------------------------------------------------------------
  //  Yazı ve hücre yardımcıları
  // ---------------------------------------------------------------------
  const oran = (o, v) => (ok(o) && ok(v) && o ? v / o - 1 : null);
  const oranYazi = (f, b = 2) => (f === null ? '–' : Math.abs(f) < 5e-5 ? '%0' : (f > 0 ? '▲ ' : '▼ ') + u.fmtYuzde(Math.abs(f), b));
  const oranSinif = (f) => (f === null || Math.abs(f) < 5e-5 ? '' : f > 0 ? 'artis' : 'azalis');
  /** Ekranda iki değer aynı mı (kWh değerleri on kat küçüktür) */
  const ayniD = (x, y) => Math.abs(x - y) < (BR.kwhMi() ? 1.9e-7 : 2e-6);
  const cip = (veriAd, deger, yazi, aktif, ipucu) => `<button type="button" class="kd-cip${aktif ? ' aktif' : ''}" data-${veriAd}="${u.esc(deger)}" aria-pressed="${!!aktif}"${ipucu ? ` title="${u.esc(ipucu)}"` : ''}>${u.esc(yazi)}</button>`;
  const grupHtml = (ad, ic, sinif = '', altYazi = '') => `<div class="pn-grup ${sinif}${/ /.test(ad) && ad.length > 12 ? ' uzun-et' : ''}" role="group" aria-label="${u.esc(ad)}"><span class="et">${u.esc(ad)}${altYazi ? `<small>${u.esc(altYazi)}</small>` : ''}</span>${ic}</div>`;
  const ayYil = (ay) => `${AY3[+ay.slice(5, 7) - 1]} ${ay.slice(0, 4)}`;
  const ALAN = { f1: { y: 'ÖTV hariç', ne: 'Fiyat' }, o1: { y: 'ÖTV', ne: 'ÖTV' }, top: { y: 'ÖTV dahil', ne: 'Fiyat' } };
  T.ALAN = ALAN;

  // seçimler bu cihazda saklanır
  const KAYIT = 'gt.tarife';
  let secim = null;
  const D = () => {
    if (!secim) { try { secim = JSON.parse(localStorage.getItem(KAYIT) || '{}') || {}; } catch (e) { secim = {}; } }
    return secim;
  };
  const sakla = (x) => { Object.assign(D(), x); try { localStorage.setItem(KAYIT, JSON.stringify(secim)); } catch (e) { /* dolu */ } };
  T.secim = D; T.sakla = sakla;
  /** Saklı seçimler dışarıdan değişti (açılış görünümü): yeniden okunsun */
  T.secimYenile = () => { secim = null; BR.yenile(); };

  // =====================================================================
  //  Ortak ekran (v41-v42, kullanıcı istedi). Botaş fiyat geçmişi, LNG/CNG hizmet ve sistem kullanım bedelleri aynı düzendedir:
  //  ne gösterildiği (kırmızı) ve birim → seçim → görünüm → çerçeveli tablolar. Her tablonun kendi "Paylaş"ı hemen üstündedir; birden
  //  çok tablo varsa en üstte "Tüm tabloları paylaş", sayfanın sağ üstünde bütün ekranı paylaşan "Sayfayı paylaş" durur.
  //  Oranlar rakamın altında ve küçük; tablo içeriği kadar geniştir, ekrana yayılmaz; çubuk yoktur.
  //
  //  Seri: { id, ad, renk: 0-7, cizgi: kesik çizgi deseni, ol: değişimler, ay: ay ay liste, m: ay → kayıt, not, alt, altYaz, birimsiz }
  //  Bağlam c: { ay: vurgulanan ay, son: son ay, ilk: gösterilen ilk ay ('' hepsi), bas: basamak, ad: sütun adı ('Kademe' | 'Şirket'),
  //              deger: değerin adı ('Fiyat' | 'Bedel'), anahtar: açık yılların saklandığı ad,
  //              ortak: aynı oranı (TÜFE) her hücrede değil bir kez yaz, tol: oranların aynı sayılacağı fark }
  // =====================================================================
  const RENK = ['#2574D2', '#C77A12', '#2F9E4B', '#8B5CD6', '#D1407A', '#1590B0', '#8A8F1E', '#A0592F']; // v58: ilk çizgi programın mavisi; açıkta ve koyuda okunur, sıra renk körlüğünde de ayırt edilecek biçimde ölçülerek seçildi
  const oranKisa = (f) => (f === null || Math.abs(f) < 5e-5 ? '' : (f > 0 ? '▲' : '▼') + u.fmtYuzde(Math.abs(f), 2));
  T.oranKisa = oranKisa;
  const oranTd = (f, sinif = '', ek = '') => `<td class="or ${oranSinif(f)} ${sinif}">${f === null ? '<span class="bos">–</span>' : Math.abs(f) < 5e-5 ? '<span class="bos">aynı</span>' : oranKisa(f)}${ek}</td>`;
  const gunluMu = (e) => e.o !== null && !e.gunsuz && e.t.slice(8, 10) !== '01';
  const TOL = 6e-5;
  /** Oranların çoğu aynıysa o oran, değilse null (v42, kullanıcı istedi: aynı TÜFE oranı her hücrede tekrarlanmasın) */
  function ortakOran(l, tol = TOL) {
    const d = l.filter((f) => f !== null && Math.abs(f) >= 5e-5).sort((a, b) => a - b);
    if (d.length < 2) return null;
    let en = null, enN = 0;
    for (const f of d) { const k = d.filter((z) => Math.abs(z - f) < tol); if (k.length > enN) { enN = k.length; en = k[k.length >> 1]; } }
    return enN >= 2 && enN * 2 > d.length ? en : null;
  }
  const ortakMi = (f, o, tol = TOL) => o !== null && o !== undefined && f !== null && Math.abs(f - o) < tol;
  /** Değer hücresi: değiştiyse altında küçük oran; ort: satırda / sütunda bir kez yazılan ortak oran (aynıysa burada yazılmaz) */
  const degerTd = (v, o, bas, { sinif = '', ek = '', ipucu = '', ort = null, tol, birimsiz } = {}) => {
    if (!ok(v)) return `<td class="yok ${sinif}"></td>`;
    const ilk = !ok(o), deg = !ilk && !ayniD(v, o), f = oran(o, v);
    return `<td class="${deg ? 'dgs' : ilk ? 'ilk' : 'ayn'} ${sinif}"${ipucu ? ` title="${u.esc(ipucu)}"` : ''}>${u.fmt(v, bas)}${birimsiz ? '' : BR.altHtml(v)}${deg && !ortakMi(f, ort, tol) && oranKisa(f) ? `<span class="dg ${oranSinif(f)}">${oranKisa(f)}</span>` : ''}${deg ? ek : ''}</td>`;
  };
  /** Paylaşılan tablonun değer hücresi (aynı kural) */
  const payHucre = (v, o, bas, { ort = null, tol, secili = false, birimsiz } = {}) => {
    if (!ok(v)) return '';
    const deg = ok(o) && !ayniD(v, o);
    return Object.assign({ y: u.fmt(v, bas), y2: birimsiz ? '' : BR.altYazi(v), soluk: ok(o) && !deg, kalin: deg, vurgu: secili }, deg && !ortakMi(oran(o, v), ort, tol) ? GT.paylas.degisim(v, o, 2) : {});
  };
  /** Değişimi yazılmayan rakam: ekranda ve paylaşımda (Sm3 + kWh seçiliyse altında kWh karşılığı) */
  const sayiHtml = (v, bas, s) => u.fmt(v, bas) + (s && s.birimsiz ? '' : BR.altHtml(v));
  const paySayi = (v, bas, x, s) => Object.assign({ y: u.fmt(v, bas), y2: s && s.birimsiz ? '' : BR.altYazi(v) }, x);
  const payOran = (f) => (f === null || f === undefined ? '' : { y: oranYazi(f), oran: oranSinif(f) || 'ayni' });
  const ayIpucu = (s, x) => `${s.ad} · ${u.ayAd(x.ay)}: ${u.fmt(x.v, 6)} ${BR.tek()}${BR.iki() && !s.birimsiz ? ` = ${BR.altYazi(x.v)} TL/kWh` : ''}${x.ev.filter((e) => e.o !== null).map((e) => `\n${tarihYazi(e)}: ${u.fmt(e.o, 6)} → ${u.fmt(e.v, 6)} (${oranYazi(oran(e.o, e.v))})`).join('')}`;
  const tablo = (sinif, bas, govde) => `<div class="tablo-kap"><table class="tufe-tablo tg-tablo ${sinif}"><thead>${bas}</thead><tbody>${govde}</tbody></table></div>`;
  const pencereAylari = (s, c) => s.ay.filter((x) => x.ay >= (c.ilk || '') && x.ay <= c.son);
  const yillari = (S, c) => Array.from(new Set(S.flatMap((s) => pencereAylari(s, c).map((x) => x.ay.slice(0, 4))))).sort().reverse();
  /** Yılın son kaydı (gösterilen son aya kadar) */
  const yilSonu = (s, y, c) => { for (let i = s.ay.length - 1; i >= 0; i--) { const a = s.ay[i].ay; if (a <= c.son && a.slice(0, 4) === y) return s.ay[i]; if (a.slice(0, 4) < y) break; } return null; };
  const oncYil = (y) => String(+y - 1);
  const yilOrani = (s, y, c) => { const a = yilSonu(s, y, c), o = yilSonu(s, oncYil(y), c); return a && o ? oran(o.v, a.v) : null; };
  const yilDegisim = (s, y, c) => s.ol.filter((x) => x.o !== null && x.t.slice(0, 4) === y && x.t <= c.son + '-31').length;
  // ikili: [kullanım amacı, '1. Kademe']; başlıklarda iki satır yazar
  const serTh = (s) => s.ikili ? `<th>${adHtml(s)}</th>` : `<th${s.alt ? ` title="${u.esc(s.alt)}"` : ''}>${u.esc(s.ad)}${s.altYaz ? `<small>${u.esc(s.alt)}</small>` : ''}</th>`;
  /** Paylaşılan tabloda serinin sütun başlığı: adı, altında küçük açıklaması */
  const serKol = (s) => (s.ikili ? { ad: s.ikili[0], alt: s.ikili[1] } : { ad: s.ad, alt: s.altYaz ? s.alt : '' });
  const adHtml = (s) => (s.ikili ? u.esc(s.ikili[0]) + (s.ikili[1] ? `<small>${u.esc(s.ikili[1])}</small>` : '') : u.esc(s.ad) + (s.altYaz ? `<small>${u.esc(s.alt)}</small>` : ''));
  const serAd = (s) => s.ad + (s.altYaz ? ` (${s.alt})` : '');
  /** Seriyi seçili birime çevirir (hesap her zaman Sm3 üzerinden yapılır, gösterirken çevrilir) */
  function birimle(s) {
    if (!BR.kwhMi() || s.birimsiz) return s;
    const z = (x) => Object.assign({}, x, { v: BR.kwh(x.v), o: BR.kwh(x.o) }), ay = s.ay.map((x) => Object.assign(z(x), { ev: x.ev.map(z) }));
    return Object.assign({}, s, { ol: s.ol.map(z), ay, m: new Map(ay.map((x) => [x.ay, x])) });
  }

  // ---------------------------------------------------------------------
  //  Özet: seçilenlerin güncel değeri, son değişimi ve yılbaşından / 12 ayda / 3 yılda ne kadar değiştiği
  // ---------------------------------------------------------------------
  const kisaTarih = (e) => (e.gunsuz || +e.t.slice(8, 10) === 1 ? ayYil(e.t) : `${gunAy(e.t)} ${e.t.slice(0, 4)}`);
  function ozet(S, c) {
    const r = S.map((s) => {
      const l = s.ay.filter((x) => x.ay <= c.ay), x = l[l.length - 1] || s.ay[0], a = x.ay;
      const d = s.ol.filter((e) => e.o !== null && e.t <= a + '-31').pop() || null;
      const geri = (ay) => { const z = s.m.get(ay); return z ? oran(z.v, x.v) : null; };
      return { s, x, d, yb: geri(`${oncYil(a.slice(0, 4))}-12`), y1: geri(u.ayKaydir(a, -12)), y3: geri(u.ayKaydir(a, -36)), kapali: a < c.ay };
    });
    // kaydı o kadar eskiye gitmeyenlerde boş kalacak sütun hiç açılmaz
    const SUT = [['yb', 'Yılbaşından', 'ayir gz'], ['y1', 'Son 12 ay', ''], ['y3', 'Son 3 yıl', 'gz']].filter(([k]) => r.some((x) => x[k] !== null));
    const html = tablo('tg-ozet', `<tr><th>${c.ad}</th><th>Güncel<small>${u.esc(ayYil(c.ay))}</small></th><th class="gz">Önceki</th><th>Son değişim</th><th class="sol">Tarih</th>${SUT.map(([, y, sn]) => `<th class="${sn}">${y}</th>`).join('')}</tr>`,
      r.map((z) => { const { s, x, d, kapali } = z; return `<tr${kapali ? ' class="kapandi"' : ''}><th${s.alt ? ` title="${u.esc(s.alt)}"` : ''}><i class="tg-rk" style="--rk:${RENK[s.renk]}"></i>${kapali ? `${u.esc(s.ad)}<small>kapandı · son ${u.esc(ayYil(x.ay))}</small>` : adHtml(s)}</th><td class="gn">${sayiHtml(x.v, c.bas, s)}</td><td class="gz onc">${d ? sayiHtml(d.o, c.bas, s) : '<span class="bos">–</span>'}</td>${oranTd(d ? oran(d.o, d.v) : null, '', d ? `<small class="tl">${u.esc(kisaTarih(d))}</small>` : '')}<td class="sol tr">${d ? u.esc(tarihYazi(d)) : `<span class="bos">${u.esc(ayYil(s.ay[0].ay))} ilk kayıt</span>`}</td>${SUT.map(([k, , sn]) => oranTd(z[k], sn)).join('')}</tr>`; }).join(''));
    const bolum = {
      baslik: `Özet · ${u.ayAd(c.ay)}`,
      kolonlar: [{ ad: c.ad }, { ad: 'Güncel' }, { ad: 'Önceki' }, { ad: 'Son değişim' }, { ad: 'Tarih', sol: true }].concat(SUT.map(([, y]) => ({ ad: y }))),
      satirlar: r.map((z) => { const { s, x, d } = z; return { tip: '', h: [{ y: serAd(s), kalin: true }, paySayi(x.v, c.bas, { kalin: true }, s), d ? paySayi(d.o, c.bas, null, s) : '–', d ? payOran(oran(d.o, d.v)) : '–', d ? tarihYazi(d) : '–'].concat(SUT.map(([k]) => payOran(z[k]))) }; }),
    };
    return { html, bolumler: [bolum], gor: 'Özet', donem: u.ayAd(c.ay) };
  }

  // ---------------------------------------------------------------------
  //  Görünümler: f(S, c) → { html, bolumler, not, payNot, baslat, agac: { k, yillar, gizle } }
  // ---------------------------------------------------------------------
  T.GORUNUM = [
    { id: 'yilay', ad: 'Yıl × ay', ipucu: 'Yıllar alt alta, aylar yan yana (en yeni ay solda); değiştiği ayda oranı altında' },
    { id: 'yil', ad: 'Yıl yıl', ipucu: 'Her yılın son değeri ve önceki yıla göre değişimi; + ile ayları açılır' },
    { id: 'degisim', ad: 'Değişimler', ipucu: 'Yalnız değişimin olduğu tarihler, en yeni üstte' },
    { id: 'grafik', ad: 'Grafik', ipucu: 'Seçilenlerin zaman içindeki çizgileri' },
    { id: 'yan', ad: 'Aylar yan yana', ipucu: 'En yeni ay solda; önceki yıllar kapalı, + ile açılır' },
  ];
  /** Seçim yapılmamışsa ilk görünüm: telefonda aşağı doğru uzanan liste (12 ay yan yana sığmaz), masaüstünde yıl × ay */
  T.ilkGorunum = () => (GT.app.telefon ? 'degisim' : 'yilay');
  const notBul = (s, t) => ((s.not || []).find((x) => x[0] === t) || [])[1] || '';
  const ORTAK_NOT = ' "Değişim": hepsinde aynı olan oran bir kez yazılır; farklı olan, kendi rakamının altında yazar.';
  const ORTAK_PAY = ' "Değişim": hepsinde aynı olan oran; farklı olan kendi rakamının altında.';

  /** Yıl × ay: en yeni ay solda (v43, kullanıcı istedi: bütün tablolarda son ay başta). Tek seride her satır bir yıl; birden çoksa her yılın altında seçilenler alt alta, ortak oran üstlerinde bir satır */
  function yilAy(S, c) {
    const cok = S.length > 1, N12 = AY3.map((_, i) => 11 - i);
    const kayit = (s, y, i) => { const x = s.m.get(`${y}-${iki(i + 1)}`); return x && x.ay <= c.son && x.ay >= (c.ilk || '') ? x : null; };
    const sat = yillari(S, c).map((y) => {
      const l = S.filter((s) => yilSonu(s, y, c)), al = c.ortak && l.length > 1;
      const o = N12.map((i) => (al ? ortakOran(l.map((s) => { const x = kayit(s, y, i); return x ? oran(x.o, x.v) : null; }), c.tol) : null));
      return { y, l, o, oy: al ? ortakOran(l.map((s) => yilOrani(s, y, c)), c.tol) : null, var: o.some((f) => f !== null) };
    });
    const hucre = (s, y, i, ort) => {
      const x = kayit(s, y, i);
      if (!x) return '<td class="yok"></td>';
      const g = cok ? '' : x.ev.filter(gunluMu).map((e) => gunAy(e.t)).join(', ');
      return degerTd(x.v, x.o, c.bas, { sinif: x.ay === c.ay ? 'secili' : '', ek: g ? `<small>${u.esc(g)}</small>` : '', ipucu: ayIpucu(s, x), ort, tol: c.tol, birimsiz: s.birimsiz });
    };
    const yillik = (s, y, oy) => { const f = yilOrani(s, y, c); return ortakMi(f, oy, c.tol) ? null : f; };
    // hemen her ay değişen değerlerde (sistem kullanım bedeli) renkli zemin bir şey anlatmaz: yalnız oranlar kalır
    const hep = S.flatMap((s) => pencereAylari(s, c)), sik = hep.filter((x) => x.o !== null && !ayniD(x.v, x.o)).length > hep.length / 2;
    const html = tablo(`tg-yilay${cok ? ' cok' : ''}${sik ? ' sik' : ''}`, `<tr><th>Yıl</th>${cok ? `<th class="ks">${c.ad}</th>` : ''}${N12.map((i) => `<th>${AY3[i]}</th>`).join('')}<th class="ayir">Yıllık</th></tr>`,
      sat.map(({ y, l, o, oy, var: v }) => {
        const n = l.length + (v ? 1 : 0), yl = `<th class="yl"${n > 1 ? ` rowspan="${n}"` : ''}>${y}</th>`;
        return (v ? `<tr class="yb ort">${yl}<th class="ks">Değişim</th>${o.map((f) => (f === null ? '<td class="or"></td>' : oranTd(f))).join('')}${oy === null ? '<td class="or ayir"></td>' : oranTd(oy, 'ayir')}</tr>` : '')
          + l.map((s, j) => `<tr class="${j || v ? '' : 'yb'}">${j || v ? '' : yl}${cok ? `<th class="ks"${s.alt ? ` title="${u.esc(s.alt)}"` : ''}>${u.esc(s.ad)}</th>` : ''}${N12.map((i, q) => hucre(s, y, i, o[q])).join('')}${oy !== null && yillik(s, y, oy) === null ? '<td class="or ayir"></td>' : oranTd(yilOrani(s, y, c), 'ayir')}</tr>`).join('');
      }).join(''));
    const bolumler = [{
      kolonlar: [{ ad: 'Yıl' }].concat(cok ? [{ ad: c.ad, sol: true }] : [], N12.map((i) => ({ ad: AY3[i] })), [{ ad: 'Yıllık' }]),
      satirlar: sat.flatMap(({ y, l, o, oy, var: v }) => (v ? [{ tip: 'oran', ust: true, h: [{ y, kalin: true }, 'Değişim'].concat(o.map(payOran), [payOran(oy)]) }] : [])
        .concat(l.map((s, j) => ({ tip: '', ust: !j && !v && cok, h: [{ y: j || v ? '' : y, kalin: true }].concat(cok ? [s.ad] : [], N12.map((i, q) => { const x = kayit(s, y, i); return x ? payHucre(x.v, x.o, c.bas, { ort: o[q], tol: c.tol, secili: x.ay === c.ay, birimsiz: s.birimsiz }) : ''; }), [payOran(yillik(s, y, oy))]) })))),
    }];
    const ort = sat.some((x) => x.var);
    return { html, bolumler, payNot: `En yeni ay solda; ▲▼ değiştiği ay, önceki aya göre. Yıllık: önceki yıl sonuna göre.${ort ? ORTAK_PAY : ''}`, not: `En yeni ay solda. ${ort ? '' : `Koyu: değiştiği ay, altında önceki aya göre oranı${cok ? '' : '; ayın 1\'inden başka bir gün değiştiyse günü de yazar'}. Soluk: önceki ayla aynı. `}Yıllık: önceki yıl sonuna göre.${ort ? ORTAK_NOT : ''}` };
  }

  /** Ortak oran sütunu (satırlar tarih / yıl, sütunlar seriler): hiçbir satırda ortak oran yoksa sütun da yoktur */
  function oranSutunu(satirlar, c) {
    const l = satirlar.map((r) => (c.ortak ? ortakOran(r, c.tol) : null));
    return { var: l.some((f) => f !== null), l };
  }
  const ortakTd = (f, r) => (f !== null ? oranTd(f, 'ortk') : `<td class="or ortk"><span class="bos">${r.filter((x) => x !== null && Math.abs(x) >= 5e-5).length > 1 ? 'farklı' : '–'}</span></td>`);

  /** Yıl yıl: yılların son değeri alt alta, + ile ayları. Tek seride fark ve oran ayrı sütunlarda; çubuk yok (kullanıcı istedi) */
  function yilYil(S, c) {
    const yillar = yillari(S, c), tek = S.length === 1, k = c.anahtar;
    const acik = (D().acik || {})[k] || {}, acikMi = (y) => !!acik[y], gizle = D().gizle !== false;
    const satirlar = yillar.flatMap((y) => {
      const ysi = S.map((s) => yilSonu(s, y, c)), sonAy = ysi.filter(Boolean).map((x) => x.ay).sort().pop();
      const l = [{ y, ad: y, not: sonAy.slice(5) === '12' ? '' : AY3[+sonAy.slice(5) - 1], v: ysi.map((x) => (x ? x.v : null)), o: S.map((s) => { const z = yilSonu(s, oncYil(y), c); return z ? z.v : null; }), n: yilDegisim(S[0], y, c) }];
      if (!acikMi(y)) return l;
      for (let m = 12; m >= 1; m--) {
        const a = `${y}-${iki(m)}`, x = S.map((s) => s.m.get(a));
        if (a > c.son || a < (c.ilk || '') || !x.some(Boolean)) continue;
        if (gizle && !x.some((z) => z && (z.o === null || !ayniD(z.v, z.o)))) continue;
        l.push({ a, ad: u.AYLAR[m - 1], not: Array.from(new Set(x.flatMap((z) => (z ? z.ev.filter(gunluMu).map((e) => gunAy(e.t)) : [])))).join(', '), v: x.map((z) => (z ? z.v : null)), o: x.map((z) => (z ? z.o : null)), secili: a === c.ay });
      }
      return l;
    });
    satirlar.forEach((r) => { r.f = r.v.map((v, j) => oran(r.o[j], v)); });
    const ort = oranSutunu(satirlar.map((r) => r.f), c), bosKol = Array(S.length + (ort.var ? 1 : 0)).fill('');
    const bas = (r) => (r.y ? `<th class="yl"><button type="button" class="agac-ac" data-tgyil="${r.y}" data-tganahtar="${u.esc(k)}" data-tgac="${acikMi(r.y) ? 0 : 1}" aria-expanded="${acikMi(r.y)}" title="${r.y}: ayları ${acikMi(r.y) ? 'kapat' : 'aç'}">${acikMi(r.y) ? '−' : '+'}</button>${r.y}${r.not ? `<small>${u.esc(r.not)}</small>` : ''}</th>` : `<th class="ayad">${u.esc(r.ad)}${r.not ? `<small>${u.esc(r.not)}</small>` : ''}</th>`);
    const fark = (v, o) => (ok(v) && ok(o) && !ayniD(v, o) ? (v > o ? '+' : '−') + u.fmt(Math.abs(v - o), c.bas) : '');
    const html = tablo(`tg-agac${tek ? ' tek' : ''}`, `<tr><th>Yıl</th>${tek ? `<th>${c.deger}</th><th>Fark</th><th>Değişim</th><th class="gz">Kaç kez</th>` : (ort.var ? '<th class="ortk">Değişim</th>' : '') + S.map(serTh).join('')}</tr>`,
      satirlar.map((r, i) => `<tr class="${r.y ? 'yil' : 'ay'}${r.secili ? ' secili' : ''}">${bas(r)}${tek
        ? `<td class="${r.y || !ok(r.o[0]) || !ayniD(r.v[0], r.o[0]) ? 'dgs' : 'ayn'}">${sayiHtml(r.v[0], c.bas, S[0])}</td><td class="fk">${fark(r.v[0], r.o[0])}</td>${oranTd(r.f[0])}<td class="gz sy">${r.y ? r.n || '<span class="bos">–</span>' : ''}</td>`
        : (ort.var ? ortakTd(ort.l[i], r.f) : '') + r.v.map((v, j) => degerTd(v, r.o[j], c.bas, { ort: ort.l[i], tol: c.tol, birimsiz: S[j].birimsiz })).join('')}</tr>`).join(''));
    const acikVar = satirlar.some((x) => x.a);
    const bolumler = [{
      kolonlar: [{ ad: 'Yıl' }].concat(tek ? [{ ad: c.deger }, { ad: 'Fark' }, { ad: 'Değişim' }, { ad: 'Kaç kez değişti' }] : (ort.var ? [{ ad: 'Değişim' }] : []).concat(S.map(serKol))),
      satirlar: satirlar.map((r, i) => ({ tip: r.y ? (acikVar ? 'grup' : '') : r.secili ? 'vurgu' : 'alt', h: [{ y: r.ad + (r.not ? ` (${r.not})` : ''), kalin: !!r.y }].concat(tek ? [paySayi(r.v[0], c.bas, { kalin: true }, S[0]), fark(r.v[0], r.o[0]), payOran(r.f[0]), r.y ? String(r.n || '–') : ''] : bosKol.map((_, q) => { const j = q - (ort.var ? 1 : 0); return j < 0 ? payOran(ort.l[i]) : ok(r.v[j]) ? payHucre(r.v[j], r.o[j], c.bas, { ort: ort.l[i], tol: c.tol, birimsiz: S[j].birimsiz }) : '–'; })) })),
    }];
    return { html, bolumler, agac: { k, yillar, gizle: true }, payNot: `Yıl satırı: yılın son değeri, önceki yıl sonuna göre. Ay satırı: önceki aya göre.${ort.var ? ORTAK_PAY : ''}`, not: `Yıl satırı: yılın son değeri ve önceki yıl sonuna göre değişimi${tek ? '; "Kaç kez": yıl içinde kaç kez değiştiği' : ''}. + ile yılın ayları açılır${gizle ? ' (yalnız değişen aylar)' : ''}.${ort.var ? ORTAK_NOT : ''}` };
  }

  /** Değişimler: yalnız değişimin olduğu tarihler. Tek seride yeni, önceki, fark, oran; birden çoksa her seri bir sütun */
  function degisimler(S, c) {
    const tek = S.length === 1, s0 = S[0];
    const icinde = (x) => x.t.slice(0, 7) >= (c.ilk || '') && x.t <= c.son + '-31';
    const tarihler = new Map();
    for (const s of S) for (const x of s.ol) if (icinde(x)) tarihler.set(x.t, tarihler.get(x.t) === false ? false : !!x.gunsuz);
    const liste = Array.from(tarihler.keys()).sort().reverse(), yillar = Array.from(new Set(liste.map((t) => t.slice(0, 4))));
    const al = (s, t) => { let z = null; for (const x of s.ol) if (x.t <= t) z = x; else break; return z && s.bit && t > s.bit ? null : z; };
    const ad = (t) => tarihYazi({ t, gunsuz: tarihler.get(t) });
    const farkY = (x) => (x.v > x.o ? '+' : '−') + u.fmt(Math.abs(x.v - x.o), c.bas);
    // satırlar: yıl başlığı ve o yılın tarihleri; f: serilerin o satırdaki oranı
    const sat = yillar.flatMap((y) => [{ y, f: S.map((s) => (yilDegisim(s, y, c) ? yilOrani(s, y, c) : null)) }].concat(liste.filter((t) => t.slice(0, 4) === y).map((t) => ({ t, f: S.map((s) => { const x = al(s, t); return x && x.t === t ? oran(x.o, x.v) : null; }) }))));
    const ort = oranSutunu(sat.map((r) => r.f), c);
    const satir = ({ t, y, f }, i) => {
      const o = ort.l[i], ot = ort.var ? ortakTd(o, f) : '';
      if (y) {
        const n = yilDegisim(s0, y, c);
        return `<tr class="yil"><th class="yl">${y}${tek ? `<small>${n ? `${n} değişim` : 'ilk kayıt'}</small>` : ''}</th>${tek ? `<td></td><td></td><td class="fk"></td>${n > 1 ? oranTd(f[0]) : '<td></td>'}` : ot + f.map((x) => (x === null || ortakMi(x, o, c.tol) ? '<td></td>' : oranTd(x))).join('')}</tr>`;
      }
      const sec = t.slice(0, 7) === c.ay ? ' class="secili"' : '';
      if (tek) {
        const x = al(s0, t), nt = notBul(s0, t);
        return `<tr${sec}><th class="ayad">${u.esc(ad(t))}${nt ? `<small class="nt">${u.esc(nt)}</small>` : ''}</th>${x.o === null ? `<td class="dgs">${sayiHtml(x.v, c.bas, s0)}</td><td></td><td class="fk"></td><td class="or"><span class="bos">ilk kayıt</span></td>` : `<td class="dgs">${sayiHtml(x.v, c.bas, s0)}</td><td class="onc">${sayiHtml(x.o, c.bas, s0)}</td><td class="fk">${farkY(x)}</td>${oranTd(f[0])}`}</tr>`;
      }
      return `<tr${sec}><th class="ayad">${u.esc(ad(t))}</th>${ot}${S.map((s) => { const x = al(s, t); return !x ? '<td class="yok"></td>' : x.t === t ? degerTd(x.v, x.o, c.bas, { ort: o, tol: c.tol, birimsiz: s.birimsiz }) : `<td class="nokta" title="${u.esc(`${s.ad}: değişmedi, ${u.fmt(x.v, c.bas)}`)}">·</td>`; }).join('')}</tr>`;
    };
    const html = tablo(`tg-degisim${tek ? ' tek' : ''}`, `<tr><th>Tarih</th>${tek ? '<th>Yeni</th><th>Önceki</th><th class="fk">Fark</th><th>Değişim</th>' : (ort.var ? '<th class="ortk">Değişim</th>' : '') + S.map(serTh).join('')}</tr>`, sat.map(satir).join(''));
    const bolumler = [{
      kolonlar: [{ ad: 'Tarih' }].concat(tek ? [{ ad: 'Yeni' }, { ad: 'Önceki' }, { ad: 'Fark' }, { ad: 'Değişim' }] : (ort.var ? [{ ad: 'Değişim' }] : []).concat(S.map(serKol))),
      satirlar: sat.map(({ y, t, f }, i) => {
        const o = ort.l[i], oh = ort.var ? [payOran(o)] : [];
        if (y) return { tip: 'grup', h: [y].concat(tek ? ['', '', '', yilDegisim(s0, y, c) > 1 ? payOran(f[0]) : ''] : oh.concat(f.map((x) => (ortakMi(x, o, c.tol) ? '' : payOran(x))))) };
        const x0 = al(s0, t);
        return {
          tip: t.slice(0, 7) === c.ay ? 'vurgu' : 'alt',
          h: [ad(t)].concat(tek ? (x0.o === null ? [paySayi(x0.v, c.bas, { kalin: true }, s0), '–', 'ilk kayıt', '–'] : [paySayi(x0.v, c.bas, { kalin: true }, s0), paySayi(x0.o, c.bas, null, s0), farkY(x0), payOran(f[0])])
            : oh.concat(S.map((s) => { const x = al(s, t); return !x ? '' : x.t === t ? Object.assign({ kalin: true }, payHucre(x.v, x.o, c.bas, { ort: o, tol: c.tol, birimsiz: s.birimsiz })) : { y: '·', soluk: true }; }))),
        };
      }),
    }];
    const bilinen = tek ? (s0.not || []).filter((n) => !s0.ol.some((x) => x.t === n[0])).map((n) => (new RegExp('^(' + u.AYLAR.join('|') + ') \\d{4}').test(n[1]) ? n[1] : `${u.ayAd(n[0].slice(0, 7))}: ${n[1]}`).replace(/\.$/, '')) : [];
    return { html, bolumler, payNot: `Yıl satırındaki oran önceki yıl sonuna göredir.${ort.var ? ORTAK_PAY : ''}`, not: `En yeni değişim üstte; yıl satırındaki oran önceki yıl sonuna göredir.${tek ? '' : ' Nokta: o tarihte değişmedi.'}${ort.var ? ORTAK_NOT : ''}${bilinen.length ? ' ' + bilinen.join(' · ') + '.' : ''}` };
  }

  /** Aylar yan yana: satırlar seçilenler, sütunlar aylar (en yeni solda); kapalı yıl tek sütunda son değeriyle durur */
  function yanYana(S, c) {
    const k = c.anahtar + '-yan', acik = (D().acik || {})[k] || {}, acikMi = (y) => (y in acik ? acik[y] : y === (c.acYil || c.ay.slice(0, 4))), yillar = yillari(S, c);
    const gr = yillar.map((y) => {
      const l = []; for (let m = 12; m >= 1; m--) { const a = `${y}-${iki(m)}`; if (a <= c.son && a >= (c.ilk || '') && S.some((s) => s.m.has(a))) l.push(a); }
      return { y, ac: acikMi(y), l: acikMi(y) ? l : l.slice(0, 1) };
    });
    const sut = gr.flatMap((g) => g.l.map((a, i) => ({ a, g, yb: i === 0 })));
    const deger = (s, a) => { const x = s.m.get(a); return x ? x.v : null; };
    const onc = (s, i) => { const x = sut[i + 1]; if (x) return deger(s, x.a); const z = s.m.get(sut[i].a); return z ? z.o : null; };
    const ort = sut.map((x, i) => (c.ortak && S.length > 1 ? ortakOran(S.map((s) => oran(onc(s, i), deger(s, x.a))), c.tol) : null)), ov = ort.some((f) => f !== null);
    const sn = (x) => `${x.yb ? 'yb' : ''}${x.a === c.ay ? ' secili' : ''}`;
    const html = tablo('tg-yan', `<tr><th rowspan="2">${c.ad}</th>${gr.map((g) => `<th class="yb" colspan="${g.l.length}"><button type="button" class="agac-ac" data-tgyil="${g.y}" data-tganahtar="${u.esc(k)}" data-tgac="${g.ac ? 0 : 1}" aria-expanded="${g.ac}" title="${g.y}: ${g.ac ? 'yalnız yılın son değeri' : 'bütün ayları aç'}">${g.ac ? '−' : '+'}</button>${g.y}</th>`).join('')}</tr><tr>${sut.map((x) => `<th class="${sn(x)}">${AY3[+x.a.slice(5) - 1]}</th>`).join('')}</tr>`,
      (ov ? `<tr class="ort"><th>Değişim</th>${ort.map((f, i) => (f === null ? `<td class="or ${sut[i].yb ? 'yb' : ''}"></td>` : oranTd(f, sut[i].yb ? 'yb' : ''))).join('')}</tr>` : '')
      + S.map((s) => `<tr><th${s.alt ? ` title="${u.esc(s.alt)}"` : ''}>${adHtml(s)}</th>${sut.map((x, i) => degerTd(deger(s, x.a), onc(s, i), c.bas, { sinif: sn(x), ort: ort[i], tol: c.tol, birimsiz: s.birimsiz })).join('')}</tr>`).join(''));
    const bolumler = [{
      kolonlar: [{ ad: c.ad }].concat(sut.map((x) => ({ ad: x.g.ac ? ayYil(x.a) : `${x.g.y} sonu` }))),
      satirlar: (ov ? [{ tip: 'oran', h: ['Değişim'].concat(ort.map(payOran)) }] : []).concat(S.map((s) => ({ tip: '', h: [{ y: serAd(s), kalin: true }].concat(sut.map((x, i) => (ok(deger(s, x.a)) ? payHucre(deger(s, x.a), onc(s, i), c.bas, { ort: ort[i], tol: c.tol, secili: x.a === c.ay, birimsiz: s.birimsiz }) : '–'))) }))),
    }];
    return { html, bolumler, agac: { k, yillar }, payNot: `En yeni ay solda; ▲▼ sağındaki sütuna göre.${ov ? ORTAK_PAY : ''}`, not: `En yeni ay solda; oranlar sağındaki sütuna göre. Kapalı yıl, yılın son değerini gösterir; + ile ayları açılır.${ov ? ORTAK_NOT : ''}` };
  }

  // ---------------------------------------------------------------------
  //  Grafik: her seri kendi renginde basamaklı çizgi; sonunda adı ve değeri. Üzerine gelince bütün değerler tek kutuda.
  //  Renk seriye aittir (seçim değişince değişmez); CNG ve kapanan tarifeler kesik çizgi. En çok 8 çizgi.
  //  Tek seride değişim noktaları ve sığan yerlerde oranları yazar.
  // ---------------------------------------------------------------------
  const OLCEK = [['', 'TL', 'Eşit yükseklik = eşit TL'], ['log', 'Oransal', 'Eşit yükseklik = eşit yüzde: eski yılların değişimi de görünür'], ['end', 'Başlangıç = 100', 'Hepsi dönemin başında 100: hangisi ne kadar arttı']];
  const COK = 8, YF = '"Segoe UI", system-ui, sans-serif';
  const ayNo = (a) => +a.slice(0, 4) * 12 + +a.slice(5, 7) - 1;
  function grafik(S, c) {
    const olc = OLCEK.some((x) => x[0] === D().gOl) ? D().gOl : '', L = S.slice(0, COK).map((s) => ({ s, l: pencereAylari(s, c).filter((x) => !olc || x.v > 0) })).filter((x) => x.l.length); // v54: 0 bedelli aylar oransal ölçeklerde çizilemez
    const sifir = S.slice(0, COK).every((s) => pencereAylari(s, c).every((x) => !x.v));
    let taban = '';
    if (olc === 'end' && L.length) {
      taban = L.map((x) => x.l[0].ay).sort().pop();
      for (const x of L) { const b = x.l.find((z) => z.ay === taban) || x.l[0]; x.l = x.l.filter((z) => z.ay >= b.ay); x.b = b.v; }
    }
    const nok = L.map((x) => ({ s: x.s, p: x.l.map((z, i) => ({ ay: z.ay, v: z.v, y: olc === 'end' ? (z.v / x.b) * 100 : z.v, o: i ? x.l[i - 1].v : null })) }));
    const html = `<div class="tg-gr-arac"><span class="et">Ölçek</span>${OLCEK.map(([v, y, i]) => cip('tgol', v, y, v === olc, i)).join('')}</div>
      <div class="tg-grafik" role="img" aria-label="${u.esc(nok.map((x) => `${x.s.ad}: ${u.ayAd(x.p[0].ay)} ${u.fmt(x.p[0].v, 4)}, ${u.ayAd(x.p[x.p.length - 1].ay)} ${u.fmt(x.p[x.p.length - 1].v, 4)} ${BR.tek()}`).join('; '))}"></div>
      ${nok.length > 1 ? `<div class="tg-lejant">${nok.map((x, i) => `<button type="button" data-tgln="${i}" aria-pressed="false" title="${u.esc(x.s.ad)}: öne çıkar"><svg width="22" height="8" aria-hidden="true"><line x1="1" x2="21" y1="4" y2="4" stroke="${RENK[x.s.renk]}" stroke-width="3"${x.s.cizgi ? ` stroke-dasharray="${x.s.cizgi}"` : ''}/></svg>${u.esc(x.s.ad)}</button>`).join('')}</div>` : ''}`;
    const d = degisimler(S, c);
    let yer = null;
    return {
      grafik: true, // resimde çizginin kendisi, kopyalanan tabloda değişim tablosu gider
      html, bolumler: [{ svg: () => yer && yer.querySelector('.tg-grafik svg'), lejant: nok.map((x) => ({ ad: x.s.ad, renk: RENK[x.s.renk] })), yedek: d.bolumler[0] }], payNot: '', baslat: (kok) => { yer = kok; cizGrafik(kok, nok, olc, c, sifir); },
      not: (sifir ? '' : olc === 'end' ? `${u.ayAd(taban)} = 100: çizgi 250'ye geldiyse o tarihten beri 2,5 katına çıkmıştır.` : olc === 'log' ? 'Oransal ölçek: aynı yükseklik aynı yüzde değişimdir.' : 'Eski yılların küçük değerlerini görmek için "Oransal" ölçeği ya da kısa dönemi seçin.') + (S.length > COK ? ` Grafikte en çok ${COK} çizgi gösterilir; ilk ${COK} seçim çizildi.` : '') + (c.son > c.ay ? ` Çizgiler ${u.ayAd(c.son)} sonuna kadar gelir.` : ''),
    };
  }
  let olcuT = null;
  const olcu = (y, f) => { olcuT = olcuT || document.createElement('canvas').getContext('2d'); olcuT.font = f; return olcuT.measureText(y).width; };
  function cizGrafik(kok, N, olc, c, sifir) {
    const k = kok.querySelector('.tg-grafik');
    if (sifir) { k.innerHTML = '<div class="grafik-bos">Bu dönemde bedel 0: çizilecek değişim yok.</div>'; return; }
    if (!N.length || N.every((x) => x.p.length < 2)) { k.innerHTML = '<div class="grafik-bos">Grafik için en az iki ay gerekir.</div>'; return; }
    const tek = N.length === 1, W = Math.max(280, k.clientWidth), dar = W < 560, H = dar ? 280 : 380;
    const a0 = Math.min(...N.map((x) => ayNo(x.p[0].ay))), a1 = Math.max(...N.map((x) => ayNo(x.p[x.p.length - 1].ay))) + 1;
    const sonN = (x) => x.p[x.p.length - 1];
    const sonYazi = (x) => (olc === 'end' ? u.fmt(sonN(x).y, 0) : u.fmt(sonN(x).v, BR.kwhMi() ? 6 : dar && !tek ? 2 : 4)), etAd = (x) => (tek || dar ? '' : x.s.ad + '  ');
    const sa = Math.min(W * 0.34, 22 + Math.max(...N.map((x) => olcu(etAd(x) + sonYazi(x), `700 12.5px ${YF}`)))), us = 24, al = 28;
    const enAz = Math.min(...N.flatMap((x) => x.p.map((p) => p.y))), enCok = Math.max(...N.flatMap((x) => x.p.map((p) => p.y)));
    let y0, y1, cent, basamak;
    if (olc === 'log') {
      const aday = []; for (let e = -4; e < 5; e++) for (const m of [1, 2, 5]) aday.push(+(m * Math.pow(10, e)).toPrecision(2));
      y0 = aday.filter((x) => x <= enAz * 1.0001).pop(); y1 = aday.find((x) => x >= enCok * 0.9999);
      if (y0 === y1) y1 = aday[aday.indexOf(y0) + 1];
      cent = aday.filter((x) => x >= y0 && x <= y1); basamak = (v) => (v >= 1 ? 0 : v >= 0.1 ? 1 : v >= 0.01 ? 2 : 3);
    } else {
      const ham = enCok / (dar ? 4 : 6), t = Math.pow(10, Math.floor(Math.log10(ham))), m = [1, 2, 2.5, 5, 10].find((z) => z * t >= ham * 0.9999), ad = m * t;
      y0 = 0; y1 = Math.ceil((enCok * 1.03) / ad) * ad; cent = [];
      for (let i = 0; i * ad <= y1 * 1.0001; i++) cent.push(i * ad);
      const h = Math.max(0, -Math.floor(Math.log10(ad) + 1e-9)) + (m === 2.5 && ad < 10 ? 1 : 0); basamak = (v) => (v ? h : 0);
    }
    const so = 14 + Math.max(...cent.map((v) => olcu(u.fmt(v, basamak(v)), `11.5px ${YF}`)));
    const X = (n) => so + ((n - a0) / (a1 - a0)) * (W - so - sa), Y = (v) => us + (1 - (olc === 'log' ? Math.log(v / y0) / Math.log(y1 / y0) : (v - y0) / (y1 - y0))) * (H - us - al);
    const yol = (p) => { let d = `M${X(ayNo(p[0].ay)).toFixed(1)} ${Y(p[0].y).toFixed(1)}`; p.forEach((z, i) => { if (i && Math.abs(z.y - p[i - 1].y) > 1e-9) d += `V${Y(z.y).toFixed(1)}`; d += `H${X(ayNo(z.ay) + 1).toFixed(1)}`; }); return d; };
    // yıl yazıları sığdığı kadar sık; kısa dönemde aylar da yazar
    const yilA = Math.ceil(a0 / 12), yilB = Math.floor((a1 - 1) / 12), adim = Math.max(1, Math.ceil(((yilB - yilA + 1) * (dar ? 40 : 46)) / (W - so - sa)));
    const yl = []; for (let y = yilA; y <= yilB; y++) yl.push({ x: X(y * 12), y, et: (yilB - y) % adim === 0 });
    const aylar = a1 - a0 <= (dar ? 14 : 36) ? Array.from({ length: a1 - a0 }, (_, i) => a0 + i).filter((n) => n % 12 && (n % 12) % 3 === 0) : [];
    // çizgi sonundaki yazılar üst üste binmesin
    const son = N.map((x, i) => ({ i, x, y: Y(sonN(x).y) })).sort((a, b) => a.y - b.y), ARA = 15;
    son.forEach((z, i) => { z.ty = i ? Math.max(z.y, son[i - 1].ty + ARA) : z.y; });
    const alt = son[son.length - 1];
    if (alt.ty > H - al) { alt.ty = H - al; for (let i = son.length - 2; i >= 0; i--) son[i].ty = Math.min(son[i].ty, son[i + 1].ty - ARA); }
    // tek seride değişim noktaları; oranlar büyükten küçüğe, yer buldukça
    const deg = tek ? N[0].p.filter((p) => p.o !== null && !ayniD(p.v, p.o)) : [], yer = [];
    const etiket = deg.slice().sort((a, b) => Math.abs(oran(b.o, b.v)) - Math.abs(oran(a.o, a.v))).map((p) => {
      const f = oran(p.o, p.v), y = oranKisa(f), w = olcu(y, `600 11px ${YF}`), x = X(ayNo(p.ay)), ty = Y(p.y) - 7, z = { a: x - w - 4, b: x + 2, u: ty - 11, d: ty + 3 };
      if (!y || z.a < so + 2 || z.u < 2 || yer.some((q) => q.a < z.b + 4 && z.a < q.b + 4 && q.u < z.d && z.u < q.d)) return '';
      yer.push(z); return `<text class="or ${oranSinif(f)}" x="${(x - 2).toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="end">${y}</text>`;
    }).join('');
    k.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
      ${cent.map((v) => `<line class="iz${v === y0 ? ' taban' : ''}" x1="${so}" x2="${W - sa}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="et" x="${so - 7}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${u.fmt(v, basamak(v))}</text>`).join('')}
      ${yl.map((z) => `<line class="yc" x1="${z.x.toFixed(1)}" x2="${z.x.toFixed(1)}" y1="${H - al}" y2="${H - al + (z.et ? 5 : 3)}"/>${z.et ? `<text class="et yy" x="${z.x.toFixed(1)}" y="${H - 8}" text-anchor="middle">${z.y}</text>` : ''}`).join('')}
      ${aylar.map((n) => `<text class="et" x="${X(n).toFixed(1)}" y="${H - 8}" text-anchor="middle">${AY3[n % 12]}</text>`).join('')}
      ${tek ? `<path class="dolgu" d="${yol(N[0].p)}V${Y(y0).toFixed(1)}H${X(ayNo(N[0].p[0].ay)).toFixed(1)}Z" fill="${RENK[N[0].s.renk]}"/>` : ''}
      ${N.map((x, i) => `<path class="cz" data-i="${i}" d="${yol(x.p)}" stroke="${RENK[x.s.renk]}"${x.s.cizgi ? ` stroke-dasharray="${x.s.cizgi}"` : ''}/>`).reverse().join('')}
      ${deg.length <= 60 ? deg.map((p) => `<circle class="nk" cx="${X(ayNo(p.ay)).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3.5" fill="${RENK[N[0].s.renk]}"/>`).join('') : ''}${etiket}
      ${son.map((z) => { const ux = X(ayNo(sonN(z.x).ay) + 1), tx = W - sa + 14; return `<g class="sn" data-i="${z.i}"><path d="M${(ux + 2).toFixed(1)} ${z.y.toFixed(1)}L${(tx - 4).toFixed(1)} ${z.ty.toFixed(1)}" stroke="${RENK[z.x.s.renk]}"/><text x="${tx.toFixed(1)}" y="${(z.ty + 4).toFixed(1)}">${u.esc(etAd(z.x))}<tspan>${sonYazi(z.x)}</tspan></text></g>`; }).join('')}
      <g class="im" style="display:none"><line y1="${us - 8}" y2="${H - al}"/>${N.map((x) => `<circle r="4.5" fill="${RENK[x.s.renk]}"/>`).join('')}</g></svg><div class="tg-ipucu" hidden></div>`;
    const svg = k.querySelector('svg'), im = k.querySelector('.im'), ip = k.querySelector('.tg-ipucu'), nkt = im.querySelectorAll('circle'), cz = im.querySelector('line');
    const bul = N.map((x) => new Map(x.p.map((p) => [ayNo(p.ay), p])));
    const gez = (e) => {
      const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
      const n = Math.max(a0, Math.min(a1 - 1, Math.floor(a0 + ((px - so) / (W - so - sa)) * (a1 - a0)))), cx = X(n + 0.5), sat = [];
      im.style.display = ''; cz.setAttribute('x1', cx); cz.setAttribute('x2', cx);
      N.forEach((x, i) => {
        const p = bul[i].get(n); nkt[i].style.display = p ? '' : 'none';
        if (!p) return;
        nkt[i].setAttribute('cx', cx); nkt[i].setAttribute('cy', Y(p.y));
        const d = x.p.filter((q) => q.ay <= p.ay && q.o !== null && !ayniD(q.v, q.o)).pop();
        sat.push({ y: p.y, h: `<tr><td><i style="background:${RENK[x.s.renk]}"></i>${u.esc(x.s.ad)}</td><td><b>${u.fmt(p.v, c.bas)}</b>${x.s.birimsiz ? '' : BR.altHtml(p.v)}</td>${olc === 'end' ? `<td>${u.fmt(p.y, 0)}</td>` : ''}<td>${d ? `${oranKisa(oran(d.o, d.v))} <small>${d.ay === p.ay ? 'bu ay' : u.esc(ayYil(d.ay))}</small>` : ''}</td></tr>` });
      });
      ip.innerHTML = `<strong>${u.esc(u.ayAd(`${Math.floor(n / 12)}-${iki((n % 12) + 1)}`))}</strong><table>${sat.sort((a, b) => b.y - a.y).map((z) => z.h).join('')}</table>`;
      ip.hidden = false;
      const gen = ip.offsetWidth, sx = (cx / W) * r.width;
      ip.style.left = `${Math.max(0, Math.min(r.width - gen, sx > r.width * 0.5 ? sx - gen - 14 : sx + 14))}px`;
      ip.style.top = `${us}px`;
    };
    const cik = () => { im.style.display = 'none'; ip.hidden = true; };
    svg.addEventListener('pointermove', gez); svg.addEventListener('pointerdown', gez); svg.addEventListener('pointerleave', cik);
    // açıklamadaki ada gelince / tıklayınca o çizgi öne çıkar
    const one = (i) => { svg.classList.toggle('one', i !== null); svg.querySelectorAll('.cz, .sn').forEach((z) => z.classList.toggle('on', i !== null && +z.dataset.i === i)); };
    let sabit = null;
    const ln = Array.from(kok.querySelectorAll('[data-tgln]'));
    ln.forEach((b, i) => {
      b.setAttribute('aria-pressed', false);
      b.onpointerenter = () => one(i); b.onpointerleave = () => one(sabit);
      b.onclick = () => { sabit = sabit === i ? null : i; ln.forEach((z, j) => z.setAttribute('aria-pressed', j === sabit)); one(sabit); };
    });
  }

  const CIZ = { yilay: yilAy, yil: yilYil, degisim: degisimler, grafik, yan: yanYana };
  const gorunumSec = (g) => (CIZ[g] ? g : T.ilkGorunum());
  T.ciz = (S, g, c) => CIZ[g](S, c);

  // ---------------------------------------------------------------------
  //  Seçim satırları ve ortak iskelet
  // ---------------------------------------------------------------------
  const DONEM = [[0, 'Bütün yıllar'], [10, 'Son 10 yıl'], [5, 'Son 5 yıl'], [3, 'Son 3 yıl'], [1, 'Bu yıl']];
  const donemHtml = () => grupHtml('Dönem', DONEM.map(([v, y]) => cip('tggy', v, y, v === (D().gYil || 0))).join(''));
  const donemAd = () => (DONEM.find((x) => x[0] === (D().gYil || 0)) || DONEM[0])[1];
  const donemIlk = (son) => (D().gYil ? `${+son.slice(0, 4) - D().gYil + 1}-01` : '');
  const gorHtml = (g, ek = [], cikar = []) => `<div class="tg-sekme" role="group" aria-label="Görünüm">${ek.concat(T.GORUNUM.filter((x) => !cikar.includes(x.id))).map((x) => `<button type="button" data-tgg="${x.id}" class="${x.id === g ? 'aktif' : ''}" aria-pressed="${x.id === g}" title="${u.esc(x.ipucu)}">${u.esc(x.ad)}</button>`).join('')}</div>`;
  /** + düğmeli tablonun hemen üstünde: Aç · Kapat (v42, kullanıcı istedi) */
  const agacArac = (a) => `<span class="tg-agac-arac"><button type="button" data-tghepsi="1" data-tgk="${u.esc(a.k)}" data-tgy="${a.yillar.join()}" title="Bütün yılların aylarını aç">＋ Aç</button><button type="button" data-tghepsi="" data-tgk="${u.esc(a.k)}" data-tgy="${a.yillar.join()}" title="Bütün yılları kapat">− Kapat</button>${a.gizle ? `<label><input type="checkbox" data-tggizle${D().gizle === false ? ' checked' : ''}> Değişmeyen aylar da</label>` : ''}</span>`;
  /** Süzgeç düğmesi (şirket, tedarikçi): "Hepsi" seçiliyken tıklanan tek başına kalır, sonraki tıklamalar ekler / çıkarır */
  const cokCip = (ad, deger, yazi, secili, hepsi, ipucu) => cip(ad, deger, yazi, secili && !hepsi, `${ipucu ? ipucu + ' · ' : ''}Tıklayınca eklenir ya da çıkar; çift tıklayınca yalnız bu gösterilir`).replace('class="kd-cip', `class="kd-cip${hepsi ? ' dahil' : ''}`);
  function degistir(secili, id, grup) {
    if (grup.length > 1 && grup.every((x) => secili.includes(x))) return secili.filter((x) => !grup.includes(x)).concat(id);
    if (!secili.includes(id)) return secili.concat(id);
    return secili.length > 1 ? secili.filter((x) => x !== id) : secili;
  }
  /** Çoklu seçim düğmesi: her tıklama ekler / çıkarır. İşaret kutusu yok, seçili olan koyudur (v44, kullanıcı istedi); kutu: yine de işaretli; pasif: tıklanamaz */
  const isaretCip = (ad, deger, ic, secili, { sinif = '', ipucu = '', kutu = false, pasif = false } = {}) => `<button type="button" class="kd-cip tg-isr ${sinif}${secili ? ' aktif' : ''}" data-${ad}="${u.esc(deger)}" aria-pressed="${!!secili}"${pasif ? ' disabled' : ''}${ipucu ? ` title="${u.esc(ipucu)}"` : ''}>${kutu ? `<span class="isaret" aria-hidden="true">${secili ? '✓' : ''}</span>` : ''}${ic}</button>`;
  /** Kullanım amacı düğmeleri: kademesi olan amaçta adı bir kez yazar, yanında 1. / 2. Kademe düğmeleri (v43).
      sabit: hep seçili duran (v44, kullanıcı istedi: Konut sabit); ek(s): düğmedeki küçük yazı; pasif(s): bu dönemde yok */
  function amacCipleri(l, sec, { sabit = '', ek = () => '', pasif = () => false, ipucu = () => '' } = {}) {
    const gr = [];
    for (const s of l) { const a = u.amac(s.ad), z = gr.find((x) => x.amac === a.amac); if (z) z.l.push([s, a]); else gr.push({ amac: a.amac, l: [[s, a]] }); }
    const d = (s, ad) => (s.id === sabit ? `<span class="kd-cip aktif tg-sabit" title="${u.esc(u.amac(s.ad).ad)} hep gösterilir">${u.esc(ad)}<small>sabit</small></span>`
      : isaretCip('tgkad', s.id, `<span>${u.esc(ad)}${ek(s) ? `<small>${u.esc(ek(s))}</small>` : ''}</span>`, sec.includes(s.id) && !pasif(s), { ipucu: ipucu(s), pasif: pasif(s) }));
    return gr.map((z) => (z.l.some(([, a]) => a.no) || z.l.length > 1 ? `<span class="tg-amac"><b>${u.esc(z.amac)}</b>${z.l.map(([s, a]) => d(s, a.alt || a.amac)).join('')}</span>` : d(z.l[0][0], z.l[0][1].ad))).join('');
  }
  /** İşaret değiştir: son kalan çıkarılamaz */
  /** Ayın KDV oranı: genel oran 10 Temmuz 2023'te %18'den %20'ye çıktı (7346 sayılı Cumhurbaşkanı Kararı, RG 07.07.2023); sonrası programın KDV ayarı */
  T.kdv = (ay) => (ay && ay < '2023-07' ? 0.18 : GT.h.kdv());
  const isaretle = (l, id) => (!l.includes(id) ? l.concat(id) : l.length > 1 ? l.filter((x) => x !== id) : l);
  /** Görünümün içindeki ortak tıklamalar (yıl aç / kapat, dönem, ölçek, Aç / Kapat, Sm3 | kWh); odaklanacak düğmenin seçicisi ya da '' */
  function ortakTik(b) {
    const v = b.dataset, yaz = (k, yillar, ac) => sakla({ acik: Object.assign({}, D().acik, { [k]: Object.assign({}, (D().acik || {})[k], Object.fromEntries(yillar.map((y) => [y, ac]))) }) });
    if (v.birim !== undefined) { BR.sec(v.birim); return `[data-birim="${v.birim}"]`; }
    if (v.tgyil !== undefined) { yaz(v.tganahtar, [v.tgyil], v.tgac === '1'); return `[data-tganahtar="${CSS.escape(v.tganahtar)}"][data-tgyil="${v.tgyil}"]`; }
    if (v.tggy !== undefined) { sakla({ gYil: +v.tggy }); return `[data-tggy="${v.tggy}"]`; }
    if (v.tgol !== undefined) { sakla({ gOl: v.tgol }); return `[data-tgol="${v.tgol}"]`; }
    if (v.tghepsi !== undefined) { yaz(v.tgk, v.tgy.split(','), !!v.tghepsi); return `[data-tghepsi="${v.tghepsi}"][data-tgk="${CSS.escape(v.tgk)}"][data-tgy="${v.tgy}"]`; }
    return '';
  }
  // pencere boyutu değişince grafikler yeni genişlikte çizilir, tablolar yeniden ölçülür
  window.addEventListener('resize', u.debounce(() => { for (const k of u.$$('.tg-blok')) if (k.tgCiz) k.tgCiz(); }, 200));

  // ---------------------------------------------------------------------
  //  Paylaşım modelleri (v42, kullanıcı istedi). p: { tur: 'Botaş fiyatı', secim: 'Konut 1. Kademe, Ekmek üreticileri', alt, ozellik: [[ad, değer]], dosya, not }
  // ---------------------------------------------------------------------
  const bolumBaslik = (t) => [t.ad, t.gor, t.donem].filter(Boolean).join(' · ');
  const tabloModeli = (p, tablolar, tam) => ({
    ust: GT.ozet.baslik(), baslik: p.tur, vurgu: p.secim, alt: p.alt, ozellik: tam ? p.ozellik : null, oranAltta: true,
    birimler: BR.iki() ? (tablolar[0] && tablolar[0].birimler) || ['TL/Sm3', 'TL/kWh'] : null,
    bolumler: tablolar.flatMap((t) => t.bolumler.map((b, i) => Object.assign({}, b, { baslik: i ? b.baslik || '' : bolumBaslik(t) || b.baslik || '' }))),
    not: Array.from(new Set(tablolar.map((t) => t.payNot).filter(Boolean))).join(' '), dosya: p.dosya,
  });
  /** Çerçeveli tabloları yazar. tablolar: [{ ad: ne gösterildiği (kırmızı), gor: görünüm adı, donem, html, bolumler, agac, baslat, not }];
      pay(): o anki paylaşım bilgisi (p). Birden çok tablo varsa üstte "Tüm tabloları paylaş" */
  function yerlestir(kap, tablolar, pay) {
    kap.innerHTML = '';
    const olan = tablolar.filter((t) => t.bolumler && t.bolumler.length);
    let ust = null;
    if (olan.length > 1) {
      ust = u.el(`<div class="tg-tumu"><span>${olan.length} tablo</span></div>`);
      ust.appendChild(GT.paylas.buton(() => tabloModeli(pay(), olan), 'Tüm tabloları paylaş'));
      kap.appendChild(ust);
    }
    for (const t of tablolar) {
      // v51: ara başlık (ör. "Eski dönemler"), çerçevesiz
      if (t.ayrac) { kap.appendChild(u.el(`<div class="tg-ayrac"><b>${u.esc(t.ayrac)}</b>${t.alt ? `<span>${u.esc(t.alt)}</span>` : ''}</div>`)); continue; }
      const x = u.el(`<section class="tg-blok${t.sinif ? ' ' + t.sinif : ''}"><div class="tg-blok-bas"><div class="tg-blok-ad">${t.ad ? `<b>${u.esc(t.ad)}</b>` : ''}<span>${u.esc([t.gor, t.donem].filter(Boolean).join(' · '))}</span>${t.ust ? `<em>${t.ust}</em>` : ''}${t.grafik || !(t.bolumler && t.bolumler.length) ? '' : BR.acikla(t.birimler)}</div><div class="tg-blok-arac">${t.agac && t.agac.yillar.length ? agacArac(t.agac) : ''}</div></div><div class="tg-gor">${t.html}</div></section>`);
      if (t.bolumler && t.bolumler.length) x.querySelector('.tg-blok-arac').appendChild(GT.paylas.buton(() => tabloModeli(pay(), [t])));
      kap.appendChild(x);
      // yerine sığan tablo sayfayla birlikte kayar ve başlığı ekranın üstünde kalır; sığmayan kendi içinde kayar
      x.tgCiz = () => {
        for (const k of x.querySelectorAll('.tg-gor > .tablo-kap')) k.classList.toggle('sg', k.firstElementChild.offsetWidth <= kap.clientWidth - 2);
        if (t.baslat) t.baslat(x);
        if (ust && t === tablolar[0]) ust.style.width = x.offsetWidth + 'px'; // "Tüm tabloları paylaş" üstteki tablonun sağ kenarına hizalı
      };
      if (x.isConnected) x.tgCiz(); else queueMicrotask(x.tgCiz); // genişlik ancak sayfaya eklenince bilinir
    }
  }
  const iskelet = () => u.el('<div class="tg"><div class="tg-bas"><div class="tg-bas-ad"><span class="tg-tur"></span><h3></h3><span class="daktilo kucuk"></span></div><div class="tg-dugme"><span class="tg-birim"></span></div></div><div class="pn-secenek"></div><div class="tg-arac"></div><div class="tg-govde"></div><div class="trend-not kucuk"></div></div>');
  /** Ekranın başlığı: ne gösterildiği (siyah, küçük), seçilenler (kırmızı), birim ve dönem */
  function basYaz(ic, p) {
    ic.querySelector('.tg-tur').textContent = p.tur;
    ic.querySelector('.tg-bas h3').textContent = p.secim;
    ic.querySelector('.tg-bas .daktilo').textContent = p.alt;
    ic.querySelector('.tg-birim').innerHTML = BR.dugme();
  }
  /** Ekranın tamamını paylaşan model (sayfanın sağ üstündeki "Sayfayı paylaş") */
  const sayfaModeli = (p, tablolar) => tabloModeli(p, tablolar.filter((t) => t.bolumler && t.bolumler.length), true);
  const gorAdi = (g) => (T.GORUNUM.find((z) => z.id === g) || {}).ad || '';
  const donemYazi = (S, c) => { const l = S.map((s) => s.ay[0].ay).sort()[0]; return l ? `${ayYil([l, c.ilk].sort().pop())} – ${ayYil(c.son)}` : ''; };

  // ---------------------------------------------------------------------
  //  Botaş fiyat geçmişi: seriler. Sıra: konut grubu, serbest tüketici, diğerleri (ana sayfadaki kademe sırasıyla aynı)
  // ---------------------------------------------------------------------
  const SIRA = ['konut', 'kademe1', 'kademe2', 'konut2', 'sehit', 'elektrik', 'ekmek', 'ibadethane', 'konaklama', 'osb1', 'osb1k', 'osb2', 'kompozit'];
  const SLOT = { konut: 0, kademe1: 1, kademe2: 2, elektrik: 3, ekmek: 4, konut2: 5, sehit: 6, ibadethane: 7, konaklama: 1, osb1: 2, osb1k: 3, osb2: 4, kompozit: 5 };
  const ANA3 = ['konut', 'kademe1', 'kademe2'];
  const kokId = (s) => s.id.replace(/^cng-/, '');
  const sirasi = (s) => (s.grup === 'kapali' ? 1000 : 0) + (SIRA.includes(kokId(s)) ? SIRA.indexOf(kokId(s)) : 50) * 2 + (s.grup === 'cng' ? 1 : 0);
  /** Ekrandaki adı (v43): "Serbest tüketici 2. Kademe CNG"; CNG ayrı başlık değildir, adın sonuna yazılır */
  const kisaAd = (s) => u.amac(s.ad).ad;
  const fiyatTanim = () => T.seriler().slice().sort((a, b) => sirasi(a) - sirasi(b));
  /** CNG fiyatının boru hattı fiyatından farklı olduğu aylar: { ilk, son, simdi } ya da null (v42, kullanıcı istedi: CNG yalnız farklıysa) */
  function cngFarki(s, son) {
    const b = T.seriler().find((x) => x.grup !== 'cng' && x.id === kokId(s)) || T.seriler().find((x) => x.grup === 'boru' && x.ad === s.ad.replace(/^CNG\s+/i, ''));
    if (!b) return { ilk: '', son: '', simdi: true };
    const m = new Map(T.aylar(b, 'f1', son).map((x) => [x.ay, x.v])), l = T.aylar(s, 'f1', son), f = l.filter((x) => !m.has(x.ay) || !es(m.get(x.ay), x.v));
    return f.length ? { ilk: f[0].ay, son: f[f.length - 1].ay, simdi: f[f.length - 1].ay === l[l.length - 1].ay } : null;
  }
  function fiyatSerileri(idler, alan, son) {
    const S = [];
    fiyatTanim().forEach((s, i) => {
      if (!idler.includes(s.id)) return;
      const ol = T.olaylar(s, alan).filter((x) => x.t <= son + '-31'), ay = T.aylar(s, alan, son), bilinen = kokId(s) in SLOT;
      if (!ol.length || !ay.length) return;
      const am = u.amac(s.ad);
      S.push({ id: s.id, ad: am.ad, ikili: [am.amac, am.alt], renk: bilinen ? SLOT[kokId(s)] : i % 8, cizgi: s.grup === 'cng' || !bilinen ? '7 4' : s.grup === 'kapali' ? '2 3' : '', ol, ay, m: new Map(ay.map((x) => [x.ay, x])), not: alan === 'f1' ? s.not : null, bit: s.bit });
    });
    return alan === 'o1' ? otvBirlestir(S) : S;
  }
  T.fiyatSerileri = fiyatSerileri;
  /** ÖTV kullanım amaçlarının çoğunda aynıdır: ortak aylarda aynı olanlar tek seride birleşir */
  function otvBirlestir(S) {
    const gr = [];
    const uyar = (a, b) => { let n = 0; for (const x of b.ay) { const y = a.m.get(x.ay); if (y) { if (!es(x.v, y.v)) return false; n++; } } return n > 0; };
    for (const s of S) {
      const g = gr.find((x) => x.l.every((z) => uyar(z, s)));
      if (!g) gr.push({ s, l: [s] }); else { g.l.push(s); if (s.ay.length > g.s.ay.length) g.s = s; }
    }
    return gr.map((g) => (g.l.length === 1 ? g.s : Object.assign({}, g.s, { ikili: null, ad: gr.length === 1 ? 'ÖTV' : g.l.length > 2 ? `${g.l[0].ad} ve ${g.l.length - 1} diğeri` : g.l.map((x) => x.ad).join(', '), alt: g.l.map((x) => x.ad).join(', '), ortak: g.l.length })));
  }
  /** Kademenin gösterilen değerinin ne zaman, ne kadar değiştiği ve 12 ay öncesine göre oranı (ana sayfa "Hızlı bilgi"); v: TL/Sm3 */
  T.kisaOzet = function (id, ay, alan, v) {
    const s = T.var() && T.bul(id);
    if (!s || !ok(v)) return null;
    const x = T.olaylar(s, alan).filter((e) => e.t <= ay + '-31' && es(e.v, v)).pop();
    if (!x) return null;
    const y = T.fiyat(s, u.ayKaydir(ay, -12), alan);
    return { tarih: kisaTarih(x), f: x.o === null ? null : oran(x.o, x.v), y1: ok(y) ? oran(y, v) : null };
  };

  /** Fiyat geçmişi ekranı; Fiyatlar sayfası ve "Hızlı bilgi" penceresi kullanır.
      { ay, son, idler: seçili kademeler, alan, gAnahtar: görünümün saklandığı ad, kalici: seçim saklansın mı, degisti(x): başlık için } */
  function fiyatEkrani({ ay, son, idler, alan = 'f1', gAnahtar, ilkG, kalici, degisti }) {
    const ic = iskelet(), fark = new Map();
    // CNG kademeleri yalnız fiyatı boru hattından farklılaştıysa listelenir
    const tum = fiyatTanim().filter((s) => { const l = T.olaylar(s, 'f1'); if (!l.length || l[0].t > son + '-31') return false; if (s.grup !== 'cng') return true; const f = cngFarki(s, son); fark.set(s.id, f); return !!f; });
    const kapandi = (s) => s.grup === 'kapali' || !!(s.bit && s.bit.slice(0, 7) < son);
    const ACIK = tum.filter((s) => !kapandi(s)), KAPALI = tum.filter(kapandi), acikId = ACIK.map((s) => s.id);
    const olan = (l) => l.filter((id) => tum.some((s) => s.id === id));
    // v67 (kullanıcı istedi): Konut artık sabit değil, o da tıklanınca seçilir / kalkar; hiçbiri kalmazsa Konut. "Hızlı bilgi" penceresi yalnız tıklanan kademeyle açılır
    const gecerli = (l) => { const x = olan(l); return x.length ? x : olan(['konut']).length ? ['konut'] : olan(ANA3); };
    // kapanan kullanım amacı, seçilen dönemde fiyatı varsa seçilebilir; yoksa soluk durur ve tabloya girmez (seçimi unutulmaz)
    const donemde = (s) => !kapandi(s) || s.bit.slice(0, 7) >= donemIlk(son);
    let sec = gecerli(idler), tablolar = [], p = null;
    const hepsiMi = () => acikId.every((x) => sec.includes(x));
    const gosterilen = () => { const l = tum.filter((s) => sec.includes(s.id)), x = l.filter(donemde); return x.length ? x : l; };
    const baslik = () => { const l = gosterilen(); const a = u.amacListe(l.map((s) => s.ad)); return hepsiMi() && l.length > 3 ? `Bütün kullanım amaçları${l.length > acikId.length ? ` ve ${l.length - acikId.length} kapanan` : ''}` : a.length <= 4 ? a.join(', ') : `${a.length} kullanım amacı`; };
    const ipucu = (s) => { const f = fark.get(s.id); if (!donemde(s)) return `Bu dönemde yok: ${ayYil(s.bit)} sonunda kapandı. Görmek için daha uzun bir dönem seçin`; return (f ? (f.ilk ? `CNG fiyatı ${ayYil(f.ilk)} – ${ayYil(f.son)} arasında boru hattından farklı${f.simdi ? '' : ', bugün aynı'} · ` : '') : kapandi(s) ? `Kapandı: son ay ${ayYil(s.bit)} · ` : '') + 'tıklayınca eklenir / çıkar, çift tıklayınca yalnız bu gösterilir'; };
    // v67: kullanım amaçları alt alta iki sütun; kapananlar sağda açılır kapanır bölümde, yalnız seçilen dönemde fiyatı olanlar (kullanıcı istedi)
    const amacDug = (s) => `<button type="button" class="kd-cip fy-amac${sec.includes(s.id) ? ' aktif' : ''}" data-tgkad="${u.esc(s.id)}" aria-pressed="${sec.includes(s.id)}" title="${u.esc(ipucu(s))}">${u.esc(kisaAd(s))}</button>`;
    let kapAc = kalici && !!D().kapAc;
    const kapBolum = () => {
      const l = KAPALI.filter(donemde);
      if (!l.length) return '';
      const n = l.filter((s) => sec.includes(s.id)).length;
      return `<details class="fy-kapbol"${kapAc ? ' open' : ''}><summary><span class="fy-et">Kapanan kullanım amaçları</span><b class="fy-say">${l.length}</b>${n ? `<small>${n} seçili</small>` : ''}</summary><ul>${l.map((s) => {
        const o = T.olaylar(s, alan), x = o[o.length - 1];
        return `<li>${amacDug(s)}<span>${o.length ? `${ayYil(o[0].t)} – ${ayYil(s.bit)}` : ayYil(s.bit)}${x ? ` · son ${alan === 'o1' ? 'ÖTV' : 'fiyat'} ${u.fmt(BR.al(x.v), BR.bas(4))}` : ''}</span></li>`;
      }).join('')}</ul></details>`;
    };
    const ciz = (odak) => {
      const gl = gosterilen(), g = gorunumSec(D()[gAnahtar] || ilkG), S = fiyatSerileri(gl.map((s) => s.id), alan, son).map(birimle), tel = GT.app.telefon;
      const kademe = `<div class="fy-amacbol"><div class="fy-amaclar" role="group" aria-label="Kullanım amacı"><span class="fy-et">Kullanım amacı</span>${isaretCip('tghep', '', '<span>Hepsi</span>', hepsiMi(), { sinif: 'hepsi', ipucu: hepsiMi() ? 'Tıklayınca yalnız Konut kalır' : 'Tıklayınca yürürlükteki bütün kullanım amaçları seçilir' })}<div class="fy-liste" style="--satir:${Math.ceil(ACIK.length / 2)}">${ACIK.map(amacDug).join('')}</div></div>${kapBolum()}</div>`;
      const ac = ic.querySelector('details.tg-kadsec'), acikti = ac && ac.open;
      const c = { ay: ay > son ? son : ay, son, ilk: donemIlk(son), bas: BR.bas(4), ad: 'Kullanım amacı', deger: ALAN[alan].ne, anahtar: 'fiyat' };
      const gor = S.filter((s) => pencereAylari(s, c).length), dn = S.length ? donemYazi(S, c) : '';
      p = { tur: alan === 'o1' ? 'Botaş · ÖTV' : 'Botaş fiyatı', secim: baslik(), alt: `${BR.ad()} · ${alan === 'o1' ? 'özel tüketim vergisi' : ALAN[alan].y + ', KDV hariç'}${dn ? ' · ' + dn : ''}`,
        ozellik: [['Kullanım amacı', u.amacListe(gl.map((s) => s.ad)).join(', ')], ['Fiyat', ALAN[alan].y], ['Dönem', donemAd()], ['Görünüm', gorAdi(g)]], dosya: `botas-fiyat-${gl.length === 1 ? gl[0].id : gl.length + '-secim'}${alan === 'f1' ? '' : '-' + alan}` };
      ic.dataset.g = g;
      basYaz(ic, p);
      ic.querySelector('.pn-secenek').innerHTML = (tel ? `<details class="tg-kadsec"${acikti ? ' open' : ''}><summary><span class="et">Kullanım amacı</span><b>${u.esc(baslik())}</b></summary>${kademe}</details>` : kademe)
        + grupHtml('Fiyat', ['f1', 'top', 'o1'].map((k) => cip('tgalan', k, ALAN[k].y, k === alan)).join(''), 'fy-rahat') + donemHtml().replace('class="pn-grup ', 'class="pn-grup fy-rahat ');
      ic.querySelector('.tg-arac').innerHTML = gorHtml(g);
      const not = ic.querySelector('.trend-not');
      if (degisti) degisti({ baslik: baslik(), alan });
      if (!S.length) { tablolar = []; not.textContent = ''; ic.querySelector('.tg-govde').innerHTML = '<div class="grafik-bos">Bu seçim için kayıt yok.</div>'; } else {
        const r = gor.length ? T.ciz(gor, g, c) : { html: '<div class="grafik-bos">Seçilenlerin bu dönemde kaydı yok; daha uzun bir dönem seçin.</div>', bolumler: [], not: '' };
        tablolar = [Object.assign(ozet(S, c), { ad: baslik() }), Object.assign(r, { ad: baslik(), gor: gorAdi(g), donem: dn })];
        yerlestir(ic.querySelector('.tg-govde'), tablolar, () => p);
        not.textContent = `${S[0].ortak && S.length === 1 ? 'Seçilenlerin hepsinde ÖTV aynı. ' : ''}${r.not || ''}`;
      }
      if (odak) { const b = ic.querySelector(odak); if (b) b.focus({ preventScroll: true }); }
    };
    const secYaz = (l, odak) => { sec = gecerli(tum.filter((s) => l.includes(s.id)).map((s) => s.id)); if (kalici) sakla({ kadl: sec }); ciz(odak); };
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset;
      if (v.tgkad !== undefined) secYaz(isaretle(sec, v.tgkad), `[data-tgkad="${CSS.escape(v.tgkad)}"]`);
      else if (v.tghep !== undefined) secYaz(hepsiMi() ? [olan(['konut'])[0] || acikId[0]] : sec.concat(acikId), '[data-tghep]');
      else if (v.tgalan !== undefined) { alan = v.tgalan; if (kalici) sakla({ alan }); ciz(`[data-tgalan="${alan}"]`); }
      else if (v.tgg !== undefined) { sakla({ [gAnahtar]: v.tgg }); ciz(`[data-tgg="${v.tgg}"]`); }
      else { const x = ortakTik(b); if (x) ciz(x); }
    });
    ic.addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('details.fy-kapbol')) { kapAc = e.target.open; if (kalici) sakla({ kapAc }); } }, true);
    ic.addEventListener('dblclick', (e) => { const b = e.target.closest('[data-tgkad]'); if (b) secYaz([b.dataset.tgkad], `[data-tgkad="${CSS.escape(b.dataset.tgkad)}"]`); });
    ic.addEventListener('change', (e) => { if (e.target.matches('[data-tggizle]')) { sakla({ gizle: !e.target.checked }); ciz('[data-tggizle]'); } });
    ciz();
    return { ic, durum: () => ({ sec, alan }), paylas: () => sayfaModeli(p, tablolar) };
  }

  // ---------------------------------------------------------------------
  //  Fiyatlar › "Botaş fiyat geçmişi" sekmesi ve ana sayfadaki "Hızlı bilgi" fiyat penceresi
  // ---------------------------------------------------------------------
  const yokKutu = () => u.el('<div class="uyari-kutu">Fiyat geçmişi bu cihaza henüz gelmedi. Bilgisayardaki programı bir kez açın; GitHub senkronu açıksa veriler buraya kendiliğinden iner.</div>');
  const sayfaKademeleri = () => { const d = D(); return Array.isArray(d.kadl) && d.kadl.length ? d.kadl : d.kad ? [d.kad] : ['konut']; };
  /** Sayfayı yazar; ekranın tamamını paylaşan modeli veren işlevi döndürür (veri yoksa null) */
  T.fiyatSayfasi = function (kap, ay) {
    if (!T.var()) { kap.appendChild(yokKutu()); return null; }
    if (!D().v67) sakla({ kadl: ['konut'], g: 'yil', v67: 1 });
    const d = D(), kart = u.el('<div class="kart tg-kart"></div>');
    kap.appendChild(kart);
    const e = fiyatEkrani({ ay, son: T.sonAy(), idler: sayfaKademeleri(), alan: ALAN[d.alan] ? d.alan : 'f1', gAnahtar: 'g', ilkG: 'yil', kalici: true });
    kart.appendChild(e.ic);
    return e.paylas;
  };
  /** Hızlı bilgi penceresi: tıklanan kademeyle açılır (v39: yalnız o kademe); buradan başka kademeler eklenebilir */
  T.pencere = function (ay, mod, kademe) {
    const alan = { haric: 'f1', otv: 'o1', dahil: 'top' }[mod] || 'f1', s = kademe && T.bul(kademe);
    const rozet = (a) => BR.rozet(ALAN[a].y), adi = (x) => `${x.baslik} · ${x.alan === 'o1' ? 'ÖTV' : 'fiyat'} değişimleri`;
    let kutu = null, sonu = null;
    const yaz = (x) => { sonu = x; const m = kutu && kutu.closest('.modal'); if (m) { m.querySelector('.modal-birim').innerHTML = rozet(x.alan); m.querySelector('.modal-bas h3').textContent = adi(x); } };
    const e = fiyatEkrani({ ay, son: ay, idler: s ? [s.id] : T.seriler().filter((x) => x.grup === 'boru').map((x) => x.id), alan, gAnahtar: 'pg', kalici: false, degisti: yaz });
    kutu = e.ic; kutu.classList.add('fiyat-detay', 'tg-pencere');
    kutu.querySelector('.tg-dugme').appendChild(GT.paylas.buton(e.paylas, 'Pencereyi paylaş'));
    return u.modal({ baslik: adi(sonu), birim: rozet(alan), icerik: kutu, genis: true, sigdir: true, butonlar: (GT.yetki.gor('fiyatGecmis') ? [{ yazi: 'Fiyatlar sayfasında aç →', deger: 'gecmis', sayfa: true }] : []).concat(GT.app.telSalt || !GT.yetki.gor('fiyatBotas') ? [] : [{ yazi: 'Fiyatları düzenle →', deger: 'git', sayfa: true }]) })
      .then((v) => {
        if (!v) return;
        const x = v === 'gecmis' ? e.durum() : null;
        GT.app[v === 'git' ? 'gir' : 'git']('fiyatlar', { sekme: v === 'git' ? 'botas' : 'gecmis', kwh: false }, x ? () => sakla({ kadl: x.sec, alan: x.alan, g: gorunumSec(D().pg), v67: 1 }) : null);
      });
  };

  // tarife-hizmet.js ve tarife-defter.js'in kullandığı ortak parçalar
  T.ic = {
    ok, iki, veri, AY3, gunAy, tarihYazi, es, sadelestir, aylaraBol, oran, oranYazi, oranSinif, oranKisa, ayniD, cip, grupHtml, ayYil, D, sakla, oranTd, ortakOran, ortakMi, degerTd, payHucre, paySayi, sayiHtml, payOran, tablo,
    pencereAylari, birimle, ozet, yilYil, CIZ, donemHtml, donemAd, donemIlk, gorHtml, cokCip, degistir, isaretCip, isaretle, amacCipleri, ortakTik, sayfaModeli, yerlestir, iskelet, basYaz, gorAdi, donemYazi, yokKutu,
  };
})();
