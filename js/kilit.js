/* Gaz Takip Programı - ana kilit ve Çıkış (v60, kullanıcı istedi)
   Sağ üstteki tek kilit bütün sayfalardaki veri girişini kapatır; program her açılışta kilitli gelir. Çıkış: açık kalan her yeri kilitler,
   kaydedilmemiş iş varsa sorar, gönderilecek değişiklik varsa GitHub'a gitmesini bekler ve pencereyi kapatır.
   Durum app.js'tedir (app.anaKilitli). Giriş alanları HTML'de app.girisOz() ile işaretlenir (data-yaz); kilitliyken buradaki dinleyiciler
   onlara dokunulmasını durdurur ve kilidin yerini gösterir. Kayıt katmanı da (store.degisti) ayrıca denetler. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, app = GT.app;
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------------- kilitliyken uyarı ----------------
  let sonYazi = '', sonAn = 0;
  /** "Program kilitli" yazısı ve sağ üstteki düğmenin kısa süre parlaması. Üst üste tıklanınca yazı yinelenmez */
  app.kilitUyar = function (neden = 'Değiştirmek için') {
    if (app.izleme()) { // v76: ekran Ayarlar'dan açılmadı
      if (Date.now() - sonAn > 3000) u.toast('Bu ekran yalnız gösterir. Veri girmek için üstteki “Ayarlar’dan gir” düğmesine basın.', 'uyari');
      sonAn = Date.now(); return;
    }
    const b = u.$('#anaKilit');
    if (b) { b.classList.remove('bak'); void b.offsetWidth; b.classList.add('bak'); setTimeout(() => b.classList.remove('bak'), 1800); }
    if (neden === sonYazi && Date.now() - sonAn < 3000) return;
    sonYazi = neden; sonAn = Date.now();
    u.toast(`Program kilitli. ${neden} sağ üstteki kilidi açın.`, 'uyari');
  };
  /** Ana kilit açıksa true; kapalıysa uyarır ve false döner. Veri değiştiren her işlemin ilk satırı */
  app.anaKontrol = function (neden) { if (!app.anaKilitli()) return true; app.kilitUyar(neden); return false; };

  // data-yaz işaretli alanlar (kap da olabilir: içindeki bütün düğme ve kutular)
  const ALAN = 'button, a, input, select, textarea, label, summary, [role="button"]';
  const SECMELI = 'select, input[type]:not([type="text"]):not([type="search"]):not([type="password"])';
  function kapali(e) {
    const t = e.target; if (!t || !t.closest || !app.anaKilitli()) return false;
    const k = t.closest('[data-yaz]'); return !!k && (k.matches(ALAN) || !!t.closest(ALAN));
  }
  const durdur = (e) => { if (!kapali(e)) return; e.preventDefault(); e.stopImmediatePropagation(); app.kilitUyar(); };
  for (const ev of ['click', 'dblclick', 'beforeinput', 'paste', 'cut', 'drop']) window.addEventListener(ev, durdur, true);
  window.addEventListener('mousedown', (e) => { if (e.target.closest && e.target.closest(SECMELI)) durdur(e); }, true);
  window.addEventListener('keydown', (e) => {
    if (!e.target.closest || !e.target.closest(SECMELI) || e.ctrlKey || e.metaKey || e.altKey || ['Tab', 'Shift', 'Escape'].includes(e.key)) return;
    durdur(e);
  }, true);
  // başka yoldan (ör. yardımcı araç) değişen kutu: kayda gitmez, sayfa eski hâliyle yeniden çizilir
  window.addEventListener('change', (e) => { if (!kapali(e)) return; e.stopImmediatePropagation(); app.kilitUyar(); app.ciz(); }, true);

  // ---------------- düğme ----------------
  app.kilitGoster = function () {
    const b = u.$('#anaKilit'); if (!b) return;
    const kl = app.progKilitli();
    document.documentElement.classList.toggle('ana-kilitli', kl);
    b.classList.toggle('gizli', app.salt || GT.store.bosMu());
    if (b.dataset.k === String(kl)) return;
    b.dataset.k = String(kl);
    b.querySelector('.ik').innerHTML = GT.simge(kl ? 'kilit' : 'acik');
    b.querySelector('.metin').textContent = kl ? 'Kilitli' : 'Açık';
    b.classList.toggle('acik', !kl);
    b.setAttribute('aria-pressed', String(kl));
    b.setAttribute('aria-label', kl ? 'Program kilitli. Program kilidini açar' : 'Program açık. Program kilidini kapatır');
    // v62 (kullanıcı istedi): üzerine gelince ne yaptığını yazan balon. Önce bu açılır, sonra sayfaların kendi kilitleri
    b.removeAttribute('title');
    let bl = b.querySelector('.ak-balon');
    if (!bl) { bl = u.el('<span class="ak-balon" role="tooltip" id="akBalon"></span>'); b.append(bl); b.setAttribute('aria-describedby', 'akBalon'); }
    bl.innerHTML = kl ? '<b>Program Kilidini Açar</b>Açılınca Ayarlar’dan boş veri girilebilir. Dolu veri yine kilitlidir.'
      : '<b>Program Kilidini Kapatır</b>Bütün sayfalarda veri girişi kapanır; açık kalan sayfa ve ay kilitleri de kilitlenir.';
  };

  // ---------------- kilitle / aç ----------------
  const odakBirak = () => { const o = document.activeElement; if (o && o !== document.body && o.blur) o.blur(); }; // yazılmakta olan kutu önce kaydedilir
  /** Kaydedilmemiş işler: [{ ad, kaydet() → true/false, geriAl() → true/false }] (Botaş adımları, TÜFE'de yarım kalan satırlar) */
  const yarimIsler = () => [GT.botasTaslak, GT.tufeTaslak, GT.fiyatTaslak].flatMap((x) => (x && x.liste ? x.liste() : []));
  /** Ana kilidin altındaki kilitler: açılan geçmiş aylar, TÜFE sayfası ve ayları, ana sayfa ve Ödemeler düzeni.
      Botaş'ta şirketlerin ve Kapanış'ta kutucuk yapısının kilidi veriyle saklanan ayrı işaretlerdir; onlara dokunulmaz */
  app.altKilitler = function () {
    for (const ay of [...app.acik]) { app.acik.delete(ay); GT.store.kayitNotu(ay === 'ana' ? GT.store.ANA : GT.store.donemYolu(ay), '🔒 Tekrar kilitlendi'); }
    if (GT.tufeTaslak) GT.tufeTaslak.kilitle();
    if (GT.fiyatTaslak) GT.fiyatTaslak.kilitle(); // v62: Fiyatlar sayfa kilidi
    if (GT.kutuDuzen && GT.kutuDuzen.hepsiniKilitle) GT.kutuDuzen.hepsiniKilitle();
  };
  /** Bütün girişi kapatır → kilitlendiyse true, vazgeçildiyse false. cikis: program ya da oturum kapanıyor */
  app.anaKilitle = async function ({ cikis = false, kaydet = false } = {}) {
    if (app.salt || GT.store.bosMu()) return true;
    if (!app.progKilitli()) {
      odakBirak();
      const l = yarimIsler();
      if (l.length) {
        const c = kaydet ? 'kaydet' : await u.modal({
          geri: false, baslik: 'Kaydedilmemiş değişiklik',
          icerik: `<p>Kilitlemeden önce şu değişiklikler için karar verin:</p><ul class="kl-yarim">${l.map((x) => `<li>${u.esc(x.ad)}</li>`).join('')}</ul>`,
          butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Değişiklikleri geri al', deger: 'geri' }, { yazi: cikis ? 'Kaydet ve çık' : 'Kaydet ve kilitle', tip: 'ana', deger: 'kaydet' }],
        });
        if (!c) return false;
        for (const x of l) if (!(await (c === 'kaydet' ? x.kaydet() : x.geriAl()))) return false;
      }
    }
    app.anaKilitYaz(true);
    app.yeniBitir();
    app.altKilitler();
    if (!cikis) { app.ciz(); u.toast('Program kilitlendi: bütün sayfalarda veri girişi kapalı', 'ok'); }
    return true;
  };
  app.anaKilitAc = function () {
    app.anaKilitYaz(false); app.ciz();
    u.toast('Program açık. Veri Ayarlar › Aylık veri girişi’nden girilir; dolu veri kilitli kalır.', 'ok');
  };

  // ---------------- Çıkış ----------------
  let cikiyor = false;
  /** Ekranı kaplayan kısa bilgi: perde.yaz(başlık, yazı, [[düğme, iş, ana mı]]) */
  function perdeAc() {
    const p = u.el('<div class="cik-perde" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="cikBas"><div class="cik-ic"><span class="ik"></span><h2 id="cikBas"></h2><p aria-live="polite"></p><div class="cik-dg"></div></div></div>');
    p.querySelector('.ik').innerHTML = GT.ikon('kilit');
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
      if (document.querySelector('.modal-arka')) { son = Date.now(); continue; } // senkron bir şey soruyor: cevabı beklenir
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
      p.yaz('Program kapanıyor', 'Bütün giriş alanları kilitlendi.');
      window.close();
      await bekle(600); // kapanan pencerede buraya gelinmez
      p.yaz('Program kilitlendi', 'Tarayıcı bu pencereyi kendisi kapatmıyor; pencereyi siz kapatabilirsiniz.', [['Programa dön', don, true]]);
    };
    try {
      if (!(await app.anaKilitle({ cikis: true }))) { cikiyor = false; return; }
      p = perdeAc(); p.yaz('Program kapanıyor', 'Bütün giriş alanları kilitlendi.');
      await GT.store.yazilsin();
      const r = await gonder(p);
      if (r === 'vazgec') { don(); return; }
      if (r === 'hata') { p.yaz('Değişiklikler gönderilemedi', 'Bu bilgisayarda kayıtlı duruyorlar; program bir daha açılınca GitHub\'a gönderilir.', [['Çık', kapat, true], ['Programa dön', don]]); return; }
      await kapat();
    } catch (e) { console.error(e); don(); u.toast('Çıkış yapılamadı: ' + e.message, 'hata'); }
  };

  // v64 (kullanıcı istedi): program kilidi açıkken pencere kapatılırsa (ya da sayfa yenilenirse) tarayıcı önce sorar. Sorunun yazısını
  // tarayıcı belirler ("Bu siteden ayrılınsın mı?"), program değiştiremez. Kilitli programda, telefonda ve Çıkış düğmesiyle kapanırken sorulmaz.
  window.addEventListener('beforeunload', (e) => {
    if (app.kapaniyor || app.salt || app.progKilitli()) return;
    e.preventDefault();
    e.returnValue = '';
  });

  document.addEventListener('DOMContentLoaded', () => {
    u.$('#anaKilit').onclick = () => { if (app.progKilitli()) app.anaKilitAc(); else app.anaKilitle(); };
    u.$('#cik').onclick = () => app.programCik();
  });
})();
