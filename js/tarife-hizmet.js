/* Gaz Takip Programı - Fiyatlar › "Hizmet bedelleri" sekmesi (v42, kullanıcı istedi)
   Tek başlık altında iki ayrı bölüm: "LNG / CNG hizmet bedeli" ve "Sistem kullanım bedeli (SKB)". Düzen ve görünümler Botaş fiyat
   geçmişiyle aynıdır (tarife.js). Bütün satırlarda aynı olan oran (TÜFE) her hücrede değil bir kez yazılır.

   SKB kademeleri EPDK'ya göre 6'dır (kullanıcı istedi): dosyalardaki ilk kademe (0-100.000 Sm3) 1. kademe 0-10.000 ve 2. kademe
   10.001-100.000 olarak ayrılır, bedelleri aynıdır; dosyalardaki 2-5. kademeler 3-6 olur. Ekim - Kasım 2017'den önceki eski aralıklar
   (2-4 kademe) olduğu gibi kalır. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, T = GT.tarife, BR = GT.birim;
  const { ok, iki, veri, gunAy, tarihYazi, sadelestir, aylaraBol, oran, oranYazi, oranSinif, oranKisa, cip, grupHtml, ayYil, D, sakla, oranTd, ortakOran, ortakMi, degerTd, payHucre, paySayi, sayiHtml, payOran, tablo,
    pencereAylari, birimle, ozet, yilYil, CIZ, donemHtml, donemAd, donemIlk, gorHtml, cokCip, degistir, isaretCip, isaretle, ortakTik, sayfaModeli, yerlestir, iskelet, basYaz, gorAdi, donemYazi, yokKutu } = T.ic;
  const AYG = { id: 'ay', ad: 'Ay tablosu', ipucu: 'Seçili ayın bedelleri' };
  const odakla = (ic, odak) => { if (!odak) return; const b = ic.querySelector(odak); if (b && !b.disabled) b.focus({ preventScroll: true }); };
  /** [[tarih, değer]] listesinden seri (ay içinde değişirse ayın son değeri) */
  function seriYap(x, kayit, son) {
    const ol = sadelestir(kayit.map(([t, v]) => ({ t, v }))), ay = aylaraBol(ol, son, '-31');
    return Object.assign({ renk: 0, cizgi: '', ol, ay, m: new Map(ay.map((z) => [z.ay, z])) }, x);
  }
  /** Ay seçimi: ‹ ay yıl › ve çalışılan aya dönüş */
  function ayHtml(sAy, ilk, son, bugun) {
    const yillar = []; for (let y = +son.slice(0, 4); y >= +ilk.slice(0, 4); y--) yillar.push(y);
    return grupHtml('Ay', `<button type="button" class="kd-cip" data-tgay="-1" ${sAy <= ilk ? 'disabled' : ''} aria-label="Önceki ay">‹</button><select name="tga" aria-label="Ay">${u.secenekler(u.AYLAR.map((a, i) => ({ v: iki(i + 1), y: a })), sAy.slice(5))}</select><select name="tgy" aria-label="Yıl">${u.secenekler(yillar, sAy.slice(0, 4))}</select><button type="button" class="kd-cip" data-tgay="1" ${sAy >= son ? 'disabled' : ''} aria-label="Sonraki ay">›</button>${sAy !== bugun ? cip('tgay', '0', u.ayAd(bugun), false) : ''}`);
  }
  const secilenAy = (ic, ilk, son) => { const a = `${ic.querySelector('[name=tgy]').value}-${ic.querySelector('[name=tga]').value}`; return a > son ? son : a < ilk ? ilk : a; };
  Object.assign(T.ic, { ayHtml, secilenAy }); // tarife-il.js de kullanır
  const geriHtml = (geri) => grupHtml('Oran', cip('tggeri', 1, 'Önceki aya göre', geri === 1) + cip('tggeri', 12, 'Bir yıl öncesine göre', geri === 12));
  /** Oran o ayın TÜFE'siyse kaynağı yazar: "Ekim 2026 TÜFE" */
  const tufeAdi = (ay, f, tol) => { const t = GT.h.tufeUygulanan(ay); return t !== null && ortakMi(f, t, tol) ? `${u.ayAd(GT.h.tufeKaynakAy(ay))} TÜFE` : ''; };

  // =====================================================================
  //  Sistem kullanım bedelleri (SKB): veri
  // =====================================================================
  const ARALIK6 = ['0-10.000', '10.001-100.000'];
  const skbSirketler = () => (T.skbVar() ? veri().skb.sirketler : []);
  T.skbSirket = (ad) => skbSirketler().find((s) => s.id === ad || s.ad === ad || (s.sirketler || []).includes(ad)) || null;
  /** Bugünkü (EPDK) altı kademenin aralıkları */
  T.skbAraliklar = () => ARALIK6.concat(veri().skb.araliklar[0].slice(1));
  /** Şirketin bütün SKB kayıtları (eskiden yeniye): [{ t, ay, ai: aralık no, ar, v: [kademe bedelleri], hesap }].
      Dosyaların son ayından sonra programda açılan aylar TÜFE kuralıyla (n-2) hesaplanır: önceki ay × (1 + TÜFE), 6 hane. */
  T.skbKayitlar = function (ad) {
    const s = typeof ad === 'object' ? ad : T.skbSirket(ad);
    if (!s) return [];
    const ar = veri().skb.araliklar, ar6 = T.skbAraliklar();
    // ilk kademe ikiye ayrılır (bedeli aynı): EPDK 6 kademe
    const l = (s.d || []).map((x) => ({ t: x[0], ay: x[0].slice(0, 7), ai: x[1], ar: x[1] === 0 ? ar6 : ar[x[1]], v: x[1] === 0 ? [x[2]].concat(x.slice(2)) : x.slice(2) }));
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
  /** Bir şirketin bir aydaki SKB'si (ay içinde değiştiyse son geçerli olan; gun verilirse o gün geçerli olan). kademe: 1-6 (EPDK) */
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
  T.skbEski = skbEski; // v51: tarife-skb.js (Tüm SKB) de kullanır
  T.skbSonAy = () => skbSirketler().reduce((m, s) => { const l = T.skbKayitlar(s), a = l.length ? l[l.length - 1].ay : ''; return a > m ? a : m; }, '');
  const aralikYazi = (a) => a.replace('-Üzeri', ' ve üzeri').replace('-', ' – ');
  T.aralikYazi = aralikYazi;
  const grupAd = (T.skbGrup = (s) => { const x = ((GT.S.ana && GT.S.ana.sirketler) || []).find((z) => (s.sirketler || []).includes(z.ad)); const g = x ? x.grup : s.kod >= 7000 ? 'Diğer' : 'Enerya'; return !g || g === 'Diğer' ? 'Büyük Marmara' : g; });
  const sirketAlt = (s) => `${s.kod}${(s.sirketler || []).length > 1 ? ' · ' + s.sirketler.join(', ') : ''}`;
  const gunOnce = (t) => { const d = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10) - 1); return u.isoTarih(d); };
  /** Bugünkü altı kademenin (Ekim – Kasım 2017'den beri) bir şirket ve kademedeki serisi */
  const skbSeri = (s, kn, x) => birimle(seriYap(x, T.skbKayitlar(s).filter((r) => r.ai === 0).map((r) => [r.t, r.v[kn - 1]]), T.skbSonAy()));
  const SKB_ALT = 'KDV ve ÖTV hariç';
  /** Sonraki dönem ayın 1'inde başlıyorsa önceki dönem bir önceki ayda biter, yoksa o ayda */
  const bitisAy = (t) => (t.slice(8, 10) === '01' ? u.ayKaydir(t.slice(0, 7), -1) : t.slice(0, 7));

  /** v51 (kullanıcı istedi: "tüm şirketleri rahat göreceğimiz şekilde alta ekle"): bugünkü altı kademeden önceki dönemler,
      seçili görünümle, bütün seçili şirketler yan yana. Eski kademeli tarife: her kademe ayrı tablo, şirketin aralığı adının altında
      (aralıklar şirkete göre farklıdır). Eski tek bedel (dolar cent'i × ayın kuru): bütün şirketler tek tabloda;
      dosyalarda 0 cent olan şirketler o aylarda 0 */
  function skbEskiTablolar(S, idS, g, c0) {
    const kad = [], tek = [], sifir = [];
    for (const s of S) {
      const i = idS.indexOf(s.id), st = { renk: i % 8, cizgi: i > 7 ? '7 4' : '' }, l = T.skbKayitlar(s), bugunku = l.find((r) => r.ai === 0), eski = l.filter((r) => r.ai > 0);
      if (eski.length) {
        const sn = bugunku ? bitisAy(bugunku.t) : eski[eski.length - 1].ay, n = Math.max(...eski.map((r) => r.v.length));
        for (let j = 0; j < n; j++) {
          const kl = eski.filter((r) => ok(r.v[j]));
          if (!kl.length) continue;
          const ar = Array.from(new Set(kl.map((r) => aralikYazi(r.ar[j])))).join(' · ');
          (kad[j] = kad[j] || []).push(birimle(seriYap(Object.assign({ id: s.id, ad: s.ad, alt: ar + ' Sm3', altYaz: true }, st), kl.map((r) => [r.t, r.v[j]]), sn)));
        }
      }
      const e = skbEski(s), ilkK = eski[0] || bugunku;
      if (e.length) tek.push(birimle(seriYap(Object.assign({ id: s.id, ad: s.ad, alt: s.eski.ad, altYaz: true }, st), e.map((x) => [x.ay + '-01', x.v]), e[e.length - 1].ay)));
      else if (s.eski && s.eski.sifir && ilkK) { sifir.push(s.ad); tek.push(birimle(seriYap(Object.assign({ id: s.id, ad: s.ad, alt: `${s.eski.ad} · 0 cent`, altYaz: true }, st), [[s.eski.sifir + '-01', 0]], bitisAy(ilkK.t)))); }
    }
    const tablo1 = (ad, l, k, ust) => {
      const sn = l.reduce((m, x) => { const a = x.ay.length ? x.ay[x.ay.length - 1].ay : ''; return a > m ? a : m; }, '');
      const c = Object.assign({}, c0, { son: sn, ad: 'Şirket', anahtar: 'skbe' + k, acYil: sn.slice(0, 4) }), z = l.filter((x) => pencereAylari(x, c).length);
      return z.length ? Object.assign(CIZ[g](z, c), { ad, gor: gorAdi(g), donem: donemYazi(z, c), ust: ust ? u.esc(ust) : '' }) : null;
    };
    // aralıklar şirkete göre farklı: başlıkta aralık → şirketler
    const araliklar = (l) => { const m = new Map(); for (const x of l) m.set(x.alt, (m.get(x.alt) || []).concat(x.ad)); return Array.from(m, ([ar, s]) => `${ar}: ${s.join(', ')}`).join(' · '); };
    const out = kad.map((l, j) => tablo1(`Eski kademeli tarife · ${j + 1}. kademe`, l, j + 1, araliklar(l))).filter(Boolean);
    const t = tablo1('Eski tarife · tek bedel', tek, 't', `dolar cent'i × ayın dolar kuru${sifir.length ? ` · ${sifir.join(', ')}: dosyalarda 0 cent` : ''}`);
    if (t) out.push(t);
    const bas = { ayrac: 'Eski dönemler', alt: out.length ? 'bugünkü altı kademeden önce · 2005 – 2017 · bütün seçili şirketler' : 'Seçili dönemde eski tarife yok: 2005 – 2017 için Dönem › "Bütün yıllar"' };
    return [bas].concat(out);
  }

  /** Seçili ayda şirketler: satırlar şirket, sütunlar kademe. geri: kaç ay öncesine göre (1 ya da 12).
      Oranların çoğu aynıysa (TÜFE artışı) tablonun üstünde bir kez yazar; farklı olan, kendi rakamının altında yazar */
  function skbAy(ay, sirketler, kademeler, geri) {
    const onc = u.ayKaydir(ay, -geri), gr = [], eski = [], B = (v) => BR.al(v), bas = BR.bas(6);
    for (const s of sirketler) {
      const x = T.skb(s.id, ay);
      if (!x) continue;
      const o = T.skb(s.id, onc), r = { s, x, v: x.v.map(B), o: o && o.ai === x.ai ? o.v.map(B) : x.v.map(() => null) };
      if (x.ai < 0) { eski.push(r); continue; }
      let g = gr.find((z) => z.ai === x.ai);
      if (!g) gr.push((g = { ai: x.ai, ar: x.ar, l: [], k: x.ai === 0 ? kademeler.map((n) => n - 1) : x.ar.map((_, i) => i) }));
      g.l.push(r);
    }
    const f = (r, j) => oran(r.o[j], r.v[j]), hepsi = gr.flatMap((g) => g.l.flatMap((r) => g.k.map((j) => f(r, j)))), tek = ortakOran(hepsi);
    const goreYazi = geri === 1 ? 'önceki aya göre' : `${ayYil(onc)}'e göre`;
    const gunluk = (r) => (r.x.t.slice(8, 10) !== '01' && r.x.t.slice(0, 7) === ay ? ` · değişim ${gunAy(r.x.t)}` : r.x.hesap ? ' · TÜFE ile' : '');
    const farkli = tek !== null && hepsi.some((z) => z === null || !ortakMi(z, tek)), kaynak = tek !== null && geri === 1 ? tufeAdi(ay, tek) : '';
    const ust = tek === null ? (hepsi.length && hepsi.every((z) => z !== null && Math.abs(z) < 5e-5) ? `Hepsi aynı, ${goreYazi}` : '')
      : `${farkli ? 'Oranı yazmayanlarda' : 'Hepsinde'} <b class="${oranSinif(tek)}">${oranKisa(tek)}</b> ${kaynak ? `(${u.esc(kaynak)})` : goreYazi}`;
    const payNot = `Kademe aralıkları yıllık tüketimdir (Sm3). ${tek === null ? `▲▼ ${goreYazi}.` : `${farkli ? 'Oranı yazmayanlarda' : 'Hepsinde'} ${oranYazi(tek)} ${kaynak || goreYazi}.`}`;
    const adTh = (r, alt) => `<th><button type="button" class="tg-ad" data-tgsir="${r.s.id}" title="${u.esc(`${r.s.ad} (${sirketAlt(r.s)}): 2005'ten bugüne bütün aylar`)}">${u.esc(r.s.ad)}</button><small>${u.esc(alt)}</small></th>`;
    const l = gr.map((g) => {
      const gruplar = Array.from(new Set(g.l.map((r) => grupAd(r.s)))), ks = g.k;
      // bütün tabloda ortak oran yoksa şirketin kademelerinde ortak olan oran kendi sütununda
      const so = new Map(g.l.map((r) => [r, tek === null ? ortakOran(ks.map((j) => f(r, j))) : tek])), sutun = tek === null && Array.from(so.values()).some((z) => z !== null);
      const sat = (ga) => g.l.filter((r) => grupAd(r.s) === ga);
      return {
        gor: 'Ay tablosu', donem: u.ayAd(ay), ust, payNot,
        html: tablo('tg-skb', `<tr><th>Şirket</th>${sutun ? '<th class="ortk">Değişim</th>' : ''}${ks.map((j) => `<th>${j + 1}. Kademe<small>${u.esc(aralikYazi(g.ar[j]))}</small></th>`).join('')}</tr>`,
          gruplar.map((ga) => (gruplar.length > 1 ? `<tr class="yil"><th colspan="${ks.length + 1 + (sutun ? 1 : 0)}">${u.esc(ga)}</th></tr>` : '')
            + sat(ga).map((r) => `<tr>${adTh(r, sirketAlt(r.s) + gunluk(r))}${sutun ? oranTd(so.get(r), 'ortk') : ''}${ks.map((j) => degerTd(r.v[j], r.o[j], bas, { ort: so.get(r) })).join('')}</tr>`).join('')).join('')),
        bolumler: [{
          kolonlar: [{ ad: 'Şirket' }].concat(sutun ? [{ ad: 'Değişim' }] : [], ks.map((j) => ({ ad: `${j + 1}. Kademe`, alt: aralikYazi(g.ar[j]) }))),
          satirlar: gruplar.flatMap((ga) => (gruplar.length > 1 ? [{ tip: 'grup', h: [ga].concat(sutun ? [''] : [], ks.map(() => '')) }] : []).concat(sat(ga).map((r) => ({ tip: gruplar.length > 1 ? 'alt' : '', h: [{ y: r.s.ad, kalin: true }].concat(sutun ? [payOran(so.get(r))] : [], ks.map((j) => payHucre(r.v[j], r.o[j], bas, { ort: so.get(r) }))) })))),
        }],
      };
    });
    if (eski.length) {
      const kur = (r) => (r.x.eski.kur ? u.fmt(r.x.eski.kur, 4) : '–'), cent = (r) => u.fmt(B(r.x.eski.cent), BR.bas(5)), bb = BR.kwhMi() ? 'kWh' : 'Sm3';
      l.push({
        gor: 'Eski tarife', donem: u.ayAd(ay), ust: 'tek bedel: dolar cent\'i × ayın dolar kuru', payNot: 'Eski tarife tek bedeldir: dolar cent\'i × ayın dolar kuru.',
        html: tablo('tg-skb', `<tr><th>Şirket</th><th>Bedel (TL)</th><th>Dolar cent'i</th><th>Dolar kuru</th></tr>`, eski.map((r) => `<tr>${adTh(r, r.s.eski.ad)}${degerTd(r.v[0], r.o[0], bas)}<td>${cent(r)}</td><td>${kur(r)}</td></tr>`).join('')),
        bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: `TL/${bb}` }, { ad: `cent/${bb}` }, { ad: 'Dolar kuru' }], satirlar: eski.map((r) => ({ tip: '', h: [{ y: r.s.ad, kalin: true }, payHucre(r.v[0], r.o[0], bas), cent(r), kur(r)] })) }],
      });
    }
    if (!l.length) l.push({ html: '<div class="grafik-bos">Bu ay için sistem kullanım bedeli kaydı yok.</div>', bolumler: [], gor: 'Ay tablosu', donem: u.ayAd(ay) });
    return { l, not: 'Şirket adına tıklayınca 2005\'ten bugüne bütün ayları açılır.' };
  }

  /** Bir şirketin 2005'ten bugüne bütün bedelleri: kademe aralığı değişen her dönem ayrı tablo, en yenisi üstte; altta eski tarife */
  function skbGecmis(s, ay) {
    const l = T.skbKayitlar(s), don = [], bol = [];
    for (const x of l) { const z = don[don.length - 1]; if (z && z.ai === x.ai) z.l.push(x); else don.push({ ai: x.ai, ar: x.ar, l: [x] }); }
    don.reverse();
    const ekle = (donem, ust, S, son, bas, ortak) => { const r = yilYil(S.map(birimle), { ay, son, ilk: '', bas: BR.bas(bas), ad: 'Kademe', deger: 'Bedel', anahtar: 'skbg', ortak }); bol.push(Object.assign(r, { ad: s.ad, gor: donem, ust: u.esc(ust) })); };
    don.forEach((d, i) => {
      const sonraki = i ? don[i - 1].l[0].t : '', sg = i ? gunOnce(sonraki) : '', son = i ? (sonraki.slice(8, 10) === '01' ? sg.slice(0, 7) : d.l[d.l.length - 1].ay) : d.l[d.l.length - 1].ay;
      const S = d.ar.map((a, j) => seriYap({ id: String(j), ad: `${j + 1}. Kademe`, alt: aralikYazi(a), altYaz: true }, d.l.map((x) => [x.t, x.v[j]]), son));
      ekle(`${tarihYazi(d.l[0])} – ${!i ? u.ayAd(son) : sonraki.slice(8, 10) === '01' ? u.ayAd(sg.slice(0, 7)) : tarihYazi({ t: sg })}`, i ? '' : 'bugünkü altı kademe', S, son, 6, true);
    });
    const e = skbEski(s);
    if (e.length) {
      const son = e[e.length - 1].ay, al = (ad, f, birimsiz) => seriYap({ id: ad, ad, birimsiz }, e.map((x) => [x.ay + '-01', f(x)]), son);
      ekle(`${u.ayAd(e[0].ay)} – ${u.ayAd(son)}`, `eski tarife (${s.eski.ad}) · tek bedel: dolar cent'i × ayın dolar kuru`, [al('TL', (x) => x.v), al('cent', (x) => x.cent), al('Dolar kuru', (x) => x.kur, true)], son, 5, false);
    } else if (s.eski && s.eski.sifir) {
      bol.push({ ad: s.ad, gor: `${u.ayAd(s.eski.sifir)} – ${tarihYazi({ t: gunOnce(l[0].t) })}`, ust: `eski tarife (${u.esc(s.eski.ad)})`, html: '<p class="kucuk soluk tg-bosnot">Dosyalarda bu dönemin sistem kullanım bedeli 0 (sıfır cent).</p>', bolumler: [] });
    }
    return bol;
  }
  T.skbPencere = function (ad, ay) {
    const s = T.skbSirket(ad), ic = u.el('<div class="tg tg-pencere orta" data-g="yil"><div class="tg-bas"><div></div><div class="tg-dugme"><span class="tg-birim"></span></div></div><div class="tg-govde"></div><div class="trend-not kucuk">Yıl satırı: yılın son bedeli ve önceki yıl sonuna göre değişimi. + ile yılın ayları açılır. "Değişim": kademelerin hepsinde aynı olan oran (TÜFE).</div></div>');
    const p = () => ({ tur: 'Sistem kullanım bedeli (SKB)', secim: s.ad, alt: `${BR.ad()} · ${SKB_ALT}`, ozellik: [['Şirket', `${s.ad} (${sirketAlt(s)})`]], dosya: `sistem-kullanim-bedeli-${s.id}` });
    let bol = [];
    const ciz = (odak) => {
      bol = skbGecmis(s, ay); ic.querySelector('.tg-birim').innerHTML = BR.dugme(); yerlestir(ic.querySelector('.tg-govde'), bol, p); odakla(ic, odak);
      const m = ic.closest('.modal'); if (m) m.querySelector('.modal-birim').innerHTML = BR.rozet(SKB_ALT);
    };
    ic.addEventListener('click', (e) => { const b = e.target.closest('button'), x = b && ortakTik(b); if (x) ciz(x); });
    ic.addEventListener('change', (e) => { if (e.target.matches('[data-tggizle]')) { sakla({ gizle: !e.target.checked }); ciz('[data-tggizle]'); } });
    ciz();
    return u.modal({ baslik: `Sistem kullanım bedeli · ${s.ad}`, birim: BR.rozet(SKB_ALT), icerik: ic, genis: true, sigdir: true, butonlar: [] });
  };

  // =====================================================================
  //  SKB ekranı: seçili ayın tablosu ya da geçmiş görünümleri; şirket ve kademe çoklu seçilir.
  //  Tek şirkette kademeler, birden çok şirkette her kademe için şirketler karşılaştırılır
  // =====================================================================
  function skbEkrani(kart, ay) {
    const ic = iskelet();
    kart.appendChild(ic);
    const defter = u.el('<button type="button" class="tg-defter-btn" title="EPDK mevzuatına göre SKB nasıl güncellenir: formül ve örnek hesap"><svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><path d="M9 5h22a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H9z" fill="#fffdf7" stroke="currentColor" stroke-width="2"/><path d="M9 5v30M5 10h6M5 16h6M5 22h6M5 28h6" stroke="#d7262e" stroke-width="2" stroke-linecap="round"/><path d="M15 13h13M15 19h13M15 25h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".65"/></svg><span>TÜFE<br>hesaplama</span></button>');
    defter.onclick = () => T.defter();
    const konut = u.el('<button type="button" class="tg-defter-btn" data-konut title="Doğal gaz faturası nasıl hesaplanır: Botaş fiyatı + ÖTV + SKB, KDV ve tüketim"><svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><path d="M5 19 20 6l15 13v15H5z" fill="#fffdf7" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M20 14c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500 1.500 1 2 2 2 3 1.500-2 2-4.500 1.500-7.500z" fill="#d7262e"/></svg><span>Konut fiyatı<br>hesaplama</span></button>');
    konut.onclick = () => T.konutDefter();
    const ikisi = u.el('<span class="tg-defterler"></span>');
    ikisi.append(defter, konut);
    ic.querySelector('.tg-dugme').appendChild(ikisi);
    const tumS = skbSirketler(), idS = tumS.map((s) => s.id), son = T.skbSonAy(), ilk = veri().ilk || '2005-01', bugun = ay > son ? son : ay, ar = T.skbAraliklar(), N6 = ar.map((_, i) => i + 1);
    const gruplar = Array.from(new Set(tumS.map(grupAd))).map((g) => ({ ad: g, l: tumS.filter((s) => grupAd(s) === g).map((s) => s.id) }));
    let sAy = bugun, tablolar = [], p = null; // seçilen ay her açılışta çalışılan aydan başlar
    // v41'de saklanan 5 kademeli seçim bir kez 6 kademeye çevrilir: 1 → 1 ve 2, n → n + 1
    if (!D().sk6) { const c = (l) => (Array.isArray(l) && l.length ? N6.filter((n) => l.some((x) => (x === 1 ? n <= 2 : n === x + 1))) : undefined); sakla({ sk6: 1, skl: c(D().skl), skh: undefined }); }
    const sirket = () => { const l = (D().ssl || []).filter((x) => idS.includes(x)); return l.length ? idS.filter((x) => l.includes(x)) : idS; };
    // ay tablosunda bütün kademeler; geçmişte tek şirkette hepsi, birden çok şirkette 1. kademe ile başlar
    const kademe = (g) => { const l = (D()[g === 'ay' ? 'skl' : 'skh'] || []).filter((n) => N6.includes(n)); return l.length ? N6.filter((n) => l.includes(n)) : g === 'ay' || sirket().length === 1 ? N6 : [1]; };
    const ciz = (odak) => {
      const d = D(), g = d.sg === 'ay' || !CIZ[d.sg] ? 'ay' : d.sg, sl = sirket(), kl = kademe(g), geri = d.sgeri === 12 ? 12 : 1, hepsiS = sl.length === idS.length, hepsiK = kl.length === N6.length, tel = GT.app.telefon;
      const S = tumS.filter((s) => sl.includes(s.id)), tam = gruplar.find((x) => x.l.length > 1 && x.l.length === sl.length && x.l.every((z) => sl.includes(z))), adlar = hepsiS ? 'Bütün şirketler' : tam ? tam.ad : S.length > 4 ? `${S.length} şirket` : S.map((s) => s.ad).join(', ');
      const kadAd = hepsiK ? 'bütün kademeler' : kl.map((n) => n + '.').join(', ') + ' Kademe';
      const sGrup = grupHtml('Şirket', cip('tgsh', '*', 'Hepsi', hepsiS) + gruplar.map((x, i) => cip('tgsh', i, x.ad, !hepsiS && x === tam)).join('') + '<span class="tg-ara" aria-hidden="true"></span>' + tumS.map((s) => cokCip('tgss', s.id, s.ad, sl.includes(s.id), hepsiS, sirketAlt(s))).join(''));
      const ac = ic.querySelector('details.tg-kadsec'), acikti = ac && ac.open;
      ic.dataset.g = g;
      ic.querySelector('.pn-secenek').innerHTML = (tel ? `<details class="tg-kadsec"${acikti ? ' open' : ''}><summary><span class="et">Şirket</span><b>${u.esc(adlar)}</b></summary>${sGrup}</details>` : sGrup)
        + grupHtml('Kademe', isaretCip('tgkh', '', '<span>Hepsi</span>', hepsiK, { sinif: 'hepsi', ipucu: hepsiK ? 'Tıklayınca yalnız 1. kademe kalır' : 'Tıklayınca altı kademe de işaretlenir' })
          + `<div class="tg-kad6">${ar.map((a, i) => isaretCip('tgsk', i + 1, `<span><b>${i + 1}. Kademe</b><i>${u.esc(aralikYazi(a))}</i></span>`, kl.includes(i + 1), { sinif: 'tg-kk', ipucu: 'Tıklayınca eklenir / çıkar, çift tıklayınca yalnız bu gösterilir' })).join('')}
            ${ar.slice(1).map((a, i) => `<i class="tg-kb${i ? '' : ' iki'}">Botaş ${i + 1}. Kademe<small>${i ? '' : '0 – 100.000 Sm3 · bedeli aynı'}</small></i>`).join('')}</div>
          <p class="tg-kad-not"><b>Botaş 5 kademedir, EPDK kademesi 6 kademedir.</b> Botaş'ın 1. kademesi EPDK'da 1. ve 2. kademeye ayrılır, ikisinin bedeli aynıdır.</p>`, 'tg-kadgrup', 'yıllık tüketim, Sm3')
        + (g === 'ay' ? `<div class="tg-iki">${ayHtml(sAy, ilk, son, bugun)}${geriHtml(geri)}</div>` : donemHtml());
      ic.querySelector('.tg-arac').innerHTML = gorHtml(g, [AYG]);
      const not = ic.querySelector('.trend-not');
      p = { tur: 'Sistem kullanım bedeli (SKB)', secim: `${adlar} · ${kadAd}`, dosya: 'sistem-kullanim-bedeli', ozellik: [['Şirket', hepsiS || tam ? adlar : S.map((s) => s.ad).join(', ')], ['Kademe', hepsiK ? 'EPDK 1 – 6' : kl.map((n) => `${n} (${aralikYazi(ar[n - 1])} Sm3)`).join(' · ')], ['Görünüm', g === 'ay' ? AYG.ad : gorAdi(g)]] };
      if (g === 'ay') {
        const r = skbAy(sAy, S, kl, geri);
        tablolar = r.l.map((t) => Object.assign(t, { ad: adlar }));
        p.alt = `${BR.ad()} · ${SKB_ALT} · ${u.ayAd(sAy)}`; p.ozellik.push(['Ay', u.ayAd(sAy)]);
        not.textContent = r.not;
      } else {
        const tek = S.length === 1, c = { ay: bugun, son, ilk: donemIlk(son), bas: BR.bas(6), ad: tek ? 'Kademe' : 'Şirket', deger: 'Bedel', anahtar: 'skb', ortak: true };
        const kume = tek ? [{ ad: `${S[0].ad}${kl.length === 1 ? ` · ${kl[0]}. Kademe (${aralikYazi(ar[kl[0] - 1])} Sm3)` : ''}`, S: kl.map((n) => skbSeri(S[0], n, { id: 'k' + n, ad: `${n}. Kademe`, alt: aralikYazi(ar[n - 1]), altYaz: true, renk: n - 1 })) }]
          : kl.map((n) => ({ ad: `${n}. Kademe (${aralikYazi(ar[n - 1])} Sm3)`, S: S.map((s) => { const i = idS.indexOf(s.id); return skbSeri(s, n, { id: s.id, ad: s.ad, renk: i % 8, cizgi: i > 7 ? '7 4' : '' }); }) }));
        tablolar = kume.flatMap((z, i) => {
          const l = z.S.filter((s) => pencereAylari(s, c).length), o = Object.assign(ozet(z.S, c), { ad: z.ad, sinif: i ? 'yeni' : '' });
          return l.length ? [o, Object.assign(CIZ[g](l, c), { ad: z.ad, gor: gorAdi(g), donem: donemYazi(l, c) })] : [o];
        });
        const ust1 = (tablolar[1] || {}).not || '';
        tablolar = tablolar.concat(skbEskiTablolar(S, idS, g, c)); // v51: eski dönemler altta
        p.alt = `${BR.ad()} · ${SKB_ALT} · ${donemYazi(kume.flatMap((z) => z.S), c)}`; p.ozellik.push(['Dönem', donemAd()]);
        not.innerHTML = `${u.esc(ust1)} Bugünkü kademeler Ekim – Kasım 2017'de başladı; daha eskisi aşağıda, "Eski dönemler" başlığında${tek ? `. <button type="button" class="tg-ad" data-tgsir="${S[0].id}">${u.esc(S[0].ad)}: bütün dönemler ayrı pencerede →</button>` : '.'}`;
      }
      basYaz(ic, p);
      yerlestir(ic.querySelector('.tg-govde'), tablolar, () => p);
      odakla(ic, odak);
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
      else if (v.tgsk !== undefined) { sakla({ [kAnahtar()]: isaretle(kademe(ic.dataset.g), +v.tgsk) }); ciz(`[data-tgsk="${v.tgsk}"]`); }
      else if (v.tgkh !== undefined) { sakla({ [kAnahtar()]: kademe(ic.dataset.g).length === N6.length ? [1] : N6 }); ciz('[data-tgkh]'); }
      else if (v.tggeri !== undefined) { sakla({ sgeri: +v.tggeri }); ciz(`[data-tggeri="${v.tggeri}"]`); }
      else if (v.tgay !== undefined) { sAy = v.tgay === '0' ? bugun : u.ayKaydir(sAy, +v.tgay); ciz(`[data-tgay="${v.tgay}"]`); }
      else { const x = ortakTik(b); if (x) ciz(x); }
    });
    ic.addEventListener('dblclick', (e) => {
      const s = e.target.closest('[data-tgss]'), k = e.target.closest('[data-tgsk]');
      if (s) { sakla({ ssl: [s.dataset.tgss] }); ciz(`[data-tgss="${s.dataset.tgss}"]`); } else if (k) { sakla({ [kAnahtar()]: [+k.dataset.tgsk] }); ciz(`[data-tgsk="${k.dataset.tgsk}"]`); }
    });
    ic.addEventListener('change', (e) => {
      if (e.target.matches('[data-tggizle]')) { sakla({ gizle: !e.target.checked }); ciz('[data-tggizle]'); return; }
      if (['tga', 'tgy'].includes(e.target.name)) { sAy = secilenAy(ic, ilk, son); ciz(`[name=${e.target.name}]`); }
    });
    ciz();
    return () => sayfaModeli(p, tablolar);
  }

  // =====================================================================
  //  LNG / CNG hizmet bedeli: tedarikçi → gaz → şirket → lokasyon süzgeçleri; ay tablosu şirkete göre gruplu (seçili ay solda, v43), geçmişte aynı bedelli
  //  lokasyonlar tek satırda. Programdaki ayların bedelleri kullanılır (elle girilen ya da TÜFE ile hesaplanan).
  // =====================================================================
  const HZ_TOL = 1e-3; // Excel'den gelen elle değerlerde yuvarlama farkı: TÜFE'den bu kadar sapan aynı sayılır (trend.js ile aynı)
  function hizmetKayitlari() {
    const aylar = GT.store.aylar(), H = GT.h, sira = H.sirketler().map((s) => s.ad), no = (s) => { const i = sira.indexOf(s); return i < 0 ? 99 : i; };
    return ((GT.S.ana && GT.S.ana.lokasyonlar) || []).filter((l) => l.ted && l.sirket).map((l) => {
      const k = [];
      for (const ay of aylar) { const x = H.hizmet(ay, l.id); if (x && x.h > 0 && !x.eksik) k.push({ ay, v: x.h, elle: !!x.manuel }); }
      return { l, k, m: new Map(k.map((x) => [x.ay, x])) };
    }).filter((x) => x.k.length).sort((a, b) => no(a.l.sirket) - no(b.l.sirket) || u.karsilastir(a.l.ted, b.l.ted) || u.karsilastir(a.l.lokasyon, b.l.lokasyon));
  }
  function hizmetEkrani(kart, ay) {
    const ic = iskelet();
    kart.appendChild(ic);
    const tumu = hizmetKayitlari();
    if (!tumu.length) { kart.innerHTML = ''; kart.appendChild(u.el('<div class="grafik-bos">LNG / CNG lokasyonu yok.</div>')); return null; }
    const aylar = Array.from(new Set(tumu.flatMap((x) => x.k.map((z) => z.ay)))).sort(), ilk = aylar[0], son = aylar[aylar.length - 1], bugun = ay > son ? son : ay < ilk ? ilk : ay, pasif = (x) => x.l.aktif === false;
    const tekler = (l) => Array.from(new Set(l)), PAS = tumu.filter(pasif).length;
    let sAy = bugun, tablolar = [], p = null;
    /** Süzgeçler sırayla daralır: bir üst seçimde olmayan seçenek gösterilmez, saklı seçimi de sayılmaz */
    const suz = () => {
      const d = D(), l0 = tumu.filter((x) => d.hpas || !pasif(x)), s = {};
      const uygula = (l, al, secili, k) => { s[k] = tekler(l.map(al)); const z = (secili || []).filter((v) => s[k].includes(v)); s[k + 'S'] = z.length && z.length < s[k].length ? z : []; return s[k + 'S'].length ? l.filter((x) => z.includes(al(x))) : l; };
      let l = uygula(l0, (x) => x.l.ted, d.ht, 't');
      l = uygula(l, (x) => x.l.gaz, d.hg ? [d.hg] : [], 'g');
      l = uygula(l, (x) => x.l.sirket, d.hs, 's');
      s.ara = l; // lokasyon seçimi buradan
      s.l = uygula(l, (x) => x.l.id, d.hl, 'o');
      return s;
    };
    const secYaz = (k, tum, secili, v) => { const l = degistir(secili.length ? secili : tum, v, tum); sakla({ [k]: l.length === tum.length ? [] : l }); };
    const ciz = (odak) => {
      const d = D(), g = CIZ[d.hv] ? d.hv : 'ay', geri = d.hgeri === 12 ? 12 : 1, z = suz(), tel = GT.app.telefon;
      const loks = new Map(tumu.map((x) => [x.l.id, x.l.lokasyon])), satir = (ad, k, tum, secili, yaz, ipucu) => grupHtml(ad, cip(k + 'h', '', 'Hepsi', !secili.length) + '<span class="tg-ara" aria-hidden="true"></span>' + tum.map((v) => cokCip(k, v, yaz ? yaz(v) : v, secili.includes(v), !secili.length, ipucu ? ipucu(v) : '')).join(''));
      const say = (al, v) => tumu.filter((x) => (d.hpas || !pasif(x)) && al(x) === v).length;
      const lokAcik = z.ara.length <= 24;
      const kim = z.oS.length ? (z.oS.length <= 4 ? z.oS.map((i) => loks.get(i)).join(', ') : `${z.oS.length} lokasyon`) : [z.tS.join(', '), z.gS.join(''), z.sS.length > 4 ? `${z.sS.length} şirket` : z.sS.join(', ')].filter(Boolean).join(' · ') || 'Bütün lokasyonlar';
      ic.dataset.g = g;
      const secici = satir('Tedarikçi', 'tght', z.t, z.tS, null, (v) => `${say((x) => x.l.ted, v)} lokasyon`)
        + (z.g.length > 1 || z.gS.length ? grupHtml('Gaz', cip('tghg', '', 'Hepsi', !z.gS.length) + ['CNG', 'LNG'].filter((v) => z.g.includes(v)).map((v) => cip('tghg', v, v, z.gS[0] === v)).join('')) : '')
        + satir('Şirket', 'tghs', z.s, z.sS)
        + (lokAcik ? satir('Lokasyon', 'tghl', z.o, z.oS, (v) => loks.get(v)) : grupHtml('Lokasyon', `<span class="kucuk soluk">${z.ara.length} lokasyon · tek tek seçmek için önce şirket ya da tedarikçi seçin</span>`))
        + (PAS ? grupHtml('Pasif', isaretCip('tghp', '', `<span>${PAS} pasif lokasyon</span>`, d.hpas, { kutu: true, ipucu: 'Artık gaz alınmayan lokasyonları da göster' }), 'tg-kapali') : '');
      const ac = ic.querySelector('details.tg-kadsec'), acikti = ac && ac.open;
      ic.querySelector('.pn-secenek').innerHTML = (tel ? `<details class="tg-kadsec"${acikti ? ' open' : ''}><summary><span class="et">Seçim</span><b>${u.esc(kim)}</b></summary>${secici}</details>` : secici)
        + (g === 'ay' ? `<div class="tg-iki">${ayHtml(sAy, ilk, son, bugun)}${geriHtml(geri)}</div>` : '');
      ic.querySelector('.tg-arac').innerHTML = gorHtml(g, [AYG, T.GORUNUM.find((x) => x.id === 'yan')], ['yan']);
      p = { tur: 'LNG / CNG hizmet bedeli', secim: kim, dosya: 'lng-cng-hizmet-bedeli', ozellik: [['Tedarikçi', z.tS.join(', ') || 'Hepsi'], ['Gaz', z.gS[0] || 'CNG ve LNG'], ['Şirket', z.sS.join(', ') || 'Hepsi'], ['Lokasyon', z.oS.length ? z.oS.map((i) => loks.get(i)).join(', ') : `${z.l.length} lokasyon`], ['Görünüm', g === 'ay' ? AYG.ad : gorAdi(g)]] };
      const not = ic.querySelector('.trend-not');
      if (g === 'ay') {
        const t = ayTablosu(z.l, geri);
        tablolar = [Object.assign(t, { ad: kim })];
        p.alt = `${BR.ad()} · KDV hariç · ${u.ayAd(sAy)}`; p.ozellik.push(['Ay', u.ayAd(sAy)]);
        not.textContent = t.not;
      } else {
        const S = seriler(z.l), c = { ay: bugun, son, ilk: '', bas: BR.bas(4), ad: 'Lokasyon', deger: 'Bedel', anahtar: 'hizmet', ortak: true, tol: HZ_TOL };
        tablolar = [Object.assign(ozet(S, c), { ad: kim }), Object.assign(CIZ[g](S, c), { ad: kim, gor: gorAdi(g), donem: donemYazi(S, c) })];
        p.alt = `${BR.ad()} · KDV hariç · ${donemYazi(S, c)}`;
        not.textContent = `${tablolar[1].not || ''}${S.some((s) => s.n > 1) ? ' Bedeli her ay aynı olan lokasyonlar tek satırda birleşir (üzerine gelince adları görünür).' : ''}`;
      }
      basYaz(ic, p);
      yerlestir(ic.querySelector('.tg-govde'), tablolar, () => p);
      odakla(ic, odak);
    };
    /** Geçmiş görünümleri: aynı şirket ve tedarikçide bedeli her ay aynı olan lokasyonlar tek seri */
    const seriler = (l) => {
      const gr = new Map();
      for (const x of l) { const k = [x.l.sirket, x.l.ted, x.l.gaz, x.k.map((q) => q.ay + q.v.toFixed(5)).join()].join('|'); if (!gr.has(k)) gr.set(k, []); gr.get(k).push(x); }
      return Array.from(gr.values()).map((q, i) => {
        const a = q[0].l, adlar = q.map((x) => x.l.lokasyon).join(', ');
        return birimle(seriYap({ id: a.id, n: q.length, ad: q.length <= 3 ? adlar : `${a.sirket} · ${q.length} lokasyon`, alt: q.length <= 3 ? `${a.sirket} · ${a.ted}` : adlar, altYaz: q.length <= 3, renk: i % 8, cizgi: i > 7 ? '7 4' : '' }, q[0].k.map((x) => [x.ay + '-01', x.v]), q[0].k[q[0].k.length - 1].ay));
      });
    };
    /** Seçili ay: şirkete göre gruplu lokasyonlar. Değişim TÜFE kadarsa yalnız "TÜFE" yazar, oranı üstte bir kez */
    const ayTablosu = (l, geri) => {
      const onc = u.ayKaydir(sAy, -geri), bas = BR.bas(4), t = geri === 1 ? GT.h.tufeUygulanan(sAy) : null;
      const r = l.filter((x) => x.m.has(sAy)).map((x) => { const a = x.m.get(sAy), o = x.m.get(onc), v = BR.al(a.v), ov = o ? BR.al(o.v) : null; return { x, v, o: ov, f: oran(ov, v), elle: a.elle }; });
      const ort = t !== null ? t : ortakOran(r.map((q) => q.f), HZ_TOL), sir = tekler(r.map((q) => q.x.l.sirket)), vardir = r.some((q) => q.f !== null);
      const et = t !== null ? 'TÜFE' : 'ortak';
      const ust = ort === null ? '' : t !== null ? `TÜFE <b class="${oranSinif(t)}">${oranKisa(t) || '%0'}</b> (${u.esc(u.ayAd(GT.h.tufeKaynakAy(sAy)))})` : `Oranı yazmayanlarda <b class="${oranSinif(ort)}">${oranKisa(ort)}</b> ${ayYil(onc)}'e göre`;
      const dTd = (q) => (q.f === null ? '<td class="or"><span class="bos">ilk kayıt</span></td>' : ortakMi(q.f, ort, HZ_TOL) ? `<td class="or"><span class="bos">${et === 'TÜFE' ? 'TÜFE' : ''}</span></td>` : oranTd(q.f, '', q.elle && geri === 1 ? '<small>elle</small>' : ''));
      const dP = (q) => (q.f === null ? { y: 'ilk kayıt', soluk: true } : ortakMi(q.f, ort, HZ_TOL) ? { y: et === 'TÜFE' ? 'TÜFE' : '', soluk: true } : payOran(q.f));
      const ortalama = (q) => q.reduce((a, b) => a + b.v, 0) / q.length;
      const html = r.length ? tablo('tg-hizmet', `<tr><th>Lokasyon</th><th class="sol">Tedarikçi</th><th class="sol">Gaz</th><th>${u.esc(ayYil(sAy))}</th>${vardir ? `<th>${u.esc(ayYil(onc))}</th><th>Değişim</th>` : ''}</tr>`,
        sir.map((s) => { const q = r.filter((z) => z.x.l.sirket === s); return `<tr class="yil"><th colspan="3">${u.esc(s)}<small>${q.length} lokasyon</small></th><td class="ort-b">${q.length > 1 ? `<small>ortalama</small>${sayiHtml(ortalama(q), bas)}` : ''}</td>${vardir ? '<td></td><td></td>' : ''}</tr>` + q.map((z) => `<tr${pasif(z.x) ? ' class="kapandi"' : ''}><th class="ayad">${u.esc(z.x.l.lokasyon)}${pasif(z.x) ? '<small>pasif</small>' : ''}</th><td class="sol td">${u.esc(z.x.l.ted)}</td><td class="sol"><span class="gaz-${z.x.l.gaz === 'LNG' ? 'lng' : 'cng'}">${u.esc(z.x.l.gaz || '')}</span></td><td class="gn">${sayiHtml(z.v, bas)}</td>${vardir ? `<td class="onc">${ok(z.o) ? sayiHtml(z.o, bas) : '<span class="bos">–</span>'}</td>${dTd(z)}` : ''}</tr>`).join(''); }).join(''))
        : '<div class="grafik-bos">Bu ay için hizmet bedeli yok.</div>';
      return {
        html, gor: AYG.ad, donem: u.ayAd(sAy), ust, payNot: `${t !== null ? `TÜFE: ${u.ayAd(GT.h.tufeKaynakAy(sAy))} ${oranYazi(t)} (önceki aya göre).` : `Değişim ${u.ayAd(onc)}'e göre${ort === null ? '' : `; yazmayanlarda ${oranYazi(ort)}`}.`}`,
        not: t !== null ? `Hizmet bedeli = önceki ayın bedeli × (1 + TÜFE). "TÜFE" yazan satırlar yalnız TÜFE kadar değişti; sözleşme ya da indirimle farklı girilenlerde oran yazar.` : `Değişim ${u.ayAd(onc)} bedeline göre.`,
        bolumler: r.length ? [{
          kolonlar: [{ ad: 'Lokasyon' }, { ad: 'Tedarikçi', sol: true }, { ad: 'Gaz', sol: true }].concat([{ ad: ayYil(sAy) }], vardir ? [{ ad: ayYil(onc) }, { ad: 'Değişim' }] : []),
          satirlar: sir.flatMap((s) => { const q = r.filter((z) => z.x.l.sirket === s); return [{ tip: 'grup', h: [`${s} (${q.length} lokasyon)`, '', ''].concat([q.length > 1 ? paySayi(ortalama(q), bas, { y: 'ort. ' + u.fmt(ortalama(q), bas) }) : ''], vardir ? ['', ''] : []) }].concat(q.map((z) => ({ tip: 'alt', h: [z.x.l.lokasyon + (pasif(z.x) ? ' (pasif)' : ''), z.x.l.ted, z.x.l.gaz || ''].concat([paySayi(z.v, bas, { kalin: true })], vardir ? [ok(z.o) ? paySayi(z.o, bas) : '–', dP(z)] : []) }))); }),
        }] : [],
      };
    };
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset, z = suz();
      if (v.tgg !== undefined) { sakla({ hv: v.tgg }); ciz(`[data-tgg="${v.tgg}"]`); }
      else if (v.tght !== undefined) { secYaz('ht', z.t, z.tS, v.tght); ciz(`[data-tght="${CSS.escape(v.tght)}"]`); }
      else if (v.tghth !== undefined) { sakla({ ht: [] }); ciz('[data-tghth]'); }
      else if (v.tghg !== undefined) { sakla({ hg: v.tghg }); ciz(`[data-tghg="${v.tghg}"]`); }
      else if (v.tghs !== undefined) { secYaz('hs', z.s, z.sS, v.tghs); ciz(`[data-tghs="${CSS.escape(v.tghs)}"]`); }
      else if (v.tghsh !== undefined) { sakla({ hs: [] }); ciz('[data-tghsh]'); }
      else if (v.tghl !== undefined) { secYaz('hl', z.o, z.oS, v.tghl); ciz(`[data-tghl="${CSS.escape(v.tghl)}"]`); }
      else if (v.tghlh !== undefined) { sakla({ hl: [] }); ciz('[data-tghlh]'); }
      else if (v.tghp !== undefined) { sakla({ hpas: !D().hpas }); ciz('[data-tghp]'); }
      else if (v.tggeri !== undefined) { sakla({ hgeri: +v.tggeri }); ciz(`[data-tggeri="${v.tggeri}"]`); }
      else if (v.tgay !== undefined) { sAy = v.tgay === '0' ? bugun : u.ayKaydir(sAy, +v.tgay); ciz(`[data-tgay="${v.tgay}"]`); }
      else { const x = ortakTik(b); if (x) ciz(x); }
    });
    ic.addEventListener('dblclick', (e) => {
      for (const [k, y] of [['tght', 'ht'], ['tghs', 'hs'], ['tghl', 'hl']]) { const b = e.target.closest(`[data-${k}]`); if (b) { sakla({ [y]: [b.dataset[k]] }); ciz(`[data-${k}="${CSS.escape(b.dataset[k])}"]`); } }
    });
    ic.addEventListener('change', (e) => {
      if (e.target.matches('[data-tggizle]')) { sakla({ gizle: !e.target.checked }); ciz('[data-tggizle]'); return; }
      if (['tga', 'tgy'].includes(e.target.name)) { sAy = secilenAy(ic, ilk, son); ciz(`[name=${e.target.name}]`); }
    });
    ciz();
    return () => sayfaModeli(p, tablolar);
  }

  // =====================================================================
  //  Sekme: üstte iki küçük düğme (LNG/CNG | SKB; v44: adları ve küçük geçmiş simgesi kullanıcının istediği gibi), altında seçilenin
  //  ekranı. Paylaşım modelini veren işlevi döndürür
  // =====================================================================
  const BOLUM = [
    { id: 'lng', ad: 'LNG/CNG Hizmet Bedelleri', alt: 'Tedarikçilere ödenen bedeller, lokasyon bazında: güncel ve geçmiş aylar' },
    { id: 'skb', ad: 'SKB Sistem Kullanım Bedelleri', alt: 'Dağıtım şirketlerinin EPDK kademelerine göre bedelleri: güncel ve geçmiş aylar' },
  ];
  const GECMIS = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2.6 8a5.5 5.5 0 1 0 1.7-4L2.4 5.8M2.4 2.6v3.2h3.2M8 5v3.2l2.2 1.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /** İki ekranın kendisi (TÜFE sayfasındaki pencerelerde de açılır; js/tufe-pencere.js). Paylaşım modelini veren işlevi döndürür */
  T.skbEkrani = (kap, ay) => { if (!T.skbVar()) { kap.appendChild(yokKutu()); return null; } return skbEkrani(kap, ay); };
  T.hizmetEkrani = hizmetEkrani;
  T.hizmetSayfasi = function (kap, ay) {
    const ust = u.el('<div class="tg-ikili" role="tablist" aria-label="Hizmet bedelleri"></div>'), alan = u.el('<div></div>');
    kap.append(ust, alan);
    let paylas = null;
    const ciz = () => {
      const s = D().hb === 'skb' ? 'skb' : 'lng';
      ust.innerHTML = BOLUM.map((x) => `<button type="button" role="tab" data-hb="${x.id}" class="${x.id === s ? 'aktif' : ''}" aria-selected="${x.id === s}" title="${u.esc(x.alt)}">${GECMIS}<b>${u.esc(x.ad)}</b></button>`).join('');
      alan.innerHTML = '';
      const kart = u.el('<div class="kart tg-kart"></div>');
      alan.appendChild(kart);
      if (s === 'skb') { if (T.skbVar()) paylas = skbEkrani(kart, ay); else { alan.innerHTML = ''; alan.appendChild(yokKutu()); paylas = null; } } else paylas = hizmetEkrani(kart, ay);
    };
    ust.addEventListener('click', (e) => { const b = e.target.closest('[data-hb]'); if (!b || b.classList.contains('aktif')) return; sakla({ hb: b.dataset.hb }); ciz(); ust.querySelector(`[data-hb="${b.dataset.hb}"]`).focus({ preventScroll: true }); });
    ciz();
    return () => (paylas ? paylas() : null);
  };
})();
