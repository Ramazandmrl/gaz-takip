/* Gaz Takip Programı - yerel veri deposu (IndexedDB) ve uygulama durumu */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  const u = GT.u;
  const DB_AD = 'gaz-takip', DB_SURUM = 1, TABLO = 'dosyalar';
  const ANA = 'veri/ana.json';
  /** v40: fiyat geçmişi (2005'ten bugüne) ve sistem kullanım bedelleri; tarife.js üretir/okur, elle değiştirilmez */
  const TARIFE = 'veri/tarife.json';
  const donemYolu = (ay) => 'veri/donem/' + ay + '.json';

  /** S: tüm veri bellekte. meta[path] = { sha, dirty, ts } */
  const S = (GT.S = { ana: null, donem: {}, tarife: null, meta: {} });
  let db = null;
  // Geri alma: her dosyanın son kaydedilen hâli (JSON) ve işlem yığınları
  const anlik = {};
  let geriYigin = [], ileriYigin = [], grup = null, geriAliniyor = null;
  const KAYIT_SINIR = 60, KAYIT_DETAY = 6, YIGIN_SINIR = 60;

  function idb() {
    if (db) return Promise.resolve(db);
    return new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('Tarayıcı IndexedDB desteklemiyor')); return; }
      const r = indexedDB.open(DB_AD, DB_SURUM);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(TABLO)) r.result.createObjectStore(TABLO, { keyPath: 'path' }); };
      r.onsuccess = () => { db = r.result; res(db); };
      r.onerror = () => rej(r.error);
    });
  }
  async function tx(mod, fn) {
    const d = await idb();
    return new Promise((res, rej) => {
      const t = d.transaction(TABLO, mod);
      const st = t.objectStore(TABLO);
      let sonuc;
      Promise.resolve(fn(st)).then((v) => { sonuc = v; });
      t.oncomplete = () => res(sonuc);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('İşlem iptal edildi'));
    });
  }
  function istek(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }

  function veriAl(path) {
    if (path === ANA) return S.ana;
    if (path === TARIFE) return S.tarife || undefined;
    const m = path.match(/^veri\/donem\/(.+)\.json$/);
    return m ? S.donem[m[1]] : undefined;
  }
  function veriKoy(path, data) {
    if (path === ANA) { S.ana = data; return; }
    if (path === TARIFE) { S.tarife = data || null; return; }
    const m = path.match(/^veri\/donem\/(.+)\.json$/);
    if (m) { if (data) donemTamamla(data); S.donem[m[1]] = data; }
  }

  const store = (GT.store = {
    ANA, TARIFE, donemYolu,
    async yukle() {
      const kayitlar = await tx('readonly', (st) => istek(st.getAll()));
      S.ana = null; S.donem = {}; S.tarife = null; S.meta = {};
      for (const k of kayitlar || []) {
        veriKoy(k.path, k.data);
        S.meta[k.path] = { sha: k.sha || null, dirty: !!k.dirty, ts: k.ts || 0 };
      }
      if (S.ana) anaTamamla(S.ana);
      for (const p of Object.keys(S.meta)) anlikAl(p);
      geriYigin = []; ileriYigin = [];
      return !!S.ana;
    },
    bosMu() { return !S.ana; },
    /** v60: daha önce başlatılmış yazmalar bitince tamamlanır (Çıkış, pencereyi kapatmadan önce bekler) */
    yazilsin() { return tx('readonly', (st) => istek(st.count())); },
    /** Bir dosyayı yerel depoya yazar (senkron katmanı da kullanır) */
    async dosyaYaz(path, data, { sha = null, dirty = false } = {}) {
      veriKoy(path, data);
      if (path === ANA && data) anaTamamla(data);
      anlikAl(path);
      yiginTemizle(path);
      if (GT.h) GT.h.temizle(); // v36: dosya yerine konunca eski hesap sonuçları kullanılmasın
      const ts = Date.now();
      S.meta[path] = { sha, dirty, ts };
      await tx('readwrite', (st) => st.put({ path, data, sha, dirty, ts }));
    },
    async dosyaSil(path) {
      veriKoy(path, undefined);
      delete S.meta[path];
      delete anlik[path];
      yiginTemizle(path);
      if (path !== ANA) { const m = path.match(/^veri\/donem\/(.+)\.json$/); if (m) delete S.donem[m[1]]; }
      await tx('readwrite', (st) => st.delete(path));
    },
    /** Kullanıcı bir veriyi değiştirdi: farkı bul, değişiklik kaydı ve geri alma noktası oluştur, kaydet */
    degisti(path) {
      const m = S.meta[path] || { sha: null };
      const data = veriAl(path);
      if (data === undefined) return;
      const onceStr = anlik[path];
      const yeniStr0 = JSON.stringify(data);
      if (onceStr !== undefined && yeniStr0 === onceStr) return; // gerçekte değişiklik yok
      const once = onceStr === undefined ? undefined : JSON.parse(onceStr);
      const farklar = GT.fark ? GT.fark.bul(once, data) : [];
      // v37 (kullanıcı istedi): telefonda yalnız görüntüleme — değişiklik kaydedilmez, son hâline döndürülür
      // v84 (kullanıcı istedi): yetkisi olmayan değişiklik de aynı yoldan geri döner (js/yetki.js › denetle)
      const engel = store.serbest || onceStr === undefined || !GT.app ? null : GT.app.telSalt ? { tel: true } : geriAliniyor ? null : GT.yetki.denetle(path === ANA, once, data, farklar.length < 400 ? farklar : GT.fark.bul(once, data, 1e6));
      if (engel) {
        veriKoy(path, once);
        if (path === ANA) anaTamamla(once);
        if (GT.h) GT.h.temizle();
        if (engel.tel) u.toast('📱 Telefonda yalnız görüntüleme: değişiklik kaydedilmedi. Giriş masaüstü programdan yapılır.', 'hata');
        else GT.yetki.yok(engel.id, engel.is, true);
        GT.emit('yenidenCiz');
        return;
      }
      if (data && typeof data === 'object') {
        data._degisim = new Date().toISOString();
        if (farklar.length) kayitEkle(path, data, once, farklar);
      }
      const yeniStr = JSON.stringify(data);
      if (farklar.length && !geriAliniyor) { grupla(path, onceStr, yeniStr, ozetYazi(path, once, data, farklar)); ileriYigin = []; }
      anlik[path] = yeniStr;
      S.meta[path] = { sha: m.sha, dirty: true, ts: Date.now() };
      tx('readwrite', (st) => st.put({ path, data, sha: m.sha, dirty: true, ts: Date.now() })).catch((e) => u.toast('Yerel kayıt hatası: ' + e.message, 'hata'));
      if (GT.h) GT.h.temizle();
      GT.emit('degisti', path);
    },
    /** Değişiklik kaydına not düşer (referansa döndürme vb.) */
    kayitNotu(path, metin) {
      const data = veriAl(path);
      if (!data || typeof data !== 'object') return;
      if (!Array.isArray(data.kayitlar)) data.kayitlar = [];
      data.kayitlar.unshift({ t: new Date().toISOString(), k: (GT.app && GT.app.kullaniciAdi()) || '', c: (GT.app && GT.app.cihaz()) || '', n: 0, o: metin });
      if (data.kayitlar.length > KAYIT_SINIR) data.kayitlar.length = KAYIT_SINIR;
      store.degisti(path);
    },
    /** Geri alma adımlarını siler (v84: oturum değişince; bir kişinin işini başkası geri alamaz) */
    yiginBosalt() { geriYigin = []; ileriYigin = []; GT.emit('geriDurum'); },
    /** Telefondaki "yalnız görüntüleme" ve yetki denetimine takılmayan sistem işlemleri (yeniden adlandırma, geri yükleme...) */
    serbestIslem(fn) { const e = store.serbest; store.serbest = true; try { return fn(); } finally { store.serbest = e; } },
    // ---------- geri al / yinele ----------
    geriSayisi() { return geriYigin.length; },
    ileriSayisi() { return ileriYigin.length; },
    geriAd() { return geriYigin.length ? geriYigin[geriYigin.length - 1].ad : ''; },
    ileriAd() { return ileriYigin.length ? ileriYigin[ileriYigin.length - 1].ad : ''; },
    geriAl() { return yiginUygula(geriYigin, ileriYigin, 'once', '↶ Geri alındı'); },
    ileriAl() { return yiginUygula(ileriYigin, geriYigin, 'sonra', '↷ Yinelendi'); },
    /** Son kaydedilen hâlinin kopyası (veri kontrolü vb.) */
    anlik(path) { return anlik[path] === undefined ? undefined : JSON.parse(anlik[path]); },
    anaDegisti() { store.degisti(ANA); },
    donemDegisti(ay) { store.degisti(donemYolu(ay)); },
    kirliSayisi() { return Object.values(S.meta).filter((m) => m.dirty).length; },
    kirliler() { return Object.keys(S.meta).filter((p) => S.meta[p].dirty); },
    veriAl, veriKoy,
    aylar() { return Object.keys(S.donem).filter((a) => /^\d{4}-\d{2}$/.test(a)).sort(); },
    /** Hesap/veri içeren (Botaş veya CNG kaydı olan) aylar */
    veriAylari() { return store.aylar().filter((a) => { const d = S.donem[a]; return d && ((d.botas && Object.keys(d.botas).length) || (d.cng && d.cng.length)); }); },
    donem(ay, olustur) {
      if (!S.donem[ay] && olustur) {
        S.donem[ay] = bosDonem(ay);
        store.donemDegisti(ay);
      }
      const d = S.donem[ay];
      if (d) donemTamamla(d);
      return d;
    },
    bosDonem,
    /** Tüm dosyaları tek bir yedek nesnesinde toplar */
    yedekNesnesi() {
      const dosyalar = {};
      if (S.ana) dosyalar[ANA] = S.ana;
      if (S.tarife) dosyalar[TARIFE] = S.tarife;
      for (const ay of Object.keys(S.donem)) if (S.donem[ay]) dosyalar[donemYolu(ay)] = S.donem[ay];
      return { tur: 'gaz-takip-yedek', surum: 1, tarih: new Date().toISOString(), dosyalar };
    },
    /** Yedek/başlangıç verisini yükler. mod: 'degistir' (tümünü sil) | 'birlestir' */
    async iceAktar(yedek, mod) {
      if (!yedek || yedek.tur !== 'gaz-takip-yedek' || !yedek.dosyalar) throw new Error('Geçersiz yedek dosyası (gaz-takip-yedek bekleniyordu).');
      if (!yedek.dosyalar[ANA] && !S.ana) throw new Error('Yedekte tanım dosyası (veri/ana.json) yok.');
      if (mod === 'degistir') {
        const mevcut = Object.keys(S.meta);
        for (const p of mevcut) if (!yedek.dosyalar[p] && p !== TARIFE) { const sha = S.meta[p].sha; await store.dosyaSil(p); if (sha) store.uzaktanSil(p, sha); }
      }
      for (const [p, data] of Object.entries(yedek.dosyalar)) {
        const sha = S.meta[p] ? S.meta[p].sha : null;
        await store.dosyaYaz(p, data, { sha, dirty: true });
      }
      geriYigin = []; ileriYigin = [];
      if (GT.h) GT.h.temizle();
      GT.emit('degisti', '*');
    },
    async hepsiniSil() {
      await tx('readwrite', (st) => st.clear());
      S.ana = null; S.donem = {}; S.tarife = null; S.meta = {};
      for (const k of Object.keys(anlik)) delete anlik[k];
      geriYigin = []; ileriYigin = [];
    },
  });

  function anlikAl(path) { const d = veriAl(path); if (d === undefined) delete anlik[path]; else anlik[path] = JSON.stringify(d); }
  /** Dışarıdan (senkron/yedek) gelen dosya, o dosyaya ait geri alma adımlarını geçersiz kılar */
  function yiginTemizle(path) {
    const f = (y) => y.filter((g) => !g.dosyalar.some((x) => x.path === path));
    const a = geriYigin.length, b = ileriYigin.length;
    geriYigin = f(geriYigin); ileriYigin = f(ileriYigin);
    if (a !== geriYigin.length || b !== ileriYigin.length) GT.emit('geriDurum');
  }
  const ayOf = (path) => { const m = path.match(/^veri\/donem\/(.+)\.json$/); return m ? m[1] : null; };
  /** PIN özeti değişiklik kaydına yazılmaz */
  const pinMi = (f) => f.yol[f.yol.length - 1] === 'pin' || (f.yol[0] === 'kullanicilar' && f.yol.length === 2);
  function ozetYazi(path, once, data, farklar) {
    const ay = ayOf(path);
    const yer = ay ? u.ayAd(ay) : 'Tanımlar';
    if (once === undefined) return `${yer}: yeni dosya`;
    if (farklar.length === 1) { const f = farklar[0]; return `${yer} · ${GT.fark.etiket(f.yol, once, data)}` + (pinMi(f) ? '' : `: ${GT.fark.degerYazi(f.e, f.yol)} → ${GT.fark.degerYazi(f.n, f.yol)}`); }
    return `${yer} · ${farklar.length >= 400 ? '400+' : farklar.length} alan (${GT.fark.etiket(farklar[0].yol, once, data)} …)`;
  }
  /** Değişiklik kaydı: dosyanın içinde son KAYIT_SINIR işlem (kim, ne zaman, ne değişti) */
  function kayitEkle(path, data, once, farklar) {
    if (once === undefined) return;
    const k = {
      t: new Date().toISOString(),
      k: (GT.app && GT.app.kullaniciAdi && GT.app.kullaniciAdi()) || '',
      c: (GT.app && GT.app.cihaz && GT.app.cihaz()) || '',
      n: farklar.length,
      d: farklar.slice(0, KAYIT_DETAY).map((f) => ({ y: GT.fark.etiket(f.yol, once, data), e: GT.fark.degerYazi(f.e, f.yol), n: GT.fark.degerYazi(f.n, f.yol) })),
    };
    if (geriAliniyor) k.g = geriAliniyor;
    if (!Array.isArray(data.kayitlar)) data.kayitlar = [];
    data.kayitlar.unshift(k);
    if (data.kayitlar.length > KAYIT_SINIR) data.kayitlar.length = KAYIT_SINIR;
  }
  /** Aynı görev içinde yapılan değişiklikler tek geri alma adımıdır (ör. Excel'den çok hücre yapıştırma) */
  function grupla(path, once, sonra, ad) {
    if (!grup) {
      grup = { ad, dosyalar: [] };
      geriYigin.push(grup);
      if (geriYigin.length > YIGIN_SINIR) geriYigin.shift();
      setTimeout(() => { grup = null; }, 0);
    }
    const x = grup.dosyalar.find((d) => d.path === path);
    if (x) x.sonra = sonra;
    else {
      grup.dosyalar.push({ path, once, sonra });
      if (grup.dosyalar.length > 1) grup.ad = grup.ad.split(' · ')[0] + ` · ${grup.dosyalar.length} dosyada değişiklik`;
    }
    GT.emit('geriDurum');
  }
  function yiginUygula(kaynak, hedef, alan, etiket) {
    const g = kaynak.pop();
    if (!g) return null;
    geriAliniyor = etiket;
    try {
      store.serbestIslem(() => {
        for (const x of g.dosyalar) {
          const icerik = x[alan];
          if (icerik === undefined) {
            // dosya bu işlemle oluşmuştu: kaldır
            const sha = S.meta[x.path] && S.meta[x.path].sha;
            store.dosyaSil(x.path);
            if (sha) store.uzaktanSil(x.path, sha);
            continue;
          }
          const simdi = veriAl(x.path);
          const yeni = JSON.parse(icerik);
          if (simdi && Array.isArray(simdi.kayitlar)) yeni.kayitlar = simdi.kayitlar;
          if (x.path === ANA) anaTamamla(yeni);
          veriKoy(x.path, yeni);
          store.degisti(x.path);
        }
      });
    } finally { geriAliniyor = null; }
    hedef.push(g);
    if (GT.h) GT.h.temizle();
    GT.emit('geriDurum');
    return g.ad;
  }
  // GitHub'dan da silinmesi gereken dosyalar (path -> sha); senkron sırasında silinir
  store.silinecekler = function () { try { return JSON.parse(localStorage.getItem('gt.silinecek') || '{}'); } catch (e) { return {}; } };
  store.uzaktanSil = function (path, sha) { const s = store.silinecekler(); s[path] = sha; localStorage.setItem('gt.silinecek', JSON.stringify(s)); };
  store.silindi = function (path) { const s = store.silinecekler(); delete s[path]; localStorage.setItem('gt.silinecek', JSON.stringify(s)); };

  function bosDonem(ay) {
    return { ay, botasFiyat: {}, hizmet: {}, fiyatOzel: {}, botas: {}, cng: [], revize: [], odeme: {}, takip: {}, notlar: '' };
  }
  function donemTamamla(d) {
    for (const k of ['botasFiyat', 'hizmet', 'fiyatOzel', 'botas', 'odeme', 'takip']) if (!d[k] || typeof d[k] !== 'object' || Array.isArray(d[k])) d[k] = {};
    for (const k of ['cng', 'revize']) if (!Array.isArray(d[k])) d[k] = [];
    if (d.notlar === undefined) d.notlar = '';
  }
  /** Eski/eksik tanım dosyasını varsayılanlarla tamamlar */
  function anaTamamla(a) {
    a.ayarlar = Object.assign({
      anaSirket: 'Enerya', kdv: 0.2, odemeAyKaydir: 1, tufeGecikme: 2, tufeYuvarlama: 4,
      taksitler: [{ ad: '1. Ödeme', gun: 18, oran: 0.7 }, { ad: '2. Ödeme', gun: 25, oran: 0.3 }],
      hesaplar: { botasKonut: '1530301000', botasSerbest: '1530301010', karsi: '3810001099' },
    }, a.ayarlar || {});
    for (const k of ['sirketler', 'tedarikciler', 'kategoriler', 'botasSatirlari', 'revizeKategorileri', 'cngKategorileri', 'lokasyonlar', 'tufe', 'takipSutunlari']) if (!Array.isArray(a[k])) a[k] = [];
    if (!a.cngKategorileri.length) a.cngKategorileri = ['Ekmek Üreticileri', 'Kademe2', 'Elektrik Üretimi Amaçlı', 'kademe1', 'Konut', 'Konut 2', 'Konut Şehit Ailesi', 'İbadethane (Cami -Cemevi)'];
    if (!a.revizeKategorileri.length) a.revizeKategorileri = a.cngKategorileri.slice();
    if (!a.takipSutunlari.length) a.takipSutunlari = ['Faturalama', 'Gaz Karşılık', 'Revize', 'İcmal', 'Sorumlu', 'Rapor', 'Botaş', 'Botaş Fiyat Farkı', 'LNG-CNG Cari', 'LNG-CNG Fiyat Farkı'];
    a.listeler = Object.assign({ gazTuru: ['Boru Gazı', 'CNG', 'LNG'], faturaDuzenleyecek: [], durum: ['Tamamlandı', 'Bekliyor'], odemeDurumu: ['Ödendi', 'Ödenmedi'] }, a.listeler || {});
    a.sirketler.forEach((s, i) => { if (s.sira === undefined) s.sira = i + 1; if (s.aktif === undefined) s.aktif = true; if (!s.grup) s.grup = 'Enerya'; });
    a.lokasyonlar.forEach((l) => { if (l.aktif === undefined) l.aktif = true; });
    a.tedarikciler.forEach((t) => { if (t.aktif === undefined) t.aktif = true; });
    if (!a.hesapAd || typeof a.hesapAd !== 'object') a.hesapAd = {};
    botasTek(a);
    return a;
  }
  store.anaTamamla = anaTamamla;
  /** v83 (kullanıcı istedi): BOTAŞ tek satırdır; 153 ve 621'in ikişer hesabı vardır. hesap / hesap621 Konut (0-300.000 Sm3), hesapB / hesap621B
      Serbest (300.000 Sm3 üzeri). Ayrı açılmış "BOTAŞ2" satırı bu satıra katılır; asıl 153 hesapları önceden ayarlar.hesaplar'daydı */
  function botasTek(a) {
    const b = a.tedarikciler.find((t) => t.ad === 'BOTAŞ'), iki = a.tedarikciler.filter((t) => t !== b && /^BOTA[ŞS][\s._-]*(2|II)$/i.test(String(t.ad || '').trim()) && !a.lokasyonlar.some((l) => l.ted === t.ad));
    if (!b) return;
    const hs = a.ayarlar.hesaplar, s = (v) => String(v || '').trim();
    if (b.hesapB === undefined || iki.length) {
      // önce satırlarda yazanlar; aynı hesabın farklı yazımı ("153.03.01.000") tek sayılır, küçük numara (Konut) başa gelir
      const cift = (k, bas) => { const l = []; for (const v of [b, ...iki].map((t) => s(t[k])).concat(bas.map(s))) if (v && !l.some((x) => x.replace(/\D/g, '') === v.replace(/\D/g, ''))) l.push(v); return l.slice(0, 2).sort(); };
      const h153 = cift('hesap', [hs.botasKonut, hs.botasSerbest]), h621 = cift('hesap621', [b.hesap621B]);
      b.hesap = h153[0] || ''; b.hesapB = h153[1] || ''; b.hesap621 = h621[0] || ''; b.hesap621B = h621[1] || '';
      for (const t of iki) { for (const k of ['hesap740', 'cari', 'unvan']) if (!s(b[k])) b[k] = s(t[k]); a.tedarikciler.splice(a.tedarikciler.indexOf(t), 1); }
    }
  }

  /** Programın ilk açılışında kullanılabilecek boş tanım dosyası */
  store.bosAna = function () {
    return anaTamamla({ surum: 1, sirketler: [], tedarikciler: [{ ad: 'BOTAŞ', gaz: 'Boru Gazı', cari: '', hesap: '1530301000', aktif: true }], kategoriler: [], botasSatirlari: [], lokasyonlar: [], tufe: [] });
  };
})();
