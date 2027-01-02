/* Gaz Takip Programı - Tam ünvanlar ve muhasebe hesap adları (v83, kullanıcı istedi). Şirket içi bilgidir: programın kodunda değil, yalnız bu
   bilgisayardaki veri/tanim-ek.js dosyasında durur. Programa bir kez, yalnız boş alanlara yazılır; sonra Ayarlar'dan değiştirilir ve öteki
   tanımlarla birlikte özel veri deposuna gider.
   Aynı dosyadaki 'duzelt' listesi (v84), yazılmış bir değeri değiştirir: alanda eski değer duruyorsa yenisi bir kez yazılır.
   'kunye' (v85): şirket ve tedarikçilerin detay künyeleri (js/views/kunye.js); kendi sürümüyle bir kez, yalnız boş alanlara yazılır. */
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
    const a = GT.S.ana; if (!a || GT.app.telSalt || !GT.tarife.yerel()) return false;
    const v = await oku(), dz = !!v && !!v.duzelt && a.tanimDuzelt !== v.duzeltSurum, kn = !!v && !!v.kunye && a.tanimKunye !== v.kunyeSurum; if (!v || (a.tanimEk === v.surum && !dz && !kn)) return false;
    if (dz) { duzelt(a, v.duzelt); a.tanimDuzelt = v.duzeltSurum; }
    if (a.tanimEk !== v.surum) doldur(a, v);
    if (kn) { kunye(a, v.kunye); a.tanimKunye = v.kunyeSurum; }
    GT.store.serbestIslem(() => GT.store.anaDegisti());
    return true;
  };
  function duzelt(a, l) {
    for (const x of l) for (const r of a[x.tablo] || []) if (Object.keys(x.kosul).every((k) => r[k] === x.kosul[k]) && String(r[x.alan] || '').trim() === x.eski) r[x.alan] = x.yeni;
  }
  function kunye(a, v) {
    const yaz = (r, e) => { if (e) for (const k of Object.keys(e)) if (bos(r[k])) r[k] = e[k]; };
    for (const s of a.sirketler) yaz(s, v.sirket[s.sk]);
    for (const t of a.tedarikciler) yaz(t, v.tedarikci[t.ad]);
  }
  function doldur(a, v) {
    for (const s of a.sirketler) if (bos(s.unvan) && v.unvan[s.sk]) s.unvan = v.unvan[s.sk];
    for (const t of a.tedarikciler) { const e = v.tedarikci[t.ad]; if (e) for (const k of Object.keys(e)) if (bos(t[k])) t[k] = e[k]; }
    for (const [k, ad] of Object.entries(v.hesap)) if (bos(a.hesapAd[k])) a.hesapAd[k] = ad;
    a.tanimEk = v.surum;
  }
})();
