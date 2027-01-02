/* Gaz Takip Programı - çevrimdışı çalışma için uygulama dosyalarını önbelleğe alır.
   Veriler önbelleğe alınmaz (IndexedDB + GitHub). Yeni sürüm yayınlarken SURUM değerini artırın. */
const SURUM = 'gaz-takip-v85';
const DOSYALAR = [
  './', './index.html', './manifest.webmanifest', './css/app.css', './css/yapi.css',
  './js/tema.js', './js/util.js', './js/ikon.js', './js/fark.js', './js/xlsx.js', './js/store.js', './js/github.js', './js/qr.js', './js/baglan.js', './js/kurulum.js','./js/hesap.js', './js/endeks-veri.js', './js/endeks.js', './js/endeks-cek.js', './js/grid.js', './js/yetki.js', './js/app.js', './js/cikis.js', './js/gorunum.js', './js/paylas.js', './js/kontrol.js', './js/hatirlat.js', './js/ozet.js', './js/trend.js', './js/tarife.js', './js/satis.js', './js/km.js', './js/limit-il.js', './js/limit-cek.js', './js/tanim-ek.js', './js/tarife-hizmet.js', './js/tarife-skb.js', './js/tarife-il.js', './js/tarife-tahta.js', './js/tarife-defter.js', './js/tarife-konut.js', './js/odeme-aylik.js',
  './js/views/panel.js', './js/views/analiz.js', './js/views/odemeler.js', './js/views/botas.js', './js/views/cng.js', './js/views/revize.js',
  './js/views/fiyatlar.js', './js/tufe-karsi.js', './js/tufe-pencere.js', './js/tufe-excel.js', './js/views/tufe.js', './js/views/satis.js', './js/views/icmal.js', './js/views/rapor.js', './js/views/sunum.js', './js/views/takip.js', './js/views/tanim-liste.js', './js/views/tanim-km.js', './js/views/tanimlar.js', './js/views/kunye.js', './js/views/yetki-ekran.js', './js/views/ayarlar.js', './js/yapi-simge.js', './js/yapi-veri.js', './js/kabuk.js', './js/duzen.js', './js/views/yeni.js', './js/views/yeni-rapor.js', './js/views/yeni-veri.js', './js/views/yeni-ayar.js',
  './icons/icon.svg', './icons/damga.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './fonts/Montserrat-wght.ttf', './fonts/CourierPrime-Regular.ttf', './fonts/CourierPrime-Bold.ttf', './fonts/ElYazisi.ttf', './ses/skb-tufe.mp3', './ses/konut-fiyat.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
// Ağ öncelikli: güncel sürüm varsa onu al, yoksa (çevrimdışı) önbellekten aç
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.status === 200) { const kopya = r.clone(); caches.open(SURUM).then((c) => c.put(e.request, kopya)); }
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});
