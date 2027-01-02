/* Gaz Takip Programı - Çıkış (v60) ve kaydedilmemiş işler
   v83 (kullanıcı istedi: "programdaki tüm kilit yapısını kaldır"): programda kilit yoktur. Bu dosya yalnız şunları yapar:
   - Çıkış: kaydedilmemiş iş varsa sorar, gönderilecek değişiklik varsa GitHub'a gitmesini bekler ve pencereyi kapatır.
   - Kaydedilmemiş iş varken pencere kapatılırsa tarayıcı önce sorar.
   Kaydedilmemiş iş: 💾 Kaydet'e basılmamış Botaş adımları, TÜFE satırları, Botaş birim fiyatları ve Ayarlar listeleri. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, app = GT.app;
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

  /** Kaydedilmemiş işler: [{ ad, kaydet() → true/false, geriAl() → true/false }] */
  app.yarimIsler = () => [GT.botasTaslak, GT.tufeTaslak, GT.fiyatTaslak, GT.tanimTaslak].flatMap((x) => (x && x.liste ? x.liste() : []));
  /** Kaydedilmemiş iş varsa sorar → devam edilebilirse true, vazgeçildiyse false. cikis: program kapanıyor */
  app.yarimSor = async function ({ cikis = false } = {}) {
    if (app.telSalt || GT.store.bosMu()) return true;
    const o = document.activeElement; if (o && o !== document.body && o.blur) o.blur(); // yazılmakta olan kutu önce kaydedilir
    const l = app.yarimIsler();
    if (!l.length) return true;
    const c = await u.modal({
      geri: false, baslik: 'Kaydedilmemiş değişiklik',
      icerik: `<p>Şu değişiklikler için karar verin:</p><ul class="kl-yarim">${l.map((x) => `<li>${u.esc(x.ad)}</li>`).join('')}</ul>`,
      butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Değişiklikleri geri al', deger: 'geri' }, { yazi: cikis ? 'Kaydet ve çık' : 'Kaydet', tip: 'ana', deger: 'kaydet' }],
    });
    if (!c) return false;
    for (const x of l) if (!(await (c === 'kaydet' ? x.kaydet() : x.geriAl()))) return false;
    return true;
  };

  // ---------------- Çıkış ----------------
  let cikiyor = false;
  /** Ekranı kaplayan kısa bilgi: perde.yaz(başlık, yazı, [[düğme, iş, ana mı]]) */
  function perdeAc() {
    const p = u.el('<div class="cik-perde" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="cikBas"><div class="cik-ic"><span class="ik"></span><h2 id="cikBas"></h2><p aria-live="polite"></p><div class="cik-dg"></div></div></div>');
    p.querySelector('.ik').innerHTML = GT.ikon('cikis');
    document.body.append(p);
    p.yaz = (bas, yazi, dgler = []) => {
      p.querySelector('h2').textContent = bas; p.querySelector('p').textContent = yazi;
      const d = p.querySelector('.cik-dg'); d.innerHTML = '';
      dgler.forEach(([y, is, ana]) => { const b = u.el(`<button type="button" class="btn${ana ? ' ana' : ''}">${u.esc(y)}</button>`); b.onclick = is; d.append(b); });
      (d.querySelector('.ana') || p).focus(); // beklerken yanlışlıkla Enter'a basmak bir şey seçmesin
    };
    return p;
  }
  /** Gönderilmemiş değişiklikleri GitHub'a yollar → 'tamam' | 'cik' (beklemeden) | 'vazgec' | 'hata' */
  async function gonder(p) {
    const S = GT.store;
    if (!GT.gh.ayarli() || !S.kirliSayisi()) return 'tamam';
    if (!navigator.onLine) return 'hata';
    let karar = null, son = Date.now();
    p.yaz('Değişiklikler gönderiliyor', 'GitHub\'a kaydedilince program kapanacak.', [['Beklemeden çık', () => { karar = 'cik'; }], ['Vazgeç', () => { karar = 'vazgec'; }]]);
    GT.sync.calistir(true);
    while (!karar) {
      await bekle(150);
      if (u.pencereler().length) { son = Date.now(); continue; } // senkron bir şey soruyor: cevabı beklenir
      if (GT.sync.calisiyor) { if (Date.now() - son > 45000) return 'hata'; continue; }
      if (!S.kirliSayisi()) return 'tamam';
      if (['hata', 'cevrimdisi'].includes(GT.sync.durum) || Date.now() - son > 20000) return 'hata';
    }
    return karar;
  }
  app.programCik = async function () {
    if (cikiyor) return;
    cikiyor = true;
    let p = null;
    const don = () => { cikiyor = false; app.kapaniyor = false; if (p) p.remove(); app.ciz(); };
    const kapat = async () => {
      app.kapaniyor = true; // github.js: "gönderilmemiş değişiklik var" uyarısı çıkmasın, karar verildi
      p.yaz('Program kapanıyor', 'Değişiklikler kaydedildi.');
      window.close();
      await bekle(600); // kapanan pencerede buraya gelinmez
      p.yaz('Kaydedildi', 'Tarayıcı bu pencereyi kendisi kapatmıyor; pencereyi siz kapatabilirsiniz.', [['Programa dön', don, true]]);
    };
    try {
      if (!(await app.yarimSor({ cikis: true }))) { cikiyor = false; return; }
      p = perdeAc(); p.yaz('Program kapanıyor', 'Değişiklikler kaydediliyor.');
      await GT.store.yazilsin();
      const r = await gonder(p);
      if (r === 'vazgec') { don(); return; }
      if (r === 'hata') { p.yaz('Değişiklikler gönderilemedi', 'Bu bilgisayarda kayıtlı duruyorlar; program bir daha açılınca GitHub\'a gönderilir.', [['Çık', kapat, true], ['Programa dön', don]]); return; }
      await kapat();
    } catch (e) { console.error(e); don(); u.toast('Çıkış yapılamadı: ' + e.message, 'hata'); }
  };

  // v64 (kullanıcı istedi), v83'te kilit yerine kaydedilmemiş işe bağlandı: 💾 Kaydet'e basılmadan pencere kapatılırsa (ya da sayfa yenilenirse)
  // tarayıcı önce sorar. Sorunun yazısını tarayıcı belirler ("Bu siteden ayrılınsın mı?"). Telefonda ve Çıkış düğmesiyle kapanırken sorulmaz.
  window.addEventListener('beforeunload', (e) => {
    if (app.kapaniyor || app.telSalt || GT.store.bosMu() || !app.yarimIsler().length) return;
    e.preventDefault();
    e.returnValue = '';
  });

  document.addEventListener('DOMContentLoaded', () => { u.$('#cik').onclick = () => app.programCik(); });
})();
