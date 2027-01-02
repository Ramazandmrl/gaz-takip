/* Botaş alışları: kademe kırılımına göre Sm3 girişi (Dönem Ft) ve önceki aya ait miktar düzeltmeleri (Revize) */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const anahtar = (x) => x.satir + '|' + x.kat;

  function durum() {
    const d = (GT.app.durum.botas = GT.app.durum.botas || {});
    const sir = GT.h.sirketler();
    if (!d.sirket || !sir.some((s) => s.ad === d.sirket)) d.sirket = sir.length ? sir[0].ad : '';
    if (!d.sekme) d.sekme = 'toplu';
    if (!d.alan) d.alan = 's1';
    // v33: grup seçiliyse (Enerya: 'Enerya', Büyük Marmara: '') şirket toplam detayında grubun toplamı gösterilir
    // v34: '*' = All (bütün şirketler: Enerya + Büyük Marmara)
    if (typeof d.grup === 'string' && d.grup !== TUMU && !sir.some((s) => (s.grup || '') === d.grup)) d.grup = null;
    return d;
  }
  // v33 (kullanıcı istedi): grup başlıkları. Enerya = bütün illerin toplamı; grubu olmayan şirketler (Yalova, Çorlu) = Büyük Marmara
  // (Tanımlar'da grubu boş ya da "Diğer" olan şirketler Büyük Marmara'dır). v34: en başta "All" = Enerya + Büyük Marmara
  const TUMU = '*';
  const bmMi = (g) => !g || g === 'Diğer';
  const grupKisa = (g) => (g === TUMU ? 'All' : bmMi(g) ? 'Büyük Mar.' : g);
  const grupUzun = (g) => (g === TUMU ? 'All' : bmMi(g) ? 'Büyük Marmara' : g);
  const grupVar = (dr) => typeof dr.grup === 'string';
  const grupUyeleri = (g) => GT.h.sirketler().filter((s) => g === TUMU || (s.grup || '') === g);
  /** Grubun toplamı neyin toplamı: All → Enerya + Büyük Marmara, Enerya → bütün illerin, Büyük Mar. → Yalova + Çorlu */
  const grupAciklama = (g, uy) => (g === TUMU ? 'Enerya + Büyük Marmara' : bmMi(g) ? uy.map((s) => s.ad).join(' + ') : 'bütün illerin');
  /** Rakam sütunu genişliği (v33, kullanıcı istedi): Sm3 ve TL alanlarına 10 basamak + 2 ondalık sığar (−9.999.999.999,99) */
  const RAKAM_W = 128;
  // v35 (kullanıcı bildirdi): Botaş sayfasındaki revize rakamları tahmindir; gerçekleşen revize ayrı "Revize" sayfasındadır
  const REVIZE_TAHMIN = 'Revize Bilg. Tahm.: Botaş alışları sayfasındaki revize rakamları tahmini bilgilerle oluşur. Asıl gerçekleşen revize rakamları ayrı "Revize" sayfasındadır.';
  /** Üzerine gelince (ya da klavyeyle odaklanınca) hemen görünen açıklama balonu (v35). Sekme şeridi kaydırmalı olduğundan balon sayfaya sabitlenir. */
  const balonKapat = () => document.querySelectorAll('.ipucu-balon').forEach((x) => x.remove());
  function ipucuBagla(el, metin) {
    el.removeAttribute('title');
    el.setAttribute('aria-description', metin);
    const goster = () => {
      balonKapat();
      const b = document.createElement('div');
      b.className = 'ipucu-balon'; b.setAttribute('role', 'tooltip'); b.textContent = metin;
      document.body.appendChild(b);
      const r = el.getBoundingClientRect();
      b.style.left = Math.max(8, Math.min(r.left, innerWidth - b.offsetWidth - 8)) + 'px';
      b.style.top = (r.bottom + 6) + 'px';
    };
    el.addEventListener('mouseenter', goster);
    el.addEventListener('focus', goster);
    ['mouseleave', 'blur', 'click'].forEach((o) => el.addEventListener(o, balonKapat));
  }

  // ---------- şirket kilidi (v34, kullanıcı istedi) ----------
  // Verisi girilen şirketin dönem (ya da revize) miktarları değişmesin diye şirket kendi içinde kilitlenir. Ay verisinde tutulur
  // (d.botasKilit = { donem: {Denizli: true}, revize: {...} }): bütün cihazlarda geçerli, geri alınabilir.
  const KILIT_AD = { donem: 'dönem fatura bilgisi', revize: 'revize bilgisi' };
  function kilitler(ay, tur) {
    const d = GT.store.donem(ay);
    const k = d && d.botasKilit && d.botasKilit[tur];
    return k && typeof k === 'object' ? k : {};
  }
  const kilitliMi = (ay, tur, sirket) => !!kilitler(ay, tur)[sirket];
  function kilitDegis(ay, tur, sirket) {
    if (!GT.app.anaKontrol()) return false;
    if (GT.app.kilit) { u.toast(`🔒 ${u.ayAd(GT.app.ay)} kilitli: önce ${GT.app.ayKilitYeri(GT.app.ay)} tıklayıp ayı açın.`, 'uyari'); return false; }
    const d = GT.store.donem(ay, true);
    if (!d.botasKilit || typeof d.botasKilit !== 'object' || Array.isArray(d.botasKilit)) d.botasKilit = {};
    const k = (d.botasKilit[tur] = d.botasKilit[tur] && typeof d.botasKilit[tur] === 'object' ? d.botasKilit[tur] : {});
    const kapat = !k[sirket];
    if (kapat) k[sirket] = true; else delete k[sirket];
    if (!Object.keys(k).length) delete d.botasKilit[tur];
    if (!Object.keys(d.botasKilit).length) delete d.botasKilit;
    GT.store.donemDegisti(ay);
    u.toast(kapat ? `🔒 ${sirket} · ${KILIT_AD[tur]} kilitli: değiştirilemez (açmak için "🔒 Kilitli" düğmesine tıklayın)` : `🔓 ${sirket} · ${KILIT_AD[tur]} açık: giriş yapılabilir`, 'ok');
    return true;
  }
  /** Tabloyu yeniden çizer; yan kaydırma yerinde kalır */
  function yerindeCiz(kap, fn) {
    const sar = kap.querySelector('.grid-sar'), x = sar ? sar.scrollLeft : 0;
    fn();
    const yeni = kap.querySelector('.grid-sar'); if (yeni) yeni.scrollLeft = x;
  }

  // ---------- v36 (kullanıcı istedi): şirket ekranında Kaydet / Geri al (v38: Son kaydedilene dön) ----------
  // Şirket ekranında (sayfa ya da pencere) yapılan her değişiklik "💾 Kaydet"e basılana kadar adım adım "↶ Geri al" ile geri alınabilir.
  // Değişiklik yine hemen işlenir (toplamlar güncellenir); "Kaydet" geri alma adımlarını kapatır ve değişiklik kaydına not düşer.
  // Adımlar oturum boyunca saklanır (sayfa yeniden çizilse, pencere kapansa da kaybolmaz).
  const DONEM_ALAN = [['s1', '1. Sm3', 'sm3'], ['s2', '2. Sm3', 'sm3'], ['matrah', 'Elle matrah', 'tl'], ['indirim', 'İndirim (matrah)', 'tl'], ['f2', '2. fiyat (satıra özel)', 'fiyat'], ['o2', '2. ÖTV (satıra özel)', 'fiyat'], ['h', 'Ek bedel', 'fiyat']];
  const REVIZE_ALAN = [['s', 'Düzeltilen Sm3', 'sm3'], ['matrah', 'Elle matrah', 'tl']];
  const SIFIR_ESIT = { s1: 1, s2: 1, indirim: 1, h: 1, s: 1 }; // boş = 0 sayılan alanlar (elle matrah boşsa hesaplanan kullanılır: 0 ile aynı değil)
  const BIRIM = { sm3: 'Sm3', tl: 'TL', fiyat: 'TL/Sm3' };
  const degerAl = (o, a) => (o && typeof o[a] === 'number' ? o[a] : undefined);
  const esitMi = (a, x, y) => { if (SIFIR_ESIT[a]) { x = x || 0; y = y || 0; } return x === y || (typeof x === 'number' && typeof y === 'number' && Math.abs(x - y) < 1e-9); };
  const farkDeger = (v, birim) => (v === undefined ? '—' : u.fmt(v, birim === 'fiyat' ? 6 : 2));
  /** İki şirket kaydı (Botaş: {donem, revize}) arasındaki alan farkları: [{ tur, k, alan, ad, birim, satir, yer, e (önce), n (sonra) }] */
  function alanFarklari(once, sonra) {
    const l = [];
    const ekle = (tur, l1, l2, anahtarF, alanlar, yerF) => {
      const m = new Map();
      for (const x of l1 || []) m.set(anahtarF(x), { a: x });
      for (const x of l2 || []) { const k = anahtarF(x); const v = m.get(k) || {}; v.b = x; m.set(k, v); }
      for (const [k, v] of m) for (const [alan, ad, birim] of alanlar) {
        if (tur === 'revize' && k === 'Konut' && alan === 's') continue; // Konut miktarı otomatik hesaplanır
        const e = degerAl(v.a, alan), n = degerAl(v.b, alan);
        if (!esitMi(alan, e, n)) l.push({ tur, k, alan, ad, birim, satir: v.a || v.b, yer: yerF(v.a || v.b), e, n });
      }
    };
    ekle('donem', once && once.donem, sonra && sonra.donem, anahtar, DONEM_ALAN, (x) => { const f = u.faturaAlt(x.satir, x.kat); return `Dönem Ft › ${u.amac(x.kat).ad}${f ? ' · ' + f : ''}`; });
    ekle('revize', once && once.revize, sonra && sonra.revize, (x) => x.kat, REVIZE_ALAN, (x) => `Revize Ft (tahmin) › ${u.amac(x.kat).ad}`);
    return l;
  }
  /** Bir alan farkını şirket kaydına uygular (deger undefined = alanı boşalt) */
  function farkUygula(b, f, deger) {
    if (!Array.isArray(b[f.tur])) b[f.tur] = [];
    const liste = b[f.tur];
    let x = liste.find((y) => (f.tur === 'donem' ? anahtar(y) : y.kat) === f.k);
    if (!x) { x = f.tur === 'donem' ? { satir: f.satir.satir, kat: f.satir.kat, tip: f.satir.tip } : { kat: f.satir.kat }; liste.push(x); }
    if (deger === undefined) delete x[f.alan]; else x[f.alan] = deger;
  }
  const taslaklar = new Map(); // 'ay|şirket' → [{ once, sonra (şirket kaydının JSON'u), ad }]
  const tAnahtar = (ay, sirket) => ay + '|' + sirket;
  function kayitJson(ay, sirket) { const d = GT.S.donem[ay]; const b = d && d.botas ? d.botas[sirket] : undefined; return b === undefined ? 'null' : JSON.stringify(b); }
  /** Kaydedilmemiş adım sayısı. Rakamlar başka yoldan (örn. üstteki ↶) ilk hâline döndüyse adımlar kendiliğinden kapanır. */
  const taslakSayisi = (ay, sirket) => {
    const k = tAnahtar(ay, sirket), l = taslaklar.get(k);
    if (!l || !l.length) return 0;
    if (kayitJson(ay, sirket) === l[0].once) { taslaklar.delete(k); return 0; }
    return l.length;
  };
  /** Değişiklik olduysa bir geri alma adımı ekler */
  function taslakEkle(ay, sirket, once, ad) {
    const sonra = kayitJson(ay, sirket);
    if (sonra === once) return false;
    const k = tAnahtar(ay, sirket), l = taslaklar.get(k) || [];
    l.push({ once, sonra, ad });
    taslaklar.set(k, l);
    sira.push(k); if (sira.length > 500) sira.shift();
    // v38: henüz kayıt yoksa değişiklikten önceki hâl son kaydedilen olur ("Son kaydedilene dön" ona döner)
    if (!kayitliAl(ay, sirket)) { kayitliYaz(ay, sirket, once, 'once'); GT.store.donemDegisti(ay); }
    return true;
  }
  function kayitKoy(ay, sirket, json) {
    const d = GT.store.donem(ay, true);
    if (!d.botas) d.botas = {};
    if (json === 'null') delete d.botas[sirket]; else d.botas[sirket] = JSON.parse(json);
    GT.store.donemDegisti(ay);
  }
  /** Son adımı (hepsi: bütün adımları) geri alır. Geri aldıysa true. */
  async function taslakGeriAl(ay, sirket, hepsi = false) {
    const k = tAnahtar(ay, sirket), l = taslaklar.get(k);
    if (!l || !l.length) return false;
    if (!GT.app.kilitKontrol(ay)) return false;
    if (kayitJson(ay, sirket) !== l[l.length - 1].sonra && !(await u.onay(`${sirket} rakamları bu ekrandaki son değişiklikten sonra başka bir yerde de değişti (örn. "Dönem Fatura Bilg." sekmesi ya da üstteki ↶). Geri alınırsa o değişiklik de geri alınır.`, { baslik: 'Geri al', evet: 'Yine de geri al' }))) return false;
    const adim = hepsi ? l[0] : l[l.length - 1];
    if (hepsi) l.length = 0; else l.pop();
    if (!l.length) taslaklar.delete(k);
    kayitKoy(ay, sirket, adim.once);
    u.toast(hepsi ? `↶ ${sirket}: kaydedilmemiş bütün değişiklikler geri alındı` : `↶ ${sirket}: ${adim.ad} geri alındı`, 'ok');
    return true;
  }
  // ---------- v38 (kullanıcı istedi): "Son kaydedilene dön" (eskiden "Excel verisine döndür") ----------
  // Her ay × şirket için son kaydedilen hâl dönem verisinde saklanır: d.botasKayitli[şirket] = { t, k, tur, b }
  //  · 💾 Kaydet → o anki hâl (tur 'kaydet')
  //  · kilitli (kapanmış) bir ay düzenlemeye açılınca → açıldığı andaki hâl, yani kapanıştaki hâl (tur 'kapanis')
  //  · kayıt yokken ilk değişiklik → değişiklikten önceki hâl (tur 'once')
  // Değişiklik kaydı ve geri alma bu alanı saymaz (fark.js ATLA).
  const KAYIT_TUR = { kaydet: '💾 Kaydet', kapanis: 'kapanmış ayın hâli', once: 'ilk değişiklikten önceki hâl' };
  function kayitliYaz(ay, sirket, json, tur) {
    const d = GT.S.donem[ay]; if (!d) return;
    if (!d.botasKayitli || typeof d.botasKayitli !== 'object') d.botasKayitli = {};
    d.botasKayitli[sirket] = { t: new Date().toISOString(), k: (GT.app && GT.app.kullaniciAdi && GT.app.kullaniciAdi()) || '', tur, b: json === 'null' ? null : JSON.parse(json) };
  }
  const kayitliAl = (ay, sirket) => { const d = GT.S.donem[ay]; return d && d.botasKayitli ? d.botasKayitli[sirket] || null : null; };
  function kayitliBilgi(k) {
    if (!k) return '';
    const t = new Date(k.t);
    return `${t.toLocaleDateString('tr-TR')} ${t.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}${k.k ? ' · ' + k.k : ''} · ${KAYIT_TUR[k.tur] || ''}`;
  }
  /** Son kaydedilen hâlden farklı rakam sayısı */
  const kayitFarki = (ay, sirket) => { const k = kayitliAl(ay, sirket); return k ? alanFarklari(k.b, JSON.parse(kayitJson(ay, sirket))).length : 0; };
  /** Kaydedilmemiş değişiklik: bu oturumdaki adımlar, yoksa son kayıttan bu yana farklı rakamlar */
  const kaydedilmemis = (ay, sirket) => taslakSayisi(ay, sirket) || kayitFarki(ay, sirket);
  /** Kapanmış ay düzenlemeye açılınca: şirketlerin o anki (kapanıştaki) hâli son kaydedilen olur */
  function kapanisKaydi(ay) {
    const d = GT.S.donem[ay]; if (!d || !d.botas) return;
    let n = 0;
    for (const s of Object.keys(d.botas)) {
      const json = JSON.stringify(d.botas[s]), k = kayitliAl(ay, s);
      if (k && JSON.stringify(k.b) === json) continue;
      kayitliYaz(ay, s, json, 'kapanis'); n++;
    }
    if (n) GT.store.donemDegisti(ay);
  }
  GT.on('ayAcildi', kapanisKaydi);
  /** Adımın kısa adı: ilk değişen alan (önceki → şimdiki) */
  function adimAdi(once, sonra) {
    const fl = alanFarklari(JSON.parse(once), JSON.parse(sonra));
    const f = fl[0];
    return f ? `${f.yer} › ${f.ad}: ${farkDeger(f.e, f.birim)} → ${farkDeger(f.n, f.birim)}${fl.length > 1 ? ` (+${fl.length - 1} alan)` : ''}` : 'değişiklik';
  }
  /** Şirket düğmesindeki ✎ işareti (kaydedilmemiş değişiklik) */
  function hapYenile(ay, sirket) {
    const n = kaydedilmemis(ay, sirket);
    document.querySelectorAll('.sirket-seridi .sirket-hap').forEach((b) => {
      if (b.dataset.s !== sirket) return;
      b.classList.toggle('taslakli', n > 0);
      const im = b.querySelector('.ts-im');
      if (n && !im) b.insertAdjacentHTML('beforeend', '<span class="ts-im" aria-hidden="true">✎</span>');
      else if (!n && im) im.remove();
      b.title = n ? `${sirket}: ${n} değişiklik kaydedilmedi` : '';
    });
  }
  function taslakKaydet(ay, sirket, sessiz) {
    if (!GT.app.anaKontrol()) return 0;
    const n = kaydedilmemis(ay, sirket);
    if (!n) return 0;
    taslaklar.delete(tAnahtar(ay, sirket));
    kayitliYaz(ay, sirket, kayitJson(ay, sirket), 'kaydet');
    GT.store.kayitNotu(GT.store.donemYolu(ay), `💾 Botaş · ${sirket}: ${n} değişiklik kaydedildi`);
    if (!sessiz) u.toast(`💾 ${sirket}: ${n} değişiklik kaydedildi`, 'ok');
    return n;
  }
  /** Kaydet / Geri al şeridi ve kaydedilmemiş değişikliklerin listesi (önceki → şimdiki) */
  function taslakSeridi(ay, sirket, yeniden) {
    const l = taslaklar.get(tAnahtar(ay, sirket)) || [];
    const n = l.length;
    const k = kayitliAl(ay, sirket);
    const simdi = JSON.parse(kayitJson(ay, sirket));
    const fk = k ? alanFarklari(k.b, simdi) : [];
    const fl = n ? alanFarklari(JSON.parse(l[0].once), simdi) : fk;
    const durum = n ? `✎ <b>${n}</b> değişiklik kaydedilmedi` : fk.length ? `✎ Son kayıttan bu yana <b>${fk.length}</b> rakam değişti` : '✓ Kaydedilmemiş değişiklik yok';
    const kaydetVar = n || fk.length;
    const el = u.el(`<div class="taslak-serit${kaydetVar ? ' var' : ''}" role="group" aria-label="Kaydet ve geri al">
      <div class="ts-ust"><span class="ts-durum" aria-live="polite">${durum}</span>
      <button type="button" class="btn kucuk" data-t="geri" ${n ? GT.app.girisOz() : 'disabled'} title="${n ? u.esc('Son değişikliği geri alır: ' + l[n - 1].ad) : 'Geri alınacak değişiklik yok'}">↶ Geri al</button>
      <button type="button" class="btn kucuk ana" data-t="kaydet" ${kaydetVar ? GT.app.girisOz() : 'disabled'} title="Değişiklikleri kaydeder; bundan sonra bu ekrandan geri alınmaz, &quot;Son kaydedilene dön&quot; bu hâle döner">💾 Kaydet</button>
      <span class="bosluk"></span>
      ${k ? `<span class="ts-kayit kucuk soluk" title="Son kaydedilen hâl">💾 Son kayıt: ${u.esc(kayitliBilgi(k))}</span>` : ''}
      <button type="button" class="btn kucuk" data-t="kayitli" ${fk.length ? GT.app.girisOz() : 'disabled'} title="${fk.length ? `Bu şirketin ${u.esc(u.ayAd(ay))} rakamlarını son kaydedilen hâliyle (💾 Kaydet ya da kapanmış ayın hâli) karşılaştırır; seçilenleri geri döndürür` : 'Rakamlar son kaydedilen hâliyle aynı'}">↺ Son kaydedilene dön</button></div>
      ${fl.length ? `<details class="ts-liste" open><summary>${n ? 'Değişenler · önceki → şimdiki' : 'Son kayıttan bu yana değişenler · kaydedilen → şimdiki'}</summary><ul>${fl.slice(0, 40).map((f) => `<li>${u.esc(f.yer)} › ${u.esc(f.ad)}: <span class="ts-eski">${farkDeger(f.e, f.birim)}</span> → <b>${farkDeger(f.n, f.birim)}</b> <small>${BIRIM[f.birim]}</small></li>`).join('')}${fl.length > 40 ? `<li>… ${fl.length - 40} alan daha</li>` : ''}</ul></details>` : n ? '<p class="kucuk soluk ts-ayni">Rakamlar bu ekrandaki ilk hâliyle aynı.</p>' : ''}</div>`);
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-t]'); if (!b || b.disabled) return;
      if (b.dataset.t === 'geri') { if (await taslakGeriAl(ay, sirket)) yeniden(); }
      else if (b.dataset.t === 'kaydet') { taslakKaydet(ay, sirket); yeniden(); }
      else if (await kayitliKarsilastir(ay, [sirket])) yeniden();
    });
    return el;
  }
  /** v38: toplu sekmelerde (Dönem Fatura Bilg. / Revize Bilg. Tahm.) kısa Kaydet / Geri al şeridi: bütün şirketler */
  const sira = []; // değişiklik sırası ('ay|şirket'): toplu ekranda son adımı geri almak için
  function topluSerit(ay, yeniden) {
    const l = GT.h.sirketler().map((s) => ({ ad: s.ad, n: kaydedilmemis(ay, s.ad) })).filter((x) => x.n);
    const top = u.sum(l, (x) => x.n);
    const son = [...sira].reverse().find((k) => k.startsWith(ay + '|') && taslakSayisi(ay, k.slice(ay.length + 1)) > 0);
    const sonSirket = son ? son.slice(ay.length + 1) : null;
    const el = u.el(`<div class="taslak-serit kisa${l.length ? ' var' : ''}" role="group" aria-label="Kaydet ve geri al"><div class="ts-ust">
      <span class="ts-durum" aria-live="polite">${l.length ? `✎ <b>${top}</b> değişiklik kaydedilmedi · ${l.map((x) => u.esc(x.ad)).join(', ')}` : '✓ Kaydedilmemiş değişiklik yok'}</span>
      <button type="button" class="btn kucuk" data-t="geri" ${sonSirket ? GT.app.girisOz() : 'disabled'} title="${sonSirket ? u.esc(`Son değişikliği geri alır (${sonSirket})`) : 'Geri alınacak değişiklik yok'}">↶ Geri al</button>
      <button type="button" class="btn kucuk ana" data-t="kaydet" ${l.length ? GT.app.girisOz() : 'disabled'} title="Bütün şirketlerdeki değişiklikleri kaydeder">💾 Kaydet</button></div></div>`);
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-t]'); if (!b || b.disabled) return;
      if (b.dataset.t === 'geri') { if (await taslakGeriAl(ay, sonSirket)) { sira.splice(sira.lastIndexOf(son), 1); yeniden(); } return; }
      let n = 0;
      for (const x of l) n += taslakKaydet(ay, x.ad, true);
      u.toast(`💾 ${l.length} şirkette ${n} değişiklik kaydedildi`, 'ok');
      yeniden();
    });
    return el;
  }
  /** Toplu tabloda biten adımlar: her şirket için bir geri alma adımı */
  function topluAdimBitti(ay, bek) {
    for (const [s, once] of bek) { taslakEkle(ay, s, once, adimAdi(once, kayitJson(ay, s))); hapYenile(ay, s); }
    bek.clear();
  }
  /** v38 (kullanıcı istedi): şirket(ler)in bu aydaki Botaş rakamlarını son kaydedilen hâliyle karşılaştırır; işaretli farkları
      geri döndürür (her şirket için bir "↶ Geri al" adımı). Döndürdüyse true. */
  async function kayitliKarsilastir(ay, sirketler) {
    const app = GT.app, d0 = GT.S.donem[ay];
    const tum = [], bilgi = {};
    for (const s of sirketler) {
      const k = kayitliAl(ay, s); if (!k) continue;
      bilgi[s] = k;
      const simdi = d0 && d0.botas ? d0.botas[s] : undefined;
      for (const f of alanFarklari(simdi, k.b)) tum.push(Object.assign(f, { sirket: s, kilit: kilitliMi(ay, f.tur, s) }));
    }
    const tek = sirketler.length === 1;
    const kimler = tek ? sirketler[0] : `${sirketler.length} şirket`;
    const tekBilgi = tek && bilgi[sirketler[0]] ? `<p class="kucuk soluk">💾 Son kayıt: ${u.esc(kayitliBilgi(bilgi[sirketler[0]]))}</p>` : '';
    if (!tum.length) { u.bilgi(`✔ ${kimler} · ${u.ayAd(ay)}: Botaş rakamları son kaydedilen hâliyle aynı.`, 'Son kaydedilenle aynı'); return false; }
    const cok = !tek;
    const ic = u.el(`<div class="excel-don kayitli-don">
      <p><b>${u.esc(kimler)} · ${u.esc(u.ayAd(ay))}</b>: son kaydedilen hâlden farklı <b>${tum.length}</b> rakam var. İşaretli olanlar son kaydedilen hâline döner; döndürdükten sonra "↶ Geri al" ile geri alabilirsiniz.</p>${tekBilgi}
      <div class="tablo-kap"><div class="grid-sar"><table class="grid ro excel-don-tablo"><thead><tr><th><input type="checkbox" class="hepsi" checked aria-label="Hepsini seç"></th>${cok ? '<th>Şirket</th>' : ''}<th>Yer</th><th>Alan</th><th class="sag">Şimdiki</th><th class="sag">Son kaydedilen</th></tr></thead><tbody>
      ${tum.map((f, i) => `<tr class="${f.kilit ? 'pasif' : ''}"><td><input type="checkbox" data-i="${i}" ${f.kilit ? 'disabled' : 'checked'} aria-label="${u.esc(f.yer + ' › ' + f.ad)}"></td>${cok ? `<td title="${u.esc('Son kayıt: ' + kayitliBilgi(bilgi[f.sirket]))}">${u.esc(f.sirket)}</td>` : ''}<td>${u.esc(f.yer)}</td><td>${u.esc(f.ad)} <small class="soluk">${BIRIM[f.birim]}</small>${f.kilit ? ' <span class="rozet">🔒 Kilitli</span>' : ''}</td><td class="sag">${farkDeger(f.e, f.birim)}</td><td class="sag"><b>${farkDeger(f.n, f.birim)}</b></td></tr>`).join('')}
      </tbody></table></div></div>
      <p class="kucuk soluk">Son kaydedilen hâl: "💾 Kaydet"e basıldığı an; kapanmış bir ay açıldıysa açıldığı andaki (kapanıştaki) hâl; hiç kaydedilmediyse ilk değişiklikten önceki hâl. "—" = boş (elle matrah boşsa hesaplanan matrah kullanılır). 🔒 Kilitli satırlar için önce o şirketin sütun kilidini açın.</p></div>`);
    const hepsi = ic.querySelector('.hepsi');
    hepsi.onchange = () => ic.querySelectorAll('tbody input:not(:disabled)').forEach((c) => { c.checked = hepsi.checked; });
    const r = await u.modal({ baslik: `↺ Son kaydedilene dön · ${kimler}`, icerik: ic, genis: true, butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: '↺ Seçilenleri son kaydedilene döndür', tip: 'ana', deger: (k) => [...k.querySelectorAll('tbody input:checked')].map((c) => +c.dataset.i) }] });
    if (!r || !r.length) return false;
    if (!app.kilitKontrol(ay)) return false;
    const d = GT.store.donem(ay, true);
    if (!d.botas) d.botas = {};
    const secili = new Set(r), onceler = {}, say = {}, tam = new Set();
    for (const s of new Set(r.map((i) => tum[i].sirket))) {
      onceler[s] = kayitJson(ay, s);
      const hepsiSecili = tum.every((f, i) => f.sirket !== s || secili.has(i));
      say[s] = tum.filter((f, i) => f.sirket === s && secili.has(i)).length;
      // bütün farklar seçildiyse kayıt olduğu gibi konur (taslak adımları da kendiliğinden kapanır)
      if (hepsiSecili) { const b = bilgi[s].b; if (b === null || b === undefined) delete d.botas[s]; else d.botas[s] = JSON.parse(JSON.stringify(b)); tam.add(s); continue; }
      if (!d.botas[s]) d.botas[s] = { donem: [], revize: [] };
      tum.forEach((f, i) => { if (f.sirket === s && secili.has(i)) farkUygula(d.botas[s], f, f.n); });
    }
    GT.store.donemDegisti(ay);
    // tamamı döndüyse rakamlar son kaydedilenle aynı: kaydedilmemiş adım kalmaz (vazgeçmek için üstteki ↶); bir kısmı döndüyse bir geri alma adımı
    for (const [s, once] of Object.entries(onceler)) { if (tam.has(s)) taslaklar.delete(tAnahtar(ay, s)); else taslakEkle(ay, s, once, `Son kaydedilene dönüş (${say[s]} rakam)`); hapYenile(ay, s); }
    u.toast(`↺ ${r.length} rakam son kaydedilen hâline döndü. Vazgeçerseniz üstteki ↶ ile geri alabilirsiniz.`, 'ok');
    return true;
  }

  function fiyatNotu(ay) {
    const k = (GT.S.ana.botasSatirlari || [])[0];
    if (!k) return '';
    const bf = GT.h.botasFiyat(ay, k.kat);
    const onceki = u.ayKaydir(ay, -1);
    return `Birim fiyatlar: ${bf.yok ? '<span class="rozet kirmizi">girilmemiş</span>' : bf.devralindi ? `<span class="rozet sari">${u.ayAd(bf.kaynak)} fiyatları devralındı</span>` : '<span class="rozet yesil">bu ay girildi</span>'} · Revize fiyatı: ${u.ayAd(onceki)}${GT.app.salt ? '' : ' · <a href="#/fiyatlar">Fiyatları düzenle</a>'}`;
  }

  /** Şirket sütunları: şirket rengi + grup değişiminde kalın ayraç (Enerya | Yalova & Çorlu) */
  function sirketSutunlari(sirketler, ek) {
    return sirketler.map((s, i) => Object.assign({
      b: s.ad, sirket: s.ad, tip: 'num', d: 2, w: RAKAM_W,
      renk: u.sirketRenk(s.ad), ayrac: i > 0 && (s.grup || '') !== (sirketler[i - 1].grup || ''),
      aciklama: s.grup ? `${s.ad} · ${s.grup} grubu` : s.ad,
    }, ek));
  }
  /** Renkli şirket şeridi (hızlı geçiş + renk anahtarı). onGrup verilirse grup başlıkları (ENERYA, BÜYÜK MAR.) düğmedir:
      tıklanınca grubun toplamı (v33, kullanıcı istedi); grupSecili: seçili grup ('' = Büyük Marmara, null = yok) */
  function sirketSeridi(secili, onSec, { grupSecili = null, onGrup = null, soluklastir = false } = {}) {
    const ss = GT.h.sirketler();
    // v34 (kullanıcı istedi): bir şirket ya da grup seçiliyken diğerleri soluk (ne seçildiği net görünsün); grubun şirketleri soluk değil
    const secimVar = soluklastir && (!!secili || grupSecili !== null);
    const uyeMi = (s) => grupSecili !== null && (grupSecili === TUMU || (s.grup || '') === grupSecili);
    let h = `<div class="sirket-seridi${secimVar ? ' secimli' : ''}">`, grup = null;
    // v34 (kullanıcı istedi): ENERYA'nın başında "All" = Enerya + Büyük Marmara toplamı
    if (onGrup) h += `<button type="button" class="grup-ad grup-btn tumu-btn${grupSecili === TUMU ? ' secili' : ''}" data-grup="${TUMU}" aria-pressed="${grupSecili === TUMU}" title="All: Enerya + Büyük Marmara (bütün şirketler) toplamı">All</button><span class="ayrac-cizgi"></span>`;
    ss.forEach((s) => {
      if ((s.grup || '') !== grup) {
        if (grup !== null) h += '<span class="ayrac-cizgi"></span>';
        grup = s.grup || '';
        const g = grup, uyeler = ss.filter((x) => (x.grup || '') === g);
        h += onGrup
          ? `<button type="button" class="grup-ad grup-btn${grupSecili === g ? ' secili' : ''}" data-grup="${u.esc(g)}" aria-pressed="${grupSecili === g}" title="${u.esc(grupUzun(g))}: ${u.esc(grupAciklama(g, uyeler))} toplamı">${u.esc(grupKisa(g))}</button>`
          : `<span class="grup-ad">${u.esc(grupKisa(g))}</span>`;
      }
      // v36: kaydedilmemiş değişikliği olan şirketin düğmesinde ✎ işareti
      const tsk = GT.app && GT.app.ay ? kaydedilmemis(GT.app.ay, s.ad) : 0;
      h += `<button class="sirket-hap ${s.ad === secili ? 'secili' : ''}${uyeMi(s) ? ' uye' : ''}${tsk ? ' taslakli' : ''}" data-s="${u.esc(s.ad)}" style="--renk:${u.sirketRenk(s.ad)}"${s.ad === secili ? ' aria-pressed="true"' : ''}${tsk ? ` title="${u.esc(s.ad)}: ${tsk} değişiklik kaydedilmedi"` : ''}><i></i>${u.esc(s.ad)}${tsk ? '<span class="ts-im" aria-hidden="true">✎</span>' : ''}</button>`;
    });
    const el = u.el(h + '</div>');
    if (onSec || onGrup) el.addEventListener('click', (e) => {
      const g = e.target.closest('[data-grup]');
      if (g && onGrup) { onGrup(g.dataset.grup); return; }
      const b = e.target.closest('[data-s]'); if (b && onSec) onSec(b.dataset.s);
    });
    return el;
  }
  GT.ozet.sirketSeridi = sirketSeridi;

  // ---------- toplu giriş: satırlar x şirketler ----------
  function topluDonem(kap, ay, dr, sonra) {
    const bek = new Map(); // v38: değişiklikten önceki şirket kayıtları (her şirket için bir geri alma adımı)
    const sirketler = GT.h.sirketler();
    const tanim = GT.S.ana.botasSatirlari || [];
    const satirlar = tanim.map((t) => ({ t, tur: 'satir' }));
    satirlar.push({ tur: 'top', ad: 'Toplam Sm3 (taşıma hariç)' }, { tur: 'matrah', ad: u.tlBaslik('Matrah TL') }, { tur: 'kdvli', ad: u.tlBaslik('KDV dahil TL') });
    const bul = (sirket, t) => GT.app.botasSatirlari(ay, sirket).find((x) => anahtar(x) === anahtar(t));
    // v34: şirket isminin yanındaki ✎ (yeşil) tıklanınca o şirketin sütunu kilitlenir (soluk, 🔒); tekrar tıklanınca açılır
    const kl = kilitler(ay, 'donem');
    const kapaliTik = (s) => { if (kilitDegis(ay, 'donem', s.sirket)) yerindeCiz(kap, () => topluDonem(kap, ay, dr, sonra)); };
    const sut = [{ b: 'Kullanım amacı', k: 'ad', tip: 'roText', w: 240, altAd: (r) => (r.tur === 'satir' ? u.faturaAlt(r.t.satir, r.t.kat) : ''), ipucu: (r) => (r.tur === 'satir' ? `Botaş faturasındaki satır: ${r.t.satir}` : '') }].concat(sirketSutunlari(sirketler, {
      duzen: (r) => r.tur === 'satir',
      sinif: (r) => (r.tur === 'satir' ? '' : 'oto'),
      kapaliTik,
    }).map((s) => Object.assign(s, { kapali: !!kl[s.sirket] }))).concat([{ b: 'Toplam', k: 'toplam', tip: 'ro', d: 2, ayrac: true, w: RAKAM_W }]);
    GT.grid.ciz(kap, {
      sutunlar: sut, satirlar,
      satirSinif: (r) => (r.tur !== 'satir' ? 'ara-toplam' : r.t.tip === 'Taşıma' ? 'pasif' : ''),
      satirTl: (r) => r.tur === 'matrah' || r.tur === 'kdvli', // v37: telefonda milyon TL
      al(r, s) {
        if (s.k === 'ad') return r.tur === 'satir' ? u.amac(r.t.kat).ad : r.ad;
        const deger = (sirket) => {
          if (r.tur === 'satir') { const x = bul(sirket, r.t); return x && typeof x[dr.alan] === 'number' ? x[dr.alan] : null; }
          const b = GT.h.botasDonem(ay, sirket);
          return r.tur === 'top' ? b.sm3 : r.tur === 'matrah' ? b.matrah : b.kdvli;
        };
        if (s.k === 'toplam') return u.sum(sirketler, (x) => deger(x.ad));
        return deger(s.sirket);
      },
      yaz(r, s, v) {
        if (!bek.has(s.sirket)) bek.set(s.sirket, kayitJson(ay, s.sirket));
        const x = bul(s.sirket, r.t);
        x[dr.alan] = v === null ? 0 : v;
        GT.app.botasYaz(ay, s.sirket, x, 'donem');
      },
      degisti: () => { GT.store.donemDegisti(ay); topluAdimBitti(ay, bek); if (sonra) sonra(); },
    });
  }
  const KONUT_SIFIR = 'Konut 1. Kademe (otomatik) · üstteki satırları sıfırlar';
  function topluRevize(kap, ay, sonra) {
    const bek = new Map();
    const sirketler = GT.h.sirketler();
    // v38 (kullanıcı istedi): Konut (otomatik) kademelerin en altında, üstteki kademeleri sıfırlayan satır olarak
    const rk = GT.S.ana.revizeKategorileri || [];
    const satirlar = rk.filter((k) => k !== 'Konut').map((k) => ({ k, tur: 'kat' })).concat(rk.filter((k) => k === 'Konut').map((k) => ({ k, tur: 'konut' })));
    satirlar.push({ tur: 'sm3', ad: 'Düzeltilen Sm3 (Konut hariç)' }, { tur: 'pos', ad: u.tlBaslik('Botaş fiyat farkı (+) TL, KDV dahil') }, { tur: 'neg', ad: u.tlBaslik('Enerya fiyat farkı (−) TL, KDV dahil') }, { tur: 'net', ad: u.tlBaslik('Net fiyat farkı TL, KDV dahil') });
    const bul = (sirket, k) => GT.app.botasRevizeSatirlari(ay, sirket).find((x) => x.kat === k);
    const kl = kilitler(ay, 'revize');
    const kapaliTik = (s) => { if (kilitDegis(ay, 'revize', s.sirket)) yerindeCiz(kap, () => topluRevize(kap, ay, sonra)); };
    const sut = [{ b: 'Kullanım amacı', k: 'ad', tip: 'roText', w: 290 }].concat(sirketSutunlari(sirketler, {
      duzen: (r) => r.tur === 'kat',
      sinif: (r) => (r.tur === 'kat' ? '' : 'oto'),
      kapaliTik,
    }).map((s) => Object.assign(s, { kapali: !!kl[s.sirket] }))).concat([{ b: 'Toplam', k: 'toplam', tip: 'ro', d: 2, ayrac: true, w: RAKAM_W }]);
    GT.grid.ciz(kap, {
      sutunlar: sut, satirlar,
      satirSinif: (r) => (r.tur === 'kat' ? '' : r.tur === 'konut' ? 'sifirlayan' : 'ara-toplam'),
      satirTl: (r) => r.tur === 'pos' || r.tur === 'neg' || r.tur === 'net', // v37: telefonda milyon TL
      al(r, s) {
        if (s.k === 'ad') return r.tur === 'kat' ? u.amac(r.k).ad : r.tur === 'konut' ? KONUT_SIFIR : r.ad;
        const deger = (sirket) => {
          const rv = GT.h.botasRevize(ay, sirket);
          if (r.tur === 'kat') { const x = bul(sirket, r.k); return x && typeof x.s === 'number' ? x.s : null; }
          if (r.tur === 'konut') { const b = GT.S.donem[ay] && GT.S.donem[ay].botas[sirket]; return b && (b.revize || []).length ? -rv.sm3 : null; }
          return r.tur === 'sm3' ? rv.sm3 : rv[r.tur];
        };
        if (s.k === 'toplam') return u.sum(sirketler, (x) => deger(x.ad));
        return deger(s.sirket);
      },
      yaz(r, s, v) {
        if (!bek.has(s.sirket)) bek.set(s.sirket, kayitJson(ay, s.sirket));
        const x = bul(s.sirket, r.k);
        if (v === null) delete x.s; else x.s = v;
        GT.app.botasYaz(ay, s.sirket, x, 'revize');
        // Konut satırı da kayıtta bulunsun (otomatik hesap için)
        const konut = bul(s.sirket, 'Konut');
        if (konut && konut._yer) GT.app.botasYaz(ay, s.sirket, konut, 'revize');
      },
      degisti: () => { GT.store.donemDegisti(ay); topluAdimBitti(ay, bek); if (sonra) sonra(); },
    });
  }

  // ---------- birim fiyat ayrıntısı (v33, kullanıcı istedi) ----------
  // 1. / 2. birim fiyata tıklanınca hangi kalemlerden oluştuğu (Botaş fiyatı + ÖTV) açılır; "Fiyatlar'da düzenle" o kategorinin
  // satırına gidip ilgili kutuya (Botaş fiyatı ya da 2. fiyat) odaklanır
  function fiyatlaraGit(kat, no) {
    const app = GT.app;
    // v34: şirket penceresinden gelindiyse açık pencereler kapanır (Fiyatlar sayfası arkada kalmasın)
    document.querySelectorAll('.modal-arka:not(.gider) .modal-bas .kapat').forEach((b) => b.click());
    app.gir('fiyatlar', { sekme: 'botas', kwh: false }); // giriş Sm3 fiyatıyla
    const bul = (n) => {
      const kap = document.querySelector('#icerik');
      const tr = kap && kap.dataset.sayfa === 'fiyatlar' ? [...kap.querySelectorAll('table.grid tbody tr')].find((r) => { const c = r.querySelector('td.sabit'); return c && u.ayniYazi(c.textContent, u.amac(kat).ad); }) : null;
      if (!tr) { if (n < 25) setTimeout(() => bul(n + 1), 100); return; }
      tr.scrollIntoView({ block: 'center' });
      tr.classList.remove('ht-vurgu'); void tr.offsetWidth; tr.classList.add('ht-vurgu');
      setTimeout(() => tr.classList.remove('ht-vurgu'), 3000);
      const ths = [...tr.closest('table').querySelectorAll('thead th')];
      const ci = ths.findIndex((th) => u.ayniYazi(th.textContent.replace(/[✎🔒]/gu, ''), no === 2 ? '2. fiyat' : 'Botaş fiyatı'));
      const i = tr.querySelector(`input.gi[data-c="${ci}"]`) || tr.querySelector('input.gi');
      if (i) { i.focus({ preventScroll: true }); try { i.select(); } catch (e) { /* bazı kutular seçilemez */ } }
    };
    setTimeout(() => bul(0), 80);
  }
  /** c: h.botasSatir sonucu (f1, o1, f2, o2, p1, p2, satir, kat, tip); no: 1 | 2; ozel2: 2. fiyat bu satıra özel girilmiş */
  async function fiyatPenceresi(ay, c, no, { ozel2 = false, kim = '' } = {}) {
    if (!c) return;
    const f = no === 2 ? c.f2 : c.f1, o = no === 2 ? c.o2 : c.o1, p = no === 2 ? c.p2 : c.p1, ek = p - f - o;
    const bf = GT.h.botasFiyat(ay, c.kat);
    const fm = (v) => u.fmt(v, 6);
    const kaynak = bf.yok ? '<span class="rozet kirmizi">fiyat girilmemiş</span>'
      : bf.devralindi ? `<span class="rozet sari">${u.esc(u.ayAd(bf.kaynak))} fiyatı devralındı</span>` : `<span class="rozet yesil">${u.esc(u.ayAd(ay))} fiyatı</span>`;
    const ic = u.el(`<div class="bf-detay">
      <p class="bf-bas"><b>${u.esc(u.amac(c.kat).ad)}</b> · fatura satırı: ${u.esc(c.satir)}${kim ? ` <span class="soluk">· ${u.esc(kim)}</span>` : ''}<br>${kaynak}${no === 2 && ozel2 ? ' <span class="rozet">2. fiyat bu satıra özel</span>' : ''}</p>
      ${c.tip === 'Taşıma' ? '<p class="soluk">Taşıma satırı yalnız miktar takibidir: birim fiyatı yoktur.</p>' : `<table class="bf-tablo"><tbody>
        <tr><th>${no === 2 ? '2. fiyat (Botaş)' : 'Botaş fiyatı'}</th><td>${fm(f)}</td></tr>
        <tr><th>${no === 2 ? '2. ÖTV' : 'ÖTV'}</th><td>${fm(o)}</td></tr>
        ${Math.abs(ek) > 1e-9 ? `<tr><th>Satırdaki ek bedel</th><td>${fm(ek)}</td></tr>` : ''}
        <tr class="bf-toplam"><th>= ${no}. birim fiyat <small>TL/Sm3 · ÖTV dahil, KDV hariç</small></th><td>${fm(p)}</td></tr></tbody></table>`}
      <p class="kucuk soluk">Değiştirmek için: Fiyatlar › Botaş birim fiyatları giriş › <b>${u.esc(u.amac(c.kat).ad)}</b> satırı, ${no === 2 ? '"2. fiyat" ve "2. ÖTV"' : '"Botaş fiyatı" ve "ÖTV"'} sütunları.</p></div>`);
    const r = await u.modal({ baslik: `${no}. birim fiyat · ${u.ayAd(ay)}`, icerik: ic, butonlar: [{ yazi: 'Fiyatlar\'da düzenle →', tip: 'ana', deger: 'git', sayfa: true }] });
    if (r === 'git') fiyatlaraGit(c.kat, no);
  }
  /** Tablodaki 1. / 2. birim fiyat hücrelerine tıklama: bul(ri) → satırın hesap sonucu */
  function fiyatTiklama(kart, sutunlar, bul, secenek) {
    const i1 = sutunlar.findIndex((s) => s.k === 'p1'), i2 = sutunlar.findIndex((s) => s.k === 'p2');
    kart.addEventListener('click', (e) => {
      const td = e.target.closest('tbody td');
      if (!td || (td.cellIndex !== i1 && td.cellIndex !== i2)) return;
      const tr = td.parentElement, ri = [...tr.parentElement.rows].indexOf(tr);
      const x = bul(ri);
      if (x) fiyatPenceresi(GT.app.ay, x.c, td.cellIndex === i2 ? 2 : 1, Object.assign({ ozel2: x.ozel2 }, secenek));
    });
  }
  const FIYAT_SUTUN = { sinif: 'fiyat-tik', ipucu: () => 'Tıklayın: Botaş fiyatı + ÖTV ayrıntısı · Fiyatlar\'da düzenle' };

  // ---------- şirket detayı ----------
  /** Özet kartları (şirket ya da grup toplamı). v36 (kullanıcı istedi): her rakamın birimi (Sm3 / TL) yazılı */
  function ozetHtml(b, rv) {
    return `<div class="kartlar">
      <div class="ozet-kart mavi"><div class="et">Dönem Sm3 <small>miktar</small></div><div class="deger oz-sm3">${u.fmt0(b.sm3)}</div><div class="satir"><span>Konut Sm3</span><b class="oz-k">${u.fmt0(b.konutSm3)}</b></div><div class="satir"><span>Serbest Sm3</span><b class="oz-s">${u.fmt0(b.serbestSm3)}</b></div><div class="satir"><span>Taşıma Sm3</span><b class="oz-t">${u.fmt0(b.tasimaSm3)}</b></div></div>
      <div class="ozet-kart"><div class="et">Dönem faturası ${u.tlEk()} <small>KDV dahil</small></div><div class="deger oz-kdv">${u.tl(b.kdvli)}</div><div class="satir"><span>Matrah ${u.tlEk()} (KDV hariç)</span><b class="oz-m">${u.tl(b.matrah)}</b></div></div>
      <div class="ozet-kart yesil"><div class="et">Net fiyat farkı (revize) ${u.tlEk()} <small>KDV dahil</small></div><div class="deger oz-net">${u.tl(rv.net)}</div><div class="satir"><span>Botaş (+) ${u.tlEk()}</span><b class="oz-p">${u.tl(rv.pos)}</b></div><div class="satir"><span>Enerya (−) ${u.tlEk()}</span><b class="oz-n">${u.tl(rv.neg)}</b></div></div>
      <div class="ozet-kart"><div class="et">Ödenecek toplam ${u.tlEk()} <small>KDV dahil</small></div><div class="deger oz-j">${u.tl(b.kdvli + rv.net)}</div><div class="satir"><span>${u.tlEk()}: dönem faturası + net fiyat farkı</span></div></div></div>`;
  }
  // v35 (kullanıcı istedi): "Ayrıntılı hesap" bölümü açık mı (oturum boyunca hatırlanır)
  function sirketDetay(kap, ay, dr, { yeniden = () => GT.app.ciz() } = {}) {
    const h = GT.h, sirket = dr.sirket, pm = u.ayKaydir(ay, -1);
    const kapD = kilitliMi(ay, 'donem', sirket), kapR = kilitliMi(ay, 'revize', sirket);
    // v35 (kullanıcı istedi): üstte toplamlar (kısa kartlar)
    const ozet = u.el(ozetHtml(h.botasDonem(ay, sirket), h.botasRevize(ay, sirket)));
    ozet.classList.add('kucuk-kartlar');
    kap.appendChild(ozet);
    const ozetYenile = () => {
      const b2 = h.botasDonem(ay, sirket), r2 = h.botasRevize(ay, sirket);
      const yaz = (c, v, d) => { ozet.querySelector(c).textContent = u.fmt(v, d); };
      yaz('.oz-sm3', b2.sm3, 0); yaz('.oz-k', b2.konutSm3, 0); yaz('.oz-s', b2.serbestSm3, 0); yaz('.oz-t', b2.tasimaSm3, 0);
      const yazTl = (c, v) => { ozet.querySelector(c).textContent = u.tl(v); };
      yazTl('.oz-kdv', b2.kdvli); yazTl('.oz-m', b2.matrah); yazTl('.oz-net', r2.net); yazTl('.oz-p', r2.pos); yazTl('.oz-n', r2.neg); yazTl('.oz-j', b2.kdvli + r2.net);
    };
    // ---- v36 (kullanıcı istedi): Kaydet / Geri al şeridi. Her tablo değişikliği bir geri alma adımıdır (yapıştırma dahil tek adım). ----
    // v38 (kullanıcı istedi): ayrıntı tablolarında elle bir şey girilince tablonun Kopyala düğmesinin yanında ↶ Geri al ve 💾 Kaydet
    const aracDugmeleri = [];
    const aracYenile = () => {
      const n = taslakSayisi(ay, sirket), l = taslaklar.get(tAnahtar(ay, sirket)) || [], f = n ? n : kayitFarki(ay, sirket);
      aracDugmeleri.forEach((el) => {
        el.hidden = !f;
        el.querySelector('.ayr-durum').textContent = f ? `✎ ${f} değişiklik` : '';
        const g = el.querySelector('[data-t="geri"]');
        g.disabled = !n; g.title = n ? 'Son değişikliği geri alır: ' + l[n - 1].ad : 'Geri alınacak değişiklik yok';
      });
    };
    const aracYap = () => {
      const el = u.el('<span class="ayr-arac" role="group" aria-label="Geri al ve kaydet"><span class="ayr-durum"></span><button type="button" class="btn kucuk" data-t="geri">↶ Geri al</button><button type="button" class="btn kucuk ana" data-t="kaydet" title="Değişiklikleri kaydeder; bundan sonra bu ekrandan geri alınmaz">💾 Kaydet</button></span>');
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-t]'); if (!b || b.disabled) return;
        if (b.dataset.t === 'geri') { if (await taslakGeriAl(ay, sirket)) yeniden(); } else { taslakKaydet(ay, sirket); yeniden(); }
      });
      el.querySelectorAll('[data-t]').forEach((b) => GT.app.girisBagla(b));
      aracDugmeleri.push(el);
      return el;
    };
    let serit = taslakSeridi(ay, sirket, yeniden);
    kap.appendChild(serit);
    const seritYenile = () => {
      const y = taslakSeridi(ay, sirket, yeniden); serit.replaceWith(y); serit = y;
      aracYenile();
      hapYenile(ay, sirket);
    };
    let bekleyen = null;
    const onceAl = () => { if (bekleyen === null) bekleyen = kayitJson(ay, sirket); };
    const adimBitti = () => {
      if (bekleyen === null) return;
      const once = bekleyen; bekleyen = null;
      if (taslakEkle(ay, sirket, once, adimAdi(once, kayitJson(ay, sirket)))) seritYenile();
    };
    // Aynı satır nesneleri bütün tablolarda kullanılır (yer tutucu satır iki kez eklenmesin)
    const dsat = GT.app.botasSatirlari(ay, sirket);
    const rsat = GT.app.botasRevizeSatirlari(ay, sirket);
    const revBul = (k) => rsat.find((x) => x.kat === k);
    // v38 (kullanıcı istedi): Konut (otomatik) kademelerin en altında: üstteki kademeleri sıfırlayan satır
    const rsatG = rsat.filter((x) => x.kat !== 'Konut').concat(rsat.filter((x) => x.kat === 'Konut'));
    const revHesap = (k) => h.botasRevize(ay, sirket).satirlar.find((y) => y.kat === k);
    const gridler = [];
    const hepsiniYenile = (haric) => { ozetYenile(); gridler.forEach((g) => { if (g !== haric) g.yenile(); }); elleIsaret(); };
    // elle matrah işareti (✎) TL sütunlarında değişiklikten hemen sonra güncellenir
    const elleIsaret = () => {
      if (!gridler[0]) return;
      [...gridler[0].tablo.tBodies[0].rows].forEach((tr, i) => {
        const r = vsat[i]; if (!r || !tr.cells[5]) return;
        tr.cells[4].classList.toggle('elle-tl', elleDonem(r)); tr.cells[5].classList.toggle('elle-tl', elleRevize(r));
        tr.cells[4].title = elleDonem(r) ? `Elle matrah girilmiş. Hesaplanan matrah: ${u.fmt(h.botasSatir(ay, r.x).hesap)} TL` : '';
        const c = elleRevize(r) ? revHesap(r.rk) : null;
        tr.cells[5].title = c ? `Elle matrah girilmiş. Hesaplanan matrah: ${u.fmt(c.hesap)} TL` : '';
      });
    };
    const degisti = (g) => { GT.store.donemDegisti(ay); adimBitti(); hepsiniYenile(g); };
    const kilitTik = (tur) => { if (kilitDegis(ay, tur, sirket)) yeniden(); };

    // ---- v35 (kullanıcı istedi): veri girişi gibi iki sütun — solda kademeler (Dönem Ft satırları), Dönem Ft ve Revize Ft (tahmin) ----
    // Revize kategorisi, kategorisi aynı olan Dönem Ft satırına yazılır (aynı kategoride birden çok satır varsa sonuncusu: CNG satırları önce gelir);
    // karşılığı olmayan revize kategorileri ayrı satır olarak altta.
    // v36 (kullanıcı istedi): Sm3 sütunlarının yanında bir boşluk ve iki TL sütunu (matrah, KDV hariç); en altta Toplam ve KDV dahil
    const vsat = dsat.map((x) => ({ tur: 'satir', x, rk: null }));
    const yalnizRev = [];
    for (const k of GT.S.ana.revizeKategorileri || []) {
      let j = -1;
      vsat.forEach((r, i) => { if (r.x.kat === k) j = i; });
      if (j >= 0 && !vsat[j].rk) vsat[j].rk = k; else yalnizRev.push({ tur: 'rev', rk: k });
    }
    vsat.push(...yalnizRev, { tur: 'top', ad: 'Toplam (Sm3: taşıma / Konut hariç · TL: matrah)' }, { tur: 'kdvli', ad: 'KDV dahil TL (revize: net fiyat farkı)' });
    const renk = u.sirketRenk(sirket);
    const TL_ACIK = 'Matrah TL (KDV hariç): miktar × birim fiyat; elle matrah girilmişse o (✎ işaretli). KDV dahil tutar en alt satırda.';
    const elleDonem = (r) => r.tur === 'satir' && typeof r.x.matrah === 'number';
    const elleRevize = (r) => { const x = r.rk && revBul(r.rk); return !!x && typeof x.matrah === 'number'; };
    const k0 = u.el(`<div class="kart veri-kart"><h3>Dönem Ft ve Revize Ft · ${u.esc(sirket)} <span class="soluk kucuk">${u.esc(u.ayAd(ay))} · miktar Sm3 · tutar TL (matrah, KDV hariç)</span></h3><div class="g"></div><p class="kucuk soluk">Dönem Ft: bu ayın fatura miktarı (1. Sm3). Revize Ft (tahmin): ${u.esc(u.ayAd(pm))} miktar düzeltmesinin tahmini, aynı kullanım amacının satırına yazılır; Konut otomatik hesaplanır (−diğerleri). Gerçekleşen revize rakamları <a href="#/revize">Revize sayfasında</a>. TL sütunları matrahtır (KDV hariç); ✎ işaretli tutar elle girilmiştir. Sütun başlığındaki "🔓 Açık" / "🔒 Kilitli" düğmesiyle o sütun kilitlenir ya da açılır.</p></div>`);
    kap.appendChild(k0);
    const gV = GT.grid.ciz(k0.querySelector('.g'), {
      sinif: 'iki-sutun',
      sutunlar: [
        { b: 'Kullanım amacı', k: 'ad', tip: 'roText', w: 300, altAd: (r) => (r.tur === 'satir' ? u.faturaAlt(r.x.satir, r.x.kat) : ''), ipucu: (r) => (r.tur === 'top' ? 'Sm3: Dönem Ft taşıma hariç, Revize Ft Konut hariç · TL: matrah (KDV hariç)' : r.tur === 'kdvli' ? 'KDV dahil = (matrah − indirim) × 1,2 · Revize: net fiyat farkı (Botaş + / Enerya −)' : r.tur === 'satir' ? `Botaş faturasındaki satır: ${r.x.satir}` : '') },
        { b: 'Dönem Ft · Sm3', k: 'd', tip: 'num', w: 160, renk, kapali: kapD, kapaliTik: () => kilitTik('donem'), aciklama: 'Dönem faturası miktarı (1. Sm3). 2. Sm3, birim fiyat ve elle matrah aşağıdaki "Ayrıntılı hesap" bölümünde.', duzen: (r) => r.tur === 'satir', sinif: (r) => (r.tur === 'satir' ? '' : 'oto') },
        { b: 'Revize Ft (tahmin) · Sm3', k: 'r', tip: 'num', w: 160, renk, ayrac: true, kapali: kapR, kapaliTik: () => kilitTik('revize'), aciklama: REVIZE_TAHMIN, duzen: (r) => !!r.rk && r.rk !== 'Konut', sinif: (r) => (r.rk && r.rk !== 'Konut' ? '' : 'oto') },
        { b: '', k: 'bos', tip: 'roText', w: 14, sinif: 'ara-bosluk', thSinif: 'ara-bosluk' },
        { tl: true, b: 'Dönem Ft · TL', k: 'dTL', tip: 'ro', d: 2, w: 150, renk, aciklama: 'Dönem faturası tutarı. ' + TL_ACIK, sinif: (r) => (elleDonem(r) ? 'elle-tl' : ''), ipucu: (r) => (elleDonem(r) ? `Elle matrah girilmiş. Hesaplanan matrah: ${u.fmt(h.botasSatir(ay, r.x).hesap)} TL` : '') },
        { tl: true, b: 'Revize Ft (tahmin) · TL', k: 'rTL', tip: 'ro', d: 2, w: 150, renk, aciklama: 'Revize Ft (tahmin) tutarı, ' + u.ayAd(pm) + ' fiyatıyla. ' + TL_ACIK, sinif: (r) => (elleRevize(r) ? 'elle-tl' : ''), ipucu: (r) => { if (!elleRevize(r)) return ''; const c = revHesap(r.rk); return `Elle matrah girilmiş. Hesaplanan matrah: ${u.fmt(c ? c.hesap : 0)} TL`; } },
      ],
      satirlar: vsat,
      satirSinif: (r) => (r.tur === 'top' || r.tur === 'kdvli' ? 'ara-toplam' : r.tur === 'rev' ? 'yalniz-rev' : r.x.tip === 'Taşıma' ? 'pasif' : ''),
      al(r, s) {
        if (s.k === 'ad') return r.tur === 'satir' ? u.amac(r.x.kat).ad : r.tur === 'rev' ? `${u.amac(r.rk).ad} (yalnız revize)` : r.ad;
        if (s.k === 'bos') return '';
        if (s.k === 'd') {
          if (r.tur === 'satir') return typeof r.x.s1 === 'number' ? r.x.s1 : null;
          return r.tur === 'top' ? h.botasDonem(ay, sirket).sm3 : null;
        }
        if (s.k === 'dTL') {
          if (r.tur === 'satir') return r.x._yer ? null : h.botasSatir(ay, r.x).matrah;
          if (r.tur === 'rev') return null;
          const b = h.botasDonem(ay, sirket);
          return r.tur === 'top' ? b.matrah : b.kdvli;
        }
        const rv = h.botasRevize(ay, sirket);
        if (r.tur === 'top') return s.k === 'r' ? rv.sm3 : rv.matrah;
        if (r.tur === 'kdvli') return s.k === 'r' ? null : rv.net;
        if (!r.rk) return null;
        if (s.k === 'rTL') { const c = revHesap(r.rk); return c ? c.matrah : null; }
        if (r.rk === 'Konut') { const bb = GT.S.donem[ay] && GT.S.donem[ay].botas[sirket]; return bb && (bb.revize || []).length ? -rv.sm3 : null; }
        const x = revBul(r.rk);
        return x && typeof x.s === 'number' ? x.s : null;
      },
      yaz(r, s, v) {
        onceAl();
        if (s.k === 'd') { r.x.s1 = v === null ? 0 : v; GT.app.botasYaz(ay, sirket, r.x, 'donem'); return; }
        const x = revBul(r.rk);
        if (v === null) delete x.s; else x.s = v;
        GT.app.botasYaz(ay, sirket, x, 'revize');
        const konut = revBul('Konut');
        if (konut && konut._yer) GT.app.botasYaz(ay, sirket, konut, 'revize');
      },
      degisti: () => degisti(gV),
    });
    gridler.push(gV);

    // ---- ayrıntılı hesap (kapalı başlar): 1. / 2. Sm3, birim fiyat, matrah, elle matrah, indirim; revize birim fiyatı ve matrahı ----
    const ayr = u.el(`<details class="ayrinti-kart"${durum().ayrinti ? ' open' : ''}><summary>Ayrıntılı hesap <span class="soluk kucuk">2. Sm3 · birim fiyat TL/Sm3 · matrah TL · elle matrah TL · indirim TL · revize fiyatı</span></summary></details>`);
    ayr.addEventListener('toggle', () => { durum().ayrinti = ayr.open; });
    kap.appendChild(ayr);
    const k1 = u.el('<div class="kart"><h3>Dönem faturası (Dönem Ft)</h3><div class="g"></div><p class="kucuk soluk">Matrah TL = 1. Sm3 × (Botaş fiyatı + ÖTV) + 2. Sm3 × (2. fiyat + 2. ÖTV). Taşıma satırı yalnızca miktar takibidir. "Elle matrah TL" doluysa hesaplanan yerine o kullanılır; boşaltınca hesaplanana döner. Yaptığınız değişiklikleri üstteki "↶ Geri al" ile geri alabilirsiniz.</p></div>');
    ayr.appendChild(k1);
    const sut1 = [
      { b: 'Fatura satırı', k: 'satir', tip: 'roText', w: 220 },
      { b: 'Kullanım amacı', k: 'kat', tip: 'roText', fmt: (v) => u.amac(v).ad },
      { b: 'Tip', k: 'tip', tip: 'roText' },
      { b: '1. Sm3', k: 's1', tip: 'num', top: true, w: RAKAM_W, kapali: kapD },
      { b: '2. Sm3', k: 's2', tip: 'num', top: true, w: RAKAM_W, kapali: kapD },
      Object.assign({ b: '1. birim fiyat TL/Sm3', k: 'p1', tip: 'ro', d: 6 }, FIYAT_SUTUN),
      Object.assign({ b: '2. birim fiyat TL/Sm3', k: 'p2', tip: 'ro', d: 6 }, FIYAT_SUTUN),
      { tl: true, b: 'Matrah TL', k: 'matrah_', tip: 'ro', top: true, w: RAKAM_W, sinif: (r) => (r.matrah !== undefined && typeof r.matrah === 'number' ? 'isaretli' : '') },
      { tl: true, b: 'KDV dahil TL', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
      { tl: true, b: 'Elle matrah TL', k: 'matrah', tip: 'num', w: RAKAM_W, kapali: kapD, aciklama: 'Boş bırakılırsa hesaplanan matrah kullanılır' },
      { tl: true, b: 'İndirim TL (matrah)', k: 'indirim', tip: 'num', w: RAKAM_W, kapali: kapD, aciklama: 'KDV dahil tutardan düşülecek matrah tutarı (KDV dahil = (matrah − indirim) × 1,2)' },
    ];
    fiyatTiklama(k1, sut1, (ri) => (dsat[ri] ? { c: h.botasSatir(ay, dsat[ri]), ozel2: typeof dsat[ri].f2 === 'number' } : null), { kim: sirket });
    const g1 = GT.grid.ciz(k1.querySelector('.g'), {
      sutunlar: sut1,
      satirlar: dsat,
      altToplam: true,
      arac: aracYap(),
      satirSinif: (r) => (r.tip === 'Taşıma' ? 'pasif' : ''),
      al(r, s) {
        if (['satir', 'kat', 'tip', 's1', 's2', 'matrah', 'indirim'].includes(s.k)) return r[s.k] === undefined ? null : r[s.k];
        const c = h.botasSatir(ay, r);
        return s.k === 'matrah_' ? c.matrah : c[s.k];
      },
      yaz(r, s, v) {
        onceAl();
        if (s.k === 'matrah' || s.k === 'indirim') { if (v === null || (s.k === 'indirim' && v === 0)) delete r[s.k]; else r[s.k] = v; } else r[s.k] = v === null ? 0 : v;
        GT.app.botasYaz(ay, sirket, r, 'donem');
      },
      degisti: () => degisti(g1),
    });
    gridler.push(g1);

    const k2 = u.el(`<div class="kart"><h3 title="${u.esc(REVIZE_TAHMIN)}">Revize Ft (tahmin) · önceki ay miktar düzeltmesi <span class="soluk kucuk">${u.ayAd(pm)} fiyatıyla</span></h3><div class="g"></div><p class="kucuk soluk">Konut 1. Kademe satırı otomatik hesaplanır: diğer satırların toplam Sm3'ünün eksisi (Konut'tan diğer kullanım amaçlarına aktarılan miktar). Pozitif tutarlar Botaş, negatif tutarlar Enerya lehine fiyat farkıdır. Gerçekleşen revize rakamları Revize sayfasındadır.</p></div>`);
    ayr.appendChild(k2);
    const g2 = GT.grid.ciz(k2.querySelector('.g'), {
      sutunlar: [
        { b: 'Kullanım amacı', k: 'kat', tip: 'roText', w: 290 },
        { b: 'Düzeltilen Sm3', k: 's', tip: 'num', w: RAKAM_W, kapali: kapR, duzen: (r) => r.kat !== 'Konut', sinif: (r) => (r.kat === 'Konut' ? 'oto' : '') },
        { b: 'Birim fiyat TL/Sm3', k: 'fiyat', tip: 'ro', d: 6 },
        { tl: true, b: 'Matrah TL', k: 'matrah_', tip: 'ro', top: true, w: RAKAM_W },
        { tl: true, b: 'KDV dahil TL', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
        { tl: true, b: 'Elle matrah TL', k: 'matrah', tip: 'num', w: RAKAM_W, kapali: kapR, aciklama: 'Boş bırakılırsa hesaplanan matrah kullanılır' },
      ],
      satirlar: rsatG,
      altToplam: true,
      arac: aracYap(),
      satirSinif: (r) => (r.kat === 'Konut' ? 'sifirlayan' : ''),
      al(r, s) {
        const c = revHesap(r.kat);
        if (s.k === 'kat') return r.kat === 'Konut' ? KONUT_SIFIR : u.amac(r.kat).ad;
        if (s.k === 'matrah') return typeof r.matrah === 'number' ? r.matrah : null;
        if (s.k === 's') return r.kat === 'Konut' ? (c ? c.s : null) : typeof r.s === 'number' ? r.s : null;
        if (!c) return r.kat === 'Konut' || r._yer ? null : 0;
        return s.k === 'matrah_' ? c.matrah : c[s.k];
      },
      yaz(r, s, v) {
        onceAl();
        if (v === null) delete r[s.k]; else r[s.k] = v;
        GT.app.botasYaz(ay, sirket, r, 'revize');
        const konut = revBul('Konut');
        if (konut && konut._yer) GT.app.botasYaz(ay, sirket, konut, 'revize');
      },
      degisti: () => degisti(g2),
    });
    gridler.push(g2);
    aracYenile();
  }

  // ---------- grup toplamı (v33, kullanıcı istedi): ENERYA = bütün illerin toplamı, BÜYÜK MAR. = Yalova + Çorlu ----------
  // v34 (kullanıcı istedi): grup toplamında bir ile tıklanınca o şirketin ayrıntısı sayfayı değiştirmeden pencerede açılır;
  // geri simgesi (ya da Esc) ile grup toplamına dönülür. Penceredeki değişiklikler kapanınca grubun toplamına yansır.
  async function sirketPenceresi(ay, ad) {
    const ic = u.el('<div class="sirket-pencere"></div>');
    const ciz = () => {
      ic.innerHTML = '';
      const ust = u.el(`<div class="sp-ust"><span class="sirket-baslik" style="--renk:${u.sirketRenk(ad)}"><i></i>${u.esc(ad)}</span><span class="kucuk soluk">${u.esc(u.ayAd(ay))} · Botaş alışları</span></div>`);
      ic.appendChild(ust);
      const alan = u.el('<div></div>');
      ic.appendChild(alan);
      sirketDetay(alan, ay, { sirket: ad }, { yeniden: ciz });
    };
    ciz();
    const r = await u.modal({
      baslik: `${ad} · Dönem Ft ve Revize Ft`, icerik: ic,
      geri: 'geri', butonlar: [{ yazi: 'Şirket sayfasında aç →', tip: 'ana', deger: 'ac' }],
      // açılınca imleç bir miktar kutusuna değil geri simgesine gelir (yanlışlıkla yazılmasın)
      acilinca: () => { const m = ic.closest('.modal'); m.classList.add('sirket-modal'); setTimeout(() => { const g = m.querySelector('.pen-geri'); if (g) g.focus(); }, 60); },
    });
    const app = GT.app;
    if (app.sayfa !== 'botas' || !/^#\/botas\b/.test(location.hash)) return; // pencereden başka sayfaya gidildi (örn. Fiyatlar'da düzenle)
    // v36 (kullanıcı istedi): kaydedilmemiş değişiklik varsa pencere kapanırken sorulur (Sonra: şirket ekranında ↶ / ✓ ile karar verilir)
    const n = r === 'ac' ? 0 : taslakSayisi(ay, ad);
    if (n) {
      const k = await u.modal({
        baslik: `${ad} · kaydedilmemiş değişiklik`,
        icerik: `<p><b>${u.esc(ad)}</b> için ${n} değişiklik kaydedilmedi.</p><p class="kucuk soluk">"Sonra" derseniz değişiklikler durur; şirket ekranındaki "↶ Geri al" ya da "💾 Kaydet" ile sonra karar verebilirsiniz.</p>`,
        butonlar: [{ yazi: 'Sonra', deger: null }, { yazi: '↶ Hepsini geri al', deger: 'geri' }, { yazi: '💾 Kaydet', tip: 'ana', deger: 'kaydet' }],
      });
      if (k === 'kaydet') taslakKaydet(ay, ad);
      else if (k === 'geri') await taslakGeriAl(ay, ad, true);
    }
    if (r === 'ac') { const dr = app.durum.botas; dr.sirket = ad; dr.grup = null; dr.sekme = 'sirket'; }
    app.ciz();
  }
  function grupDetay(kap, ay, uy, g) {
    const h = GT.h, pm = u.ayKaydir(ay, -1);
    const l = uy.map((s) => ({ s, b: h.botasDonem(ay, s.ad), r: h.botasRevize(ay, s.ad) }));
    const T = (f) => u.sum(l, f);
    const b = { sm3: T((x) => x.b.sm3), konutSm3: T((x) => x.b.konutSm3), serbestSm3: T((x) => x.b.serbestSm3), tasimaSm3: T((x) => x.b.tasimaSm3), matrah: T((x) => x.b.matrah), kdvli: T((x) => x.b.kdvli) };
    const rv = { net: T((x) => x.r.net), pos: T((x) => x.r.pos), neg: T((x) => x.r.neg) };
    const oz = u.el(ozetHtml(b, rv)); oz.classList.add('kucuk-kartlar'); // v34: kısa kartlar, sayfa yukarıdan başlasın
    kap.appendChild(oz);
    // revize: kategori toplamları (bütün şirketler)
    const katlar = [];
    for (const k of GT.S.ana.revizeKategorileri || []) katlar.push(k);
    for (const x of l) for (const s of x.r.satirlar) if (!katlar.includes(s.kat)) katlar.push(s.kat);
    // v38: Konut (otomatik, üstteki kademeleri sıfırlar) en altta
    if (katlar.includes('Konut')) { katlar.splice(katlar.indexOf('Konut'), 1); katlar.push('Konut'); }
    const rsat = katlar.map((kat) => {
      const ss = l.map((x) => x.r.satirlar.find((y) => y.kat === kat)).filter(Boolean);
      return { kat, s: ss.length ? u.sum(ss, (y) => y.s) : null, fiyat: h.botasFiyat(pm, kat).f1, matrah: u.sum(ss, (y) => y.matrah), kdvli: u.sum(ss, (y) => y.kdvli), var: ss.length > 0 };
    });
    const k2 = u.el(`<div class="kart"><h3 title="${u.esc(REVIZE_TAHMIN)}">Revize Ft (tahmin) · önceki ay miktar düzeltmesi · toplam <span class="soluk kucuk">${u.ayAd(pm)} fiyatıyla · ${uy.length} şirket</span></h3><div class="g"></div><p class="kucuk soluk">Şirketlerin revize satırlarının toplamı. Girmek ya da değiştirmek için şirket düğmesine tıklayın ya da "Revize Bilg. Tahm." sekmesini kullanın.</p></div>`);
    kap.appendChild(k2);
    GT.grid.ciz(k2.querySelector('.g'), {
      altToplam: true, satirlar: rsat,
      sutunlar: [
        { b: 'Kullanım amacı', k: 'kat', tip: 'roText', w: 220 },
        { b: 'Düzeltilen Sm3', k: 's', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { b: 'Birim fiyat TL/Sm3', k: 'fiyat', tip: 'ro', d: 6 },
        { tl: true, b: 'Matrah TL', k: 'matrah', tip: 'ro', top: true, w: RAKAM_W },
        { tl: true, b: 'KDV dahil TL', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
      ],
      satirSinif: (r) => (r.kat === 'Konut' ? 'sifirlayan' : '') + (r.var ? '' : ' pasif'),
      al: (r, s) => (s.k === 'kat' ? (r.kat === 'Konut' ? KONUT_SIFIR : u.amac(r.kat).ad) : !r.var && s.k !== 'fiyat' ? null : r[s.k]),
    });
    // iller (şirketler): her birinin toplamı
    const k3 = u.el(`<div class="kart iller-kart"><h3>İller · toplam <span class="soluk kucuk">ile tıklayınca o şirketin Dönem Ft ve Revize Ft bilgisi pencerede açılır</span></h3><div class="g"></div></div>`);
    kap.appendChild(k3);
    GT.grid.ciz(k3.querySelector('.g'), {
      altToplam: true, satirlar: l, sinif: 'iller-kisa',
      satirRenk: (x) => u.sirketRenk(x.s.ad),
      sutunlar: [
        { b: 'Şirket', k: 'ad', tip: 'roText', w: 150 },
        { b: 'Dönem Sm3', k: 'sm3', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { b: 'Konut Sm3', k: 'konutSm3', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { b: 'Serbest Sm3', k: 'serbestSm3', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { b: 'Taşıma Sm3', k: 'tasimaSm3', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { tl: true, b: 'Matrah TL', k: 'matrah', tip: 'ro', top: true, w: RAKAM_W },
        { tl: true, b: 'Dönem faturası TL (KDV dahil)', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
        { tl: true, b: 'Net fiyat farkı TL', k: 'net', tip: 'ro', top: true, w: RAKAM_W },
        { tl: true, b: 'Ödenecek TL', k: 'odenecek', tip: 'ro', top: true, w: RAKAM_W },
      ],
      al: (x, s) => (s.k === 'ad' ? x.s.ad : s.k === 'net' ? x.r.net : s.k === 'odenecek' ? x.b.kdvli + x.r.net : x.b[s.k]),
    });
    k3.querySelector('tbody').addEventListener('click', (e) => {
      const tr = e.target.closest('tr'); const ri = tr ? [...tr.parentElement.rows].indexOf(tr) : -1;
      if (!l[ri]) return;
      sirketPenceresi(ay, l[ri].s.ad);
    });
    k3.querySelector('tbody').title = 'Tıklayın: şirketin Dönem Ft ve Revize Ft bilgisi pencerede açılır';
    // dönem faturası: kademe toplamları
    const tanim = GT.S.ana.botasSatirlari || [];
    const dsat = tanim.map((t) => {
      const ss = l.map((x) => x.b.satirlar.find((y) => y.satir === t.satir && y.kat === t.kat)).filter(Boolean);
      const ilk = ss[0] || h.botasSatir(ay, { satir: t.satir, kat: t.kat, tip: t.tip });
      return { t, c: ilk, s1: u.sum(ss, (y) => y.s1), s2: u.sum(ss, (y) => y.s2), matrah: u.sum(ss, (y) => y.matrah), kdvli: u.sum(ss, (y) => y.kdvli), ozel2: false };
    });
    const k1 = u.el(`<div class="kart"><h3>Dönem faturası (Dönem Ft) · toplam <span class="soluk kucuk">${uy.length} şirket</span></h3><div class="g"></div><p class="kucuk soluk">Her fatura satırında bütün şirketlerin toplamı. Birim fiyata tıklayınca Botaş fiyatı + ÖTV ayrıntısı açılır.</p></div>`);
    kap.appendChild(k1);
    const sut1 = [
      { b: 'Fatura satırı', k: 'satir', tip: 'roText', w: 220 },
      { b: 'Kullanım amacı', k: 'kat', tip: 'roText', fmt: (v) => u.amac(v).ad },
      { b: 'Tip', k: 'tip', tip: 'roText' },
      { b: '1. Sm3', k: 's1', tip: 'ro', d: 2, top: true, w: RAKAM_W },
      { b: '2. Sm3', k: 's2', tip: 'ro', d: 2, top: true, w: RAKAM_W },
      Object.assign({ b: '1. birim fiyat TL/Sm3', k: 'p1', tip: 'ro', d: 6 }, FIYAT_SUTUN),
      Object.assign({ b: '2. birim fiyat TL/Sm3', k: 'p2', tip: 'ro', d: 6 }, FIYAT_SUTUN),
      { tl: true, b: 'Matrah TL', k: 'matrah', tip: 'ro', top: true, w: RAKAM_W },
      { tl: true, b: 'KDV dahil TL', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
    ];
    fiyatTiklama(k1, sut1, (ri) => dsat[ri] || null, { kim: grupUzun(g) + ' toplamı' });
    GT.grid.ciz(k1.querySelector('.g'), {
      altToplam: true, satirlar: dsat,
      satirSinif: (r) => (r.t.tip === 'Taşıma' ? 'pasif' : ''),
      sutunlar: sut1,
      al: (r, s) => (s.k === 'satir' || s.k === 'kat' || s.k === 'tip' ? r.t[s.k] : s.k === 'p1' || s.k === 'p2' ? r.c[s.k] : r[s.k]),
    });
    // v35 (kullanıcı istedi): sıra İller toplamı (kısa) → Dönem Ft → Revize
    kap.append(k3, k1, k2);
  }

  function excel(ay) {
    const h = GT.h, sayfalar = [];
    const ozet = h.sirketler().map((s) => { const b = h.botasDonem(ay, s.ad), r = h.botasRevize(ay, s.ad); return { sirket: s.ad, sm3: b.sm3, konut: b.konutSm3, serbest: b.serbestSm3, tasima: b.tasimaSm3, matrah: b.matrah, kdvli: b.kdvli, pos: r.pos, neg: r.neg, net: r.net }; });
    sayfalar.push(GT.xlsx.tablo('Özet', [
      { b: 'Şirket', k: 'sirket', w: 16 }, { b: 'Sm3', k: 'sm3', tip: 'num' }, { b: 'Konut Sm3', k: 'konut', tip: 'num' }, { b: 'Serbest Sm3', k: 'serbest', tip: 'num' }, { b: 'Taşıma Sm3', k: 'tasima', tip: 'num' },
      { b: 'Matrah', k: 'matrah', tip: 'num' }, { b: 'KDV dahil', k: 'kdvli', tip: 'num' }, { b: 'Botaş FF (+)', k: 'pos', tip: 'num' }, { b: 'Enerya FF (−)', k: 'neg', tip: 'num' }, { b: 'Net FF', k: 'net', tip: 'num' },
    ], ozet, { toplam: true, ust: [[`Botaş alışları – ${u.ayAd(ay)}`]] }));
    const satirlar = [];
    for (const s of h.sirketler()) {
      for (const x of h.botasDonem(ay, s.ad).satirlar) satirlar.push(Object.assign({ sirket: s.ad, tur: 'Dönem Ft' }, x));
      for (const x of h.botasRevize(ay, s.ad).satirlar) satirlar.push({ sirket: s.ad, tur: 'Revize', satir: u.amac(x.kat).ad, kat: x.kat, s1: x.s, p1: x.fiyat, matrah: x.matrah, kdvli: x.kdvli });
    }
    sayfalar.push(GT.xlsx.tablo('Detay', [
      { b: 'Şirket', k: 'sirket' }, { b: 'Konu', k: 'tur' }, { b: 'Fatura satırı', k: 'satir', w: 36 }, { b: 'Kullanım amacı', f: (r) => u.amac(r.kat).ad, w: 28 }, { b: 'Tip', k: 'tip' },
      { b: '1. Sm3', k: 's1', tip: 'num' }, { b: '2. Sm3', k: 's2', tip: 'num' }, { b: '1. Fiyat', k: 'p1', tip: 'num4' }, { b: '2. Fiyat', k: 'p2', tip: 'num4' }, { b: 'Matrah', k: 'matrah', tip: 'num' }, { b: 'KDV dahil', k: 'kdvli', tip: 'num' },
    ], satirlar));
    GT.xlsx.indir(`Botas_${ay}`, sayfalar);
  }

  // ---------- v36 (kullanıcı istedi): All data · bütün şirketlerin Dönem Ft + Revize Ft (tahmin) rakamları alt alta, formüllü ----------
  // Her ay ayrı sayfa: şirket sırasıyla Dönem Ft satırları + toplam, Revize Ft satırları + toplam, Ödenecek; en altta genel toplam.
  // Matrah = 1. Sm3 × 1. birim fiyat + 2. Sm3 × 2. birim fiyat (elle matrah doluysa o), KDV dahil = (matrah − indirim) × (1 + KDV);
  // Revize Konut Sm3 = −(diğer satırlar). "Özet" sayfası her ayın toplam hücrelerine formülle bağlıdır.
  // v38 (kullanıcı istedi): birim fiyatlar "Fiyatlar" sayfasından formülle gelir; TÜFE ayrı sayfada formüllü
  const ALL_BAS = ['Şirket', 'Konu', 'Fatura satırı', 'Kullanım amacı', 'Tip', '1. Sm3', '2. Sm3', '1. birim fiyat TL/Sm3', '2. birim fiyat TL/Sm3', 'Hesaplanan matrah TL', 'Elle matrah TL', 'Matrah TL', 'İndirim TL', 'KDV dahil TL'];
  /** Fiyatlar sayfası: her ay × kullanım amacı (kademesiyle) bir satır. Devralınan fiyat, kaynak ayın satırına formülle bağlıdır;
      1. / 2. birim fiyat = Botaş fiyatı + ÖTV (formül). satir(ay, kademe) → Excel satır numarası (ay sayfaları buraya bağlanır). */
  function allDataFiyat(aylar) {
    const h = GT.h, R = [], yer = new Map();
    const ayL = [...new Set(aylar.flatMap((a) => [u.ayKaydir(a, -1), a]))].sort().reverse(); // v43: en yeni ay başta
    const katlar = (GT.S.ana.kategoriler || []).map((k) => k.ad);
    const katEkle = (k) => { if (k && !katlar.includes(k)) katlar.push(k); };
    for (const a of aylar) { const d = GT.S.donem[a]; for (const b of Object.values((d && d.botas) || {})) { (b.donem || []).forEach((x) => katEkle(x.kat)); (b.revize || []).forEach((x) => katEkle(x.kat)); } }
    R.push([{ v: 'Botaş birim fiyatları · All data', s: 'kalin' }]);
    R.push(['Her ay × kullanım amacı bir satır. 1. / 2. birim fiyat = Botaş fiyatı + ÖTV (formül). Bir ay için fiyat girilmemişse önceki aydan devralınır: o hücreler kaynak ayın satırına bağlıdır. Ay sayfalarındaki birim fiyatlar bu sayfaya bağlıdır; burada bir fiyatı değiştirince matrah ve toplamlar yeniden hesaplanır.']);
    R.push([]);
    const bs = R.length;
    R.push(['Ay', 'Ay kodu', 'Kullanım amacı', 'Tip', 'Botaş fiyatı TL/Sm3', 'ÖTV TL/Sm3', '1. birim fiyat TL/Sm3', '2. Botaş fiyatı TL/Sm3', '2. ÖTV TL/Sm3', '2. birim fiyat TL/Sm3', 'Kaynak']);
    // devralınan fiyatın kaynağı (eski ay) artık daha aşağıda: satır numaraları baştan belli olmalı
    ayL.forEach((a, i) => katlar.forEach((k, j) => yer.set(a + '|' + k, bs + 2 + i * katlar.length + j)));
    for (const a of ayL) for (const k of katlar) {
      const r = R.length + 1, bf = h.botasFiyat(a, k);
      const src = bf.devralindi ? yer.get(bf.kaynak + '|' + k) : null;
      const dd = GT.S.donem[a];
      const ham = !bf.yok && !bf.devralindi && dd && dd.botasFiyat ? dd.botasFiyat[k] : null;
      const c = (col, v) => (src ? { f: `${col}${src}`, v, s: 'sayi6' } : { v, s: 'sayi6' });
      const ikinci = (col, ilkCol, v, alan) => (src ? { f: `${col}${src}`, v, s: 'sayi6' } : ham && (ham[alan] === null || ham[alan] === undefined) ? { f: `${ilkCol}${r}`, v, s: 'sayi6' } : { v, s: 'sayi6' });
      R.push([u.ayAd(a), a, u.amac(k).ad, h.katTip(k), c('E', bf.f1), c('F', bf.o1), { f: `E${r}+F${r}`, v: bf.f1 + bf.o1, s: 'sayi6' },
        ikinci('H', 'E', bf.f2, 'f2'), ikinci('I', 'F', bf.o2, 'o2'), { f: `H${r}+I${r}`, v: bf.f2 + bf.o2, s: 'sayi6' },
        bf.yok ? 'girilmemiş' : bf.devralindi ? `${u.ayAd(bf.kaynak)} fiyatı devralındı` : 'bu ay girildi']);
    }
    return { sayfa: { ad: 'Fiyatlar', satirlar: R, baslikSatiri: bs, genislik: [14, 10, 30, 10, 16, 14, 18, 18, 14, 18, 26] }, satir: (a, k) => yer.get(a + '|' + k) || null };
  }
  /** TÜFE sayfası: endeks, aylık değişim (= endeks / önceki ay endeksi − 1) ve n+gecikme ayına uygulanan (yuvarlanmış) oran, formüllü */
  function allDataTufe() {
    const h = GT.h, ay0 = GT.S.ana.ayarlar || {};
    const g = ay0.tufeGecikme === undefined ? 2 : ay0.tufeGecikme, y = ay0.tufeYuvarlama === undefined ? 4 : ay0.tufeYuvarlama;
    const l = (GT.S.ana.tufe || []).filter((t) => t && t.ay).slice().sort((p, q) => (p.ay < q.ay ? 1 : p.ay > q.ay ? -1 : 0)); // v43: en yeni ay başta
    const R = [[{ v: 'TÜFE · aylık değişim ve uygulanan oran', s: 'kalin' }],
      ['Gecikme (ay)', g, null, `Bir ayın TÜFE değişimi ${g} ay sonraki ayın hizmet bedeline uygulanır (örn. Eylül değişimi Kasım birim fiyatında).`],
      ['Yuvarlama (ondalık)', y, null, y >= 0 ? `Uygulanan oran ${y} ondalığa yuvarlanır (formül: ROUND(aylık değişim; B3)).` : 'Uygulanan oran yuvarlanmaz.'],
      ['Baz yılı çarpanı', { v: GT.endeks.K, s: 'sayi6' }, null, 'TÜİK Ocak 2026\'da baz yılını 2025=100 yaptı: 2003=100 endeksi = 2025=100 endeksi × çarpan (2003=100 serisinin 2025 ortalaması ÷ 100).']];
    const bs = R.length;
    R.push(['Ay', 'Ay kodu', 'TÜFE (2003=100)', 'Aylık değişim', 'Uygulandığı ay', 'Uygulanan oran', 'TÜFE (2025=100)']);
    l.forEach((t, i) => {
      const r = R.length + 1, onceki = l[i + 1]; // bir önceki ay bir alt satırda
      const ardisik = onceki && onceki.ay === u.ayKaydir(t.ay, -1) && typeof onceki.endeks === 'number' && typeof t.endeks === 'number' && onceki.endeks;
      const dv = h.tufeDegisim(t.ay);
      const D = typeof t.degisim === 'number' ? { v: t.degisim, s: 'yuzde' } : ardisik ? { f: `C${r}/C${r + 1}-1`, v: dv, s: 'yuzde' } : null;
      const F = D ? { f: y >= 0 ? `ROUND(D${r},$B$3)` : `D${r}`, v: dv === null ? undefined : y >= 0 ? u.yuvarla(dv, y) : dv, s: 'yuzde' } : null;
      R.push([u.ayAd(t.ay), t.ay, typeof t.endeks === 'number' ? { v: t.endeks, s: 'sayi' } : null, D, u.ayAd(u.ayKaydir(t.ay, g)), F,
        typeof t.endeks === 'number' ? { f: `ROUND(C${r}/$B$4,2)`, v: u.yuvarla(t.endeks / GT.endeks.K, 2), s: 'sayi' } : null]);
    });
    return { ad: 'TÜFE', satirlar: R, baslikSatiri: bs, genislik: [20, 12, 18, 16, 18, 18, 18] };
  }
  function allDataSayfa(ay, fy) {
    const h = GT.h, pm = u.ayKaydir(ay, -1), ad = u.ayAd(ay);
    const R = [];
    const no = () => R.length + 1; // eklenecek satırın Excel satır numarası
    const sy = (v) => (typeof v === 'number' ? { v, s: 'sayi' } : null);
    const ks = (f, v) => ({ f, v, s: 'kalinSayi' });
    const kt = (v) => ({ v, s: 'kalin' });
    R.push([kt(`Botaş alışları · All data · ${ad}`)]);
    R.push(['KDV oranı', { v: h.kdv(), s: 'yuzde' }, null, `Dönem Ft: ${ad} faturası · Revize Ft (tahmin): ${u.ayAd(pm)} miktar düzeltmesi, ${u.ayAd(pm)} fiyatıyla (gerçekleşen revize Revize sayfasında) · Birim fiyatlar "Fiyatlar" sayfasına bağlıdır · Matrah ve KDV dahil formüllüdür`]);
    R.push([]);
    const bs = R.length;
    R.push(ALL_BAS.slice());
    const KDV = '$B$2';
    const ozet = [], gD = [], gR = [], gO = [];
    for (const s of h.sirketler()) {
      const b = h.botasDonem(ay, s.ad), rv = h.botasRevize(ay, s.ad);
      if (!b.satirlar.length && !rv.satirlar.length) continue;
      // Dönem Ft
      const d1 = no();
      const ham = (GT.S.donem[ay] && GT.S.donem[ay].botas[s.ad] && GT.S.donem[ay].botas[s.ad].donem) || [];
      b.satirlar.forEach((x, i) => {
        const r = no(), ln = ham[i] || {}, fr = fy ? fy.satir(ay, x.kat) : null;
        // birim fiyat: Fiyatlar sayfasındaki 1. / 2. birim fiyat (+ satırın ek bedeli); taşıma 0; satıra özel 2. fiyat sabit kalır
        const ek = typeof ln.h === 'number' && ln.h ? `+${ln.h}` : '';
        const ozel2 = typeof ln.f2 === 'number' || typeof ln.o2 === 'number';
        const H = x.tip !== 'Taşıma' && fr ? { f: `Fiyatlar!G${fr}${ek}`, v: x.p1, s: 'sayi6' } : { v: x.p1, s: 'sayi6' };
        const I = x.tip !== 'Taşıma' && fr && !ozel2 ? { f: `Fiyatlar!J${fr}${ek}`, v: x.p2, s: 'sayi6' } : { v: x.p2, s: 'sayi6' };
        R.push([s.ad, 'Dönem Ft', x.satir, u.amac(x.kat).ad, x.tip, sy(x.s1), sy(x.s2), H, I,
          { f: `F${r}*H${r}+G${r}*I${r}`, v: x.hesap, s: 'sayi' }, x.elle ? sy(x.matrah) : null, { f: `IF(K${r}="",J${r},K${r})`, v: x.matrah, s: 'sayi' },
          x.indirim ? sy(x.indirim) : null, { f: `(L${r}-M${r})*(1+${KDV})`, v: x.kdvli, s: 'sayi' }]);
      });
      const d2 = no() - 1, dt = no(), var1 = d2 >= d1;
      const top = (c) => (var1 ? `SUM(${c}${d1}:${c}${d2})` : '0');
      const topT = (c) => (var1 ? `SUMIFS(${c}${d1}:${c}${d2},E${d1}:E${d2},"<>Taşıma")` : '0');
      R.push([kt(s.ad), kt('Dönem Ft toplam'), kt('Sm3: taşıma hariç'), null, null, ks(topT('F'), u.sum(b.satirlar.filter((x) => x.tip !== 'Taşıma'), (x) => x.s1)), ks(topT('G'), u.sum(b.satirlar.filter((x) => x.tip !== 'Taşıma'), (x) => x.s2)), null, null,
        ks(top('J'), u.sum(b.satirlar, (x) => x.hesap)), null, ks(top('L'), b.matrah), ks(top('M'), u.sum(b.satirlar, (x) => x.indirim)), ks(top('N'), b.kdvli)]);
      // Revize Ft (tahmin)
      // v38: Konut (otomatik, üstteki kademeleri sıfırlar) en altta
      const rvs = rv.satirlar.filter((x) => !x.konut).concat(rv.satirlar.filter((x) => x.konut));
      const r1 = no(), digerler = [];
      rvs.forEach((x, i) => { if (!x.konut) digerler.push(r1 + i); });
      for (const x of rvs) {
        const r = no(), fr = fy ? fy.satir(pm, x.kat) : null;
        R.push([s.ad, 'Revize Ft (tahmin)', u.amac(x.kat).ad, u.amac(x.kat).ad, x.konut ? 'Konut' : h.katTip(x.kat), x.konut ? { f: digerler.length ? `-(${digerler.map((n) => 'F' + n).join('+')})` : '0', v: x.s, s: 'sayi' } : sy(x.s), null,
          fr ? { f: `Fiyatlar!E${fr}`, v: x.fiyat, s: 'sayi6' } : { v: x.fiyat, s: 'sayi6' }, null, { f: `F${r}*H${r}`, v: x.hesap, s: 'sayi' }, x.elle ? sy(x.matrah) : null, { f: `IF(K${r}="",J${r},K${r})`, v: x.matrah, s: 'sayi' },
          null, { f: `L${r}*(1+${KDV})`, v: x.kdvli, s: 'sayi' }]);
      }
      const r2 = no() - 1, rt = no(), var2 = r2 >= r1;
      R.push([kt(s.ad), kt('Revize Ft (tahmin) toplam'), kt('Sm3: Konut hariç · KDV dahil = net fiyat farkı'), null, null,
        ks(var2 ? `SUMIFS(F${r1}:F${r2},D${r1}:D${r2},"<>${u.amac('Konut').ad}")` : '0', rv.sm3), null, null, null,
        ks(var2 ? `SUM(J${r1}:J${r2})` : '0', u.sum(rv.satirlar, (x) => x.hesap)), null, ks(var2 ? `SUM(L${r1}:L${r2})` : '0', rv.matrah), null, ks(var2 ? `SUM(N${r1}:N${r2})` : '0', rv.net)]);
      const ot = no();
      R.push([kt(s.ad), kt('Ödenecek'), kt('Dönem Ft KDV dahil + net fiyat farkı'), null, null, null, null, null, null, null, null, null, null, ks(`N${dt}+N${rt}`, b.kdvli + rv.net)]);
      R.push([]);
      gD.push(dt); gR.push(rt); gO.push(ot);
      ozet.push({ sirket: s.ad, dt, rt, ot, v: { sm3: b.sm3, matrah: b.matrah, kdvli: b.kdvli, rsm3: rv.sm3, net: rv.net, odenecek: b.kdvli + rv.net, s1: u.sum(b.satirlar.filter((x) => x.tip !== 'Taşıma'), (x) => x.s1), s2: u.sum(b.satirlar.filter((x) => x.tip !== 'Taşıma'), (x) => x.s2), hesap: u.sum(b.satirlar, (x) => x.hesap), indirim: u.sum(b.satirlar, (x) => x.indirim), rhesap: u.sum(rv.satirlar, (x) => x.hesap), rmatrah: rv.matrah } });
    }
    const topla = (l, c) => (l.length ? l.map((n) => c + n).join('+') : '0');
    const G = { dt: no() };
    R.push([kt('GENEL TOPLAM'), kt('Dönem Ft'), kt('Sm3: taşıma hariç'), null, null, ks(topla(gD, 'F'), u.sum(ozet, (o) => o.v.s1)), ks(topla(gD, 'G'), u.sum(ozet, (o) => o.v.s2)), null, null, ks(topla(gD, 'J'), u.sum(ozet, (o) => o.v.hesap)), null, ks(topla(gD, 'L'), u.sum(ozet, (o) => o.v.matrah)), ks(topla(gD, 'M'), u.sum(ozet, (o) => o.v.indirim)), ks(topla(gD, 'N'), u.sum(ozet, (o) => o.v.kdvli))]);
    G.rt = no();
    R.push([kt('GENEL TOPLAM'), kt('Revize Ft (tahmin)'), kt('net fiyat farkı'), null, null, ks(topla(gR, 'F'), u.sum(ozet, (o) => o.v.rsm3)), null, null, null, ks(topla(gR, 'J'), u.sum(ozet, (o) => o.v.rhesap)), null, ks(topla(gR, 'L'), u.sum(ozet, (o) => o.v.rmatrah)), null, ks(topla(gR, 'N'), u.sum(ozet, (o) => o.v.net))]);
    G.ot = no();
    R.push([kt('GENEL TOPLAM'), kt('Ödenecek'), kt('Dönem Ft KDV dahil + net fiyat farkı'), null, null, null, null, null, null, null, null, null, null, ks(topla(gO, 'N'), u.sum(ozet, (o) => o.v.odenecek))]);
    return { sayfa: { ad, satirlar: R, baslikSatiri: bs, filtre: false, genislik: [16, 19, 40, 28, 10, 16, 14, 14, 14, 18, 16, 18, 14, 18] }, ozet, G };
  }
  /** Özet sayfası: her ay ve şirket için ay sayfasındaki toplam hücrelerine formülle bağlı satırlar */
  function allDataOzet(parcalar) {
    const R = [[{ v: 'Botaş alışları · All data · Özet', s: 'kalin' }], ['Rakamlar ay sayfalarındaki toplam hücrelerine bağlıdır (formül).'], []];
    const bs = R.length;
    R.push(['Ay', 'Şirket', 'Dönem Sm3 (taşıma hariç)', 'Dönem matrah TL', 'Dönem Ft KDV dahil TL', 'Revize Sm3 (Konut hariç)', 'Net fiyat farkı TL', 'Ödenecek TL']);
    for (const p of parcalar) {
      const sn = `'${p.sayfa.ad.replace(/'/g, "''")}'!`;
      const sat = (o, rd, rr, ro, ad1, ad2, v) => [ad1, ad2, { f: `${sn}F${rd}+${sn}G${rd}`, v: v.sm3, s: v.kalin ? 'kalinSayi' : 'sayi' }, { f: `${sn}L${rd}`, v: v.matrah, s: v.kalin ? 'kalinSayi' : 'sayi' }, { f: `${sn}N${rd}`, v: v.kdvli, s: v.kalin ? 'kalinSayi' : 'sayi' },
        { f: `${sn}F${rr}`, v: v.rsm3, s: v.kalin ? 'kalinSayi' : 'sayi' }, { f: `${sn}N${rr}`, v: v.net, s: v.kalin ? 'kalinSayi' : 'sayi' }, { f: `${sn}N${ro}`, v: v.odenecek, s: v.kalin ? 'kalinSayi' : 'sayi' }];
      for (const o of p.ozet) R.push(sat(o, o.dt, o.rt, o.ot, p.sayfa.ad, o.sirket, o.v));
      const t = (k) => u.sum(p.ozet, (o) => o.v[k]);
      R.push(sat(null, p.G.dt, p.G.rt, p.G.ot, { v: p.sayfa.ad, s: 'kalin' }, { v: 'TOPLAM', s: 'kalin' }, { sm3: t('sm3'), matrah: t('matrah'), kdvli: t('kdvli'), rsm3: t('rsm3'), net: t('net'), odenecek: t('odenecek'), kalin: true }));
    }
    return { ad: 'Özet', satirlar: R, baslikSatiri: bs, genislik: [14, 18, 18, 18, 20, 18, 18, 18] };
  }
  // v38 (kullanıcı istedi): All data her zaman bütün ayları (programda sonradan eklenen aylar dahil, en son aya kadar) doğrudan indirir;
  // sayfalar: Özet · Fiyatlar · TÜFE · her ay
  function allData() {
    const aylar = GT.store.aylar().filter((a) => { const d = GT.S.donem[a]; return d && d.botas && Object.keys(d.botas).length; });
    if (!aylar.length) { u.bilgi('Botaş rakamı girilmiş ay yok.', 'All data'); return; }
    const fy = allDataFiyat(aylar);
    const parcalar = aylar.slice().reverse().map((a) => allDataSayfa(a, fy)); // v43: Özet satırları ve ay sayfaları en yeni aydan başlar
    const ilk = aylar[0], son = aylar[aylar.length - 1];
    GT.xlsx.indir(`Botas_All_data_${ilk}_${son}`, [allDataOzet(parcalar), fy.sayfa, allDataTufe()].concat(parcalar.map((p) => p.sayfa)));
    u.toast(`⬇ All data indirildi: ${aylar.length} ay (${u.ayAd(ilk)} – ${u.ayAd(son)}) · Fiyatlar ve TÜFE sayfalarıyla, formüllü`, 'ok');
  }
  // test ve tanılama için: kaydedilmemiş adım sayısı / temizleme
  GT.botasTaslak = {
    sayi: taslakSayisi, temizle: () => taslaklar.clear(),
    /** v60: kilitlemeden / çıkmadan önce sorulacak şirketler (js/kilit.js) */
    liste: () => [...taslaklar.keys()].map((k) => { const i = k.indexOf('|'), ay = k.slice(0, i), s = k.slice(i + 1); return { ay, s, n: taslakSayisi(ay, s) }; }).filter((x) => x.n)
      .map((x) => ({ ad: `Botaş Alışları · ${x.s} · ${u.ayAd(x.ay)}: ${x.n} değişiklik`, kaydet: () => { taslakKaydet(x.ay, x.s, true); return true; }, geriAl: () => taslakGeriAl(x.ay, x.s, true) })),
  };
  const ALL_IPUCU = 'Bütün aylar, en son aya kadar: Botaş Dönem Ft + Revize Ft bütün şirketler alt alta; Fiyatlar ve TÜFE ayrı sayfalarda; formüllü Excel';
  const allDataDugme = () => { const b = u.el('<button type="button" class="btn all-data-btn" title="' + ALL_IPUCU + '">⬇ All data</button>'); b.onclick = () => allData(); return b; };

  GT.sayfalar.botas = {
    ayBagli: true,
    // v36 (kullanıcı istedi): ay kilidi şeridinde (🔒 Kilitli / 🔓 Açık düğmesinin yanında) "All data"
    kilitSeridiEk: (ay) => [allDataDugme(ay)],
    ciz(kap, ay) {
      const app = GT.app, dr = durum();
      // v36 (kullanıcı istedi): "All data" (formüllü); v38: "Son kaydedilenle karşılaştır" (eskiden Excel ile karşılaştır)
      app.baslik(kap, 'Botaş alışları', `${u.ayAd(ay)} · ${fiyatNotu(ay)}`, [GT.kontrol.dugme(ay), { yazi: '⬇ Excel', tik: () => excel(ay) }, { yazi: '⬇ All data', ipucu: ALL_IPUCU, tik: () => allData() },
        { duzen: true, yazi: '↺ Son kaydedilenle karşılaştır', ipucu: 'Bu ayın Botaş rakamlarını son kaydedilen hâliyle (💾 Kaydet ya da kapanmış ayın hâli) karşılaştırır; seçilenleri geri döndürür', tik: async () => { if (await kayitliKarsilastir(ay, GT.h.sirketler().map((s) => s.ad))) app.ciz(); } }]);
      // v33 (kullanıcı istedi): ENERYA ve BÜYÜK MAR. başlıkları tıklanınca grubun toplamı (Şirket Toplam Detay sekmesinde)
      const sirketSekme = dr.sekme === 'sirket';
      kap.appendChild(sirketSeridi(sirketSekme && !grupVar(dr) ? dr.sirket : null, (ad) => { dr.sirket = ad; dr.grup = null; dr.sekme = 'sirket'; app.ciz(); },
        { grupSecili: sirketSekme && grupVar(dr) ? dr.grup : null, onGrup: (g) => { dr.grup = g; dr.sekme = 'sirket'; app.ciz(); }, soluklastir: true }));
      // v33 (kullanıcı istedi): "Toplu giriş" yazısı yok; sekmeler Dönem Fatura Bilg. · Revize Bilg. Tahm. · Şirket Toplam Detay
      const sek = u.el(`<div class="sekmeler">
        <button data-s="toplu" title="Dönem faturası bilgileri: bütün şirketlerin kullanım amacına göre miktarları">Dönem Fatura Bilg.</button><button data-s="topluRev" title="Revize bilgileri (tahmin): önceki ay miktar düzeltmeleri">Revize Bilg. Tahm.</button><button data-s="sirket" title="Seçili şirketin ya da grubun (Enerya, Büyük Marmara) toplamı ve ayrıntısı">Şirket Toplam Detay</button></div>`);
      sek.querySelector(`[data-s="${dr.sekme}"]`).classList.add('aktif');
      // v35 (kullanıcı istedi): "Revize Bilg. Tahm." üzerine gelince buradaki revizenin tahmin olduğu, gerçekleşenin Revize sayfasında olduğu görünür
      balonKapat();
      ipucuBagla(sek.querySelector('[data-s="topluRev"]'), REVIZE_TAHMIN);
      sek.onclick = (e) => { const b = e.target.closest('button'); if (b) { dr.sekme = b.dataset.s; app.ciz(); } };
      kap.appendChild(sek);
      const ara = u.el('<div class="cizgi-ara"></div>');
      kap.appendChild(ara);
      const alan = u.el('<div></div>');
      kap.appendChild(alan);
      // v38: toplu sekmelerde kısa Kaydet / Geri al şeridi (bütün şirketler)
      let tSerit = null;
      const tSeritYenile = () => { const y = topluSerit(ay, () => app.ciz()); if (tSerit) tSerit.replaceWith(y); else kap.insertBefore(y, alan); tSerit = y; };
      if (dr.sekme === 'toplu' || dr.sekme === 'topluRev') tSeritYenile();
      if (dr.sekme === 'toplu') {
        ara.innerHTML = `<label>Miktar alanı <select><option value="s1">1. Sm3 (ana miktar)</option><option value="s2">2. Sm3 (fiyat değişimi sonrası)</option></select></label>
          <span class="kucuk soluk giris-ipucu">İpucu: Excel'den bir şirketin miktar sütununu kopyalayıp ilgili hücreye yapıştırın (Ctrl+V) – tüm satırlar tek seferde dolar. Birden çok sütun da yapıştırılabilir.</span>`;
        const sel = ara.querySelector('select'); sel.value = dr.alan; sel.onchange = () => { dr.alan = sel.value; app.ciz(); };
        topluDonem(alan, ay, dr, tSeritYenile);
      } else if (dr.sekme === 'topluRev') {
        ara.innerHTML = `<span class="kucuk soluk">Önceki ay (${u.ayAd(u.ayKaydir(ay, -1))}) için Konut'tan diğer kullanım amaçlarına düzeltilen Sm3 miktarlarını girin. Konut 1. Kademe satırı otomatik hesaplanır. Buradaki rakamlar tahmindir; gerçekleşen revize <a href="#/revize">Revize sayfasında</a>.</span>`;
        topluRevize(alan, ay, tSeritYenile);
      } else if (grupVar(dr)) {
        const uy = grupUyeleri(dr.grup);
        // v34: kısa tek satır (sayfa yukarıdan başlasın); şirket adları başlığın üzerine gelince görünür
        ara.innerHTML = `<span class="sirket-baslik grup-baslik" title="${u.esc(uy.map((s) => s.ad).join(', '))}"><i></i>${u.esc(grupUzun(dr.grup))} · ${u.esc(grupAciklama(dr.grup, uy))} toplamı</span><span class="kucuk soluk">${uy.length} şirket · bir ile tıklayınca Dönem Ft ve Revize Ft bilgisi pencerede açılır</span>`;
        grupDetay(alan, ay, uy, dr.grup);
      } else {
        ara.innerHTML = dr.sirket ? `<span class="sirket-baslik" style="--renk:${u.sirketRenk(dr.sirket)}"><i></i>${u.esc(dr.sirket)}</span><span class="kucuk soluk">Üstte toplamlar, altta Dönem Ft ve Revize Ft ${GT.app.salt ? 'rakamları' : 'girişi'}. Renkli şirket düğmeleriyle hızlı geçiş; ALL, ENERYA ya da BÜYÜK MAR. toplamı gösterir.</span>` : '';
        if (dr.sirket) sirketDetay(alan, ay, dr); else alan.innerHTML = '<div class="uyari-kutu">Önce Ayarlar › Şirketler bölümünden şirket ekleyin.</div>';
      }
    },
  };
})();
