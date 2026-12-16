/* Gaz Takip Programı - fiyat geçmişi ve sistem kullanım bedelleri (v40; ekranları v41'de yenilendi, kullanıcı istedi)
   Kaynak: "AYLIK GAZ FİYATLARI" klasöründeki fiyat hesaplama dosyaları (2005'ten bugüne). Veri veri/tarife.json'dadır
   (şirket verisi: kod deposuna girmez). Masaüstünde veri\tarife.js'ten okunur, telefona GitHub senkronuyla gelir.

   Veri: { surum, ilk, son, fiyat: [{ id, ad, grup: 'boru'|'cng'|'kapali', kat: [programdaki kategori], d: [[tarih, TL/Sm3]], ayni, bit, not }],
           otv: [[tarih, TL/Sm3]],
           skb: { araliklar: [[kademe aralığı]], sirketler: [{ id, ad, kod, sirketler, d: [[tarih, aralık no, SKB…]], eski: { ad, d: [[ay, TL, cent, kur]] | sifir } }] } }

   Başka sayfaların kullanacağı işlevler:
   - GT.tarife.fiyat('Konut', '2012-05')              → o ayın Botaş fiyatı (TL/Sm3, ÖTV hariç); üçüncü değer 'o1' ÖTV, 'top' ÖTV dahil
   - GT.tarife.skb('Konya', '2026-11')                → { v: [5 kademe], ar: [kademe aralıkları], t, hesap } (KDV ve ÖTV hariç)
   - GT.tarife.skb('Konya', '2026-11', 1)             → 1. kademenin bedeli (sayı) */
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
  //  Yazı ve hücre yardımcıları
  // ---------------------------------------------------------------------
  const oran = (o, v) => (ok(o) && ok(v) && o ? v / o - 1 : null);
  const oranYazi = (f, b = 2) => (f === null ? '–' : Math.abs(f) < 5e-5 ? '%0' : (f > 0 ? '▲ ' : '▼ ') + u.fmtYuzde(Math.abs(f), b));
  const oranSinif = (f) => (f === null || Math.abs(f) < 5e-5 ? '' : f > 0 ? 'artis' : 'azalis');
  const pd = (v, o, b = 2) => GT.paylas.degisim(v, o, b);
  const cip = (veriAd, deger, yazi, aktif, ipucu) => `<button type="button" class="kd-cip${aktif ? ' aktif' : ''}" data-${veriAd}="${u.esc(deger)}" aria-pressed="${!!aktif}"${ipucu ? ` title="${u.esc(ipucu)}"` : ''}>${u.esc(yazi)}</button>`;
  const grupHtml = (ad, ic, sinif = '') => `<div class="pn-grup ${sinif}" role="group" aria-label="${u.esc(ad)}"><span class="et">${u.esc(ad)}</span>${ic}</div>`;
  const ayYil = (ay) => `${AY3[+ay.slice(5, 7) - 1]} ${ay.slice(0, 4)}`;
  const ALAN = { f1: { y: 'ÖTV hariç', ne: 'Fiyat', birim: 'TL/Sm3 · ÖTV hariç' }, o1: { y: 'ÖTV', ne: 'ÖTV', birim: 'TL/Sm3 · özel tüketim vergisi' }, top: { y: 'ÖTV dahil', ne: 'Fiyat', birim: 'TL/Sm3 · ÖTV dahil' } };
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

  // =====================================================================
  //  v41 (kullanıcı istedi): fiyat geçmişi ve sistem kullanım bedelleri aynı ekranı kullanır:
  //  çoklu seçim (tıklama ekler / çıkarır, çift tıklama yalnız onu gösterir) + hızlı seçimler → özet → görünüm (sıkı tablolar, grafik).
  //  Oranlar rakamın altında ve küçük; tablo içeriği kadar geniştir, ekrana yayılmaz; "Yıl yıl" ve "Değişimler"de çubuk yoktur.
  //
  //  Seri: { id, ad, renk: 0-7, cizgi: kesik çizgi deseni, ol: değişimler, ay: ay ay liste, m: ay → kayıt, not }
  //  Bağlam c: { ay: vurgulanan ay, son: son ay, ilk: gösterilen ilk ay ('' hepsi), bas: basamak, ad: sütun adı ('Kademe' | 'Şirket'),
  //              deger: değerin adı ('Fiyat' | 'Bedel'), anahtar: açık yılların saklandığı ad }
  // =====================================================================
  const RENK = ['#c8202c', '#1d4f9c', '#b87a00', '#0f7f5f', '#8b5cd6', '#1f9ccc', '#7c2350', '#2a241e'];
  const oranKisa = (f) => (f === null || Math.abs(f) < 5e-5 ? '' : (f > 0 ? '▲' : '▼') + u.fmtYuzde(Math.abs(f), 2));
  T.oranKisa = oranKisa;
  const kucukOran = (v, o) => { const f = oran(o, v); return oranKisa(f) ? `<span class="dg ${oranSinif(f)}">${oranKisa(f)}</span>` : ''; };
  const oranTd = (f, sinif = '', ek = '') => `<td class="or ${oranSinif(f)} ${sinif}">${f === null ? '<span class="bos">–</span>' : Math.abs(f) < 5e-5 ? '<span class="bos">aynı</span>' : oranKisa(f)}${ek}</td>`;
  const gunluMu = (e) => e.o !== null && !e.gunsuz && e.t.slice(8, 10) !== '01';
  const degerTd = (v, o, bas, { sinif = '', ek = '', ipucu = '' } = {}) => {
    if (!ok(v)) return `<td class="yok ${sinif}"></td>`;
    const ilk = !ok(o), deg = !ilk && !es(v, o);
    return `<td class="${deg ? 'dgs' : ilk ? 'ilk' : 'ayn'} ${sinif}"${ipucu ? ` title="${u.esc(ipucu)}"` : ''}>${u.fmt(v, bas)}${deg ? kucukOran(v, o) + ek : ''}</td>`;
  };
  const ayIpucu = (s, x) => `${s.ad} · ${u.ayAd(x.ay)}: ${u.fmt(x.v, 6)} TL/Sm3${x.ev.filter((e) => e.o !== null).map((e) => `\n${tarihYazi(e)}: ${u.fmt(e.o, 6)} → ${u.fmt(e.v, 6)} (${oranYazi(oran(e.o, e.v))})`).join('')}`;
  const tablo = (sinif, bas, govde) => `<div class="tablo-kap"><table class="tufe-tablo tg-tablo ${sinif}"><thead>${bas}</thead><tbody>${govde}</tbody></table></div>`;
  const pencereAylari = (s, c) => s.ay.filter((x) => x.ay >= (c.ilk || '') && x.ay <= c.son);
  const yillari = (S, c) => Array.from(new Set(S.flatMap((s) => pencereAylari(s, c).map((x) => x.ay.slice(0, 4))))).sort().reverse();
  /** Yılın son kaydı (gösterilen son aya kadar) */
  const yilSonu = (s, y, c) => { for (let i = s.ay.length - 1; i >= 0; i--) { const a = s.ay[i].ay; if (a <= c.son && a.slice(0, 4) === y) return s.ay[i]; if (a.slice(0, 4) < y) break; } return null; };
  const oncYil = (y) => String(+y - 1);
  const yilOrani = (s, y, c) => { const a = yilSonu(s, y, c), o = yilSonu(s, oncYil(y), c); return a && o ? oran(o.v, a.v) : null; };
  const yilDegisim = (s, y, c) => s.ol.filter((x) => x.o !== null && x.t.slice(0, 4) === y && x.t <= c.son + '-31').length;
  const serTh = (s) => `<th${s.alt ? ` title="${u.esc(s.alt)}"` : ''}>${u.esc(s.ad)}</th>`;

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
    const html = tablo('tg-ozet', `<tr><th>${c.ad}</th><th>Güncel<small>${u.esc(ayYil(c.ay))}</small></th><th class="gz">Önceki</th><th>Son değişim</th><th class="sol">Tarih</th><th class="ayir gz">Yılbaşından</th><th>Son 12 ay</th><th class="gz">Son 3 yıl</th></tr>`,
      r.map(({ s, x, d, yb, y1, y3, kapali }) => `<tr><th${s.alt ? ` title="${u.esc(s.alt)}"` : ''}><i class="tg-rk" style="--rk:${RENK[s.renk]}"></i>${u.esc(s.ad)}${kapali ? `<small>kapandı · son ${u.esc(ayYil(x.ay))}</small>` : ''}</th><td class="gn">${u.fmt(x.v, c.bas)}</td><td class="gz onc">${d ? u.fmt(d.o, c.bas) : '<span class="bos">–</span>'}</td>${oranTd(d ? oran(d.o, d.v) : null, '', d ? `<small class="tl">${u.esc(kisaTarih(d))}</small>` : '')}<td class="sol tr">${d ? u.esc(tarihYazi(d)) : `<span class="bos">${u.esc(ayYil(s.ay[0].ay))} ilk kayıt</span>`}</td>${oranTd(yb, 'ayir gz')}${oranTd(y1)}${oranTd(y3, 'gz')}</tr>`).join(''));
    const bolum = {
      baslik: `Özet · ${u.ayAd(c.ay)}`,
      kolonlar: [c.ad, 'Güncel', 'Önceki', 'Son değişim', 'Tarih', 'Yılbaşından', 'Son 12 ay', 'Son 3 yıl'].map((ad) => ({ ad })),
      satirlar: r.map(({ s, x, d, yb, y1, y3 }) => ({ tip: '', h: [s.ad, { y: u.fmt(x.v, c.bas), kalin: true }, d ? u.fmt(d.o, c.bas) : '–', d ? oranYazi(oran(d.o, d.v)) : '–', d ? tarihYazi(d) : '–', oranYazi(yb), oranYazi(y1), oranYazi(y3)] })),
    };
    return { html, bolum };
  }

  // ---------------------------------------------------------------------
  //  Görünümler: f(S, c) → { html, bolumler, not, payNot, baslat, yillar }
  // ---------------------------------------------------------------------
  T.GORUNUM = [
    { id: 'yilay', ad: 'Yıl × ay', ipucu: 'Yıllar alt alta, aylar yan yana; değiştiği ayda oranı altında' },
    { id: 'yil', ad: 'Yıl yıl', ipucu: 'Her yılın son değeri ve önceki yıla göre değişimi; + ile ayları açılır' },
    { id: 'degisim', ad: 'Değişimler', ipucu: 'Yalnız değişimin olduğu tarihler, en yeni üstte' },
    { id: 'grafik', ad: 'Grafik', ipucu: 'Seçilenlerin zaman içindeki çizgileri' },
    { id: 'yan', ad: 'Aylar yan yana', ipucu: 'En yeni ay solda; önceki yıllar kapalı, + ile açılır' },
  ];
  /** Seçim yapılmamışsa ilk görünüm: telefonda aşağı doğru uzanan liste (12 ay yan yana sığmaz), masaüstünde yıl × ay */
  T.ilkGorunum = () => (GT.app.telefon ? 'degisim' : 'yilay');
  const notBul = (s, t) => ((s.not || []).find((x) => x[0] === t) || [])[1] || '';

  /** Yıl × ay: tek seride her satır bir yıl; birden çoksa her yılın altında seçilenler alt alta */
  function yilAy(S, c) {
    const cok = S.length > 1, sat = yillari(S, c).map((y) => ({ y, l: S.filter((s) => yilSonu(s, y, c)) }));
    const hucre = (s, y, i) => {
      const x = s.m.get(`${y}-${iki(i + 1)}`);
      if (!x || x.ay > c.son) return '<td class="yok"></td>';
      const g = cok ? '' : x.ev.filter(gunluMu).map((e) => gunAy(e.t)).join(', ');
      return degerTd(x.v, x.o, c.bas, { sinif: x.ay === c.ay ? 'secili' : '', ek: g ? `<small>${u.esc(g)}</small>` : '', ipucu: ayIpucu(s, x) });
    };
    // hemen her ay değişen değerlerde (sistem kullanım bedeli) renkli zemin bir şey anlatmaz: yalnız oranlar kalır
    const hep = S.flatMap((s) => pencereAylari(s, c)), sik = hep.filter((x) => x.o !== null && !es(x.v, x.o)).length > hep.length / 2;
    const html = tablo(`tg-yilay${cok ? ' cok' : ''}${sik ? ' sik' : ''}`, `<tr><th>Yıl</th>${cok ? `<th class="ks">${c.ad}</th>` : ''}${AY3.map((a) => `<th>${a}</th>`).join('')}<th class="ayir">Yıllık</th></tr>`,
      sat.map(({ y, l }) => l.map((s, j) => `<tr class="${j ? '' : 'yb'}">${j ? '' : `<th class="yl"${l.length > 1 ? ` rowspan="${l.length}"` : ''}>${y}</th>`}${cok ? `<th class="ks">${u.esc(s.ad)}</th>` : ''}${AY3.map((a, i) => hucre(s, y, i)).join('')}${oranTd(yilOrani(s, y, c), 'ayir')}</tr>`).join('')).join(''));
    const bolumler = [{
      kolonlar: [{ ad: 'Yıl' }].concat(cok ? [{ ad: c.ad, sol: true }] : [], AY3.map((a) => ({ ad: a })), [{ ad: 'Yıllık' }]),
      satirlar: sat.flatMap(({ y, l }) => l.map((s, j) => ({ tip: '', h: [{ y: j ? '' : y, kalin: true }].concat(cok ? [s.ad] : [], AY3.map((a, i) => { const x = s.m.get(`${y}-${iki(i + 1)}`); return x && x.ay <= c.son ? Object.assign({ y: u.fmt(x.v, c.bas), vurgu: x.ay === c.ay, soluk: x.o !== null && es(x.v, x.o) }, pd(x.v, x.o, 1)) : ''; }), [oranYazi(yilOrani(s, y, c))]) }))),
    }];
    return { html, bolumler, payNot: '▲▼ değiştiği ay, önceki aya göre. Yıllık: önceki yıl sonuna göre.', not: `Koyu: değiştiği ay, altında önceki aya göre oranı${cok ? '' : '; ayın 1\'inden başka bir gün değiştiyse günü de yazar'}. Soluk: önceki ayla aynı. Yıllık: önceki yıl sonuna göre.` };
  }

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
        if (gizle && !x.some((z) => z && (z.o === null || !es(z.v, z.o)))) continue;
        l.push({ a, ad: u.AYLAR[m - 1], not: Array.from(new Set(x.flatMap((z) => (z ? z.ev.filter(gunluMu).map((e) => gunAy(e.t)) : [])))).join(', '), v: x.map((z) => (z ? z.v : null)), o: x.map((z) => (z ? z.o : null)), secili: a === c.ay });
      }
      return l;
    });
    const bas = (r) => (r.y ? `<th class="yl"><button type="button" class="agac-ac" data-tgyil="${r.y}" data-tganahtar="${u.esc(k)}" data-tgac="${acikMi(r.y) ? 0 : 1}" aria-expanded="${acikMi(r.y)}" title="${r.y}: ayları ${acikMi(r.y) ? 'kapat' : 'aç'}">${acikMi(r.y) ? '−' : '+'}</button>${r.y}${r.not ? `<small>${u.esc(r.not)}</small>` : ''}</th>` : `<th class="ayad">${u.esc(r.ad)}${r.not ? `<small>${u.esc(r.not)}</small>` : ''}</th>`);
    const fark = (v, o) => (ok(v) && ok(o) && !es(v, o) ? (v > o ? '+' : '−') + u.fmt(Math.abs(v - o), c.bas) : '');
    const html = tablo(`tg-agac${tek ? ' tek' : ''}`, `<tr><th>Yıl</th>${tek ? `<th>${c.deger}</th><th>Fark</th><th>Değişim</th><th class="gz">Kaç kez</th>` : S.map(serTh).join('')}</tr>`,
      satirlar.map((r) => `<tr class="${r.y ? 'yil' : 'ay'}${r.secili ? ' secili' : ''}">${bas(r)}${tek
        ? `<td class="${r.y || !ok(r.o[0]) || !es(r.v[0], r.o[0]) ? 'dgs' : 'ayn'}">${u.fmt(r.v[0], c.bas)}</td><td class="fk">${fark(r.v[0], r.o[0])}</td>${oranTd(oran(r.o[0], r.v[0]))}<td class="gz sy">${r.y ? r.n || '<span class="bos">–</span>' : ''}</td>`
        : r.v.map((v, j) => degerTd(v, r.o[j], c.bas)).join('')}</tr>`).join(''));
    const acikVar = satirlar.some((x) => x.a);
    const bolumler = [{
      kolonlar: [{ ad: 'Yıl' }].concat(tek ? [{ ad: c.deger }, { ad: 'Fark' }, { ad: 'Değişim' }, { ad: 'Kaç kez değişti' }] : S.map((s) => ({ ad: s.ad }))),
      satirlar: satirlar.map((r) => ({ tip: r.y ? (acikVar ? 'grup' : '') : r.secili ? 'vurgu' : 'alt', h: [r.ad + (r.not ? ` (${r.not})` : '')].concat(tek ? [u.fmt(r.v[0], c.bas), fark(r.v[0], r.o[0]), oranYazi(oran(r.o[0], r.v[0])), r.y ? String(r.n || '–') : ''] : r.v.map((v, j) => Object.assign({ y: ok(v) ? u.fmt(v, c.bas) : '–' }, pd(v, r.o[j])))) })),
    }];
    return { html, bolumler, yillar, payNot: 'Yıl satırı: yılın son değeri, önceki yıl sonuna göre. Ay satırı: önceki aya göre.', not: `Yıl satırı: yılın son değeri ve önceki yıl sonuna göre değişimi${tek ? '; "Kaç kez": yıl içinde kaç kez değiştiği' : ''}. + ile yılın ayları açılır${gizle ? ' (yalnız değişen aylar)' : ''}.` };
  }

  /** Değişimler: yalnız değişimin olduğu tarihler. Tek seride önceki → yeni, fark, oran; birden çoksa her seri bir sütun */
  function degisimler(S, c) {
    const tek = S.length === 1, s0 = S[0];
    const icinde = (x) => x.t.slice(0, 7) >= (c.ilk || '') && x.t <= c.son + '-31';
    const tarihler = new Map();
    for (const s of S) for (const x of s.ol) if (icinde(x)) tarihler.set(x.t, tarihler.get(x.t) === false ? false : !!x.gunsuz);
    const liste = Array.from(tarihler.keys()).sort().reverse(), yillar = Array.from(new Set(liste.map((t) => t.slice(0, 4))));
    const al = (s, t) => { let z = null; for (const x of s.ol) if (x.t <= t) z = x; else break; return z && s.bit && t > s.bit ? null : z; };
    const ad = (t) => tarihYazi({ t, gunsuz: tarihler.get(t) });
    const farkY = (x) => (x.v > x.o ? '+' : '−') + u.fmt(Math.abs(x.v - x.o), c.bas);
    const satir = (t) => {
      const sec = t.slice(0, 7) === c.ay ? ' class="secili"' : '';
      if (tek) {
        const x = al(s0, t), nt = notBul(s0, t);
        return `<tr${sec}><th class="ayad">${u.esc(ad(t))}${nt ? `<small class="nt">${u.esc(nt)}</small>` : ''}</th>${x.o === null ? `<td></td><td class="dgs">${u.fmt(x.v, c.bas)}</td><td class="fk"></td><td class="or"><span class="bos">ilk kayıt</span></td>` : `<td class="onc">${u.fmt(x.o, c.bas)}</td><td class="dgs">${u.fmt(x.v, c.bas)}</td><td class="fk">${farkY(x)}</td>${oranTd(oran(x.o, x.v))}`}</tr>`;
      }
      return `<tr${sec}><th class="ayad">${u.esc(ad(t))}</th>${S.map((s) => { const x = al(s, t); return !x ? '<td class="yok"></td>' : x.t === t ? degerTd(x.v, x.o, c.bas) : `<td class="nokta" title="${u.esc(`${s.ad}: değişmedi, ${u.fmt(x.v, c.bas)}`)}">·</td>`; }).join('')}</tr>`;
    };
    const yilSatir = (y) => { const n = yilDegisim(s0, y, c); return `<tr class="yil"><th class="yl">${y}${tek ? `<small>${n ? `${n} değişim` : 'ilk kayıt'}</small>` : ''}</th>${tek ? `<td></td><td></td><td class="fk"></td>${n > 1 ? oranTd(yilOrani(s0, y, c)) : '<td></td>'}` : S.map((s) => (yilDegisim(s, y, c) ? oranTd(yilOrani(s, y, c)) : '<td></td>')).join('')}</tr>`; };
    const html = tablo(`tg-degisim${tek ? ' tek' : ''}`, `<tr><th>Tarih</th>${tek ? '<th>Önceki</th><th>Yeni</th><th class="fk">Fark</th><th>Değişim</th>' : S.map(serTh).join('')}</tr>`,
      yillar.map((y) => yilSatir(y) + liste.filter((t) => t.slice(0, 4) === y).map(satir).join('')).join(''));
    const bolumler = [{
      kolonlar: [{ ad: 'Tarih' }].concat(tek ? [{ ad: 'Önceki' }, { ad: 'Yeni' }, { ad: 'Fark' }, { ad: 'Değişim' }] : S.map((s) => ({ ad: s.ad }))),
      satirlar: yillar.flatMap((y) => [{ tip: 'grup', h: [y].concat(tek ? ['', '', '', yilDegisim(s0, y, c) > 1 ? oranYazi(yilOrani(s0, y, c)) : ''] : S.map((s) => (yilDegisim(s, y, c) ? oranYazi(yilOrani(s, y, c)) : ''))) }].concat(liste.filter((t) => t.slice(0, 4) === y).map((t) => {
        const x0 = al(s0, t);
        return {
          tip: t.slice(0, 7) === c.ay ? 'vurgu' : 'alt',
          h: [ad(t)].concat(tek ? (x0.o === null ? ['–', u.fmt(x0.v, c.bas), 'ilk kayıt', '–'] : [u.fmt(x0.o, c.bas), u.fmt(x0.v, c.bas), farkY(x0), oranYazi(oran(x0.o, x0.v))])
            : S.map((s) => { const x = al(s, t); return !x ? '' : x.t === t ? Object.assign({ y: u.fmt(x.v, c.bas), kalin: true }, pd(x.v, x.o)) : { y: '·', soluk: true }; })),
        };
      }))),
    }];
    const bilinen = tek ? (s0.not || []).filter((n) => !s0.ol.some((x) => x.t === n[0])).map((n) => (new RegExp('^(' + u.AYLAR.join('|') + ') \\d{4}').test(n[1]) ? n[1] : `${u.ayAd(n[0].slice(0, 7))}: ${n[1]}`).replace(/\.$/, '')) : [];
    return { html, bolumler, payNot: 'Yıl satırındaki oran önceki yıl sonuna göredir.', not: `En yeni değişim üstte; yıl satırındaki oran önceki yıl sonuna göredir.${tek ? '' : ' Nokta: o tarihte değişmedi.'}${bilinen.length ? ' ' + bilinen.join(' · ') + '.' : ''}` };
  }

  /** Aylar yan yana: satırlar seçilenler, sütunlar aylar (en yeni solda); kapalı yıl tek sütunda son değeriyle durur */
  function yanYana(S, c) {
    const k = c.anahtar + '-yan', acik = (D().acik || {})[k] || {}, acikMi = (y) => (y in acik ? acik[y] : y === c.ay.slice(0, 4));
    const gr = yillari(S, c).map((y) => {
      const l = []; for (let m = 12; m >= 1; m--) { const a = `${y}-${iki(m)}`; if (a <= c.son && a >= (c.ilk || '') && S.some((s) => s.m.has(a))) l.push(a); }
      return { y, ac: acikMi(y), l: acikMi(y) ? l : l.slice(0, 1) };
    });
    const sut = gr.flatMap((g) => g.l.map((a, i) => ({ a, g, yb: i === 0 })));
    const deger = (s, a) => { const x = s.m.get(a); return x ? x.v : null; };
    const onc = (s, i) => { const x = sut[i + 1]; if (x) return deger(s, x.a); const z = s.m.get(sut[i].a); return z ? z.o : null; };
    const html = tablo('tg-yan', `<tr><th rowspan="2">${c.ad}</th>${gr.map((g) => `<th class="yb" colspan="${g.l.length}"><button type="button" class="agac-ac" data-tgyil="${g.y}" data-tganahtar="${u.esc(k)}" data-tgac="${g.ac ? 0 : 1}" aria-expanded="${g.ac}" title="${g.y}: ${g.ac ? 'yalnız yılın son değeri' : 'bütün ayları aç'}">${g.ac ? '−' : '+'}</button>${g.y}</th>`).join('')}</tr><tr>${sut.map((x) => `<th class="${x.yb ? 'yb' : ''}${x.a === c.ay ? ' secili' : ''}">${AY3[+x.a.slice(5) - 1]}</th>`).join('')}</tr>`,
      S.map((s) => `<tr><th>${u.esc(s.ad)}</th>${sut.map((x, i) => degerTd(deger(s, x.a), onc(s, i), c.bas, { sinif: `${x.yb ? 'yb' : ''}${x.a === c.ay ? ' secili' : ''}` })).join('')}</tr>`).join(''));
    const bolumler = [{ kolonlar: [{ ad: c.ad }].concat(sut.map((x) => ({ ad: x.g.ac ? ayYil(x.a) : `${x.g.y} sonu` }))), satirlar: S.map((s) => ({ tip: '', h: [s.ad].concat(sut.map((x, i) => Object.assign({ y: ok(deger(s, x.a)) ? u.fmt(deger(s, x.a), c.bas) : '–', vurgu: x.a === c.ay }, pd(deger(s, x.a), onc(s, i))))) })) }];
    return { html, bolumler, payNot: 'En yeni ay solda; ▲▼ sağındaki sütuna göre.', not: 'En yeni ay solda; oranlar sağındaki sütuna göre. Kapalı yıl, yılın son değerini gösterir; + ile ayları açılır.' };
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
    const olc = OLCEK.some((x) => x[0] === D().gOl) ? D().gOl : '', L = S.slice(0, COK).map((s) => ({ s, l: pencereAylari(s, c) })).filter((x) => x.l.length);
    let taban = '';
    if (olc === 'end') {
      taban = L.map((x) => x.l[0].ay).sort().pop();
      for (const x of L) { const b = x.l.find((z) => z.ay === taban) || x.l[0]; x.l = x.l.filter((z) => z.ay >= b.ay); x.b = b.v; }
    }
    const nok = L.map((x) => ({ s: x.s, p: x.l.map((z, i) => ({ ay: z.ay, v: z.v, y: olc === 'end' ? (z.v / x.b) * 100 : z.v, o: i ? x.l[i - 1].v : null })) }));
    const html = `<div class="tg-gr-arac"><span class="et">Ölçek</span>${OLCEK.map(([v, y, i]) => cip('tgol', v, y, v === olc, i)).join('')}</div>
      <div class="tg-grafik" role="img" aria-label="${u.esc(nok.map((x) => `${x.s.ad}: ${u.ayAd(x.p[0].ay)} ${u.fmt(x.p[0].v, 4)}, ${u.ayAd(x.p[x.p.length - 1].ay)} ${u.fmt(x.p[x.p.length - 1].v, 4)} TL/Sm3`).join('; '))}"></div>
      ${nok.length > 1 ? `<div class="tg-lejant">${nok.map((x, i) => `<button type="button" data-tgln="${i}" aria-pressed="false" title="${u.esc(x.s.ad)}: öne çıkar"><svg width="22" height="8" aria-hidden="true"><line x1="1" x2="21" y1="4" y2="4" stroke="${RENK[x.s.renk]}" stroke-width="3"${x.s.cizgi ? ` stroke-dasharray="${x.s.cizgi}"` : ''}/></svg>${u.esc(x.s.ad)}</button>`).join('')}</div>` : ''}`;
    const d = degisimler(S, c);
    return {
      html, bolumler: d.bolumler, payNot: d.payNot, baslat: (kok) => cizGrafik(kok, nok, olc, c),
      not: (olc === 'end' ? `${u.ayAd(taban)} = 100: çizgi 250'ye geldiyse o tarihten beri 2,5 katına çıkmıştır.` : olc === 'log' ? 'Oransal ölçek: aynı yükseklik aynı yüzde değişimdir.' : 'Eski yılların küçük değerlerini görmek için "Oransal" ölçeği ya da kısa dönemi seçin.') + (S.length > COK ? ` Grafikte en çok ${COK} çizgi gösterilir; ilk ${COK} seçim çizildi.` : '') + (c.son > c.ay ? ` Çizgiler ${u.ayAd(c.son)} sonuna kadar gelir.` : ''),
    };
  }
  let olcuT = null;
  const olcu = (y, f) => { olcuT = olcuT || document.createElement('canvas').getContext('2d'); olcuT.font = f; return olcuT.measureText(y).width; };
  function cizGrafik(kok, N, olc, c) {
    const k = kok.querySelector('.tg-grafik');
    if (!N.length || N.every((x) => x.p.length < 2)) { k.innerHTML = '<div class="grafik-bos">Grafik için en az iki ay gerekir.</div>'; return; }
    const tek = N.length === 1, W = Math.max(280, k.clientWidth), dar = W < 560, H = dar ? 280 : 380;
    const a0 = Math.min(...N.map((x) => ayNo(x.p[0].ay))), a1 = Math.max(...N.map((x) => ayNo(x.p[x.p.length - 1].ay))) + 1;
    const sonN = (x) => x.p[x.p.length - 1];
    const sonYazi = (x) => (olc === 'end' ? u.fmt(sonN(x).y, 0) : u.fmt(sonN(x).v, dar && !tek ? 2 : 4)), etAd = (x) => (tek || dar ? '' : x.s.ad + '  ');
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
    const deg = tek ? N[0].p.filter((p) => p.o !== null && !es(p.v, p.o)) : [], yer = [];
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
        const d = x.p.filter((q) => q.ay <= p.ay && q.o !== null && !es(q.v, q.o)).pop();
        sat.push({ y: p.y, h: `<tr><td><i style="background:${RENK[x.s.renk]}"></i>${u.esc(x.s.ad)}</td><td><b>${u.fmt(p.v, c.bas)}</b></td>${olc === 'end' ? `<td>${u.fmt(p.y, 0)}</td>` : ''}<td>${d ? `${oranKisa(oran(d.o, d.v))} <small>${d.ay === p.ay ? 'bu ay' : u.esc(ayYil(d.ay))}</small>` : ''}</td></tr>` });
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
  const DONEM = [[0, 'Bütün yıllar'], [10, 'Son 10 yıl'], [5, 'Son 5 yıl'], [3, 'Son 3 yıl']];
  const donemHtml = () => grupHtml('Dönem', DONEM.map(([v, y]) => cip('tggy', v, y, v === (D().gYil || 0))).join(''));
  const donemIlk = (son) => (D().gYil ? `${+son.slice(0, 4) - D().gYil + 1}-01` : '');
  const gorHtml = (g, ek = []) => `<div class="tg-sekme" role="group" aria-label="Görünüm">${ek.concat(T.GORUNUM).map((x) => `<button type="button" data-tgg="${x.id}" class="${x.id === g ? 'aktif' : ''}" aria-pressed="${x.id === g}" title="${u.esc(x.ipucu)}">${u.esc(x.ad)}</button>`).join('')}</div>`;
  const agacArac = () => `<span class="tg-agac-arac"><button type="button" data-tghepsi="1">Bütün yılları aç</button><button type="button" data-tghepsi="">Hepsini kapat</button><label><input type="checkbox" data-tggizle${D().gizle === false ? ' checked' : ''}> Değişmeyen ayları da göster</label></span>`;
  /** Çoklu seçim düğmesi; grubun hepsi seçiliyse "dahil" görünür (tıklanınca yalnız o kalır) */
  const cokCip = (ad, deger, yazi, secili, hepsi, ipucu) => cip(ad, deger, yazi, secili && !hepsi, `${ipucu ? ipucu + ' · ' : ''}Tıklayınca eklenir ya da çıkar; çift tıklayınca yalnız bu gösterilir`).replace('class="kd-cip', `class="kd-cip${hepsi ? ' dahil' : ''}`);
  /** Çoklu seçimde tıklama: hepsi seçiliyken tıklanan tek başına kalır; son seçili çıkarılamaz */
  function degistir(secili, id, grup) {
    if (grup.length > 1 && grup.every((x) => secili.includes(x))) return secili.filter((x) => !grup.includes(x)).concat(id);
    if (!secili.includes(id)) return secili.concat(id);
    return secili.length > 1 ? secili.filter((x) => x !== id) : secili;
  }
  /** Görünümün içindeki ortak tıklamalar (yıl aç / kapat, dönem, ölçek, bütün yılları aç); odaklanacak düğmenin seçicisi ya da '' */
  function ortakTik(b, anahtar, yillar) {
    const v = b.dataset;
    if (v.tgyil !== undefined) {
      const acik = Object.assign({}, D().acik), k = v.tganahtar;
      acik[k] = Object.assign({}, acik[k], { [v.tgyil]: v.tgac === '1' }); sakla({ acik });
      return `[data-tganahtar="${CSS.escape(k)}"][data-tgyil="${v.tgyil}"]`;
    }
    if (v.tggy !== undefined) { sakla({ gYil: +v.tggy }); return `[data-tggy="${v.tggy}"]`; }
    if (v.tgol !== undefined) { sakla({ gOl: v.tgol }); return `[data-tgol="${v.tgol}"]`; }
    if (v.tghepsi !== undefined) {
      const acik = Object.assign({}, D().acik, { [anahtar]: Object.fromEntries(yillar.map((y) => [y, !!v.tghepsi])) });
      sakla({ acik }); return `[data-tghepsi="${v.tghepsi}"]`;
    }
    return '';
  }
  // pencere boyutu değişince grafikler yeni genişlikte çizilir, tablolar yeniden ölçülür
  window.addEventListener('resize', u.debounce(() => { for (const k of u.$$('.tg-bolum')) if (k.tgCiz) k.tgCiz(); }, 200));
  /** Bölümleri yazar ({ baslik, r: görünüm, o: özet }), grafikleri başlatır */
  function yerlestir(kap, bolumler) {
    kap.innerHTML = '';
    for (const b of bolumler) {
      const x = u.el(`<section class="tg-bolum">${b.baslik ? `<h4 class="tg-alt">${b.baslik}</h4>` : ''}${b.o ? b.o.html : ''}<div class="tg-gor"></div></section>`);
      x.querySelector('.tg-gor').innerHTML = b.r.html;
      kap.appendChild(x);
      // yerine sığan tablo sayfayla birlikte kayar ve başlığı ekranın üstünde kalır; sığmayan kendi içinde kayar
      x.tgCiz = () => {
        for (const k of x.querySelectorAll('.tg-gor > .tablo-kap')) k.classList.toggle('sg', k.firstElementChild.offsetWidth <= k.parentElement.clientWidth);
        if (b.r.baslat) b.r.baslat(x);
      };
      if (x.isConnected) x.tgCiz(); else queueMicrotask(x.tgCiz); // genişlik ancak sayfaya eklenince bilinir
    }
  }
  const iskelet = () => u.el('<div class="tg"><div class="pn-secenek"></div><div class="tg-bas"><div><h3></h3><span class="daktilo kucuk"></span></div><div class="tg-dugme"></div></div><div class="tg-arac"></div><div class="tg-govde"></div><div class="trend-not kucuk"></div></div>');
  const gorAdi = (g) => (T.GORUNUM.find((z) => z.id === g) || {}).ad || '';

  // ---------------------------------------------------------------------
  //  Botaş fiyat geçmişi: seriler. Sıra: konut grubu, serbest tüketici, diğerleri (ana sayfadaki kademe sırasıyla aynı)
  // ---------------------------------------------------------------------
  const SIRA = ['konut', 'konut2', 'sehit', 'kademe1', 'kademe2', 'elektrik', 'ekmek', 'ibadethane', 'konaklama', 'osb1', 'osb1k', 'osb2', 'kompozit'];
  const SLOT = { konut: 0, kademe1: 1, kademe2: 2, elektrik: 3, ekmek: 4, konut2: 5, sehit: 6, ibadethane: 7, konaklama: 1, osb1: 2, osb1k: 3, osb2: 4, kompozit: 5 };
  const ANA3 = ['konut', 'kademe1', 'kademe2'];
  const kokId = (s) => s.id.replace(/^cng-/, '');
  const sirasi = (s) => GRUP.indexOf(s.grup) * 100 + (SIRA.includes(kokId(s)) ? SIRA.indexOf(kokId(s)) : 50);
  const kisaAd = (s) => s.ad.replace(' Amaçlı', '').replace(/\s*\(Cami.*\)/, '');
  const fiyatTanim = () => T.seriler().slice().sort((a, b) => sirasi(a) - sirasi(b));
  function fiyatSerileri(idler, alan, son) {
    const S = [];
    fiyatTanim().forEach((s, i) => {
      if (!idler.includes(s.id)) return;
      const ol = T.olaylar(s, alan).filter((x) => x.t <= son + '-31'), ay = T.aylar(s, alan, son), bilinen = kokId(s) in SLOT;
      if (!ol.length || !ay.length) return;
      S.push({ id: s.id, ad: kisaAd(s), renk: bilinen ? SLOT[kokId(s)] : i % 8, cizgi: s.grup === 'cng' || !bilinen ? '7 4' : s.grup === 'kapali' ? '2 3' : '', ol, ay, m: new Map(ay.map((x) => [x.ay, x])), not: alan === 'f1' ? s.not : null, bit: s.bit });
    });
    return alan === 'o1' ? otvBirlestir(S) : S;
  }
  T.fiyatSerileri = fiyatSerileri;
  /** ÖTV kademelerin çoğunda aynıdır: ortak aylarda aynı olanlar tek seride birleşir */
  function otvBirlestir(S) {
    const gr = [];
    const uyar = (a, b) => { let n = 0; for (const x of b.ay) { const y = a.m.get(x.ay); if (y) { if (!es(x.v, y.v)) return false; n++; } } return n > 0; };
    for (const s of S) {
      const g = gr.find((x) => x.l.every((z) => uyar(z, s)));
      if (!g) gr.push({ s, l: [s] }); else { g.l.push(s); if (s.ay.length > g.s.ay.length) g.s = s; }
    }
    return gr.map((g) => (g.l.length === 1 ? g.s : Object.assign({}, g.s, { ad: gr.length === 1 ? 'ÖTV' : g.l.length > 2 ? `${g.l[0].ad} ve ${g.l.length - 1} kademe` : g.l.map((x) => x.ad).join(', '), alt: g.l.map((x) => x.ad).join(', '), ortak: g.l.length })));
  }
  /** Kademenin gösterilen değerinin ne zaman, ne kadar değiştiği ve 12 ay öncesine göre oranı (ana sayfa "Hızlı bilgi") */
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
  function fiyatEkrani({ ay, son, idler, alan = 'f1', gAnahtar, kalici, degisti }) {
    const ic = iskelet(), tum = fiyatTanim().filter((s) => { const l = T.olaylar(s, 'f1'); return l.length && l[0].t <= son + '-31'; });
    const G = Object.fromEntries(GRUP.map((g) => [g, tum.filter((s) => s.grup === g).map((s) => s.id)]));
    const olan = (l) => l.filter((id) => tum.some((s) => s.id === id));
    const gecerli = (l) => { const x = olan(l); return x.length ? x : olan(ANA3); };
    let sec = gecerli(idler), bol = [], ekAcik = false;
    const HIZLI = [
      { ad: 'Konut + Kademe 1 · 2', l: olan(ANA3) }, { ad: 'Konut grubu', l: olan(['konut', 'konut2', 'sehit']) }, { ad: 'Serbest tüketici', l: olan(['kademe1', 'kademe2']) },
      { ad: 'Bütün kademeler', l: G.boru }, { ad: 'Bütün CNG', l: G.cng }, { ad: 'Konut: boru + CNG', l: olan(['konut', 'cng-konut']) },
    ].filter((x) => x.l.length);
    const ayni = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
    const baslik = () => { const h = HIZLI.find((x) => x.l.length > 3 && ayni(x.l, sec)), l = tum.filter((s) => sec.includes(s.id)); return l.length <= 3 ? l.map(kisaAd).join(', ') : h ? h.ad : `${l.length} kademe`; };
    const dugmeler = (g) => {
      const hepsi = G[g].length > 1 && G[g].every((x) => sec.includes(x));
      let once = null;
      return tum.filter((s) => s.grup === g).map((s) => {
        const b = SIRA.indexOf(kokId(s)), kume = g !== 'boru' ? 0 : b < 0 || b > 4 ? 2 : b < 3 ? 0 : 1, ara = once !== null && kume !== once ? '<span class="tg-ara" aria-hidden="true"></span>' : '';
        once = kume;
        return ara + cokCip('tgkad', s.id, kisaAd(s).replace(/^CNG /, ''), sec.includes(s.id), hepsi, s.ad);
      }).join('');
    };
    const ciz = (odak) => {
      const g = gorunumSec(D()[gAnahtar]), S = fiyatSerileri(sec, alan, son), tel = GT.app.telefon;
      const hepsiAcik = tel || ekAcik || sec.some((x) => !G.boru.includes(x));
      const kademe = grupHtml('Kademe', dugmeler('boru') + (hepsiAcik || !(G.cng.length + G.kapali.length) ? '' : '<button type="button" class="kd-cip tg-ek" data-tgek>＋ CNG ve kapananlar</button>'))
        + (hepsiAcik ? (G.cng.length ? grupHtml('CNG', dugmeler('cng')) : '') + (G.kapali.length ? grupHtml('Kapanan', dugmeler('kapali')) : '') : '');
      const ac = ic.querySelector('details.tg-kadsec'), acikti = ac && ac.open;
      ic.dataset.g = g;
      ic.querySelector('.pn-secenek').innerHTML = grupHtml('Hızlı seçim', HIZLI.map((x, i) => cip('tghz', i, x.ad, ayni(x.l, sec))).join(''), 'tg-hizli')
        + (tel ? `<details class="tg-kadsec"${acikti ? ' open' : ''}><summary><span class="et">Kademe</span><b>${u.esc(baslik())}</b></summary>${kademe}</details>` : kademe)
        + `<div class="tg-iki">${grupHtml('Fiyat', ['f1', 'top', 'o1'].map((k) => cip('tgalan', k, ALAN[k].y, k === alan)).join(''))}${donemHtml()}</div>`;
      const c = { ay: ay > son ? son : ay, son, ilk: donemIlk(son), bas: 4, ad: 'Kademe', deger: ALAN[alan].ne, anahtar: 'fiyat' };
      ic.querySelector('.tg-arac').innerHTML = gorHtml(g) + (g === 'yil' ? agacArac() : '');
      ic.querySelector('h3').textContent = baslik();
      const gor = S.filter((s) => pencereAylari(s, c).length), not = ic.querySelector('.trend-not');
      if (degisti) degisti({ baslik: baslik(), alan });
      ic.querySelector('.tg-bas .daktilo').textContent = `${ALAN[alan].birim}${S.length ? ` · ${u.ayAd([S.map((s) => s.ay[0].ay).sort()[0], c.ilk].sort().pop())} – ${u.ayAd(son)}` : ''}`;
      if (!S.length) { bol = []; not.textContent = ''; ic.querySelector('.tg-govde').innerHTML = '<div class="grafik-bos">Bu seçim için kayıt yok.</div>'; } else {
        const r = gor.length ? T.ciz(gor, g, c) : { html: '<div class="grafik-bos">Seçilen kademelerin bu dönemde kaydı yok; daha uzun bir dönem seçin.</div>', bolumler: [], not: '' };
        bol = [{ o: ozet(S, c), r }];
        yerlestir(ic.querySelector('.tg-govde'), bol);
        not.textContent = `${S[0].ortak && S.length === 1 ? 'Seçilen kademelerde ÖTV aynı. ' : ''}${r.not || ''}`;
      }
      if (odak) { const b = ic.querySelector(odak); if (b) b.focus({ preventScroll: true }); }
    };
    const secYaz = (l, odak) => { sec = gecerli(tum.filter((s) => l.includes(s.id)).map((s) => s.id)); if (kalici) sakla({ kadl: sec }); ciz(odak); };
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset;
      if (v.tgkad !== undefined) secYaz(degistir(sec, v.tgkad, G[tum.find((s) => s.id === v.tgkad).grup]), `[data-tgkad="${CSS.escape(v.tgkad)}"]`);
      else if (v.tghz !== undefined) secYaz(HIZLI[+v.tghz].l, `[data-tghz="${v.tghz}"]`);
      else if (v.tgek !== undefined) { ekAcik = true; ciz(`[data-tgkad="${CSS.escape(G.cng[0] || G.kapali[0])}"]`); }
      else if (v.tgalan !== undefined) { alan = v.tgalan; if (kalici) sakla({ alan }); ciz(`[data-tgalan="${alan}"]`); }
      else if (v.tgg !== undefined) { sakla({ [gAnahtar]: v.tgg }); ciz(`[data-tgg="${v.tgg}"]`); }
      else { const x = ortakTik(b, 'fiyat', (bol[0] && bol[0].r.yillar) || []); if (x) ciz(x); }
    });
    ic.addEventListener('dblclick', (e) => { const b = e.target.closest('[data-tgkad]'); if (b) secYaz([b.dataset.tgkad], `[data-tgkad="${CSS.escape(b.dataset.tgkad)}"]`); });
    ic.addEventListener('change', (e) => { if (e.target.matches('[data-tggizle]')) { sakla({ gizle: !e.target.checked }); ciz('[data-tggizle]'); } });
    ciz();
    ic.querySelector('.tg-dugme').appendChild(GT.paylas.buton(() => ({
      ust: GT.ozet.baslik(), baslik: `${alan === 'o1' ? 'ÖTV' : 'Botaş fiyatı'} · ${baslik()}`, alt: ic.querySelector('.tg-bas .daktilo').textContent,
      bolumler: bol.flatMap((b) => [b.o.bolum].concat(b.r.bolumler.map((x) => Object.assign({ baslik: gorAdi(ic.dataset.g === 'grafik' ? 'degisim' : ic.dataset.g) }, x)))),
      not: bol.length ? bol[0].r.payNot || '' : '', dosya: `botas-fiyat-${sec.length === 1 ? sec[0] : sec.length + '-kademe'}${alan === 'f1' ? '' : '-' + alan}`,
    })));
    return { ic, durum: () => ({ sec, alan }) };
  }

  // ---------------------------------------------------------------------
  //  Fiyatlar › "Botaş fiyat geçmişi" sekmesi ve ana sayfadaki "Hızlı bilgi" fiyat penceresi
  // ---------------------------------------------------------------------
  const yokKutu = () => u.el('<div class="uyari-kutu">Fiyat geçmişi bu cihaza henüz gelmedi. Bilgisayardaki programı bir kez açın; GitHub senkronu açıksa veriler buraya kendiliğinden iner.</div>');
  const sayfaKademeleri = () => { const d = D(); return Array.isArray(d.kadl) && d.kadl.length ? d.kadl : d.kad ? [d.kad] : ANA3; };
  T.fiyatSayfasi = function (kap, ay) {
    if (!T.var()) { kap.appendChild(yokKutu()); return; }
    const d = D(), kart = u.el('<div class="kart tg-kart"></div>');
    kap.appendChild(kart);
    const e = fiyatEkrani({ ay, son: T.sonAy(), idler: sayfaKademeleri(), alan: ALAN[d.alan] ? d.alan : 'f1', gAnahtar: 'g', kalici: true });
    kart.appendChild(e.ic);
  };
  /** Hızlı bilgi penceresi: tıklanan kademeyle açılır (v39: yalnız o kademe); buradan başka kademeler eklenebilir */
  T.pencere = function (ay, mod, kademe) {
    const alan = { haric: 'f1', otv: 'o1', dahil: 'top' }[mod] || 'f1', s = kademe && T.bul(kademe);
    const rozet = (a) => u.birimRozet('fiyat', ALAN[a].y), adi = (x) => `${x.baslik} · ${x.alan === 'o1' ? 'ÖTV' : 'fiyat'} değişimleri`;
    let kutu = null, sonu = null;
    const yaz = (x) => { sonu = x; const m = kutu && kutu.closest('.modal'); if (m) { m.querySelector('.modal-birim').innerHTML = rozet(x.alan); m.querySelector('.modal-bas h3').textContent = adi(x); } };
    const e = fiyatEkrani({ ay, son: ay, idler: s ? [s.id] : T.seriler().filter((x) => x.grup === 'boru').map((x) => x.id), alan, gAnahtar: 'pg', kalici: false, degisti: yaz });
    kutu = e.ic; kutu.classList.add('fiyat-detay', 'tg-pencere');
    return u.modal({ baslik: adi(sonu), birim: rozet(alan), icerik: kutu, genis: true, sigdir: true, butonlar: [{ yazi: 'Fiyatlar sayfasında aç →', deger: 'gecmis' }].concat(GT.app.salt ? [] : [{ yazi: 'Fiyatları düzenle →', deger: 'git' }], [{ yazi: 'Kapat', tip: 'ana', deger: null }]) })
      .then((v) => {
        if (!v) return;
        if (v === 'gecmis') { const x = e.durum(); sakla({ kadl: x.sec, alan: x.alan, g: gorunumSec(D().pg) }); }
        GT.app.durum.fiyatlar = Object.assign(GT.app.durum.fiyatlar || {}, { sekme: v === 'git' ? 'botas' : 'gecmis' });
        GT.app.git('fiyatlar');
      });
  };

  // ---------------------------------------------------------------------
  //  Sistem kullanım bedelleri (SKB)
  // ---------------------------------------------------------------------
  const skbSirketler = () => (T.skbVar() ? veri().skb.sirketler : []);
  T.skbSirket = (ad) => skbSirketler().find((s) => s.id === ad || s.ad === ad || (s.sirketler || []).includes(ad)) || null;
  /** Şirketin bütün SKB kayıtları (eskiden yeniye): [{ t, ay, ai: aralık no, ar, v: [kademe bedelleri], hesap }].
      Dosyaların son ayından sonra programda açılan aylar TÜFE kuralıyla (n-2) hesaplanır: önceki ay × (1 + TÜFE), 6 hane. */
  T.skbKayitlar = function (ad) {
    const s = typeof ad === 'object' ? ad : T.skbSirket(ad);
    if (!s) return [];
    const ar = veri().skb.araliklar;
    const l = (s.d || []).map((x) => ({ t: x[0], ay: x[0].slice(0, 7), ai: x[1], ar: ar[x[1]], v: x.slice(2) }));
    const hedef = GT.store.aylar().pop() || '';
    for (let x = l[l.length - 1]; x && x.ay < hedef;) {
      const ay = u.ayKaydir(x.ay, 1), f = GT.h.tufeUygulanan(ay);
      if (f === null) break;
      x = { t: ay + '-01', ay, ai: x.ai, ar: x.ar, v: x.v.map((v) => u.yuvarla(v * (1 + f), 6)), hesap: true };
      l.push(x);
    }
    return l;
  };
  /** Eski tarife (dolar cent'i, tek bedel): [{ ay, v, cent, kur }]; sıfır cent dönemi için boş */
  const skbEski = (s) => ((s.eski && s.eski.d) || []).map((x) => ({ ay: x[0], v: x[1], cent: x[2], kur: x[3] }));
  /** Bir şirketin bir aydaki SKB'si (ay içinde değiştiyse son geçerli olan; gun verilirse o gün geçerli olan). kademe: 1-5 */
  T.skb = function (ad, ay, kademe, gun = 31) {
    const s = T.skbSirket(ad);
    if (!s) return null;
    const g = `${ay}-${iki(gun)}`, l = T.skbKayitlar(s);
    let x = null;
    for (const r of l) if (r.t <= g) x = r;
    if (x && x.ay !== ay && x === l[l.length - 1]) x = null; // son kayıttan sonraki ay
    if (!x) {
      const e = skbEski(s).find((r) => r.ay === ay);
      if (e) x = { t: ay + '-01', ay, ai: -1, ar: ['Tek bedel'], v: [e.v], eski: e };
      else if (s.eski && s.eski.sifir && ay >= s.eski.sifir && l.length && ay <= l[0].ay) x = { t: ay + '-01', ay, ai: -1, ar: ['Tek bedel'], v: [0], eski: { ay, v: 0, cent: 0 } };
    }
    if (!x) return null;
    return kademe === undefined ? x : ok(x.v[kademe - 1]) ? x.v[kademe - 1] : null;
  };
  T.skbSonAy = () => skbSirketler().reduce((m, s) => { const l = T.skbKayitlar(s), a = l.length ? l[l.length - 1].ay : ''; return a > m ? a : m; }, '');
  const aralikYazi = (a) => a.replace('-Üzeri', ' üzeri').replace('-', ' – ');
  const grupAd = (s) => { const x = ((GT.S.ana && GT.S.ana.sirketler) || []).find((z) => (s.sirketler || []).includes(z.ad)); const g = x ? x.grup : s.kod >= 7000 ? 'Diğer' : 'Enerya'; return !g || g === 'Diğer' ? 'Büyük Marmara' : g; };
  const sirketAlt = (s) => `${s.kod}${(s.sirketler || []).length > 1 ? ' · ' + s.sirketler.join(', ') : ''}`;
  const gunOnce = (t) => { const d = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10) - 1); return u.isoTarih(d); };
  /** [[tarih, değer]] listesinden seri (ay içinde değişirse ayın son değeri) */
  function seriYap(x, kayit, son) {
    const ol = sadelestir(kayit.map(([t, v]) => ({ t, v }))), ay = aylaraBol(ol, son, '-31');
    return Object.assign({ renk: 0, cizgi: '', ol, ay, m: new Map(ay.map((z) => [z.ay, z])) }, x);
  }
  /** Bugünkü beş kademenin (Ekim – Kasım 2017'den beri) bir şirket ve kademedeki serisi */
  const skbSeri = (s, kn, x) => seriYap(x, T.skbKayitlar(s).filter((r) => r.ai === 0).map((r) => [r.t, r.v[kn - 1]]), T.skbSonAy());

  /** Seçili ayda şirketler: satırlar şirket, sütunlar kademe. geri: kaç ay öncesine göre (1 ya da 12).
      Oran bütün hücrelerde aynıysa (yalnız TÜFE artışı) her hücrede değil, üstte bir kez yazar */
  function skbAy(ay, sirketler, kademeler, geri) {
    const onc = u.ayKaydir(ay, -geri), gr = [], eski = [];
    for (const s of sirketler) {
      const x = T.skb(s.id, ay);
      if (!x) continue;
      const o = T.skb(s.id, onc), r = { s, x, o: o && o.ai === x.ai ? o.v : x.v.map(() => null) };
      if (x.ai < 0) { eski.push(r); continue; }
      let g = gr.find((z) => z.ai === x.ai);
      if (!g) gr.push((g = { ai: x.ai, ar: x.ar, l: [], k: x.ai === 0 ? kademeler.map((n) => n - 1) : x.ar.map((_, i) => i) }));
      g.l.push(r);
    }
    const tumOran = gr.flatMap((g) => g.l.flatMap((r) => g.k.map((j) => oran(r.o[j], r.x.v[j])))), f0 = tumOran[0];
    const tekOran = tumOran.length > 1 && tumOran.every((f) => f !== null && Math.abs(f - f0) < 6e-5) ? f0 : null;
    const goreYazi = geri === 1 ? 'önceki aya göre' : `${ayYil(onc)}'e göre`, bolumler = [];
    const gunluk = (r) => (r.x.t.slice(8, 10) !== '01' && r.x.t.slice(0, 7) === ay ? ` · değişim ${gunAy(r.x.t)}` : r.x.hesap ? ' · TÜFE ile' : '');
    const bolum = (g) => {
      const gruplar = Array.from(new Set(g.l.map((r) => grupAd(r.s)))), ks = g.k;
      bolumler.push({
        kolonlar: [{ ad: 'Şirket' }].concat(ks.map((j) => ({ ad: `${j + 1}. Kademe (${aralikYazi(g.ar[j])})` }))),
        satirlar: gruplar.flatMap((ga) => (gruplar.length > 1 ? [{ tip: 'grup', h: [ga].concat(ks.map(() => '')) }] : []).concat(g.l.filter((r) => grupAd(r.s) === ga).map((r) => ({ tip: gruplar.length > 1 ? 'alt' : '', h: [r.s.ad].concat(ks.map((j) => Object.assign({ y: u.fmt(r.x.v[j], 6) }, tekOran === null ? pd(r.x.v[j], r.o[j]) : {}))) })))),
      });
      return { r: { html: tablo('tg-skb', `<tr><th>Şirket</th>${ks.map((j) => `<th>${j + 1}. Kademe<small>${u.esc(aralikYazi(g.ar[j]))}</small></th>`).join('')}</tr>`,
        gruplar.map((ga) => (gruplar.length > 1 ? `<tr class="yil"><th colspan="${ks.length + 1}">${u.esc(ga)}</th></tr>` : '')
          + g.l.filter((r) => grupAd(r.s) === ga).map((r) => `<tr><th><button type="button" class="tg-ad" data-tgsir="${r.s.id}" title="${u.esc(`${r.s.ad} (${sirketAlt(r.s)}): 2005'ten bugüne bütün aylar`)}">${u.esc(r.s.ad)}</button><small>${u.esc(sirketAlt(r.s) + gunluk(r))}</small></th>${ks.map((j) => (tekOran === null ? degerTd(r.x.v[j], r.o[j], 6) : `<td class="dgs">${u.fmt(r.x.v[j], 6)}</td>`)).join('')}</tr>`).join('')).join('')) } };
    };
    const l = gr.map(bolum);
    if (eski.length) {
      bolumler.push({ baslik: 'Eski tarife (tek bedel)', kolonlar: [{ ad: 'Şirket' }, { ad: 'TL/Sm3' }, { ad: 'cent/Sm3' }, { ad: 'Dolar kuru' }], satirlar: eski.map((r) => ({ tip: '', h: [r.s.ad, Object.assign({ y: u.fmt(r.x.v[0], 6) }, pd(r.x.v[0], r.o[0])), u.fmt(r.x.eski.cent, 5), r.x.eski.kur ? u.fmt(r.x.eski.kur, 4) : '–'] })) });
      l.push({ baslik: 'Eski tarife · tek bedel <small>dolar cent\'i × ayın dolar kuru</small>', r: { html: tablo('tg-skb', '<tr><th>Şirket</th><th>TL/Sm3</th><th>cent/Sm3</th><th>Dolar kuru</th></tr>', eski.map((r) => `<tr><th><button type="button" class="tg-ad" data-tgsir="${r.s.id}">${u.esc(r.s.ad)}</button><small>${u.esc(r.s.eski.ad)}</small></th>${degerTd(r.x.v[0], r.o[0], 6)}<td>${u.fmt(r.x.eski.cent, 5)}</td><td>${r.x.eski.kur ? u.fmt(r.x.eski.kur, 4) : '–'}</td></tr>`).join('')) } });
    }
    if (!l.length) l.push({ r: { html: '<div class="grafik-bos">Bu ay için sistem kullanım bedeli kaydı yok.</div>' } });
    const ust = tekOran === null ? '' : Math.abs(tekOran) < 5e-5 ? `<b>Hepsi aynı</b> ${goreYazi}` : `Hepsinde <b class="${oranSinif(tekOran)}">${oranKisa(tekOran)}</b> ${goreYazi}`;
    return { l, bolumler, ust, not: `Kademe aralıkları yıllık tüketime göredir (Sm3).${tekOran === null ? ` Oranlar ${goreYazi}.` : ''} Şirket adına tıklayınca 2005'ten bugüne bütün ayları açılır.`, payNot: `Kademe aralıkları yıllık tüketime göredir (Sm3). ${tekOran === null ? `▲▼ ${goreYazi}.` : Math.abs(tekOran) < 5e-5 ? `Hepsi ${goreYazi} aynı.` : `Hepsinde ${oranYazi(tekOran)} ${goreYazi}.`}` };
  }

  /** Bir şirketin 2005'ten bugüne bütün bedelleri: kademe aralığı değişen her dönem ayrı tablo, en yenisi üstte; altta eski tarife */
  function skbGecmis(s, ay) {
    const l = T.skbKayitlar(s), don = [], bol = [];
    for (const x of l) { const z = don[don.length - 1]; if (z && z.ai === x.ai) z.l.push(x); else don.push({ ai: x.ai, ar: x.ar, l: [x] }); }
    don.reverse();
    const ekle = (baslik, alt, S, son, bas) => { const r = yilYil(S, { ay, son, ilk: '', bas, ad: 'Kademe', deger: 'Bedel', anahtar: 'skbg' }); r.bolumler[0].baslik = baslik; bol.push({ baslik: `${u.esc(baslik)} <small>${u.esc(alt)}</small>`, r }); };
    don.forEach((d, i) => {
      const sonraki = i ? don[i - 1].l[0].t : '', sg = i ? gunOnce(sonraki) : '', son = i ? (sonraki.slice(8, 10) === '01' ? sg.slice(0, 7) : d.l[d.l.length - 1].ay) : d.l[d.l.length - 1].ay;
      const S = d.ar.map((a, j) => seriYap({ id: String(j), ad: `${j + 1}. Kademe`, alt: aralikYazi(a) }, d.l.map((x) => [x.t, x.v[j]]), son));
      ekle(`${tarihYazi(d.l[0])} – ${!i ? u.ayAd(son) : sonraki.slice(8, 10) === '01' ? u.ayAd(sg.slice(0, 7)) : tarihYazi({ t: sg })}`, d.ar.map((a, j) => `${j + 1}: ${aralikYazi(a)}`).join(' · '), S, son, 6);
    });
    const e = skbEski(s);
    if (e.length) {
      const son = e[e.length - 1].ay, al = (ad, f) => seriYap({ id: ad, ad }, e.map((x) => [x.ay + '-01', f(x)]), son);
      ekle(`${u.ayAd(e[0].ay)} – ${u.ayAd(son)}`, `eski tarife (${s.eski.ad}) · tek bedel: dolar cent'i × ayın dolar kuru`, [al('TL', (x) => x.v), al('cent', (x) => x.cent), al('Dolar kuru', (x) => x.kur)], son, 5);
    } else if (s.eski && s.eski.sifir) {
      bol.push({ baslik: `${u.esc(`${u.ayAd(s.eski.sifir)} – ${tarihYazi({ t: gunOnce(l[0].t) })}`)} <small>eski tarife (${u.esc(s.eski.ad)})</small>`, r: { html: '<p class="kucuk soluk">Dosyalarda bu dönemin sistem kullanım bedeli 0 (sıfır cent).</p>', bolumler: [], yillar: [] } });
    }
    return bol;
  }
  T.skbPencere = function (ad, ay) {
    const s = T.skbSirket(ad), ic = u.el(`<div class="tg tg-pencere dar" data-g="yil"><div class="tg-bas"><div class="tg-arac">${agacArac()}</div><div class="tg-dugme"></div></div><div class="tg-govde"></div><div class="trend-not kucuk">Yıl satırı: yılın son bedeli ve önceki yıl sonuna göre değişimi. + ile yılın ayları açılır.</div></div>`);
    let bol = [];
    const ciz = (odak) => { bol = skbGecmis(s, ay); yerlestir(ic.querySelector('.tg-govde'), bol); if (odak) { const b = ic.querySelector(odak); if (b) b.focus({ preventScroll: true }); } };
    ic.addEventListener('click', (e) => { const b = e.target.closest('button'), x = b && ortakTik(b, 'skbg', bol.flatMap((z) => z.r.yillar || [])); if (x) ciz(x); });
    ic.addEventListener('change', (e) => { if (e.target.matches('[data-tggizle]')) { sakla({ gizle: !e.target.checked }); ciz('[data-tggizle]'); } });
    ciz();
    const baslik = `Sistem kullanım bedeli · ${s.ad}`;
    ic.querySelector('.tg-dugme').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik, alt: veri().skb.birim, bolumler: bol.flatMap((b) => b.r.bolumler), not: 'Yıl satırı: yılın son bedeli, önceki yıl sonuna göre.', dosya: `sistem-kullanim-bedeli-${s.id}` })));
    return u.modal({ baslik, birim: u.birimRozet('fiyat', 'KDV ve ÖTV hariç'), icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: null }] });
  };

  /** Fiyatlar › "Sistem kullanım bedelleri": seçili ayın tablosu ya da fiyat geçmişindeki görünümler; şirket ve kademe çoklu seçilir.
      Tek şirkette kademeler, birden çok şirkette her kademe için şirketler karşılaştırılır */
  T.skbSayfasi = function (kap, ay) {
    if (!T.skbVar()) { kap.appendChild(yokKutu()); return; }
    const kart = u.el('<div class="kart tg-kart"></div>'), ic = iskelet();
    kart.appendChild(ic); kap.appendChild(kart);
    const tumS = skbSirketler(), idS = tumS.map((s) => s.id), son = T.skbSonAy(), ilk = veri().ilk || '2005-01', bugun = ay > son ? son : ay, ar = veri().skb.araliklar[0], N5 = ar.map((_, i) => i + 1);
    const AYG = { id: 'ay', ad: 'Ay tablosu', ipucu: 'Seçili ayda şirketler alt alta, kademeler yan yana' };
    const gruplar = Array.from(new Set(tumS.map(grupAd))).map((g) => ({ ad: g, l: tumS.filter((s) => grupAd(s) === g).map((s) => s.id) }));
    let sAy = bugun, bol = [], pay = null; // seçilen ay her açılışta çalışılan aydan başlar
    const sirket = () => { const l = (D().ssl || []).filter((x) => idS.includes(x)); return l.length ? idS.filter((x) => l.includes(x)) : idS; };
    // ay tablosunda bütün kademeler; geçmişte tek şirkette hepsi, birden çok şirkette 1. kademe ile başlar
    const kademe = (g) => { const l = (D()[g === 'ay' ? 'skl' : 'skh'] || []).filter((n) => N5.includes(n)); return l.length ? N5.filter((n) => l.includes(n)) : g === 'ay' || sirket().length === 1 ? N5 : [1]; };
    const ciz = (odak) => {
      const d = D(), g = d.sg === 'ay' || !CIZ[d.sg] ? 'ay' : d.sg, sl = sirket(), kl = kademe(g), geri = d.sgeri === 12 ? 12 : 1, hepsiS = sl.length === idS.length, hepsiK = kl.length === 5, tel = GT.app.telefon;
      const S = tumS.filter((s) => sl.includes(s.id)), tam = gruplar.find((x) => x.l.length > 1 && x.l.length === sl.length && x.l.every((z) => sl.includes(z))), adlar = hepsiS ? 'Bütün şirketler' : tam ? tam.ad : S.length > 3 ? `${S.length} şirket` : S.map((s) => s.ad).join(', ');
      const yillar = []; for (let y = +son.slice(0, 4); y >= +ilk.slice(0, 4); y--) yillar.push(y);
      const sGrup = grupHtml('Şirket', cip('tgsh', '*', 'Hepsi', hepsiS) + gruplar.map((x, i) => cip('tgsh', i, x.ad, !hepsiS && x === tam)).join('') + '<span class="tg-ara" aria-hidden="true"></span>' + tumS.map((s) => cokCip('tgss', s.id, s.ad, sl.includes(s.id), hepsiS, sirketAlt(s))).join(''));
      const ac = ic.querySelector('details.tg-kadsec'), acikti = ac && ac.open;
      ic.dataset.g = g;
      ic.querySelector('.pn-secenek').innerHTML = (tel ? `<details class="tg-kadsec"${acikti ? ' open' : ''}><summary><span class="et">Şirket</span><b>${u.esc(adlar)}</b></summary>${sGrup}</details>` : sGrup)
        + grupHtml('Kademe', cip('tgkh', '*', 'Hepsi', hepsiK) + '<span class="tg-ara" aria-hidden="true"></span>' + ar.map((a, i) => cokCip('tgsk', i + 1, `${i + 1}. Kademe`, kl.includes(i + 1), hepsiK, aralikYazi(a) + ' Sm3')).join(''))
        + (g === 'ay' ? `<div class="tg-iki">${grupHtml('Ay', `<button type="button" class="kd-cip" data-tgay="-1" ${sAy <= ilk ? 'disabled' : ''} aria-label="Önceki ay">‹</button><select name="tga" aria-label="Ay">${u.secenekler(u.AYLAR.map((a, i) => ({ v: iki(i + 1), y: a })), sAy.slice(5))}</select><select name="tgy" aria-label="Yıl">${u.secenekler(yillar, sAy.slice(0, 4))}</select><button type="button" class="kd-cip" data-tgay="1" ${sAy >= son ? 'disabled' : ''} aria-label="Sonraki ay">›</button>${sAy !== bugun ? cip('tgay', '0', u.ayAd(bugun), false) : ''}`)}${grupHtml('Oran', cip('tggeri', 1, 'Önceki aya göre', geri === 1) + cip('tggeri', 12, 'Bir yıl öncesine göre', geri === 12))}</div>` : donemHtml());
      ic.querySelector('.tg-arac').innerHTML = gorHtml(g, [AYG]) + (g === 'yil' ? agacArac() : '');
      const bas = ic.querySelector('h3'), alt = ic.querySelector('.tg-bas .daktilo'), not = ic.querySelector('.trend-not');
      if (g === 'ay') {
        const r = skbAy(sAy, S, kl, geri);
        bol = r.l; pay = { bolumler: r.bolumler, not: r.payNot };
        bas.textContent = `${u.ayAd(sAy)} · ${adlar}`;
        alt.innerHTML = `${u.esc(veri().skb.birim)}${r.ust ? ` · ${r.ust}` : ''}`; not.textContent = r.not;
      } else {
        const tek = S.length === 1, c = { ay: bugun, son, ilk: donemIlk(son), bas: 6, ad: tek ? 'Kademe' : 'Şirket', deger: 'Bedel', anahtar: 'skb' };
        const kume = tek ? [{ baslik: '', S: kl.map((n) => skbSeri(S[0], n, { id: 'k' + n, ad: `${n}. Kademe`, alt: aralikYazi(ar[n - 1]), renk: n - 1 })) }]
          : kl.map((n) => ({ baslik: `${n}. Kademe <small>yıllık tüketim ${u.esc(aralikYazi(ar[n - 1]))}</small>`, ad: `${n}. Kademe`, S: S.map((s) => { const i = idS.indexOf(s.id); return skbSeri(s, n, { id: s.id, ad: s.ad, renk: i % 8, cizgi: i > 7 ? '7 4' : '' }); }) }));
        bol = kume.map((z) => ({ baslik: kl.length > 1 ? z.baslik : '', ad: z.ad || '', o: ozet(z.S, c), r: T.ciz(z.S.filter((s) => pencereAylari(s, c).length), g, c) }));
        const ilkAy = [bol.length ? kume.flatMap((z) => z.S.map((s) => s.ay[0].ay)).sort()[0] : ilk, c.ilk].sort().pop();
        pay = { bolumler: bol.flatMap((b) => [Object.assign({}, b.o.bolum, { baslik: `${b.ad ? b.ad + ' · ' : ''}${b.o.bolum.baslik}` })].concat(b.r.bolumler.map((x) => Object.assign({ baslik: `${b.ad ? b.ad + ' · ' : ''}${gorAdi(g === 'grafik' ? 'degisim' : g)}` }, x)))), not: bol[0].r.payNot };
        bas.textContent = `${adlar} · ${kl.length === 5 ? 'bütün kademeler' : kl.map((n) => n + '.').join(', ') + ' Kademe'}`;
        alt.textContent = `${veri().skb.birim} · ${u.ayAd(ilkAy)} – ${u.ayAd(son)}`;
        not.innerHTML = `${u.esc(bol[0].r.not || '')} Bugünkü beş kademe Ekim – Kasım 2017'de başladı${tek ? `; <button type="button" class="tg-ad" data-tgsir="${S[0].id}">2005'ten beri bütün bedelleri aç →</button>` : '; daha eskisi için ay tablosunda şirket adına tıklayın.'}`;
      }
      yerlestir(ic.querySelector('.tg-govde'), bol);
      if (odak) { const b = ic.querySelector(odak); if (b && !b.disabled) b.focus({ preventScroll: true }); }
    };
    const kAnahtar = () => (ic.dataset.g === 'ay' ? 'skl' : 'skh');
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset;
      if (v.tgg !== undefined) { sakla({ sg: v.tgg }); ciz(`[data-tgg="${v.tgg}"]`); }
      else if (v.tgsir !== undefined) T.skbPencere(v.tgsir, bugun);
      else if (v.tgss !== undefined) { const l = degistir(sirket(), v.tgss, idS); sakla({ ssl: l.length === idS.length ? [] : l }); ciz(`[data-tgss="${v.tgss}"]`); }
      else if (v.tgsh !== undefined) { sakla({ ssl: v.tgsh === '*' ? [] : gruplar[+v.tgsh].l }); ciz(`[data-tgsh="${v.tgsh}"]`); }
      else if (v.tgsk !== undefined) { sakla({ [kAnahtar()]: degistir(kademe(ic.dataset.g), +v.tgsk, N5) }); ciz(`[data-tgsk="${v.tgsk}"]`); }
      else if (v.tgkh !== undefined) { sakla({ [kAnahtar()]: N5 }); ciz('[data-tgkh]'); }
      else if (v.tggeri !== undefined) { sakla({ sgeri: +v.tggeri }); ciz(`[data-tggeri="${v.tggeri}"]`); }
      else if (v.tgay !== undefined) { sAy = v.tgay === '0' ? bugun : u.ayKaydir(sAy, +v.tgay); ciz(`[data-tgay="${v.tgay}"]`); }
      else { const x = ortakTik(b, 'skb', bol.flatMap((z) => z.r.yillar || [])); if (x) ciz(x); }
    });
    ic.addEventListener('dblclick', (e) => {
      const s = e.target.closest('[data-tgss]'), k = e.target.closest('[data-tgsk]');
      if (s) { sakla({ ssl: [s.dataset.tgss] }); ciz(`[data-tgss="${s.dataset.tgss}"]`); } else if (k) { sakla({ [kAnahtar()]: [+k.dataset.tgsk] }); ciz(`[data-tgsk="${k.dataset.tgsk}"]`); }
    });
    ic.addEventListener('change', (e) => {
      if (e.target.matches('[data-tggizle]')) { sakla({ gizle: !e.target.checked }); ciz('[data-tggizle]'); return; }
      if (!['tga', 'tgy'].includes(e.target.name)) return;
      const a = `${ic.querySelector('[name=tgy]').value}-${ic.querySelector('[name=tga]').value}`;
      sAy = a > son ? son : a < ilk ? ilk : a;
      ciz(`[name=${e.target.name}]`);
    });
    ciz();
    ic.querySelector('.tg-dugme').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: `Sistem kullanım bedeli · ${ic.querySelector('h3').textContent}`, alt: ic.querySelector('.tg-bas .daktilo').textContent, bolumler: pay.bolumler, not: pay.not, dosya: 'sistem-kullanim-bedeli' })));
  };
})();
