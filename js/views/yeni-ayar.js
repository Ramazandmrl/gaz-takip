/* Gaz Takip Programı - Ayarlar ve telefonun açılış ekranı (v76, kullanıcı istedi: "bütün tanımlar Ayarlar'da"). Aylık veri girişi v81'den beri
   kendi sekmesindedir (js/views/yeni-veri.js); burada tanımlar, hesap kuralları ve program ayarları kaldı. Listelerin Ekle / Kaydet / Düzenle
   düzeni (v83) js/views/tanim-liste.js'tedir; programda kilit yoktur. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, app = GT.app, K = GT.kabuk, D = K.d, I = GT.simge, N = GT.yeni, esc = u.esc;
  const ayAd = u.ayAd;

  // ---------------- sol liste ----------------
  const A = () => GT.S.ana, sayi = (k) => (A()[k] || []).length;
  const LISTE = () => [
    ['Tanımlar', 'ana', [['sirketler', 'bina', 'Şirketler', sayi('sirketler')], ['tedarikciler', 'kamyon', 'Tedarikçiler', sayi('tedarikciler')], ['lokasyonlar', 'konum', 'LNG / CNG lokasyonları', sayi('lokasyonlar')], ['kategoriler', 'katman', 'Kullanım amaçları', sayi('kategoriler')], ['botasSatirlari', 'belge', 'Botaş fatura satırları', sayi('botasSatirlari')], ['satisgrup', 'cubuk', 'Satış veri grupları', ''], ['limit', 'sinir', 'Tüketim limitleri', ''], ['listeler', 'liste', 'Listeler', '']]],
    ['Hesap', 'veri', [['hesap', 'yuzde', 'Hesap kuralları', ''], ['kontrol', 'hedef', 'Veri kontrolü', '']]],
    ['Program', 'ayar', [['gorunum', 'goz', 'Görünüm', app.gece() ? 'Koyu' : 'Açık'], ['giris', 'kisi', 'Kullanıcılar', sayi('kullanicilar') || ''], ['cihaz', 'telefon', 'Bu cihaz ve telefon', ''], ['yedek', 'bulut', 'Yedek ve GitHub', ''], ['gecmis', 'saat', 'Değişiklik geçmişi', '']]],
  ];
  const TANIM = { hesap: 'genel', sirketler: 1, tedarikciler: 1, lokasyonlar: 1, kategoriler: 1, botasSatirlari: 1, satisgrup: 1, limit: 1, listeler: 1, giris: 1 };
  /** Eski adreslerdeki bölüm adları (v83: kar merkezleri ve eşleştirme tek başlıkta) */
  const ESKI = { karmerkezi: 'satisgrup', esleme: 'satisgrup', genel: 'hesap', kilit: 'sirketler', veri: 'sirketler' };

  // ---------------- sağ taraf ----------------
  function gorunum(kok) {
    kok.innerHTML = `<div class="y-vk"><div class="y-sat"><div><b>Görünüm</b><small>Bütün program koyu ya da açık görünür. Baskı, resim ve Excel açık renkli kalır.</small></div>${K.seg('tema', [['a', 'Açık'], ['k', 'Koyu']], app.gece() ? 'k' : 'a', 'Görünüm')}</div><div class="y-sat"><div><b>Rakamların birimi</b><small>Ana sayfa, Gaz alışları, Gaz satışları ve Rapor kutularında.</small></div>${K.seg('birim', [['s', 'Sm3'], ['t', 'TL'], ['iki', 'İkisi']], D.birim, 'Birim')}</div><div class="y-sat"><div><b>Alış ve ödeme tutarları</b><small>Satış tutarları raporda KDV hariçtir.</small></div>${K.seg('kdv', [['d', 'KDV dahil'], ['h', 'KDV hariç']], D.kdv, 'KDV')}</div><div class="y-sat"><div><b>Açılış görünümü</b><small>Sağ üstteki damgaya basınca açık sayfanın seçimleri saklanır, sayfa hep öyle açılır.</small></div></div></div>`;
  }
  function kontrol(kok) {
    const ay = app.ay, s = GT.kontrol.calistir(ay).sayim;
    kok.innerHTML = `<div class="y-vk"><div class="y-sat"><div><b>${ayAd(ay)}</b><small>Eksik giriş, olağan dışı miktar ve Kayıt ile Ödemeler karşılaştırması</small></div><span class="y-kil${s.eksik ? ' uy' : ' iyi'}">${s.eksik ? `${s.eksik} eksik` : `${I('onay')}Eksik yok`}</span><button type="button" class="y-dugme dolu" data-yis="kontrol">Listeyi aç</button></div></div>`;
    if (!app.salt) { const e = u.el('<div class="y-eski" style="margin-top:16px"></div>'); kok.appendChild(e); GT.ayarKart.kontrol(e); }
  }
  const eskiKart = (l) => (kok) => { kok.classList.add('y-eski'); l.forEach((k) => GT.ayarKart[k](kok)); };
  const OZEL = { gorunum, kontrol, cihaz: eskiKart(['cihaz']), yedek: eskiKart(['github', 'yedek', 'surum']), gecmis: eskiKart(['degisiklik']) };

  // v84 (kullanıcı istedi: "her başlıkta yetkilendirme"): kişinin görmediği başlık listede de yoktur; Kullanıcılar yalnız yetkilinindir
  const gorunen = (id) => (id === 'giris' ? GT.yetki.yetkiliMi() : GT.yetki.gor(id)), GOR = () => LISTE().map((g) => [g[0], g[1], g[2].filter((x) => gorunen(x[0]))]).filter((g) => g[2].length);
  const simdi = () => (D.ayar === 'liste' && !app.telefon ? 'sirketler' : ESKI[D.ayar] || D.ayar);
  K.ayarBaslik = simdi;
  K.ayarBasliklari = () => LISTE().flatMap((g) => g[2].map((x) => x[0]));
  function ayar(kap) {
    const tel = app.telefon, l = GOR(), ilk = simdi(), k = (tel && ilk === 'liste') || gorunen(ilk) || !l.length ? ilk : tel ? 'liste' : l[0][2][0][0]; if (k !== ilk) D.ayar = k;
    const bul = l.flatMap((g) => g[2]).find((x) => x[0] === k), liste = tel && (k === 'liste' || !bul);
    const sol = `<div class="y-ayar-sol">${l.map(([ad, r, x]) => `<div data-yr="${r}"><div class="y-liste-bas">${ad}</div><div class="y-liste">${x.map(([id, ik, t, v]) => `<button type="button" data-yayar="${id}" class="${id === k ? 'on' : ''}"${id === k ? ' aria-current="true"' : ''}><span class="y-ikon">${I(ik)}</span>${t}${String(v).startsWith('<') ? v : `<small>${v}</small>`}${tel ? I('sag', 'ok') : ''}</button>`).join('')}</div></div>`).join('')}</div>`;
    const kn = liste ? null : GT.kunye.acik(k); // v85: listeden açılan detay künye (js/views/kunye.js)
    const bas = liste || !tel ? K.baslik('', liste || !bul ? '' : kn ? GT.kunye.yol(kn) : bul[2]) : kn ? '' : `<div class="y-sbas"><h1>${bul[2]}</h1></div>`;
    const kok = K.sayfa(kap, bas + (liste ? sol : `<div class="y-ayar">${tel ? '' : sol}<div class="y-ayar-sag"><div class="y-alan"></div></div></div>`));
    if (liste) return;
    const alan = kok.querySelector('.y-alan');
    if (kn) { GT.kunye.ciz(alan); return; }
    if (OZEL[k]) { OZEL[k](alan); return; }
    if (!TANIM[k]) return;
    alan.innerHTML = '<div class="y-eski"></div>';
    GT.tanimSekme[TANIM[k] === 1 ? k : TANIM[k]].ciz(alan.querySelector('.y-eski'), app.ay);
  }

  // ---------------- telefon: uygulama klasörü ----------------
  function ev(kap) {
    const n = app.telSalt ? 0 : N.eksikSayisi(), d = u.el(`<div class="y-ev"><h1>Gaz Takip</h1><div class="y-klasor">${K.SIRA.filter(GT.yetki.gor).map((b) => `<button type="button" class="y-uyg" data-yr="${b}" data-yac="${b}"><span class="simge">${I(K.BOL[b][1])}${b === 'veri' && n ? `<small>${n}</small>` : ''}</span><span class="ad">${K.BOL[b][0]}</span></button>`).join('')}</div></div>`);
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
