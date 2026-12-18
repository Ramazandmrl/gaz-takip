/* Tema (v58, kullanıcı istedi): "sol menü koyu, sağ taraf gündüz modu seçilebilir ve derecesi ayarlanabilir olsun; bir renk daha ekle".
   Menü ve sayfa ayrı ayrı ayarlanır; seçim bu cihazda durur:
   - 'gt.tema' = 'gece'  → sayfalar koyu (html.gece; renkleri app.css'te)
   - 'gt.temaAyar' = { m: menü koyuluğu 0–100, z: gündüz sayfasının tonu 0–100, n: gece sayfasının koyuluğu 0–100, r: ikinci renk }
   İkinci renk varsayılan olarak kırmızıdır (kullanıcı istedi: "sarı renk değil kırmızı ve cam renkleri olsun"); altın sarısı kaldırıldı.
   Cam: --isik sayfanın arkasındaki yumuşak ışık, --yan-isik menü camındaki ışık, --kart-cam yarı saydam kutu zemini.
   Bu dosya index.html'in başında, stil dosyasından önce çalışır: renkler ilk çizimde yerindedir. Tonlar burada hesaplanıp tek <style> içinde
   yazılır (color-mix eski telefonlarda yok). Yalnız ekran içindir: baskı, paylaşılan resim ve Excel app.css'teki gündüz renkleriyle kalır.
   Yeni ton eklerken GUNDUZ ve GECE listelerine yazın; app.css'teki :root değeri varsayılan ayarın (z = 40) karşılığıdır. */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {}), T = (GT.tema = {}), kok = document.documentElement;
  T.VARSAYILAN = { m: 80, z: 40, n: 50, r: 'kirmizi' };

  // --- renk karışımı: duraklar [[yer, '#renk'], …], t: 0–100 ---
  const coz = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const karis = (a, b, o) => { const x = coz(a), y = coz(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * o).toString(16).padStart(2, '0')).join(''); };
  const ton = (d, t) => { for (let i = 1; i < d.length; i++) if (t <= d[i][0]) return karis(d[i - 1][1], d[i][1], (t - d[i - 1][0]) / (d[i][0] - d[i - 1][0])); return d[d.length - 1][1]; };
  const uc = (a, b, c, orta) => [[0, a], [orta, b], [100, c]];

  // --- sayfa tonları: en açık · varsayılan · en koyu ---
  const GUNDUZ = {
    zemin: ['#FBFBFC', '#EEF0F3', '#D5DAE2'], kart: ['#FFFFFF', '#F8F9FB', '#E9ECF1'], 'kagit-acik': ['#FFFFFF', '#FCFCFD', '#F2F4F7'], 'z-f8fafd': ['#FFFFFF', '#FCFCFD', '#F2F4F7'],
    n2: ['#F1F3F6', '#E5E8ED', '#C8CFDA'], dis: ['#F0F2F5', '#DDE1E8', '#B9C1CE'], ray: ['#FFFFFF', '#FBFBFC', '#EEF1F5'], cizgi: ['#D6DBE3', '#C8CFD9', '#A9B3C1'], cizgi2: ['#E6E9EE', '#DBDFE6', '#C1C9D4'],
  };
  const GECE = {
    zemin: ['#171D29', '#10151F', '#07090E'], kart: ['#212938', '#181F2C', '#0F141D'], 'kagit-acik': ['#273042', '#1D2533', '#141A25'], 'z-f8fafd': ['#273042', '#1D2533', '#141A25'],
    n2: ['#303A4E', '#262F40', '#1A2130'], dis: ['#10151F', '#0B0E15', '#040609'], ray: ['#526A94', '#4A6088', '#3E5379'], cizgi: ['#465166', '#3B4659', '#2E3849'], cizgi2: ['#374154', '#2C3546', '#222A38'],
  };
  // --- menü ve üst çubuk: yukarıdan aşağı üç durak; 0 açık mavi, 100 en koyu lacivert ---
  const MENU = { yan: [['#2F68B2', '#275EA8', '#1D4C93'], ['#34507F', '#25406B', '#182B4C'], ['#1C2538', '#151C2C', '#0E1420']], ust: [['#336EBB', '#235DAD', '#1B509A'], ['#31507F', '#233F6B', '#1B3359'], ['#1E283C', '#171F30', '#111827']] };
  const MENU_GECE = { yan: [['#35598C', '#25426C', '#182C4A'], ['#243553', '#1A273E', '#111A2A'], ['#161D2B', '#10151F', '#090C13']], ust: [['#345888', '#25436B', '#1D3556'], ['#253653', '#1C2A42', '#162135'], ['#181F2E', '#121823', '#0D111A']] };

  // --- ikinci renk: d dolgu, dy dolgunun üstündeki yazı, y yazı, a açık zemin, c çizgi (g: gece karşılığı); m koyu menüdeki yazı, ma açık menüdeki ---
  T.RENKLER = {
    kirmizi: { ad: 'Kırmızı', d: '#E11D3A', dy: '#FFFFFF', y: '#A50E28', a: '#FFE8EB', c: '#E11D3A', m: '#FFA3AE', ma: '#FFE8EB', g: { d: '#D91F3B', dy: '#FFFFFF', y: '#FF9DA9', a: '#40202A', c: '#F0445A' } },
    cam: { ad: 'Cam', d: '#277685', dy: '#FFFFFF', y: '#1B5F6D', a: '#E1F3F6', c: '#4FA6B6', m: '#BDE9F1', ma: '#E6F9FC', g: { d: '#2C7F8F', dy: '#FFFFFF', y: '#A5DFEA', a: '#17333B', c: '#4B9DAD' } },
    murdum: { ad: 'Mürdüm', d: '#7D4A78', dy: '#FFFFFF', y: '#6B3E67', a: '#F3E7F2', c: '#A56B9F', m: '#E6C1DE', ma: '#FBEEF9', g: { d: '#8C5486', dy: '#FFFFFF', y: '#DDB3D4', a: '#38293A', c: '#9A6494' } },
    mor: { ad: 'Mor', d: '#6C44D9', dy: '#FFFFFF', y: '#5A35BD', a: '#EFEAFF', c: '#9671F6', m: '#CDBEFF', ma: '#F0EBFF', g: { d: '#7B57E0', dy: '#FFFFFF', y: '#C4B2FF', a: '#2B2545', c: '#8F72EA' } },
  };

  const sayi = (v, d) => (typeof v === 'number' && isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : d);
  T.oku = function () {
    let a = {}; try { a = JSON.parse(localStorage.getItem('gt.temaAyar') || '{}') || {}; } catch (e) { a = {}; }
    const V = T.VARSAYILAN; return { m: sayi(a.m, V.m), z: sayi(a.z, V.z), n: sayi(a.n, V.n), r: T.RENKLER[a.r] ? a.r : V.r };
  };
  T.yaz = function (degis) {
    const a = Object.assign(T.oku(), degis), V = T.VARSAYILAN;
    try { if (Object.keys(V).every((k) => a[k] === V[k])) localStorage.removeItem('gt.temaAyar'); else localStorage.setItem('gt.temaAyar', JSON.stringify(a)); } catch (e) { /* depo kapalı: seçim yalnız bu açılışta geçerli */ }
    T.uygula(a);
  };
  function degerler(a, gece) {
    const S = gece ? GECE : GUNDUZ, M = gece ? MENU_GECE : MENU, t = gece ? a.n : a.z, R = T.RENKLER[a.r], r = gece ? R.g : R, v = {};
    for (const k in S) v[k] = ton(uc(S[k][0], S[k][1], S[k][2], gece ? 50 : 40), t);
    const dolgu = (x) => { const d = [0, 1, 2].map((i) => ton(uc(x[0][i], x[1][i], x[2][i], 60), a.m)); return [`linear-gradient(180deg, ${d[0]} 0%, ${d[1]} 50%, ${d[2]} 100%)`, d]; };
    const yan = dolgu(M.yan), ust = dolgu(M.ust), koyu = a.m >= 35;
    v['yan-renk'] = yan[0]; v.serit = ust[0]; v['alt-renk'] = ust[1][1]; v['menu-koyu'] = ust[1][2];
    v.cerceve = gece ? karis(ust[1][0], '#7F93B5', 0.35) : ust[1][1];
    v['yan-oge'] = koyu || gece ? 'rgba(255, 255, 255, .06)' : 'rgba(9, 38, 88, .2)';
    v['yan-cizgi'] = `rgba(255, 255, 255, ${koyu || gece ? '.12' : '.2'})`;
    v['iki-d'] = r.d; v['iki-dy'] = r.dy; v['iki-y'] = r.y; v['iki-a'] = r.a; v['iki-c'] = r.c; v['iki-m'] = ton([[0, R.ma], [45, R.m], [100, R.m]], a.m);
    v['yan-vurgu'] = gece ? R.m : r.y; v['zemin-cam'] = `rgba(${coz(v.zemin).join(', ')}, .84)`;
    // cam: arkadaki yumuşak ışık (ikinci renk + buz), yarı saydam kutular, menü camındaki yansıma
    const sv = (h, o) => `rgba(${coz(h).join(', ')}, ${o})`, isik = (yer, h, o, boy) => `radial-gradient(${boy} at ${yer}, ${sv(h, o)} 0%, ${sv(h, 0)} 100%)`;
    v['kart-cam'] = sv(v.kart, gece ? 0.66 : 0.64); v['pencere-cam'] = sv(v.kart, gece ? 0.9 : 0.92);
    v.doku = gece ? `${isik('100% 0%', R.c, 0.2, 'ellipse 52% 50%')}, ${isik('0% 100%', '#5FB6C9', 0.15, 'ellipse 56% 52%')}` : `${isik('100% 0%', R.c, 0.13, 'ellipse 56% 52%')}, ${isik('0% 100%', '#7CC7D8', 0.26, 'ellipse 60% 56%')}, ${isik('62% 100%', '#B9A6E8', 0.12, 'ellipse 40% 40%')}`;
    // menü açıldıkça yansıma azalır: beyaz yazı her tonda okunur
    const g = Math.min(1, 0.16 + 0.84 * a.m / 60), o2 = (x) => +(x * g).toFixed(3);
    v['yan-isik'] = `linear-gradient(112deg, rgba(255, 255, 255, ${o2(0.2)}) 0%, rgba(255, 255, 255, ${o2(0.05)}) 26%, rgba(255, 255, 255, 0) 27%), ${isik('100% 0%', R.c, o2(0.62), 'ellipse 92% 38%')}, ${isik('0% 100%', '#8FDBEA', o2(0.34), 'ellipse 100% 34%')}`;
    v['ust-isik'] = `linear-gradient(180deg, rgba(255, 255, 255, ${o2(0.22)}) 0%, rgba(255, 255, 255, ${o2(0.03)}) 48%, rgba(255, 255, 255, 0) 49%), ${isik('100% 50%', R.c, o2(0.6), 'ellipse 34% 190%')}, ${isik('32% 100%', '#8FDBEA', o2(0.2), 'ellipse 34% 150%')}`;
    return v;
  }
  T.uygula = function (a) {
    a = a || T.oku();
    const css = (sec, v) => `${sec}{${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';')}}`;
    let s = document.getElementById('temaStil');
    if (!s) { s = document.createElement('style'); s.id = 'temaStil'; document.head.appendChild(s); }
    const g = degerler(a, false), n = degerler(a, true);
    s.textContent = `@media screen{${css('html:root', g)}${css('html:root.gece', n)}}`;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = (T.gece() ? n : g)['alt-renk'];
  };
  /** Çubuğun izindeki üç ton (Tema penceresi) */
  T.cubuk = (ne) => (ne === 'm' ? (T.gece() ? MENU_GECE : MENU).yan.map((x) => x[1]) : (T.gece() ? GECE : GUNDUZ).dis);
  T.gece = () => kok.classList.contains('gece');
  /** Hazır görünümler: menü ve sayfa birlikte */
  T.HAZIR = [
    { id: 'ikili', ad: 'Koyu menü, gündüz sayfa', gece: false, m: 80 },
    { id: 'acik', ad: 'Mavi menü, gündüz sayfa', gece: false, m: 5 },
    { id: 'koyu', ad: 'Hepsi koyu', gece: true, m: 80 },
  ];
  T.hazirOlan = () => { const a = T.oku(); return T.gece() ? (a.m >= 35 ? 'koyu' : '') : a.m >= 35 ? 'ikili' : 'acik'; };
  T.onizleme = (h) => { const v = degerler(Object.assign(T.oku(), { m: h.m }), h.gece); return { yan: v['yan-renk'], ust: v.serit, zemin: v.zemin, kart: v.kart, cizgi: v.cizgi, iki: v['iki-d'], dis: v.dis }; };

  try { if (localStorage.getItem('gt.tema') === 'gece') kok.classList.add('gece'); } catch (e) { /* depo kapalı */ }
  T.uygula();
})();
