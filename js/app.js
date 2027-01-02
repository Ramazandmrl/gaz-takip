/* Gaz Takip Programı - uygulama iskeleti: menü, yönlendirme, ay seçimi, senkron göstergesi, yeni ay sihirbazı */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  const u = GT.u;
  GT.sayfalar = {};
  /** Program sürümü (v31, kullanıcı istedi: ana sayfada kaçıncı sürüm olduğu yazsın). Yayınlarken sw.js'teki SURUM
      ('gaz-takip-vNN') ile birlikte artırılır */
  GT.SURUM = 85;

  /** Sayfalar. İlk sekizi üstteki başlıklardır (v76, kullanıcı istedi); 'bol' yazanlar o başlığın altında, kutulardan açılan ayrıntı ekranlarıdır.
      Görünüşleri js/kabuk.js'tedir. "ev" telefonun uygulama klasörüdür */
  const MENU = [
    { ad: 'ana', yazi: 'Ana sayfa' }, { ad: 'odeme', yazi: 'Ödemeler' }, { ad: 'alis', yazi: 'Gaz alışları' }, { ad: 'satislar', yazi: 'Gaz satışları' }, { ad: 'raporlar', yazi: 'Rapor' }, { ad: 'fiyat', yazi: 'Fiyatlar' }, { ad: 'veri', yazi: 'Veri' }, { ad: 'ayar', yazi: 'Ayarlar' },
    { ad: 'ev', yazi: 'Gaz Takip' },
    { ad: 'odemeler', yazi: 'Ödeme takibi', bol: 'odeme' }, { ad: 'revize', yazi: 'Revize kayıtları', bol: 'odeme' }, { ad: 'kayit', yazi: 'Kayıt', bol: 'odeme' },
    { ad: 'botas', yazi: 'Botaş Alışları', bol: 'alis' }, { ad: 'cng', yazi: 'LNG / CNG Alışları', bol: 'alis' }, { ad: 'satis', yazi: 'Botaş Satışları', bol: 'satislar' },
    { ad: 'rapor', yazi: 'Rapor & Sunum', bol: 'raporlar' }, { ad: 'analiz', yazi: 'Fiyat ve miktar etkisi', bol: 'raporlar' },
    { ad: 'fiyatlar', yazi: 'Fiyat listeleri', bol: 'fiyat' }, { ad: 'tufe', yazi: 'TÜFE', bol: 'fiyat' },
    { ad: 'takip', yazi: 'Kapanış Takip', bol: 'veri' }, { ad: 'kontrol', yazi: 'Veri Kontrolü', popup: true, bol: 'veri' },
    { ad: 'tanimlar', yazi: 'Tanımlar', bol: 'ayar' }, { ad: 'ayarlar', yazi: 'Ayarlar & Yedek', bol: 'ayar' },
  ];
  /** Eski adresler: İcmal artık "Kayıt" içinde; eski ana sayfanın yerine yenisi açılır */
  const ESKI_ADRES = { icmal: 'kayit', panel: 'ana' };
  /** Veri giriş ekranları (v83, kullanıcı istedi: programda kilit yok; bu ekranlar nereden açılırsa açılsın giriş yapılır) */
  const GIRIS_SAYFA = ['botas', 'cng', 'revize', 'fiyatlar', 'tufe'];

  const app = (GT.app = {
    ay: null,
    yil: null, // "2026" ise ana sayfa yılın tamamını gösterir
    durum: {}, // sayfa bazlı geçici durum (seçili şirket vb.)
    sayfa: 'ana',
    MENU, GIRIS_SAYFA,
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
  app.telSalt = app.telefon && localStorage.getItem('gt.telDuzen') !== '1';
  /** Açık ekran yalnız okunur mu: telefon ya da (v84) kişinin bu başlıkta yetkisi yok */
  Object.defineProperty(app, 'salt', { get: () => app.telSalt || GT.yetki.salt() });
  document.documentElement.classList.toggle('tel', app.telefon);
  document.documentElement.classList.toggle('tel-salt', app.telSalt);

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
      <div class="form"><label>Kullanıcı<select name="ad">${u.secenekler(liste.map((k) => ({ v: k.ad, y: k.ad + (k.rol === 'yetkili' ? ' (yetkili)' : '') })), onceki || liste[0].ad)}</select></label>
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
    GT.store.serbestIslem(() => GT.store.anaDegisti());
    GT.store.yiginBosalt();
    kullaniciGoster();
    u.toast(`Hoş geldiniz, ${r.ad}`, 'ok');
    return true;
  };
  app.cikis = async function () {
    if (!(await app.yarimSor())) return; // kaydedilmemiş iş varsa önce sorulur
    localStorage.removeItem('gt.kullanici');
    GT.store.yiginBosalt();
    kullaniciGoster(); app.ciz(); // giriş ekranının arkasında rakam kalmaz
    await app.girisEkrani(true);
    app.ciz();
  };
  app.oturumGoster = () => kullaniciGoster();
  /** Yetkili onayı: kullanıcı tanımlı değilse basit onay, tanımlıysa yetkili kullanıcının PIN'i */
  app.yetkiIste = async function (neden) {
    const yetkililer = app.kullanicilar().filter((k) => k.rol === 'yetkili');
    if (!yetkililer.length) {
      return u.onay(`${neden}?\n\nNot: Ayarlar › Kullanıcılar'da yetkili ve PIN tanımlarsanız bu işlem için PIN sorulur.`, { baslik: 'Yetkili işlemi', evet: 'Evet' });
    }
    const simdi = app.kullanici();
    const ic = u.el(`<div><p>${u.esc(neden)}? Bu işlem için yetkili kullanıcının PIN'i gerekir.</p><div class="form">
      <label>Yetkili<select name="ad">${u.secenekler(yetkililer.map((k) => k.ad), simdi && simdi.rol === 'yetkili' ? simdi.ad : yetkililer[0].ad)}</select></label>
      <label>PIN<input type="password" name="pin" inputmode="numeric"></label></div></div>`);
    const r = await u.modal({
      baslik: 'Yetkili onayı', icerik: ic,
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
    b.title = k ? `${k.ad} · ${GT.yetki.ROL[k.rol] ? GT.yetki.ROL[k.rol].ad : 'Veri Girişi'} · PIN değiştirme ve çıkış` : 'Sisteme giriş';
  }

  /** Verideki en son ay */
  app.sonAy = () => { const a = GT.store.aylar(); return a.length ? a[a.length - 1] : u.buAy(); };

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
    GT.kabuk.d.dis = '';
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
    if (s && s.yilDestek) app.ciz(); else { GT.kabuk.d.don = 'yil'; app.git('ana'); }
  };
  /** v76: ay, dönem ve yıl seçici sayfanın başlık satırındadır (js/kabuk.js), her çizimde yenilenir */
  app.ayDoldur = () => {};

  // ---------------- gece modu (v58) ----------------
  // gt.tema = 'gece' bu cihaza özeldir; sınıfı ve ayarlanabilir tonları js/tema.js koyar, kalan gece renkleri app.css'te html.gece altındadır
  app.gece = () => document.documentElement.classList.contains('gece');
  app.geceYap = function (ac, hemen) {
    if (ac) localStorage.setItem('gt.tema', 'gece'); else localStorage.removeItem('gt.tema');
    const yap = () => {
      document.documentElement.classList.toggle('gece', ac); GT.tema.uygula();
      u.$$('.gece-anahtar').forEach((b) => b.setAttribute('aria-checked', String(ac)));
      if (!hemen && GT.kabuk) { GT.kabuk.temaGoster(); if (app.sayfa === 'ayar') app.ciz(); } // düğmenin simgesi ve Ayarlar'daki seçim yeni hâli gösterir
    };
    if (!hemen && document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(yap).ready.catch(() => {}); else yap(); /* pencere o sırada boylanırsa geçiş yarıda kesilir, tema yine değişir */
  };
  // ---------------- menü ----------------
  // açılır pencere olarak çalışan bağlantılar (Veri Kontrolü) ve masaüstü penceresinde geçmişe yazmadan gezinme
  function baglantilar() {
    document.addEventListener('click', (e) => {
      const l = e.target.closest('a[href^="#/"]');
      if (!l) return;
      const h = l.getAttribute('href'), m = MENU.find((x) => '#/' + x.ad === h);
      if (m && m.popup) { e.preventDefault(); popupAc(m.ad); return; }
      if (!app.tekPencere || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (location.hash !== h) adresYaz(h);
    });
  }

  // ---------------- çizim ----------------
  app.ciz = function () {
    const kap = u.$('#icerik');
    if (GT.store.bosMu() && app.sayfa !== 'ayarlar') { karsilama(kap); return; }
    const s = GT.sayfalar[app.sayfa] || GT.sayfalar.ana;
    GT.yetki.isaretle();
    GT.kabuk.menuIsaretle();
    if (!GT.store.bosMu() && !GT.yetki.sayfa(app.sayfa)) { yetkisiz(kap); GT.kabuk.basSerit(); return; }
    const m = MENU.find((x) => x.ad === app.sayfa);
    document.title = (m ? m.yazi + ' · ' : '') + 'Gaz Takip Programı';
    const kaydir = window.scrollY;
    try {
      kap.innerHTML = '';
      kap.dataset.sayfa = app.sayfa; // sayfaya özel görünüm (örn. ana sayfada küçük tablolar)
      if (!GT.kabuk.BOL[app.sayfa] && app.sayfa !== 'ev') GT.kabuk.altBas(kap); // ayrıntı ekranı: ‹ geri ve ay
      s.ciz(kap, app.ay);
      if (app.sayfa === (app.telefon ? 'ev' : 'ana')) GT.kurulum.serit(kap);
    } catch (e) {
      if (GT.gorunum.vazgec(app.sayfa)) { app.ciz(); return; }
      console.error(e);
      kap.innerHTML = `<div class="uyari-kutu kirmizi"><b>Sayfa çizilirken hata oluştu:</b> ${u.esc(e.message)}</div>`;
    }
    if (kaydir && app._ayniSayfa === app.sayfa) window.scrollTo(0, kaydir);
    // v58: başka sayfaya geçince içerik belirerek gelir (Rade'deki gibi); aynı sayfa yeniden çizilirken yapılmaz
    if (app._ayniSayfa !== app.sayfa && !app.telefon) { kap.classList.remove('sayfa-gir'); void kap.offsetWidth; kap.classList.add('sayfa-gir'); }
    app._ayniSayfa = app.sayfa;
    GT.kabuk.basSerit();
    geriGoster();
    gezGoster();
    GT.gorunum.goster();
  };
  /** v84: açık sayfanın yetkisi yoksa (oturum kapandı, yetki değişti) sayfa yerine kısa bilgi */
  function yetkisiz(kap) {
    const ilk = GT.yetki.ilk(), giris = app.kullanicilar().length && !app.kullanici();
    kap.dataset.sayfa = 'yetkisiz';
    kap.innerHTML = `<div class="y-kok"><div class="y-yetkisiz"><span class="y-ikon">${GT.simge('kilit')}</span><h1>${giris ? 'Giriş Yapın' : 'Bu Bölüm Size Kapalı'}</h1><p>${giris ? 'Programı kullanmak için adınızı ve PIN’inizi girin.' : 'Açılması için programın yetkilisine başvurun.'}</p>${giris ? '<button type="button" class="y-dugme dolu" data-g="gir">Giriş Yap</button>' : ilk ? `<button type="button" class="y-dugme dolu" data-g="ilk">${ilk === 'ev' ? 'Açılışa' : GT.kabuk.BOL[ilk][0]} Dön</button>` : ''}</div></div>`;
    kap.onclick = null;
    const b = kap.querySelector('[data-g]'); if (b) b.onclick = async () => { if (b.dataset.g === 'ilk') { app.git(ilk); return; } if (await app.girisEkrani(false)) { const y = GT.yetki.ilk(); if (!GT.yetki.sayfa(app.sayfa) && y) app.git(y); else app.ciz(); } };
  }
  /** Sayfa başlığı + araç çubuğu. Araç tanımında duzen: true olan düğme veriyi değiştirir; telefonda (yalnız görüntüleme) gösterilmez.
      yk: 'başlık.iş' (v84) → kişinin o işe yetkisi yoksa gösterilmez */
  app.baslik = function (kap, baslik, alt, araclar) {
    const d = u.el(`<div class="sayfa-bas"><div><h2>${u.esc(baslik)}</h2>${alt ? `<div class="alt">${alt}</div>` : ''}</div><div class="araclar"></div></div>`);
    const a = d.querySelector('.araclar');
    (araclar || []).forEach((b) => {
      if (!b) return;
      if ((app.salt && b.duzen) || (b.yk && !GT.yetki.var(...b.yk.split('.')))) return;
      const btn = document.createElement('button');
      btn.className = 'btn ' + (b.tip || '');
      btn.innerHTML = b.html || u.esc(b.yazi);
      if (b.ipucu) btn.title = b.ipucu;
      btn.onclick = b.tik;
      a.appendChild(btn);
    });
    kap.appendChild(d);
    return d;
  };
  /** Sayfaya git. hedef: sayfanın durumuna yazılacak alanlar (örn. { sekme: 'botas' }), once: çizimden hemen önce çalışır; ikisi de
      sabitlenmiş açılış görünümünün (js/gorunum.js) üstüne yazılır */
  app.git = function (sayfa, hedef, once) {
    if (!GT.store.bosMu() && !GT.yetki.sayfa(sayfa)) { u.toast(`${GT.kabuk.BOL[sayfa] ? GT.kabuk.BOL[sayfa][0] : u.baslikYaz(sayfaAdi(sayfa))} için yetkiniz yok`, 'hata'); return; }
    // tanımlar ve yedekleme artık Ayarlar sayfasının içindedir
    if ((sayfa === 'tanimlar' || sayfa === 'ayarlar') && !GT.store.bosMu()) { const s = (hedef || {}).sekme; GT.kabuk.d.ayar = sayfa === 'ayarlar' ? 'yedek' : s === 'genel' ? 'hesap' : s || 'sirketler'; if (app.sayfa === 'ayar') { app.ciz(); return; } sayfa = 'ayar'; hedef = null; }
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
    const g = u.$('#sayfaGeri');
    if (!g) return;
    const kn = app.sayfa === 'ayar' && GT.kabuk.d.kunye, o = kn ? kn.tur : gezilen[gezilen.length - 1]; // v85: detay künyeden önce listeye dönülür
    g.disabled = !o;
    g.title = o ? 'Önceki sayfa: ' + (kn ? GT.yetki.ad(o) : sayfaAdi(o)) : 'Önceki sayfa yok';
    g.setAttribute('aria-label', g.title);
  }
  app.gezilenSon = () => gezilen[gezilen.length - 1] || '';
  app.gezGoster = () => gezGoster();
  app.sayfaGeri = function () {
    if (app.sayfa === 'ayar' && GT.kabuk.d.kunye) { GT.kunye.kapat(); return; }
    const o = gezilen.pop();
    if (!o) return;
    app._geriDon = true;
    adresYaz('#/' + o);
  };
  function popupAc(ad) {
    if (ad === 'takip') { app.git('takip'); return; } // v29: Kapanış Takip artık sayfa
    if (ad === 'kontrol' && GT.kontrol) { if (GT.yetki.gor('kontrol')) GT.kontrol.ac(app.ay); else GT.yetki.yok('kontrol'); }
  }
  app.popupAc = popupAc;
  function rota() {
    const kok0 = app.telefon ? 'ev' : 'ana';
    let h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    if ((h === 'tanimlar' || h === 'ayarlar') && !GT.store.bosMu()) { GT.kabuk.d.ayar = h === 'ayarlar' ? 'yedek' : 'sirketler'; h = 'ayar'; history.replaceState(history.state, '', '#/ayar'); }
    if (ESKI_ADRES[h]) { h = ESKI_ADRES[h]; history.replaceState(null, '', '#/' + h); }
    const m = MENU.find((x) => x.ad === h);
    if (m && m.popup) {
      history.replaceState(null, '', '#/' + (app.sayfa && app.sayfa !== h ? app.sayfa : kok0));
      if (!GT.sayfalar[app.sayfa]) app.sayfa = kok0;
      app.ciz();
      if (!GT.store.bosMu()) popupAc(h);
      return;
    }
    const onceki = app.sayfa;
    app.sayfa = GT.sayfalar[h] && (h !== 'ev' || app.telefon) ? h : kok0;
    // v84: görünmeyen sayfanın adresi yazıldıysa (ya da ana sayfa kapalıysa) kişinin gördüğü ilk sekme açılır
    if (!GT.store.bosMu() && !GT.yetki.sayfa(app.sayfa)) { const ilk = GT.yetki.ilk(); if (ilk) { app.sayfa = ilk; history.replaceState(history.state, '', '#/' + ilk); app._hedef = null; } }
    if (GT.kabuk.BOL[app.sayfa]) app.sonBolum = app.sayfa; // giriş ekranı Veri'den açıldıysa o sekme seçili kalır
    const simdi = app.sayfa;
    const gecis = rota.acildi && onceki !== simdi;
    if (onceki !== simdi) { GT.kabuk.penKapat(true); GT.kabuk.balonKapat(); }
    const sira = history.state && history.state.gtSira, tarayiciGeri = sira !== undefined && sira !== null && sira < gezSira;
    if (sira) gezSira = sira; else { gezSira++; history.replaceState({ gtSira: gezSira }, ''); }
    if (rota.acildi && onceki !== simdi && !app._geriDon) {
      if (tarayiciGeri) gezilen.pop();
      else { gezilen.push(onceki); if (gezilen.length > 50) gezilen.shift(); }
    }
    const pencere = GT.kabuk.donusAl(app._geriDon || tarayiciGeri); // v79: ayrılınan pencere, geri dönünce yeniden açılır
    // v54: sayfa sabitlenmiş görünümüyle açılır; geri dönülen sayfa bırakıldığı gibi kalır
    if (!app._geriDon && !tarayiciGeri) GT.gorunum.ac(app.sayfa);
    const hd = app._hedef; app._hedef = null;
    if (hd && hd.sayfa === app.sayfa) { if (hd.hedef) Object.assign(GT.gorunum.durum(app.sayfa), hd.hedef); if (hd.once) hd.once(); }
    app._geriDon = false; rota.acildi = true;
    // "tüm yıl" görünümü yalnız destekleyen sayfalarda kalır
    if (app.yil && !GT.sayfalar[app.sayfa].yilDestek) { app.yil = null; app.ayDoldur(); }
    app.ciz();
    window.scrollTo(0, 0);
    if (gecis) GT.kabuk.gecis(onceki, simdi);
    if (pencere) pencere();
  }

  // ---------------- geri al / yinele ----------------
  function geriGoster() {
    const g = u.$('#geriAl'), i = u.$('#ileriAl');
    if (!g) return;
    g.disabled = !GT.store.geriSayisi();
    i.disabled = !GT.store.ileriSayisi();
    g.title = g.disabled ? 'Geri alınacak işlem yok' : 'Geri al (Ctrl+Z): ' + GT.store.geriAd();
    i.title = i.disabled ? 'Yinelenecek işlem yok' : 'Yinele (Ctrl+Y): ' + GT.store.ileriAd();
  }
  app.geriAl = function () {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const ad = GT.store.geriAl();
    if (!ad) { u.toast('Geri alınacak işlem yok'); return; }
    u.toast('↶ Geri alındı: ' + ad, 'ok');
    app.ciz();
  };
  app.ileriAl = function () {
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
  // v64 (kullanıcı istedi): yalnız son açık aydan sonraki ay açılır (sıralı; ay seçilmez) ve TÜFE sorulmaz. Botaş birim fiyatları
  // Fiyatlar'da önceki aydan gelir (o.hazirla: js/views/fiyatlar.js). Ayın TÜFE'si girilmemişse açıldıktan sonra ayrı uyarı çıkar.
  // Son ayın Botaş fiyatları silindiyse (boşsa) yeni ay açılmaz: önce o ay doldurulur.
  app.yeniAy = async function (o = {}) {
    if (!GT.yetki.var('yeniAy', 'e')) { GT.yetki.yok('yeniAy', 'e'); app.ayDoldur(); return null; }
    const liste = GT.store.aylar();
    const son = liste.length ? liste[liste.length - 1] : null;
    if (son && GT.fiyatTaslak && GT.fiyatTaslak.bosAy(son)) {
      const git = await u.modal({
        geri: false, baslik: 'Yeni ay açılamıyor',
        icerik: `<p><b>${u.ayAd(son)} Botaş birim fiyatları silinmiş (boş).</b></p><p>Sıradaki ay açılmadan önce bu ayın fiyatları girilmeli. Fiyatlar sayfasında önceki ayın fiyatlarını getirip 💾 Kaydet'e basın.</p>`,
        butonlar: [{ yazi: 'Vazgeç', deger: false }, { yazi: 'Fiyatlar sayfasına git', tip: 'ana', deger: true }],
      });
      if (git) { if (app.ay !== son) app.ayDegistir(son); app.git('fiyatlar', { sekme: 'botas' }); } else app.ayDoldur();
      return null;
    }
    const yeni = son ? u.ayKaydir(son, 1) : u.buAy();
    const icerik = u.el(`<div class="ya-ic">
      ${son ? `<p class="ya-ay"><b>${u.ayAd(yeni)}</b> açılacak</p><p class="soluk kucuk">Aylar sırayla açılır; son açık ay ${u.ayAd(son)}.</p>`
    : `<div class="form"><label>Açılacak ilk ay<input type="month" name="ay" value="${yeni}"></label></div>`}
      <p>Botaş birim fiyatları önceki aydan gelir; Fiyatlar sayfasında kontrol edip 💾 Kaydet'e basarsınız. LNG / CNG hizmet bedelleri TÜFE ile güncellenir.</p>
      <label class="ya-takip"><input type="checkbox" name="takip" checked> Kapanış takip listesini önceki aydan (boş olarak) oluştur</label>
    </div>`);
    const sonuc = await u.modal({
      baslik: 'Yeni ay aç', icerik,
      butonlar: [{ yazi: 'Vazgeç', deger: null }, {
        yazi: son ? `${u.ayAd(yeni)} ayını aç` : 'Ayı aç', tip: 'ana',
        dogrula: (ic) => {
          if (son) return true;
          if (!/^\d{4}-\d{2}$/.test(ic.querySelector('[name=ay]').value)) { u.toast('Geçerli bir ay seçin', 'hata'); return false; }
          return true;
        },
        deger: (ic) => ({ ay: son ? yeni : ic.querySelector('[name=ay]').value, takip: ic.querySelector('[name=takip]').checked }),
      }],
    });
    if (!sonuc) { app.ayDoldur(); return null; }
    const { ay, takip } = sonuc;
    const varMi = !!GT.S.donem[ay];
    const d = GT.store.donem(ay, true);
    if (takip && !Object.keys(d.takip).length) {
      for (const s of GT.h.sirketler()) d.takip[s.ad] = {};
      GT.store.serbestIslem(() => GT.store.donemDegisti(ay)); // ay açma yetkisi yeter
    }
    const ek = !varMi && o.hazirla ? o.hazirla(ay) : '';
    u.toast(varMi ? `${u.ayAd(ay)} zaten açıktı, seçildi` : `${u.ayAd(ay)} açıldı${ek ? '. ' + ek : ''}`, 'ok');
    app.ayDegistir(ay);
    // v31: girilmeyen birim fiyatlar için sayfalarda gezen hatırlatma (hatirlat.js)
    if (GT.hatirlat) GT.hatirlat.baslat(ay);
    await app.tufeUyar(ay);
    return ay;
  };
  /** v64 (kullanıcı istedi): ayın hizmet bedellerinde kullanılan TÜFE (n-2) girilmemişse yeni ay açılınca ayrı uyarı */
  app.tufeUyar = async function (ay) {
    const h = GT.h, E = GT.endeks;
    if (h.tufeUygulanan(ay) !== null) return;
    const ka = h.tufeKaynakAy(ay);
    const ne = E.aciklandi(ka) ? `TÜİK ${u.ayAd(ka)} TÜFE'sini açıkladı, programa henüz girilmedi.` : `${u.ayAd(ka)} TÜFE'si ${u.tarih(E.aciklama(ka))} tarihinde açıklanacak.`;
    const git = await u.modal({
      geri: false, baslik: 'TÜFE girilmemiş',
      icerik: `<div class="ya-tufe"><p><b>${u.ayAd(ay)} LNG / CNG hizmet bedelleri ${u.ayAd(ka)} TÜFE'si ile hesaplanır.</b></p><p>${ne} Girilene kadar hizmet bedelleri artışsız hesaplanır ve Veri Kontrolü kırmızı yanar.</p></div>`,
      butonlar: [{ yazi: 'Sonra gireceğim', deger: false }, { yazi: 'TÜFE sayfasına git', tip: 'ana', deger: true }],
    });
    if (git) app.git('tufe');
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
        <div class="secim" data-s="bos"><span class="ik">✨</span><b>Boş başla</b><span class="soluk">Şirket, tedarikçi ve lokasyonları Ayarlar sayfasından kendiniz girin.</span></div>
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
      GT.store.anaDegisti();
      app.ay = u.buAy(); app.ayDoldur(); app.ciz();
    };
  }
  /** Yedek / başlangıç verisi dosyası seçip yükler */
  app.yedekYukle = async function (mod) {
    if (!GT.yetki.var('yedek', 'd')) return GT.yetki.yok('yedek', 'd');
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
    if (sor && !GT.yetki.var('yedek', 'd')) { GT.yetki.yok('yedek', 'd'); return false; }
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
    GT.kabuk.menuCiz(); baglantilar();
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
    try { await GT.tanimEkOku(); } catch (e) { console.error(e); }
    app.ay = varsayilanAy();
    app.ayDoldur();
    u.$('#senkron').onclick = u.$('#senkronSerit').onclick = () => { if (!GT.gh.ayarli()) app.git('ayarlar'); else GT.sync.calistir(); };
    GT.on('senkron', senkronGoster);
    GT.on('degisti', senkronGoster);
    GT.on('uzaktanGeldi', () => {
      kullaniciGoster();
      if (app.kullanicilar().length && !app.kullanici() && !u.pencereler().length) app.girisEkrani(true).then(() => app.ciz()); // v84: kullanıcılar başka cihazda tanımlandı ya da bu kişi pasif yapıldı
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
    document.addEventListener('keydown', (e) => {
      const tus = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && tus === 's') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (GT.gh.ayarli()) GT.sync.calistir(); else u.toast('Değişiklikler bu cihazda kaydedildi (GitHub yedekleme kurulmadı)'); return; }
      if ((e.ctrlKey || e.metaKey) && (tus === 'z' || tus === 'y')) {
        // yazı kutusunda düzenleme sürerken tarayıcının kendi geri alması çalışsın
        const o = document.activeElement;
        const yaziyor = o && (o.tagName === 'TEXTAREA' || (o.tagName === 'INPUT' && /^(text|password|search|number|)$/.test(o.type)) || o.isContentEditable);
        if (yaziyor || u.pencereler().length) return;
        e.preventDefault();
        if (tus === 'y' || e.shiftKey) app.ileriAl(); else app.geriAl();
      }
    });
    u.$('#geriAl').onclick = () => app.geriAl();
    u.$('#ileriAl').onclick = () => app.ileriAl();
    u.$('#kullanici').onclick = async () => {
      const k = app.kullanici();
      if (!k) { await app.girisEkrani(false); app.ciz(); return; }
      GT.yetkiEkran.oturum();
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
    rota();
    GT.kabuk.satisYukle();
    if (GT.hatirlat) GT.hatirlat.ciz();
    if (GT.gh.ayarli() && !qrKuruldu) GT.sync.calistir(true);
    // QR ile telefonda bağlandıysa sıradaki adım: programı ana ekrana eklemek
    if (qrKuruldu && GT.kurulum.oner()) GT.kurulum.rehber();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  document.addEventListener('DOMContentLoaded', basla);
})();
