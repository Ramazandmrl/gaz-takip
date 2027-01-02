/* Gaz Takip Programı - Yetkiler (v84, kullanıcı istedi: "yeni, kaydet ve sil tamamen başlıkla ilgili yetkilendirmede olsun; her sekme ve başlıkta
   yetkilendirmeyi detaylı çalış, her versiyonda üzerinden geç; sekmenin görünüp görünmemesi de yetkiye bağlı olsun").

   KALICI KURAL: programa yeni bir sayfa, Ayarlar başlığı, Veri kutusu ya da veri alanı eklenince aşağıdaki AGAC / SAYFA / ALAN listelerine de
   yazılır. Y.eksik() yazılmayanları döndürür; boş değilse sürüm yayınlanmaz (deneme: veri/_kaynak-tasarim/test84/y1.js).

   - Yetkiler yalnız etkin bir "Yetkili" varken işler. Yokken program herkese açıktır (tek farkı: Ayarlar listelerinde silme kapalıdır), yani
     kimse dışarıda kalmaz.
   - Kişinin yetkisi = rolünün hazır ayarı + kişiye özel değişiklikler (kullanici.yetki = { başlık: 'ged' }). Yeni eklenen başlık rolün hazır
     ayarıyla gelir.
   - Denetim üç yerdedir: sayfa ve sekme (app.git, rota, menü), düğmeler (app.salt, html[data-yasak] ve css/yapi.css), kayıt (GT.store.degisti:
     yetkisiz değişiklik hangi yoldan yapılırsa yapılsın yazılmaz, eski hâline döner).
   - Bu, programın ekranlarını yöneten bir düzendir; veri dosyalarına bilgisayardan ya da GitHub'dan doğrudan ulaşan birini durdurmaz. */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {}), u = GT.u;
  const Y = (GT.yetki = {});
  /** g: gör, e: ekle, d: düzenle, s: sil. Kaydet, e ya da d yetkisiyle açılır */
  Y.IS = { g: 'Gör', e: 'Ekle', d: 'Düzenle', s: 'Sil' };
  /** [sekme, [[başlık, ad, yapılabilen işler, açıklama]]]. Sekmenin kendisinde yalnız "Gör" vardır */
  const AGAC = (Y.AGAC = [
    ['ana', []],
    ['odeme', [['odemeler', 'Ödeme Takibi', 'gd', 'Ödendi işaretleri'], ['revize', 'Revize Kayıtları', 'geds', 'Düzeltme faturaları ve fiyat farkı'], ['kayit', 'Muhasebe Kaydı', 'g', 'İcmal ve muhasebe fişi']]],
    ['alis', [['botas', 'Botaş Alışları', 'gd', 'İl il aylık miktarlar'], ['cng', 'LNG / CNG Alışları', 'gd', 'Lokasyon lokasyon miktarlar']]],
    ['satislar', [['satis', 'Satış Ayrıntısı', 'g', 'Tahakkuk raporlarından okunur']]],
    ['raporlar', [['rapor', 'Rapor ve Sunum', 'ges', 'Kayıtlı sunumlar'], ['analiz', 'Fiyat ve Miktar Etkisi', 'g', '']]],
    ['fiyat', [['fiyatBotas', 'Botaş Birim Fiyatları', 'gds', 'Aylık fiyat ve ÖTV'], ['fiyatHizmet', 'LNG / CNG Hizmet Fiyatı', 'gd', 'Lokasyon birim fiyatları'], ['fiyatGecmis', 'Fiyat Geçmişi ve SKB', 'g', '2005’ten bugüne listeler'], ['tufe', 'TÜFE ve Yİ-ÜFE', 'gd', 'Güncelle, elle giriş, Excel’den yükleme']]],
    ['veri', [['yeniAy', 'Yeni Ay Açma', 'e', 'Sıradaki ayı açar'], ['takip', 'Kapanış Takip', 'gd', 'Kutucuk işareti ve notlar'], ['takipKonu', 'Kapanış Konuları ve Kişileri', 'eds', 'Kutucuk, sorumlu ve termin tanımı'], ['kontrol', 'Veri Kontrolü', 'gd', 'Uyarı onayı, geçmiş ayı düzeltme']]],
    ['ayar', [['sirketler', 'Şirketler', 'geds', ''], ['tedarikciler', 'Tedarikçiler', 'geds', 'Hesap kodları ve adları'], ['kunye', 'Detay Künyeler', 'gd', 'Şirket ve tedarikçilerin ünvan, vergi, IBAN ve iletişim bilgileri'], ['lokasyonlar', 'LNG / CNG Lokasyonları', 'geds', ''], ['kategoriler', 'Kullanım Amaçları', 'geds', ''], ['botasSatirlari', 'Botaş Fatura Satırları', 'geds', ''],
      ['satisgrup', 'Satış Veri Grupları', 'geds', 'Kar merkezleri, tarife tipleri, hesaplar'], ['limit', 'Tüketim Limitleri', 'gd', 'Güncelle'], ['listeler', 'Listeler', 'gd', ''], ['hesap', 'Hesap Kuralları', 'gd', 'KDV, taksit, TÜFE kuralı'],
      ['gorunum', 'Görünüm', 'g', ''], ['cihaz', 'Bu Cihaz ve Telefon', 'gs', 'Sil: bu cihazdaki veriler'], ['yedek', 'Yedek ve GitHub', 'gd', 'Düzenle: bağlantı ve geri yükleme'], ['gecmis', 'Değişiklik Geçmişi', 'g', '']]],
  ]);
  const HEP = {};
  for (const [s, l] of AGAC) { HEP[s] = { id: s, is: 'g', ust: '' }; for (const [id, ad, is, not] of l) HEP[id] = { id, ad, is, not, ust: s }; }
  /** Veri sekmesindeki kutulardan da açılan ekranlar: kendi sekmesi kapalıyken Veri'den ulaşılır */
  const VERIDEN = new Set(['botas', 'cng', 'satis', 'revize', 'fiyatBotas', 'fiyatHizmet', 'tufe', 'odemeler']);
  /** Veri kutusu (js/views/yeni-veri.js) → başlık */
  Y.KUTU = { botas: 'botas', lng: 'cng', satis: 'satis', revize: 'revize', fiyat: 'fiyatBotas', hizmet: 'fiyatHizmet', tufe: 'tufe', odeme: 'odemeler' };
  /** Sayfa adresi → başlık(lar); biri görünüyorsa sayfa açılır */
  const SAYFA = { odemeler: 'odemeler', revize: 'revize', kayit: 'kayit', botas: 'botas', cng: 'cng', satis: 'satis', rapor: 'rapor', analiz: 'analiz', fiyatlar: ['fiyatBotas', 'fiyatHizmet', 'fiyatGecmis'], tufe: 'tufe', takip: ['takip', 'takipKonu'], kontrol: 'kontrol', tanimlar: 'ayar', ayarlar: 'yedek' };
  /** Fiyatlar sayfasının sekmesi → başlık */
  Y.fiyatSekme = (s) => ({ botas: 'fiyatBotas', hizmet: 'fiyatHizmet' }[s] || 'fiyatGecmis');
  /** Ayarlar listelerinde silme, yetkili girişi olmadan hiç kimseye açık değildir (kullanıcı istedi: "silme sadece yetkilendirme ile mümkün olsun") */
  const SIL_YETKILI = new Set(['sirketler', 'tedarikciler', 'lokasyonlar', 'kategoriler', 'botasSatirlari', 'satisgrup']);

  // ---------------- roller ----------------
  const sekme = (x) => x.ust || x.id;
  Y.ROL = {
    yetkili: { ad: 'Yetkili', not: 'Her şeyi görür, ekler, düzenler ve siler. Kullanıcıları ve yetkileri yalnız o yönetir.', izin: (x) => x.is },
    kullanici: { ad: 'Veri Girişi', not: 'Bütün sekmeleri görür, verileri girer ve düzeltir. Ayarlar’ı yalnız görür; hiçbir şey silemez.', izin: (x) => (sekme(x) === 'ayar' ? 'g' : x.is.replace('s', '')) },
    izleyen: { ad: 'Görüntüleme', not: 'Rakamları ve raporları görür. Veri ve Ayarlar sekmeleri görünmez, hiçbir şeyi değiştiremez.', izin: (x) => (['veri', 'ayar'].includes(sekme(x)) ? '' : 'g') },
  };
  const rol = (k) => Y.ROL[k.rol] || Y.ROL.kullanici;
  Y.baslik = (id) => HEP[id];
  Y.ad = (id) => (HEP[id] ? HEP[id].ad || GT.kabuk.BOL[id][0] : id === 'kullanicilar' ? 'Kullanıcılar' : id);
  /** 'gd' → "Gör, Düzenle" */
  Y.yazi = (h) => (h ? [...h].map((x) => Y.IS[x]).join(', ') : 'Kapalı');
  Y.rolIzin = (k, id) => rol(k).izin(HEP[id]);
  /** Kişinin başlıktaki izinleri. Görmediği başlıkta başka iş yapamaz */
  Y.izin = function (k, id) {
    const x = HEP[id]; if (!x) return '';
    if (k.rol === 'yetkili') return x.is;
    const h = k.yetki && k.yetki[id] !== undefined ? k.yetki[id] : Y.rolIzin(k, id), l = [...x.is].filter((i) => h.includes(i)).join('');
    return x.is.includes('g') && !l.includes('g') ? '' : l;
  };

  // ---------------- bu oturumda ne yapılabilir ----------------
  /** Yetkiler işliyor mu: etkin bir yetkili var */
  Y.kurulu = () => GT.app.kullanicilar().some((k) => k.rol === 'yetkili');
  Y.yetkiliMi = () => { if (!Y.kurulu()) return true; const k = GT.app.kullanici(); return !!k && k.rol === 'yetkili'; };
  /** Açık oturumun bir başlıkta bir iş için yetkisi var mı */
  Y.var = function (id, is = 'g') {
    if (!HEP[id]) return Y.yetkiliMi();
    if (!Y.kurulu()) return !(is === 's' && SIL_YETKILI.has(id));
    const k = GT.app.kullanici(); return !!k && Y.izin(k, id).includes(is);
  };
  const birVar = (id, l) => [...l].some((i) => Y.var(id, i));
  /** Başlık ekranda görünür mü: kendisi açık ve ona giden bir sekme var */
  Y.gor = function (id) {
    const x = HEP[id]; if (!x) return Y.yetkiliMi();
    if (!(x.is.includes('g') ? Y.var(id) : birVar(id, x.is))) return false;
    return !x.ust || Y.var(x.ust) || (VERIDEN.has(id) && Y.var('veri'));
  };
  /** Bir kişi için ulaşılabilirlik (Kullanıcılar ekranı): sekmesi kapalı başlık işe yaramaz */
  Y.yol = (k, id) => { const x = HEP[id]; return !x.ust || Y.izin(k, x.ust) === 'g' || (VERIDEN.has(id) && Y.izin(k, 'veri') === 'g'); };
  Y.sayfa = (ad) => { if (ad === 'ev') return true; const l = SAYFA[ad] || ad; return [].concat(l).some(Y.gor); };
  /** Açılacak ilk sayfa: görünen ilk sekme */
  Y.ilk = () => (GT.app.telefon ? 'ev' : AGAC.map((x) => x[0]).find(Y.gor) || '');
  /** Açık ekranın başlığı (değişiklik yapılabilen ekranlarda) */
  function acik() {
    const app = GT.app, s = app.sayfa;
    if (s === 'ayar') return GT.kabuk ? GT.kabuk.ayarBaslik() : '';
    if (s === 'fiyatlar') return Y.fiyatSekme(((app.durum.fiyatlar || {}).sekme) || 'botas');
    return typeof SAYFA[s] === 'string' ? SAYFA[s] : s === 'takip' ? 'takip' : '';
  }
  /** Açık ekran yalnız okunur mu: kişinin burada ekleme, düzenleme ya da silme yetkisi yok */
  Y.salt = function () {
    if (!GT.S.ana || !Y.kurulu()) return false;
    const id = acik(), x = HEP[id]; if (!x) return false;
    const l = x.is.replace('g', ''); return !!l && !birVar(id, l) && !(id === 'takip' && birVar('takipKonu', 'eds'));
  };
  /** Kapalı işler html'in data-yasak özelliğine yazılır ("revize.s takipKonu.e …"); ilgili düğmeleri css/yapi.css gizler */
  Y.isaretle = function () {
    const d = document.documentElement, l = [];
    if (GT.S.ana) for (const x of Object.values(HEP)) for (const i of x.is) if (!Y.var(x.id, i)) l.push(x.id + '.' + i);
    d.dataset.yasak = l.join(' '); d.classList.toggle('salt', !GT.app.telSalt && !!GT.app.salt);
  };
  /** kayit: yapılmış bir değişiklik geri döndürüldü */
  Y.yok = (id, is, kayit) => { u.toast(`${Y.ad(id)}${is && is !== 'g' ? ' › ' + Y.IS[is] : ''} için yetkiniz yok${kayit ? '; değişiklik kaydedilmedi' : ''}`, 'hata'); return false; };

  // ---------------- pencereler ve bağlantılar ----------------
  /** Pencere (N.pencere) → bağlı olduğu sekmeler; biri açıksa pencere açılır */
  const PENCERE = { alis: ['alis'], odeme: ['odeme'], satis: ['satislar'], hizli: ['fiyat'], lng: ['alis', 'odeme'], kullanim: ['alis'], fiyatlar: ['fiyat'], amac: ['fiyat'], tufe: ['fiyat'], hizmet: ['fiyat'], fark: ['odeme'], kapanis: ['takip'], ozet: ['raporlar'], sirket: ['alis', 'odeme', 'satislar'] };
  const ESKI = { odeme: ['odeme'], kademe: ['alis'], trend: ['raporlar', 'alis'], tedarikci: ['alis', 'odeme'], hizmet: ['fiyat'], donem: ['alis', 'raporlar'] };
  Y.pencere = function (g) {
    const i = g.indexOf(':'), id = i < 0 ? g : g.slice(0, i), arg = i < 0 ? '' : g.slice(i + 1);
    if (id === 'grup') { const [t, , b] = arg.split('|'); return Y.gor(t === 'satis' ? 'satislar' : b === 't' ? 'odeme' : 'alis') || (b !== 't' && t !== 'satis' && Y.gor('odeme')); }
    return !PENCERE[id] || PENCERE[id].some(Y.gor);
  };
  Y.eski = (id) => !ESKI[id] || ESKI[id].some(Y.gor);
  /** Çizilen parçadan yetkisi olmayan bağlantıları ayıklar: düğme ve kutu kalkar, tablo satırı düz yazı kalır */
  Y.suz = function (kok) {
    if (!Y.kurulu()) return;
    for (const [oz, acar] of [['ysayfa', Y.sayfa], ['ygit', Y.pencere], ['yeski', Y.eski]]) {
      for (const e of u.$$(`[data-${oz}]`, kok)) {
        if (acar(e.dataset[oz]) && !(oz === 'ysayfa' && e.dataset.ysayfa === 'fiyatlar' && e.dataset.yhedef && !Y.gor(Y.fiyatSekme(JSON.parse(e.dataset.yhedef).sekme)))) continue;
        const ust = e.parentElement;
        if (oz === 'ysayfa' && e.classList.contains('y-kutu')) (e.closest('.y-hc') || e).remove(); // kutunun tek işi o sayfayı açmak
        else if (e.matches('.y-dugme, .yt-det')) { e.remove(); if (ust && ust.classList.contains('y-altdug') && !ust.children.length) ust.remove(); }
        else { delete e.dataset[oz]; e.classList.add('y-baglantisiz'); e.tabIndex = -1; u.$$('.ok', e).forEach((x) => x.remove()); }
      }
    }
  };

  // ---------------- kayıt denetimi ----------------
  /** Veri alanı → başlık(lar). "başlık:d" → iş ne olursa olsun düzenleme sayılır. null → denetlenmez (program kendisi yazar) */
  const ALAN = {
    ana: {
      sirketler: 'sirketler', tedarikciler: 'tedarikciler', lokasyonlar: 'lokasyonlar', kategoriler: 'kategoriler', botasSatirlari: 'botasSatirlari', karMerkezleri: 'satisgrup', satisAd: 'satisgrup:d', limitler: 'limit', hesapAd: ['tedarikciler:d', 'tedarikciler:e', 'hesap:d', 'satisgrup:d'],
      listeler: 'listeler:d', cngKategorileri: 'listeler:d', revizeKategorileri: 'listeler:d', takipSutunlari: ['takipKonu', 'listeler:d'], takipKisiler: 'takipKonu', takipKonu: ['takipKonu:d', 'takipKonu:e'], takipAtama: ['takipKonu:d', 'takipKonu:e'],
      ayarlar: 'hesap:d', tufe: 'tufe:d', ufe: 'tufe:d', endeksElle: 'tufe:d', sunumlar: 'rapor', kullanicilar: 'kullanicilar', surum: null, olusturma: null, kaynak: null, tanimEk: null, tanimDuzelt: null, tanimKunye: null,
    },
    donem: {
      botas: 'botas:d', cng: 'cng:d', revize: 'revize', odeme: 'odemeler:d', takip: 'takip:d', takipNot: 'takip:d', notlar: 'takip:d', botasFiyat: 'fiyatBotas', botasBos: ['fiyatBotas:d', 'fiyatBotas:s'], hizmet: 'fiyatHizmet:d', fiyatOzel: 'fiyatHizmet:d', kontrolOnay: 'kontrol:d', ay: null,
    },
  };
  /** Şirket ve tedarikçi kaydındaki künye alanları kendi başlığının yetkisiyle değişir (v85); cari kod listeden de yazılabilir */
  const KUNYE = new Set(['unvan', 'vd', 'vkn', 'iban', 'adres', 'tel', 'faks', 'eposta']), kunyeAlani = (f) => ['sirketler', 'tedarikciler'].includes(f.yol[0]) && f.yol.length === 3 && KUNYE.has(f.yol[2]);
  /** Bir alandaki farklar hangi işlere karşılık gelir: kayıt sayısı arttıysa ekleme, azaldıysa silme, gerisi düzenleme */
  function isler(fl, once, data) {
    const s = new Set();
    if (fl[0].yol.length === 1) { s.add(once === undefined ? '*' : data === undefined ? 's' : 'd'); return s; } // alan ilk kez yazılıyor: hangi iş olduğu bilinmez, biri yeter
    if (Array.isArray(data) && Array.isArray(once) && typeof fl[0].yol[1] === 'number') { s.add(data.length > once.length ? 'e' : data.length < once.length ? 's' : 'd'); return s; }
    const ek = fl.filter((f) => f.yol.length === 2 && f.e === undefined).length, sil = fl.filter((f) => f.yol.length === 2 && f.n === undefined).length;
    if (ek > sil) s.add('e'); if (sil > ek) s.add('s'); if (Math.min(ek, sil) || fl.length > ek + sil) s.add('d');
    return s;
  }
  /** Yetkisiz bir değişiklik varsa { id, is }; yoksa null. farklar: GT.fark.bul sonucu. Kişinin yetkisi değişiklikten ÖNCEKİ tanımlara göre
      okunur: kimse kendine yetki yazıp aynı anda kaydedemez */
  Y.denetle = function (anaMi, once, data, farklar) {
    if (once === undefined || !farklar.length) return null;
    if (!anaMi) return bak(false, once, data, farklar);
    const A = GT.S.ana, yeni = A.kullanicilar; A.kullanicilar = once.kullanicilar;
    try { return bak(true, once, data, farklar); } finally { if (yeni === undefined) delete A.kullanicilar; else A.kullanicilar = yeni; }
  };
  function bak(anaMi, once, data, farklar) {
    if (Y.yetkiliMi()) return null;
    const ben = GT.app.kullaniciAdi(), al = new Map();
    for (const f of farklar) { const k = f.yol[0]; if (!al.has(k)) al.set(k, []); al.get(k).push(f); }
    for (const [k, tumu] of al) {
      let fl = tumu;
      if (fl.some(kunyeAlani)) { if (!Y.var('kunye', 'd')) return { id: 'kunye', is: 'd' }; fl = fl.filter((f) => !kunyeAlani(f) && !(f.yol.length === 3 && f.yol[2] === 'cari')); if (!fl.length) continue; }
      const b = ALAN[anaMi ? 'ana' : 'donem'][k]; if (b === null) continue;
      if (k === 'kullanicilar') { if (fl.every((f) => f.yol.length === 3 && f.yol[1].k === 'ad:' + ben && f.yol[2] === 'pin')) continue; return { id: 'kullanicilar', is: 'd' }; } // herkes yalnız kendi PIN'ini değiştirir
      if (b === undefined) return { id: k, is: 'd' };
      const l = [].concat(b);
      for (const i of isler(fl, once[k], data[k])) {
        if (l.some((x) => { const [id, sabit] = x.split(':'); return sabit ? Y.var(id, sabit) : i === '*' ? birVar(id, 'eds') : Y.var(id, HEP[id].is.includes(i) ? i : 'd'); })) continue;
        return { id: l[0].split(':')[0], is: HEP[l[0].split(':')[0]].is.includes(i) ? i : 'd' };
      }
    }
    return null;
  }

  /** Yetki listesine yazılmamış sayfa, Ayarlar başlığı, Veri kutusu ve veri alanı (her sürümde boş olmalı) */
  Y.eksik = function () {
    const l = [], app = GT.app, K = GT.kabuk;
    for (const m of app.MENU) if (!HEP[m.ad] && !SAYFA[m.ad] && m.ad !== 'ev') l.push('sayfa: ' + m.ad);
    for (const b of K.SIRA) if (!HEP[b]) l.push('sekme: ' + b);
    for (const id of K.ayarBasliklari()) if (!HEP[id] && id !== 'giris') l.push('ayar: ' + id);
    if (app.sonAy() && GT.S.ana) for (const s of GT.yeni.setler(app.sonAy())) if (!HEP[Y.KUTU[s.id]]) l.push('veri kutusu: ' + s.id);
    const atla = new Set(['_degisim', 'kayitlar', 'girisler', 'botasKayitli']);
    for (const k of Object.keys(GT.S.ana || {})) if (!atla.has(k) && ALAN.ana[k] === undefined) l.push('tanım alanı: ' + k);
    for (const d of Object.values(GT.S.donem)) for (const k of Object.keys(d || {})) if (!atla.has(k) && ALAN.donem[k] === undefined && !l.includes('dönem alanı: ' + k)) l.push('dönem alanı: ' + k);
    return l;
  };
  Y.ALAN = ALAN;
})();
