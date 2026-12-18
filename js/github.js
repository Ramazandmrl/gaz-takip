/* Gaz Takip Programı - GitHub senkronu ve yedekleme
   Veriler özel (private) bir GitHub deposunda "veri/" klasöründe JSON olarak tutulur.
   Her kayıt bir commit'tir; GitHub geçmişi aynı zamanda tam yedektir. */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  const u = GT.u;
  const API = 'https://api.github.com';
  const AYAR = 'gt.github';

  function ayar() { try { return JSON.parse(localStorage.getItem(AYAR) || 'null'); } catch (e) { return null; } }
  function b64enc(str) {
    const bytes = new TextEncoder().encode(str); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64dec(b64) {
    const bin = atob(String(b64).replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  const yolKodla = (p) => p.split('/').map(encodeURIComponent).join('/');

  class GhHata extends Error { constructor(m, durum) { super(m); this.durum = durum; } }

  async function istek(yontem, yol, govde, ekBaslik) {
    const a = ayar();
    if (!a || !a.token) throw new GhHata('GitHub ayarları yapılmamış', 0);
    let r;
    try {
      r = await fetch(API + yol, {
        method: yontem,
        headers: Object.assign({ Authorization: 'Bearer ' + a.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, govde ? { 'Content-Type': 'application/json' } : {}, ekBaslik || {}),
        body: govde ? JSON.stringify(govde) : undefined,
        cache: 'no-store',
      });
    } catch (e) { throw new GhHata('Bağlantı kurulamadı (internet yok veya GitHub engelli)', -1); }
    if (!r.ok) {
      let m = r.status + ' ' + r.statusText;
      try { const j = await r.json(); if (j.message) m = j.message + ' (' + r.status + ')'; } catch (e) { /* yok */ }
      if (r.status === 401) m = 'Token geçersiz veya süresi dolmuş (401)';
      if (r.status === 404) m = 'Depo/dosya bulunamadı ya da token erişim izni yok (404)';
      throw new GhHata(m, r.status);
    }
    if (r.status === 204) return null;
    const tip = r.headers.get('content-type') || '';
    return tip.includes('json') ? r.json() : r.text();
  }
  const depo = () => { const a = ayar(); return `/repos/${encodeURIComponent(a.owner)}/${encodeURIComponent(a.repo)}`; };
  const dal = () => (ayar() && ayar().branch) || 'main';

  const gh = (GT.gh = {
    ayar,
    ayarKaydet(a) { localStorage.setItem(AYAR, JSON.stringify(a)); },
    ayarSil() { localStorage.removeItem(AYAR); localStorage.removeItem('gt.sonSenkron'); if (GT.sync) GT.sync.son = 0; },
    ayarli() { const a = ayar(); return !!(a && a.token && a.owner && a.repo); },
    cihaz() { return localStorage.getItem('gt.cihaz') || (/Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Telefon' : 'Masaüstü'); },
    async test() {
      const r = await istek('GET', depo());
      return { ad: r.full_name, ozel: r.private, izin: r.permissions || {}, varsayilanDal: r.default_branch };
    },
    /** Uzak depodaki veri dosyalarının path -> sha listesi. Boş depo -> {} */
    async agac() {
      try {
        const r = await istek('GET', `${depo()}/git/trees/${encodeURIComponent(dal())}?recursive=1`);
        const m = {};
        for (const t of r.tree || []) if (t.type === 'blob' && t.path.startsWith('veri/') && t.path.endsWith('.json')) m[t.path] = t.sha;
        return m;
      } catch (e) {
        if (e.durum === 409 || e.durum === 404) {
          // boş depo veya dal yok: depo erişimini ayrıca doğrula
          await istek('GET', depo());
          return {};
        }
        throw e;
      }
    },
    async blob(sha) { const r = await istek('GET', `${depo()}/git/blobs/${sha}`); return JSON.parse(b64dec(r.content)); },
    async yaz(path, data, sha, mesaj) {
      const govde = { message: mesaj || `${path} güncellendi`, content: b64enc(JSON.stringify(data, null, 1)), branch: dal() };
      if (sha) govde.sha = sha;
      const r = await istek('PUT', `${depo()}/contents/${yolKodla(path)}`, govde);
      return r.content.sha;
    },
    async sil(path, sha, mesaj) { return istek('DELETE', `${depo()}/contents/${yolKodla(path)}`, { message: mesaj || `${path} silindi`, sha, branch: dal() }); },
    async commitler(path, sayfa) {
      const q = new URLSearchParams({ sha: dal(), per_page: '40', page: String(sayfa || 1) });
      if (path) q.set('path', path);
      return istek('GET', `${depo()}/commits?${q}`);
    },
    async commitDetay(sha) { return istek('GET', `${depo()}/commits/${sha}`); },
    async dosyaSurumu(path, ref) {
      const r = await istek('GET', `${depo()}/contents/${yolKodla(path)}?ref=${encodeURIComponent(ref)}`);
      if (r.content) return JSON.parse(b64dec(r.content));
      const b = await istek('GET', `${depo()}/git/blobs/${r.sha}`);
      return JSON.parse(b64dec(b.content));
    },
  });

  // ================= senkron =================
  const sync = (GT.sync = {
    durum: 'yerel', // yerel | bekliyor | calisiyor | tamam | hata | cevrimdisi
    mesaj: '',
    son: +localStorage.getItem('gt.sonSenkron') || 0, // son başarılı senkron (yeniden açılışta da gösterilir)
    calisiyor: false,
    tekrar: false,
  });
  function durumYaz(d, m) { sync.durum = d; sync.mesaj = m || ''; GT.emit('senkron', { durum: d, mesaj: m }); }

  function aciklama(path) {
    if (path === GT.store.ANA) return 'Tanımlar/TÜFE';
    if (path === GT.store.TARIFE) return 'Fiyat geçmişi ve SKB';
    const m = path.match(/donem\/(.+)\.json$/);
    return m ? u.ayAd(m[1]) : path;
  }

  /** Çakışma: aynı dosya hem burada hem başka cihazda değişmiş */
  async function cakismaSor(path) {
    return u.modal({
      baslik: 'Senkron çakışması',
      icerik: `<p><b>${u.esc(aciklama(path))}</b> verisi bu cihazda değiştirildi, ancak aynı dosya başka bir cihazdan da GitHub'a kaydedilmiş.</p>
        <p>Hangi sürüm geçerli olsun? (Seçilmeyen sürüm GitHub geçmişinde kalır, "Yedekler" bölümünden geri alınabilir.)</p>`,
      butonlar: [{ yazi: 'Diğer cihazdakini al', deger: 'uzak' }, { yazi: '💾 Bu cihazdakini kaydet', tip: 'ana', deger: 'yerel' }],
      kapanabilir: false,
    });
  }

  sync.calistir = async function (sessiz) {
    if (!gh.ayarli()) { durumYaz('yerel', 'GitHub yedekleme kurulmadı'); return; }
    if (sync.calisiyor) { sync.tekrar = true; return; }
    if (!navigator.onLine) { durumYaz('cevrimdisi', 'Çevrimdışı – değişiklikler bu cihazda saklanıyor'); return; }
    sync.calisiyor = true;
    durumYaz('calisiyor', 'Senkronize ediliyor…');
    let indirilen = 0, gonderilen = 0;
    try {
      const S = GT.S, store = GT.store;
      // 0) silinmesi gerekenler
      const silinecek = store.silinecekler();
      const uzak = await gh.agac();
      for (const [p, sha] of Object.entries(silinecek)) {
        if (uzak[p]) { try { await gh.sil(p, uzak[p], `${aciklama(p)} silindi (${gh.cihaz()})`); } catch (e) { if (e.durum !== 404) throw e; } delete uzak[p]; }
        store.silindi(p); void sha;
      }
      // 1) uzaktan çek
      for (const [p, sha] of Object.entries(uzak)) {
        const m = S.meta[p];
        if (m && m.sha === sha) continue;
        if (m && m.dirty) {
          // v40: fiyat geçmişi dosyası elle değiştirilmez; iki cihazda farklıysa sormadan yeni sürümlü olan kalır
          if (p === store.TARIFE) {
            const data = await gh.blob(sha);
            if (String(data.surum || '') >= String((S.tarife || {}).surum || '')) { await store.dosyaYaz(p, data, { sha, dirty: false }); indirilen++; }
            else S.meta[p].sha = sha;
            continue;
          }
          if (!m.sha || m.sha !== sha) {
            // yerelde değişmiş ve uzak da farklı: yerel ilk kez mi gönderilecek (sha yok) yoksa gerçek çakışma mı?
            const secim = await cakismaSor(p);
            if (secim === 'uzak') { const data = await gh.blob(sha); await store.dosyaYaz(p, data, { sha, dirty: false }); indirilen++; }
            else { S.meta[p].sha = sha; } // yerel kazanır: aşağıda üzerine yazılır
          }
          continue;
        }
        const data = await gh.blob(sha);
        await store.dosyaYaz(p, data, { sha, dirty: false });
        indirilen++;
      }
      // 2) yerel değişiklikleri gönder
      for (const p of store.kirliler()) {
        const data = store.veriAl(p);
        if (data === undefined) continue;
        const ts = S.meta[p].ts;
        let sha;
        try {
          sha = await gh.yaz(p, data, uzak[p] || null, `${aciklama(p)} güncellendi (${gh.cihaz()})`);
        } catch (e) {
          if (e.durum === 409 || e.durum === 422) {
            // arada başka cihaz yazdı: bir sonraki turda çakışma olarak ele alınır
            sync.tekrar = true; continue;
          }
          throw e;
        }
        const simdi = S.meta[p];
        // gönderim sırasında yeniden değiştiyse kirli kalsın
        const halaKirli = simdi && simdi.ts !== ts;
        await store.dosyaYaz(p, store.veriAl(p), { sha, dirty: halaKirli });
        uzak[p] = sha;
        gonderilen++;
      }
      sync.son = Date.now();
      localStorage.setItem('gt.sonSenkron', String(sync.son));
      durumYaz('tamam', `GitHub ile eşit · ${u.saat()}` + (gonderilen ? ` · ${gonderilen} dosya kaydedildi` : '') + (indirilen ? ` · ${indirilen} dosya alındı` : ''));
      if (indirilen) { GT.h && GT.h.temizle(); GT.emit('uzaktanGeldi', indirilen); }
    } catch (e) {
      console.error(e);
      durumYaz(e.durum === -1 ? 'cevrimdisi' : 'hata', e.message);
      if (!sessiz) u.toast('Senkron hatası: ' + e.message, 'hata');
    } finally {
      sync.calisiyor = false;
      if (sync.tekrar) { sync.tekrar = false; setTimeout(() => sync.calistir(true), 1500); }
    }
  };
  sync.planla = u.debounce(() => sync.calistir(true), 3500);

  GT.on('degisti', () => { if (gh.ayarli()) { durumYaz('bekliyor', 'Kaydedilmeyi bekleyen değişiklik var'); sync.planla(); } });
  window.addEventListener('online', () => sync.calistir(true));
  window.addEventListener('offline', () => durumYaz('cevrimdisi', 'Çevrimdışı – değişiklikler bu cihazda saklanıyor'));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && gh.ayarli() && Date.now() - sync.son > 30000) sync.calistir(true);
  });
  window.addEventListener('beforeunload', (e) => {
    if (GT.app && GT.app.kapaniyor) return; // v60: "Çıkış" gönderilmeyi bekledi ya da kullanıcı beklemeden çıktı
    if (gh.ayarli() && GT.store.kirliSayisi() > 0 && navigator.onLine) { e.preventDefault(); e.returnValue = ''; }
  });
})();
