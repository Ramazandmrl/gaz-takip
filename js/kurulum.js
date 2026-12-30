/* Telefona kurulum: programı "Ana ekrana ekle" ile uygulama gibi kurma yardımı.
   iPhone'da ana ekrandaki uygulama Safari'den AYRI depolama kullanır (Apple'ın tasarımı): Safari'de kurulan
   GitHub bağlantısı oraya geçmez. Bu yüzden bağlantı pano ile taşınır:
   Safari'de "📋 Bağlantıyı kopyala" → ana ekrandaki uygulamada "📋 Panodan bağlan".
   Android'de (Chrome, Edge, Samsung İnternet) depolama ortaktır; mümkünse tek dokunuşla yükleme penceresi açılır. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const mobil = ios || android;
  const GIZLE = 'gt.kurulumGizle';
  /** Ana ekrandan (uygulama olarak) mı açıldı? */
  const yuklu = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  // Android/Chrome: tarayıcının kendi "yükle" penceresini sonra açabilmek için saklanır
  let istem = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); istem = e; GT.emit('kurulumHazir'); });
  window.addEventListener('appinstalled', () => { istem = null; u.toast('Gaz Takip ana ekrana eklendi', 'ok'); });

  const SVG_PAYLAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/></svg>';
  const SVG_EKLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
  // ekran düğmesi görünümü; ek ("'ye" gibi) düğmeden ayrı satıra kaymasın
  const tus = (ic, yazi, ek) => `<span class="tus-sar"><span class="tus">${ic || ''}${yazi ? `<span>${yazi}</span>` : ''}</span>${ek || ''}</span>`;

  /** Metni panoya kopyalar (dokunma anında çağrılmalı). Başarılıysa true. */
  async function kopyala(metin) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(metin); return true; } } catch (e) { /* eski yönteme geç */ }
    const t = document.createElement('textarea');
    t.value = metin; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(t); t.focus(); t.setSelectionRange(0, metin.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    return ok;
  }

  /** Bu cihazdaki bağlantının telefona taşınacak adresi (yoksa null) */
  function baglantiLinki() {
    if (!GT.gh.ayarli()) return null;
    const a = GT.gh.ayar();
    return GT.baglan.link(a, GT.baglan.programAdresi(a));
  }

  /** Ana ekrandaki uygulamada: Safari'de kopyalanan bağlantıyla GitHub'a bağlanır */
  async function panodanBaglan() {
    let metin = '';
    try { metin = await navigator.clipboard.readText(); } catch (e) { metin = ''; }
    const b = GT.baglan.coz(metin);
    if (!b) {
      await u.bilgi('Panoda bağlantı bulunamadı.\n\n1) Bilgisayarda Ayarlar → 📱 Telefona bağla (QR) kodunu iPhone kamerasıyla okutun; program Safari\'de açılır, "Bağlan"a basın.\n2) Açılan "📲 Ana ekrana ekle" penceresinde "📋 Bağlantıyı kopyala"ya basın.\n3) Buraya dönüp yeniden "📋 Panodan bağlan"a basın; çıkan "Yapıştır" balonuna dokunun.', 'Panodan bağlan');
      return false;
    }
    const ok = GT.gh.ayarli() ? await GT.baglan.uygula(b) : await GT.baglan.kur(b);
    if (ok) { try { await navigator.clipboard.writeText(''); } catch (e) { /* pano temizlenemedi */ } }
    GT.app.ciz();
    return ok;
  }

  function iosRehber(kapat) {
    const link = baglantiLinki();
    const chrome = /CriOS/.test(ua);
    const ic = u.el(`<div class="kurulum">
      <p>iPhone'da program <b>Ana Ekrana Ekle</b> ile uygulama gibi kurulur. Bu seçenek menüde değil, <b>Paylaş</b> listesindedir.</p>
      <ol class="adimlar">
        ${link ? `<li><b>Önce bağlantıyı kopyalayın.</b> Ana ekrandaki uygulama Safari'den ayrı çalışır; GitHub bağlantısını oraya bununla taşıyacaksınız.<br><button class="btn ana kopyala">📋 Bağlantıyı kopyala</button></li>` : ''}
        ${chrome
          ? `<li>Adres çubuğunun sağındaki ${tus(SVG_PAYLAS, 'Paylaş')} düğmesine dokunun.</li>`
          : `<li>Adres çubuğunun yanındaki ${tus('', '•••')} düğmesine, sonra ${tus(SVG_PAYLAS, 'Paylaş', "'a")} dokunun. <span class="soluk">(Eski iPhone'larda ${tus(SVG_PAYLAS, '')} ekranın altındadır.)</span></li>`}
        <li>Açılan listede <b>aşağıya inin</b> ve ${tus(SVG_EKLE, 'Ana Ekrana Ekle', "'ye")} dokunun.</li>
        <li><b>Web Uygulaması Olarak Aç</b> açık kalsın; sağ üstteki ${tus('', 'Ekle', "'ye")} dokunun.</li>
        ${link
          ? `<li>Ana ekranda çıkan <b>Gaz Takip</b> simgesine dokunun. Açılan ekranda ${tus('', '📋 Panodan bağlan', "'a")} basın ve çıkan <b>Yapıştır</b> balonuna dokunun. Veriler kendiliğinden iner.</li>`
          : `<li>Ana ekrandaki <b>Gaz Takip</b> simgesiyle açın. Verilerin gelmesi için: bilgisayardaki QR kodunu Safari'de açıp <b>Bağlan</b>'a basın, bu penceredeki <b>📋 Bağlantıyı kopyala</b>'yı kullanın, sonra uygulamada <b>📋 Panodan bağlan</b>'a basın.</li>`}
      </ol>
      ${link ? '<div class="uyari-kutu kirmizi kucuk">Kopyalanan bağlantı GitHub erişim anahtarınızı içerir: başka bir yere yapıştırmayın. Uygulama bağlanınca pano temizlenir.</div>' : ''}
    </div>`);
    const k = ic.querySelector('.kopyala');
    if (k) k.onclick = async () => {
      if (await kopyala(link)) { k.textContent = '✓ Kopyalandı'; k.classList.remove('ana'); u.toast('Bağlantı kopyalandı: şimdi Paylaş → Ana Ekrana Ekle', 'ok'); }
      else u.bilgi('Kopyalanamadı. Ayarlar\'daki "Erişim anahtarı" kutusunu kullanın ya da sayfayı yenileyip yeniden deneyin.', 'Kopyalanamadı');
    };
    void kapat;
    return ic;
  }

  function androidRehber(kapat) {
    const ic = u.el(`<div class="kurulum">
      ${istem ? '<p>Tek dokunuşla yükleyin:</p><p><button class="btn ana yukle">📲 Uygulamayı yükle</button></p><p class="soluk kucuk">Ya da elle:</p>' : ''}
      <ol class="adimlar">
        <li><b>Chrome</b>'da sağ üstteki ${tus('', '⋮')} menüsüne dokunun.</li>
        <li>${tus('', 'Ana ekrana ekle')} ya da ${tus('', 'Uygulamayı yükle', "'ye,")} sonra ${tus('', 'Yükle', "'ye")} dokunun.</li>
        <li>Ana ekranda çıkan <b>Gaz Takip</b> simgesiyle açın. Bağlantı ve veriler kendiliğinden gelir.</li>
      </ol>
      <p class="soluk kucuk">Samsung İnternet'te: alttaki ${tus('', '≡')} menüsü → <b>Sayfayı ekle</b> → <b>Ana ekran</b>.</p>
    </div>`);
    const y = ic.querySelector('.yukle');
    if (y) y.onclick = async () => {
      const e = istem; istem = null;
      try { e.prompt(); await e.userChoice; } catch (er) { /* kullanıcı kapattı */ }
      kapat(true);
    };
    return ic;
  }

  function masaustuRehber(kapat) {
    const ic = u.el(`<div class="kurulum">
      ${istem ? '<p><button class="btn ana yukle">💻 Bu bilgisayara uygulama olarak yükle</button></p>' : ''}
      <p>Telefona kurmak için: <b>Ayarlar → 📱 Telefona bağla (QR)</b> kodunu telefonun kamerasıyla okutun. Program telefonda açılınca bu pencere orada da çıkar ve adımları gösterir.</p>
    </div>`);
    const y = ic.querySelector('.yukle');
    if (y) y.onclick = async () => { const e = istem; istem = null; try { e.prompt(); await e.userChoice; } catch (er) { /* kapattı */ } kapat(true); };
    return ic;
  }

  /** "Ana ekrana ekle" adımlarını gösteren pencere */
  function rehber() {
    if (yuklu()) { u.toast('Program zaten ana ekrandan açılmış', 'ok'); return Promise.resolve(null); }
    const yap = ios ? iosRehber : android ? androidRehber : masaustuRehber;
    let kapatFn = () => {};
    const ic = yap((d) => kapatFn(d));
    return u.modal({ baslik: '📲 Ana ekrana ekle', icerik: ic, butonlar: [{ yazi: 'Tamam', tip: 'ana', deger: true }], acilinca: (c, kapat) => { kapatFn = kapat; } });
  }

  /** Telefonda, tarayıcıda açıkken önerilsin mi? */
  const oner = () => mobil && !yuklu();

  /** Ana sayfanın üstüne "ana ekrana ekleyin" şeridi (telefonda, tarayıcıdayken; ✕ ile gizlenir) */
  function serit(kap) {
    if (!oner() || localStorage.getItem(GIZLE)) return;
    const s = u.el(`<div class="kurulum-serit"><span class="ik">📲</span><div><b>Programı ana ekrana ekleyin</b><span class="soluk">Uygulama gibi tek dokunuşla açılsın${ios ? ' (iPhone: Paylaş → Ana Ekrana Ekle)' : ''}.</span></div>
      <button class="btn ana nasil">${istem && !ios ? 'Yükle' : 'Nasıl?'}</button><button class="ikon-btn gizle" title="Kapat" aria-label="Kapat">${u.simge('kapat')}</button></div>`);
    s.querySelector('.nasil').onclick = () => rehber();
    s.querySelector('.gizle').onclick = () => { localStorage.setItem(GIZLE, '1'); s.remove(); };
    kap.prepend(s);
  }

  /** Karşılama ekranında "Panodan bağlan" seçeneği gösterilsin mi? (iPhone'da ana ekrandan açılmış, bağlı değil) */
  const panoSecenegi = () => ios && yuklu() && !GT.gh.ayarli();

  GT.kurulum = { ios, android, mobil, yuklu, oner, rehber, serit, panodanBaglan, panoSecenegi, kopyala };
})();
