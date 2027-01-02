/* Tanımlar: şirketler, tedarikçiler, lokasyonlar, kullanım amaçları, Botaş satırları, satış veri grupları, listeler ve hesap kuralları.
   Listelerin Ekle / Kaydet / Düzenle düzeni js/views/tanim-liste.js'tedir (v83). */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, TL = GT.tanimListe;
  const EH = ['Evet', 'Hayır'];
  const aktifSutun = { b: 'Aktif', k: 'aktif', tip: 'sel', w: 70, sec: EH, al: (r) => (r.aktif === false ? 'Hayır' : 'Evet'), yaz: (r, v) => { r.aktif = v !== 'Hayır'; } };

  function durum() {
    const d = (GT.app.durum.tanimlar = GT.app.durum.tanimlar || {});
    if (!d.sekme) d.sekme = 'giris';
    return d;
  }
  const A = () => GT.S.ana, yz = (v) => String(v === null || v === undefined ? '' : v).trim(), ayni = (a, b) => u.trLower(yz(a)) === u.trLower(yz(b));

  async function form(baslik, alanlar) {
    const ic = u.el(`<div class="form">${alanlar.map((a) => `<label>${u.esc(a.b)}${a.sec ? `<select name="${a.k}">${u.secenekler(a.sec, a.v || '', a.bos)}</select>` : `<input type="text" name="${a.k}" value="${u.esc(a.v || '')}" ${a.sayi ? 'inputmode="decimal"' : ''}>`}</label>`).join('')}</div>`);
    return u.modal({ baslik, icerik: ic, butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: '💾 Kaydet', tip: 'ana', dogrula: (c) => alanlar.filter((a) => a.zorunlu).every((a) => { const ok = String(c.querySelector(`[name=${a.k}]`).value).trim(); if (!ok) u.toast(a.b + ' boş olamaz', 'hata'); return ok; }), deger: (c) => { const o = {}; alanlar.forEach((a) => { o[a.k] = String(c.querySelector(`[name=${a.k}]`).value).trim(); }); return o; } }] });
  }
  function kullanimVar(fn) { for (const ay of Object.keys(GT.S.donem)) { const d = GT.S.donem[ay]; if (d && fn(d)) return ay; } return null; }

  // ---------- sisteme giriş: kullanıcılar ----------
  /** Kullanıcı tanımlarını değiştirmek için: yetkili varsa yetkili PIN'i gerekir */
  async function kullaniciYetki(neden) {
    const app = GT.app;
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
        <li><b>Kullanıcı</b> programı açar, veri girer. Yaptığı her değişiklik adıyla kaydedilir (Ayarlar › Değişiklik geçmişi).</li>
        <li><b>Yetkili</b> kullanıcı ekler, PIN değiştirir, eski bir sürüme ya da Excel verisine döner.</li>
        <li>PIN yanlışlıkla yapılan değişikliklere karşı bir korumadır; verinin asıl güvenliği GitHub erişim anahtarıdır (anahtarı olmayan veriye ulaşamaz).</li>
        ${yetkiliVar ? '' : '<li class="uyari-metin">Henüz yetkili yok. En az bir yetkili tanımlayın.</li>'}
      </ul></div>`));
    kap.querySelector('[data-i=oturum]').onclick = async () => {
      if (k) { if (await u.onay(`${k.ad} oturumu kapatılsın mı?`, { evet: 'Çıkış yap' })) app.cikis(); }
      else if (a.kullanicilar.length) { await app.girisEkrani(false); app.ciz(); }
    };
    if (!a.kullanicilar.length) kap.querySelector('[data-i=oturum]').remove();

    const ara = u.el('<div class="cizgi-ara"><button class="btn ana">＋ Kullanıcı ekle</button><span class="kucuk soluk">Kullanıcı eklendiğinde program açılışta giriş ister. Her kişiye ayrı kullanıcı açın.</span></div>');
    ara.querySelector('button').onclick = async () => {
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
      satirlar: a.kullanicilar, bos: 'Kullanıcı yok',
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
          if (!(ben && ben.ad === r.ad) && !(await kullaniciYetki(`${r.ad} PIN'i değiştirilsin mi`))) return;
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

  // ---------- şirket adı değişince bütün aylar ----------
  /** Aylardaki, lokasyonlardaki ve kapanıştaki kayıtlar yeni ada taşınır; tutarlar değişmez */
  function sirketAdTasi(eski, yeni) {
    A().lokasyonlar.forEach((l) => { if (l.sirket === eski) l.sirket = yeni; });
    // kapanış takip: şirket sorumluları ve seçili şirketlerin konuları (v27)
    if (A().takipAtama && A().takipAtama[eski]) { A().takipAtama[yeni] = A().takipAtama[eski]; delete A().takipAtama[eski]; }
    Object.values(A().takipKonu || {}).forEach((k) => { if (Array.isArray(k.sirketler)) k.sirketler = k.sirketler.map((x) => (x === eski ? yeni : x)); });
    GT.store.serbestIslem(() => {
      for (const ay of Object.keys(GT.S.donem)) {
        const d = GT.S.donem[ay]; if (!d) continue;
        let degisti = false;
        for (const k of ['botas', 'takip', 'takipNot']) if (d[k] && d[k][eski]) { d[k][yeni] = d[k][eski]; delete d[k][eski]; degisti = true; }
        (d.revize || []).forEach((x) => { if (x.sirket === eski) { x.sirket = yeni; degisti = true; } });
        for (const k of Object.keys(d.odeme || {})) { const p = k.split('|'); if (p[0] === 'botas' && p[1] === eski) { d.odeme['botas|' + yeni + '|' + p[2]] = d.odeme[k]; delete d.odeme[k]; degisti = true; } }
        if (degisti) GT.store.donemDegisti(ay);
      }
    });
  }
  async function adOnay({ duz }) {
    const l = duz.map((s) => [s.k, yz(s.r.ad)]).filter(([a, b]) => a !== b);
    if (!l.length) return true;
    if (l.some(([, b]) => A().sirketler.some((x) => x.ad === b))) { u.bilgi('Yeni ad, kayıtlı başka bir şirketin adı. Önce o şirketin adını değiştirip kaydedin.'); return false; }
    if (!(await u.onay(`${l.map(([a, b]) => `"${a}" → "${b}"`).join('\n')}\nAd bütün aylarda ve raporlarda değişir; rakamlar aynı kalır.`, { baslik: 'Kısa ad değişiyor', evet: 'Adı değiştir' }))) return false;
    l.forEach(([a, b]) => sirketAdTasi(a, b));
    return true;
  }

  // ---------- hesap kodu ve adı (v83, kullanıcı istedi: "153 ve 621, 740 hesapları isimleri ile birlikte yaz") ----------
  const HESAP = ['hesap', 'hesapB', 'hesap621', 'hesap621B', 'hesap740'];
  const hesapHtml = (kod, ad, et) => (yz(kod) ? `<span class="tn-hs">${et ? `<em>${et}</em>` : ''}<b>${u.esc(kod)}</b><small>${u.esc(ad || 'adı girilmedi')}</small></span>` : et ? `<span class="tn-hs bos"><em>${et}</em>–</span>` : '');
  /** Bir ya da iki hesaplı hücre. alanlar(r): [[alan, etiket]…]; adlar düzenlenirken kaydın _ad alanında durur */
  const hesapSutun = (b, alanlar, aciklama) => ({
    b, k: '_' + b, tip: 'ozel', aciklama,
    ciz(td, r, acik, degisti) {
      td.classList.add('tn-hsk');
      if (!acik) { td.innerHTML = alanlar(r).map(([k, et]) => hesapHtml(r[k], GT.h.hesapAd(r[k]), et)).join(''); return; }
      const ad = r._ad || (r._ad = {});
      td.innerHTML = alanlar(r).map(([k, et]) => `<div class="tn-hg">${et ? `<em>${et}</em>` : ''}<input type="text" data-h="${k}" value="${u.esc(r[k] || '')}" placeholder="Hesap kodu" aria-label="${b}${et ? ' ' + et : ''} kodu" autocomplete="off" inputmode="numeric"><input type="text" data-a="${k}" value="${u.esc(ad[k] || '')}" placeholder="Hesap adı" aria-label="${b}${et ? ' ' + et : ''} adı" autocomplete="off"></div>`).join('');
      td.addEventListener('input', (e) => {
        const i = e.target, k = i.dataset.h || i.dataset.a; if (!k) return;
        if (i.dataset.a) ad[k] = i.value;
        else { r[k] = i.value.trim(); ad[k] = GT.h.hesapAd(r[k]); td.querySelector(`[data-a="${k}"]`).value = ad[k]; } // kodun adı biliniyorsa kendiliğinden gelir
        degisti();
      });
    },
  });
  const adlariAc = (r) => { r._ad = {}; HESAP.forEach((k) => { r._ad[k] = GT.h.hesapAd(r[k]); }); };
  const adlariYaz = (r) => { HESAP.forEach((k) => { const ad = yz((r._ad || {})[k]); if (yz(r[k]) && ad) A().hesapAd[yz(r[k])] = ad; }); delete r._ad; };
  const botasMi = (r) => r.ad === 'BOTAŞ';

  const grupAd = (g) => (!g || g === 'Diğer' ? 'Büyük Marmara' : g);
  const gruplar = () => [...new Set([A().ayarlar.anaSirket || 'Enerya', 'Diğer'].concat(A().sirketler.map((s) => s.grup || 'Diğer')))].map((g) => ({ v: g, y: grupAd(g) }));
  const unvanHtml = (v) => (v ? u.esc(v) : '<span class="tn-bos">Girilmedi</span>');
  const verisiVar = (r) => GT.h.verili().has(r.ad);

  const SEKMELER = {
    giris: { ad: '🔐 Sisteme giriş', ciz: girisSekmesi },
    sirketler: {
      ad: 'Şirketler',
      ciz(kap, ay) {
        TL.ciz(kap, {
          id: 'sirketler', ad: 'Şirketler', tekil: 'şirket', veri: () => A().sirketler, anahtar: (r) => r.ad,
          satirRenk: (r) => r.renk || u.sirketRenk(r.ad),
          sira: (a, b) => (+a.sk || 1e9) - (+b.sk || 1e9) || (a.sira || 0) - (b.sira || 0),
          sutunlar: () => [
            { b: 'Şirket kodu', k: 'sk', tip: 'num', d: 0, w: 84, yer: '2000', fmt: (v) => (v === null || v === undefined ? '' : String(v)) },
            { b: 'Kısa ad', k: 'ad', tip: 'text', w: 120, yer: 'Kısa ad', aciklama: 'Programın her yerinde görünen ad' },
            { b: 'Tam ünvan', k: 'unvan', tip: 'text', w: 320, yer: 'Şirketin tam ünvanı', html: unvanHtml, aciklama: 'Yalnız burada görünür' },
            { b: 'Grup', k: 'grup', tip: 'sel', w: 120, sec: gruplar, al: (r) => r.grup || 'Diğer', fmt: (v) => grupAd(v) },
            { b: 'Renk', k: 'renk', tip: 'renk', w: 56, al: (r) => r.renk || u.sirketRenk(r.ad) },
            { b: 'Sıra', k: 'sira', tip: 'num', d: 0, w: 56, duzen: verisiVar, al: (r) => (verisiVar(r) ? r.sira : null), fmt: (v) => (v === null || v === undefined ? '–' : String(v)), aciklama: 'Tablolardaki sıra; verisi olmayan şirketin sırası yoktur' },
            aktifSutun,
            { b: 'Raporlarda', k: '_veri', tip: 'roText', w: 150, al: (r) => (r.aktif === false ? 'Görünmez' : verisiVar(r) ? 'Görünür' : 'Verisi yok, görünmez') },
          ],
          bos: () => ({ sk: null, ad: '', unvan: '', grup: A().ayarlar.anaSirket || 'Enerya', aktif: true }),
          dogrula: (r, l) => (!yz(r.ad) ? 'Şirketin kısa adı boş olamaz' : l.some((x) => ayni(x.ad, r.ad)) ? `"${r.ad}" adında bir şirket zaten var` : ''),
          topla: (r) => { r.ad = yz(r.ad); r.unvan = yz(r.unvan); if (r.sira === undefined) r.sira = Math.max(0, ...A().sirketler.map((x) => x.sira || 0)) + 1; },
          once: adOnay,
          silinmez: (r) => { const ay2 = verisiVar(r) ? kullanimVar((d) => (d.botas && d.botas[r.ad]) || (d.revize || []).some((x) => x.sirket === r.ad)) || ay : A().lokasyonlar.some((l) => l.sirket === r.ad) ? ay : null; return ay2 ? `"${r.ad}" ${u.ayAd(ay2)} verilerinde ya da lokasyonlarda kullanılıyor; silmek yerine Aktif sütununda Hayır seçin.` : ''; },
          not: 'Kısa ad programın her yerinde kullanılır; tam ünvan yalnız burada durur. Verisi olmayan şirket raporlarda, kutularda ve denetimlerde görünmez; ilk verisi girilince kendiliğinden gelir.',
        }, ay);
      },
    },
    tedarikciler: {
      ad: 'Tedarikçiler',
      ciz(kap, ay) {
        TL.ciz(kap, {
          id: 'tedarikciler', ad: 'Tedarikçiler', tekil: 'tedarikçi', veri: () => A().tedarikciler, anahtar: (r) => r.ad, hazirla: adlariAc,
          sutunlar: () => [
            { b: 'Kısa ad', k: 'ad', tip: 'text', yeniye: true, w: 104, yer: 'Kısa ad', aciklama: 'Programın her yerinde görünen ad' },
            { b: 'Tam ünvan', k: 'unvan', tip: 'text', w: 200, yer: 'Şirketin tam ünvanı', html: unvanHtml, sinif: 'tn-sar', aciklama: 'Yalnız burada görünür' },
            { b: 'Gaz türü', k: 'gaz', tip: 'sel', w: 104, sec: () => A().listeler.gazTuru || [] },
            { b: 'Cari kod', k: 'cari', tip: 'text', w: 90, yer: 'Cari kod' },
            hesapSutun('153 hesabı', (r) => (botasMi(r) ? [['hesap', 'Konut'], ['hesapB', 'Serbest']] : [['hesap', '']]), 'Gaz alışının yazıldığı hesap'),
            hesapSutun('621 hesabı', (r) => (botasMi(r) ? [['hesap621', 'Konut'], ['hesap621B', 'Serbest']] : [['hesap621', '']]), 'Gaz bedeli'),
            hesapSutun('740 hesabı', () => [['hesap740', '']], 'Hizmet bedeli'),
            aktifSutun,
          ],
          bos: () => ({ ad: '', unvan: '', gaz: '', cari: '', hesap: '', hesap621: '', hesap740: '', aktif: true, _ad: {} }),
          dogrula: (r, l) => (!yz(r.ad) ? 'Tedarikçinin kısa adı boş olamaz' : l.some((x) => ayni(x.ad, r.ad)) ? `"${r.ad}" adında bir tedarikçi zaten var` : ''),
          topla: (r) => { r.ad = u.trUpper(yz(r.ad)); r.unvan = yz(r.unvan); adlariYaz(r); },
          silinmez: (r) => (botasMi(r) || A().lokasyonlar.some((l) => l.ted === r.ad) || kullanimVar((d) => (d.revize || []).some((x) => u.trUpper(x.ted) === r.ad)) ? `"${r.ad}" alış, lokasyon veya revize kayıtlarında kullanılıyor; silmek yerine Aktif sütununda Hayır seçin.` : ''),
          not: 'BOTAŞ tek satırdır: Konut 0-300.000 Sm3, Serbest 300.000 Sm3 üzeri alımların hesabıdır. 153 alış, 621 gaz bedeli, 740 hizmet bedeli hesabıdır; muhasebe fişi bu hesapları kullanır.',
        }, ay);
      },
    },
    lokasyonlar: {
      ad: 'LNG/CNG lokasyonları',
      ciz(kap, ay) {
        const hs = (b, k) => ({ b, k, tip: 'text', w: 112, html: (v) => (v ? `<span title="${u.esc(GT.h.hesapAd(v))}">${u.esc(v)}</span>` : '') });
        TL.ciz(kap, {
          id: 'lokasyonlar', ad: 'LNG / CNG lokasyonları', tekil: 'lokasyon', veri: () => A().lokasyonlar, anahtar: (r) => r.id,
          sutunlar: (a, { yeni }) => [
            { b: 'Lokasyon', k: 'lokasyon', tip: 'text', w: 130, yer: 'Lokasyon adı' },
            { b: 'Şirket', k: 'sirket', tip: 'sel', w: 110, sec: () => A().sirketler.map((s) => s.ad), yaz: (r, v) => { r.sirket = v; const s = A().sirketler.find((x) => x.ad === v); if (s) r.sk = s.sk; if (!r.id && !r.bolge) r.bolge = v; } },
            { b: 'Tedarikçi', k: 'ted', tip: 'sel', yeniye: true, w: 120, sec: () => A().tedarikciler.filter((t) => t.ad !== 'BOTAŞ').map((t) => t.ad), yaz: (r, v) => { const t = GT.h.tedarikci(v); Object.assign(r, { ted: v, gaz: t.gaz || '', hesap: t.hesap || '', hesap2: t.hesap621 || '', ffHesap: t.hesap740 || '' }); } },
            { b: 'Gaz', k: 'gaz', tip: 'sel', w: 70, sec: () => A().listeler.gazTuru || [] },
            { b: 'Bölge', k: 'bolge', tip: 'text', w: 110 },
            yeni && { b: `Hizmet bedeli ${u.ayAd(ay)}`, k: '_hz', tip: 'num', d: 6, yeniye: true, w: 130, yer: 'TL / Sm3', aciklama: 'İlk hizmet birim fiyatı; sonraki aylarda TÜFE ile güncellenir' },
            hs('153 hesabı', 'hesap'), hs('621 hesabı', 'hesap2'), hs('740 fiyat farkı', 'ffHesap'),
            aktifSutun,
          ],
          bos: () => ({ lokasyon: '', sirket: '', ted: '', gaz: '', bolge: '', aktif: true }),
          dogrula(r, l) {
            if (!yz(r.lokasyon) || !r.sirket || !r.ted) return 'Lokasyon adı, şirket ve tedarikçi boş olamaz';
            const s = A().sirketler.find((x) => x.ad === r.sirket); return !r.id && l.some((x) => x.id === `${s && s.sk}|${r.ted}|${yz(r.lokasyon)}`) ? `"${r.lokasyon}" bu şirket ve tedarikçi için zaten tanımlı` : '';
          },
          topla(r) {
            r.lokasyon = yz(r.lokasyon); if (r.id) return;
            r.id = `${r.sk}|${r.ted}|${r.lokasyon}`; if (!yz(r.bolge)) r.bolge = r.sirket;
            if (typeof r._hz === 'number') { GT.store.donem(ay, true).hizmet[r.id] = r._hz; GT.store.donemDegisti(ay); }
            delete r._hz;
          },
          silinmez: (r) => { const ay2 = kullanimVar((d) => (d.cng || []).some((x) => x.lok === r.id && Object.values(x.m || {}).some(Boolean))); return ay2 ? `Bu lokasyonun ${u.ayAd(ay2)} döneminde alışı var; silmek yerine Aktif sütununda Hayır seçin.` : ''; },
          not: 'Her lokasyon bir şirketin bir tedarikçiden gaz aldığı noktadır. Hizmet bedeli her ay TÜFE ile kendiliğinden güncellenir; ilk değeri lokasyon eklenirken girilir.',
        }, ay);
      },
    },
    satisgrup: { ad: 'Satış veri grupları', ciz: (kap, ay) => GT.tanimEk.satisGrup(kap, ay) },
    limit: { ad: 'Tüketim limitleri', ciz: (kap) => GT.tanimEk.limit(kap) },
    kategoriler: {
      ad: 'Kullanım amaçları',
      ciz(kap, ay) {
        TL.ciz(kap, {
          id: 'kategoriler', ad: 'Kullanım amaçları', tekil: 'kullanım amacı', veri: () => A().kategoriler, anahtar: (r) => r.ad,
          sutunlar: () => [{ b: 'Kullanım amacı', k: 'amac', tip: 'roText', w: 240, al: (r) => (r.ad ? u.amac(r.ad).ad : '') }, { b: 'Verideki ad', k: 'ad', tip: 'text', yeniye: true, w: 240, yer: 'Konut 3' }, { b: 'Tip', k: 'tip', tip: 'sel', w: 110, sec: ['Konut', 'Serbest', 'Taşıma'] }],
          bos: () => ({ ad: '', tip: 'Serbest' }),
          dogrula: (r, l) => (!yz(r.ad) ? 'Ad boş olamaz' : l.some((x) => x.ad === yz(r.ad)) ? `"${r.ad}" zaten var` : ''),
          topla: (r) => { r.ad = yz(r.ad); },
          silinmez: (r) => (A().botasSatirlari.some((x) => x.kat === r.ad) || A().cngKategorileri.includes(r.ad) ? 'Bu ad Botaş fatura satırlarında veya LNG / CNG satırlarında kullanılıyor.' : ''),
          not: 'Botaş birim fiyatlarının girildiği kullanım amaçları ve kademeleri. Verideki ad kayıtlarda, kullanım amacı ekranlarda yazar. Tip: Konut, Serbest (icmalde ayrıştırılır) ya da Taşıma (yalnız miktar).',
        }, ay);
      },
    },
    botasSatirlari: {
      ad: 'Botaş fatura satırları',
      ciz(kap, ay) {
        TL.ciz(kap, {
          id: 'botasSatirlari', ad: 'Botaş fatura satırları', tekil: 'satır', veri: () => A().botasSatirlari, anahtar: (r) => r.satir + '|' + r.kat,
          sutunlar: () => [
            { b: 'Fatura satırı', k: 'satir', tip: 'text', yeniye: true, w: 280, yer: 'Faturada yazan' },
            { b: 'Kullanım amacı (fiyatı)', k: 'kat', tip: 'sel', yeniye: true, w: 240, sec: () => A().kategoriler.map((k) => ({ v: k.ad, y: u.amac(k.ad).ad })), fmt: (v) => (v ? u.amac(v).ad : ''), yaz: (r, v) => { r.kat = v; r.tip = GT.h.katTip(v) || 'Serbest'; } },
            { b: 'Tip', k: 'tip', tip: 'sel', w: 110, sec: ['Konut', 'Serbest', 'Taşıma'] },
          ],
          bos: () => ({ satir: '', kat: '', tip: '' }),
          dogrula: (r, l) => (!yz(r.satir) || !r.kat ? 'Fatura satırı ve kullanım amacı boş olamaz' : l.some((x) => x.satir === yz(r.satir) && x.kat === r.kat) ? 'Bu satır zaten var' : ''),
          topla: (r) => { r.satir = yz(r.satir); },
          not: 'Botaş faturasındaki satırlar ve hangi kullanım amacının fiyatıyla hesaplanacakları. Silinen satır yeni aylara gelmez; geçmiş ayların verisi kalır.',
        }, ay);
      },
    },
    listeler: {
      ad: 'Listeler',
      ciz(kap) {
        const S = A().listeler;
        const alanlar = [
          { k: 'faturaDuzenleyecek', b: 'Fatura düzenleyecek seçenekleri', yer: S },
          { k: 'durum', b: 'Revize durum seçenekleri', yer: S },
          { k: 'odemeDurumu', b: 'Ödeme durumu seçenekleri', yer: S },
          { k: 'gazTuru', b: 'Gaz türleri', yer: S },
          { k: 'takipSutunlari', b: 'Kapanış takip adımları (Kapanış penceresinden de düzenlenir)', yer: A() },
          { k: 'cngKategorileri', b: 'LNG/CNG miktar satırları (kullanım amacı, verideki adıyla; adı değişenin geçmiş miktarları görünmez)', yer: A() },
          { k: 'revizeKategorileri', b: 'Botaş revize satırları (kullanım amacı, verideki adıyla)', yer: A() },
        ];
        TL.form(kap, {
          id: 'listeler', ad: 'Listeler',
          govde: () => `<div class="izgara2">${alanlar.map((a) => `<label class="tn-lis"><b>${u.esc(a.b)}</b><textarea name="${a.k}">${u.esc((a.yer[a.k] || []).join('\n'))}</textarea></label>`).join('')}</div>`,
          kaydet: (oku) => { for (const a of alanlar) a.yer[a.k] = oku(a.k).split('\n').map((x) => x.trim()).filter(Boolean); return ''; },
          not: 'Her satırda bir seçenek vardır. Yeni seçenek en alta yazılır.',
        });
      },
    },
    genel: {
      ad: 'Hesap kuralları',
      ciz(kap) {
        const a = A().ayarlar, tk = a.taksitler || [], hs = a.hesaplar;
        const ku = (ad, k, v, ek = '') => `<label>${ad}<input type="text" name="${k}" value="${u.esc(v)}"${ek}></label>`, sy = ' inputmode="decimal"';
        TL.form(kap, {
          id: 'genel', ad: 'Hesap kuralları',
          govde: () => `<div class="form">
            ${ku('Ana sayfa başlığı', 'anaBaslik', a.anaBaslik || 'Enerya Grup Gaz Hacmi ve TL Rakamları')}
            ${ku('Özet başlığı (ödemeler, raporlar ve paylaşılan tablolar)', 'ozetBaslik', a.ozetBaslik || 'Enerya & Yalova Çorlu Gaz Ödemeleri')}
            ${ku('Ana şirket adı', 'anaSirket', a.anaSirket || '')}
            ${ku('KDV oranı (%)', 'kdv', u.fmt((a.kdv ?? 0.2) * 100, 2), sy)}
            ${ku('Ödeme ayı kaydırma (alış ayından kaç ay sonra)', 'odemeAyKaydir', a.odemeAyKaydir ?? 1, sy)}
            ${ku('TÜFE gecikmesi (n-?)', 'tufeGecikme', a.tufeGecikme ?? 2, sy)}
            ${ku('TÜFE değişimi yuvarlama (ondalık)', 'tufeYuvarlama', a.tufeYuvarlama ?? 4, sy)}
            ${tk.map((t, i) => ku(`${i + 1}. taksit: ad`, 'tad' + i, t.ad) + ku(`${i + 1}. taksit: ayın günü`, 'tgun' + i, t.gun, sy) + ku(`${i + 1}. taksit: oran (%)`, 'toran' + i, u.fmt(t.oran * 100, 2), sy)).join('')}
            ${ku('Karşı hesap (320 / 381)', 'karsi', hs.karsi || '')}
            ${ku('Karşı hesabın adı', 'karsiAd', GT.h.hesapAd(hs.karsi))}
          </div>`,
          kaydet(oku) {
            const sayi = (k, v) => { const x = u.parseNum(oku(k)); return typeof x === 'number' && !Number.isNaN(x) ? x : v; };
            const oran = tk.map((t, i) => sayi('toran' + i, t.oran * 100) / 100), top = u.sum(oran, (x) => x);
            if (tk.length && Math.abs(top - 1) > 0.0001) return `Taksit oranlarının toplamı %${u.fmt(top * 100, 2)}; %100 olmalı`;
            a.ozetBaslik = oku('ozetBaslik').trim() || 'Enerya & Yalova Çorlu Gaz Ödemeleri'; a.anaBaslik = oku('anaBaslik').trim() || 'Enerya Grup Gaz Hacmi ve TL Rakamları';
            a.anaSirket = oku('anaSirket'); a.kdv = sayi('kdv', 20) / 100;
            a.odemeAyKaydir = Math.round(sayi('odemeAyKaydir', 1)); a.tufeGecikme = Math.round(sayi('tufeGecikme', 2)); a.tufeYuvarlama = Math.round(sayi('tufeYuvarlama', 4));
            tk.forEach((t, i) => { t.ad = oku('tad' + i); t.gun = Math.round(sayi('tgun' + i, t.gun)); t.oran = oran[i]; });
            hs.karsi = oku('karsi').trim(); if (hs.karsi && oku('karsiAd').trim()) A().hesapAd[hs.karsi] = oku('karsiAd').trim();
            return '';
          },
          not: 'BOTAŞ’ın 153, 621 ve 740 hesapları Tedarikçiler’dedir.',
        });
      },
    },
  };

  GT.tanimSekme = SEKMELER; // v76: Ayarlar sayfası aynı tabloları kullanır
  GT.sayfalar.tanimlar = {
    ciz(kap, ay) {
      const app = GT.app, dr = durum();
      app.baslik(kap, 'Tanımlar & Sisteme giriş', 'Kullanıcılar, şirketler, tedarikçiler, lokasyonlar, satış veri grupları, tüketim limitleri ve hesap ayarları');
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
