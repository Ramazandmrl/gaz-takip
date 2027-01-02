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

  function kullanimVar(fn) { for (const ay of Object.keys(GT.S.donem)) { const d = GT.S.donem[ay]; if (d && fn(d)) return ay; } return null; }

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
  /** Tamamı büyük harfli hesap adı tabloda kısa dursun diye "Lng Gaz Alımları" biçiminde gösterilir; kayıttaki ad değişmez (v84) */
  const KISALTMA = /^(LNG|CNG|LPG|OMV|SKB|KDV|ÖTV|TL|A\.Ş\.)$/;
  const adKisa = (s) => String(s).split(/([\s\-\/()]+)/).map((w) => (KISALTMA.test(w) || w.length < 2 || w !== u.trUpper(w) ? w : w === 'VE' ? 've' : w[0] + u.trLower(w.slice(1)))).join('');
  const hesapHtml = (kod, ad, et) => (yz(kod) ? `<span class="tn-hs"><b>${u.esc(kod)}</b>${et ? ` <em>${et}</em>` : ''}<small>${u.esc(ad ? adKisa(ad) : 'Adı girilmedi')}</small></span>` : et ? `<span class="tn-hs bos">– <em>${et}</em></span>` : '');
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
  const gazSira = (r) => (botasMi(r) ? 0 : { LNG: 1, CNG: 2 }[r.gaz] || 3);

  const grupAd = (g) => (!g || g === 'Diğer' ? 'Büyük Marmara' : g);
  const gruplar = () => [...new Set([A().ayarlar.anaSirket || 'Enerya', 'Diğer'].concat(A().sirketler.map((s) => s.grup || 'Diğer')))].map((g) => ({ v: g, y: grupAd(g) }));
  const verisiVar = (r) => GT.h.verili().has(r.ad);

  const SEKMELER = {
    giris: { ad: 'Kullanıcılar', ciz: (kap) => GT.yetkiEkran.ciz(kap) }, // js/views/yetki-ekran.js
    sirketler: {
      ad: 'Şirketler',
      ciz(kap, ay) {
        TL.ciz(kap, {
          id: 'sirketler', ad: 'Şirketler', tekil: 'şirket', veri: () => A().sirketler, anahtar: (r) => r.ad,
          satirRenk: (r) => r.renk || u.sirketRenk(r.ad),
          sira: (a, b) => (+a.sk || 1e9) - (+b.sk || 1e9) || (a.sira || 0) - (b.sira || 0),
          sutunlar: () => [
            { b: 'Şirket kodu', k: 'sk', tip: 'num', d: 0, w: 84, yer: '2000', fmt: (v) => (v === null || v === undefined ? '' : String(v)) },
            { b: 'Kısa ad', k: 'ad', tip: 'text', w: 170, yer: 'Kısa ad', html: (v, r) => GT.kunye.bag('sirketler', r), aciklama: 'Programın her yerinde görünen ad; tıklayınca detay künyesi açılır' },
            { b: 'Grup', k: 'grup', tip: 'sel', w: 120, sec: gruplar, al: (r) => r.grup || 'Diğer', fmt: (v) => grupAd(v) },
            { b: 'Renk', k: 'renk', tip: 'renk', w: 56, al: (r) => r.renk || u.sirketRenk(r.ad) },
            { b: 'Sıra', k: 'sira', tip: 'num', d: 0, w: 56, duzen: verisiVar, al: (r) => (verisiVar(r) ? r.sira : null), fmt: (v) => (v === null || v === undefined ? '–' : String(v)), aciklama: 'Tablolardaki sıra; verisi olmayan şirketin sırası yoktur' },
            aktifSutun,
            { b: 'Raporlarda', k: '_veri', tip: 'roText', w: 150, al: (r) => (r.aktif === false ? 'Görünmez' : verisiVar(r) ? 'Görünür' : 'Verisi yok, görünmez') },
          ],
          bos: () => ({ sk: null, ad: '', grup: A().ayarlar.anaSirket || 'Enerya', aktif: true }),
          dogrula: (r, l) => (!yz(r.ad) ? 'Şirketin kısa adı boş olamaz' : l.some((x) => ayni(x.ad, r.ad)) ? `"${r.ad}" adında bir şirket zaten var` : ''),
          topla: (r) => { r.ad = yz(r.ad); if (r.sira === undefined) r.sira = Math.max(0, ...A().sirketler.map((x) => x.sira || 0)) + 1; },
          once: adOnay,
          silinmez: (r) => { const ay2 = verisiVar(r) ? kullanimVar((d) => (d.botas && d.botas[r.ad]) || (d.revize || []).some((x) => x.sirket === r.ad)) || ay : A().lokasyonlar.some((l) => l.sirket === r.ad) ? ay : null; return ay2 ? `"${r.ad}" ${u.ayAd(ay2)} verilerinde ya da lokasyonlarda kullanılıyor; silmek yerine Aktif sütununda Hayır seçin.` : ''; },
          not: 'Kısa ada tıklayınca detay künyesi açılır: tam ünvan, vergi, IBAN ve iletişim bilgileri. Verisi olmayan şirket raporlarda, kutularda ve denetimlerde görünmez; ilk verisi girilince kendiliğinden gelir.',
        }, ay);
      },
    },
    tedarikciler: {
      ad: 'Tedarikçiler',
      ciz(kap, ay) {
        TL.ciz(kap, {
          id: 'tedarikciler', ad: 'Tedarikçiler', tekil: 'tedarikçi', veri: () => A().tedarikciler, anahtar: (r) => r.ad, hazirla: adlariAc,
          sira: (a, b) => gazSira(a) - gazSira(b) || (a.gaz || '').localeCompare(b.gaz || '', 'tr') || a.ad.localeCompare(b.ad, 'tr'), // BOTAŞ, LNG, CNG: aynı hesabı kullananlar alt alta durur
          sutunlar: () => [
            { b: 'Kısa ad', k: 'ad', tip: 'text', yeniye: true, w: 120, yer: 'Kısa ad', sinif: 'tn-kisa', html: (v, r) => GT.kunye.bag('tedarikciler', r), aciklama: 'Programın her yerinde görünen ad; tıklayınca detay künyesi açılır' },
            { b: 'Gaz türü', k: 'gaz', tip: 'sel', w: 70, sec: () => A().listeler.gazTuru || [] },
            { b: 'Cari kod', k: 'cari', tip: 'text', w: 72, yer: 'Cari kod' },
            hesapSutun('153 hesabı', (r) => (botasMi(r) ? [['hesap', 'Konut'], ['hesapB', 'Serbest']] : [['hesap', '']]), 'Gaz alışının yazıldığı hesap'),
            hesapSutun('621 hesabı', (r) => (botasMi(r) ? [['hesap621', 'Konut'], ['hesap621B', 'Serbest']] : [['hesap621', '']]), 'Gaz bedeli'),
            hesapSutun('740 hesabı', () => [['hesap740', '']], 'Hizmet bedeli'),
            aktifSutun,
          ],
          bos: () => ({ ad: '', gaz: '', cari: '', hesap: '', hesap621: '', hesap740: '', aktif: true, _ad: {} }),
          dogrula: (r, l) => (!yz(r.ad) ? 'Tedarikçinin kısa adı boş olamaz' : l.some((x) => ayni(x.ad, r.ad)) ? `"${r.ad}" adında bir tedarikçi zaten var` : ''),
          topla: (r) => { r.ad = u.trUpper(yz(r.ad)); adlariYaz(r); },
          silinmez: (r) => (botasMi(r) || A().lokasyonlar.some((l) => l.ted === r.ad) || kullanimVar((d) => (d.revize || []).some((x) => u.trUpper(x.ted) === r.ad)) ? `"${r.ad}" alış, lokasyon veya revize kayıtlarında kullanılıyor; silmek yerine Aktif sütununda Hayır seçin.` : ''),
          not: 'Kısa ada tıklayınca detay künyesi açılır: tam ünvan, vergi, IBAN ve iletişim bilgileri. BOTAŞ tek satırdır: Konut 0-300.000 Sm3, Serbest 300.000 Sm3 üzeri alımların hesabıdır. 153 alış, 621 gaz bedeli, 740 hizmet bedeli hesabıdır; muhasebe fişi bu hesapları kullanır.',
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
          id: 'genel', yk: 'hesap', ad: 'Hesap kuralları',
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
