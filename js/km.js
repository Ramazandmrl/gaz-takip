/* Gaz Takip Programı - Kar merkezi adları (v50, kullanıcı istedi: SAP'deki adlar programda tablo olarak dursun)
   Liste SAP'den okundu (veri/kar-merkezleri.js, yalnız bu bilgisayarda). Tanımlar › Kar merkezleri'nde değiştirilirse
   değişmiş liste tanımların içine (ana.karMerkezleri) kaydedilir ve o geçerli olur.
   Satır: { kod, ad, sirket: şirket kodu, il, sap: SAP'deki kısa metin } */
(function () {
  'use strict';
  const GT = window.GT, K = (GT.km = {});
  let liste = null, ek = null, okundu = '', bekleyen = null, sozluk = null, sozlukKay = null;
  /** Dosya bir kez okunur. Yoksa (telefon, internet sitesi) false döner; kaydedilmiş liste varsa o kullanılır */
  K.getir = function () {
    if (liste) return Promise.resolve(true);
    if (!GT.tarife.yerel()) return Promise.resolve(false);
    if (bekleyen) return bekleyen;
    bekleyen = new Promise((coz) => {
      const s = document.createElement('script');
      const bitti = () => {
        s.remove();
        const v = window.GT_KM; delete window.GT_KM;
        if (v && Array.isArray(v.liste)) { okundu = v.okundu || ''; ek = v; liste = v.liste.map(([kod, sap, ad, sirket, il]) => ({ kod: String(kod), ad, sirket: sirket || '', il: il || '', sap })); }
        bekleyen = null; coz(!!liste);
      };
      s.onload = bitti; s.onerror = bitti;
      s.src = '../veri/kar-merkezleri.js?t=' + Date.now();
      document.head.appendChild(s);
    });
    return bekleyen;
  };
  K.kayitli = () => !!(GT.S.ana && Array.isArray(GT.S.ana.karMerkezleri));
  K.liste = () => (K.kayitli() ? GT.S.ana.karMerkezleri : liste || []);
  K.okundu = () => okundu;
  /** Satış verisinin eşleştirme bilgisi: { eskiAd, ilk, merkez, kural, eskiTl, hesap } (veri/_kaynak-satis/uret.js yazar); telefonda null */
  K.eslesme = () => (ek && ek.kural ? ek : null);
  /** Tanımlar sayfası ilk değişiklikte çağırır: liste tanımların içine alınır */
  K.sakla = (l) => { if (!K.kayitli()) GT.S.ana.karMerkezleri = l; sozluk = null; GT.store.anaDegisti(); };
  K.sapDon = () => { delete GT.S.ana.karMerkezleri; sozluk = null; liste = null; GT.store.serbestIslem(() => GT.store.anaDegisti()); return K.getir(); };
  /** Kod → ad ('' = adı yok) */
  K.ad = function (kod) {
    const l = K.liste();
    if (!sozluk || sozlukKay !== l) { sozluk = new Map(l.map((x) => [String(x.kod), x.ad])); sozlukKay = l; }
    return sozluk.get(String(kod)) || '';
  };
  K.yenile = () => { sozluk = null; };
  /** Bir şirketin kar merkezi adları (il verilirse o ildekiler) */
  K.sirketin = (kod, il) => K.liste().filter((x) => String(x.sirket) === String(kod) && (!il || x.il === il)).map((x) => x.ad);
})();
