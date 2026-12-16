/* Gaz Takip Programı - fiyat geçmişi ve sistem kullanım bedelleri (v40, kullanıcı istedi)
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
  const GRUP = [{ id: 'boru', ad: 'Kademe' }, { id: 'cng', ad: 'CNG' }, { id: 'kapali', ad: 'Kapanan tarifeler' }];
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
  /** Ay ay liste: ayın 15'inde geçerli fiyat o ayın fiyatıdır (ayın son günü değişen fiyat ertesi ayın değişimidir).
      [{ ay, v, o: önceki ayın değeri, ev: bu ayın değişimleri }] */
  T.aylar = function (id, alan, son = T.sonAy()) {
    const s = typeof id === 'object' ? id : T.bul(id), ol = T.olaylar(s, alan), l = [];
    if (!ol.length) return l;
    const bit = s.bit && s.bit.slice(0, 7) < son ? s.bit.slice(0, 7) : son;
    let ay = ol[0].t.slice(0, 7), i = 0, v = null;
    if (ol[0].t > ay + '-15') ay = u.ayKaydir(ay, 1);
    for (; ay <= bit; ay = u.ayKaydir(ay, 1)) {
      const ev = [], o = v;
      while (i < ol.length && ol[i].t <= ay + '-15') { ev.push(ol[i]); v = ol[i].v; i++; }
      l.push({ ay, v, o, ev });
    }
    return l;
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
  const dg = (v, o, b = 2) => { const f = oran(o, v); return f === null || Math.abs(f) < 5e-5 ? '' : `<span class="dg ${oranSinif(f)}">${oranYazi(f, b)}</span>`; };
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

  // ---------------------------------------------------------------------
  //  Yıl ağacı: yıllar aşağı doğru, + ile ayları açılır. Fiyat geçmişi (bütün kademeler) ve SKB tabloları kullanır.
  //  kolonlar: [{ ad, alt }], satirlar (eskiden yeniye): [{ ay, ad, not, d: [değer], o: [önceki değer ya da null] }]
  // ---------------------------------------------------------------------
  function agac({ anahtar, baslik = 'Yıl', kolonlar, satirlar, basamak = 4, secili, gizle, ilkAcik, sinif = '' }) {
    const yillar = Array.from(new Set(satirlar.map((r) => r.ay.slice(0, 4)))).sort().reverse();
    const acik = (D().acik || {})[anahtar] || {};
    const acikMi = (y) => (y in acik ? acik[y] : y === (ilkAcik || yillar[0]));
    const gor = [];
    for (const y of yillar) {
      const l = satirlar.filter((r) => r.ay.slice(0, 4) === y), son = l[l.length - 1], onc = satirlar[satirlar.indexOf(l[0]) - 1];
      const n = new Set(l.filter((r) => r.d.some((v, j) => ok(v) && ok(r.o[j]) && !es(v, r.o[j]))).map((r) => r.ay)).size;
      gor.push({ yil: y, ac: acikMi(y), n, ad: y, not: `${AY3[+son.ay.slice(5, 7) - 1]}${n ? ` · ${n} ayda değişti` : ' · değişmedi'}`, d: son.d, o: kolonlar.map((k, j) => (onc ? onc.d[j] : null)) });
      if (acikMi(y)) for (const r of l.slice().reverse()) {
        const deg = r.d.some((v, j) => ok(v) && !(ok(r.o[j]) && es(v, r.o[j])));
        if (gizle && !deg) continue;
        gor.push(Object.assign({ secili: r.ay === secili, deg }, r));
      }
    }
    const hucre = (r, v, j) => {
      const o = r.o[j], deg = ok(v) && ok(o) && !es(v, o), yeni = ok(v) && !ok(o) && !r.yil;
      return `<td class="${deg && !r.yil ? 'dgs ' + (v > o ? 'art' : 'azl') : ''}${!deg && !yeni && !r.yil ? ' ayn' : ''}">${dg(v, o)}${ok(v) ? u.fmt(v, basamak) : '<span class="bos">–</span>'}</td>`;
    };
    const html = `<div class="tablo-kap"><table class="tufe-tablo tg-tablo tg-agac ${sinif}" style="--n:${kolonlar.length}"><thead><tr><th>${u.esc(baslik)}</th>${kolonlar.map((k) => `<th>${u.esc(k.ad)}${k.alt ? `<small>${u.esc(k.alt)}</small>` : ''}</th>`).join('')}</tr></thead><tbody>
      ${gor.map((r) => (r.yil
        ? `<tr class="yil${r.ac ? ' acik' : ''}"><th><button type="button" class="agac-ac" data-tgyil="${r.yil}" data-tganahtar="${u.esc(anahtar)}" data-tgac="${r.ac ? 0 : 1}" aria-expanded="${r.ac}" title="${r.yil}: ayları ${r.ac ? 'kapat' : 'aç'}">${r.ac ? '−' : '+'}</button>${r.yil}<small>${u.esc(r.not)}</small></th>${r.d.map((v, j) => hucre(r, v, j)).join('')}</tr>`
        : `<tr class="ay${r.secili ? ' secili' : ''}"><th>${u.esc(r.ad)}${r.not ? `<small>${u.esc(r.not)}</small>` : ''}</th>${r.d.map((v, j) => hucre(r, v, j)).join('')}</tr>`)).join('')}</tbody></table></div>`;
    const bolum = {
      kolonlar: [{ ad: baslik }].concat(kolonlar.map((k) => ({ ad: k.alt ? `${k.ad} (${k.alt})` : k.ad }))),
      satirlar: gor.map((r) => ({ tip: r.yil ? 'grup' : r.secili ? 'vurgu' : 'alt', h: [r.yil ? `${r.yil} (${AY3[+satirlar.filter((x) => x.ay.slice(0, 4) === r.yil).pop().ay.slice(5, 7) - 1]})` : r.ad + (r.not ? ` · ${r.not}` : '')].concat(r.d.map((v, j) => Object.assign({ y: ok(v) ? u.fmt(v, basamak) : '–' }, pd(v, r.o[j])))) })),
    };
    return { html, bolum };
  }
  /** Ağaçtaki + / − ve "Tümünü aç / kapat" düğmeleri; değiştiyse true */
  function agacTik(e) {
    const b = e.target.closest('[data-tgyil]');
    if (!b) return false;
    const acik = Object.assign({}, D().acik), k = b.dataset.tganahtar;
    acik[k] = Object.assign({}, acik[k], { [b.dataset.tgyil]: b.dataset.tgac === '1' });
    sakla({ acik });
    return `[data-tganahtar="${CSS.escape(k)}"][data-tgyil="${b.dataset.tgyil}"]`;
  }
  function hepsiniAc(anahtarlar, yillar, ac) {
    const acik = Object.assign({}, D().acik);
    for (const k of anahtarlar) acik[k] = Object.fromEntries(yillar.map((y) => [y, ac]));
    sakla({ acik });
  }

  // ---------------------------------------------------------------------
  //  Tek kademe görünümleri (her biri { html, model bölümleri, baslat })
  // ---------------------------------------------------------------------
  T.GORUNUM = [
    { id: 'yilay', ad: 'Yıl × ay', ipucu: 'Yıllar alt alta, aylar yan yana; fiyat değiştiği ayda ▲▼ oranıyla' },
    { id: 'degisim', ad: 'Değişimler', ipucu: 'Yalnız fiyatın değiştiği tarihler, yıl yıl aşağıya' },
    { id: 'yil', ad: 'Yıl yıl', ipucu: 'Her yılın son fiyatı, çubukla' },
    { id: 'grafik', ad: 'Grafik', ipucu: 'Fiyatın zaman içindeki çizgisi' },
  ];
  /** Seçim yapılmamışsa ilk görünüm: telefonda aşağı doğru uzanan liste (12 ay yan yana sığmaz), masaüstünde yıl × ay */
  T.ilkGorunum = () => (GT.app.telefon ? 'degisim' : 'yilay');
  const notBul = (s, t) => ((s.not || []).find((x) => x[0] === t) || [])[1] || '';

  function yilAy(s, alan, ay, son) {
    const l = T.aylar(s, alan, son), m = new Map(l.map((x) => [x.ay, x]));
    const yillar = Array.from(new Set(l.map((x) => x.ay.slice(0, 4)))).reverse();
    const sonu = (y) => { const z = l.filter((x) => x.ay.slice(0, 4) === y); return z.length ? z[z.length - 1].v : null; };
    const gunYazi = (x) => x.ev.filter((e) => e.o !== null && !e.gunsuz && e.t.slice(8, 10) !== '01').map((e) => gunAy(e.t)).join(', ');
    const hucre = (y, i) => {
      const a = `${y}-${iki(i + 1)}`, x = m.get(a);
      if (!x) return '<td class="yok"></td>';
      const ilk = x.o === null, deg = !ilk && !es(x.v, x.o), g = gunYazi(x);
      const ipucu = `${u.ayAd(a)}: ${u.fmt(x.v, 6)} TL/Sm3${x.ev.filter((e) => e.o !== null).map((e) => `\n${tarihYazi(e)}: ${u.fmt(e.o, 6)} → ${u.fmt(e.v, 6)} (${oranYazi(oran(e.o, e.v))})`).join('')}`;
      return `<td class="${deg ? 'dgs ' + (x.v > x.o ? 'art' : 'azl') : ilk ? 'ilk' : 'ayn'}${a === ay ? ' secili' : ''}" title="${u.esc(ipucu)}">${deg ? dg(x.v, x.o) : ''}${u.fmt(x.v, 4)}${g && deg ? `<small>${u.esc(g)}</small>` : ''}</td>`;
    };
    const html = `<div class="tablo-kap"><table class="tufe-tablo tg-tablo tg-yilay"><thead><tr><th>Yıl</th>${AY3.map((a) => `<th>${a}</th>`).join('')}<th class="dgk">Yıl içinde<small>önceki yıl sonuna göre</small></th></tr></thead><tbody>
      ${yillar.map((y, i) => { const f = oran(yillar[i + 1] ? sonu(yillar[i + 1]) : null, sonu(y)); return `<tr><th>${y}</th>${AY3.map((x, j) => hucre(y, j)).join('')}<td class="dgk ${oranSinif(f)}">${oranYazi(f)}</td></tr>`; }).join('')}</tbody></table></div>`;
    const bolumler = [{
      kolonlar: [{ ad: 'Yıl' }].concat(AY3.map((a) => ({ ad: a })), [{ ad: 'Yıl içinde' }]),
      satirlar: yillar.map((y, i) => ({ tip: '', h: [{ y, kalin: true }].concat(AY3.map((a, j) => { const x = m.get(`${y}-${iki(j + 1)}`); return x ? Object.assign({ y: u.fmt(x.v, 4), vurgu: x.ay === ay, soluk: x.o !== null && es(x.v, x.o) }, pd(x.v, x.o, 1)) : ''; }), [oranYazi(oran(yillar[i + 1] ? sonu(yillar[i + 1]) : null, sonu(y)))]) })),
    }];
    return { html, bolumler, payNot: '▲▼ fiyatın değiştiği ay, önceki aya göre. Son sütun önceki yıl sonuna göre.', not: 'Her satır bir yıl. Koyu hücre: fiyatın değiştiği ay, üstünde değişim oranı; ayın 1\'inden başka bir gün değiştiyse altında günü yazar. Soluk: önceki ayla aynı.' };
  }

  function degisimler(s, alan, ay, son) {
    const ol = T.olaylar(s, alan).filter((x) => x.t <= son + '-31').reverse();
    const yillar = Array.from(new Set(ol.map((x) => x.t.slice(0, 4))));
    const enCok = Math.max(0.0001, ...ol.filter((x) => x.o !== null).map((x) => Math.abs(oran(x.o, x.v))));
    const yilOran = (y) => { const z = ol.filter((x) => x.t.slice(0, 4) === y); const bas = z[z.length - 1].o; return bas === null ? null : oran(bas, z[0].v); };
    const satir = (x) => {
      const f = oran(x.o, x.v), nt = notBul(s, x.t);
      return `<tr class="${x.t.slice(0, 7) === ay ? 'secili' : ''}"><th>${u.esc(tarihYazi(x))}${nt ? `<small>${u.esc(nt)}</small>` : ''}</th>${x.o === null ? `<td class="bos">–</td><td><b>${u.fmt(x.v, 4)}</b></td><td class="fk"></td><td class="bos">ilk kayıt</td><td class="tg-cb"></td>`
        : `<td>${u.fmt(x.o, 4)}</td><td><b>${u.fmt(x.v, 4)}</b></td><td class="fk">${x.v > x.o ? '+' : '−'}${u.fmt(Math.abs(x.v - x.o), 4)}</td><td class="${oranSinif(f)}">${oranYazi(f)}</td><td class="tg-cb"><i class="${oranSinif(f)}" style="width:${Math.max(2, Math.round((Math.abs(f) / enCok) * 100))}%"></i></td>`}</tr>`;
    };
    const html = `<div class="tablo-kap"><table class="tufe-tablo tg-tablo tg-degisim"><thead><tr><th>Tarih</th><th>Önceki</th><th>Yeni</th><th class="fk">Fark</th><th>Değişim</th><th class="tg-cb" aria-hidden="true"></th></tr></thead><tbody>
      ${yillar.map((y) => { const z = ol.filter((x) => x.t.slice(0, 4) === y), n = z.filter((x) => x.o !== null).length, f = yilOran(y); return `<tr class="yil"><th>${y}<small>${n ? `${n} değişim` : 'ilk kayıt'}</small></th><td></td><td></td><td class="fk"></td><td class="${oranSinif(f)}">${n > 1 && f !== null ? oranYazi(f) : ''}</td><td class="tg-cb">${n > 1 && f !== null ? '<small>yıl içinde</small>' : ''}</td></tr>${z.map(satir).join('')}`; }).join('')}</tbody></table></div>`;
    const bolumler = [{
      kolonlar: [{ ad: 'Tarih' }, { ad: 'Önceki' }, { ad: 'Yeni' }, { ad: 'Fark' }, { ad: 'Değişim' }],
      satirlar: yillar.flatMap((y) => [{ tip: 'grup', h: [y, '', '', '', oranYazi(yilOran(y))] }].concat(ol.filter((x) => x.t.slice(0, 4) === y).map((x) => ({ tip: x.t.slice(0, 7) === ay ? 'vurgu' : 'alt', h: x.o === null ? [tarihYazi(x), '–', u.fmt(x.v, 4), 'ilk kayıt', '–'] : [tarihYazi(x), u.fmt(x.o, 4), u.fmt(x.v, 4), (x.v > x.o ? '+' : '−') + u.fmt(Math.abs(x.v - x.o), 4), oranYazi(oran(x.o, x.v))] })))),
    }];
    const bilinen = (s.not || []).filter((n) => !ol.some((x) => x.t === n[0])).map((n) => (new RegExp('^(' + u.AYLAR.join('|') + ') \\d{4}').test(n[1]) ? n[1] : `${u.ayAd(n[0].slice(0, 7))}: ${n[1]}`).replace(/\.$/, ''));
    return { html, bolumler, not: `En yeni değişim üstte.${bilinen.length ? ' ' + bilinen.join(' · ') + '.' : ''}` };
  }

  function yilYil(s, alan, ay, son) {
    const l = T.aylar(s, alan, son), yillar = Array.from(new Set(l.map((x) => x.ay.slice(0, 4)))).reverse();
    const r = yillar.map((y) => { const z = l.filter((x) => x.ay.slice(0, 4) === y); return { y, son: z[z.length - 1], n: z.reduce((t, x) => t + x.ev.filter((e) => e.o !== null).length, 0) }; });
    const enCok = Math.max(...r.map((x) => x.son.v));
    const html = `<div class="tablo-kap"><table class="tufe-tablo tg-tablo tg-yil"><thead><tr><th>Yıl</th><th class="tg-cb">Yıl sonu fiyatı</th><th>TL/Sm3</th><th>Önceki yıla göre</th><th>Kaç kez değişti</th></tr></thead><tbody>
      ${r.map((x, i) => { const f = oran(r[i + 1] ? r[i + 1].son.v : null, x.son.v), tam = x.son.ay.slice(5) === '12'; return `<tr class="${x.y === ay.slice(0, 4) ? 'secili' : ''}"><th>${x.y}${tam ? '' : `<small>${AY3[+x.son.ay.slice(5) - 1]} itibarıyla</small>`}</th><td class="tg-cb"><i style="width:${Math.max(0.6, (x.son.v / enCok) * 100).toFixed(1)}%"></i></td><td><b>${u.fmt(x.son.v, 4)}</b></td><td class="${oranSinif(f)}">${oranYazi(f)}</td><td class="${x.n ? '' : 'bos'}">${x.n || '–'}</td></tr>`; }).join('')}</tbody></table></div>`;
    const bolumler = [{ kolonlar: [{ ad: 'Yıl' }, { ad: 'Yıl sonu fiyatı' }, { ad: 'Önceki yıla göre' }, { ad: 'Değişim sayısı' }], satirlar: r.map((x, i) => ({ tip: x.y === ay.slice(0, 4) ? 'vurgu' : '', h: [x.y, u.fmt(x.son.v, 4), oranYazi(oran(r[i + 1] ? r[i + 1].son.v : null, x.son.v)), String(x.n || '–')] })) }];
    return { html, bolumler, not: 'Çubuk yılın son fiyatıdır; hepsi aynı ölçekte.' };
  }

  // ---- grafik: basamaklı çizgi, üzerine gelince ay ve fiyat ----
  const DONEM = [[0, 'Tümü'], [10, 'Son 10 yıl'], [5, 'Son 5 yıl'], [3, 'Son 3 yıl']];
  function grafik(s, alan, ay, son) {
    const yil = D().gYil || 0, log = !!D().gLog;
    const ilk = yil ? u.ayKaydir(son, -12 * yil + 1) : '';
    const l = T.aylar(s, alan, son).filter((x) => x.ay >= ilk);
    const html = `<div class="tg-gr-arac">${grupHtml('Dönem', DONEM.map(([v, y]) => cip('tggy', v, y, v === yil)).join(''))}${grupHtml('Ölçek', cip('tgol', '', 'TL', !log, 'Eşit yükseklik = eşit TL') + cip('tgol', '1', 'Oransal', log, 'Eşit yükseklik = eşit yüzde; eski yılların değişimi de görünür'))}</div>
      <div class="tg-grafik" role="img" aria-label="${u.esc(`${s.ad} fiyatı, ${l.length ? `${u.ayAd(l[0].ay)} ${u.fmt(l[0].v, 4)} TL/Sm3 ile ${u.ayAd(l[l.length - 1].ay)} ${u.fmt(l[l.length - 1].v, 4)} TL/Sm3 arası` : ''}`)}"></div>`;
    const deg = l.filter((x) => x.o !== null && !es(x.v, x.o));
    const bolumler = [{ kolonlar: [{ ad: 'Ay' }, { ad: 'Fiyat' }], satirlar: (deg.length ? deg : l.slice(-1)).slice().reverse().map((x) => ({ tip: x.ay === ay ? 'vurgu' : '', h: [u.ayAd(x.ay), Object.assign({ y: u.fmt(x.v, 4) }, pd(x.v, x.o))] })) }];
    return { html, bolumler, baslat: (kok) => cizGrafik(kok.querySelector('.tg-grafik'), l, log), not: log ? 'Oransal ölçek: aynı yükseklik aynı yüzde değişimdir.' : 'Eski yılların küçük fiyatlarını görmek için "Oransal" ölçeği ya da kısa dönemi seçin.' };
  }
  function cizGrafik(k, l, log) {
    if (!k || l.length < 2) { if (k) k.innerHTML = '<div class="grafik-bos">Grafik için en az iki ay gerekir.</div>'; return; }
    const W = Math.max(280, k.clientWidth), H = W < 520 ? 250 : 330, so = 46, sa = 62, us = 14, al = 26;
    const enAz = Math.min(...l.map((x) => x.v)), enCok = Math.max(...l.map((x) => x.v));
    let y0, y1, cent;
    if (log) {
      const aday = []; for (let e = -3; e < 4; e++) for (const m of [1, 2, 5]) aday.push(m * Math.pow(10, e));
      y0 = aday.filter((x) => x <= enAz * 1.0001).pop(); y1 = aday.find((x) => x >= enCok * 0.9999);
      if (y0 === y1) y1 = aday[aday.indexOf(y0) + 1];
      cent = aday.filter((x) => x >= y0 && x <= y1);
    } else {
      const ham = enCok / 5, us10 = Math.pow(10, Math.floor(Math.log10(ham))), ad = [1, 2, 2.5, 5, 10].map((m) => m * us10).find((m) => m >= ham);
      y0 = 0; y1 = Math.ceil((enCok * 1.02) / ad) * ad; cent = [];
      for (let v = 0; v <= y1 + ad / 2; v += ad) cent.push(v);
    }
    const x = (i) => so + (i / l.length) * (W - so - sa), y = (v) => us + (1 - (log ? Math.log(v / y0) / Math.log(y1 / y0) : (v - y0) / (y1 - y0))) * (H - us - al);
    let yol = `M${x(0).toFixed(1)} ${y(l[0].v).toFixed(1)}`;
    l.forEach((p, i) => { if (i && !es(p.v, l[i - 1].v)) yol += `V${y(p.v).toFixed(1)}`; yol += `H${x(i + 1).toFixed(1)}`; });
    const yilBas = l.map((p, i) => ({ i, y: p.ay.slice(0, 4), m: p.ay.slice(5) })).filter((p, i) => p.m === '01' || i === 0);
    const adim = Math.max(1, Math.ceil((yilBas.length * 44) / (W - so - sa)));
    const sonY = yilBas.length ? +yilBas[yilBas.length - 1].y : 0;
    const ytk = (v) => u.fmt(v, log || y1 < 3 ? (v < 0.1 ? 2 : v < 1 || y1 < 3 ? (Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? 1 : 2) : 0) : Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 1);
    const son = l[l.length - 1], degSay = l.filter((p) => p.o !== null && !es(p.v, p.o)).length;
    k.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
      ${cent.map((v) => `<line class="iz" x1="${so}" x2="${W - sa}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="et" x="${so - 7}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${ytk(v)}</text>`).join('')}
      ${yilBas.filter((p) => p.m === '01' && (sonY - +p.y) % adim === 0).map((p) => `<line class="yc" x1="${x(p.i).toFixed(1)}" x2="${x(p.i).toFixed(1)}" y1="${H - al}" y2="${H - al + 4}"/><text class="et" x="${x(p.i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${p.y}</text>`).join('')}
      <path class="cz" d="${yol}"/>
      ${degSay <= 24 ? l.map((p, i) => (p.o !== null && !es(p.v, p.o) ? `<circle class="nk" cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4"/>` : '')).join('') : ''}
      <text class="son" x="${W - sa + 7}" y="${(y(son.v) + 4).toFixed(1)}">${u.fmt(son.v, 2)}</text>
      <g class="im" style="display:none"><line y1="${us}" y2="${H - al}"/><circle r="5"/></g></svg><div class="tg-ipucu" hidden></div>`;
    const svg = k.querySelector('svg'), im = k.querySelector('.im'), ip = k.querySelector('.tg-ipucu');
    const gez = (e) => {
      const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(l.length - 1, Math.floor(((px - so) / (W - so - sa)) * l.length))), p = l[i], cx = x(i + 0.5), cy = y(p.v);
      im.style.display = ''; im.querySelector('line').setAttribute('x1', cx); im.querySelector('line').setAttribute('x2', cx);
      im.querySelector('circle').setAttribute('cx', cx); im.querySelector('circle').setAttribute('cy', cy);
      const sonDeg = l.slice(0, i + 1).reverse().find((q) => q.o !== null && !es(q.v, q.o));
      ip.innerHTML = `<b>${u.fmt(p.v, 4)}</b> TL/Sm3<span>${u.esc(u.ayAd(p.ay))}</span>${sonDeg ? `<span>${sonDeg === p ? 'bu ay' : u.esc(ayYil(sonDeg.ay))}: <em class="${oranSinif(oran(sonDeg.o, sonDeg.v))}">${oranYazi(oran(sonDeg.o, sonDeg.v))}</em></span>` : ''}`;
      ip.hidden = false;
      const gen = ip.offsetWidth, sx = (cx / W) * r.width;
      ip.style.left = `${Math.max(0, Math.min(r.width - gen, sx > r.width / 2 ? sx - gen - 12 : sx + 12))}px`;
      ip.style.top = `${Math.max(0, (cy / H) * r.height - 58)}px`;
    };
    const cik = () => { im.style.display = 'none'; ip.hidden = true; };
    svg.addEventListener('pointermove', gez); svg.addEventListener('pointerdown', gez); svg.addEventListener('pointerleave', cik);
  }

  /** Bütün kademeler: yıllar aşağı doğru, + ile ayları; sütunlar kademeler */
  function tumKademeler(grup, alan, ay, son) {
    const ser = T.seriler().filter((s) => s.grup === grup && !s.ayni && T.olaylar(s, alan).length);
    const ayni = T.seriler().filter((s) => s.grup === grup && s.ayni).map((s) => `${s.ad} = ${(T.bul(s.ayni) || {}).ad}`);
    const m = ser.map((s) => new Map(T.aylar(s, alan, son).map((x) => [x.ay, x])));
    const tumAylar = Array.from(new Set(m.flatMap((x) => Array.from(x.keys())))).sort();
    const satirlar = tumAylar.map((a) => ({ ay: a, ad: u.AYLAR[+a.slice(5, 7) - 1], not: Array.from(new Set(m.flatMap((x) => (x.get(a) ? x.get(a).ev.filter((e) => e.o !== null && !e.gunsuz && e.t.slice(8, 10) !== '01').map((e) => gunAy(e.t)) : [])))).join(', '), d: m.map((x) => (x.get(a) ? x.get(a).v : null)), o: m.map((x) => (x.get(a) ? x.get(a).o : null)) }));
    const r = agac({ anahtar: 'kad-' + grup, kolonlar: ser.map((s) => ({ ad: s.ad.replace(/^CNG /, '').replace(' Amaçlı', '') })), satirlar, secili: ay, gizle: D().gizle !== false, sinif: 'tg-kad' });
    return { html: r.html, bolumler: [r.bolum], anahtarlar: ['kad-' + grup], yillar: Array.from(new Set(tumAylar.map((a) => a.slice(0, 4)))), agac: true, not: `Yıl satırı: yılın son fiyatı ve önceki yıl sonuna göre değişim; + ile ayları açılır${D().gizle !== false ? ' (yalnız değişiklik olan aylar)' : ''}.${ayni.length ? ' ' + ayni.join(', ') + '.' : ''}${alan === 'f1' && grup === 'boru' ? ' Kademe 1, 2013–2021 arasında konut fiyatıyla aynıydı; öncesinde serbest tüketicide tek fiyat vardı.' : ''}` };
  }

  /** Gösterilen dönem: "Ocak 2005 – Aralık 2026 · 85 değişim" */
  T.aralikYazi = function (id, alan, son = T.sonAy()) {
    const s = id && T.bul(id), ol = s ? T.olaylar(s, alan).filter((x) => x.t <= son + '-31') : null;
    if (!s || !ol.length) return `${u.ayAd(veri().ilk)} – ${u.ayAd(son)}`;
    return `${u.ayAd(ol[0].t.slice(0, 7))} – ${s.bit && s.bit.slice(0, 7) <= son ? tarihYazi({ t: s.bit }) : u.ayAd(son)} · ${ol.length - 1} değişim${s.bit && s.bit.slice(0, 7) <= son ? ' · kapandı' : ''}`;
  };

  /** Tek kademe görünümünü üretir: g 'yilay' | 'degisim' | 'yil' | 'grafik'. ay: vurgulanan ay, son: gösterilen son ay */
  T.gorunum = function (id, g, { alan = 'f1', ay, son = T.sonAy() } = {}) {
    const s = T.bul(id), f = { yilay: yilAy, degisim: degisimler, yil: yilYil, grafik }[g] || yilAy;
    if (!s || !T.olaylar(s, alan).length) return { html: '<div class="grafik-bos">Bu kademe için fiyat kaydı yok.</div>', bolumler: [], not: '' };
    return f(s, alan, ay, son);
  };
  T.tumKademeler = tumKademeler;
  /** Paylaşılan tablonun notu: ekranda tıklamayı anlatan notların yerine kısa açıklama */
  T.payNot = (r) => r.payNot || (r.agac ? 'Yıl satırı: yılın son değeri, ▲▼ önceki yıl sonuna göre. Ay satırında ▲▼ önceki aya göre.' : r.not);
  /** Görünümün içindeki tıklamalar (yıl aç / kapat, grafik dönemi ve ölçeği, değişmeyen aylar); yeniden çizilmeliyse true ya da odak seçicisi */
  T.tik = function (e) {
    const a = agacTik(e);
    if (a) return a;
    const y = e.target.closest('[data-tggy]');
    if (y) { sakla({ gYil: +y.dataset.tggy }); return `[data-tggy="${y.dataset.tggy}"]`; }
    const o = e.target.closest('[data-tgol]');
    if (o) { sakla({ gLog: !!o.dataset.tgol }); return `[data-tgol="${o.dataset.tgol}"]`; }
    return false;
  };
  // pencere boyutu değişince grafik yeni genişlikte çizilir
  window.addEventListener('resize', u.debounce(() => { for (const k of u.$$('.tg-grafik')) if (k.tgCiz) k.tgCiz(); }, 200));
  /** HTML'i kaba yazar, grafiği başlatır */
  T.yerlestir = function (kap, r) {
    kap.innerHTML = r.html;
    if (r.baslat) { r.baslat(kap); const g = kap.querySelector('.tg-grafik'); if (g) g.tgCiz = () => r.baslat(kap); }
  };

  // ---------------------------------------------------------------------
  //  Fiyatlar › "Botaş fiyat geçmişi" sekmesi
  // ---------------------------------------------------------------------
  const yokKutu = () => u.el(`<div class="uyari-kutu">Fiyat geçmişi bu cihaza henüz gelmedi. Bilgisayardaki programı bir kez açın; GitHub senkronu açıksa veriler buraya kendiliğinden iner.</div>`);
  T.fiyatSayfasi = function (kap, ay) {
    if (!T.var()) { kap.appendChild(yokKutu()); return; }
    const ic = u.el('<div class="kart tg"><div class="pn-secenek"></div><div class="tg-bas"><div><h3></h3><span class="daktilo kucuk"></span></div><div class="tg-dugme"></div></div><div class="tg-govde"></div><div class="trend-not kucuk"></div></div>');
    kap.appendChild(ic);
    let r = null;
    const son = T.sonAy();
    const baslikYazi = () => { const d = D(); const s = d.kad && T.bul(d.kad); return s ? s.ad : d.tum === 'cng' ? 'Bütün CNG kademeleri' : 'Bütün kademeler'; };
    const ciz = (odak) => {
      const d = D(), s = d.kad ? T.bul(d.kad) : null, alan = ALAN[d.alan] ? d.alan : 'f1', g = T.GORUNUM.some((x) => x.id === d.g) ? d.g : T.ilkGorunum();
      const tum = s ? null : d.tum === 'cng' ? 'cng' : 'boru';
      const ser = T.seriler();
      const gAd = (x) => (x.grup === 'cng' ? x.ad.replace(/^CNG /, '') : x.ad);
      // telefonda kademeler tek açılır listede: düğmeler ekranın tamamını kaplamasın
      ic.querySelector('.pn-secenek').innerHTML = (GT.app.telefon ? grupHtml('Kademe', `<select name="tgk" aria-label="Kademe">${GRUP.map((gr) => `<optgroup label="${gr.ad}">${gr.id === 'kapali' ? '' : `<option value="*${gr.id}" ${tum === gr.id ? 'selected' : ''}>${gr.id === 'cng' ? 'Bütün CNG kademeleri' : 'Bütün kademeler'}</option>`}${ser.filter((x) => x.grup === gr.id).map((x) => `<option value="${u.esc(x.id)}" ${s && s.id === x.id ? 'selected' : ''}>${u.esc(x.ad)}</option>`).join('')}</optgroup>`).join('')}</select>`) : GRUP.map((gr) => grupHtml(gr.ad, (gr.id === 'kapali' ? '' : cip('tgtum', gr.id, 'Tümü', tum === gr.id)) + ser.filter((x) => x.grup === gr.id).map((x) => cip('tgkad', x.id, gAd(x), s && s.id === x.id)).join(''))).join(''))
        + grupHtml('Fiyat', ['f1', 'top', 'o1'].map((k) => cip('tgalan', k, ALAN[k].y, k === alan)).join(''))
        + (s ? grupHtml('Görünüm', T.GORUNUM.map((x) => cip('tgg', x.id, x.ad, x.id === g, x.ipucu)).join('')) : grupHtml('Aylar', cip('tggizle', '1', 'Yalnız değişen aylar', d.gizle !== false) + cip('tggizle', '', 'Bütün aylar', d.gizle === false) + cip('tghepsi', '1', 'Bütün yılları aç', false) + cip('tghepsi', '', 'Kapat', false)));
      r = s ? T.gorunum(s.id, g, { alan, ay, son }) : tumKademeler(tum, alan, ay, son);
      ic.querySelector('h3').textContent = baslikYazi();
      ic.querySelector('.tg-bas .daktilo').textContent = `${ALAN[alan].birim} · ${T.aralikYazi(s && s.id, alan, son)}`;
      T.yerlestir(ic.querySelector('.tg-govde'), r);
      ic.querySelector('.trend-not').textContent = r.not || '';
      if (typeof odak === 'string') { const b = ic.querySelector(odak); if (b) b.focus({ preventScroll: true }); }
    };
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset;
      if (v.tgkad !== undefined) { sakla({ kad: v.tgkad }); ciz(`[data-tgkad="${CSS.escape(v.tgkad)}"]`); }
      else if (v.tgtum !== undefined) { sakla({ kad: '', tum: v.tgtum }); ciz(`[data-tgtum="${v.tgtum}"]`); }
      else if (v.tgalan !== undefined) { sakla({ alan: v.tgalan }); ciz(`[data-tgalan="${v.tgalan}"]`); }
      else if (v.tgg !== undefined) { sakla({ g: v.tgg }); ciz(`[data-tgg="${v.tgg}"]`); }
      else if (v.tggizle !== undefined) { sakla({ gizle: !!v.tggizle }); ciz(`[data-tggizle="${v.tggizle}"]`); }
      else if (v.tghepsi !== undefined) { hepsiniAc(r.anahtarlar || [], r.yillar || [], !!v.tghepsi); ciz(`[data-tghepsi="${v.tghepsi}"]`); }
      else { const x = T.tik(e); if (x) ciz(x); }
    });
    ic.addEventListener('change', (e) => {
      if (e.target.name !== 'tgk') return;
      const v = e.target.value;
      sakla(v[0] === '*' ? { kad: '', tum: v.slice(1) } : { kad: v }); ciz('[name=tgk]');
    });
    ciz();
    ic.querySelector('.tg-dugme').appendChild(GT.paylas.buton(() => {
      const d = D(), alan = ALAN[d.alan] ? d.alan : 'f1';
      return { ust: GT.ozet.baslik(), baslik: `Botaş fiyat geçmişi · ${baslikYazi()}`, alt: ic.querySelector('.tg-bas .daktilo').textContent, bolumler: r.bolumler, not: T.payNot(r), dosya: `botas-fiyat-gecmisi-${d.kad || d.tum || 'kademeler'}${alan === 'f1' ? '' : '-' + alan}` };
    }));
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
  const kolonAdlari = (ar) => ar.map((a, i) => ({ ad: `${i + 1}. Kademe`, alt: aralikYazi(a) }));
  const grupAd = (s) => { const x = ((GT.S.ana && GT.S.ana.sirketler) || []).find((z) => (s.sirketler || []).includes(z.ad)); const g = x ? x.grup : s.kod >= 7000 ? 'Diğer' : 'Enerya'; return !g || g === 'Diğer' ? 'Büyük Marmara' : g; };
  const sirketAlt = (s) => `${s.kod}${(s.sirketler || []).length > 1 ? ' · ' + s.sirketler.join(', ') : ''}`;

  /** Seçili ayda bütün şirketler: satırlar şirket, sütunlar kademe; ▲▼ önceki aya göre */
  function skbAy(ay) {
    const onc = u.ayKaydir(ay, -1), gr = [], eski = [];
    for (const s of skbSirketler()) {
      const x = T.skb(s.id, ay);
      if (!x) continue;
      const o = T.skb(s.id, onc);
      const r = { s, x, o: o && o.ai === x.ai ? o.v : x.v.map(() => null) };
      if (x.ai < 0) { eski.push(r); continue; }
      let g = gr.find((z) => z.ai === x.ai);
      if (!g) gr.push((g = { ai: x.ai, ar: x.ar, l: [] }));
      g.l.push(r);
    }
    const bolumler = [];
    const tablo = (g) => {
      const gruplar = Array.from(new Set(g.l.map((r) => grupAd(r.s))));
      bolumler.push({
        kolonlar: [{ ad: 'Şirket' }].concat(kolonAdlari(g.ar).map((k) => ({ ad: `${k.ad} (${k.alt})` }))),
        satirlar: gruplar.flatMap((ga) => (gruplar.length > 1 ? [{ tip: 'grup', h: [ga].concat(g.ar.map(() => '')) }] : []).concat(g.l.filter((r) => grupAd(r.s) === ga).map((r) => ({ tip: gruplar.length > 1 ? 'alt' : '', h: [r.s.ad].concat(r.x.v.map((v, j) => Object.assign({ y: u.fmt(v, 6) }, pd(v, r.o[j])))) })))),
      });
      const gunluk = (r) => (r.x.t.slice(8, 10) !== '01' ? ` · değişim: ${+r.x.t.slice(8, 10)} ${u.ayAd(r.x.ay)}` : r.x.hesap ? ' · TÜFE ile hesaplandı' : '');
      return `<div class="tablo-kap"><table class="tufe-tablo tg-tablo tg-skb" style="--n:${g.ar.length}"><thead><tr><th>Şirket</th>${kolonAdlari(g.ar).map((k) => `<th>${k.ad}<small>${u.esc(k.alt)}</small></th>`).join('')}</tr></thead><tbody>${gruplar.map((ga) => (gruplar.length > 1 ? `<tr class="yil"><th colspan="${g.ar.length + 1}">${u.esc(ga)}</th></tr>` : '')
        + g.l.filter((r) => grupAd(r.s) === ga).map((r) => `<tr><th><button type="button" class="tg-ad" data-tgsir="${r.s.id}" title="${u.esc(r.s.ad)}: bütün aylar">${u.esc(r.s.ad)}</button><small>${u.esc(sirketAlt(r.s) + gunluk(r))}</small></th>${r.x.v.map((v, j) => `<td>${dg(v, r.o[j])}${u.fmt(v, 6)}</td>`).join('')}</tr>`).join('')).join('')}</tbody></table></div>`;
    };
    let html = gr.map(tablo).join('');
    if (eski.length) {
      bolumler.push({ baslik: 'Eski tarife (tek bedel)', kolonlar: [{ ad: 'Şirket' }, { ad: 'TL/Sm3' }, { ad: 'cent/Sm3' }, { ad: 'Dolar kuru' }], satirlar: eski.map((r) => ({ tip: '', h: [r.s.ad, Object.assign({ y: u.fmt(r.x.v[0], 6) }, pd(r.x.v[0], r.o[0])), u.fmt(r.x.eski.cent, 5), r.x.eski.kur ? u.fmt(r.x.eski.kur, 4) : '–'] })) });
      html += `<h4 class="tg-alt">Eski tarife · tek bedel <small>dolar cent'i × ayın dolar kuru</small></h4><div class="tablo-kap"><table class="tufe-tablo tg-tablo tg-skb" style="--n:3"><thead><tr><th>Şirket</th><th>TL/Sm3</th><th>cent/Sm3</th><th>Dolar kuru</th></tr></thead><tbody>${eski.map((r) => `<tr><th><button type="button" class="tg-ad" data-tgsir="${r.s.id}">${u.esc(r.s.ad)}</button><small>${u.esc(r.s.eski.ad)}</small></th><td>${dg(r.x.v[0], r.o[0])}${u.fmt(r.x.v[0], 6)}</td><td>${u.fmt(r.x.eski.cent, 5)}</td><td>${r.x.eski.kur ? u.fmt(r.x.eski.kur, 4) : '–'}</td></tr>`).join('')}</tbody></table></div>`;
    }
    if (!html) html = '<div class="grafik-bos">Bu ay için sistem kullanım bedeli kaydı yok.</div>';
    return { html, bolumler, baslik: `Sistem kullanım bedelleri · ${u.ayAd(ay)}`, payNot: 'Kademe aralıkları yıllık tüketime göredir (Sm3). ▲▼ önceki aya göre.', not: 'Kademe aralıkları yıllık tüketime göredir (Sm3). ▲▼ önceki aya göre. Şirket adına tıklayınca bütün ayları açılır.' };
  }

  /** Bir şirketin bütün ayları: kademe aralığı değişen her dönem ayrı tablo, en yenisi üstte */
  function skbSirketGecmisi(s, ay) {
    const l = T.skbKayitlar(s), don = [];
    for (const x of l) { const z = don[don.length - 1]; if (z && z.ai === x.ai) z.l.push(x); else don.push({ ai: x.ai, ar: x.ar, l: [x] }); }
    don.reverse();
    const bolumler = [], anahtarlar = [], yillar = new Set();
    const satirAd = (x, z) => (x.t.slice(8, 10) !== '01' || z.some((y) => y !== x && y.ay === x.ay) ? `${+x.t.slice(8, 10)} ${u.AYLAR[+x.ay.slice(5, 7) - 1]}` : u.AYLAR[+x.ay.slice(5, 7) - 1]);
    let html = don.map((d, i) => {
      const k = `skb-${s.id}-${d.l[0].t}`;
      anahtarlar.push(k); d.l.forEach((x) => yillar.add(x.ay.slice(0, 4)));
      const r = agac({ anahtar: k, kolonlar: kolonAdlari(d.ar), basamak: 6, secili: ay, ilkAcik: i ? '-' : undefined, satirlar: d.l.map((x, j) => ({ ay: x.ay, ad: satirAd(x, d.l), not: x.hesap ? 'TÜFE ile' : '', d: x.v, o: j ? d.l[j - 1].v : d.ar.map(() => null) })), sinif: 'tg-skb' });
      const sg = i ? gunOnce(don[i - 1].l[0].t) : ''; // dönemin son günü: yeni kademelerin başladığı günden önceki gün
      const bas = `${tarihYazi(d.l[0])} – ${!i ? u.ayAd(d.l[d.l.length - 1].ay) : don[i - 1].l[0].t.slice(8, 10) === '01' ? u.ayAd(sg.slice(0, 7)) : tarihYazi({ t: sg })}`;
      r.bolum.baslik = `${bas} · ${d.ar.length} kademe`;
      bolumler.push(r.bolum);
      return `<h4 class="tg-alt">${u.esc(bas)} <small>${d.ar.length} kademe${i ? '' : ' · bugünkü kademeler'}</small></h4>${r.html}`;
    }).join('');
    const e = skbEski(s);
    if (e.length) {
      const k = `skb-${s.id}-eski`;
      anahtarlar.push(k); e.forEach((x) => yillar.add(x.ay.slice(0, 4)));
      const r = agac({ anahtar: k, kolonlar: [{ ad: 'TL/Sm3' }, { ad: 'cent/Sm3' }, { ad: 'Dolar kuru' }], basamak: 5, ilkAcik: '-', satirlar: e.map((x, j) => ({ ay: x.ay, ad: u.AYLAR[+x.ay.slice(5, 7) - 1], d: [x.v, x.cent, x.kur], o: j ? [e[j - 1].v, e[j - 1].cent, e[j - 1].kur] : [null, null, null] })), sinif: 'tg-skb' });
      r.bolum.baslik = `Eski tarife · ${u.ayAd(e[0].ay)} – ${u.ayAd(e[e.length - 1].ay)}`;
      bolumler.push(r.bolum);
      html += `<h4 class="tg-alt">${u.esc(`${u.ayAd(e[0].ay)} – ${u.ayAd(e[e.length - 1].ay)}`)} <small>eski tarife (${u.esc(s.eski.ad)}) · tek bedel, dolar cent'i × ayın dolar kuru</small></h4>${r.html}`;
    } else if (s.eski && s.eski.sifir) {
      html += `<h4 class="tg-alt">${u.esc(`${u.ayAd(s.eski.sifir)} – ${tarihYazi({ t: gunOnce(l[0].t) })}`)} <small>eski tarife (${u.esc(s.eski.ad)})</small></h4><p class="kucuk soluk">Dosyalarda bu dönemin sistem kullanım bedeli 0 (sıfır cent).</p>`;
    }
    return { html, bolumler, anahtarlar, yillar: Array.from(yillar), agac: true, baslik: `Sistem kullanım bedeli · ${s.ad}`, not: 'Yıl satırı: yılın son bedeli ve önceki yıl sonuna göre değişim; + ile ayları açılır. ▲▼ önceki aya göre.' };
  }
  const gunOnce = (t) => { const d = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10) - 1); return u.isoTarih(d); };

  /** Bir kademede bütün şirketler: yıllar aşağı doğru, sütunlar şirket (bugünkü beş kademenin geçerli olduğu aylar) */
  function skbKademe(kn, ay) {
    const sl = skbSirketler(), m = sl.map((s) => { const z = new Map(); for (const x of T.skbKayitlar(s)) if (x.ai === 0) z.set(x.ay, x.v[kn - 1]); return z; });
    const aylar = Array.from(new Set(m.flatMap((x) => Array.from(x.keys())))).sort();
    const r = agac({ anahtar: 'skbk', kolonlar: sl.map((s) => ({ ad: s.ad })), basamak: 6, secili: ay, satirlar: aylar.map((a, i) => ({ ay: a, ad: u.AYLAR[+a.slice(5, 7) - 1], d: m.map((x) => (x.has(a) ? x.get(a) : null)), o: m.map((x) => (i && x.has(aylar[i - 1]) ? x.get(aylar[i - 1]) : null)) })), sinif: 'tg-skb tg-dar' });
    return { html: r.html, bolumler: [r.bolum], anahtarlar: ['skbk'], yillar: Array.from(new Set(aylar.map((a) => a.slice(0, 4)))), agac: true, baslik: `Sistem kullanım bedeli · ${kn}. Kademe (${aralikYazi(veri().skb.araliklar[0][kn - 1])} Sm3)`, not: 'Bugünkü beş kademe Ekim – Kasım 2017\'de başladı; daha eski bedeller "Şirket" görünümünde kendi kademeleriyle durur. Ay içinde değişen bedelde ayın son bedeli yazar.' };
  }

  T.skbSayfasi = function (kap, ay) {
    if (!T.skbVar()) { kap.appendChild(yokKutu()); return; }
    const ic = u.el('<div class="kart tg"><div class="pn-secenek"></div><div class="tg-bas"><div><h3></h3><span class="daktilo kucuk"></span></div><div class="tg-dugme"></div></div><div class="tg-govde"></div><div class="trend-not kucuk"></div></div>');
    kap.appendChild(ic);
    const son = T.skbSonAy(), ilk = veri().ilk || '2005-01';
    let sAy = ay > son ? son : ay, r = null; // seçilen ay her açılışta çalışılan aydan başlar
    const GOR = [{ id: 'ay', ad: 'Bütün şirketler', ipucu: 'Seçili ayda her şirketin kademe kademe bedeli' }, { id: 'sirket', ad: 'Şirket', ipucu: 'Bir şirketin 2005\'ten bugüne bütün ayları' }, { id: 'kademe', ad: 'Kademe', ipucu: 'Bir kademede bütün şirketler yan yana, yıllar aşağı doğru' }];
    const ciz = (odak) => {
      const d = D(), g = GOR.some((x) => x.id === d.sg) ? d.sg : 'ay', s = T.skbSirket(d.ss) || T.skbSirket('konya') || skbSirketler()[0], kn = d.sk >= 1 && d.sk <= 5 ? d.sk : 1;
      const yillar = []; for (let y = +son.slice(0, 4); y >= +ilk.slice(0, 4); y--) yillar.push(y);
      const ar = veri().skb.araliklar[0];
      ic.querySelector('.pn-secenek').innerHTML = grupHtml('Görünüm', GOR.map((x) => cip('tgsg', x.id, x.ad, x.id === g, x.ipucu)).join(''))
        + (g === 'ay' ? grupHtml('Ay', `<button type="button" class="kd-cip" data-tgay="-1" ${sAy <= ilk ? 'disabled' : ''} aria-label="Önceki ay">‹</button><select name="tga" aria-label="Ay">${u.secenekler(u.AYLAR.map((a, i) => ({ v: iki(i + 1), y: a })), sAy.slice(5))}</select><select name="tgy" aria-label="Yıl">${u.secenekler(yillar, sAy.slice(0, 4))}</select><button type="button" class="kd-cip" data-tgay="1" ${sAy >= son ? 'disabled' : ''} aria-label="Sonraki ay">›</button>${sAy !== (ay > son ? son : ay) ? cip('tgay', '0', u.ayAd(ay > son ? son : ay), false) : ''}`)
          : g === 'sirket' ? grupHtml('Şirket', skbSirketler().map((x) => cip('tgss', x.id, x.ad, x.id === s.id, sirketAlt(x))).join(''))
            : grupHtml('Kademe', ar.map((a, i) => cip('tgsk', i + 1, `${i + 1}. Kademe`, i + 1 === kn, aralikYazi(a) + ' Sm3')).join('')))
        + (g === 'ay' ? '' : grupHtml('Yıllar', cip('tghepsi', '1', 'Bütün yılları aç', false) + cip('tghepsi', '', 'Kapat', false)));
      r = g === 'ay' ? skbAy(sAy) : g === 'sirket' ? skbSirketGecmisi(s, ay) : skbKademe(kn, ay);
      ic.querySelector('h3').textContent = r.baslik;
      ic.querySelector('.tg-bas .daktilo').textContent = veri().skb.birim;
      T.yerlestir(ic.querySelector('.tg-govde'), r);
      ic.querySelector('.trend-not').textContent = r.not;
      if (typeof odak === 'string') { const b = ic.querySelector(odak); if (b && !b.disabled) b.focus({ preventScroll: true }); }
    };
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset;
      if (v.tgsg !== undefined) { sakla({ sg: v.tgsg }); ciz(`[data-tgsg="${v.tgsg}"]`); }
      else if (v.tgsir !== undefined) { sakla({ sg: 'sirket', ss: v.tgsir }); ciz('[data-tgsg="sirket"]'); }
      else if (v.tgss !== undefined) { sakla({ ss: v.tgss }); ciz(`[data-tgss="${v.tgss}"]`); }
      else if (v.tgsk !== undefined) { sakla({ sk: +v.tgsk }); ciz(`[data-tgsk="${v.tgsk}"]`); }
      else if (v.tgay !== undefined) { sAy = v.tgay === '0' ? (ay > son ? son : ay) : u.ayKaydir(sAy, +v.tgay); ciz(`[data-tgay="${v.tgay}"]`); }
      else if (v.tghepsi !== undefined) { hepsiniAc(r.anahtarlar || [], r.yillar || [], !!v.tghepsi); ciz(`[data-tghepsi="${v.tghepsi}"]`); }
      else { const x = T.tik(e); if (x) ciz(x); }
    });
    ic.addEventListener('change', (e) => {
      if (!['tga', 'tgy'].includes(e.target.name)) return;
      const a = `${ic.querySelector('[name=tgy]').value}-${ic.querySelector('[name=tga]').value}`;
      sAy = a > son ? son : a < ilk ? ilk : a;
      ciz(`[name=${e.target.name}]`);
    });
    ciz();
    ic.querySelector('.tg-dugme').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: r.baslik, alt: veri().skb.birim, bolumler: r.bolumler, not: T.payNot(r), dosya: 'sistem-kullanim-bedeli' })));
  };
})();
