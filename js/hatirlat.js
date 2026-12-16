/* Eksik birim fiyat hatırlatması (v31, kullanıcı istedi: "yeni bir ay açınca girilmeyen birim fiyatlar pop-up olarak
   benimle gezinsin sayfalarda; güncellenecek yere tıklayınca gitsin, tamamlanma bilgisi versin, kaç adet eksik veri
   olduğunu göstersin, tamamlanınca azalsın").
   - İzlenen ay: açılmış en son ay ("Yeni ay aç" ile açılan). Kalemler: hizmet bedelleri için TÜFE endeksi (n-2),
     önceki ayda fiyatı girilmiş her Botaş kademesi (fiyat + ÖTV) ve başlangıç değeri olmayan aktif lokasyonların
     hizmet bedeli. Girilmeyen kademe önceki aydan devralınır; bu aya girilince (ya da Fiyatlar'daki "Devralınan
     fiyatları bu aya sabitle" ile) tamamlanmış sayılır.
   - Sağ altta sabit durur, sayfadan sayfaya gelir; küçültülünce tek satırlık hap olur. Veri değiştikçe sayı azalır.
   - Bir kaleme tıklayınca o aya ve ilgili sayfaya geçilir, satır gösterilip ilk kutusuna odaklanılır.
   - Bu cihazdaki durum gt.hatirlat'ta: { ay, kucuk, kapali, elle }. Ay zaten tamamsa hiç görünmez. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const ANAHTAR = 'gt.hatirlat';
  const oku = () => { try { const v = JSON.parse(localStorage.getItem(ANAHTAR) || 'null'); return v && /^\d{4}-\d{2}$/.test(v.ay) ? v : null; } catch (e) { return null; } };
  const yaz = (v) => { if (v) localStorage.setItem(ANAHTAR, JSON.stringify(v)); else localStorage.removeItem(ANAHTAR); };

  /** Bir ayın birim fiyat kalemleri: [{ id, grup, ad, alt, tamam, sayfa, satir, filtre }] */
  function kalemler(ay) {
    const h = GT.h, S = GT.S, d = S.donem[ay], pm = u.ayKaydir(ay, -1);
    const l = [];
    const ka = h.tufeKaynakAy(ay);
    l.push({ id: 'tufe', grup: 'tufe', ad: `TÜFE endeksi · ${u.ayAd(ka)}`, alt: 'LNG / CNG hizmet bedelleri bu oranla güncellenir', tamam: h.tufeUygulanan(ay) !== null, sayfa: 'tufe', satir: u.ayAd(ka), tufeAy: ka });
    // fiyatı bilinen (girilmiş ya da önceki aylardan devralınan) bütün kademeler; hiç fiyatı olmayan kullanılmıyordur
    for (const k of S.ana.kategoriler || []) {
      if (h.botasFiyat(ay, k.ad).yok) continue;
      l.push({ id: 'bf|' + k.ad, grup: 'botas', ad: u.amac(k.ad).ad, alt: k.tip || '', tamam: !!(d && d.botasFiyat && d.botasFiyat[k.ad]), sayfa: 'fiyatlar', satir: u.amac(k.ad).ad, filtre: { sekme: 'botas', kwh: false } });
    }
    // başlangıç değeri olmayan aktif lokasyonlar (TÜFE ile hesaplanamaz, elle girilmeli)
    for (const x of S.ana.lokasyonlar || []) {
      if (x.aktif === false) continue;
      const c = h.hizmet(ay, x.id);
      if (!(c.eksik || h.hizmet(pm, x.id).eksik)) continue;
      l.push({ id: 'hz|' + x.id, grup: 'hizmet', ad: x.lokasyon || String(x.id), alt: [x.ted, x.sirket].filter(Boolean).join(' · '), tamam: !c.eksik && c.h > 0, sayfa: 'fiyatlar', satir: x.lokasyon, filtre: { sekme: 'hizmet', sirket: '', ted: x.ted || '', kwh: false } });
    }
    return l;
  }

  let kok = null, sonEksik = null, sonAy = null, bildirildi = false, bekle = 0;
  function gizle() {
    if (kok) kok.hidden = true;
    document.body.classList.remove('hatirlat-var');
  }
  /** İzlenecek ayı ve durumu belirler: en son açılan ay değiştiyse yeni ay için sıfırdan başlar */
  function durumAl() {
    const aylar = GT.store.aylar(), son = aylar[aylar.length - 1];
    if (!son) return null;
    let H = oku();
    const gecersiz = !H || !GT.S.donem[H.ay];
    if (gecersiz || (H.ay !== son && (H.ay > son || !H.elle || H.kapali))) { H = { ay: son, kucuk: false }; yaz(H); }
    return H;
  }
  function ciz() {
    if (!GT.S || !GT.S.donem || !GT.S.ana || GT.store.bosMu()) { gizle(); return; }
    if (GT.app && GT.app.salt) { gizle(); return; } // v37: telefonda yalnız görüntüleme, giriş hatırlatması yok
    const H = durumAl();
    if (!H || H.kapali) { gizle(); return; }
    const l = kalemler(H.ay), n = l.filter((x) => !x.tamam).length, top = l.length;
    if (sonAy !== H.ay) { sonAy = H.ay; sonEksik = null; bildirildi = false; }
    // ay zaten tamamsa gösterme; bu oturumda tamamlandıysa "tamam" görünümü kalır
    if (n === 0 && !sonEksik) { gizle(); return; }
    const yz = top ? Math.round(((top - n) / top) * 100) : 100;
    const azaldi = sonEksik !== null && n < sonEksik;
    if (n === 0 && !bildirildi) { bildirildi = true; u.toast(`${u.ayAd(H.ay)} birim fiyatları tamamlandı ✓`, 'ok'); }
    if (n) { sonEksik = n; bildirildi = false; }
    if (!kok) {
      kok = u.el('<aside id="hatirlat" class="hatirlat" aria-label="Eksik birim fiyat hatırlatması"></aside>');
      document.body.appendChild(kok);
      kok.addEventListener('click', tik);
    }
    kok.hidden = false;
    kok.classList.toggle('kucuk', !!H.kucuk);
    kok.classList.toggle('tamam', n === 0);
    const ayK = u.ayAd(H.ay);
    if (H.kucuk) {
      kok.innerHTML = `<button type="button" class="ht-hap" data-ht="buyut" title="Hatırlatmayı aç" aria-label="${n ? `${ayK}: ${n} eksik birim fiyat, yüzde ${yz} tamamlandı. Aç` : `${ayK}: birim fiyatlar tamam. Aç`}">
        <span class="ht-halka" style="--o:${yz}%" aria-hidden="true"></span><span class="ht-hap-y"><span>${n ? `<b class="${azaldi ? 'azaldi' : ''}">${n}</b> eksik fiyat` : '<b>✓</b> fiyatlar tamam'}</span><small>${u.esc(ayK)} · %${yz}</small></span></button>`;
    } else {
      const satir = (x) => `<li><button type="button" class="ht-oge" data-ht="git" data-id="${u.esc(x.id)}" title="${u.esc(x.sayfa === 'tufe' ? 'TÜFE sayfasında bu satıra git' : 'Fiyatlar sayfasında bu satıra git')}"><span class="ht-ad">${u.esc(x.ad)}${x.alt ? `<small>${u.esc(x.alt)}</small>` : ''}</span><span class="ht-ok" aria-hidden="true">›</span></button></li>`;
      const bolum = (g, ad, git) => {
        const t = l.filter((x) => x.grup === g), e = t.filter((x) => !x.tamam);
        if (!t.length) return '';
        return `<li class="ht-grup${e.length ? '' : ' bitti'}"><button type="button" class="ht-grup-bas" data-ht="git" data-id="grup:${g}" title="${u.esc(git)}"><span>${u.esc(ad)}</span><small>${e.length ? `${e.length} eksik / ${t.length}` : `✓ ${t.length} / ${t.length}`}</small></button>${e.length ? `<ul>${e.map(satir).join('')}</ul>` : ''}</li>`;
      };
      kok.innerHTML = `<div class="ht-bas"><span class="ht-ik" aria-hidden="true">${n ? '🔔' : '✓'}</span><div class="ht-baslik"><b>${u.esc(ayK)}</b><small>${n ? 'girilmeyen birim fiyatlar' : 'birim fiyatlar tamam'}</small></div>
          <button type="button" class="ht-btn" data-ht="kucult" title="Küçült (sayfalarda küçük olarak gezer)" aria-label="Hatırlatmayı küçült">–</button>
          <button type="button" class="ht-btn" data-ht="kapat" title="Hatırlatmayı kapat" aria-label="Hatırlatmayı kapat">✕</button></div>
        <div class="ht-sayac" role="status" aria-live="polite"><div class="ht-sayi${azaldi ? ' azaldi' : ''}"><b>${n}</b><span>eksik veri</span></div>
          <div class="ht-ilerleme"><div class="ht-cubuk" role="progressbar" aria-valuemin="0" aria-valuemax="${top}" aria-valuenow="${top - n}" aria-label="Tamamlanan"><i style="width:${yz}%"></i></div><small><b>%${yz}</b> tamamlandı · ${top - n} / ${top}</small></div></div>
        ${n ? `<div class="ht-govde"><ul class="ht-liste">${bolum('tufe', 'TÜFE (hizmet bedelleri)', 'TÜFE sayfasına git')}${bolum('botas', 'Botaş birim fiyatları', 'Fiyatlar sayfasına git')}${bolum('hizmet', 'Hizmet bedeli olmayan lokasyonlar', 'Hizmet birim fiyatlarına git')}</ul>
        <p class="ht-ipucu">Kaleme tıklayın: o sayfaya gidip satırı gösterir. Botaş fiyatı değişmediyse Fiyatlar'da <b>"Devralınan fiyatları bu aya sabitle"</b> hepsini bir kerede tamamlar.</p></div>`
        : `<p class="ht-tamam-yazi">Bütün birim fiyatlar girildi.</p><div class="ht-alt"><button type="button" class="btn ana" data-ht="kapat">Kapat</button></div>`}`;
    }
    document.body.classList.add('hatirlat-var');
    document.documentElement.style.setProperty('--ht-h', kok.offsetHeight + 'px');
  }
  /** Veri değişince (çok sık olabilir) bir kez yeniden çiz */
  function planla() { clearTimeout(bekle); bekle = setTimeout(ciz, 60); }

  async function tik(e) {
    const b = e.target.closest('[data-ht]');
    if (!b) return;
    const H = oku();
    if (!H) { gizle(); return; }
    const islem = b.dataset.ht;
    if (islem === 'kucult' || islem === 'buyut') {
      H.kucuk = islem === 'kucult'; yaz(H); ciz();
      const x = kok.querySelector(H.kucuk ? '[data-ht="buyut"]' : '[data-ht="kucult"]');
      if (x) x.focus();
      return;
    }
    if (islem === 'kapat') {
      const n = kalemler(H.ay).filter((x) => !x.tamam).length;
      if (n && !(await u.onay(`${u.ayAd(H.ay)} için ${n} birim fiyat girilmedi. Hatırlatma kapatılsın mı? Eksikleri sonra "Veri Kontrolü"nde de görebilirsiniz.`, { baslik: 'Hatırlatma', evet: 'Kapat' }))) return;
      H.kapali = true; yaz(H); gizle(); return;
    }
    if (islem === 'git') {
      const id = b.dataset.id;
      const it = id === 'grup:tufe' ? kalemler(H.ay).find((x) => x.grup === 'tufe')
        : id === 'grup:botas' ? { sayfa: 'fiyatlar', filtre: { sekme: 'botas', kwh: false } }
          : id === 'grup:hizmet' ? { sayfa: 'fiyatlar', filtre: { sekme: 'hizmet', sirket: '', ted: '', kwh: false } }
            : kalemler(H.ay).find((x) => x.id === id);
      if (it) git(it, H);
    }
  }
  /** O aya ve sayfaya geç, satırı göster ve ilk giriş kutusuna odaklan */
  function git(it, H) {
    const app = GT.app;
    if (it.tufeAy) tufeSatiriHazirla(it.tufeAy);
    if (it.filtre) app.durum[it.sayfa] = Object.assign(app.durum[it.sayfa] || {}, it.filtre);
    if (app.ay !== H.ay || app.yil) { app.ay = H.ay; app.yil = null; localStorage.setItem('gt.ay', H.ay); app.ayDoldur(); }
    if (app.sayfa === it.sayfa) app.ciz(); else app.git(it.sayfa);
    // telefonda pencere sayfayı kapatmasın: küçülür
    if (window.matchMedia && window.matchMedia('(max-width: 820px)').matches && !H.kucuk) { H.kucuk = true; yaz(H); ciz(); }
    if (it.satir) setTimeout(() => vurgula(it.sayfa, it.satir, 0), 80);
  }
  /** TÜFE tablosunda girilecek ayın satırı yoksa boş satırı ekler (TÜFE sayfasındaki "＋ Sonraki ayı ekle" gibi; geri alınabilir) */
  function tufeSatiriHazirla(ka) {
    const t = GT.S.ana.tufe;
    if (!Array.isArray(t) || t.some((x) => x.ay === ka)) return;
    const son = t.length ? t.map((x) => x.ay).sort().pop() : null;
    let a = son && son < ka ? u.ayKaydir(son, 1) : ka;
    for (let i = 0; i < 24 && a <= ka; i++, a = u.ayKaydir(a, 1)) if (!t.some((x) => x.ay === a)) t.push({ ay: a, endeks: null });
    t.sort((x, y) => x.ay.localeCompare(y.ay));
    GT.store.anaDegisti();
  }
  function vurgula(sayfa, ad, n) {
    const kap = document.querySelector('#icerik');
    const tr = kap && kap.dataset.sayfa === sayfa ? [...kap.querySelectorAll('table tbody tr')].find((r) => { const c = r.querySelector('td.sabit, th'); return c && c.textContent.trim() === ad; }) : null;
    if (!tr) { if (n < 25) setTimeout(() => vurgula(sayfa, ad, n + 1), 100); return; }
    tr.scrollIntoView({ block: 'center' });
    tr.classList.remove('ht-vurgu'); void tr.offsetWidth; tr.classList.add('ht-vurgu');
    setTimeout(() => tr.classList.remove('ht-vurgu'), 3000);
    const i = tr.querySelector('input.gi');
    if (i) { i.focus({ preventScroll: true }); try { i.select(); } catch (e) { /* bazı kutular seçilemez */ } }
  }

  /** "Yeni ay aç"tan sonra: hatırlatmayı o ay için açık ve büyük olarak yeniden başlatır */
  function baslat(ay) {
    if (!GT.S.donem[ay]) return false;
    const aylar = GT.store.aylar();
    yaz({ ay, kucuk: false, elle: ay !== aylar[aylar.length - 1] });
    sonAy = null;
    ciz();
    return !!(kok && !kok.hidden);
  }

  GT.on('degisti', planla);
  GT.on('geriDurum', planla);
  GT.on('uzaktanGeldi', planla);
  GT.hatirlat = { baslat, ciz, kalemler, durum: oku };
})();
