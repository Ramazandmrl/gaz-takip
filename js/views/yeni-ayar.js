/* Gaz Takip Programı - Ayarlar ve telefonun açılış ekranı (v76, kullanıcı istedi: "bütün tanımlar Ayarlar'da"). Aylık veri girişi v81'den beri
   kendi sekmesindedir (js/views/yeni-veri.js); burada tanımlar, hesap kuralları ve program ayarları kaldı. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, app = GT.app, K = GT.kabuk, D = K.d, I = GT.simge, N = GT.yeni, esc = u.esc;
  const ayAd = u.ayAd;

  // ---------------- sol liste ----------------
  const A = () => GT.S.ana, sayi = (k) => (A()[k] || []).length;
  const LISTE = () => [
    ['Tanımlar', 'ana', [['sirketler', 'bina', 'Şirketler', sayi('sirketler')], ['tedarikciler', 'kamyon', 'Tedarikçiler', sayi('tedarikciler')], ['lokasyonlar', 'konum', 'LNG / CNG lokasyonları', sayi('lokasyonlar')], ['kategoriler', 'katman', 'Kullanım amaçları', sayi('kategoriler')], ['botasSatirlari', 'belge', 'Botaş fatura satırları', sayi('botasSatirlari')], ['karmerkezi', 'hedef', 'Kar merkezleri', ''], ['esleme', 'esle', 'Satış eşleştirme', ''], ['limit', 'sinir', 'Tüketim limitleri', ''], ['listeler', 'liste', 'Listeler', '']]],
    ['Hesap', 'veri', [['hesap', 'yuzde', 'Hesap kuralları', ''], ['kontrol', 'hedef', 'Veri kontrolü', '']]],
    ['Program', 'ayar', [['gorunum', 'goz', 'Görünüm', app.gece() ? 'Koyu' : 'Açık'], ['kilit', 'kilit', 'Kilit', app.salt ? '' : app.progKilitli() ? 'Kilitli' : 'Açık'], ['giris', 'kisi', 'Kullanıcılar', sayi('kullanicilar') || ''], ['cihaz', 'telefon', 'Bu cihaz ve telefon', ''], ['yedek', 'bulut', 'Yedek ve GitHub', ''], ['gecmis', 'saat', 'Değişiklik geçmişi', '']]],
  ];
  const TANIM = { hesap: 'genel', sirketler: 1, tedarikciler: 1, lokasyonlar: 1, kategoriler: 1, botasSatirlari: 1, karmerkezi: 1, esleme: 1, limit: 1, listeler: 1, giris: 1 };
  const KULLANIM = { hesap: ['odeme', 'alis', 'fiyat'], sirketler: ['ana', 'odeme', 'alis', 'satislar', 'raporlar'], tedarikciler: ['alis', 'odeme', 'fiyat'], lokasyonlar: ['alis', 'odeme', 'fiyat'], kategoriler: ['alis', 'fiyat', 'satislar', 'raporlar'], botasSatirlari: ['alis', 'fiyat'], karmerkezi: ['satislar', 'raporlar'], esleme: ['satislar', 'fiyat'], limit: ['satislar', 'fiyat'], listeler: ['alis', 'odeme'] };
  const cipler = (l) => l.map((y) => `<button type="button" class="y-cip" data-yr="${y}" data-ysayfa="${y}">${K.BOL[y][0]}</button>`).join('');

  // ---------------- sağ taraf ----------------
  function gorunum(kok) {
    kok.innerHTML = `<div class="y-vk"><div class="y-sat"><div><b>Görünüm</b><small>Bütün program koyu ya da açık görünür. Baskı, resim ve Excel açık renkli kalır.</small></div>${K.seg('tema', [['a', 'Açık'], ['k', 'Koyu']], app.gece() ? 'k' : 'a', 'Görünüm')}</div><div class="y-sat"><div><b>Rakamların birimi</b><small>Ana sayfa, Gaz alışları, Gaz satışları ve Rapor kutularında.</small></div>${K.seg('birim', [['s', 'Sm3'], ['t', 'TL'], ['iki', 'İkisi']], D.birim, 'Birim')}</div><div class="y-sat"><div><b>Alış ve ödeme tutarları</b><small>Satış tutarları raporda KDV hariçtir.</small></div>${K.seg('kdv', [['d', 'KDV dahil'], ['h', 'KDV hariç']], D.kdv, 'KDV')}</div><div class="y-sat"><div><b>Açılış görünümü</b><small>Sağ üstteki damgaya basınca açık sayfanın seçimleri saklanır, sayfa hep öyle açılır.</small></div></div></div>`;
  }
  function kilit(kok) {
    const kl = app.progKilitli();
    kok.innerHTML = `<div class="y-vk"><div class="y-sat"><div><b>Program kilidi</b><small>Program her açılışta kilitli gelir. Açılınca yalnız boş veri girilebilir.</small></div><span class="y-kil${kl ? '' : ' uy'}">${I(kl ? 'kilit' : 'acik')}${kl ? 'Kilitli' : 'Açık'}</span><button type="button" class="y-dugme${kl ? ' dolu' : ''}" data-yis="kilit">${kl ? 'Kilidi aç' : 'Kilitle'}</button></div>
      <div class="y-sat"><div><b>Dolu veri</b><small>Verisi olan hücre, kayıt ve tanım değiştirilemez, silinemez. Yanlış girilen bir rakam için o ayda “Düzeltme aç” kullanılır; yetkili onayı ister ve değişiklik geçmişine yazılır.</small></div></div>
      <div class="y-sat"><div><b>Geçmiş aylar</b><small>${ayAd(app.sonAy())} öncesindeki aylar bütünüyle kilitlidir; ayı açmak da yetkili onayı ister.</small></div></div></div>`;
  }
  function kontrol(kok) {
    const ay = app.ay, s = GT.kontrol.calistir(ay).sayim;
    kok.innerHTML = `<div class="y-vk"><div class="y-sat"><div><b>${ayAd(ay)}</b><small>Eksik giriş, olağan dışı miktar ve Kayıt ile Ödemeler karşılaştırması</small></div><span class="y-kil${s.eksik ? ' uy' : ' iyi'}">${s.eksik ? `${s.eksik} eksik` : `${I('onay')}Eksik yok`}</span><button type="button" class="y-dugme dolu" data-yis="kontrol">Listeyi aç</button></div></div>`;
    if (!app.salt) { const e = u.el('<div class="y-eski" style="margin-top:16px"></div>'); kok.appendChild(e); GT.ayarKart.kontrol(e); }
  }
  const eskiKart = (l) => (kok) => { kok.classList.add('y-eski'); l.forEach((k) => GT.ayarKart[k](kok)); };
  const OZEL = { gorunum, kilit, kontrol, cihaz: eskiKart(['cihaz']), yedek: eskiKart(['github', 'yedek', 'surum']), gecmis: eskiKart(['degisiklik']) };

  function ayar(kap) {
    const tel = app.telefon, k = (D.ayar === 'liste' && !tel) || D.ayar === 'veri' ? 'sirketler' : D.ayar, l = LISTE(), bul = l.flatMap((g) => g[2]).find((x) => x[0] === k), liste = tel && (k === 'liste' || !bul);
    const sol = `<div class="y-ayar-sol">${l.map(([ad, r, x]) => `<div data-yr="${r}"><div class="y-liste-bas">${ad}</div><div class="y-liste">${x.map(([id, ik, t, v]) => `<button type="button" data-yayar="${id}" class="${id === k ? 'on' : ''}"${id === k ? ' aria-current="true"' : ''}><span class="y-ikon">${I(ik)}</span>${t}${String(v).startsWith('<') ? v : `<small>${v}</small>`}${tel ? I('sag', 'ok') : ''}</button>`).join('')}</div></div>`).join('')}</div>`;
    const bas = liste || !tel ? K.baslik('') : `<div class="y-sbas"><h1>${bul[2]}</h1></div>`;
    const kok = K.sayfa(kap, bas + (liste ? sol : `<div class="y-ayar">${tel ? '' : sol}<div class="y-ayar-sag">${tel ? '' : `<div class="y-ayar-bas"><h2>${bul[2]}</h2></div>`}<div class="y-alan"></div></div></div>`));
    if (liste) return;
    const alan = kok.querySelector('.y-alan');
    if (OZEL[k]) { OZEL[k](alan); return; }
    if (!TANIM[k]) return;
    alan.innerHTML = `${k === 'giris' ? '' : `<div class="y-kural">${I('kilit')}<span>Dolu kayıt değiştirilemez ve silinemez, yeni kayıt eklenir. Kullanıldığı yerler ${cipler(KULLANIM[k] || [])}</span>${app.salt || app.progKilitli() ? '' : `<button type="button" class="y-dugme" style="margin-left:auto" data-duzelt>${app.duzeltAcik('ana') ? 'Düzeltmeyi kapat' : 'Düzeltme aç'}</button>`}</div>`}<div class="y-eski"></div>`;
    const dz = alan.querySelector('[data-duzelt]'); if (dz) dz.onclick = () => (app.duzeltAcik('ana') ? app.kilitle('ana') : app.duzeltAc('ana'));
    GT.tanimSekme[TANIM[k] === 1 ? k : TANIM[k]].ciz(alan.querySelector('.y-eski'), app.ay);
  }

  // ---------------- telefon: uygulama klasörü ----------------
  function ev(kap) {
    const n = app.salt ? 0 : N.eksikSayisi(), d = u.el(`<div class="y-ev"><h1>Gaz Takip</h1><div class="y-klasor">${K.SIRA.map((b) => `<button type="button" class="y-uyg" data-yr="${b}" data-yac="${b}"><span class="simge">${I(K.BOL[b][1])}${b === 'veri' && n ? `<small>${n}</small>` : ''}</span><span class="ad">${K.BOL[b][0]}</span></button>`).join('')}</div></div>`);
    d.onclick = (e) => {
      const x = e.target.closest('[data-yac]'); if (!x) return; const b = x.dataset.yac, r = x.querySelector('.simge').getBoundingClientRect(); if (b === 'ayar') D.ayar = 'liste';
      app.git(b);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const m = u.$('#icerik'); setTimeout(() => m.animate([{ transform: `translate(${r.left}px,${r.top}px) scale(${r.width / innerWidth},${r.height / innerHeight})`, transformOrigin: '0 0', opacity: 0.3, borderRadius: '60px' }, { transform: 'none', transformOrigin: '0 0', opacity: 1, borderRadius: 0 }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' }), 0);
    };
    kap.appendChild(d);
  }

  Object.assign(GT.sayfalar, { ayar: { ciz: (kap) => { K.ayUydur(); ayar(kap); } }, ev: { ciz: ev } });
})();
