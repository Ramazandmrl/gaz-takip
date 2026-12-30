/* Tanımlar: şirketler, tedarikçiler, lokasyonlar, kategoriler, Botaş satırları, listeler ve genel ayarlar */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const EH = ['Evet', 'Hayır'];
  const evetHayir = { al: (v) => (v === false ? 'Hayır' : 'Evet'), yaz: (v) => v !== 'Hayır' };

  function durum() {
    const d = (GT.app.durum.tanimlar = GT.app.durum.tanimlar || {});
    if (!d.sekme) d.sekme = 'giris';
    return d;
  }
  const A = () => GT.S.ana;

  /** Genel liste düzenleyici */
  function liste(kap, { veri, sutunlar, ekle, sil, bilgi, satirRenk }) {
    if (bilgi) kap.appendChild(u.el(`<div class="uyari-kutu mavi">${bilgi}</div>`));
    const ara = u.el('<div class="cizgi-ara"></div>');
    if (ekle) { const b = GT.app.girisBagla(u.el('<button class="btn ana">＋ Ekle</button>')); b.onclick = ekle; ara.appendChild(b); }
    ara.appendChild(u.el(`<span class="kucuk soluk">${GT.app.anaKilitli() ? 'Program kilitli. Değiştirmek için sağ üstteki kilidi açın.' : 'Değişiklikler otomatik kaydedilir. Excel\'den sütun yapıştırılabilir.'}</span>`));
    kap.appendChild(ara);
    const g = u.el('<div></div>');
    kap.appendChild(g);
    const sut = sutunlar.slice();
    if (sil) sut.push({ b: '', k: '_sil', tip: 'btn', yazi: '🗑', aciklama: 'Sil', tik: (r) => (GT.app.anaKilitli() || GT.app.duzeltAcik('ana') || GT.app.yeniSatir(r) ? sil(r) : GT.app.doluUyar()) }); // v76: dolu kayıt silinmez
    GT.grid.ciz(g, {
      tanim: true, satirlar: veri, sutunlar: sut, satirRenk,
      kilitli: false,
      satirSinif: (r) => (r.aktif === false ? 'pasif' : ''),
      al(r, s) { return s.al ? s.al(r) : r[s.k] === undefined ? null : r[s.k]; },
      yaz(r, s, v) { if (s.yaz) s.yaz(r, v); else r[s.k] = v; },
      degisti: () => GT.store.anaDegisti(),
    });
  }

  async function form(baslik, alanlar) {
    const ic = u.el(`<div class="form">${alanlar.map((a) => `<label>${u.esc(a.b)}${a.sec ? `<select name="${a.k}">${u.secenekler(a.sec, a.v || '', a.bos)}</select>` : `<input type="text" name="${a.k}" value="${u.esc(a.v || '')}" ${a.sayi ? 'inputmode="decimal"' : ''}>`}</label>`).join('')}</div>`);
    return u.modal({ baslik, icerik: ic, butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: '💾 Kaydet', tip: 'ana', dogrula: (c) => alanlar.filter((a) => a.zorunlu).every((a) => { const ok = String(c.querySelector(`[name=${a.k}]`).value).trim(); if (!ok) u.toast(a.b + ' boş olamaz', 'hata'); return ok; }), deger: (c) => { const o = {}; alanlar.forEach((a) => { o[a.k] = String(c.querySelector(`[name=${a.k}]`).value).trim(); }); return o; } }] });
  }
  function kullanimVar(fn) { for (const ay of Object.keys(GT.S.donem)) { const d = GT.S.donem[ay]; if (d && fn(d)) return ay; } return null; }

  // ---------- şirket yeniden adlandırma (tüm aylarda) ----------
  async function sirketAdDegistir(s) {
    if (!GT.app.anaKontrol()) return;
    if (!GT.app.duzeltAcik('ana')) { GT.app.doluUyar(); return; } // v76: dolu kayıt yalnız düzeltme açıkken değişir
    const r = await form(`"${s.ad}" yeniden adlandır`, [{ b: 'Yeni ad', k: 'ad', v: s.ad, zorunlu: true }]);
    if (!r || r.ad === s.ad) return;
    if (A().sirketler.some((x) => x.ad === r.ad)) { u.bilgi('Bu adda bir şirket zaten var.'); return; }
    const eski = s.ad, yeni = r.ad;
    // tüm aylardaki anahtarlar yeni ada taşınır (tutarlar değişmez); kilitli aylar da bu nedenle güncellenir
    if (GT.app.kullanicilar().length && !(await GT.app.yetkiIste(`"${eski}" tüm aylarda "${yeni}" olarak yeniden adlandırılsın mı`))) return;
    s.ad = yeni;
    A().lokasyonlar.forEach((l) => { if (l.sirket === eski) l.sirket = yeni; });
    // kapanış takip: şirket sorumluları ve seçili şirketlerin konuları (v27)
    if (A().takipAtama && A().takipAtama[eski]) { A().takipAtama[yeni] = A().takipAtama[eski]; delete A().takipAtama[eski]; }
    Object.values(A().takipKonu || {}).forEach((k) => { if (Array.isArray(k.sirketler)) k.sirketler = k.sirketler.map((x) => (x === eski ? yeni : x)); });
    GT.store.serbestIslem(() => {
      for (const ay of Object.keys(GT.S.donem)) {
        const d = GT.S.donem[ay]; if (!d) continue;
        let degisti = false;
        if (d.botas && d.botas[eski]) { d.botas[yeni] = d.botas[eski]; delete d.botas[eski]; degisti = true; }
        if (d.takip && d.takip[eski]) { d.takip[yeni] = d.takip[eski]; delete d.takip[eski]; degisti = true; }
        if (d.takipNot && d.takipNot[eski]) { d.takipNot[yeni] = d.takipNot[eski]; delete d.takipNot[eski]; degisti = true; }
        (d.revize || []).forEach((x) => { if (x.sirket === eski) { x.sirket = yeni; degisti = true; } });
        for (const k of Object.keys(d.odeme || {})) { const p = k.split('|'); if (p[0] === 'botas' && p[1] === eski) { d.odeme['botas|' + yeni + '|' + p[2]] = d.odeme[k]; delete d.odeme[k]; degisti = true; } }
        if (degisti) GT.store.donemDegisti(ay);
      }
    });
    GT.store.anaDegisti();
    u.toast(`"${eski}" → "${yeni}" tüm aylarda güncellendi`, 'ok');
    GT.app.ciz();
  }

  // ---------- sisteme giriş: kullanıcılar ----------
  /** Kullanıcı tanımlarını değiştirmek için: yetkili varsa yetkili PIN'i gerekir */
  async function kullaniciYetki(neden) {
    const app = GT.app;
    if (!app.anaKontrol()) return false;
    if (!app.kullanicilar().some((k) => k.rol === 'yetkili')) return true;
    return app.yetkiIste(neden);
  }
  async function pinSor(baslik) {
    const ic = u.el(`<div class="form"><label>Yeni PIN (en az 4 hane)<input type="password" name="p1" inputmode="numeric" autocomplete="new-password"></label>
      <label>PIN tekrar<input type="password" name="p2" inputmode="numeric" autocomplete="new-password"></label></div>`);
    return u.modal({
      baslik, icerik: ic,
      butonlar: [{ yazi: 'Vazgeç', deger: null }, {
        yazi: '💾 Kaydet', tip: 'ana',
        dogrula: (c) => { const a = c.querySelector('[name=p1]').value.trim(), b = c.querySelector('[name=p2]').value.trim(); if (a.length < 4) { u.toast('PIN en az 4 hane olmalı', 'hata'); return false; } if (a !== b) { u.toast('PIN\'ler aynı değil', 'hata'); return false; } return true; },
        deger: (c) => c.querySelector('[name=p1]').value.trim(),
      }],
    });
  }
  function girisSekmesi(kap) {
    const app = GT.app, a = A();
    if (!Array.isArray(a.kullanicilar)) a.kullanicilar = [];
    const k = app.kullanici();
    const yetkiliVar = a.kullanicilar.some((x) => x.rol === 'yetkili' && x.aktif !== false);
    kap.appendChild(u.el(`<div class="giris-kart kart">
      <div class="giris-logo"><img src="icons/icon-192.png" alt=""><div><b>Sisteme giriş</b><span class="soluk">${k ? `Oturum açık: <b>${u.esc(k.ad)}</b> (${k.rol === 'yetkili' ? 'yetkili' : 'kullanıcı'}) · ${app.cihaz()}` : a.kullanicilar.length ? 'Oturum kapalı' : 'Henüz kullanıcı tanımlanmadı: program girişsiz açılıyor'}</span></div>
        <span class="bosluk"></span><button class="btn ${k ? '' : 'ana'}" data-i="oturum">${k ? 'Çıkış yap' : a.kullanicilar.length ? 'Giriş yap' : ''}</button></div>
      <ul class="giris-bilgi">
        <li><b>Kullanıcı</b> programı açar, cari ayda giriş yapar. Yaptığı her değişiklik adıyla kaydedilir (Ayarlar › Değişiklik geçmişi).</li>
        <li><b>Yetkili</b> kilitli geçmiş ayları sayfadaki ay kilidinden açabilir, kapanış başlık kilidini kaldırabilir, kullanıcı ekleyip PIN değiştirebilir.</li>
        <li>PIN yanlışlıkla yapılan değişikliklere karşı bir korumadır; verinin asıl güvenliği GitHub erişim anahtarıdır (anahtarı olmayan veriye ulaşamaz).</li>
        ${yetkiliVar ? '' : '<li class="uyari-metin">Henüz yetkili yok: geçmiş ay kilidi şu an basit bir onayla açılıyor. En az bir yetkili tanımlayın.</li>'}
      </ul></div>`));
    kap.querySelector('[data-i=oturum]').onclick = async () => {
      if (k) { if (await u.onay(`${k.ad} oturumu kapatılsın mı?`, { evet: 'Çıkış yap' })) app.cikis(); }
      else if (a.kullanicilar.length) { await app.girisEkrani(false); app.ciz(); }
    };
    if (!a.kullanicilar.length) kap.querySelector('[data-i=oturum]').remove();

    const ara = u.el('<div class="cizgi-ara"><button class="btn ana">＋ Kullanıcı ekle</button><span class="kucuk soluk">Kullanıcı eklendiğinde program açılışta giriş ister. Her kişiye ayrı kullanıcı açın.</span></div>');
    app.girisBagla(ara.querySelector('button')).onclick = async () => {
      if (!(await kullaniciYetki('Yeni kullanıcı eklensin mi'))) return;
      const r = await form('Yeni kullanıcı', [{ b: 'Ad Soyad', k: 'ad', zorunlu: true }, { b: 'Rol', k: 'rol', sec: [{ v: 'kullanici', y: 'Kullanıcı' }, { v: 'yetkili', y: 'Yetkili' }], v: a.kullanicilar.length ? 'kullanici' : 'yetkili' }]);
      if (!r) return;
      if (a.kullanicilar.some((x) => u.trLower(x.ad) === u.trLower(r.ad))) { u.bilgi('Bu adda bir kullanıcı zaten var.'); return; }
      const pin = await pinSor(`${r.ad} için PIN`);
      if (!pin) return;
      a.kullanicilar.push({ ad: r.ad, rol: r.rol || 'kullanici', pin: app.pinOzet(r.ad, pin), aktif: true });
      GT.store.anaDegisti();
      if (!app.kullanici()) { localStorage.setItem('gt.kullanici', r.ad); localStorage.setItem('gt.sonKullanici', r.ad); }
      u.toast(`${r.ad} eklendi`, 'ok');
      app.ciz();
    };
    kap.appendChild(ara);
    const g = u.el('<div></div>');
    kap.appendChild(g);
    GT.grid.ciz(g, {
      satirlar: a.kullanicilar, kilitli: false, bos: 'Kullanıcı yok',
      satirSinif: (r) => (r.aktif === false ? 'pasif' : ''),
      sutunlar: [
        { b: 'Kullanıcı', k: 'ad', tip: 'roText', w: 160 },
        { b: 'Rol', k: 'rol', tip: 'roText', fmt: (v) => (v === 'yetkili' ? '🔐 Yetkili' : 'Kullanıcı') },
        { b: 'Durum', k: 'aktif', tip: 'roText', fmt: (v) => (v === false ? 'Pasif' : 'Aktif') },
        { b: 'Son giriş', k: '_son', tip: 'roText' },
        { b: '', k: '_rol', tip: 'btn', yazi: '⇄ Rol', aciklama: 'Yetkili / kullanıcı değiştir', yazar: false, tik: async (r) => {
          if (!(await kullaniciYetki(`${r.ad} rolü değiştirilsin mi`))) return;
          const yeni = r.rol === 'yetkili' ? 'kullanici' : 'yetkili';
          if (yeni === 'kullanici' && a.kullanicilar.filter((x) => x.rol === 'yetkili' && x.aktif !== false).length === 1) { u.bilgi('Son yetkilinin rolü değiştirilemez. Önce başka bir yetkili ekleyin.'); return; }
          r.rol = yeni; GT.store.anaDegisti(); app.ciz();
        } },
        { b: '', k: '_pin', tip: 'btn', yazi: '🔑 PIN', aciklama: 'PIN değiştir', yazar: false, tik: async (r) => {
          const ben = app.kullanici();
          if (!app.anaKontrol() || (!(ben && ben.ad === r.ad) && !(await kullaniciYetki(`${r.ad} PIN'i değiştirilsin mi`)))) return;
          const pin = await pinSor(`${r.ad} için yeni PIN`);
          if (!pin) return;
          r.pin = app.pinOzet(r.ad, pin); GT.store.anaDegisti(); u.toast('PIN değiştirildi', 'ok');
        } },
        { b: '', k: '_akt', tip: 'btn', yazi: '⏻', aciklama: 'Aktif / pasif', yazar: false, tik: async (r) => {
          if (!(await kullaniciYetki(`${r.ad} ${r.aktif === false ? 'aktif' : 'pasif'} yapılsın mı`))) return;
          if (r.aktif !== false && r.rol === 'yetkili' && a.kullanicilar.filter((x) => x.rol === 'yetkili' && x.aktif !== false).length === 1 && a.kullanicilar.filter((x) => x.aktif !== false).length > 1) { u.bilgi('Son yetkili pasif yapılamaz.'); return; }
          r.aktif = r.aktif === false; GT.store.anaDegisti(); app.ciz();
        } },
        { b: '', k: '_sil', tip: 'btn', yazi: '🗑', aciklama: 'Sil', yazar: false, tik: async (r) => {
          if (!(await kullaniciYetki(`${r.ad} silinsin mi`))) return;
          if (r.rol === 'yetkili' && a.kullanicilar.filter((x) => x.rol === 'yetkili').length === 1 && a.kullanicilar.length > 1) { u.bilgi('Son yetkili silinemez.'); return; }
          if (!(await u.onay(`${r.ad} kullanıcısı silinsin mi?${a.kullanicilar.length === 1 ? '\nSon kullanıcı silinince program girişsiz açılır.' : ''}`, { evet: 'Sil', tehlike: true }))) return;
          a.kullanicilar.splice(a.kullanicilar.indexOf(r), 1);
          if (localStorage.getItem('gt.kullanici') === r.ad) localStorage.removeItem('gt.kullanici');
          GT.store.anaDegisti(); app.ciz();
        } },
      ],
      al(r, s) {
        if (s.k === '_son') { const x = (a.girisler || []).find((g2) => g2.ad === r.ad); return x ? `${u.tarih(x.t)} ${u.saat(new Date(x.t))} · ${x.c || ''}` : '—'; }
        return r[s.k];
      },
      yaz() {},
    });
    const girisler = (a.girisler || []).slice(0, 25);
    kap.appendChild(u.el(`<div class="kart"><h3>🕘 Son girişler</h3>${GT.grid.tabloHtml([
      { b: 'Kullanıcı', k: 'ad' }, { b: 'Tarih', f: (x) => u.tarih(x.t) }, { b: 'Saat', f: (x) => u.saat(new Date(x.t)) }, { b: 'Cihaz', k: 'c' },
    ], girisler, { bos: 'Henüz giriş kaydı yok' })}</div>`));
  }

  const SEKMELER = {
    giris: { ad: '🔐 Sisteme giriş', ciz: girisSekmesi },
    sirketler: {
      ad: 'Şirketler',
      ciz(kap) {
        liste(kap, {
          veri: A().sirketler,
          bilgi: 'Grup: ödeme tablosunda ara toplam alınacak şirket grubu ("Diğer" grubu özetlerde şirket adlarıyla, ör. Yalova & Çorlu, yazılır). Sıra: tablolardaki sıralama. Renk: Botaş ve LNG/CNG tablolarında şirketi ayırt eden renk. Pasif şirketler yeni aylarda gösterilmez.',
          satirRenk: (r) => u.sirketRenk(r.ad),
          sutunlar: [
            { b: 'Şirket', k: 'ad', tip: 'roText', w: 130 },
            { b: '', k: '_ad', tip: 'btn', yazi: '✎', aciklama: 'Yeniden adlandır (tüm aylarda)', tik: (s) => sirketAdDegistir(s) },
            { b: 'Renk', k: 'renk', tip: 'renk', serbest: true, al: (r) => r.renk || u.sirketRenk(r.ad), yaz: (r, v) => { r.renk = v; } },
            { b: 'Şirket kodu (Şk)', k: 'sk', tip: 'num', d: 0, fmt: (v) => (v === null || v === undefined ? '' : String(v)) },
            { b: 'Grup', k: 'grup', tip: 'text' },
            { b: 'Sıra', k: 'sira', tip: 'num', serbest: true, d: 0, fmt: (v) => (v === null || v === undefined ? '' : String(v)) },
            { b: 'Aktif', k: 'aktif', tip: 'sel', serbest: true, sec: EH, al: (r) => evetHayir.al(r.aktif), yaz: (r, v) => { r.aktif = evetHayir.yaz(v); } },
          ],
          ekle: async () => {
            const r = await form('Yeni şirket', [{ b: 'Şirket adı', k: 'ad', zorunlu: true }, { b: 'Şirket kodu (Şk)', k: 'sk', sayi: true }, { b: 'Grup', k: 'grup', v: A().ayarlar.anaSirket || 'Enerya' }]);
            if (!r) return;
            if (A().sirketler.some((x) => u.trLower(x.ad) === u.trLower(r.ad))) { u.bilgi('Bu şirket zaten var.'); return; }
            A().sirketler.push({ ad: r.ad, sk: u.parseNum(r.sk) || null, grup: r.grup, sira: A().sirketler.length + 1, aktif: true });
            GT.store.anaDegisti(); GT.app.ciz();
          },
          sil: async (s) => {
            const ay = kullanimVar((d) => (d.botas && d.botas[s.ad]) || (d.revize || []).some((x) => x.sirket === s.ad));
            if (ay) { u.bilgi(`"${s.ad}" ${u.ayAd(ay)} verilerinde kullanılıyor; silmek yerine "Aktif: Hayır" yapın.`); return; }
            if (!(await u.onay(`"${s.ad}" silinsin mi?`, { evet: 'Sil', tehlike: true }))) return;
            A().sirketler.splice(A().sirketler.indexOf(s), 1); GT.store.anaDegisti(); GT.app.ciz();
          },
        });
      },
    },
    tedarikciler: {
      ad: 'Tedarikçiler',
      ciz(kap) {
        liste(kap, {
          veri: A().tedarikciler,
          bilgi: 'Cari: ödeme tablosundaki cari kodu. Hesap: 153 alış hesabı; 621 gaz bedeli, 740 hizmet bedeli hesapları (icmal fatura girişi).',
          sutunlar: [
            { b: 'Tedarikçi', k: 'ad', tip: 'roText', w: 130 },
            { b: 'Gaz türü', k: 'gaz', tip: 'sel', sec: () => A().listeler.gazTuru || [] },
            { b: 'Cari kod', k: 'cari', tip: 'text' },
            { b: '153 hesap', k: 'hesap', tip: 'text' },
            { b: '621 hesap', k: 'hesap621', tip: 'text' },
            { b: '740 hesap', k: 'hesap740', tip: 'text' },
            { b: 'Aktif', k: 'aktif', tip: 'sel', serbest: true, sec: EH, al: (r) => evetHayir.al(r.aktif), yaz: (r, v) => { r.aktif = evetHayir.yaz(v); } },
          ],
          ekle: async () => {
            const r = await form('Yeni tedarikçi', [{ b: 'Tedarikçi adı', k: 'ad', zorunlu: true }, { b: 'Gaz türü', k: 'gaz', sec: A().listeler.gazTuru || [] }, { b: 'Cari kod', k: 'cari' }, { b: '153 hesap', k: 'hesap' }, { b: '621 hesap', k: 'hesap621' }, { b: '740 hesap', k: 'hesap740' }]);
            if (!r) return;
            r.ad = u.trUpper(r.ad);
            if (A().tedarikciler.some((x) => x.ad === r.ad)) { u.bilgi('Bu tedarikçi zaten var.'); return; }
            A().tedarikciler.push(Object.assign(r, { aktif: true }));
            GT.store.anaDegisti(); GT.app.ciz();
          },
          sil: async (t) => {
            if (A().lokasyonlar.some((l) => l.ted === t.ad) || kullanimVar((d) => (d.revize || []).some((x) => u.trUpper(x.ted) === t.ad))) { u.bilgi(`"${t.ad}" lokasyon veya revize kayıtlarında kullanılıyor; silmek yerine "Aktif: Hayır" yapın.`); return; }
            if (!(await u.onay(`"${t.ad}" silinsin mi?`, { evet: 'Sil', tehlike: true }))) return;
            A().tedarikciler.splice(A().tedarikciler.indexOf(t), 1); GT.store.anaDegisti(); GT.app.ciz();
          },
        });
      },
    },
    lokasyonlar: {
      ad: 'LNG/CNG lokasyonları',
      ciz(kap, ay) {
        liste(kap, {
          veri: A().lokasyonlar,
          bilgi: 'Her lokasyon bir şirketin bir tedarikçiden gaz aldığı noktadır. Hizmet birim fiyatı her ay TÜFE ile otomatik güncellenir; ilk değeri ekleme sırasında girin.',
          sutunlar: [
            { b: 'Lokasyon', k: 'lokasyon', tip: 'text', w: 130 },
            { b: 'Şirket', k: 'sirket', tip: 'sel', sec: () => A().sirketler.map((s) => s.ad), yaz: (r, v) => { r.sirket = v; const s = A().sirketler.find((x) => x.ad === v); if (s) r.sk = s.sk; } },
            { b: 'Tedarikçi', k: 'ted', tip: 'roText' },
            { b: 'Gaz', k: 'gaz', tip: 'sel', sec: () => A().listeler.gazTuru || [] },
            { b: 'Bölge', k: 'bolge', tip: 'text' },
            { b: '153 hesap', k: 'hesap', tip: 'text' },
            { b: '621 hesap', k: 'hesap2', tip: 'text' },
            { b: 'Fiyat farkı hesabı', k: 'ffHesap', tip: 'text' },
            { b: 'Aktif', k: 'aktif', tip: 'sel', serbest: true, sec: EH, al: (r) => evetHayir.al(r.aktif), yaz: (r, v) => { r.aktif = evetHayir.yaz(v); } },
          ],
          ekle: async () => {
            const r = await form('Yeni lokasyon', [
              { b: 'Şirket', k: 'sirket', sec: A().sirketler.map((s) => s.ad), bos: 'Seçin', zorunlu: true },
              { b: 'Tedarikçi', k: 'ted', sec: A().tedarikciler.filter((t) => t.ad !== 'BOTAŞ').map((t) => t.ad), bos: 'Seçin', zorunlu: true },
              { b: 'Lokasyon adı', k: 'lokasyon', zorunlu: true },
              { b: 'Bölge', k: 'bolge' },
              { b: `${u.ayAd(ay)} hizmet birim fiyatı (TL/Sm3)`, k: 'hizmet', sayi: true },
            ]);
            if (!r) return;
            const s = A().sirketler.find((x) => x.ad === r.sirket), t = GT.h.tedarikci(r.ted);
            const id = `${s.sk}|${r.ted}|${r.lokasyon}`;
            if (A().lokasyonlar.some((l) => l.id === id)) { u.bilgi('Bu lokasyon zaten tanımlı.'); return; }
            A().lokasyonlar.push({ id, sk: s.sk, sirket: s.ad, ted: r.ted, lokasyon: r.lokasyon, gaz: t.gaz || '', bolge: r.bolge || s.ad, hesap: t.hesap || '', hesap2: t.hesap621 || '', ffHesap: t.hesap740 || '', aktif: true });
            GT.store.anaDegisti();
            const hz = u.parseNum(r.hizmet);
            if (typeof hz === 'number' && !Number.isNaN(hz)) { const d = GT.store.donem(ay, true); d.hizmet[id] = hz; GT.store.donemDegisti(ay); }
            GT.app.ciz();
          },
          sil: async (l) => {
            const ay2 = kullanimVar((d) => (d.cng || []).some((x) => x.lok === l.id && Object.values(x.m || {}).some(Boolean)));
            if (ay2) { u.bilgi(`Bu lokasyonun ${u.ayAd(ay2)} döneminde alışı var; silmek yerine "Aktif: Hayır" yapın.`); return; }
            if (!(await u.onay(`"${l.lokasyon}" lokasyonu silinsin mi?`, { evet: 'Sil', tehlike: true }))) return;
            A().lokasyonlar.splice(A().lokasyonlar.indexOf(l), 1); GT.store.anaDegisti(); GT.app.ciz();
          },
        });
      },
    },
    karmerkezi: { ad: 'Kar merkezleri', ciz: (kap) => GT.tanimEk.km(kap, { form }) },
    esleme: { ad: 'Satış eşleştirme', ciz: (kap) => GT.tanimEk.esleme(kap) },
    limit: { ad: 'Tüketim limitleri', ciz: (kap) => GT.tanimEk.limit(kap) },
    kategoriler: {
      ad: 'Kullanım amaçları',
      ciz(kap) {
        liste(kap, {
          veri: A().kategoriler,
          bilgi: 'Botaş birim fiyatlarının girildiği kullanım amaçları ve kademeleri. "Verideki ad" kayıtlarda kullanılır, ekranlarda "Kullanım amacı" yazar. Tip: Konut / Serbest (icmalde ayrıştırma) / Taşıma (yalnız miktar).',
          sutunlar: [{ b: 'Kullanım amacı', k: 'amac', tip: 'roText', w: 220, al: (r) => u.amac(r.ad).ad }, { b: 'Verideki ad', k: 'ad', tip: 'roText', w: 200 }, { b: 'Tip', k: 'tip', tip: 'sel', sec: ['Konut', 'Serbest', 'Taşıma'] }],
          ekle: async () => {
            const r = await form('Yeni kullanım amacı', [{ b: 'Adı (örn. "Konut 3", "Ekmek Üreticileri")', k: 'ad', zorunlu: true }, { b: 'Tip', k: 'tip', sec: ['Konut', 'Serbest', 'Taşıma'] }]);
            if (!r) return;
            if (A().kategoriler.some((k) => k.ad === r.ad)) { u.bilgi('Bu ad zaten var.'); return; }
            A().kategoriler.push(r); GT.store.anaDegisti(); GT.app.ciz();
          },
          sil: async (k) => {
            if (A().botasSatirlari.some((x) => x.kat === k.ad) || A().cngKategorileri.includes(k.ad)) { u.bilgi('Bu ad Botaş fatura satırlarında veya LNG/CNG satırlarında kullanılıyor.'); return; }
            if (!(await u.onay(`"${k.ad}" silinsin mi?`, { evet: 'Sil', tehlike: true }))) return;
            A().kategoriler.splice(A().kategoriler.indexOf(k), 1); GT.store.anaDegisti(); GT.app.ciz();
          },
        });
      },
    },
    botasSatirlari: {
      ad: 'Botaş fatura satırları',
      ciz(kap) {
        liste(kap, {
          veri: A().botasSatirlari,
          bilgi: 'Botaş faturasındaki satırlar ve hangi kullanım amacının fiyatıyla hesaplanacağı. Yeni aylarda bu satırlar için miktar girilir.',
          sutunlar: [
            { b: 'Fatura satırı', k: 'satir', tip: 'roText', w: 260 },
            { b: 'Kullanım amacı (fiyatı)', k: 'kat', tip: 'roText', w: 200, al: (r) => u.amac(r.kat).ad },
            { b: 'Tip', k: 'tip', tip: 'sel', sec: ['Konut', 'Serbest', 'Taşıma'] },
          ],
          ekle: async () => {
            const r = await form('Yeni Botaş fatura satırı', [{ b: 'Fatura satırı', k: 'satir', zorunlu: true }, { b: 'Kullanım amacı (fiyatı)', k: 'kat', sec: A().kategoriler.map((k) => ({ v: k.ad, y: u.amac(k.ad).ad })), zorunlu: true }]);
            if (!r) return;
            r.tip = GT.h.katTip(r.kat) || 'Serbest';
            A().botasSatirlari.push(r); GT.store.anaDegisti(); GT.app.ciz();
          },
          sil: async (x) => {
            if (!(await u.onay(`"${x.satir}" satırı yeni aylardan kaldırılsın mı? (Geçmiş aylardaki veriler korunur.)`, { evet: 'Kaldır', tehlike: true }))) return;
            A().botasSatirlari.splice(A().botasSatirlari.indexOf(x), 1); GT.store.anaDegisti(); GT.app.ciz();
          },
        });
      },
    },
    listeler: {
      ad: 'Listeler',
      ciz(kap) {
        const L = A().listeler;
        const alanlar = [
          { k: 'faturaDuzenleyecek', b: 'Fatura düzenleyecek seçenekleri', yer: L },
          { k: 'durum', b: 'Revize durum seçenekleri', yer: L },
          { k: 'odemeDurumu', b: 'Ödeme durumu seçenekleri', yer: L },
          { k: 'gazTuru', b: 'Gaz türleri', yer: L },
          { k: 'takipSutunlari', b: 'Kapanış takip adımları (Kapanış penceresinden de düzenlenir; yapı kilitliyse değişmez)', yer: A() },
          { k: 'cngKategorileri', b: 'LNG/CNG miktar satırları (kullanım amacı, verideki adıyla; adı değişenin geçmiş miktarları görünmez)', yer: A() },
          { k: 'revizeKategorileri', b: 'Botaş revize satırları (kullanım amacı, verideki adıyla)', yer: A() },
        ];
        const k = u.el(`<div class="kart"><p class="soluk">Her satıra bir seçenek yazın. Yeni seçenek en alta eklenir.</p><div class="izgara2">${alanlar.map((a) => `<label style="display:flex;flex-direction:column;gap:4px"><b>${u.esc(a.b)}</b><textarea name="${a.k}"${GT.app.girisOz()} style="min-height:130px;font-family:inherit">${u.esc((a.yer[a.k] || []).join('\n'))}</textarea></label>`).join('')}</div></div>`);
        k.addEventListener('change', (e) => {
          const a = alanlar.find((x) => x.k === e.target.name); if (!a) return;
          a.yer[a.k] = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean);
          const t0 = GT.app.retZamani; GT.store.anaDegisti(); if (GT.app.retZamani !== t0) { GT.app.ciz(); return; } u.toast('Liste kaydedildi', 'ok');
        });
        kap.appendChild(k);
      },
    },
    genel: {
      ad: 'Genel ayarlar',
      ciz(kap) {
        const a = A().ayarlar;
        const tk = a.taksitler || [];
        const k = u.el(`<div class="kart"><div class="form"${GT.app.girisOz()}>
          <label>Ana sayfa başlığı<input type="text" name="anaBaslik" value="${u.esc(a.anaBaslik || 'Enerya Grup Gaz Hacmi ve TL Rakamları')}"></label>
          <label>Özet başlığı (ödemeler, raporlar ve paylaşılan tablolar)<input type="text" name="ozetBaslik" value="${u.esc(a.ozetBaslik || 'Enerya & Yalova Çorlu Gaz Ödemeleri')}"></label>
          <label>Ana şirket adı<input type="text" name="anaSirket" value="${u.esc(a.anaSirket || '')}"></label>
          <label>KDV oranı (%)<input type="text" name="kdv" inputmode="decimal" value="${u.fmt((a.kdv ?? 0.2) * 100, 2)}"></label>
          <label>Ödeme ayı kaydırma (alış ayından kaç ay sonra)<input type="text" name="odemeAyKaydir" inputmode="numeric" value="${a.odemeAyKaydir ?? 1}"></label>
          <label>TÜFE gecikmesi (n-?)<input type="text" name="tufeGecikme" inputmode="numeric" value="${a.tufeGecikme ?? 2}"></label>
          <label>TÜFE değişimi yuvarlama (ondalık)<input type="text" name="tufeYuvarlama" inputmode="numeric" value="${a.tufeYuvarlama ?? 4}"></label>
          ${tk.map((t, i) => `<label>${i + 1}. taksit: ad<input type="text" name="tad${i}" value="${u.esc(t.ad)}"></label><label>${i + 1}. taksit: ayın günü<input type="text" name="tgun${i}" inputmode="numeric" value="${t.gun}"></label><label>${i + 1}. taksit: oran (%)<input type="text" name="toran${i}" inputmode="decimal" value="${u.fmt(t.oran * 100, 2)}"></label>`).join('')}
          <label>Botaş Konut 153 hesabı<input type="text" name="botasKonut" value="${u.esc(a.hesaplar.botasKonut || '')}"></label>
          <label>Botaş Serbest 153 hesabı<input type="text" name="botasSerbest" value="${u.esc(a.hesaplar.botasSerbest || '')}"></label>
          <label>Karşı hesap (320/381)<input type="text" name="karsi" value="${u.esc(a.hesaplar.karsi || '')}"></label>
        </div><div style="margin-top:14px;display:flex;gap:8px"><button class="btn ana kaydet"${GT.app.girisOz()}>💾 Kaydet</button></div></div>`);
        if (!GT.app.anaKilitli() && !GT.app.duzeltAcik('ana')) { k.querySelectorAll('input').forEach((i) => { i.disabled = !!i.value; }); if (!k.querySelector('input:enabled')) k.querySelector('.kaydet').hidden = true; } // v76: dolu kural kilitli
        k.querySelector('.kaydet').onclick = () => {
          const v = (n) => k.querySelector(`[name=${n}]`).value;
          const sayi = (n, var_) => { const x = u.parseNum(v(n)); return typeof x === 'number' && !Number.isNaN(x) ? x : var_; };
          a.ozetBaslik = v('ozetBaslik').trim() || 'Enerya & Yalova Çorlu Gaz Ödemeleri';
          a.anaBaslik = v('anaBaslik').trim() || 'Enerya Grup Gaz Hacmi ve TL Rakamları';
          a.anaSirket = v('anaSirket');
          a.kdv = sayi('kdv', 20) / 100;
          a.odemeAyKaydir = Math.round(sayi('odemeAyKaydir', 1));
          a.tufeGecikme = Math.round(sayi('tufeGecikme', 2));
          a.tufeYuvarlama = Math.round(sayi('tufeYuvarlama', 4));
          tk.forEach((t, i) => { t.ad = v('tad' + i); t.gun = Math.round(sayi('tgun' + i, t.gun)); t.oran = sayi('toran' + i, t.oran * 100) / 100; });
          const top = u.sum(tk, (t) => t.oran);
          if (Math.abs(top - 1) > 0.0001) u.toast(`Uyarı: taksit oranları toplamı %${u.fmt(top * 100)}`, 'uyari');
          a.hesaplar.botasKonut = v('botasKonut'); a.hesaplar.botasSerbest = v('botasSerbest'); a.hesaplar.karsi = v('karsi');
          GT.store.anaDegisti(); u.toast('Ayarlar kaydedildi', 'ok'); GT.app.ciz();
        };
        kap.appendChild(k);
      },
    },
  };

  GT.tanimSekme = SEKMELER; // v76: Ayarlar sayfası aynı tabloları kullanır
  GT.sayfalar.tanimlar = {
    ciz(kap, ay) {
      const app = GT.app, dr = durum();
      app.baslik(kap, 'Tanımlar & Sisteme giriş', 'Kullanıcılar, şirketler, tedarikçiler, lokasyonlar, kar merkezleri, tüketim limitleri ve hesap ayarları');
      const sek = u.el(`<div class="sekmeler">${Object.entries(SEKMELER).map(([k, s]) => `<button data-s="${k}">${u.esc(s.ad)}</button>`).join('')}</div>`);
      if (!SEKMELER[dr.sekme]) dr.sekme = 'giris';
      sek.querySelector(`[data-s="${dr.sekme}"]`).classList.add('aktif');
      sek.onclick = (e) => { const b = e.target.closest('button'); if (b) { dr.sekme = b.dataset.s; app.ciz(); } };
      kap.appendChild(sek);
      const alan = u.el('<div></div>');
      kap.appendChild(alan);
      SEKMELER[dr.sekme].ciz(alan, ay);
    },
  };
})();
