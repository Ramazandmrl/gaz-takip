/* Gaz Takip Programı - yeni yapının rakamları (v76, kullanıcı istedi: 7 başlık, sade kutular, yıl / ay / şirket / grup tabloları)
   Hesap burada yapılmaz: Botaş ve LNG / CNG rakamları js/hesap.js'ten, satışlar js/satis.js'ten toplanır.
   Şirket: aynı şirket koduyla girilen iller tek şirkettir (3200 = Nevşehir + Niğde = Kapadokya).
   tur: 'alis' (Botaş + LNG / CNG) | 'botas' | 'lng' | 'tk0', 'tk1' (Botaş'ın 18'inde / 25'inde ödenen taksiti) | 'satis'
   değer: { s: Sm3, t: TL } — alışta TL ödenecek tutar (KDV ve fiyat farkı dahil), satışta Tutar + SKB (KDV hariç); yoksa null
   seçim (sec): 'tum' | 'g:Enerya' (grup) | '2000' (şirket kodu) */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, h = GT.h;
  const Y = (GT.yv = {});
  const p2 = (n) => String(n).padStart(2, '0');
  const BIRLESIK = { 3200: 'Kapadokya' };
  const DIGER = 'Büyük Marmara'; // grubu boş ya da "Diğer" olan şirketler (js/satis.js ile aynı kural)

  // ---------------- şirketler ve gruplar ----------------
  /** [{ k: şirket kodu, ad, g: grup adı, il: [programdaki il adları] }], grup grup ve kod sırasıyla */
  Y.sirketler = () => h.bellek('y|sirket', () => {
    const by = new Map();
    for (const s of h.sirketler()) {
      const k = String(s.sk || s.ad), g = !s.grup || s.grup === 'Diğer' ? DIGER : s.grup;
      if (!by.has(k)) by.set(k, { k, g, il: [] });
      by.get(k).il.push(s.ad);
    }
    const l = [...by.values()], sira = [...new Set(l.map((x) => x.g))];
    for (const x of l) x.ad = x.il.length > 1 ? BIRLESIK[x.k] || x.il.join('-') : x.il[0];
    return l.sort((a, b) => sira.indexOf(a.g) - sira.indexOf(b.g) || (a.k < b.k ? -1 : 1));
  });
  Y.gruplar = () => [...new Set(Y.sirketler().map((s) => s.g))].map((g) => ({ id: 'g:' + g, ad: g === 'Enerya' ? 'Enerya Grubu' : g, kisa: g === DIGER ? 'B. Marmara' : g }));
  Y.sirket = (k) => Y.sirketler().find((s) => s.k === k);
  Y.grupMu = (sec) => sec === 'tum' || sec.startsWith('g:');
  Y.kodlar = (sec) => (sec === 'tum' ? Y.sirketler() : sec.startsWith('g:') ? Y.sirketler().filter((s) => 'g:' + s.g === sec) : Y.sirketler().filter((s) => s.k === sec));
  Y.secAd = (sec) => (sec === 'tum' ? 'Tüm Şirketler' : sec.startsWith('g:') ? (Y.gruplar().find((g) => g.id === sec) || { ad: sec.slice(2) }).ad : (Y.sirket(sec) || { ad: sec }).ad);
  /** Grubun rengi (v78, kullanıcı istedi: "Enerya kendi renginde, Büyük Marmara kendi renklerinde"): 'en' | 'bm' | ''; tonları css/yapi.css'te data-gr */
  Y.renk = (sec) => { const g = sec.startsWith('g:') ? sec.slice(2) : (Y.sirket(sec) || {}).g; return g === 'Enerya' ? 'en' : g === DIGER ? 'bm' : ''; };
  Y.secGecerli = (sec) => sec === 'tum' || Y.gruplar().some((g) => g.id === sec) || !!Y.sirket(sec);

  // ---------------- aylar ----------------
  Y.kay = u.ayKaydir;
  Y.yil = (a) => a.slice(0, 4);
  Y.yilAylari = (y) => Array.from({ length: 12 }, (_, i) => `${y}-${p2(i + 1)}`);
  /** Verisi olan aylar, eskiden yeniye. tur: 'satis' | 'alis' */
  Y.aylar = (tur) => (tur === 'satis' ? (GT.satis.var() ? GT.satis.aylar() : []) : h.bellek('y|aylar', () => GT.store.veriAylari()));
  Y.cari = () => { const l = Y.aylar('alis'); return l[l.length - 1] || GT.app.sonAy(); };
  Y.yillar = (tur) => [...new Set(Y.aylar(tur).map(Y.yil))].reverse();

  // ---------------- rakamlar ----------------
  /** Bir ayın alış ve ödeme rakamları: Map(şirket kodu → { bs, bt, bd, tk: [taksit…], ls, lt, ld }); b Botaş, l LNG / CNG; d dönem faturası */
  const ayAlis = (ay) => h.bellek('y|al|' + ay, () => {
    const m = new Map(), kod = new Map(), ob = h.odemeBotas(ay);
    for (const S of Y.sirketler()) { m.set(S.k, { bs: 0, bt: 0, bd: 0, tk: ob.taksitler.map(() => 0), ls: 0, lt: 0, ld: 0 }); for (const il of S.il) kod.set(il, S.k); }
    for (const x of ob.satirlar) {
      const v = m.get(kod.get(x.sirket)); if (!v) continue;
      v.bs += h.botasDonem(ay, x.sirket).sm3; v.bt += x.J; v.bd += x.B; x.Jtk.forEach((t, i) => { v.tk[i] += t; });
    }
    for (const r of h.cngAy(ay)) {
      const v = m.get(kod.get(r.lok.sirket)) || m.get(String(r.lok.sk)); if (!v) continue;
      v.lt += r.V; if (!r.revize) { v.ls += r.T; v.ld += r.V; }
    }
    return m;
  });
  /** Satış türleri: 'satis' (Tutar + SKB), 'stu' (gaz tutarı), 'sskb' (sistem kullanım bedeli). Raporda Botaş ile LNG / CNG ayrımı yoktur */
  Y.satisMi = (tur) => tur === 'satis' || tur === 'stu' || tur === 'sskb';
  const alisVar = (ay) => Y.aylar('alis').includes(ay);
  Y.deg = function (tur, S, ay) {
    if (Y.satisMi(tur)) {
      if (!GT.satis.var()) return null;
      const a = GT.satis.veri().ay[ay], d = a && a[S.k]; if (!d || !d.s[1]) return null;
      if (tur !== 'satis') return { s: d.s[1], t: d.s[tur === 'stu' ? 2 : 3] || null };
      return { s: d.s[1], t: d.s[2] + d.s[3] || null, tu: d.s[2], skb: d.s[3] };
    }
    if (!alisVar(ay)) return null;
    const x = ayAlis(ay).get(S.k); if (!x) return null;
    if (tur === 'lng') return { s: x.ls, t: x.lt };
    if (/^tk\d$/.test(tur)) return { s: x.bs, t: x.tk[+tur.slice(2)] || 0 };
    const v = tur === 'botas' ? { s: x.bs, t: x.bt } : { s: x.bs + x.ls, t: x.bt + x.lt };
    return v.s || v.t ? v : null;
  };
  /** Seçimin, bir ya da birden çok aydaki toplamı → { s, t } (hiç veri yoksa null) */
  Y.tpl = function (tur, sec, aylar) {
    const r = { s: null, t: null };
    for (const S of Y.kodlar(sec)) for (const a of [].concat(aylar)) { const d = Y.deg(tur, S, a); if (!d) continue; r.s += d.s; if (d.t !== null) r.t += d.t; }
    return r;
  };
  Y.yilTop = (tur, sec, y) => Y.tpl(tur, sec, Y.aylar(Y.satisMi(tur) ? 'satis' : 'alis').filter((a) => Y.yil(a) === y));
  /** Satışın ayrıntısı: { s, tu: gaz tutarı, skb, t } */
  Y.satisAyrinti = function (sec, aylar) {
    const r = { s: 0, tu: 0, skb: 0 };
    for (const S of Y.kodlar(sec)) for (const a of [].concat(aylar)) { const d = Y.deg('satis', S, a); if (!d) continue; r.s += d.s; r.tu += d.tu; r.skb += d.skb; }
    r.t = r.tu + r.skb; return r;
  };
  /** Satış raporunun kırılımı; alan: 'tt' tarife tipi | 'km' kar merkezi → [{ a: kod, s, t: Tutar + SKB }] */
  Y.satisGrup = function (sec, aylar, alan) {
    if (!GT.satis.var() || !aylar.length) return [];
    return [...GT.satis.grup(GT.satis.sikistir(aylar), Y.kodlar(sec).map((S) => S.k), alan)].map(([a, m]) => { const r = { a, s: 0, t: 0 }; for (const v of m.values()) { r.s += v[1]; r.t += v[2] + v[3]; } return r; });
  };
  /** Geçen yılın aynı aylarıyla karşılaştırma: yalnız iki yılda da rakamı olan şirket ve aylar sayılır → [bu yıl, geçen yıl] ya da null */
  Y.gecenYil = function (tur, sec, aylar, al) {
    let y = 0, e = 0;
    for (const S of Y.kodlar(sec)) for (const a of aylar) { const p = Y.deg(tur, S, a), o = Y.deg(tur, S, Y.kay(a, -12)); if (p && o && p[al] && o[al]) { y += p[al]; e += o[al]; } }
    return e ? [y, e] : null;
  };

  // ---------------- fiyat farkı, revize, muhasebe kaydı ----------------
  /** Ödenecek tutarın bölünüşü: dönem faturası + fiyat farkı (KDV dahil) */
  Y.fark = function (sec, ay) {
    const r = { bd: 0, bf: 0, ld: 0, lf: 0 };
    if (alisVar(ay)) for (const S of Y.kodlar(sec)) { const x = ayAlis(ay).get(S.k); r.bd += x.bd; r.bf += x.bt - x.bd; r.ld += x.ld; r.lf += x.lt - x.ld; }
    r.f = r.bf + r.lf; return r;
  };
  const ilde = (sec) => new Set(Y.kodlar(sec).flatMap((S) => S.il));
  Y.revize = function (sec, ay) { const il = ilde(sec), l = h.revizeTum().filter((x) => x.rec.mDonem === ay && il.has(x.rec.sirket)); return { n: l.length, t: u.sum(l, (x) => x.h.fatura), l }; };
  /** Kayıt sayfasındaki icmal maliyeti (KDV hariç) */
  Y.icmal = (sec, ay) => u.sum(Y.kodlar(sec).flatMap((S) => S.il), (il) => h.icmal(ay, il).maliyet.toplam);

  // ---------------- kullanım amacı (Botaş dönem faturaları; Taşıma hariç) ----------------
  /** [{ kat, ad, s, t }] büyükten küçüğe; t KDV hariç matrah */
  Y.amaclar = function (sec, aylar) {
    const m = new Map();
    for (const a of aylar) if (alisVar(a)) for (const S of Y.kodlar(sec)) for (const il of S.il) for (const x of h.botasDonem(a, il).satirlar) {
      if (x.tip === 'Taşıma' || !(x.sm3 || x.matrah)) continue;
      const v = m.get(x.kat) || { kat: x.kat, ad: u.amac(x.kat).ad, tip: x.tip, s: 0, t: 0 }; v.s += x.sm3; v.t += x.matrah; m.set(x.kat, v);
    }
    return [...m.values()].sort((a, b) => b.s - a.s);
  };

  // ---------------- LNG / CNG tedarikçileri ----------------
  Y.tedarikci = function (sec, aylar) {
    const il = ilde(sec), m = new Map();
    for (const a of aylar) if (alisVar(a)) for (const r of h.cngAy(a)) {
      if (!il.has(r.lok.sirket)) continue;
      const ted = r.lok.ted || '–', v = m.get(ted) || { ad: ted, gaz: h.tedarikci(ted).gaz || '', s: 0, d: 0, f: 0 };
      if (r.revize) v.f += r.V; else { v.s += r.T; v.d += r.V; } m.set(ted, v);
    }
    return [...m.values()].sort((a, b) => b.d + b.f - a.d - a.f);
  };

  // ---------------- kapanış ----------------
  /** Kapanış Takip'teki kutucuklar: { toplam, dolu, oran } ve il il sayılar */
  Y.kapanis = function (sec, ay) {
    const il = ilde(sec), hepsi = sec === 'tum', r = { toplam: 0, dolu: 0, il: new Map() };
    for (const x of GT.takip.kalemler()) {
      if (!hepsi && !il.has(x.s)) continue;
      const ok = GT.takip.durum(ay, x.s, x.c) === 'ok', v = r.il.get(x.s) || { toplam: 0, dolu: 0 };
      r.toplam++; v.toplam++; if (ok) { r.dolu++; v.dolu++; } r.il.set(x.s, v);
    }
    r.oran = r.toplam ? r.dolu / r.toplam : 0; return r;
  };

  // ---------------- birim fiyatlar ----------------
  /** Boru hattı gazının kullanım amaçları (CNG ve Taşıma hariç), fiyatı hiç girilmemiş olanlar listelenmez */
  Y.fiyatAmac = () => h.bellek('y|famac', () => {
    const sira = (k) => { const x = u.amac(k.ad); return (x.amac === 'Konut' ? 0 : k.tip === 'Konut' ? 10 : x.amac === 'Serbest Tüketici' ? 20 : 30) + x.no; }, son = GT.app.sonAy();
    return (GT.S.ana.kategoriler || []).filter((k) => k.tip !== 'Taşıma' && !u.amac(k.ad).cng && !h.botasFiyat(son, k.ad).yok).map((k) => ({ kat: k.ad, tip: k.tip, ad: u.amac(k.ad).ad, i: sira(k) })).sort((a, b) => a.i - b.i);
  });
  /** { f, o, f2, o2, iki: ay içinde değişti mi, dev: önceki aydan mı } ya da null */
  Y.fiyat = function (ay, kat) {
    if (!GT.store.aylar().includes(ay)) return null;
    const x = h.botasFiyat(ay, kat); if (x.yok) return null;
    return { f: x.f1, o: x.o1, f2: x.f2, o2: x.o2, iki: Math.abs(x.f1 - x.f2) > 1e-9 || Math.abs(x.o1 - x.o2) > 1e-9, dev: x.devralindi ? x.kaynak : '' };
  };
  Y.anaFiyat = () => { const l = Y.fiyatAmac(); return [l.find((x) => x.tip === 'Konut'), l.find((x) => x.tip === 'Serbest' && u.amac(x.kat).amac === 'Serbest Tüketici') || l.find((x) => x.tip === 'Serbest')].filter(Boolean); };
  /** Ayın hizmet fiyatlarına uygulanan TÜFE: { ka: kaynak ay (n-2), o: oran ya da null } */
  Y.tufe = (ay) => ({ ka: h.tufeKaynakAy(ay), o: h.tufeUygulanan(ay) });
  Y.sonTufe = () => { const a = GT.endeks.sonGirilen(); return a ? { ay: a, o: h.tufeDegisim(a), y: GT.endeks.yillik('tufe', a) } : null; };
  /** Hizmet fiyatı olan aktif lokasyonlar */
  Y.lokasyonlar = (sec, ay) => { const il = ilde(sec), pm = Y.kay(ay, -1); return (GT.S.ana.lokasyonlar || []).filter((l) => l.aktif !== false && il.has(l.sirket)).map((l) => ({ l, v: h.hizmet(ay, l.id), o: h.hizmet(pm, l.id) })); };

  // ---------------- ödeme günleri ----------------
  /** Ayın taksitleri: [{ gun, oran, tarih, ad: "18 Aralık Cuma" }] */
  Y.taksit = (ay) => h.taksitler(ay).map((t) => ({ gun: t.gun, oran: t.oran, tarih: t.tarih, ad: `${t.tarih.getDate()} ${u.AYLAR[t.tarih.getMonth()]} ${u.gunAd(t.tarih)}` }));
})();
