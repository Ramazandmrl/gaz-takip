/* Görünüm: açık / koyu (v76'da sadeleşti: Apple tasarım dili tek ton takımıyla çalışır; tonlar css/yapi.css'tedir).
   Seçim bu cihazda durur: 'gt.tema' = 'gece' → html.gece. Eski menü / sayfa tonu ayarı ('gt.temaAyar') artık okunmaz.
   Bu dosya index.html'in başında, stil dosyasından önce çalışır: renkler ilk çizimde yerindedir. */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {}), T = (GT.tema = {}), kok = document.documentElement;
  T.gece = () => kok.classList.contains('gece');
  /** Telefonun durum çubuğu ve pencere başlığı sayfanın zeminiyle aynı renk olur */
  T.uygula = function () { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = T.gece() ? '#0B0F1A' : '#E7ECF6'; };
  try { if (localStorage.getItem('gt.tema') === 'gece') kok.classList.add('gece'); } catch (e) { /* depo kapalı */ }
  T.uygula();
})();
