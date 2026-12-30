/* Fiyatlar sayfası (TÜFE ayrı sayfadadır: views/tufe.js):
   - Botaş birim fiyatları (v62: tek ay, ‹ › ile gezinme, Yeni ay aç, Önceki ayı referans al, 💾 Kaydet; sayfa kilidi), lokasyon hizmet bedelleri, (v40) Botaş fiyat geçmişi (tarife.js), (v42) hizmet bedelleri:
     LNG/CNG hizmet ve sistem kullanım bedeli (tarife-hizmet.js), (v43, v44) dağıtım şirketi bazlı tüm fiyatlar ve konut kademe sınırı (tarife-il.js) */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;

  function durum() {
    const d = (GT.app.durum.fiyatlar = GT.app.durum.fiyatlar || {});
    if (!d.sekme || d.sekme === 'tufe') d.sekme = 'botas';
    if (d.sirket === undefined) d.sirket = '';
    if (d.ted === undefined) d.ted = '';
    return d;
  }

  /** v44 (kullanıcı istedi): giriş tablolarına kWh sütunu eklenmez; üstteki ⇄ simgesi, tablodaki Sm3 rakamlarını yerinde kWh fiyatına çevirir.
      Giriş yalnız Sm3 fiyatıyladır: kWh gösterilirken hücreler yalnız okunur */
  function kwhTablo(o, kwh) {
    if (!kwh) return o;
    const sayi = (s) => s.tip === 'num' || s.tip === 'ro', al = o.al;
    return Object.assign({}, o, {
      sutunlar: o.sutunlar.map((s) => (sayi(s) ? Object.assign({}, s, { tip: 'ro', d: 6 }) : s)),
      al: (r, s) => { const v = al(r, s); return s.tip === 'ro' ? GT.birim.kwh(v) : v; },
    });
  }

  // ---------- v61 (kullanıcı istedi): sayfa kilidi ve Botaş fiyat taslağı ----------
  //  - Sayfa kilidi sağ üstteki program kilidinin altındadır: önce program kilidi, sonra sayfa kilidi açılır. Her açılışta kilitli gelir
  //    (durum.kilit sabitlenmez: js/gorunum.js). Botaş ve LNG/CNG giriş sekmelerinin ikisini de kapatır.
  //  - Botaş birim fiyatları: ekranda tek ay vardır (‹ › ile programın açık aylarında gezilir; ayrıntı "Botaş fiyat geçmişi"nde).
  //    Değişiklikler önce taslağa yazılır, "💾 Kaydet" ile o aya kaydedilir. v63: "Yeni ay aç" yeni ayı açar ve önceki ayın fiyatlarını aynen taslağa getirir
  //    (ayrı "Önceki ayı referans al" düğmesi kaldırıldı); cari ayda hiç kayıt yoksa sayfa kilidi açılınca da getirilir.
  //    Taslak ay başına ayrıdır ve bellekte durur; program kilitlenirken / Çıkış'ta js/kilit.js sorar (GT.fiyatTaslak).
  //  - v64 (kullanıcı istedi): satır sil (taslakta { sil: true }; Kaydet'te kayıt silinir ve d.botasBos[kat] işaretlenir, önceki aydan
  //    devralınmaz), fiyat sütunu başlığında ⇣ aşağı doldur, uyarılı "Ay fiyatını sil" (ayın bütün alanları boşalır). Boş ay ancak
  //    "<önceki ay> fiyatlarını getir" ya da "Yeni ay aç" ile yeniden dolar. Yeni ay aç sıradaki ayı açar, TÜFE sormaz (js/app.js).
  const TASLAK = {}; // ay → { kullanım amacı: { f1, o1, f2, o2 } } (f2 / o2 null: 1. fiyat geçerli)
  const ALAN = ['f1', 'o1', 'f2', 'o2'];
  const bosMu = (v) => v === null || v === undefined;
  const esit = (a, b) => (bosMu(a) ? bosMu(b) : typeof b === 'number' && Math.abs(a - b) < 1e-12);
  const kayitli = (ay, kat) => { const d = GT.S.donem[ay]; return d && d.botasFiyat ? d.botasFiyat[kat] || null : null; };
  const bosIsaretli = (ay, kat) => { const d = GT.S.donem[ay]; return !!(d && d.botasBos && d.botasBos[kat]); };
  /** v64: ayın Botaş fiyatları silinmiş mi (boş işaretli ve hiç kaydı yok) */
  function bosAy(ay) {
    const d = GT.S.donem[ay];
    return !!(d && d.botasBos && Object.keys(d.botasBos).length) && !GT.S.ana.kategoriler.some((k) => kayitli(ay, k.ad));
  }
  /** Ayda geçerli fiyatın kaydı olduğu gibi (devralınıyorsa kaynak aydaki kayıt) → { f1, o1, f2, o2 } | null */
  function ham(ay, kat) {
    const f = GT.h.botasFiyat(ay, kat);
    if (f.yok) return null;
    const r = kayitli(f.kaynak, kat);
    return { f1: r.f1, o1: r.o1, f2: bosMu(r.f2) ? null : r.f2, o2: bosMu(r.o2) ? null : r.o2 };
  }
  /** Ekranda görünen fiyat: taslak varsa o (hesap.js'teki gibi boş 2. fiyat 1. fiyattır), yoksa kayıtlı / devralınan */
  function gorunen(ay, kat) {
    const t = TASLAK[ay] && TASLAK[ay][kat];
    if (!t) return GT.h.botasFiyat(ay, kat);
    if (t.sil) return { f1: 0, o1: 0, f2: 0, o2: 0, yok: true, sil: true, taslak: true }; // v64: silinecek satır boş görünür
    const n = (v) => (typeof v === 'number' ? v : 0);
    return { f1: n(t.f1), o1: n(t.o1), f2: bosMu(t.f2) ? n(t.f1) : n(t.f2), o2: bosMu(t.o2) ? n(t.o1) : n(t.o2), taslak: true };
  }
  /** Kaydedilmeyi bekleyen kullanım amaçları: ayda kaydı yoksa (devralınıyorsa) ya da kayıtlı değerden farklıysa */
  function bekleyen(ay) {
    const t = TASLAK[ay];
    if (!t) return [];
    return Object.keys(t).filter((k) => {
      const r = kayitli(ay, k);
      if (t[k].sil) return !!r || !bosIsaretli(ay, k); // v64: silinecek satır (kaydı ya da devralınan fiyatı varsa)
      return !r || ALAN.some((a) => !esit(t[k][a], r[a]));
    });
  }
  const VAZ = {}; // v63: bu oturumda taslağı geri alınan / girişleri silinen aylar: önceki ayın fiyatları kendiliğinden yeniden getirilmez
  /** v63: önceki ayın fiyatlarını aynen bu ayın taslağına getirir (bu ay kaydı ve taslağı olmayan kullanım amaçları; ayda hiç kayıt yoksa).
      v64: fiyatı silinen ay kendiliğinden dolmaz; "fiyatlarını getir" ve "Yeni ay aç" zorla = true ile doldurur */
  function refDoldur(ay, zorla) {
    const kats = GT.S.ana.kategoriler.map((x) => x.ad);
    if (kats.some((k) => kayitli(ay, k))) return 0;
    if (!zorla && bosAy(ay)) return 0;
    const o = u.ayKaydir(ay, -1), t = (TASLAK[ay] = TASLAK[ay] || {});
    let n = 0;
    for (const k of kats) if (!t[k] || (zorla && t[k].sil)) { const r = ham(o, k); if (r) { t[k] = r; n++; } }
    if (!Object.keys(t).length) delete TASLAK[ay];
    return n;
  }
  function taslakKaydet(ay) {
    const l = bekleyen(ay);
    if (!l.length) { delete TASLAK[ay]; return true; }
    if (!GT.app.kilitKontrol(ay)) return false;
    const dd = GT.store.donem(ay, true);
    let sil = 0;
    for (const k of l) {
      const x = TASLAK[ay][k];
      // v64: silinen satırın kaydı kalkar ve boş işaretlenir (önceki aydan devralınmaz); fiyat yazılınca işaret kalkar
      if (x.sil) { delete dd.botasFiyat[k]; (dd.botasBos = dd.botasBos || {})[k] = true; sil++; }
      else { dd.botasFiyat[k] = Object.assign({}, x); if (dd.botasBos) delete dd.botasBos[k]; }
    }
    if (dd.botasBos && !Object.keys(dd.botasBos).length) delete dd.botasBos;
    delete TASLAK[ay];
    GT.store.donemDegisti(ay);
    const yazilan = l.length - sil;
    u.toast(`${u.ayAd(ay)} Botaş birim fiyatları kaydedildi (${[yazilan ? `${yazilan} kullanım amacı` : '', sil ? `${sil} satır silindi` : ''].filter(Boolean).join(', ')})`, 'ok');
    return true;
  }
  /** js/kilit.js'teki kaydedilmemiş iş biçimi: { ad, kaydet(), geriAl() } */
  const oge = (ay) => ({
    ad: `Fiyatlar · ${u.ayAd(ay)} Botaş birim fiyatları (${bekleyen(ay).length} kullanım amacı)`,
    kaydet: async () => taslakKaydet(ay),
    geriAl: async () => { delete TASLAK[ay]; return true; },
  });
  GT.fiyatTaslak = {
    bekleyen,
    bosAy, // v64: js/app.js yeniAy ve js/kontrol.js: son ayın fiyatları silindiyse yeni ay açılmaz
    liste: () => Object.keys(TASLAK).filter((ay) => bekleyen(ay).length).map(oge),
    /** Program kilitlenince (js/kilit.js altKilitler): sayfa kilidi kapanır, kalan taslak atılır */
    kilitle() { for (const ay of Object.keys(TASLAK)) delete TASLAK[ay]; for (const ay of Object.keys(VAZ)) delete VAZ[ay]; const d = GT.app.durum.fiyatlar; if (d) d.kilit = false; },
  };

  const sayfaAcik = (dr) => !!dr.kilit && !GT.app.anaKilitli() && !GT.app.salt;
  /** Giriş düğmeleri için: önce program kilidi, sonra sayfa kilidi açık olmalı. Kapalıysa yerini söyler */
  function izin(dr) {
    if (!GT.app.anaKontrol('Değiştirmek için önce')) return false;
    if (sayfaAcik(dr)) return true;
    const b = document.querySelector('#icerik .fy-kilit .te-kld');
    if (b) { b.classList.remove('bak'); void b.offsetWidth; b.classList.add('bak'); setTimeout(() => b.classList.remove('bak'), 1800); }
    u.toast('Bu sayfa kilitli. Değiştirmek için sağ üstteki "Sayfa" kilidini açın.', 'uyari');
    return false;
  }
  /** Kaydedilmemiş taslak için karar → true: devam edilebilir */
  async function taslakSor(l, evet) {
    if (!l.length) return true;
    const c = await u.modal({
      geri: false, baslik: 'Kaydedilmemiş değişiklik',
      icerik: `<p>Şu değişiklikler henüz kaydedilmedi:</p><ul class="kl-yarim">${l.map((x) => `<li>${u.esc(x.ad)}</li>`).join('')}</ul>`,
      butonlar: [{ yazi: 'Geri dön', deger: null }, { yazi: 'Kaydetme', deger: 'at' }, { yazi: evet, tip: 'ana', deger: 'kaydet' }],
    });
    if (!c) return false;
    for (const x of l) if (!(await (c === 'kaydet' ? x.kaydet() : x.geriAl()))) return false;
    return true;
  }
  async function sayfaKilit(dr) {
    const app = GT.app;
    if (!app.anaKontrol('Bu sayfanın kilidini açmak için önce')) return;
    if (!dr.kilit) { dr.kilit = true; app.ciz(); u.toast('Fiyatlar sayfası açık: fiyatları değiştirebilirsiniz. Botaş fiyatları 💾 Kaydet ile kaydedilir.', 'ok'); return; }
    const o = document.activeElement; if (o && o.blur) o.blur(); // yazılmakta olan kutu önce taslağa geçer
    if (!(await taslakSor(GT.fiyatTaslak.liste(), 'Kaydet ve kilitle'))) return;
    for (const ay of Object.keys(VAZ)) delete VAZ[ay];
    dr.kilit = false; app.ciz(); u.toast('Fiyatlar sayfası kilitlendi', 'ok');
  }
  /** Sayfa başlığının sağındaki kilit; ne işe yaradığı üzerine gelince yazar (TÜFE sayfasındakiyle aynı biçim) */
  function sayfaKilitDugme(dr) {
    const app = GT.app, ana = app.anaKilitli(), acik = sayfaAcik(dr);
    const bas = acik ? 'Bu sayfayı kilitler' : 'Sadece bu sayfanın kilidini açar';
    const yazi = acik ? 'Fiyatlar sayfası açık. İşiniz bitince tıklayın: yalnız bu sayfa yeniden kilitlenir.'
      : ana ? 'Önce sağ üstteki program kilidini açın; sonra buraya tıklayınca yalnız Fiyatlar sayfasında giriş açılır.'
        : 'Botaş ve LNG/CNG birim fiyatları yanlışlıkla değişmesin diye kapalıdır. Tıklayınca yalnız bu sayfada giriş açılır; diğer sayfalar etkilenmez.';
    const k = u.el(`<span class="te-kilitler fy-kilit"><span class="te-kl"><button type="button" class="te-kld sayfa${acik ? ' acik' : ''}"${app.girisOz()} aria-pressed="${!acik}" aria-label="Sayfa kilidi: ${acik ? 'açık. Bu sayfayı kilitler' : 'kilitli. Sadece bu sayfanın kilidini açar'}" aria-describedby="fy-kl-balon">${GT.ikon(acik ? 'kilit-acik' : 'kilit', 'te-asma')}<span>Sayfa</span></button><span class="te-balon" role="tooltip" id="fy-kl-balon"><b>${bas}</b>${yazi}</span></span></span>`);
    k.querySelector('button').onclick = () => sayfaKilit(dr);
    k.addEventListener('keydown', (e) => { if (e.key === 'Escape') k.classList.add('sus'); });
    for (const ev of ['mouseleave', 'focusout']) k.addEventListener(ev, () => k.classList.remove('sus'));
    return k;
  }

  // ---------- Botaş birim fiyatları ----------
  // v63 (kullanıcı istedi): tablonun üstünde tek sıra: ‹ ay › · Yeni ay aç · (kaydedilmemiş değişiklik + 💾 Kaydet) · birim · Kopyala.
  // Ay adının altında açıklama, "Önceki ayı referans al" düğmesi ve "Botaş fiyat geçmişi" bağlantısı yok (geçmiş kendi sekmesinde).
  // Önceki aydan farklı fiyatı olan satır kırmızıdır.
  // v64 (kullanıcı istedi): sayfa ve ay açıkken her satırın sonunda 🗑 (o satırın fiyatını siler), fiyat sütunu başlığında ⇣ (seçili
  // satırın değerini alttaki satırlara yazar), sağda uyarılı "Ay fiyatını sil" ve ay boşken "<önceki ay> fiyatlarını getir".
  // Yeni ay aç yalnız sıradaki ayı açar ve önceki ayın fiyatlarını getirir; son ayın fiyatları silindiyse önce o ayı doldurur.
  function botasFiyat(kap, ay, dr, bs) {
    const app = GT.app, h = GT.h, a = GT.S.ana;
    const onceki = u.ayKaydir(ay, -1);
    const acik = sayfaAcik(dr), ayKapali = app.kilitli(ay), duzen = acik && !ayKapali;
    const aylar = GT.store.aylar(), i = aylar.indexOf(ay), son = app.sonAy();
    const geri = i > 0 ? aylar[i - 1] : null, ileri = i >= 0 && i < aylar.length - 1 ? aylar[i + 1] : null;
    const kats = a.kategoriler.map((k) => k.ad);
    // cari ay açıkken girilmemiş fiyatlar önceki aydan taslağa gelir (Vazgeç ya da sil denince bu oturumda yeniden gelmez; fiyatı silinen ay hiç gelmez)
    if (duzen && ay === son && !VAZ[ay]) refDoldur(ay);
    const yeniIpucu = !son ? 'Yeni ay açar' : bosAy(son) ? `${u.ayAd(son)} Botaş fiyatları boş: önce ${u.ayAd(u.ayKaydir(son, -1))} fiyatları bu aya getirilir`
      : `Sıradaki ay ${u.ayAd(u.ayKaydir(son, 1))} açılır; ${u.ayAd(son)} Botaş fiyatları yeni aya gelir, kontrol edip 💾 Kaydet'e basarsınız`;
    const ust = u.el(`<div class="fy-ay">
      <div class="fy-ay-gez">
        <button type="button" class="fy-ok" data-is="geri" ${geri ? `aria-label="Önceki ay: ${u.ayAd(geri)}" title="${u.ayAd(geri)}"` : 'disabled aria-label="Önceki ay yok"'}>‹</button>
        <b class="fy-ay-ad">${u.ayAd(ay)}</b>
        <button type="button" class="fy-ok" data-is="ileri" ${ileri ? `aria-label="Sonraki ay: ${u.ayAd(ileri)}" title="${u.ayAd(ileri)}"` : 'disabled aria-label="Son açılan ay"'}>›</button>
      </div>${app.salt ? '' : `
      <button type="button" class="btn ana fy-yeni" data-is="yeni" title="${u.esc(yeniIpucu)}">${GT.ikon('takvim')} Yeni ay aç</button>`}
      <div class="fy-bekle" role="status" aria-live="polite"></div>
      <div class="fy-sag">${duzen ? `<button type="button" class="btn kucuk fy-getir" data-is="getir" hidden title="${u.ayAd(onceki)} Botaş fiyatları aynen bu aya gelir; kontrol edip 💾 Kaydet'e basarsınız">${GT.ikon('kopya')} ${u.ayAd(onceki)} fiyatlarını getir</button>
        <button type="button" class="btn kucuk fy-sil" data-is="sil" hidden title="${u.ayAd(ay)} Botaş birim fiyatlarının tamamını siler (önce uyarır)">🗑 Ay fiyatını sil</button>` : ''}</div>
    </div>`);
    const bekle = ust.querySelector('.fy-bekle'), sil = ust.querySelector('.fy-sil'), getir = ust.querySelector('.fy-getir');
    if (bs) ust.querySelector('.fy-sag').appendChild(bs);
    function durumCiz() {
      const n = bekleyen(ay).length;
      bekle.classList.toggle('var', !!n);
      bekle.innerHTML = n ? `<span class="fy-b-yazi"><b>${n} kullanım amacı kaydedilmedi</b> · kontrol edip kaydedin</span><button type="button" class="btn kucuk" data-is="vazgec">Vazgeç</button><button type="button" class="btn ana kucuk" data-is="kaydet">💾 Kaydet</button>` : '';
      if (sil) sil.hidden = !app.duzeltAcik(ay) || !!n || kats.every((k) => gorunen(ay, k).yok);
      if (getir) getir.hidden = !!n || !bosAy(ay) || !kats.some((k) => ham(onceki, k));
    }
    durumCiz();
    async function ayaGit(hedef) {
      if (bekleyen(ay).length && !(await taslakSor([oge(ay)], 'Kaydet ve geç'))) return;
      app.ayDegistir(hedef);
    }
    const isler = {
      geri: () => geri && ayaGit(geri),
      ileri: () => ileri && ayaGit(ileri),
      // v64: yalnız sıradaki ay açılır (ay seçilmez, TÜFE sorulmaz: js/app.js yeniAy); son ayın fiyatları silindiyse önce o ay doldurulur
      yeni: async () => {
        if (!izin(dr)) return;
        if (bekleyen(ay).length && !(await taslakSor([oge(ay)], 'Kaydet ve devam et'))) return;
        const s0 = app.sonAy();
        if (s0 && bosAy(s0)) {
          if (!app.kilitKontrol(s0)) return;
          const n = refDoldur(s0, true); delete VAZ[s0];
          if (ay !== s0) app.ayDegistir(s0); else app.ciz();
          u.toast(`${u.ayAd(s0)} Botaş fiyatları boştu; ${u.ayAd(u.ayKaydir(s0, -1))} fiyatları getirildi${n ? ` (${n} kullanım amacı)` : ''}. Değişeni düzeltip 💾 Kaydet'e basın; sıradaki ay ondan sonra açılır.`, 'ok');
          return;
        }
        await app.yeniAy({ hazirla: (yeni) => { delete VAZ[yeni]; return refDoldur(yeni, true) ? `${u.ayAd(u.ayKaydir(yeni, -1))} Botaş fiyatları getirildi; değişeni düzeltip 💾 Kaydet'e basın` : ''; } });
      },
      kaydet: () => { if (izin(dr) && taslakKaydet(ay)) app.ciz(); },
      vazgec: async () => {
        if (!(await u.onay(`${u.ayAd(ay)} Botaş fiyatlarındaki ${bekleyen(ay).length} değişiklik kaydedilmeden geri alınsın mı?`, { evet: 'Geri al', tehlike: true }))) return;
        delete TASLAK[ay]; VAZ[ay] = true; app.ciz();
      },
      // v64: fiyatı silinmiş (boş) aya önceki ayın fiyatlarını getirir
      getir: () => {
        if (!izin(dr) || !app.kilitKontrol(ay)) return;
        const n = refDoldur(ay, true); delete VAZ[ay]; app.ciz();
        u.toast(n ? `${u.ayAd(onceki)} Botaş fiyatları ${u.ayAd(ay)} için getirildi (${n} kullanım amacı). Değişeni düzeltip 💾 Kaydet'e basın.` : `${u.ayAd(onceki)} ayında Botaş fiyatı yok`, n ? 'ok' : 'uyari');
      },
      // v64: ayın bütün fiyatlarını uyarıyla siler; alanlar boş kalır (önceki aydan devralınmaz: js/hesap.js botasFiyat)
      sil: async () => {
        if (!izin(dr) || !app.kilitKontrol(ay)) return;
        const n = kats.filter((k) => !gorunen(ay, k).yok).length;
        const ok = await u.modal({
          geri: false, baslik: 'Ay fiyatını sil',
          icerik: `<div class="fy-sil-uyari"><p><b>${u.ayAd(ay)} Botaş birim fiyatlarının tamamı silinecek</b> (${n} kullanım amacı).</p><ul>
            <li>Bütün fiyat alanları boşalır; ${u.ayAd(onceki)} fiyatları da gelmez.</li>
            <li>Fiyat girilene kadar bu ayın Botaş alışları fiyatsız hesaplanır ve Veri Kontrolü kırmızı yanar.</li>
            <li>Yeniden doldurmak için "${u.ayAd(onceki)} fiyatlarını getir" ya da "Yeni ay aç" düğmesine basın.</li></ul></div>`,
          butonlar: [{ yazi: 'Vazgeç', deger: false }, { yazi: 'Ay fiyatını sil', tip: 'tehlike', deger: true }],
        });
        if (!ok) return;
        const d = GT.store.donem(ay, true);
        d.botasFiyat = {}; d.botasBos = {};
        for (const k of kats) d.botasBos[k] = true;
        delete TASLAK[ay]; VAZ[ay] = true;
        GT.store.donemDegisti(ay); app.ciz();
        u.toast(`${u.ayAd(ay)} Botaş birim fiyatları silindi; alanlar boş`, 'ok');
      },
      // v64: sütun başlığındaki ⇣: seçili satırın (yoksa ilk satırın) değeri alttaki satırlara yazılır
      asagi: (b) => {
        if (!izin(dr) || !app.kilitKontrol(ay)) return;
        const k = b.dataset.alan, s = sutunlar.find((x) => x.k === k);
        const bas = sonOdak && sonOdak.k === k ? sonOdak.r : 0, kaynak = a.kategoriler[bas];
        const v = hamDeger(kaynak.ad, k), alt = a.kategoriler.slice(bas + 1);
        if (v === undefined) { u.toast(`${u.amac(kaynak.ad).ad} satırında ${s.b} boş; önce bu hücreye değer yazın`, 'uyari'); return; }
        if (!alt.length) { u.toast(`${u.amac(kaynak.ad).ad} son satır; altında satır yok`, 'uyari'); return; }
        const yz = alt.filter((r) => duzeltme || !kayitDolu(r.ad, k)); if (!yz.length) { app.doluUyar(); return; }
        for (const r of yz) yazDeger(r.ad, k, v);
        sonOdak = null; app.ciz();
        u.toast(`${s.b}: ${u.amac(kaynak.ad).ad} satırındaki ${u.fmt(GT.birim.al(v), 6)} alttaki ${yz.length} satıra yazıldı. Kontrol edip 💾 Kaydet'e basın.`, 'ok');
      },
    };
    kap.addEventListener('click', (e) => { const b = e.target.closest('[data-is]'); if (b && !b.disabled && isler[b.dataset.is]) isler[b.dataset.is](b); });
    const g = u.el('<div class="fy-grid"></div>');
    kap.appendChild(g);
    // v33 (kullanıcı istedi): bu fiyatın Botaş faturasındaki satır adı (v43'te başlığı "Fatura satırı")
    const kat2 = (kat) => Array.from(new Set((a.botasSatirlari || []).filter((t) => t.kat === kat).map((t) => t.satir))).join(' · ');
    const degisti = (kat) => bekleyen(ay).includes(kat);
    const silinecek = (kat) => !!(TASLAK[ay] && TASLAK[ay][kat] && TASLAK[ay][kat].sil);
    /** yalnız kayıtlı değerden farklı olan hücre işaretlenir (ayda hiç kayıt yoksa taslaktaki bütün fiyatlar yenidir) */
    const hucreDegisti = (kat, k) => { const t = TASLAK[ay] && TASLAK[ay][kat], r = kayitli(ay, kat); return !!t && (!r || !esit(t[k], r[k])); };
    /** v63: fiyatı (taslak dahil) önceki aydakinden farklı mı. Önceki ayda fiyat yoksa karşılaştırılmaz */
    const farkli = (kat) => { const o = h.botasFiyat(onceki, kat), f = gorunen(ay, kat); return !o.yok && !f.yok && ALAN.some((x) => Math.abs(f[x] - o[x]) > 1e-9); };
    // v76: bu aya kayıtlı fiyat doludur (kilitli); önceki aydan gelen ya da taslaktaki fiyat değiştirilebilir
    const kayitDolu = (kat, k) => { const x = kayitli(ay, kat); return !!x && app.doluMu(x[k]); }, duzeltme = app.duzeltAcik(ay);
    const fiyatSut = (b, k) => ({ b, k, tip: 'num', d: 6, dolu: (r) => kayitDolu(r.ad, k), sinif: (r) => (kayitli(ay, r.ad) || (TASLAK[ay] && TASLAK[ay][r.ad]) ? '' : 'oto'), yazAyni: (r) => !kayitli(ay, r.ad), isaret: (r) => hucreDegisti(r.ad, k),
      ipucu: (r) => { if (!farkli(r.ad)) return ''; const o = h.botasFiyat(onceki, r.ad)[k]; return `${u.ayAd(onceki)}: ${u.fmt(GT.birim.al(o), 6)}`; } });
    const satirSinifi = (r) => (silinecek(r.ad) ? 'fy-silinecek' : farkli(r.ad) ? 'fy-farkli' : '');
    const farkliYenile = () => g.querySelectorAll('table.grid tbody tr').forEach((tr, j) => {
      const r = a.kategoriler[j];
      if (r) { tr.classList.toggle('fy-silinecek', silinecek(r.ad)); tr.classList.toggle('fy-farkli', !silinecek(r.ad) && farkli(r.ad)); }
    });
    /** v64: taslağa tek değer yazar (tabloya yazınca ve ⇣ ile); silinecek satıra yazılınca silme kalkar */
    function yazDeger(kat, k, v) {
      const t = (TASLAK[ay] = TASLAK[ay] || {});
      if (!t[kat] || t[kat].sil) t[kat] = (!t[kat] && ham(ay, kat)) || { f1: 0, o1: 0, f2: null, o2: null };
      const x = t[kat], ikinci = { f1: 'f2', o1: 'o2' }[k];
      // 2. fiyat 1. fiyata eşitse (ay içinde fiyat değişmediyse) 1. fiyatla birlikte değişir
      if (ikinci && typeof x[ikinci] === 'number' && esit(x[ikinci], x[k])) x[ikinci] = v === null ? 0 : v;
      x[k] = v === null ? (k === 'f2' || k === 'o2' ? null : 0) : v;
    }
    /** v64: satırın taslaktaki ya da kayıtlı / devralınan değeri (boş 2. fiyat ve silinecek satır: undefined) */
    const hamDeger = (kat, k) => { const t = TASLAK[ay] && TASLAK[ay][kat]; if (t && t.sil) return undefined; const x = t || ham(ay, kat); return x && typeof x[k] === 'number' ? x[k] : undefined; };
    let sonOdak = null; // v64: ⇣ için son tıklanan fiyat hücresi { r, k }
    /** v64: satırın fiyatını siler (taslak; 💾 Kaydet ile kaydedilir, Vazgeç geri alır) */
    function satirSil(r) {
      if (!izin(dr) || !app.kilitKontrol(ay)) return;
      if (gorunen(ay, r.ad).yok) { u.toast(`${u.amac(r.ad).ad} satırında silinecek fiyat yok`, 'uyari'); return; }
      (TASLAK[ay] = TASLAK[ay] || {})[r.ad] = { sil: true };
      app.ciz();
      u.toast(`${u.amac(r.ad).ad} fiyatı silinecek: 💾 Kaydet'e basınca kaydedilir, Vazgeç geri alır.`, 'ok');
    }
    const sutunlar = [
      { b: 'Kullanım amacı', k: 'ad', tip: 'roText', w: 200, fmt: (v) => u.amac(v).ad },
      { b: 'Fatura satırı', k: 'kat2', tip: 'roText', w: 220, aciklama: 'Botaş faturasındaki satır adı (Botaş Alışları › Fatura satırı)' },
      { b: 'Tip', k: 'tip', tip: 'roText' },
      // v31: devralınan (italik) fiyata aynı değer yazılırsa da bu aya kaydedilir
      fiyatSut('Botaş fiyatı', 'f1'), fiyatSut('ÖTV', 'o1'), fiyatSut('2. fiyat', 'f2'), fiyatSut('2. ÖTV', 'o2'),
      { b: 'Fiyat + ÖTV', k: 'top', tip: 'ro', d: 6 },
      { b: 'Kaynak', k: 'kaynak', tip: 'roText', isaret: (r) => degisti(r.ad) },
    ];
    if (duzen && duzeltme) sutunlar.push({ b: '', k: 'sil', tip: 'btn', w: 34, yazi: '🗑', aciklama: 'Bu satırın fiyatını sil (💾 Kaydet ile kaydedilir, Vazgeç geri alır)', tik: (r) => satirSil(r) });
    GT.grid.ciz(g, kwhTablo({
      satirlar: a.kategoriler,
      kilitli: !duzen,
      arac: ust,
      satirSinif: satirSinifi,
      sutunlar,
      al(r, s) {
        if (s.k === 'ad' || s.k === 'tip') return r[s.k];
        if (s.k === 'kat2') return kat2(r.ad);
        const f = gorunen(ay, r.ad);
        if (ALAN.includes(s.k)) return f.yok ? null : f[s.k];
        if (s.k === 'top') return f.yok ? null : f.f1 + f.o1;
        if (s.k === 'kaynak') return degisti(r.ad) ? (silinecek(r.ad) ? 'Silinecek' : 'Kaydedilmedi') : kayitli(ay, r.ad) ? 'Bu ay' : f.yok ? (f.bos ? 'Boş (silindi)' : 'Girilmedi') : u.ayAd(f.kaynak) + "'dan";
        return null;
      },
      yaz(r, s, v) { yazDeger(r.ad, s.k, v); },
      degisti: () => { durumCiz(); farkliYenile(); },
    }, dr.kwh));
    // v64: fiyat sütunu başlığında ⇣ (aşağı doldur); kaynak satır son tıklanan hücreden
    if (duzen && !dr.kwh) {
      const ths = g.querySelectorAll('table.grid thead th');
      sutunlar.forEach((s, ci) => {
        if (!ALAN.includes(s.k) || !ths[ci]) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'fy-asagi'; b.dataset.is = 'asagi'; b.dataset.alan = s.k; b.textContent = '⇣';
        b.title = `${s.b}: seçili satırın değerini (seçili yoksa ilk satırınkini) alttaki bütün satırlara yazar`;
        b.setAttribute('aria-label', `${s.b} sütununu aşağı doldur`);
        ths[ci].appendChild(b);
      });
      g.addEventListener('focusin', (e) => { const inp = e.target.closest && e.target.closest('.gi'); const s = inp && sutunlar[+inp.dataset.c]; if (s && ALAN.includes(s.k)) sonOdak = { r: +inp.dataset.r, k: s.k }; });
    }
    const satir = (r) => { const f = h.botasFiyat(ay, r.ad), o = h.botasFiyat(onceki, r.ad), n = (v, x) => GT.tarife.ic.paySayi(GT.birim.al(v), 6, x); return f.yok ? null : { tip: '', h: [{ y: u.amac(r.ad).ad, kalin: true }, n(f.f1, Object.assign({ kalin: true }, GT.paylas.degisim(f.f1, o.yok ? null : o.f1, 2))), n(f.o1), n(f.f1 + f.o1, { kalin: true }), typeof f.f2 === 'number' && f.f2 ? n(f.f2) : '–'] }; };
    return () => ({ ust: GT.ozet.baslik(), baslik: 'Botaş birim fiyatları', vurgu: u.ayAd(ay), alt: `${GT.birim.ad()} · KDV hariç`, oranAltta: true, dosya: 'botas-birim-fiyat-' + ay, birimler: null,
      bolumler: [{ kolonlar: ['Kullanım amacı', 'Botaş fiyatı', 'ÖTV', 'Fiyat + ÖTV', '2. fiyat'].map((x) => ({ ad: x })), satirlar: a.kategoriler.map(satir).filter(Boolean) }], not: `▲▼ ${u.ayAd(onceki)} fiyatına göre. 2. fiyat: ay içinde fiyat değiştiyse.` });
  }

  // ---------- Hizmet bedelleri ----------
  function hizmet(kap, ay, dr) {
    const h = GT.h, a = GT.S.ana;
    const onceki = u.ayKaydir(ay, -1);
    const t = h.tufeUygulanan(ay);
    const d = GT.store.donem(ay);
    const elle = d ? Object.keys(d.hizmet).length : 0;
    kap.appendChild(GT.endeks.serit(ay)); // v46: TÜFE'nin kullanıldığı sayfalarda aynı şerit
    kap.appendChild(u.el(`<div class="uyari-kutu mavi">${u.ayAd(ay)} hizmet fiyatı = ${u.ayAd(onceki)} hizmet fiyatı × ${t === null ? '(1 + TÜFE)' : `<b>${u.fmt(1 + t, 4)}</b>`}. "Elle" sütunu doluysa o değer kullanılır (sözleşme, indirim). Bu ay ${elle} lokasyonda elle değer var.</div>`));
    const ara = u.el(`<div class="cizgi-ara">
      <label>Şirket <select name="sirket">${u.secenekler(Array.from(new Set(a.lokasyonlar.map((l) => l.sirket).filter(Boolean))), dr.sirket, 'Tümü')}</select></label>
      <label>Tedarikçi <select name="ted">${u.secenekler(Array.from(new Set(a.lokasyonlar.map((l) => l.ted).filter(Boolean))).sort(u.karsilastir), dr.ted, 'Tümü')}</select></label></div>`);
    ara.addEventListener('change', (e) => { if (e.target.name) { dr[e.target.name] = e.target.value; GT.app.ciz(); } });
    const tufeIle = u.el('<button class="btn">Elle değerleri kaldır → TÜFE ile hesapla</button>');
    tufeIle.onclick = async () => {
      if (!izin(dr)) return;
      if (!elle) { u.toast('Bu ay elle girilmiş hizmet bedeli yok'); return; }
      if (!GT.app.kilitKontrol(ay)) return;
      if (!(await u.onay(`${u.ayAd(ay)} için ${elle} lokasyondaki elle hizmet bedeli kaldırılacak ve TÜFE ile hesaplanacak. Devam?`, { evet: 'Kaldır', tehlike: true }))) return;
      d.hizmet = {}; GT.store.donemDegisti(ay); GT.app.ciz();
    };
    const sabitle = u.el('<button class="btn">Hesaplananları elle değer olarak sabitle</button>');
    sabitle.onclick = () => {
      if (!izin(dr) || !GT.app.kilitKontrol(ay)) return;
      const dd = GT.store.donem(ay, true);
      for (const l of a.lokasyonlar) if (l.aktif !== false && typeof dd.hizmet[l.id] !== 'number') dd.hizmet[l.id] = h.hizmet(ay, l.id).h;
      GT.store.donemDegisti(ay); GT.app.ciz();
    };
    if (!sayfaAcik(dr)) ara.classList.add('fy-kapali');
    ara.append(tufeIle, sabitle);
    kap.appendChild(ara);
    const satirlar = a.lokasyonlar.filter((l) => (l.aktif !== false || (d && typeof d.hizmet[l.id] === 'number')) && (!dr.sirket || l.sirket === dr.sirket) && (!dr.ted || l.ted === dr.ted));
    const g = u.el('<div></div>');
    kap.appendChild(g);
    GT.grid.ciz(g, kwhTablo({
      satirlar, bos: 'Lokasyon yok',
      kilitli: !sayfaAcik(dr) || GT.app.kilitli(ay), // v62: sayfa kilidi
      sutunlar: [
        { b: 'Lokasyon', k: 'lokasyon', tip: 'roText', w: 150 },
        { b: 'Şirket', k: 'sirket', tip: 'roText' },
        { b: 'Tedarikçi', k: 'ted', tip: 'roText' },
        { b: 'Gaz', k: 'gaz', tip: 'roText' },
        { b: `Kullanılan (${u.ayKisa(ay)})`, k: 'kul', tip: 'ro', d: 4, isaret: (l) => d && typeof d.hizmet[l.id] === 'number' },
        { b: `Önceki ay (${u.ayKisa(onceki)})`, k: 'onc', tip: 'ro', d: 4 },
        { b: 'TÜFE ile hesaplanan', k: 'hes', tip: 'ro', d: 4 },
        { b: 'Elle', k: 'elle', tip: 'num', d: 4 },
        { b: 'Elle − hesaplanan', k: 'fark', tip: 'roText', aciklama: 'Elle girilen değerin TÜFE ile hesaplanandan farkı. "aynı": elle değer formülle aynı.' },
        { b: 'Kaynak', k: 'kay', tip: 'roText' },
      ],
      al(l, s) {
        if (['lokasyon', 'sirket', 'ted', 'gaz'].includes(s.k)) return l[s.k];
        const dd = GT.S.donem[ay];
        const o = h.hizmet(onceki, l.id);
        if (s.k === 'onc') return o.h;
        if (s.k === 'hes') return o.h * (1 + (t === null ? 0 : t));
        if (s.k === 'elle') return dd && typeof dd.hizmet[l.id] === 'number' ? dd.hizmet[l.id] : null;
        if (s.k === 'fark') {
          const e = dd && typeof dd.hizmet[l.id] === 'number' ? dd.hizmet[l.id] : null, hs = o.h * (1 + (t === null ? 0 : t));
          if (e === null || !(hs > 0)) return '';
          const f = e / hs - 1;
          return Math.abs(f) < 0.0005 ? 'aynı' : (f > 0 ? '+' : '−') + u.fmtYuzde(Math.abs(f), 2);
        }
        const c = h.hizmet(ay, l.id);
        if (s.k === 'kul') return c.h;
        if (s.k === 'kay') return c.manuel ? 'Elle' : c.eksik ? 'Başlangıç değeri yok' : c.tufeEksik ? 'TÜFE eksik' : 'TÜFE ile';
        return null;
      },
      yaz(l, s, v) {
        const dd = GT.store.donem(ay, true);
        if (v === null) delete dd.hizmet[l.id]; else dd.hizmet[l.id] = v;
      },
      degisti: () => GT.store.donemDegisti(ay),
    }, dr.kwh));
    return () => {
      const n = (v, x) => GT.tarife.ic.paySayi(GT.birim.al(v), GT.birim.bas(4), x), sir = Array.from(new Set(satirlar.map((l) => l.sirket)));
      return { ust: GT.ozet.baslik(), baslik: 'LNG / CNG hizmet birim fiyatları', vurgu: [dr.sirket, dr.ted].filter(Boolean).join(' · ') || 'Bütün lokasyonlar', alt: `${u.ayAd(ay)} · ${GT.birim.ad()} · KDV hariç`, oranAltta: true, dosya: 'hizmet-birim-fiyat-' + ay, birimler: null,
        bolumler: [{ kolonlar: [{ ad: 'Lokasyon' }, { ad: 'Tedarikçi', sol: true }, { ad: 'Gaz', sol: true }, { ad: u.ayKisa(ay) }, { ad: u.ayKisa(onceki) }, { ad: 'Kaynak', sol: true }],
          satirlar: sir.flatMap((s) => [{ tip: 'grup', h: [s, '', '', '', '', ''] }].concat(satirlar.filter((l) => l.sirket === s).map((l) => { const c = h.hizmet(ay, l.id), o = h.hizmet(onceki, l.id); return { tip: 'alt', h: [l.lokasyon, l.ted || '', l.gaz || '', c.h ? n(c.h, Object.assign({ kalin: true }, GT.paylas.degisim(c.h, o.h || null, 2))) : '–', o.h ? n(o.h) : '–', c.manuel ? 'Elle' : c.eksik ? '–' : 'TÜFE'] }; }))) }],
        not: `${u.ayAd(h.tufeKaynakAy(ay))} TÜFE ${t === null ? 'girilmedi' : u.fmtYuzde(t)}. ▲▼ önceki aya göre.` };
    };
  }

  GT.sayfalar.fiyatlar = {
    ayBagli: true,
    ciz(kap, ay) {
      const app = GT.app, dr = durum();
      const bas = app.baslik(kap, 'Fiyat listeleri', `${u.ayAd(ay)} · Botaş fiyatları, LNG/CNG hizmet ve sistem kullanım bedelleri · TÜFE ayrı sayfada`, [GT.kontrol.dugme(ay), ['hizmet', 'bedel', 'skb', 'il', 'skbtum'].includes(dr.sekme) ? null : { yazi: '📉 TÜFE →', tik: () => app.git('tufe') }]); // v46: o sekmelerde TÜFE şeridinin kendi düğmesi var
      const sek = u.el('<div class="sekmeler"><button data-s="botas">Botaş birim fiyatları giriş</button><button data-s="gecmis">Botaş fiyat geçmişi</button><button data-s="hizmet">LNG/CNG Hizmet fiyatı giriş</button><button data-s="bedel">SKB / Hizmet bedelleri</button><button data-s="il">Dağıtım Şirketi Bazlı tüm fiyatlar</button><button data-s="skbtum" title="Bütün şirketlerin 2005’ten bugüne sistem kullanım bedelleri, uzun liste; Excel’e hazır">Tüm SKB · Excel</button></div>');
      if (dr.sekme === 'skb') dr.sekme = 'bedel'; // v41'deki adı
      if (!sek.querySelector(`[data-s="${dr.sekme}"]`)) dr.sekme = 'botas';
      sek.querySelector(`[data-s="${dr.sekme}"]`).classList.add('aktif');
      sek.onclick = (e) => { const b = e.target.closest('button'); if (b) { dr.sekme = b.dataset.s; app.ciz(); } };
      kap.appendChild(sek);
      { const ak = sek.querySelector('.aktif'); if (ak.offsetLeft + ak.offsetWidth > sek.offsetLeft + sek.clientWidth) sek.scrollLeft = ak.offsetLeft - sek.offsetLeft - 12; } // dar ekranda seçili sekme görünsün
      const alan = u.el('<div></div>');
      kap.appendChild(alan);
      const giris = dr.sekme === 'botas' || dr.sekme === 'hizmet';
      if (giris) {
        // v44 (kullanıcı istedi): üstte yalnız çevirme simgesi; tablodaki Sm3 rakamları yerinde kWh olur, sütun eklenmez
        const bs = u.el(`<div class="tg-ust-birim">${dr.kwh ? `<span class="kucuk soluk">Sm3 fiyatı ÷ ${u.fmt(GT.birim.KATSAYI, 2)}${app.salt ? '' : ' · giriş Sm3 fiyatıyla yapılır'}</span>` : ''}${u.birimRozet(dr.kwh ? 'kwh' : 'fiyat')}<button type="button" class="cevir-btn" data-cevir title="${dr.kwh ? 'Rakamları yeniden Sm3 fiyatı olarak göster' : 'Tablodaki Sm3 fiyatlarını kWh fiyatına çevir (÷ 10,64)'}">${GT.birim.cevirSimge}${dr.kwh ? 'Sm3 göster' : 'kWh göster'}</button></div>`);
        bs.querySelector('[data-cevir]').onclick = () => { dr.kwh = !dr.kwh; app.ciz(); const b = document.querySelector('#icerik [data-cevir]'); if (b) b.focus({ preventScroll: true }); };
        if (dr.sekme !== 'botas') alan.appendChild(bs);
        else alan.bs = bs; // v63: Botaş ekranında birim düğmesi tablonun üstündeki tek sıradadır
      }
      if (dr.sekme === 'bedel' || dr.sekme === 'il' || dr.sekme === 'skbtum') alan.appendChild(GT.endeks.serit(ay)); // v46: bu bedellerde kullanılan TÜFE
      const girisPaylas = (f) => () => GT.birim.ile(dr.kwh ? 'kwh' : 'sm3', f); // paylaşılan tablo ekrandaki birimdedir
      const paylas = dr.sekme === 'botas' ? girisPaylas(botasFiyat(alan, ay, dr, alan.bs)) : dr.sekme === 'gecmis' ? GT.tarife.fiyatSayfasi(alan, ay) : dr.sekme === 'bedel' ? GT.tarife.hizmetSayfasi(alan, ay) : dr.sekme === 'il' ? GT.tarife.ilSayfasi(alan, ay) : dr.sekme === 'skbtum' ? GT.tarife.skbTumSayfasi(alan, ay) : girisPaylas(hizmet(alan, ay, dr));
      // v42 (kullanıcı istedi): sağ üstte, ekranda görünenin tamamını paylaşan düğme
      if (paylas) bas.querySelector('.araclar').appendChild(GT.paylas.buton(paylas, 'Sayfayı paylaş'));
      // v62 (kullanıcı istedi): giriş sekmelerinde sayfa kilidi en sağda; önce program kilidi açılır
      if (giris && !app.salt) bas.querySelector('.araclar').appendChild(sayfaKilitDugme(dr));
    },
  };
})();
