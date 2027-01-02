/* Gaz Takip Programı - Tam ünvanlar ve muhasebe hesap adları (v83, kullanıcı istedi). Şirket içi bilgidir: programın kodunda değil, yalnız bu
   bilgisayardaki veri/tanim-ek.js dosyasında durur. Programa bir kez, yalnız boş alanlara yazılır; sonra Ayarlar'dan değiştirilir ve öteki
   tanımlarla birlikte özel veri deposuna gider. */
(function () {
  'use strict';
  const GT = window.GT, bos = (v) => !String(v === undefined || v === null ? '' : v).trim();
  const oku = () => new Promise((coz) => {
    const s = document.createElement('script');
    const bitti = () => { s.remove(); const v = window.GT_TANIMEK; delete window.GT_TANIMEK; coz(v || null); };
    s.onload = bitti; s.onerror = bitti; s.src = '../veri/tanim-ek.js?t=' + Date.now(); document.head.appendChild(s);
  });
  /** Yazıldıysa true. Aynı sürüm ikinci kez yazılmaz: sonradan silinen bir ünvan geri gelmez */
  GT.tanimEkOku = async function () {
    const a = GT.S.ana; if (!a || GT.app.salt || !GT.tarife.yerel()) return false;
    const v = await oku(); if (!v || a.tanimEk === v.surum) return false;
    for (const s of a.sirketler) if (bos(s.unvan) && v.unvan[s.sk]) s.unvan = v.unvan[s.sk];
    for (const t of a.tedarikciler) { const e = v.tedarikci[t.ad]; if (e) for (const k of Object.keys(e)) if (bos(t[k])) t[k] = e[k]; }
    for (const [k, ad] of Object.entries(v.hesap)) if (bos(a.hesapAd[k])) a.hesapAd[k] = ad;
    a.tanimEk = v.surum;
    GT.store.serbestIslem(() => GT.store.anaDegisti());
    return true;
  };
})();
