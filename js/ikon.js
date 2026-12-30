/* Hareketli renkli ikonlar (v58, kullanıcı istedi: "eklediğim fotoğraftaki uygun ikonları burada uygula"; görsel: "UI in Motion", 42 küçük etkileşim).
   Çizimler bu program için yapıldı; görseldeki fikir ve renkler esas alındı. Dosya dışarıdan bir şey indirmez.
   - GT.ikon('kart') → <svg class="ikn i-kart">: hareketi css/app.css'te (".ikn" bölümü); düğmenin ya da satırın üzerine gelince oynar,
     "hareketi azalt" ayarı açık olan cihazda durur.
   - Programdaki yazıların içinde geçen 🔒 💾 🗑 gibi simgeler ekranda kendiliğinden bu ikonlara çevrilir (EMOJI). Simgenin kendisi görünmez
     yazı olarak kalır: kopyalama, ekran okuyucu ve arama aynı çalışır. Yazıyı üreten yerlere dokunmak gerekmez.
   - dalga: ana düğmelere basınca tıklanan yerden yayılan halka ("Ripple Tap"). */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  // renkler: mavi, yeşil, mor, pembe, turuncu; koyu çizgiler yazının rengini alır (gece modunda açılır)
  const M = '#3478F6', Y = '#1DBF85', R = '#8E4EF0', P = '#F2478B', T = '#FF8C1A', K = 'currentColor', G = '#D3D7E3';
  const cz = (d, r, k = 2.2, ek = '') => `<path d="${d}" fill="none" stroke="${r}" stroke-width="${k}" stroke-linecap="round" stroke-linejoin="round"${ek}/>`;
  const dk = (x, y, w, h, r, f, ek = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${ek}/>`;
  const TIK = (r = '#fff', k = 3) => cz('M10.5 16.6l4 4 7.6-8.6', r, k, ' class="tik" pathLength="1"');
  const KILIT = (acik) => `${cz(acik ? 'M10.5 14V9.5a5.5 5.5 0 0 1 10.9-1.2' : 'M10.5 14.5V10a5.5 5.5 0 0 1 11 0v4.5', K, 2.8, ' class="kol"')}${dk(6.5, 14, 19, 14, 3.6, acik ? Y : '#E11D3A')}<circle cx="16" cy="19.8" r="1.9" fill="#fff"/>${cz('M16 20.5v3', '#fff', 1.9)}`;
  const I = {
    // 20 Grid ↔ List
    izgara: ['#1DBF85', M, R, P].map((r, i) => `<rect class="k${i}" x="${i % 2 ? 17 : 4}" y="${i > 1 ? 17 : 4}" width="11" height="11" rx="2.6" fill="${r}"/>`).join(''),
    // 31 Card Flip
    kart: `${dk(3, 6.5, 26, 19, 3.4, T)}${dk(3, 11, 26, 4.6, 0, '#1E2233')}${dk(21, 19.4, 5, 3, 1, '#fff')}`,
    // 42 Bar Chart
    cubuk: [[3, 9, M], [9, 15, Y], [15, 24, R], [21, 20, '#A66BF5'], [27, 13, P]].map(([x, h, r], i) => dk(x - 0.5, 29 - h, 4.4, h, 1.2, r, ` class="k${i}"`)).join(''),
    // 07 Download
    indir: `<circle cx="16" cy="16" r="12.2" fill="#E3EDFF" stroke="${M}" stroke-width="2.2"/><g class="ok">${cz('M16 9.5v11M11.5 16.3l4.5 4.4 4.5-4.4', M, 2.6)}</g>${TIK(M, 2.8)}`,
    // 08 Upload
    yukle: `<path d="M9.5 21.5a5.5 5.5 0 0 1-.6-10.9 7.5 7.5 0 0 1 14.4 1.3 4.9 4.9 0 0 1-.6 9.6z" fill="#E4D6FF"/>` + `<g class="ok">${cz('M16 22V10.5M11.6 14.6L16 10.2l4.4 4.4', R, 2.6)}</g>${dk(7, 26, 18, 2.6, 1.3, R)}`,
    // 26 Charging: tank dolumu
    dolum: `<rect x="3" y="9.5" width="23.5" height="13.5" rx="3.8" fill="#fff" stroke="#1E2233" stroke-width="2.2"/>` + `${dk(28, 13.2, 2.4, 6, 1.2, '#1E2233')}${dk(5.6, 12.1, 18.3, 8.3, 1.8, T, ' class="dol"')}<path d="M15.8 10.8l-5 6.2h3.7l-1.2 5 5.2-6.5h-3.8z" fill="#fff" stroke="#1E2233" stroke-width="1.1" stroke-linejoin="round"/>`,
    // 29 Stepper
    adim: `${dk(1.5, 8.5, 29, 15, 7.5, '#E9ECF5', ` stroke="${G}" stroke-width="1"`)}<g class="eksi"><circle cx="9.2" cy="16" r="5.6" fill="#fff"/>${cz('M6.8 16h4.8', P, 2)}</g><g class="arti"><circle cx="22.8" cy="16" r="5.6" fill="#5B4FE9"/>${cz('M20.4 16h4.8M22.8 13.6v4.8', '#fff', 2)}</g>`,
    // 32 Drag to Sort
    sirala: [[3.5, P], [12.5, Y], [21.5, T]].map(([y, r], i) => `<g class="k${i}">${dk(3, y, 26, 7.2, 2.2, '#fff', ` stroke="${i === 1 ? Y : G}" stroke-width="1.4"`)}${dk(5.6, y + 2.1, 3.1, 3.1, 0.9, r)}${dk(11.5, y + 2.7, 13, 1.9, 0.95, '#AEB4C4')}</g>`).join(''),
    // 10 Doc Preview
    belge: `<g class="kagit"><path d="M8 3.5h11.5L26 10v17a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 27V6A2.5 2.5 0 0 1 8 3.5z" fill="#fff" stroke="#B9BFD0" stroke-width="1.5"/><path d="M19.5 3.5V8a2 2 0 0 0 2 2H26z" fill="#FFC9DC"/>` + `${dk(9, 8.5, 7.5, 3.2, 1, P)}${dk(9, 14.6, 13, 2, 1, '#AEB4C4', ' class="s1"')}${dk(9, 19, 13, 2, 1, '#AEB4C4', ' class="s2"')}${dk(9, 23.4, 8, 2, 1, '#AEB4C4', ' class="s3"')}</g>`,
    // 05 Checkbox
    onay: `${dk(4.5, 4.5, 23, 23, 6.5, Y)}${TIK()}`,
    // 15 Search Expand
    ara: `${dk(1.8, 8.5, 28.4, 15, 7.5, '#fff', ` stroke="${M}" stroke-width="2"`)}<circle cx="9.2" cy="15.4" r="3.3" fill="none" stroke="#1E2233" stroke-width="1.9"/>` + `${cz('M11.7 17.9l2 2', '#1E2233', 1.9)}${dk(16, 14.9, 8, 2.2, 1.1, '#AEB4C4', ' class="yazi"')}${dk(25, 12.3, 1.5, 7.4, 0.7, M, ' class="imlec"')}`,
    // 18 Range Slider
    cetvel: `${dk(2.5, 20.4, 27, 3, 1.5, '#F9C6DA')}${dk(2.5, 20.4, 17, 3, 1.5, P)}<g class="tut"><path d="M13.5 6.5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2.2L19.5 15.5l-1.8-2h-2.2a2 2 0 0 1-2-2z" fill="#1E2233"/>${dk(16, 8.1, 7, 1.9, 0.9, '#fff')}<circle cx="19.5" cy="21.9" r="4.6" fill="#fff" stroke="${P}" stroke-width="2.4"/></g>`,
    // 30 Progress Ring
    halka: `<circle cx="16" cy="16" r="12" fill="#fff" stroke="#E4D6FF" stroke-width="3.6"/><path class="yay" d="M16 4a12 12 0 1 1 0 24a12 12 0 1 1 0-24" fill="none" stroke="${R}" stroke-width="3.6" stroke-linecap="round" pathLength="100" stroke-dasharray="78 100"/><circle cx="12.6" cy="12.9" r="1.8" fill="#1E2233"/><circle cx="19.4" cy="19.1" r="1.8" fill="#1E2233"/>` + cz('M20 11.8l-8 8.4', '#1E2233', 1.9),
    // 09 Open Folder
    klasor: `<path d="M3.5 8.5a2 2 0 0 1 2-2h7l3 3h11a2 2 0 0 1 2 2V24h-25z" fill="#E59400"/><g class="yaprak">` + `${dk(7.5, 8.5, 17, 13, 1.5, '#fff')}${dk(10, 11.5, 9, 1.8, 0.9, '#AEB4C4')}${dk(10, 14.8, 12, 1.8, 0.9, '#AEB4C4')}</g><path class="on" d="M3 16.5h26l-1.5 8.8a2 2 0 0 1-2 1.7H6.5a2 2 0 0 1-2-1.7z" fill="#FFB020"/>`,
    // 41 Day / Night
    gece: `<g class="gunduz">${dk(1.5, 8, 29, 16, 8, '#8CC8FF')}<circle cx="9.5" cy="16" r="5" fill="#fff"/>${cz('M18.5 18.5h6M20.5 14h5', '#fff', 2.2)}</g><g class="geceleyin">${dk(1.5, 8, 29, 16, 8, '#1C1F52')}<path d="M25.6 18.9a5.4 5.4 0 1 1-4.3-8 4.4 4.4 0 0 0 4.3 8z" fill="#fff"/><circle cx="7.5" cy="13" r="1" fill="#fff"/><circle cx="12" cy="18.5" r="1.2" fill="#fff"/><circle cx="13.5" cy="12" r=".8" fill="#fff"/></g>`,
    // 25 Avatar Stack: üç renk
    renkler: [[8.5, T], [16, M], [23.5, P]].map(([x, r], i) => `<circle class="k${i}" cx="${x}" cy="16" r="6.8" fill="${r}" stroke="#fff" stroke-width="1.6"/>`).join(''),
    // tekerlek
    teker: `<g class="don"><path fill="#5A6785" fill-rule="evenodd" d="${disli()}"/><circle cx="16" cy="16" r="2.4" fill="${P}"/></g>`,
    // 16 Notification
    zil: `<g class="can"><path d="M16 4.5a7.5 7.5 0 0 1 7.5 7.5c0 6 2.5 7.5 2.5 9H6c0-1.5 2.5-3 2.5-9A7.5 7.5 0 0 1 16 4.5z" fill="#FFE3C7" stroke="${T}" stroke-width="2.2" stroke-linejoin="round"/>${cz('M13.5 24.5a2.7 2.7 0 0 0 5 0', T, 2.2)}</g><circle class="rozet" cx="24.5" cy="8" r="5" fill="#E11D3A"/>`,
    // 38 Unlock
    kilit: KILIT(false), 'kilit-acik': KILIT(true),
    // 39 Trash
    cop: `<path d="M8 11h16l-1.5 16a2.2 2.2 0 0 1-2.2 2h-8.6a2.2 2.2 0 0 1-2.2-2z" fill="#FFC9DC" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>${cz('M13.5 15.5l.5 9M18.5 15.5l-.5 9', P, 2)}<g class="kapak">${cz('M6 8.2h20M13 8V5.2h6V8', K, 2.4)}</g>`,
    // 40 Copy
    kopya: `${dk(2.5, 8, 27, 16, 3.5, '#D9F6EA', ` stroke="${Y}" stroke-width="1.8"`)}${cz('M7 16.3l3 3 5.5-6.3', Y, 2.6, ' class="tik" pathLength="1"')}${dk(18.5, 13.6, 7.5, 1.9, 0.9, Y)}${dk(18.5, 17.4, 5, 1.9, 0.9, Y)}`,
    // 37 Connecting
    bag: `${cz('M4.5 13.5a16.3 16.3 0 0 1 23 0', K, 2.8, ' class="d3"')}${cz('M9 18.2a10 10 0 0 1 14 0', K, 2.8, ' class="d2"')}<circle class="d1" cx="16" cy="23.5" r="2.7" fill="${K}"/>`,
    // 19 Tab Switch: mavi çubuklar · 27 Equalizer
    artan: [[3, 8], [9, 12], [15, 16], [21, 20], [27, 25]].map(([x, h], i) => dk(x - 0.5, 29 - h, 4.4, h, 1.2, M, ` class="k${i}"`)).join(''),
    esit: [[3, 17, '#5B4FE9'], [9, 25, R], [15, 20, P], [21, 12, T], [27, 7, '#FFB020']].map(([x, h, r], i) => dk(x - 0.5, 29 - h, 4.4, h, 2.2, r, ` class="k${i}"`)).join(''),
    // 03 Spinner · 28 Play / Pause · 36 Carousel
    don: `<circle cx="16" cy="16" r="11.5" fill="none" stroke="#FFE3C7" stroke-width="3.4"/>${cz('M16 4.5a11.5 11.5 0 0 1 11.5 11.5', T, 3.4, ' class="yay2"')}`,
    oynat: `<circle cx="16" cy="16" r="13" fill="${T}"/><path class="ucgen" d="M12.8 10.2v11.6L22.6 16z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>`,
    durdur: `<circle cx="16" cy="16" r="13" fill="${T}"/>${dk(11.2, 10.2, 3.6, 11.6, 1.4, '#fff')}${dk(17.2, 10.2, 3.6, 11.6, 1.4, '#fff')}`,
    slayt: `<g class="slay">${dk(3, 4.5, 26, 17, 3.4, Y)}</g>${[8.5, 13.5, 18.5, 23.5].map((x, i) => `<circle cx="${x}" cy="26.8" r="2" fill="${i === 2 ? R : G}"/>`).join('')}`,
    // görselde karşılığı olmayan ama programda geçenler: aynı dille
    takvim: `${dk(4, 6, 24, 22, 4, '#fff', ' stroke="#B9BFD0" stroke-width="1.5"')}<path d="M4 10a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v3H4z" fill="${P}"/>${cz('M10.5 3.5v4.5M21.5 3.5v4.5', K, 2.4)}${[[8, 16.5, M], [14, 16.5, Y], [20, 16.5, R], [8, 22, T], [14, 22, M]].map(([x, y, r]) => dk(x, y, 4, 3.6, 1, r)).join('')}`,
    kisi: `<circle cx="16" cy="16" r="13" fill="${M}"/><circle cx="16" cy="12.6" r="4.6" fill="#fff"/><path d="M7.4 25.6a9.2 9.2 0 0 1 17.2 0A13 13 0 0 1 7.4 25.6z" fill="#fff"/>`,
    bina: `${dk(6, 3.5, 13, 25, 2, M)}${dk(19, 12, 8, 16.5, 1.8, R)}${[[9, 7.5], [13.5, 7.5], [9, 12.5], [13.5, 12.5], [9, 17.5], [13.5, 17.5], [21.5, 15.5], [21.5, 20.5]].map(([x, y]) => dk(x, y, 2.6, 2.6, 0.7, '#fff')).join('')}`,
    alev: `<path class="alv" d="M16.8 3c1.2 5 6.7 7.5 6.7 14.3A7.5 7.5 0 0 1 16 28.5a7.5 7.5 0 0 1-7.5-7.7c0-3.1 1.5-5.2 3-6.8.4 2.2 1.5 3.3 2.8 3.7C13.3 12.2 14 6.7 16.8 3z" fill="${T}"/><path d="M16.3 17.5c.6 2.4 3 3.3 3 6a3.3 3.3 0 0 1-6.6 0c0-2.2 2-3.4 3.6-6z" fill="${P}"/>`,
    kamyon: `<g class="kmy">${dk(2, 8, 17, 14, 2.4, M)}<path d="M19 12.5h5l5 5V22H19z" fill="#8CB4FF"/><circle cx="8.5" cy="23.5" r="3.2" fill="#1E2233"/><circle cx="23.5" cy="23.5" r="3.2" fill="#1E2233"/><circle cx="8.5" cy="23.5" r="1.2" fill="#fff"/><circle cx="23.5" cy="23.5" r="1.2" fill="#fff"/></g>`,
    telefon: `${dk(8.5, 3, 15, 26, 3.6, '#1E2233')}${dk(10.5, 6.2, 11, 18, 1.2, '#E4D6FF')}${dk(13, 9.5, 6, 6, 1.6, R)}<circle cx="16" cy="26.6" r="1.1" fill="#fff"/>`,
    yazici: `${dk(9, 3.5, 14, 8, 1.4, '#fff', ' stroke="#B9BFD0" stroke-width="1.5"')}${dk(3.5, 10.5, 25, 12, 3, '#5A6785')}<g class="cik">${dk(9, 17.5, 14, 11, 1.4, '#fff', ' stroke="#B9BFD0" stroke-width="1.5"')}${dk(11.5, 21, 9, 1.8, 0.9, P)}${dk(11.5, 24.4, 6, 1.8, 0.9, '#AEB4C4')}</g><circle cx="24.6" cy="14" r="1.3" fill="${Y}"/>`,
    anahtar: `<g class="can"><circle cx="11" cy="12" r="6" fill="none" stroke="${T}" stroke-width="3.4"/>${cz('M15.3 16.3L26 27M22 23l3-3M19 20l2.5-2.5', T, 3.2)}</g>`,
  };
  Object.assign(I, {
    // 13 Send · 34 Typing · Paylaş menüsü
    posta: `<g class="uc">${dk(3, 7, 26, 18, 3.2, M)}${cz('M4.5 9.5L16 18l11.5-8.5', '#fff', 2.4)}</g>`,
    mesaj: `<path d="M16 4.5c7 0 12.5 4.7 12.5 10.700S23 25.900 16 25.900a15 15 0 0 1-3.6-.4L6 28.5l1.4-5.1A10 10 0 0 1 3.5 15.200C3.5 9.200 9 4.5 16 4.5z" fill="${Y}"/>${[10.5, 16, 21.5].map((x, i) => `<circle class="k${i}" cx="${x}" cy="15.3" r="1.9" fill="#fff"/>`).join('')}`,
    excel: `${dk(5, 3.5, 22, 25, 3, '#fff', ` stroke="${Y}" stroke-width="1.8"`)}${dk(5, 3.5, 22, 7, 3, Y)}${[0, 1, 2].map((i) => `<g class="s${i + 1}">${dk(8.5, 14 + i * 4.6, 5.5, 2, 0.9, Y)}${dk(16, 14 + i * 4.6, 7.5, 2, 0.9, '#AEB4C4')}</g>`).join('')}`,
    resim: `${dk(3, 5, 26, 22, 4, '#fff', ' stroke="#B9BFD0" stroke-width="1.5"')}<circle class="k1" cx="21.5" cy="12" r="2.8" fill="${T}"/><path d="M4 24.5l7.5-9 5.5 6.5 3.5-4 7.5 6.5a3 3 0 0 1-2.700 2.2H6.5a3 3 0 0 1-2.5-2.2z" fill="${R}"/>`,
    gonder: `<g class="uc2"><path d="M4 15.200L28 4.500 19.500 28l-4.700-9.200z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/>${cz('M14.800 18.800L28 4.500', K, 2.4)}</g>`,
    // 14 Menu → Close · 24 Toast
    menu: `${dk(3, 3, 26, 26, 7, P)}<g class="cz3">${cz('M9.5 11h13', '#fff', 2.8)}${cz('M9.5 16h13', '#fff', 2.8)}${cz('M9.5 21h13', '#fff', 2.8)}</g>`,
    carpi: `<circle cx="16" cy="16" r="13" fill="#E11D3A"/>${cz('M11.5 11.5l9 9M20.5 11.5l-9 9', '#fff', 3)}`,
    bilgi: `<circle cx="16" cy="16" r="13" fill="${M}"/><circle cx="16" cy="10.2" r="1.9" fill="#fff"/>${cz('M16 15.5v7', '#fff', 3.2)}`,
    // 17 Star Rating
    yildiz: `<path class="yld" d="M16 3.5l3.8 8 8.7 1.1-6.4 6 1.700 8.700L16 23.100l-7.800 4.200 1.700-8.700-6.4-6 8.700-1.100z" fill="${P}"/>`,
    kalem: `<g class="klm"><path d="M5 27l1.6-6.700L20.5 6.400a2.5 2.5 0 0 1 3.5 0l1.600 1.600a2.5 2.5 0 0 1 0 3.5L11.700 25.400z" fill="${T}"/><path d="M5 27l1.6-6.700 5.100 5.100z" fill="#FFE3C7"/>${cz('M18 9l5 5', '#fff', 2)}<path d="M5 27l.7-2.900 2.200 2.200z" fill="#1E2233"/></g>`,
    cevir: `<g class="don">${cz('M26 16a10 10 0 1 1-3.2-7.300', M, 3.2)}${cz('M23.5 3.5v5.700h-5.700', M, 3.2)}</g>`,
    // v60 Çıkış: kapı ve dışarı çıkan ok
    cikis: `${dk(4, 3.5, 15, 25, 2.8, '#5A6785')}${dk(7, 6.500, 9, 22, 1.2, '#DCE5F5')}<circle cx="13.5" cy="17" r="1.3" fill="#5A6785"/><g class="ok">${cz('M15.5 16H28M23.2 11l5 5-5 5', '#E11D3A', 3.2)}</g>`,
    saat: `<circle cx="16" cy="16" r="12" fill="#fff" stroke="${R}" stroke-width="3"/>${cz('M16 9.5V16l4.5 3', '#1E2233', 2.4, ' class="akrep"')}`,
    ekran: `${dk(3, 5, 26, 17, 3, '#1E2233')}${dk(5.4, 7.4, 21.2, 12.2, 1.4, '#E3EDFF')}${dk(8.5, 10.5, 9, 2, 0.9, M)}${dk(8.5, 14.5, 13, 2, 0.9, Y)}${dk(10, 25, 12, 2.6, 1.3, '#AEB4C4')}`,
  });
  for (const k in I) I[k] = I[k].replace(/(\.\d)00(?=\D)/g, '$1');
  /** Sekiz dişli tekerlek (ortası delik) */
  function disli() {
    const n = 8, d = [], f = (r, a) => `${(16 + r * Math.cos(a)).toFixed(2)} ${(16 + r * Math.sin(a)).toFixed(2)}`;
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = Math.PI / n; d.push(f(9.8, a - b * 0.62), f(13.4, a - b * 0.36), f(13.4, a + b * 0.36), f(9.8, a + b * 0.62)); }
    return `M${d.join('L')}Z M21.4 16A5.4 5.4 0 1 0 10.6 16A5.4 5.4 0 1 0 21.4 16Z`;
  }
  GT.ikon = (ad, sinif = '') => `<svg class="ikn i-${ad}${sinif ? ' ' + sinif : ''}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${I[ad] || ''}</svg>`;
  GT.ikon.adlar = Object.keys(I);
  /** Kapanış yüzdesi: halkanın dolan kısmı gerçek değerdir (görselde 30) */
  GT.ikon.yuzde = (yz) => `<svg class="ikn i-yuzde" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="12" fill="none" stroke="#E0D2FF" stroke-width="5"/><path class="yay" d="M16 4a12 12 0 1 1 0 24a12 12 0 1 1 0-24" fill="none" stroke="${yz >= 100 ? Y : R}" stroke-width="5" pathLength="100" stroke-dasharray="${Math.max(0, Math.min(100, yz))} 100"/></svg>`;
  /** Yazının yanında, yazı boyunda */
  GT.ikon.yazida = (ad) => `<g-ik aria-hidden="true">${GT.ikon(ad)}</g-ik> `;
  /** Küçük cam karonun içinde (menü, üst çubuk) */
  GT.ikon.karo = (ad) => `<span class="ik">${GT.ikon(ad)}</span>`;

  // ---------------------------------------------------------------------
  //  Yazıların içindeki simgeler → ikon
  // ---------------------------------------------------------------------
  const EMOJI = GT.ikon.EMOJI = {
    '🔒': 'kilit', '🔐': 'kilit', '🔓': 'kilit-acik', '🔑': 'anahtar', '💾': 'onay', '✅': 'onay', '☑': 'onay', '📋': 'kopya', '📎': 'kopya', '🗑': 'cop', '🔔': 'zil',
    '📊': 'cubuk', '📈': 'artan', '📉': 'esit', '📄': 'belge', '📝': 'belge', '🧾': 'belge', '📆': 'takvim', '📅': 'takvim', '🗓': 'takvim', '👤': 'kisi', '🏢': 'bina',
    '⬇': 'indir', '📥': 'indir', '⬆': 'yukle', '📤': 'yukle', '☁': 'yukle', '🔥': 'alev', '🚚': 'kamyon', '💳': 'kart', '🔎': 'ara', '🔍': 'ara', '⚙': 'teker', '🎚': 'cetvel',
    '📱': 'telefon', '📲': 'telefon', '🖨': 'yazici', '🎞': 'slayt', '⟳': 'cevir', '↻': 'cevir', '↺': 'cevir', '✎': 'kalem', '✏': 'kalem', '✔': 'onay', '⚠': 'zil', '⧉': 'kopya', '✨': 'yildiz',
    '🕘': 'saat', '💻': 'ekran', '⚡': 'dolum', '🪜': 'artan', '🔊': 'esit', '🔇': 'esit', '❚❚': 'durdur',
  };
  const RE = new RegExp(`(${Object.keys(EMOJI).join('|')})\\uFE0F?`, 'gu');
  const ATLA = 'option, textarea, script, style, svg, g-ik, [contenteditable="true"], .ikn-yok';
  function yaziCevir(n) {
    const s = n.nodeValue, a = n.parentElement; RE.lastIndex = 0;
    if (!a || !RE.test(s) || a.closest(ATLA)) return;
    const f = document.createDocumentFragment(); let son = 0, m; RE.lastIndex = 0;
    while ((m = RE.exec(s))) {
      if (m.index > son) f.append(s.slice(son, m.index));
      // kendi etiket adları (g-ik, g-yz): sayfaların <i>, <b>, <span> kuralları bunlara karışmaz
      const i = document.createElement('g-ik'); i.setAttribute('aria-hidden', 'true'); i.innerHTML = GT.ikon(EMOJI[m[1]], m[1] === '↺' ? 'ters' : m[1] === '🔇' ? 'sus' : ''); const b = document.createElement('g-yz'); b.textContent = m[0]; i.prepend(b);
      f.append(i); son = m.index + m[0].length;
    }
    if (son < s.length) f.append(s.slice(son));
    n.replaceWith(f);
  }
  function tara(k) {
    if (k.nodeType === 3) { yaziCevir(k); return; }
    if (k.nodeType !== 1 || k.closest(ATLA)) return;
    const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT), l = []; let n;
    while ((n = w.nextNode())) { RE.lastIndex = 0; if (n.nodeValue.length && RE.test(n.nodeValue)) l.push(n); }
    l.forEach(yaziCevir);
  }
  function basla() {
    for (const e of document.querySelectorAll('[data-ikon]')) e.innerHTML = GT.ikon(e.dataset.ikon); // index.html'deki yerler
    tara(document.body);
    new MutationObserver((l) => { for (const m of l) { if (m.type === 'characterData') yaziCevir(m.target); else for (const n of m.addedNodes) if (n.isConnected) tara(n); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
    document.addEventListener('pointerdown', dalga);
  }
  /** Basılan ana düğmede tıklanan yerden yayılan halka */
  function dalga(e) {
    const b = e.target.closest && e.target.closest('.btn.ana, .btn.turuncu, .te-guncelle, .te-kaydet, .te-kop'); if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), c = document.createElement('i'), s = Math.max(r.width, r.height) * 2;
    c.className = 'dalga'; c.setAttribute('aria-hidden', 'true'); c.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.classList.add('dalgali'); b.append(c); setTimeout(() => c.remove(), 600);
  }
  if (document.body) basla(); else document.addEventListener('DOMContentLoaded', basla);
})();
