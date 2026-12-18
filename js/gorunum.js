/* Açılış görünümü (v54, kullanıcı istedi: "bayrak simgesi sağ yukarıda, sürümün altında, her yerde aynı; tıklayınca o sayfanın standart
   açılış görüntüsü o olsun"). Bayrağa tıklanınca sayfanın o anki hâli (sekme, seçili şirket, dönem, açık / kapalı yıllar …) saklanır;
   sayfa her açılışta bu hâliyle gelir. Saklamadan yapılan değişiklik geçicidir.
   - Yer: localStorage 'gt.acilis' = { sayfa: { d: sayfa durumu, ls: { anahtar: değer }, o: sayfanın kendi bilgisi } }; cihaza özeldir.
   - "‹ Önceki sayfa" ile dönülen sayfa bırakıldığı gibi kalır. Bir bağlantı belirli bir yere götürüyorsa (app.git(sayfa, hedef, once))
     hedef, sabit görünümün üstüne yazılır.
   - Saklanmayanlar: çalışma ayı (program hep güncel ayla açılır), arama yazısı, kilitler, kaydedilmemiş girişler ve kutuların yeri / boyu
     (onların kendi 🔒 düzen kilidi ve Kaydet'i var).
   - Sayfa kendi durumunu bilir: GT.sayfalar[x].gorunum = { durum(), al(d), ver(d, o) } (dönemi "bugünkü çeyrek" gibi saklamak için). */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, app = GT.app, YER = 'gt.acilis';
  // sayfa → durum: app.durum'daki adı, k: saklanan alanlar, ls: bu cihazda duran seçimler ve boşken sayılan değerleri, sonra: önbelleği boşalt
  const S = {
    panel: { ls: { 'gt.hbOtv': '0' } },
    odemeler: { ls: { 'gt.panelBotasMod': 'ay', 'gt.panelBotasSec': '[]', 'gt.panelCngMod': 'ay', 'gt.panelCngTed': '[]' } },
    satis: { durum: 'satis', k: ['grup', 'kod', 'sekme', 'olcu', 'tur', 'hepsi', 'acik'] },
    botas: { durum: 'botas', k: ['sirket', 'grup', 'sekme', 'alan', 'ayrinti'] },
    cng: { durum: 'cng', k: ['konu', 'sirket', 'ted', 'dolu', 'ara'] },
    revize: { durum: 'revize', k: ['sirket', 'ted', 'fd', 'durum', 'odeme'] },
    kayit: { durum: 'icmal', k: ['sirket', 'sekme'] },
    rapor: { ls: { 'gt.rapor.mod': 'ayrinti' } },
    takip: { ls: { 'gt.takip.secim': '["*"]', 'gt.takip.tvMod': 'yil' } },
    fiyatlar: { durum: 'fiyatlar', k: ['sekme', 'sirket', 'ted', 'kwh'], ls: { 'gt.tarife': '{}', 'gt.birim': 'sm3' }, sonra: () => GT.tarife.secimYenile() },
    tufe: { durum: 'tufe', k: [] },
    tanimlar: { durum: 'tanimlar', k: ['sekme', 'kmSirket'] },
    analiz: { durum: 'analiz', k: ['kapsam', 'kiyas', 'kirilim', 'sirket'] },
  };
  const G = (GT.gorunum = {});
  const kopya = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const oku = () => { try { return JSON.parse(localStorage.getItem(YER) || '{}') || {}; } catch (e) { return {}; } };
  const yaz = (v) => { if (Object.keys(v).length) localStorage.setItem(YER, JSON.stringify(v)); else localStorage.removeItem(YER); };
  const hook = (sayfa) => (GT.sayfalar[sayfa] || {}).gorunum || {};
  /** Sayfanın durum nesnesi (yoksa açılır) */
  G.durum = (sayfa) => { const h = hook(sayfa), ad = (S[sayfa] || {}).durum || sayfa; return h.durum ? h.durum() : (app.durum[ad] = app.durum[ad] || {}); };
  /** Sayfanın şu anki görünümü; görünümü değişmeyen sayfada null */
  G.al = function (sayfa) {
    const s = S[sayfa]; if (!s) return null;
    const d = s.durum ? G.durum(sayfa) : null, h = hook(sayfa), v = { d: {}, ls: {}, o: null };
    if (h.al) { v.o = h.al(d); if (!v.o) return null; }
    for (const k of s.k || []) if (d[k] !== undefined) v.d[k] = kopya(d[k]);
    for (const k in s.ls || {}) v.ls[k] = localStorage.getItem(k);
    return v;
  };
  // karşılaştırma: sıra ve boş / kapalı değerler fark sayılmaz
  const sade = (v) => {
    if (Array.isArray(v)) return v.map(sade);
    if (v && typeof v === 'object') { const r = {}; for (const k of Object.keys(v).sort()) { const x = sade(v[k]); if (x !== undefined) r[k] = x; } return Object.keys(r).length ? r : undefined; }
    return v === null || v === '' || v === false ? undefined : v;
  };
  const iz = (sayfa, v) => { const vs = (S[sayfa] || {}).ls || {}, ls = {}; for (const k in vs) { const x = v.ls[k] === null || v.ls[k] === undefined ? vs[k] : v.ls[k]; try { ls[k] = JSON.parse(x); } catch (e) { ls[k] = x; } } return JSON.stringify(sade({ d: v.d, ls, o: v.o }) || {}); };
  /** 'bos' (görünümü değişmeyen sayfa) | 'yok' (sabitlenmemiş) | 'ayni' | 'farkli' */
  G.hal = function (sayfa) {
    let v = null; try { v = G.al(sayfa); } catch (e) { v = null; }
    if (!v) return 'bos';
    const k = oku()[sayfa];
    return !k ? 'yok' : iz(sayfa, k) === iz(sayfa, v) ? 'ayni' : 'farkli';
  };
  // sabitlendikten sonra adı değişen / silinen şirket ya da tedarikçi: süzgeç boş liste göstermesin, "Tümü" açılsın
  const gecerli = (a, v) => (!v ? true : a === 'sirket' ? GT.h.sirketler().some((s) => s.ad === v) : a === 'ted' ? (GT.S.ana.tedarikciler || []).some((t) => t.ad === v) : true);
  let uygulanan = '';
  /** Sayfa açılırken: sabitlenmiş görünümü yerine koyar (sabitlenmemişse hiçbir şeye dokunmaz) */
  G.ac = function (sayfa) {
    const k = oku()[sayfa], s = S[sayfa]; if (!k || !s) return false;
    try {
      const d = s.durum ? G.durum(sayfa) : null, h = hook(sayfa);
      for (const a of s.k || []) { if (k.d && k.d[a] !== undefined && gecerli(a, k.d[a])) d[a] = kopya(k.d[a]); else delete d[a]; }
      for (const a in s.ls || {}) { const x = k.ls ? k.ls[a] : null; if (x === null || x === undefined) localStorage.removeItem(a); else localStorage.setItem(a, x); }
      if (h.ver && k.o) h.ver(d, kopya(k.o));
      if (s.sonra) s.sonra();
    } catch (e) { console.error(e); return false; }
    uygulanan = sayfa;
    return true;
  };
  /** Sabit görünüm çizilemiyorsa (örn. sonraki sürümde kalkan bir sekme) sabitleme kaldırılır, sayfa ilk hâliyle yeniden çizilir */
  G.vazgec = function (sayfa) {
    if (uygulanan !== sayfa) return false;
    const s = S[sayfa], d = s.durum ? G.durum(sayfa) : {};
    uygulanan = ''; for (const a of s.k || []) delete d[a];
    G.birak(sayfa); u.toast(`${ad()} sayfasının sabit görünümü artık açılamıyor; sayfa ilk hâliyle açıldı.`);
    return true;
  };
  G.sabitle = function (sayfa) { const v = G.al(sayfa); if (!v) return false; const t = oku(); t[sayfa] = v; yaz(t); G.goster(); return true; };
  G.birak = function (sayfa) { const t = oku(); delete t[sayfa]; yaz(t); G.goster(); };

  // ---------------- bayrak: üst çubuğun sağ ucunda, sürüm yazısının altında ----------------
  const ad = () => (app.MENU.find((x) => x.ad === app.sayfa) || { yazi: 'Bu' }).yazi;
  const METIN = {
    yok: (a) => [`Açılış görünümünü sabitle`, `Sayfayı istediğiniz hâle getirip bayrağa tıklayın: <b>${a}</b> her açılışta bu görünümle gelir.`, 'Çalışma ayı sabitlenmez, program güncel ayla açılır.'],
    ayni: (a) => ['Bu görünüm sabit', `<b>${a}</b> her açılışta şu anki hâliyle gelir. Değiştirip bayrağa yeniden tıklarsanız yeni hâli sabitlenir.`, ''],
    farkli: () => ['Sabit görünümden farklı', 'Bayrağa tıklarsanız açılış görünümü bu olur. Tıklamazsanız sayfa bir sonraki açılışta sabit hâline döner.', ''],
    bos: (a) => ['Hep aynı açılır', `<b>${a}</b> sayfasında sabitlenecek bir seçim yok.`, ''],
  };
  const ETIKET = { yok: 'Açılış görünümünü sabitle', ayni: 'Açılış görünümü sabit', farkli: 'Yeni görünümü sabitle', bos: 'Bu sayfa hep aynı açılır' };
  let kap = null, son = '';
  function kur() {
    const yer = u.$('#ustSurum'); if (!yer || kap) return !!kap;
    yer.innerHTML = `<span class="surum-rozet" title="Program sürümü: ${GT.SURUM}. sürüm">v${GT.SURUM}</span>
      <div class="by-kl"><button type="button" class="by" id="bayrak" aria-describedby="byBalon"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path class="direk" d="M5.5 3v18.5"/><path class="bez" d="M5.5 4.2c4-2 6.6 2 13.5 0-1.6 3-1.6 5.4 0 8.4-6.9 2-9.5-2-13.5 0z"/></svg><i></i></button><div class="by-balon" id="byBalon" role="tooltip"></div></div>`;
    kap = yer.querySelector('.by-kl');
    const b = kap.querySelector('.by'), kapat = () => kap.classList.remove('acik');
    b.onclick = () => {
      const h = G.hal(app.sayfa);
      if (h === 'yok' || h === 'farkli') {
        G.sabitle(app.sayfa);
        u.toast(`⚑ ${ad()} artık her açılışta bu görünümle gelecek.`, 'ok');
        if (app.telefon) kap.classList.add('acik'); // telefonda üzerine gelme yok: açıklama ve "kaldır" burada görünür
      } else kap.classList.toggle('acik');
    };
    kap.addEventListener('click', (e) => {
      const x = e.target.closest('[data-by]'); if (!x) return;
      kapat();
      if (x.dataset.by === 'birak') { G.birak(app.sayfa); u.toast(`${ad()} için sabit görünüm kaldırıldı.`); } else { G.ac(app.sayfa); app.ciz(); window.scrollTo(0, 0); }
      b.focus({ preventScroll: true });
    });
    document.addEventListener('pointerdown', (e) => { if (!kap.contains(e.target)) kapat(); }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') kapat(); });
    const gec = u.debounce(() => G.goster(), 160); // sayfa kendi içinde değişince (sekme, yıl kapatma …) bayrağın hâli de değişir
    for (const t of ['click', 'change', 'keyup']) document.addEventListener(t, gec);
    return true;
  }
  G.goster = function () {
    uygulanan = '';
    if (!kur()) return;
    const yok = GT.store.bosMu(); kap.hidden = yok; if (yok) return;
    const h = G.hal(app.sayfa), yeni = `${app.sayfa}|${h}`; if (yeni === son) return; son = yeni;
    const b = kap.querySelector('.by'), [bas, metin, not] = METIN[h](u.esc(ad()));
    b.dataset.hal = h; b.setAttribute('aria-label', `${ad()}: ${ETIKET[h]}`); b.setAttribute('aria-pressed', h === 'ayni');
    kap.querySelector('.by-balon').innerHTML = `<b class="by-bas">${bas}</b><p>${metin}</p>${not ? `<p class="by-not">${not}</p>` : ''}${h === 'ayni' || h === 'farkli' ? `<div class="by-dg">${h === 'farkli' ? '<button type="button" data-by="don">Sabit görünüme dön</button>' : ''}<button type="button" data-by="birak">Sabitlemeyi kaldır</button></div>` : ''}`;
  };
})();
