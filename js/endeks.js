/* TÜFE ve Yİ-ÜFE endeksleri (v45). Resmî geçmiş js/endeks-veri.js'tedir; hesapta kullanılan TÜFE kayıtları eskisi gibi ana.tufe'dedir
   ({ ay, endeks: 2003=100, degisim?: elle girilen oran }). Elle girilen yeni Yİ-ÜFE ayları ana.ufe'dedir ({ ay, endeks }).
   İki baz yılı (kullanıcı istedi): TÜİK Ocak 2026'da TÜFE'yi 2025=100'e çevirdi.
     ilk seri  : 2003=100, devam ettirilmiş (program hesapta bunu kullanır; Excel'deki değerlerle aynı)
     yeni seri : 2025=100 (TÜİK artık yalnız bunu yayımlıyor)
   Çevirme: 2003=100 endeksi = 2025=100 endeksi × E.K ; E.K = 2003=100 endeksinin 2025 ortalaması ÷ 100. Oranlar iki seride aynıdır. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, V = GT.endeksVeri;
  const E = (GT.endeks = {});
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const ana = () => (GT.S && GT.S.ana) || {};
  const yuvarla = (v, d) => (ok(v) ? u.yuvarla(v, d) : null);

  E.son = V.son;
  E.K = V.tufe03.d.slice(-12).reduce((a, b) => a + b, 0) / 12 / 100;
  E.gecikme = () => { const a = ana().ayarlar || {}; return a.tufeGecikme === undefined ? 2 : a.tufeGecikme; };
  const basamak = () => { const a = ana().ayarlar || {}; return a.tufeYuvarlama === undefined ? 4 : a.tufeYuvarlama; };
  const yuvarOran = (d) => (ok(d) ? (basamak() >= 0 ? u.yuvarla(d, basamak()) : d) : null);

  /** Resmî dizideki değer */
  const ham = (ad, ay) => { const s = V[ad], i = u.ayFark(s.bas, ay); return i >= 0 && i < s.d.length ? s.d[i] : null; };
  const kayit = (ad, ay) => (ana()[ad] || []).find((x) => x.ay === ay) || null;
  E.resmiMi = (ay) => ay >= '2003-01' && ay <= V.son;
  /** TÜFE düzeyi, 2003=100 (yuvarlanmamış): resmî veri, yoksa programdaki kayıt */
  const duzey = (ay) => {
    const a = ham('tufe03', ay); if (a !== null) return a;
    const b = ham('tufe25', ay); if (b !== null) return b * E.K;
    const k = kayit('tufe', ay); return k && ok(k.endeks) ? k.endeks : null;
  };
  E.tufe03 = (ay) => (ay < '2003-01' ? null : yuvarla(duzey(ay), 2));
  E.tufe25 = (ay) => {
    if (ay < '2005-01') return null;
    const b = ham('tufe25', ay); if (b !== null) return b;
    const d = duzey(ay); return d === null ? null : yuvarla(d / E.K, 2);
  };
  E.tufe94 = (ay) => (ay < '2003-01' ? ham('tufe94', ay) : null);
  E.ufe = (ay) => { const a = ham('ufe', ay); if (a !== null) return a; const k = kayit('ufe', ay); return k && ok(k.endeks) ? k.endeks : null; };

  const oran = (o, v) => (ok(o) && ok(v) && o > 0 ? v / o - 1 : null);
  /** n ay öncesine göre değişim. TÜFE'de 2003'e kadar 1994=100, sonra 2003=100 serisi (iki uç da aynı seriden) */
  E.degisim = function (seri, ay, n) {
    const o = u.ayKaydir(ay, -n);
    if (seri === 'ufe') return oran(E.ufe(o), E.ufe(ay));
    if (o >= '2003-01') return oran(duzey(o), duzey(ay));
    return oran(ham('tufe94', o), ham('tufe94', ay));
  };
  E.aylik = (seri, ay) => {
    if (seri === 'tufe' && ay > V.son) { const d = GT.h.tufeDegisim(ay); if (d !== null) return d; } // elle girilen oran
    return E.degisim(seri, ay, 1);
  };
  E.yillik = (seri, ay) => E.degisim(seri, ay, 12);
  /** On iki aylık ortalamaya göre değişim (TÜİK bültenindeki gibi) */
  E.ortalama12 = function (seri, ay) {
    const al = seri === 'ufe' ? E.ufe : ay >= '2004-12' ? duzey : (a) => ham('tufe94', a);
    let a = 0, b = 0;
    for (let i = 0; i < 12; i++) { const x = al(u.ayKaydir(ay, -i)), y = al(u.ayKaydir(ay, -i - 12)); if (!ok(x) || !ok(y)) return null; a += x; b += y; }
    return a / b - 1;
  };
  /** Serinin ilk ve son ayı (elle girilenler dahil) */
  E.sonAy = (seri) => { const l = (ana()[seri] || []).filter((x) => ok(x.endeks)).map((x) => x.ay).sort(); const s = l.pop() || ''; return s > V.son ? s : V.son; };
  /** Yayımlanan aylık oran (iki ondalık): yalnız resmî verisi olan aylar */
  E.resmiOran = (ay) => (E.resmiMi(ay) && ay > '2003-01' ? yuvarla(E.degisim('tufe', ay, 1), 4) : null);

  // ---------------- açıklanma günü ----------------
  /** TÜİK her ayın 3'ünde 10.00'da bir önceki ayı açıklar; hafta sonuna gelirse izleyen pazartesi */
  E.aciklama = function (ay) {
    const d = u.ayTarih(u.ayKaydir(ay, 1), 3), g = d.getDay();
    d.setDate(d.getDate() + (g === 6 ? 2 : g === 0 ? 1 : 0)); d.setHours(10, 0, 0, 0);
    return d;
  };
  E.aciklandi = (ay) => ay <= V.son || new Date() >= E.aciklama(ay);

  // ---------------- programdaki kayıtlar ----------------
  const girildi = (ay) => GT.h.tufeDegisim(ay) !== null || !!(kayit('tufe', ay) && ok(kayit('tufe', ay).endeks));
  E.girildi = girildi;
  /** Programa girilmiş en son TÜFE ayı */
  E.sonGirilen = () => (ana().tufe || []).map((x) => x.ay).filter(girildi).sort().pop() || null;
  /** Sırada bekleyen aylar (eskiden yeniye): arada boş kalan aylar, girilmemiş ama açıklanmış ya da istenen aya kadar olanlar; hiçbiri yoksa sıradaki tek ay */
  E.bekleyen = function (enAz) {
    const s = E.sonGirilen(), l = [];
    if (s) for (let a = (ana().tufe || []).map((x) => x.ay).filter(girildi).sort()[0]; a < s; a = u.ayKaydir(a, 1)) if (!girildi(a)) l.push(a);
    let a = s ? u.ayKaydir(s, 1) : enAz || u.ayKaydir(u.buAy(), -1);
    for (let i = 0; i < 24 && (E.aciklandi(a) || (enAz && a <= enAz)); i++, a = u.ayKaydir(a, 1)) l.push(a);
    return l.length ? l : [a];
  };
  /** Bir önceki ayın düzeyi (2003=100): önce programdaki kayıt, yoksa resmî */
  const onceki = (ay) => { const o = u.ayKaydir(ay, -1), k = kayit('tufe', o); return k && ok(k.endeks) ? k.endeks : yuvarla(duzey(o), 2); };
  E.onceki = onceki;
  /** Yazılan endeksin hangi baz yılında olduğu: önceki aya en yakın olan. 142,33 → '25', 4.530,69 → '03' */
  E.taban = function (v, ay) {
    const o = onceki(ay);
    if (!ok(v) || v <= 0) return null;
    if (!o) return v > 1000 ? '03' : '25';
    return Math.abs(Math.log(v / o)) <= Math.abs(Math.log((v * E.K) / o)) ? '03' : '25';
  };
  /** Girişi yorumlar. m: { e03, yz } (şimdiki hâl), alan: 'e25' | 'e03' | 'yz', v: sayı ya da null → yeni { e03, yz, taban } */
  E.isle = function (m, alan, v, ay) {
    const o = onceki(ay);
    if (alan !== 'yz') {
      if (v === null) return { e03: null, yz: null };
      const t = E.taban(v, ay);
      return { e03: t === '25' ? yuvarla(v * E.K, 2) : v, yz: null, taban: t };
    }
    if (v === null) return { e03: m.e03, yz: null };
    const d = yuvarla(v / 100, 8), hes = oran(o, m.e03);
    // endeks zaten yazılıysa korunur; oran yalnız yuvarlama kadar farklıysa elle girilen oran geçerli olur
    if (hes !== null && Math.abs(hes - d) <= 0.0002) return { e03: m.e03, yz: yuvarla(hes, 4) === yuvarla(d, 4) ? null : d };
    return { e03: o ? yuvarla(o * (1 + d), 2) : null, yz: d };
  };
  /** Girişin aylık değişimi */
  E.oranOf = (m, ay) => (ok(m.yz) ? m.yz : oran(onceki(ay), m.e03));
  /** "Yeni ay aç" kutusu: '142,33', '4.530,69' ya da '%1,11' / '1,11' yazılabilir → { e03, yz, taban, tur } ; hatalıysa null */
  E.coz = function (metin, ay) {
    const v = u.parseNum(metin);
    if (v === null || Number.isNaN(v)) return null;
    const yuzde = /%/.test(String(metin)) || Math.abs(v) < 50;
    return Object.assign({ tur: yuzde ? 'yz' : 'endeks' }, E.isle({ e03: null, yz: null }, yuzde ? 'yz' : 'e25', v, ay));
  };
  /** Kaydı veriye yazar (kaydetmez: ardından GT.store.anaDegisti çağrılır) */
  E.yaz = function (ay, m, ufe) {
    const a = ana(), t = a.tufe;
    let k = kayit('tufe', ay);
    if (!k) { k = { ay, endeks: null }; t.push(k); t.sort((x, y) => x.ay.localeCompare(y.ay)); }
    k.endeks = ok(m.e03) ? m.e03 : null;
    const pk = kayit('tufe', u.ayKaydir(ay, -1));
    if (ok(m.yz)) k.degisim = m.yz;
    else if (ok(m.e03) && !(pk && ok(pk.endeks)) && onceki(ay)) k.degisim = yuvarla(oran(onceki(ay), m.e03), 4); // önceki ay programda yoksa oran resmî endekse göre
    else delete k.degisim;
    if (ufe !== undefined && ay > V.son) E.ufeYaz(ay, ufe);
  };
  E.ufeYaz = function (ay, v) {
    const a = ana();
    if (!ok(v)) { if (a.ufe) a.ufe = a.ufe.filter((x) => x.ay !== ay); return; }
    if (!a.ufe) a.ufe = [];
    const k = kayit('ufe', ay);
    if (k) k.endeks = v; else { a.ufe.push({ ay, endeks: v }); a.ufe.sort((x, y) => x.ay.localeCompare(y.ay)); }
  };
  /** Programda girilmemiş ayın resmî değeri varsa hazır giriş */
  E.hazir = (ay) => (E.resmiMi(ay) ? { e03: E.tufe03(ay), yz: null } : null);

  // ---------------- nereye etki eder ----------------
  const ayniOran = (x, y, tol = 1.25e-4) => Math.abs(x - y) < tol;
  /** Hizmet ayında LNG/CNG lokasyonlarının artışı: { var, t, tufe: n, farkli: [{ l, o, v, f }] } */
  E.hizmetEtki = function (hAy) {
    const H = GT.h, pm = u.ayKaydir(hAy, -1), t = H.tufeUygulanan(hAy), S = GT.S;
    const r = { var: !!S.donem[hAy], t, tufe: 0, farkli: [], yeni: 0 };
    if (!r.var || !S.donem[pm]) return r;
    for (const l of ana().lokasyonlar || []) {
      if (l.aktif === false) continue;
      const o = H.hizmet(pm, l.id), v = H.hizmet(hAy, l.id);
      if (v.eksik || !(v.h > 0)) continue;
      if (o.eksik || !(o.h > 0)) { r.yeni++; continue; }
      const f = v.h / o.h - 1;
      if (t !== null && ayniOran(f, t, 2e-4)) r.tufe++; else r.farkli.push({ l, o: o.h, v: v.h, f });
    }
    return r;
  };
  const skbVar = () => !!(GT.S.tarife && GT.S.tarife.skb && Array.isArray(GT.S.tarife.skb.sirketler));
  /** Sistem kullanım bedellerinin aylık artışları. → [{ ay, ad, f: [oranlar], yeniDonem, tur: 'tufe' | 'ufe' | 'farkli' }] */
  let skbBellek = null;
  E.skbArtislari = function () {
    if (!skbVar()) return [];
    const g = E.gecikme();
    if (skbBellek && skbBellek.t === GT.S.tarife && skbBellek.g === g) return skbBellek.l;
    const l = [];
    for (const s of GT.S.tarife.skb.sirketler) {
      for (let i = 1; i < s.d.length; i++) {
        const x = s.d[i], o = s.d[i - 1], ay = x[0].slice(0, 7), f = x.slice(2).map((v, j) => oran(o[2 + j], v)).filter((v) => v !== null);
        if (!f.length) continue;
        const k = u.ayKaydir(ay, -g), t = E.degisim('tufe', k, 1), uf = E.degisim('ufe', k, 1), ay1 = u.ayFark(o[0].slice(0, 7), ay) === 1;
        const uyar = (b) => b !== null && ay1 && f.every((v) => ayniOran(v, yuvarla(b, 4)));
        l.push({ ay, ad: s.ad, f, yeniDonem: o[1] !== x[1], tur: uyar(t) ? 'tufe' : uyar(uf) ? 'ufe' : 'farkli' });
      }
    }
    skbBellek = { t: GT.S.tarife, g, l };
    return l;
  };
  E.skbEtki = function (ay) { const l = E.skbArtislari().filter((x) => x.ay === ay); return { var: l.length > 0, tufe: l.filter((x) => x.tur === 'tufe').length, farkli: l.filter((x) => x.tur !== 'tufe') }; };

  // ---------------- denetim: programdaki veri × resmî veri ----------------
  E.denetim = function () {
    const H = GT.h, r = { tufe: { ay: 0, ayni: 0, farkli: [], enFark: 0 }, eksik: [], taban: [], skb: null, hizmet: [] };
    for (const k of (ana().tufe || []).slice().sort((a, b) => a.ay.localeCompare(b.ay))) {
      const d = H.tufeDegisim(k.ay), o = E.resmiOran(k.ay);
      if (d !== null && Math.abs(d) > 0.3) r.taban.push(k.ay);
      if (ok(k.endeks) && E.resmiMi(k.ay)) r.tufe.enFark = Math.max(r.tufe.enFark, Math.abs(k.endeks - E.tufe03(k.ay)));
      if (d === null || o === null) continue;
      r.tufe.ay++;
      if (yuvarla(d, 4) === o) r.tufe.ayni++; else r.tufe.farkli.push({ ay: k.ay, prog: d, resmi: o });
    }
    const s = E.sonGirilen();
    if (s) for (let a = u.ayKaydir(s, 1); E.aciklandi(a); a = u.ayKaydir(a, 1)) r.eksik.push(a);
    const l = E.skbArtislari();
    if (l.length) {
      const ilkT = l.filter((x) => x.tur === 'tufe' && x.ay >= '2017-11').map((x) => x.ay).sort()[0] || null, y = ilkT ? l.filter((x) => x.ay >= ilkT) : [], e = ilkT ? l.filter((x) => x.ay < ilkT) : l;
      r.skb = { ilk: ilkT, son: l.map((x) => x.ay).sort().pop(), n: y.length, tufe: y.filter((x) => x.tur === 'tufe').length, yeni: y.filter((x) => x.tur !== 'tufe'), eski: { n: e.length, ufe: e.filter((x) => x.tur === 'ufe').length, ilk: e.map((x) => x.ay).sort()[0] } };
    }
    for (const a of GT.store.veriAylari().slice().reverse()) { const h = E.hizmetEtki(a); if (h.var && h.tufe + h.farkli.length) r.hizmet.push(Object.assign({ ay: a }, h)); }
    return r;
  };
})();
