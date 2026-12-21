/* Gaz Takip Programı - uygulama iskeleti: menü, yönlendirme, ay seçimi, senkron göstergesi, yeni ay sihirbazı */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  const u = GT.u;
  GT.sayfalar = {};
  /** Program sürümü (v31, kullanıcı istedi: ana sayfada kaçıncı sürüm olduğu yazsın). Yayınlarken sw.js'teki SURUM
      ('gaz-takip-vNN') ile birlikte artırılır */
  GT.SURUM = 63;

  const MENU = [
    { ad: 'panel', yazi: 'Ana Sayfa', ik: 'izgara', mobil: true },
    { ad: 'odemeler', yazi: 'Ödemeler', ik: 'kart', mobil: true },
    // v49 (kullanıcı istedi): tahakkuk raporlarından satış toplamları; Botaş Alışları'nın hemen üstünde
    { ad: 'satis', yazi: 'Botaş Satışları', kisa: 'Botaş Satışları', ik: 'cubuk', ipucu: 'Tahakkuk raporlarından şirket kodu bazında satış: Sm3, kar merkezi, ana hesap, hesap sınıfı, tarife tipi, 2. Kademe ve Taşıma aboneleri, günlük toplam' },
    { ad: 'botas', yazi: 'Botaş Alışları', kisa: 'Botaş', ik: 'alev', mobil: true },
    { ad: 'cng', yazi: 'LNG / CNG Alışları', kisa: 'LNG / CNG', ik: 'dolum', mobil: true },
    { ad: 'revize', yazi: 'Revize', ik: 'adim' },
    { ad: 'kayit', yazi: 'Kayıt', kisa: 'Kayıt (İcmal)', ik: 'sirala', ipucu: 'İcmal: alış ve maliyet özeti, fatura giriş tablosu' },
    { ad: 'rapor', yazi: 'Rapor & Sunum', ik: 'belge', ipucu: 'Yönetici özeti, aylık ve yıllık değişim, aylık rapor; seçtiğiniz aylardan ya da trendden sunum (PDF)' },
    { ad: 'takip', yazi: 'Kapanış Takip', kisa: 'Kapanış', ik: 'onay', grup: 'takip', ipucu: 'Kapanış takvimi, şirket kutuları ve kutucuklar, sorumluların performans raporu' }, // v29: sayfa (eskiden pencere)
    { ad: 'kontrol', yazi: 'Veri Kontrolü', kisa: 'Veri kontrolü', ik: 'ara', grup: 'takip', popup: true, ipucu: 'Eksik giriş, olağan dışı miktar ve Kayıt ↔ Ödemeler mutabakatı' },
    // Fiyat–Miktar Etkisi menüden kaldırıldı (kullanıcı istedi; sayfa #/analiz adresiyle hâlâ açılır)
    { ad: 'fiyatlar', yazi: 'Fiyatlar', ik: 'cetvel', grup: 'tanim', ipucu: 'Botaş birim fiyatları ve LNG/CNG hizmet birim fiyatları' },
    { ad: 'tufe', yazi: 'TÜFE', ik: 'halka', grup: 'tanim', ipucu: 'TÜFE ve Yİ-ÜFE ayları, yılları ve ayları karşılaştırma, Güncelle, Excel\'den yükleme, TÜFE\'nin kullanıldığı yerler' },
    { ad: 'tanimlar', yazi: 'Tanımlar', ik: 'klasor', grup: 'tanim', ipucu: 'Kullanıcılar, şirketler, tedarikçiler, lokasyonlar ve hesap ayarları' },
    { ad: 'ayarlar', yazi: 'Ayarlar & Yedek', kisa: 'Ayarlar', ik: 'teker', grup: 'alt' },
  ];
  // v58: menü simgeleri hareketli renkli ikonlardır (js/ikon.js); 'ik' ikonun adı. Grup adları yazılmaz (kullanıcı istedi), gruplar arasında
  // yalnız ince bir boşluk kalır; Gece modu, Tema ve Ayarlar en altta yan yana üç ikondur
  const ik = (ad) => GT.ikon.karo(ad);
  /** Eski adresler: İcmal artık "Kayıt" içinde */
  const ESKI_ADRES = { icmal: 'kayit' };

  const app = (GT.app = {
    ay: null,
    yil: null, // "2026" ise ana sayfa yılın tamamını gösterir
    durum: {}, // sayfa bazlı geçici durum (seçili şirket vb.)
    sayfa: 'panel',
    MENU,
    kilit: false, // çizilen sayfa girişe kapalı mı (ana kilit ya da kilitli ay)
    acik: new Set(), // bu oturumda yetkiliyle düzenlemeye açılan geçmiş aylar
  });
  // ---- v37 (kullanıcı istedi): telefonda yalnız görüntüleme, tutarlar milyon TL, sade ve okunaklı yazı ----
  // Telefon = dokunmatik ekran ve kısa kenarı ≤ 600 px (yan çevrilince de telefon sayılır). Deneme için localStorage
  // 'gt.telefon' = '1' (telefon say) / '0' (sayma). Ayarlar'daki "Telefonda düzenlemeye izin ver" ('gt.telDuzen' = '1')
  // işaretliyse telefonda da giriş yapılabilir.
  app.telefon = (() => {
    const z = localStorage.getItem('gt.telefon');
    if (z === '1' || z === '0') return z === '1';
    const dokunmatik = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
    return dokunmatik && Math.min(screen.width || 9999, screen.height || 9999) <= 600;
  })();
  app.salt = app.telefon && localStorage.getItem('gt.telDuzen') !== '1';
  document.documentElement.classList.toggle('tel', app.telefon);
  document.documentElement.classList.toggle('tel-salt', app.salt);

  // ---------------- kullanıcı / giriş / yetki ----------------
  const pinOzet = (ad, pin) => u.sha256('gaz-takip|' + u.trLower(ad) + '|' + String(pin).trim());
  app.kullanicilar = () => ((GT.S.ana && GT.S.ana.kullanicilar) || []).filter((k) => k.aktif !== false);
  app.kullanici = () => { const ad = localStorage.getItem('gt.kullanici'); return app.kullanicilar().find((k) => k.ad === ad) || null; };
  app.kullaniciAdi = () => { const k = app.kullanici(); return k ? k.ad : ''; };
  app.cihaz = () => (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Telefon' : 'Masaüstü');
  app.pinOzet = pinOzet;
  app.pinDogru = (k, pin) => !!k && !!k.pin && k.pin === pinOzet(k.ad, pin);
  /** Sisteme giriş ekranı (kullanıcı tanımlıysa) */
  app.girisEkrani = async function (zorunlu) {
    const liste = app.kullanicilar();
    if (!liste.length) return true;
    const onceki = localStorage.getItem('gt.sonKullanici') || '';
    const ic = u.el(`<div><div class="giris-logo"><img src="icons/icon-192.png" alt=""><div><b>Gaz Takip Programı</b><span class="soluk">Sisteme giriş</span></div></div>
      <div class="form"><label>Kullanıcı<select name="ad">${u.secenekler(liste.map((k) => ({ v: k.ad, y: k.ad + (k.rol === 'yetkili' ? ' (yetkili)' : '') })), onceki)}</select></label>
      <label>PIN<input type="password" name="pin" inputmode="numeric" autocomplete="current-password"></label></div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" name="hatirla" checked> Bu cihazda oturumum açık kalsın</label></div>`);
    const r = await u.modal({
      baslik: 'Sisteme giriş', icerik: ic, kapanabilir: !zorunlu,
      butonlar: [{
        yazi: 'Giriş yap', tip: 'ana',
        dogrula: (c) => {
          const k = liste.find((x) => x.ad === c.querySelector('[name=ad]').value);
          if (!k) return false;
          if (k.pin && !app.pinDogru(k, c.querySelector('[name=pin]').value)) { u.toast('PIN hatalı', 'hata'); c.querySelector('[name=pin]').select(); return false; }
          return true;
        },
        deger: (c) => ({ ad: c.querySelector('[name=ad]').value, hatirla: c.querySelector('[name=hatirla]').checked }),
      }],
      acilinca: (c, kapat) => { c.querySelector('[name=pin]').addEventListener('keydown', (e) => { if (e.key === 'Enter') c.closest('.modal').querySelector('.modal-alt .btn.ana').click(); }); void kapat; },
    });
    if (!r) return false;
    localStorage.setItem('gt.kullanici', r.ad);
    localStorage.setItem('gt.sonKullanici', r.ad);
    if (!r.hatirla) localStorage.setItem('gt.oturumluk', '1'); else localStorage.removeItem('gt.oturumluk');
    sessionStorage.setItem('gt.oturumAcik', '1');
    const a = GT.S.ana;
    if (!Array.isArray(a.girisler)) a.girisler = [];
    a.girisler.unshift({ ad: r.ad, t: new Date().toISOString(), c: app.cihaz() });
    if (a.girisler.length > 100) a.girisler.length = 100;
    GT.store.anaDegisti();
    kullaniciGoster();
    u.toast(`Hoş geldiniz, ${r.ad}`, 'ok');
    return true;
  };
  app.cikis = async function () {
    if (!(await app.anaKilitle({ cikis: true }))) return; // v60: oturum kapanınca program da kilitlenir
    localStorage.removeItem('gt.kullanici');
    app.acik.clear();
    kullaniciGoster();
    await app.girisEkrani(true);
    app.ciz();
  };
  /** Yetkili onayı: kullanıcı tanımlı değilse basit onay, tanımlıysa yetkili kullanıcının PIN'i */
  app.yetkiIste = async function (neden) {
    const yetkililer = app.kullanicilar().filter((k) => k.rol === 'yetkili');
    if (!yetkililer.length) {
      return u.onay(`${neden}?\n\nNot: "Tanımlar › 🔐 Sisteme giriş" bölümünden yetkili kullanıcı ve PIN tanımlarsanız bu işlem için PIN sorulur.`, { baslik: 'Yetkili işlemi', evet: 'Evet, aç' });
    }
    const simdi = app.kullanici();
    const ic = u.el(`<div><p>${u.esc(neden)}? Bu işlem için yetkili kullanıcının PIN'i gerekir.</p><div class="form">
      <label>Yetkili<select name="ad">${u.secenekler(yetkililer.map((k) => k.ad), simdi && simdi.rol === 'yetkili' ? simdi.ad : yetkililer[0].ad)}</select></label>
      <label>PIN<input type="password" name="pin" inputmode="numeric"></label></div></div>`);
    const r = await u.modal({
      baslik: '🔐 Yetkili onayı', icerik: ic,
      butonlar: [{ yazi: 'Vazgeç', deger: null }, {
        yazi: 'Onayla', tip: 'ana',
        dogrula: (c) => { const k = yetkililer.find((x) => x.ad === c.querySelector('[name=ad]').value); if (!app.pinDogru(k, c.querySelector('[name=pin]').value)) { u.toast('PIN hatalı', 'hata'); return false; } return true; },
        deger: (c) => c.querySelector('[name=ad]').value,
      }],
      acilinca: (c) => { c.querySelector('[name=pin]').addEventListener('keydown', (e) => { if (e.key === 'Enter') c.closest('.modal').querySelector('.modal-alt .btn.ana').click(); }); },
    });
    return !!r;
  };
  function kullaniciGoster() {
    const b = u.$('#kullanici');
    if (!b) return;
    const k = app.kullanici();
    b.classList.toggle('gizli', !app.kullanicilar().length);
    b.querySelector('.metin').textContent = k ? k.ad : 'Giriş';
    b.title = k ? `${k.ad}${k.rol === 'yetkili' ? ' (yetkili)' : ''} · çıkış için tıklayın` : 'Sisteme giriş';
  }

  // ---------------- ana kilit ----------------
  /** v60 (kullanıcı istedi): sağ üstteki tek kilit bütün sayfalardaki veri girişini kapatır. Program her açılışta kilitli gelir; açılınca
      pencere kapanana kadar açık kalır (sayfa yenilense de). Ay, TÜFE, Kapanış ve Botaş kilitleri bunun altında kendi işini yapar.
      Düğme, Çıkış ve girişi durduran kısım js/kilit.js içindedir */
  const ANA_KILIT = 'gt.anaKilit';
  app.anaKilitli = () => !app.salt && !GT.store.bosMu() && sessionStorage.getItem(ANA_KILIT) !== '0';
  app.anaKilitYaz = (kapali) => { if (kapali) sessionStorage.removeItem(ANA_KILIT); else sessionStorage.setItem(ANA_KILIT, '0'); };
  /** Giriş alanlarının (düğme, kutucuk, açılır liste, yazı kutusu) HTML'ine eklenir. k: bu alan ayrıca kilitli mi (geçmiş ay gibi) */
  app.girisOz = (k) => (app.anaKilitli() ? ' data-yaz aria-disabled="true"' : k ? ' disabled' : '');
  /** Hazır öğeyi ana kilide bağlar → öğe */
  app.girisBagla = (el, k) => { if (app.anaKilitli()) { el.setAttribute('data-yaz', ''); el.setAttribute('aria-disabled', 'true'); } else if (k) el.disabled = true; return el; };

  // ---------------- ay kilidi ----------------
  /** Cari ay: verideki en son ay. Ondan önceki aylar kilitlidir (yetkili açabilir). */
  app.sonAy = () => { const a = GT.store.aylar(); return a.length ? a[a.length - 1] : u.buAy(); };
  app.ayKilitli = (ay) => !!ay && ay < app.sonAy() && !app.acik.has(ay); // yalnız ayın kendi kilidi
  app.kilitli = (ay) => app.anaKilitli() || app.ayKilitli(ay);
  /** Ödeme / kapanış işaretleri cari ay ile bir önceki ayda serbesttir (ödeme ertesi ay yapılır) */
  app.durumKilitli = (ay) => app.anaKilitli() || (!!ay && ay < u.ayKaydir(app.sonAy(), -1) && !app.acik.has(ay));
  /** Sayfa altı açıklamaların sonuna: " · program kilitli" / " · bu ay kilitli" */
  app.kilitEk = (k) => (!k ? '' : app.anaKilitli() ? ' · program kilitli' : ' · bu ay kilitli');
  /** v54: TÜFE sayfasında uzun kilit şeridi yok; geçmiş ay seçiliyse aynı işi başlıktaki ay adı yazan kilit yapar (sayfanın kilitSimge işareti) */
  const simgeli = () => !!(GT.sayfalar[app.sayfa] || {}).kilitSimge;
  /** Ayın kilidi nerede: "… düğmesine tıklayıp" cümlesi için */
  app.ayKilitYeri = (ay) => (simgeli() ? `sayfa başlığındaki "${u.ayKisa(ay)}" kilidine` : 'üstteki "🔒 Kilitli" düğmesine');
  app.kilitMesaji = (ay) => `🔒 ${ay ? u.ayAd(ay) : 'Bu ay'} kilitli. Değiştirmek için ${app.ayKilitYeri(ay || app.ay)} tıklayıp ayı açın.`;
  app.kilitKontrol = function (ay, durum) {
    if (!app.anaKontrol()) return false;
    const k = durum ? app.durumKilitli(ay) : app.kilitli(ay);
    if (k) u.toast(app.kilitMesaji(ay), 'uyari');
    return !k;
  };
  app.kilitAc = async function (ay) {
    if (!app.anaKontrol(`${u.ayAd(ay)} ayını açmak için önce`)) return false;
    if (!(await app.yetkiIste(`${u.ayAd(ay)} düzenlemeye açılsın mı`))) return false;
    app.acik.add(ay);
    GT.emit('ayAcildi', ay); // v38: Botaş kapanmış ayın hâlini son kaydedilen olarak saklar
    GT.store.kayitNotu(GT.store.donemYolu(ay), `🔓 Düzenlemeye açıldı`);
    u.toast(`${u.ayAd(ay)} düzenlemeye açıldı (🔓 Açık). İşiniz bitince ${simgeli() ? `"${u.ayKisa(ay)}" kilidine` : '"🔓 Açık" düğmesine'} tıklayıp tekrar kilitleyin.`, 'ok');
    app.ciz();
    return true;
  };
  app.kilitle = function (ay) { app.acik.delete(ay); GT.store.kayitNotu(GT.store.donemYolu(ay), '🔒 Tekrar kilitlendi'); app.ciz(); };
  /** store.degisti tarafından çağrılır: izinsiz değişiklikte açıklama döner */
  app.kilitIhlali = function (path, farklar) {
    if (!farklar.length) return null;
    if (app.anaKilitli() && !(path === GT.store.ANA && farklar.every((f) => f.yol[0] === 'sunumlar'))) return 'Program kilitli'; // kayıtlı sunumlar veri girişi değildir
    const m = path.match(/^veri\/donem\/(.+)\.json$/);
    if (m) {
      const ay = m[1];
      if (!app.kilitli(ay)) return null;
      // ödeme / kapanış / not alanları ve revize kayıtlarının ödeme-durum-kod alanları bir önceki ayda da açıktır
      const durumAlani = farklar.every((f) => ['odeme', 'takip', 'takipNot', 'notlar'].includes(f.yol[0]) || (f.yol[0] === 'revize' && f.yol.length === 3 && ['odeme', 'durum', 'kod'].includes(f.yol[2])));
      if (durumAlani && !app.durumKilitli(ay)) return null;
      return `${u.ayAd(ay)} kilitli`;
    }
    if (path === GT.store.ANA) {
      const a = GT.S.ana.ayarlar || {};
      const gec = a.tufeGecikme === undefined ? 2 : a.tufeGecikme;
      for (const f of farklar) {
        if (f.yol[0] !== 'tufe' || !f.yol[1] || typeof f.yol[1] !== 'object') continue;
        const tay = String(f.yol[1].k).replace(/^ay:/, '');
        if (!/^\d{4}-\d{2}$/.test(tay)) continue;
        const etki = u.ayKaydir(tay, gec);
        if (etki >= GT.h.ilkAy() && app.kilitli(etki)) return `${u.ayAd(tay)} TÜFE kaydı (${u.ayAd(etki)} hizmet bedelini etkiler) kilitli`;
      }
      if (a.takipKilit && farklar.some((f) => ['takipSutunlari', 'takipKonu', 'takipKisiler', 'takipAtama'].includes(f.yol[0]))) return 'Kapanış takip konuları ve tanımları kilitli';
    }
    return null;
  };
  /** v36: sayfa kilit şeridine kendi düğmelerini ekleyebilir (örn. Botaş "All data"): s.kilitSeridiEk(ay) → [düğme] */
  function seritEk(d, s, ay) { if (s && s.kilitSeridiEk) for (const b of s.kilitSeridiEk(ay) || []) d.querySelector('.kilit-dugmeler').appendChild(b); }
  // v36 (kullanıcı istedi): kilit düğmesi durumu gösterir — kapalıyken "🔒 Kilitli", tıklanınca açılır ve "🔓 Açık" olur
  function kilitSeridi(kap) {
    const ay = app.ay;
    const s = GT.sayfalar[app.sayfa];
    if (!s || !s.ayBagli || s.kilitSimge || !ay || ay >= app.sonAy() || app.anaKilitli()) return; // ana kilit kapalıyken tek kilit sağ üsttekidir
    if (app.acik.has(ay)) {
      const d = u.el(`<div class="kilit-serit acik"><span class="ik">🔓</span><div><b>${u.ayAd(ay)} düzenlemeye açık</b><span>Cari ay ${u.ayAd(app.sonAy())}. Yaptığınız değişiklikler kim/ne zaman bilgisiyle kaydedilir; geri almak için ↶ düğmesi.</span></div><div class="kilit-dugmeler"><button class="btn kilit-dugme acik" aria-pressed="false" title="Ay düzenlemeye açık. Tekrar kilitlemek için tıklayın"><span aria-hidden="true">🔓</span> Açık</button></div></div>`);
      d.querySelector('.kilit-dugme').onclick = () => app.kilitle(ay);
      seritEk(d, s, ay);
      kap.appendChild(d);
      return;
    }
    const durumAcik = !app.durumKilitli(ay);
    const d = u.el(`<div class="kilit-serit"><span class="ik">🔒</span><div><b>${u.ayAd(ay)} kilitli · yalnızca görüntüleme</b><span>Cari ay ${u.ayAd(app.sonAy())}. Geçmiş aylar yanlışlıkla değişmesin diye kapalıdır${durumAcik ? '; ödeme ve kapanış işaretleri açıktır' : ''}.</span></div><div class="kilit-dugmeler"><button class="btn kilit-dugme" aria-pressed="true" title="Ay kilitli. Düzenlemeye açmak için tıklayın"><span aria-hidden="true">🔒</span> Kilitli</button></div></div>`);
    d.querySelector('.kilit-dugme').onclick = () => app.kilitAc(ay);
    seritEk(d, s, ay);
    kap.appendChild(d);
  }

  // ---------------- ay ----------------
  function aylar() {
    const a = GT.store.aylar();
    if (!a.length) a.push(u.buAy());
    return a;
  }
  /** Açılışta cari (en son veri girilen) ay; yeni açılmış boş ay seçiliyse o korunur. Geçmiş aylarda gezinme açılışa taşınmaz. */
  function varsayilanAy() {
    const kayitli = localStorage.getItem('gt.ay');
    const liste = GT.store.aylar();
    const v = GT.store.veriAylari();
    const cari = v.length ? v[v.length - 1] : liste.length ? liste[liste.length - 1] : u.buAy();
    if (kayitli && liste.includes(kayitli) && kayitli > cari) return kayitli;
    return cari;
  }
  app.ayDegistir = function (ay) {
    if (ay === '__yeni') { app.ayDoldur(); app.yeniAy(); return; }
    app.ay = ay;
    app.yil = null;
    localStorage.setItem('gt.ay', ay);
    app.ayDoldur();
    app.ciz();
  };
  /** Yılın tamamı (yalnız ana sayfa gösterir; başka sayfadaysa ana sayfaya geçer) */
  app.yilSec = function (yil) {
    const v = GT.store.veriAylari().filter((a) => a.slice(0, 4) === String(yil));
    if (!v.length) return;
    app.yil = String(yil);
    app.ay = v[v.length - 1];
    app.ayDoldur();
    const s = GT.sayfalar[app.sayfa];
    if (s && s.yilDestek) app.ciz(); else app.git('panel');
  };
  /** Üstteki takvim düğmesinin yazısı */
  app.ayDoldur = function () {
    const b = u.$('#ayTakvim');
    if (!b) return;
    const ay = app.ay || u.buAy();
    const dar = window.matchMedia && window.matchMedia('(max-width: 480px)').matches;
    b.querySelector('.metin').textContent = app.yil ? `${app.yil} · tüm yıl` : dar ? u.ayKisa(ay) : u.ayAd(ay);
    b.classList.toggle('yil-modu', !!app.yil);
  };
  /** Takvim açılır kutusu: yıl oku + 12 ay ızgarası (ay altında o ayın toplam ödemesi) + yılın tamamı + yeni ay */
  function takvimAc() {
    const btn = u.$('#ayTakvim');
    const acik = document.querySelector('.takvim-pop');
    if (acik) { acik.kapat(); return; }
    const liste = GT.store.aylar();
    const veri = new Set(GT.store.veriAylari());
    const yillar = liste.map((a) => +a.slice(0, 4));
    const yeniAy = u.ayKaydir(app.sonAy(), 1);
    const minY = Math.min(...yillar, +(app.ay || u.buAy()).slice(0, 4)), maxY = Math.max(...yillar, +yeniAy.slice(0, 4));
    let yil = +(app.yil || app.ay || u.buAy()).slice(0, 4);
    const pop = u.el('<div class="takvim-pop" role="dialog" aria-label="Ay veya yıl seç"></div>');
    const toplam = (a) => { try { return GT.h.odemeBotas(a).toplam.J + GT.h.odemeCng(a).toplam.toplam; } catch (e) { return null; } };
    const ciz = () => {
      let h = `<div class="tk-bas"><button class="tk-ok" data-k="-1" ${yil <= minY ? 'disabled' : ''} aria-label="Önceki yıl">‹</button><b>${yil}</b><button class="tk-ok" data-k="1" ${yil >= maxY ? 'disabled' : ''} aria-label="Sonraki yıl">›</button></div><div class="tk-izgara">`;
      for (let m = 1; m <= 12; m++) {
        const a = `${yil}-${String(m).padStart(2, '0')}`;
        const ad = u.AYLAR[m - 1].slice(0, 3);
        if (liste.includes(a)) {
          const t = veri.has(a) ? toplam(a) : null;
          const sec = !app.yil && a === app.ay;
          h += `<button class="tk-ay ${sec ? 'secili' : ''} ${app.yil === String(yil) && veri.has(a) ? 'yilda' : ''} ${a < app.sonAy() ? 'gecmis' : ''}" data-ay="${a}" title="${u.ayAd(a)}${t ? ' · ' + u.fmt(t, 0) + ' TL ödeme' : ''}"><b>${ad}</b><span>${t ? u.fmtKisa(t) : 'boş'}</span></button>`;
        } else if (a === yeniAy) {
          h += `<button class="tk-ay yeni" data-yeni="1" title="${u.ayAd(a)} ayını aç"><b>${ad}</b><span>＋ aç</span></button>`;
        } else h += `<span class="tk-ay bos" aria-hidden="true"><b>${ad}</b></span>`;
      }
      const yilVeri = GT.store.veriAylari().some((a) => a.slice(0, 4) === String(yil));
      h += `</div><div class="tk-alt"><button class="tk-yil ${app.yil === String(yil) ? 'secili' : ''}" data-yil="${yil}" ${yilVeri ? '' : 'disabled'}>📆 ${yil} yılının tamamı</button></div>`;
      pop.innerHTML = h;
    };
    const kapat = () => { pop.remove(); document.removeEventListener('mousedown', disari, true); document.removeEventListener('keydown', tus, true); btn.setAttribute('aria-expanded', 'false'); };
    const disari = (e) => { if (!pop.contains(e.target) && !btn.contains(e.target)) kapat(); };
    const tus = (e) => { if (e.key === 'Escape') { e.stopPropagation(); kapat(); btn.focus(); } };
    pop.kapat = kapat;
    pop.addEventListener('click', (e) => {
      const k = e.target.closest('[data-k]');
      if (k) { yil += Number(k.dataset.k); ciz(); return; }
      const a = e.target.closest('[data-ay]');
      if (a) { kapat(); app.ayDegistir(a.dataset.ay); return; }
      if (e.target.closest('[data-yeni]')) { kapat(); app.yeniAy(); return; }
      const y = e.target.closest('[data-yil]');
      if (y) { kapat(); app.yilSec(y.dataset.yil); }
    });
    ciz();
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect();
    pop.style.top = Math.round(r.bottom + 6) + 'px';
    pop.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 8, r.left + r.width / 2 - pop.offsetWidth / 2))) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    document.addEventListener('mousedown', disari, true);
    document.addEventListener('keydown', tus, true);
    const s = pop.querySelector('.tk-ay.secili, .tk-yil.secili') || pop.querySelector('.tk-ay');
    if (s) s.focus();
  }
  app.takvimAc = takvimAc;

  // ---------------- gece modu (v58) ----------------
  // gt.tema = 'gece' bu cihaza özeldir; sınıfı ve ayarlanabilir tonları js/tema.js koyar, kalan gece renkleri app.css'te html.gece altındadır
  app.gece = () => document.documentElement.classList.contains('gece');
  app.geceYap = function (ac, hemen) {
    if (ac) localStorage.setItem('gt.tema', 'gece'); else localStorage.removeItem('gt.tema');
    const yap = () => {
      document.documentElement.classList.toggle('gece', ac); GT.tema.uygula();
      u.$$('.gece-anahtar').forEach((b) => b.setAttribute('aria-checked', String(ac)));
    };
    if (!hemen && document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(yap); else yap();
  };
  const geceDugme = () => `<button type="button" class="gece-anahtar" role="switch" aria-checked="${app.gece()}" aria-label="Gece modu" title="Gece modu: bütün program koyu görünür; baskı, resim ve Excel açık renkli kalır">${ik('gece')}<span class="ad">Gece modu</span></button>`;
  const temaDugme = () => `<button type="button" class="tema-dugme" aria-label="Tema" title="Tema: menü ve sayfanın koyuluğu, ikinci renk">${ik('renkler')}<span class="ad">Tema</span></button>`;
  /** Menünün dibindeki üç ikon */
  const altUc = () => { const m = MENU.find((x) => x.ad === 'ayarlar'); return `${geceDugme()}${temaDugme()}<a href="#/ayarlar" data-s="ayarlar" aria-label="${u.esc(m.yazi)}" title="${u.esc(m.yazi)}">${ik(m.ik)}<span class="ad">${u.esc(m.kisa)}</span></a>`; };
  document.addEventListener('click', (e) => { if (e.target.closest('.gece-anahtar')) app.geceYap(!app.gece()); else if (e.target.closest('.tema-dugme')) app.temaAc(); });
  /** Tema penceresi: hazır görünüm, menü ve sayfa tonu, ikinci renk. Seçtikçe arkadaki programda görünür ve bu cihazda saklanır */
  app.temaAc = function () {
    const T = GT.tema, ic = u.el(`<div class="tm"><div class="tm-hazir" role="group" aria-label="Görünüm"></div>
      <label class="tm-ton"><b>Menü koyuluğu</b><span class="tm-cek"><i>açık</i><input type="range" min="0" max="100" step="5" data-t="m"><i>koyu</i></span><output></output></label>
      <label class="tm-ton"><b data-sayfa-ad></b><span class="tm-cek"><i data-uc="0"></i><input type="range" min="0" max="100" step="5" data-t="sayfa"><i data-uc="1"></i></span><output></output></label>
      <div class="tm-ton"><b>İkinci renk</b><span class="tm-renk" role="group" aria-label="İkinci renk">${Object.entries(T.RENKLER).map(([k, r]) => `<button type="button" data-r="${k}" style="--r: ${r.d}"><i></i>${r.ad}</button>`).join('')}</span></div>
      <p class="tm-not">Bu cihazda saklanır. Baskı, paylaşılan resim ve Excel hep açık renklidir.</p></div>`);
    const ciz = () => {
      const a = T.oku(), g = T.gece(), h = T.hazirOlan(), s = ic.querySelector('[data-t="sayfa"]'), m = ic.querySelector('[data-t="m"]');
      ic.querySelector('.tm-hazir').innerHTML = T.HAZIR.map((x) => { const v = T.onizleme(x); return `<button type="button" data-h="${x.id}" aria-pressed="${x.id === h}"><span class="tm-on" style="background:${v.dis}"><u style="background:${v.yan}"><s style="background:${v.iki}"></s></u><em style="background:${v.zemin}"><s style="background:${v.iki}"></s><s style="background:${v.kart};border:1px solid ${v.cizgi}"></s></em></span>${x.ad}</button>`; }).join('');
      ic.querySelector('[data-sayfa-ad]').textContent = g ? 'Gece sayfasının koyuluğu' : 'Gündüz sayfasının tonu';
      ic.querySelectorAll('[data-uc]').forEach((x) => { x.textContent = (g ? ['yumuşak', 'koyu'] : ['beyaz', 'gri'])[x.dataset.uc]; });
      m.value = a.m; s.value = g ? a.n : a.z;
      for (const x of [m, s]) T.cubuk(x.dataset.t).forEach((r, i) => x.style.setProperty('--t' + i, r));
      for (const x of [m, s]) x.closest('.tm-ton').querySelector('output').textContent = '%' + x.value;
      ic.querySelectorAll('[data-r]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.r === a.r));
    };
    ic.addEventListener('input', (e) => { const t = e.target.dataset.t; if (!t) return; T.yaz({ [t === 'm' ? 'm' : T.gece() ? 'n' : 'z']: +e.target.value }); ciz(); });
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.r) T.yaz({ r: b.dataset.r });
      else { const h = T.HAZIR.find((x) => x.id === b.dataset.h); T.yaz({ m: h.m }); if (h.gece !== T.gece()) app.geceYap(h.gece, true); }
      const geri = b.dataset.h ? `[data-h="${b.dataset.h}"]` : ''; ciz(); if (geri) ic.querySelector(geri).focus();
    });
    ciz();
    return u.modal({ baslik: 'Tema', icerik: ic, butonlar: [{ yazi: 'Varsayılana dön', dogrula: () => { T.yaz(T.VARSAYILAN); if (T.gece()) app.geceYap(false, true); ciz(); return false; } }, { yazi: 'Tamam', tip: 'ana', deger: true }],
      acilinca: (x) => x.closest('.modal-arka').classList.add('tema-arka') });
  };

  // ---------------- menü ----------------
  function menuCiz() {
    let h = '';
    let grup = '';
    for (const m of MENU.filter((x) => x.grup !== 'alt')) {
      if ((m.grup || '') !== grup) { grup = m.grup || ''; h += '<div class="ara" role="separator"></div>'; }
      h += `<a href="#/${m.ad}" data-s="${m.ad}"${m.ipucu ? ` title="${u.esc(m.ipucu)}"` : ''}>${ik(m.ik)}${u.esc(m.yazi)}</a>`;
    }
    h += `<div class="alt-bilgi">Ödeme planı: ayın <b>18</b>'inde %70, <b>25</b>'inde %30.<br>TÜFE: n-2 ayın değişimi hizmet bedeline uygulanır.</div>`;
    u.$('#yanMenu').innerHTML = `<div class="yan-cam"><div class="yan-ic">${h}</div><div class="yan-alt" role="group" aria-label="Görünüm ve ayarlar">${altUc()}</div></div>`;
    let a = '';
    for (const m of MENU.filter((x) => x.mobil)) a += `<a href="#/${m.ad}" data-s="${m.ad}">${ik(m.ik)}${u.esc(m.kisa || m.yazi)}</a>`;
    a += `<button id="digerMenu">${ik('menu')}Diğer</button>`;
    u.$('#altMenu').innerHTML = a;
    // açılır pencere olarak çalışan menü öğeleri (Kapanış takip)
    document.addEventListener('click', (e) => {
      const l = e.target.closest('a[href^="#/"]');
      if (!l) return;
      const h = l.getAttribute('href'), m = MENU.find((x) => '#/' + x.ad === h);
      if (m && m.popup) { e.preventDefault(); popupAc(m.ad); return; }
      if (!app.tekPencere || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (location.hash !== h) adresYaz(h);
    });
    u.$('#digerMenu').onclick = () => {
      const s = u.el(`<div class="menu-sayfa"><div class="ic">${MENU.filter((x) => !x.mobil && x.grup !== 'alt').map((m) => `<a href="#/${m.ad}">${ik(m.ik)}${u.esc(m.kisa || m.yazi)}</a>`).join('')}<div class="yan-alt" role="group" aria-label="Görünüm ve ayarlar">${altUc()}</div></div></div>`);
      s.addEventListener('click', (e) => { if (!e.target.closest('.gece-anahtar')) s.remove(); });
      document.body.appendChild(s);
    };
  }
  function menuIsaretle() {
    u.$$('#yanMenu a, #altMenu a').forEach((a) => a.classList.toggle('aktif', a.dataset.s === app.sayfa));
    // v45: TÜİK ayın 3'ünde açıkladı ama programa girilmediyse TÜFE'nin yanında hangi ayın beklediği yazar; girilince boşalır
    const tm = u.$('#yanMenu a[data-s="tufe"]');
    if (tm) {
      let e = tm.querySelector('.menu-bekler');
      if (!e) { e = document.createElement('small'); e.className = 'menu-bekler'; tm.appendChild(e); }
      const b = !app.salt && GT.S && GT.S.ana ? GT.endeks.bekleyen()[0] : null, eksik = !!b && GT.endeks.aciklandi(b);
      e.hidden = !eksik;
      e.textContent = eksik ? `${u.ayKisa(b)} girilmedi` : '';
      e.title = eksik ? `${u.ayAd(b)} TÜFE'si açıklandı; TÜFE sayfasında Güncelle'ye basın` : '';
    }
    // seçili sayfa kısa ekranda menünün görünen kısmında kalsın
    const y = u.$('#yanMenu .yan-ic'), a = y && y.querySelector('a.aktif');
    if (a && a.offsetParent) { if (a.offsetTop < y.scrollTop + 16) y.scrollTop = a.offsetTop - 16; else if (a.offsetTop + a.offsetHeight > y.scrollTop + y.clientHeight - 16) y.scrollTop = a.offsetTop + a.offsetHeight - y.clientHeight + 16; }
  }

  // ---------------- çizim ----------------
  app.ciz = function () {
    const kap = u.$('#icerik');
    if (GT.store.bosMu() && app.sayfa !== 'ayarlar') { karsilama(kap); app.kilitGoster(); return; }
    const s = GT.sayfalar[app.sayfa] || GT.sayfalar.panel;
    menuIsaretle();
    const m = MENU.find((x) => x.ad === app.sayfa);
    document.title = (m ? m.yazi + ' · ' : '') + 'Gaz Takip Programı';
    app.kilit = app.anaKilitli() || !!(s.ayBagli && app.ayKilitli(app.ay));
    const kaydir = window.scrollY;
    try {
      kap.innerHTML = '';
      kap.dataset.sayfa = app.sayfa; // sayfaya özel görünüm (örn. ana sayfada küçük tablolar)
      s.ciz(kap, app.ay);
      if (app.sayfa === 'panel') GT.kurulum.serit(kap);
    } catch (e) {
      if (GT.gorunum.vazgec(app.sayfa)) { app.ciz(); return; }
      console.error(e);
      kap.innerHTML = `<div class="uyari-kutu kirmizi"><b>Sayfa çizilirken hata oluştu:</b> ${u.esc(e.message)}</div>`;
    }
    if (kaydir && app._ayniSayfa === app.sayfa) window.scrollTo(0, kaydir);
    // v58: başka sayfaya geçince içerik belirerek gelir (Rade'deki gibi); aynı sayfa yeniden çizilirken yapılmaz
    if (app._ayniSayfa !== app.sayfa) { kap.classList.remove('sayfa-gir'); void kap.offsetWidth; kap.classList.add('sayfa-gir'); }
    app._ayniSayfa = app.sayfa;
    geriGoster();
    gezGoster();
    app.kilitGoster();
    GT.gorunum.goster();
  };
  /** Sayfa başlığı + araç çubuğu (+ kilitli ay şeridi). Araç tanımında kilit:true olan düğme kilitli ayda pasif olur. */
  app.baslik = function (kap, baslik, alt, araclar) {
    const d = u.el(`<div class="sayfa-bas"><div><h2>${u.esc(baslik)}</h2>${alt ? `<div class="alt">${alt}</div>` : ''}</div><div class="araclar"></div></div>`);
    const a = d.querySelector('.araclar');
    (araclar || []).forEach((b) => {
      if (!b) return;
      // v37: telefonda (yalnız görüntüleme) veri değiştiren düğmeler (kilit: true ya da duzen: true) gösterilmez
      if (app.salt && (b.kilit || b.duzen)) return;
      const btn = document.createElement('button');
      btn.className = 'btn ' + (b.tip || '');
      btn.innerHTML = b.html || u.esc(b.yazi);
      if (b.ipucu) btn.title = b.ipucu;
      if ((b.kilit || b.duzen) && app.anaKilitli()) app.girisBagla(btn);
      else if (b.kilit && app.kilit) { btn.disabled = true; btn.title = 'Kilitli ay: önce üstteki "🔒 Kilitli" düğmesine tıklayıp ayı açın'; }
      btn.onclick = b.tik;
      a.appendChild(btn);
    });
    kap.appendChild(d);
    if (!app.salt) kilitSeridi(kap); // telefonda ay kilidi şeridi yok (zaten giriş yapılmaz)
    return d;
  };
  /** Sayfaya git. hedef: sayfanın durumuna yazılacak alanlar (örn. { sekme: 'botas' }), once: çizimden hemen önce çalışır; ikisi de
      sabitlenmiş açılış görünümünün (js/gorunum.js) üstüne yazılır */
  app.git = function (sayfa, hedef, once) {
    if (hedef || once) {
      if (app.sayfa === sayfa) { Object.assign(GT.gorunum.durum(sayfa), hedef); if (once) once(); app.ciz(); return; }
      app._hedef = { sayfa, hedef, once };
    }
    adresYaz('#/' + sayfa);
  };
  /** v60: masaüstü penceresinde (Edge uygulama penceresi) gezilen sayfalar tarayıcı geçmişine eklenmez: pencere, geçmişi birikmişse
      "Çıkış" ile kapanmıyor. Önceki sayfa düğmesi programın kendi listesini kullanır. Telefonda ve tarayıcı sekmesinde geçmiş eskisi gibi tutulur */
  app.tekPencere = !app.telefon && !!window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  function adresYaz(h) { if (app.tekPencere) location.replace(h); else location.hash = h; }
  // v41 (kullanıcı istedi): üst çubukta "Önceki sayfa" ve "Ana sayfa". Gezilen sayfalar burada tutulur: tarayıcının geri düğmesi
  // olmayan yerde (masaüstü penceresi, telefonun ana ekranı, başka programın içi) de çalışır
  const gezilen = [];
  let gezSira = 0; // tarayıcı geçmişindeki her adıma sıra verilir: küçük sıraya dönüldüyse tarayıcının geri düğmesi kullanılmıştır
  const sayfaAdi = (ad) => (MENU.find((x) => x.ad === ad) || { yazi: ad }).yazi;
  function gezGoster() {
    const g = u.$('#sayfaGeri'), e = u.$('#sayfaEv');
    if (!g) return;
    const o = gezilen[gezilen.length - 1];
    g.disabled = !o;
    g.title = o ? 'Önceki sayfa: ' + sayfaAdi(o) : 'Önceki sayfa yok';
    e.disabled = app.sayfa === 'panel' && !app.yil;
    e.title = e.disabled ? 'Ana sayfadasınız' : 'Ana sayfa';
  }
  app.sayfaGeri = function () {
    const o = gezilen.pop();
    if (!o) return;
    app._geriDon = true;
    app.git(o);
  };
  function popupAc(ad) {
    if (ad === 'takip') { app.git('takip'); return; } // v29: Kapanış Takip artık sayfa
    if (ad === 'kontrol' && GT.kontrol) GT.kontrol.ac(app.ay);
  }
  app.popupAc = popupAc;
  function rota() {
    let h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    if (ESKI_ADRES[h]) { h = ESKI_ADRES[h]; history.replaceState(null, '', '#/' + h); }
    const m = MENU.find((x) => x.ad === h);
    if (m && m.popup) {
      history.replaceState(null, '', '#/' + (app.sayfa && app.sayfa !== h ? app.sayfa : 'panel'));
      if (!GT.sayfalar[app.sayfa]) app.sayfa = 'panel';
      app.ciz();
      if (!GT.store.bosMu()) popupAc(h);
      return;
    }
    const onceki = app.sayfa;
    app.sayfa = GT.sayfalar[h] ? h : 'panel';
    const sira = history.state && history.state.gtSira, tarayiciGeri = sira !== undefined && sira !== null && sira < gezSira;
    if (sira) gezSira = sira; else { gezSira++; history.replaceState({ gtSira: gezSira }, ''); }
    if (onceki && onceki !== app.sayfa && !app._geriDon) {
      if (tarayiciGeri) gezilen.pop();
      else { gezilen.push(onceki); if (gezilen.length > 50) gezilen.shift(); }
    }
    // v54: sayfa sabitlenmiş görünümüyle açılır; geri dönülen sayfa bırakıldığı gibi kalır
    if (!app._geriDon && !tarayiciGeri) GT.gorunum.ac(app.sayfa);
    const hd = app._hedef; app._hedef = null;
    if (hd && hd.sayfa === app.sayfa) { if (hd.hedef) Object.assign(GT.gorunum.durum(app.sayfa), hd.hedef); if (hd.once) hd.once(); }
    app._geriDon = false;
    // "tüm yıl" görünümü yalnız destekleyen sayfalarda kalır
    if (app.yil && !GT.sayfalar[app.sayfa].yilDestek) { app.yil = null; app.ayDoldur(); }
    app.ciz();
    window.scrollTo(0, 0);
  }

  // ---------------- geri al / yinele ----------------
  function geriGoster() {
    const g = u.$('#geriAl'), i = u.$('#ileriAl');
    if (!g) return;
    const kl = app.anaKilitli();
    g.disabled = kl || !GT.store.geriSayisi();
    i.disabled = kl || !GT.store.ileriSayisi();
    g.title = kl ? 'Program kilitliyken geri alınmaz' : g.disabled ? 'Geri alınacak işlem yok' : 'Geri al (Ctrl+Z): ' + GT.store.geriAd();
    i.title = kl ? 'Program kilitliyken yinelenmez' : i.disabled ? 'Yinelenecek işlem yok' : 'Yinele (Ctrl+Y): ' + GT.store.ileriAd();
  }
  app.geriAl = function () {
    if (!app.anaKontrol()) return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const ad = GT.store.geriAl();
    if (!ad) { u.toast('Geri alınacak işlem yok'); return; }
    u.toast('↶ Geri alındı: ' + ad, 'ok');
    app.ciz();
  };
  app.ileriAl = function () {
    if (!app.anaKontrol()) return;
    const ad = GT.store.ileriAl();
    if (!ad) { u.toast('Yinelenecek işlem yok'); return; }
    u.toast('↷ Yinelendi: ' + ad, 'ok');
    app.ciz();
  };

  // ---------------- veri yardımcıları ----------------
  const satirAnahtar = (x) => x.satir + '|' + x.kat;
  /** Botaş dönem satırları: tanımlı satırlar + veride olup tanımda olmayanlar. Eksikler yer tutucu (kayda yazılınca eklenir). */
  app.botasSatirlari = function (ay, sirket) {
    const d = GT.store.donem(ay);
    const b = d && d.botas[sirket];
    const mevcut = b && Array.isArray(b.donem) ? b.donem.slice() : [];
    const sonuc = [];
    for (const t of GT.S.ana.botasSatirlari || []) {
      const i = mevcut.findIndex((x) => satirAnahtar(x) === satirAnahtar(t));
      if (i >= 0) { sonuc.push(mevcut[i]); mevcut.splice(i, 1); } else sonuc.push({ satir: t.satir, kat: t.kat, tip: t.tip, s1: null, s2: null, _yer: true });
    }
    return sonuc.concat(mevcut);
  };
  app.botasRevizeSatirlari = function (ay, sirket) {
    const d = GT.store.donem(ay);
    const b = d && d.botas[sirket];
    const mevcut = b && Array.isArray(b.revize) ? b.revize.slice() : [];
    const sonuc = [];
    for (const k of GT.S.ana.revizeKategorileri || []) {
      const i = mevcut.findIndex((x) => x.kat === k);
      if (i >= 0) { sonuc.push(mevcut[i]); mevcut.splice(i, 1); } else sonuc.push({ kat: k, _yer: true });
    }
    return sonuc.concat(mevcut);
  };
  /** Yer tutucu satırı ay verisine ekler */
  app.botasYaz = function (ay, sirket, satir, tur) {
    const d = GT.store.donem(ay, true);
    if (!d.botas[sirket]) d.botas[sirket] = { donem: [], revize: [] };
    const b = d.botas[sirket];
    if (!Array.isArray(b.donem)) b.donem = [];
    if (!Array.isArray(b.revize)) b.revize = [];
    if (satir._yer) {
      delete satir._yer;
      const liste = tur === 'revize' ? b.revize : b.donem;
      if (!liste.includes(satir)) liste.push(satir);
      // sırayı tanımdaki gibi tut
      if (tur === 'revize') b.revize = app.botasRevizeSatirlari(ay, sirket).filter((x) => !x._yer);
      else b.donem = app.botasSatirlari(ay, sirket).filter((x) => !x._yer);
    }
  };
  /** CNG satırları: aktif lokasyonlar (+ veride olan pasifler) için ilgili konunun satırı */
  app.cngSatirlari = function (ay, konu) {
    const d = GT.store.donem(ay);
    const mevcut = d ? d.cng.filter((r) => (r.konu || 'Dönem Ft') === konu) : [];
    const sonuc = [];
    const kullanildi = new Set();
    for (const l of GT.S.ana.lokasyonlar || []) {
      const r = mevcut.find((x) => x.lok === l.id && !kullanildi.has(x));
      if (r) { kullanildi.add(r); sonuc.push(r); } else if (l.aktif !== false) sonuc.push({ lok: l.id, konu, gaz: l.gaz, m: {}, _yer: true });
    }
    for (const r of mevcut) if (!kullanildi.has(r)) sonuc.push(r);
    return sonuc;
  };
  app.cngYaz = function (ay, row) {
    const d = GT.store.donem(ay, true);
    if (row._yer) { delete row._yer; if (!d.cng.includes(row)) d.cng.push(row); }
    if (!row.m) row.m = {};
  };

  // ---------------- yeni ay ----------------
  app.yeniAy = async function () {
    if (!app.anaKontrol('Yeni ay açmak için')) return;
    const liste = GT.store.aylar();
    const son = liste.length ? liste[liste.length - 1] : u.ayKaydir(u.buAy(), -1);
    const onerilen = u.ayKaydir(son, 1);
    const tufeAy = (ay) => GT.h.tufeKaynakAy(ay);
    const icerik = u.el(`<div>
      <p>Yeni muhasebe dönemi açılır. Botaş birim fiyatları önceki aydan devralınır, hizmet bedelleri TÜFE ile otomatik güncellenir.</p>
      <div class="form">
        <label>Açılacak ay<input type="month" name="ay" value="${onerilen}"></label>
        <label><span><span class="tufeAd"></span> TÜFE (endeks ya da %)</span><input type="text" name="endeks" inputmode="decimal" autocomplete="off" placeholder="142,33 ya da %1,11"></label>
      </div>
      <div class="tufeBilgi uyari-kutu mavi" style="margin-top:12px"></div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" name="takip" checked> Kapanış takip listesini önceki aydan (boş olarak) oluştur</label>
    </div>`);
    // v45: kayıt yoksa TÜİK'in açıkladığı değer hazır gelir; kutuya 2025=100 ya da 2003=100 endeksi veya aylık oran yazılabilir
    let hazirYazi = '';
    const bilgi = () => {
      const ay = icerik.querySelector('[name=ay]').value;
      if (!/^\d{4}-\d{2}$/.test(ay)) return;
      const ka = tufeAy(ay), E = GT.endeks, metin = icerik.querySelector('[name=endeks]').value.trim(), m = metin ? E.coz(metin, ka) : null, d = m ? E.oranOf(m, ka) : null;
      icerik.querySelector('.tufeBilgi').innerHTML = `${u.ayAd(ay)} hizmet bedeli = ${u.ayAd(u.ayKaydir(ay, -1))} hizmet bedeli × (1 + <b>${u.ayAd(ka)}</b> TÜFE değişimi).<br>`
        + (metin === hazirYazi && GT.h.tufeDegisim(ka) !== null ? `Kayıtlı ${u.ayAd(ka)} TÜFE değişimi: <b>${u.fmtYuzde(GT.h.tufeDegisim(ka))}</b>`
          : metin && typeof d === 'number' ? `${metin === hazirYazi ? `TÜİK'in açıkladığı ${u.ayAd(ka)} değeri` : m.tur === 'yz' ? 'Yazılan aylık oran' : `Yazılan ${m.taban === '25' ? '2025' : '2003'}=100 endeksi`}: aylık değişim <b>${u.fmtYuzde(d)}</b>${Math.abs(d) > 0.15 ? ' <b style="color:var(--artis)">Olağan dışı; rakamı kontrol edin.</b>' : ''}`
            : metin ? 'Yazılan değer sayı değil.'
              : E.aciklandi(ka) ? `${u.ayAd(ka)} TÜFE'si henüz girilmemiş. Şimdi girebilir ya da sonra TÜFE sayfasında Güncelle'ye basabilirsiniz.` : `${u.ayAd(ka)} TÜFE'si ${u.tarih(E.aciklama(ka))} tarihinde açıklanacak; o gün TÜFE sayfasında Güncelle'ye basabilirsiniz.`);
    };
    const guncelle = () => {
      const ay = icerik.querySelector('[name=ay]').value;
      if (!/^\d{4}-\d{2}$/.test(ay)) return;
      const ka = tufeAy(ay), kayit = GT.h.tufeKayit(ka), hz = GT.endeks.hazir(ka);
      icerik.querySelector('.tufeAd').textContent = u.ayAd(ka);
      hazirYazi = kayit && kayit.endeks ? u.fmt(kayit.endeks, 2) : hz ? u.fmt(hz.e03, 2) : '';
      icerik.querySelector('[name=endeks]').value = hazirYazi;
      bilgi();
    };
    const sonuc = await u.modal({
      baslik: 'Yeni ay aç', icerik,
      acilinca: (ic) => { guncelle(); ic.querySelector('[name=ay]').addEventListener('change', guncelle); ic.querySelector('[name=endeks]').addEventListener('input', bilgi); },
      butonlar: [{ yazi: 'Vazgeç', deger: null }, {
        yazi: 'Ayı aç', tip: 'ana',
        dogrula: (ic) => {
          const ay = ic.querySelector('[name=ay]').value;
          if (!/^\d{4}-\d{2}$/.test(ay)) { u.toast('Geçerli bir ay seçin', 'hata'); return false; }
          const e = ic.querySelector('[name=endeks]').value;
          const m = e.trim() ? GT.endeks.coz(e, tufeAy(ay)) : null, d = m ? GT.endeks.oranOf(m, tufeAy(ay)) : null;
          if (e.trim() && !m) { u.toast('TÜFE endeksi ya da oranı sayı olmalı', 'hata'); return false; }
          if (typeof d === 'number' && Math.abs(d) > 0.3) { u.toast(`TÜFE değişimi ${u.fmtYuzde(d)} çıkıyor; yazılan rakamı kontrol edin`, 'hata'); return false; }
          return true;
        },
        deger: (ic) => ({ ay: ic.querySelector('[name=ay]').value, tufe: ic.querySelector('[name=endeks]').value.trim(), takip: ic.querySelector('[name=takip]').checked }),
      }],
    });
    if (!sonuc) { app.ayDoldur(); return; }
    const { ay, tufe, takip } = sonuc;
    if (tufe) {
      const ka = tufeAy(ay), k = GT.h.tufeKayit(ka), m = GT.endeks.coz(tufe, ka);
      // değiştirilmeyen kayıt (ve varsa elle girilmiş oranı) olduğu gibi kalır
      if (m && !(k && k.endeks && u.fmt(k.endeks, 2) === tufe)) { GT.endeks.yaz(ka, m); GT.store.anaDegisti(); }
    }
    const varMi = !!GT.S.donem[ay];
    const d = GT.store.donem(ay, true);
    if (takip && !Object.keys(d.takip).length) {
      for (const s of GT.h.sirketler()) d.takip[s.ad] = {};
      GT.store.donemDegisti(ay);
    }
    u.toast(varMi ? `${u.ayAd(ay)} zaten açıktı, seçildi` : `${u.ayAd(ay)} açıldı`, 'ok');
    app.ayDegistir(ay);
    // v31: girilmeyen birim fiyatlar için sayfalarda gezen hatırlatma (hatirlat.js)
    if (GT.hatirlat) GT.hatirlat.baslat(ay);
  };

  // ---------------- karşılama (ilk açılış) ----------------
  function karsilama(kap) {
    u.$$('#yanMenu a, #altMenu a').forEach((a) => a.classList.remove('aktif'));
    kap.innerHTML = `<div class="karsilama">
      <img src="icons/icon-192.png" alt="">
      <h1>Gaz Takip Programı'na hoş geldiniz</h1>
      <p class="soluk">Bu cihazda henüz veri yok. Nasıl başlamak istersiniz?</p>
      <div class="secimler">
        ${GT.kurulum.panoSecenegi() ? '<div class="secim vurgu" data-s="pano"><span class="ik">📋</span><b>Panodan bağlan</b><span class="soluk">Safari\'de "📋 Bağlantıyı kopyala" ile kopyaladığınız bağlantıyla GitHub\'daki verilerinizi getirin.</span></div>' : ''}
        <div class="secim" data-s="github"><span class="ik">☁️</span><b>GitHub'daki verilerimi getir</b><span class="soluk">Telefon veya ikinci bilgisayar için: bilgisayardaki <i>Ayarlar → 📱 Telefona bağla</i> QR kodunu kamerayla okutun ya da GitHub bağlantısını burada kurun.</span></div>
        <div class="secim" data-s="excel"><span class="ik">📊</span><b>Excel verisini yükle</b><span class="soluk">Gaz Karşılık çalışma kitabından aktarılan tüm şirket, ay ve ödeme verileri (tek tık).</span></div>
        <div class="secim" data-s="dosya"><span class="ik">📥</span><b>Başlangıç verisini / yedeği yükle</b><span class="soluk">Excel'den aktarılan <i>baslangic-verisi.json</i> veya indirdiğiniz yedek dosyası.</span></div>
        <div class="secim" data-s="bos"><span class="ik">✨</span><b>Boş başla</b><span class="soluk">Şirket, tedarikçi ve lokasyonları "Tanımlar" sayfasından kendiniz girin.</span></div>
      </div></div>`;
    const pano = kap.querySelector('[data-s=pano]');
    if (pano) pano.onclick = () => GT.kurulum.panodanBaglan();
    kap.querySelector('[data-s=github]').onclick = () => { app.sayfa = 'ayarlar'; GT.sayfalar.ayarlar.ciz(kap, app.ay); };
    kap.querySelector('[data-s=dosya]').onclick = async () => { await app.yedekYukle('degistir'); };
    kap.querySelector('[data-s=excel]').onclick = async () => {
      try { if (await app.baslangicYukle(false)) app.ciz(); else u.bilgi('Excel verisi bulunamadı (veri\\baslangic-verisi.js). "Başlangıç verisini / yedeği yükle" ile veri\\baslangic-verisi.json dosyasını seçin.', 'Bulunamadı'); }
      catch (e) { u.bilgi(e.message, 'Yüklenemedi'); }
    };
    kap.querySelector('[data-s=bos]').onclick = async () => {
      await GT.store.dosyaYaz(GT.store.ANA, GT.store.bosAna(), { dirty: true });
      app.anaKilitYaz(false); // boş program girişe açık başlar
      GT.store.anaDegisti();
      app.ay = u.buAy(); app.ayDoldur(); app.ciz();
    };
  }
  /** Yedek / başlangıç verisi dosyası seçip yükler */
  app.yedekYukle = async function (mod) {
    if (!app.anaKontrol()) return false;
    const [f] = await u.dosyaSec('.json,application/json');
    if (!f) return false;
    let yedek;
    try { yedek = JSON.parse(await u.dosyaOku(f)); } catch (e) { u.bilgi('Dosya okunamadı: ' + e.message, 'Hata'); return false; }
    const say = yedek && yedek.dosyalar ? Object.keys(yedek.dosyalar).length : 0;
    if (!GT.store.bosMu()) {
      const ok = await u.onay(`"${f.name}" içindeki ${say} dosya yüklenecek.\n` + (mod === 'degistir' ? 'Bu cihazdaki mevcut veriler bu yedekle DEĞİŞTİRİLECEK (eski hâli GitHub geçmişinde kalır).' : 'Aynı aylar yedekteki hâliyle güncellenecek, diğerleri korunacak.'), { baslik: 'Yedekten yükle', evet: 'Yükle', tehlike: mod === 'degistir' });
      if (!ok) return false;
    }
    try { await GT.store.iceAktar(yedek, mod); } catch (e) { u.bilgi(e.message, 'Yüklenemedi'); return false; }
    app.ay = varsayilanAy();
    app.ayDoldur();
    u.toast(`${say} dosya yüklendi`, 'ok');
    if (GT.gh.ayarli()) GT.sync.calistir();
    app.ciz();
    return true;
  };

  // ---------------- Excel başlangıç verisi (otomatik yükleme) ----------------
  /** Depoda gerçek veri yok mu? (hiç yok ya da "Boş başla" ile oluşmuş, şirketi/ayı olmayan iskelet) */
  function veriYok() {
    if (GT.store.bosMu()) return true;
    const a = GT.S.ana || {};
    return !GT.store.aylar().length && !(a.sirketler || []).length && !(a.lokasyonlar || []).length;
  }
  /** ../veri/baslangic-verisi.js dosyasını <script> ile yükler (file:// adresinde fetch çalışmadığı için) */
  function baslangicGetir() {
    if (window.GT_BASLANGIC) return Promise.resolve(window.GT_BASLANGIC);
    return new Promise((coz) => {
      const s = document.createElement('script');
      s.src = '../veri/baslangic-verisi.js?t=' + Date.now();
      const bitti = () => { clearTimeout(z); s.remove(); coz(window.GT_BASLANGIC || null); };
      const z = setTimeout(bitti, 20000);
      s.onload = bitti; s.onerror = bitti;
      document.head.appendChild(s);
    });
  }
  /** v36: Excel'den aktarılan veri (karşılaştırma için; yalnız masaüstü programında / yerel sunucuda bulunur, yoksa null) */
  app.excelVerisi = baslangicGetir;
  /** Depo boşsa Excel'den aktarılmış veriyi yükler. Yüklediyse true. */
  app.baslangicYukle = async function (sor) {
    if (sor && !app.anaKontrol()) return false;
    const veri = await baslangicGetir();
    if (!veri || !veri.dosyalar) return false;
    const say = Object.keys(veri.dosyalar).length;
    if (sor && !(await u.onay(`Excel'den aktarılmış ${say} dosya (tanımlar ve ${say - 1} ay) yüklenecek.${veriYok() ? '' : '\nBu cihazdaki mevcut veriler bunlarla DEĞİŞTİRİLECEK.'}`, { baslik: 'Excel verisini yükle', evet: 'Yükle', tehlike: !veriYok() }))) return false;
    // v36: kopyası yüklenir; Excel verisi (karşılaştırma için) programdaki değişikliklerden etkilenmez
    await GT.store.iceAktar(JSON.parse(JSON.stringify(veri)), 'degistir');
    app.ay = varsayilanAy();
    app.ayDoldur();
    u.toast(`Excel verisi yüklendi: tanımlar + ${say - 1} ay`, 'ok');
    return true;
  };

  // ---------------- senkron göstergesi ----------------
  /** Son başarılı senkronun zamanı: bugünse "14:32", değilse "07.12 14:32" */
  function sonSenkronYazi() {
    const t = GT.sync.son;
    if (!t) return '';
    const d = new Date(t), bugun = d.toDateString() === new Date().toDateString();
    return (bugun ? '' : `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')} `) + u.saat(d);
  }
  /** Senkron durumu: masaüstünde üst çubukta, telefonda üst çubuğun altındaki şeritte (her sayfada) */
  function senkronGoster() {
    const s = GT.sync, bagli = GT.gh.ayarli(), kirli = GT.store.kirliSayisi();
    let durum = s.durum;
    if (!bagli) durum = 'yerel';
    else if (durum === 'yerel') durum = 'bekliyor'; // bağlı ama ilk senkron henüz başlamadı
    else if (durum === 'tamam' && kirli) durum = 'bekliyor';
    const son = sonSenkronYazi(), sonEk = son ? ` · son ${son}` : '';
    const html = {
      yerel: '<b>Senkron kapalı</b><span class="ek"> · veriler yalnız bu cihazda</span>',
      bekliyor: kirli ? `<b>Senkron</b><span class="ek"> · ${kirli} değişiklik kaydedilecek</span>` : '<b>Senkron</b><span class="ek"> başlıyor…</span>',
      calisiyor: '<b>Senkronize ediliyor…</b>',
      tamam: `<b>Senkronize</b><span class="ek">${sonEk}</span>`,
      hata: '<b>Senkron hatası</b><span class="ek"> · tekrar denemek için tıklayın</span>',
      cevrimdisi: `<b>Çevrimdışı</b><span class="ek"> · değişiklikler bu cihazda${sonEk}</span>`,
    }[durum] || u.esc(durum);
    const ipucu = (bagli ? 'GitHub senkron: ' : '') + (s.mesaj || (bagli ? '' : 'GitHub yedekleme kurulmadı. Kurmak için tıklayın.'));
    for (const b of [u.$('#senkron'), u.$('#senkronSerit')]) {
      if (!b) continue;
      b.dataset.durum = durum;
      b.title = ipucu;
      const e = b.querySelector('.eylem');
      // telefon şeridinde sağda düğme var: hata yazısı kısa, düğme "Tekrar"
      b.querySelector('.metin').innerHTML = e && durum === 'hata' ? '<b>Senkron hatası</b>' + (s.mesaj ? ' · ' + u.esc(s.mesaj) : '') : html;
      if (e) e.textContent = !bagli ? 'Kur ›' : durum === 'calisiyor' ? '' : durum === 'hata' ? '⟳ Tekrar' : '⟳ Şimdi';
    }
  }

  // ---------------- başlangıç ----------------
  async function basla() {
    menuCiz();
    // telefona bağlama QR'ından açıldıysa bağlantıyı al ve adresten hemen sil
    const qrBaglanti = GT.baglan.adrestenAl();
    try { await GT.store.yukle(); } catch (e) { u.$('#icerik').innerHTML = `<div class="uyari-kutu kirmizi">Yerel veri deposu açılamadı: ${u.esc(e.message)}</div>`; return; }
    let qrKuruldu = false; // kurulduysa veriler zaten indi: açılıştaki ikinci senkron gereksiz
    if (qrBaglanti) {
      u.$('#icerik').innerHTML = '<div class="yukleniyor">GitHub bağlantısı kuruluyor…</div>';
      qrKuruldu = await GT.baglan.uygula(qrBaglanti);
    }
    // bu cihazda veri yoksa Excel'den aktarılmış başlangıç verisini kendiliğinden yükle
    // (GitHub yedeklemesi kuruluysa veriler oradan iner; o durumda otomatik yükleme yapılmaz)
    if (veriYok() && !GT.gh.ayarli()) {
      u.$('#icerik').innerHTML = '<div class="yukleniyor">Excel verisi yükleniyor…</div>';
      try { await app.baslangicYukle(false); } catch (e) { u.bilgi('Excel verisi yüklenemedi: ' + e.message, 'Hata'); }
    }
    // v40: fiyat geçmişi ve sistem kullanım bedelleri (masaüstünde veri\tarife.js; telefona GitHub senkronuyla gelir)
    try { await GT.tarife.getir(); } catch (e) { console.error(e); }
    app.ay = varsayilanAy();
    app.ayDoldur();
    u.$('#ayTakvim').onclick = () => takvimAc();
    // ‹ ›: ay ay gezer; "tüm yıl" seçiliyse yıl yıl gezer
    const yilKaydir = (k) => { const y = String(+app.yil + k); if (GT.store.veriAylari().some((a) => a.slice(0, 4) === y)) app.yilSec(y); };
    u.$('#ayGeri').onclick = () => { if (app.yil) return yilKaydir(-1); const l = aylar(); const i = l.indexOf(app.ay); if (i > 0) app.ayDegistir(l[i - 1]); };
    u.$('#ayIleri').onclick = () => { if (app.yil) return yilKaydir(1); const l = aylar(); const i = l.indexOf(app.ay); if (i >= 0 && i < l.length - 1) app.ayDegistir(l[i + 1]); else app.yeniAy(); };
    window.addEventListener('resize', u.debounce(() => app.ayDoldur(), 200));
    u.$('#senkron').onclick = u.$('#senkronSerit').onclick = () => { if (!GT.gh.ayarli()) app.git('ayarlar'); else GT.sync.calistir(); };
    GT.on('senkron', senkronGoster);
    GT.on('degisti', senkronGoster);
    GT.on('uzaktanGeldi', () => {
      kullaniciGoster();
      const eski = app.ay;
      if (!GT.store.aylar().includes(eski)) app.ay = varsayilanAy();
      app.ayDoldur();
      // kullanıcı bir hücre düzenliyorsa sayfayı yeniden çizme
      const odak = document.activeElement;
      if (!(odak && odak.classList && odak.classList.contains('gi'))) app.ciz();
      u.toast('Diğer cihazdan gelen değişiklikler alındı', 'ok');
    });
    window.addEventListener('hashchange', rota);
    u.$('#sayfaGeri').onclick = app.sayfaGeri;
    u.$('#sayfaEv').onclick = () => { if (app.sayfa === 'panel') { if (app.yil) { app.yil = null; app.ayDoldur(); app.ciz(); } } else app.git('panel'); };
    document.addEventListener('keydown', (e) => {
      const tus = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && tus === 's') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (GT.gh.ayarli()) GT.sync.calistir(); else u.toast('Değişiklikler bu cihazda kaydedildi (GitHub yedekleme kurulmadı)'); return; }
      if ((e.ctrlKey || e.metaKey) && (tus === 'z' || tus === 'y')) {
        // yazı kutusunda düzenleme sürerken tarayıcının kendi geri alması çalışsın
        const o = document.activeElement;
        const yaziyor = o && (o.tagName === 'TEXTAREA' || (o.tagName === 'INPUT' && /^(text|password|search|number|)$/.test(o.type)) || o.isContentEditable);
        if (yaziyor || document.querySelector('.modal-arka')) return;
        e.preventDefault();
        if (tus === 'y' || e.shiftKey) app.ileriAl(); else app.geriAl();
      }
    });
    u.$('#geriAl').onclick = () => app.geriAl();
    u.$('#ileriAl').onclick = () => app.ileriAl();
    u.$('#kullanici').onclick = async () => {
      const k = app.kullanici();
      if (!k) { await app.girisEkrani(false); app.ciz(); return; }
      if (await u.onay(`${k.ad} olarak oturum açık. Çıkış yapılsın mı?`, { baslik: 'Oturum', evet: 'Çıkış yap' })) app.cikis();
    };
    GT.on('geriDurum', geriGoster);
    GT.on('yenidenCiz', () => setTimeout(() => app.ciz(), 0));
    senkronGoster();
    // oturum: "açık kalsın" seçilmediyse tarayıcı kapanınca çıkış
    if (localStorage.getItem('gt.kullanici') && !sessionStorage.getItem('gt.oturumAcik') && localStorage.getItem('gt.oturumluk') === '1') localStorage.removeItem('gt.kullanici');
    sessionStorage.setItem('gt.oturumAcik', '1');
    kullaniciGoster();
    if (!GT.store.bosMu() && app.kullanicilar().length && !app.kullanici()) await app.girisEkrani(true);
    kullaniciGoster();
    if (app.anaKilitli()) app.altKilitler(); // pencere X ile kapandıysa açık kalan düzen kilitleri de kapanır
    rota();
    if (GT.hatirlat) GT.hatirlat.ciz();
    if (GT.gh.ayarli() && !qrKuruldu) GT.sync.calistir(true);
    // QR ile telefonda bağlandıysa sıradaki adım: programı ana ekrana eklemek
    if (qrKuruldu && GT.kurulum.oner()) GT.kurulum.rehber();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  document.addEventListener('DOMContentLoaded', basla);
})();
