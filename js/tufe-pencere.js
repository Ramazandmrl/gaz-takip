/* TÜFE sayfası: sağdaki kutuların (SKB, GB, LNG/CNG, AY AY) pencerelerindeki bağlantılar. v59, kullanıcı istedi: "başka linklere tıklayınca o
   sayfaya gidiyor ve bağ kopuyor; sayfadan çıkmadan yeni pencereler açarak bilgiyi göster, pencerede geri ve kapat simgesi olsun".
   Her bağlantı eskiden gidilen sayfanın ilgili bölümünü aynı sayfanın üstünde açar; bölümü o sayfanın kendi işlevi çizer, rakam iki yerde ayrı
   hesaplanmaz. Geri ve kapat simgelerini u.modal koyar (util.js). Yeni bağlantı: YERLER'e adı ve penceresi yazılır. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, E = GT.endeks;

  /** Bölümü pencerede açar. paylas: bölümün paylaşım modeli, en: pencerenin genişlik sınıfı */
  function pencere(baslik, ic, { paylas, en = '', birim = '' } = {}) {
    const k = u.el(`<div class="yer-pen${en ? ' ' + en : ''}"></div>`);
    k.appendChild(ic);
    if (paylas) (k.querySelector('.tg-dugme, .araclar') || k).appendChild(GT.paylas.buton(paylas, 'Pencereyi paylaş'));
    return u.modal({ baslik, icerik: k, birim, genis: true, sigdir: true, butonlar: [] });
  }
  const yok = (yazi) => u.el(`<div class="uyari-kutu mavi">${u.esc(yazi)}</div>`);
  /** Kendi kendini çizen ekran (SKB, hizmet bedeli, şirket bazlı fiyatlar) */
  const ekran = (ciz, ay, en) => { const x = u.el('<div></div>'), paylas = ciz(x, ay); return [x, { paylas, en }]; };

  function dagilim(ay) {
    const k = GT.kayitDagilim(ay); if (!k) return [yok(`${u.ayAd(ay)} için LNG / CNG alışı yok.`)];
    k.querySelector('h3').appendChild(u.el('<span class="araclar"></span>'));
    const t = k.querySelector('table'), yazi = (r) => [...r.cells].map((c) => c.textContent.trim());
    return [k, { paylas: () => ({ ust: GT.ozet.baslik(), baslik: 'LNG / CNG maliyet dağılımı', vurgu: u.ayAd(ay), alt: '621 gaz bedeli · 740 hizmet bedeli · KDV hariç TL', dosya: `lng-cng-maliyet-dagilimi-${ay}`, not: '',
      bolumler: [{ kolonlar: yazi(t.tHead.rows[0]).map((ad, i) => ({ ad, sol: i === 1 })), satirlar: [...t.tBodies[0].rows].map((r) => ({ tip: '', h: yazi(r) })).concat(t.tFoot ? [...t.tFoot.rows].map((r) => ({ tip: 'toplam', h: yazi(r) })) : []) }] }) }];
  }
  function raporFiyat(ay) {
    const f = GT.rapor.fiyat(ay); if (!f) return [yok(`${u.ayAd(ay)} için birim fiyat girilmedi.`)];
    const k = u.el(`<div>${f.html}</div>`); k.querySelector('h3').appendChild(u.el('<span class="araclar"></span>'));
    return [k, { paylas: f.model, en: 'orta' }];
  }
  function ikiAy(ay) {
    const s = E.sonAy('tufe'), o = { k2: [u.ayKaydir(ay, -12), ay].map((x) => (x > s ? s : x)) }, k = u.el('<div></div>');
    const ciz = (odak) => { k.innerHTML = ''; k.appendChild(E.ikiAy(o, ciz).kart); const x = odak && k.querySelector(odak); if (x) x.focus({ preventScroll: true }); };
    ciz();
    return [k, { en: 'dar' }];
  }

  const YERLER = (E.YERLER = {
    skb: { ad: 'SKB fiyatları', ic: (ay) => ekran(GT.tarife.skbEkrani, ay) },
    il: { ad: 'Şirket bazlı fiyatlar', ic: (ay) => ekran(GT.tarife.ilSayfasi, ay, 'genis') },
    hizmet: { ad: 'Hizmet fiyatları', ic: (ay) => ekran(GT.tarife.hizmetEkrani, ay) },
    cng: { ad: 'LNG/CNG alışları', ic: (ay) => { const x = u.el('<div></div>'); GT.cngOzet(x, ay); return [x]; } },
    odeme: { ad: 'LNG/CNG ödemeleri', ac: (ay) => GT.kutuDuzen.odemePencere('cng', ay, null, [ay], true) },
    kayit: { ad: 'Kayıttaki maliyet dağılımı', ic: dagilim },
    rapor: { ad: 'Rapordaki birim fiyatlar', ic: raporFiyat },
    panel: { ad: 'Ana sayfadaki TÜFE penceresi', ac: (ay) => GT.grafik.tufeDetay(ay) },
    kars: { ad: 'İki ay arasındaki çarpan', ic: ikiAy },
    // yeni ay açılınca çalışılan ay değişir: alttaki pencere eski ayın rakamını göstermesin diye kapanır
    yeni: { ad: 'Yeni ay aç', ac: (ay, kapat) => GT.app.yeniAy().then(() => { if (GT.app.ay !== ay) kapat(null); }) },
  });
  /** Bağlantının penceresini açar. kapat: altta kalan kutu penceresini kapatır */
  E.yerAc = function (yer, ay, kapat) {
    const y = YERLER[yer]; if (!y) return null;
    return y.ac ? y.ac(ay, kapat) : pencere(y.ad, ...y.ic(ay));
  };
})();
