/* TÜFE "Güncelle" düğmesi (v46, kullanıcı istedi: açıklanınca tek tuşla çeksin ve kullanıldığı her yere işlesin) ve
   TÜFE'nin kullanıldığı yerlerde duran TÜFE şeridi.

   Okunan sayfalar (herkese açık): TCMB aylık oranları + hakediş.org endeksleri. Bu siteler başka bir sayfanın kendilerini doğrudan
   okumasına izin vermediği için sayfa metni aracı okuyucudan (r.jina.ai) alınır: oraya yalnız okunacak sayfanın adresi gider,
   programdaki hiçbir veri gitmez.

   Güvence: okunan her liste önce programın içindeki resmî geçmişle (js/endeks-veri.js, son 12 ay) karşılaştırılır; tutmayan liste kullanılmaz.
   TCMB'nin oranı ile hakediş.org'un endeksi çelişirse hiçbir şey yazılmaz. Hesap tek kayıttan (ana.tufe) yapıldığı için kayıt
   yazılınca hizmet bedelleri, alışlar, ödemeler ve ana sayfa kendiliğinden güncellenir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, E = GT.endeks, V = GT.endeksVeri;
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const OKUYUCU = 'https://r.jina.ai/';
  const TCMB = 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Enflasyon+Verileri/', HK = 'https://www.hakedis.org/endeksler/';
  E.SAYFALAR = {
    tOran: { ad: 'TCMB TÜFE', url: TCMB + 'Tuketici+Fiyatlari', tur: 'oran', seri: 'tufe' },
    tEnd: { ad: 'hakediş.org TÜFE', url: HK + 'tuketici-fiyat-genel-endeksi-ve-degisim-oranlari-2025', tur: 'endeks', seri: 'tufe' },
    uOran: { ad: 'TCMB Yİ-ÜFE', url: TCMB + 'Uretici+Fiyatlari', tur: 'oran', seri: 'ufe' },
    uEnd: { ad: 'hakediş.org Yİ-ÜFE', url: HK + 'yi-ufe-yurtici-uretici-fiyat-endeksi', tur: 'endeks', seri: 'ufe' },
  };

  // ---------------- okuma ----------------
  /** '1.11', '1,11', '6.076,82', '6076,82' → sayı; değilse null */
  const sayi = (t) => {
    t = String(t).replace(/[*\s]/g, '');
    if (!/^-?\d[\d.,]*$/.test(t)) return null;
    const n = t.lastIndexOf(','), p = t.lastIndexOf('.');
    if (n >= 0 && p >= 0) t = n > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    else t = t.replace(',', '.');
    const v = Number(t); return isFinite(v) ? v : null;
  };
  /** TCMB: | 11-2026 | yıllık | aylık | → { ay: aylık oran } */
  function oranlar(metin) {
    const o = {};
    for (const m of metin.matchAll(/\|\s*(\d{1,2})-(\d{4})\s*\|([^\n]*)/g)) {
      const l = m[3].split('|').map(sayi).filter((v) => v !== null);
      if (l.length >= 2) o[`${m[2]}-${m[1].padStart(2, '0')}`] = u.yuvarla(l[l.length - 1] / 100, 4);
    }
    return o;
  }
  /** hakediş.org: | 2026 | ocak | şubat | … → { ay: endeks } */
  function endeksler(metin) {
    const o = {};
    for (const m of metin.matchAll(/^\s*\|\s*(\d{4})\s*\|([^\n]*)/gm)) m[2].split('|').slice(0, 12).forEach((x, i) => { const v = sayi(x); if (v !== null && v > 0) o[`${m[1]}-${String(i + 1).padStart(2, '0')}`] = v; });
    return o;
  }
  /** Okunan liste programdaki resmî geçmişin son 12 ayını aynen veriyor mu? (sayfanın düzeni değişmişse burada anlaşılır) */
  function tutuyor(s, o) {
    let n = 0, ayni = 0;
    for (let i = 0; i < 12; i++) {
      const a = u.ayKaydir(V.son, -i);
      if (o[a] === undefined) continue;
      n++;
      if (s.tur === 'oran' ? Math.abs(o[a] - E.resmi.degisim(s.seri, a, 1)) < 1.6e-4 : Math.abs(o[a] - (s.seri === 'ufe' ? E.resmi.ufe(a) : E.resmi.tufe25(a))) < 0.011) ayni++;
    }
    return n >= 8 && ayni === n;
  }
  /** Sayfa metnini alır. İstek kaynağı belirsiz (sandbox) bir çerçeveden yapılır: program internetten açıldığında da site adresi karşıya gitmez */
  function metinAl(url, baslik) {
    return new Promise((coz, at) => {
      const no = 'tc' + Math.random().toString(36).slice(2), f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-scripts'); f.hidden = true; f.title = 'TÜFE okuma';
      const bitir = (is, v) => { clearTimeout(z); window.removeEventListener('message', al); f.remove(); is(v); };
      const al = (e) => { if (e.source !== f.contentWindow || !e.data || e.data.no !== no) return; if (typeof e.data.metin === 'string') bitir(coz, e.data.metin); else bitir(at, new Error(e.data.hata || 'okunamadı')); };
      const z = setTimeout(() => bitir(at, new Error('süre doldu')), 45000);
      window.addEventListener('message', al);
      const j = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
      f.srcdoc = `<script>fetch(${j(url)},{credentials:'omit',referrerPolicy:'no-referrer',headers:${j(baslik)}}).then(function(r){if(!r.ok)throw new Error('yanıt '+r.status);return r.text()}).then(function(m){parent.postMessage({no:${j(no)},metin:m},'*')},function(e){parent.postMessage({no:${j(no)},hata:String(e&&e.message||e)},'*')})<\/script>`;
      document.body.appendChild(f);
    });
  }
  async function oku(s, taze) {
    const o = (s.tur === 'oran' ? oranlar : endeksler)(await E.metinAl(OKUYUCU + s.url, taze ? { 'X-No-Cache': 'true' } : {}));
    if (!tutuyor(s, o)) throw new Error('sayfa okunamadı');
    return o;
  }
  E.metinAl = metinAl; // denemede yerine sahte sayfa konabilir
  /** Dört sayfayı birlikte okur. ilerle(ad, 'tamam' | 'hata') → { liste: { tOran: {ay: oran} | null, … }, var, son } */
  E.cek = async function (ilerle) {
    const liste = {};
    await Promise.all(Object.entries(E.SAYFALAR).map(async ([k, s]) => {
      liste[k] = null;
      for (const taze of [true, false]) { try { liste[k] = await oku(s, taze); break; } catch (e) { /* bir kez daha denenir */ } }
      if (ilerle) ilerle(k, liste[k] ? 'tamam' : 'hata');
    }));
    const aylar = ['tOran', 'tEnd'].flatMap((k) => Object.keys(liste[k] || {})).sort();
    return { liste, var: !!(liste.tOran || liste.tEnd), son: aylar.pop() || null };
  };

  /** Bir ayın kaydı: { m: { e03, yz }, oran, ufe, nereden } · çelişki varsa { celiski: { oran, endeks } } · bilinmiyorsa null */
  function bul(a, L) {
    const oran = L.tOran ? L.tOran[a] : undefined, end = L.tEnd ? L.tEnd[a] : undefined;
    let m = null, nereden = [];
    if (E.resmiMi(a)) { m = E.hazir(a); nereden = oran !== undefined || end !== undefined ? ['TCMB', 'hakediş.org'].filter((x, i) => [oran, end][i] !== undefined) : ['programdaki resmî liste']; } else if (end !== undefined) { m = E.isle({ e03: null, yz: null }, 'e25', end, a); nereden = ['hakediş.org']; if (oran !== undefined) nereden.unshift('TCMB'); } else if (oran !== undefined) { m = E.isle({ e03: null, yz: null }, 'yz', oran * 100, a); nereden = ['TCMB']; }
    if (!m) return null;
    if (oran !== undefined) {
      // önceki ay elle düzeltilmiş olabilir: çelişki, yayımlanan önceki endekse göre aranır
      const ro = E.resmi.tufe03(u.ayKaydir(a, -1)), d = ro && !ok(m.yz) && ok(m.e03) ? m.e03 / ro - 1 : E.oranOf(m, a);
      if (Math.abs(d - oran) > 2e-4) return { celiski: { oran, endeks: d } };
      if (u.yuvarla(E.oranOf(m, a), 4) !== oran) m = ok(m.e03) ? { e03: m.e03, yz: oran } : E.isle(m, 'yz', oran * 100, a); // endeksin yuvarlaması 0,01 puan oynatıyorsa yayımlanan oran geçerlidir
    }
    let ufe = null;
    if (a > V.son) {
      const e = L.uEnd ? L.uEnd[a] : undefined, r = L.uOran ? L.uOran[a] : undefined, o = E.ufe(u.ayKaydir(a, -1));
      if (e !== undefined && !(r !== undefined && o && Math.abs(e / o - 1 - r) > 2e-4)) ufe = e; else if (e === undefined && r !== undefined && o) ufe = u.yuvarla(o * (1 + r), 2);
    }
    return { m, oran: E.oranOf(m, a), ufe, nereden };
  }

  let suren = null;
  /** Güncelle: okur, sırada bekleyen ayları programa yazar (tek adımda; ↶ ile geri alınır).
      → { cevrimdisi, kaynak, son, islenen: [{ ay, oran, nereden }], celiski, kilitli, olagandisi, farkli: [{ ay, prog, tcmb }], ufe: [ay] } */
  E.guncelle = function (ilerle) {
    if (!suren) suren = (async () => {
      const c = await E.cek(ilerle), L = c.liste, r = { cevrimdisi: !c.var, kaynak: L, son: c.son && c.son > V.son ? c.son : V.son, islenen: [], celiski: null, kilitli: null, olagandisi: null, farkli: [], ufe: [] };
      for (let i = 0; i < 36; i++) {
        const a = E.bekleyen()[0], b = bul(a, L), ek = u.ayKaydir(a, E.gecikme());
        if (!b) break;
        if (b.celiski) { r.celiski = Object.assign({ ay: a }, b.celiski); break; }
        if (GT.app.kilitli(ek)) { r.kilitli = { ay: a, ek }; break; }
        if (Math.abs(b.oran) > 0.15) { r.olagandisi = { ay: a, oran: b.oran, m: b.m }; break; }
        E.yaz(a, b.m, b.ufe === null ? undefined : b.ufe);
        GT.h.temizle();
        r.islenen.push({ ay: a, ek, oran: b.oran, ufe: b.ufe, nereden: b.nereden });
      }
      // önce yalnız oranla işlenmiş aya, sonradan yayımlanan endeks yazılır (oran değişmez)
      for (const k of GT.S.ana.tufe || []) {
        if (k.ay <= V.son || !ok(k.degisim) || !L.tEnd || L.tEnd[k.ay] === undefined || GT.app.kilitli(u.ayKaydir(k.ay, E.gecikme()))) continue;
        const e = u.yuvarla(L.tEnd[k.ay] * E.K, 2), o = E.onceki(k.ay);
        if (ok(k.endeks) && Math.abs(k.endeks - e) > 0.02 && o && Math.abs(e / o - 1 - k.degisim) <= 2e-4) { k.endeks = e; r.tamamlanan = true; }
      }
      // resmî listenin ardındaki aylarda Yİ-ÜFE sonradan yayımlandıysa tamamlanır
      for (const k of GT.S.ana.tufe || []) if (k.ay > V.son && E.ufe(k.ay) === null) { const b = bul(k.ay, L); if (b && b.ufe) { E.ufeYaz(k.ay, b.ufe); r.ufe.push(k.ay); } }
      // programdaki oranlar TCMB ile aynı mı?
      for (const k of GT.S.ana.tufe || []) { const d = GT.h.tufeDegisim(k.ay), t = L.tOran && L.tOran[k.ay] !== undefined ? L.tOran[k.ay] : E.resmiOran(k.ay); if (d !== null && t !== null && u.yuvarla(d, 4) !== t) r.farkli.push({ ay: k.ay, prog: d, tcmb: t }); }
      if (r.islenen.length || r.ufe.length || r.tamamlanan) GT.store.anaDegisti();
      return r;
    })().finally(() => { suren = null; });
    return suren;
  };

  // ---------------- TÜFE şeridi: kullanıldığı sayfalarda aynı görünüm ----------------
  const yz = (v) => (ok(v) ? (u.yuvarla(v, 4) < 0 ? '−' : '') + u.fmtYuzde(Math.abs(v), 2) : '–');
  E.serit = function (ay) {
    const H = GT.h, ka = H.tufeKaynakAy(ay), t = H.tufeUygulanan(ay), s = E.sonGirilen(), b = E.bekleyen()[0], bek = E.aciklandi(b);
    const x = u.el(`<div class="tufe-serit"><b class="ts-et">TÜFE</b>
      <span class="ts-b"><small>${u.esc(u.ayAd(ay))} hesabında kullanılan</small><span>${u.esc(u.ayAd(ka))} <b>${t === null ? 'girilmedi' : yz(t)}</b>${t === null ? '' : ` <i>× ${u.fmt(1 + t, 4)}</i>`}</span></span>
      ${s && s !== ka ? `<span class="ts-b"><small>güncel TÜFE</small><span>${u.esc(u.ayAd(s))} <b>${yz(H.tufeDegisim(s))}</b></span></span>` : ''}
      ${bek && !GT.app.salt ? `<span class="ts-b bekler"><small>açıklandı, programda yok</small><span>${u.esc(u.ayAd(b))}${E.resmiOran(b) === null ? '' : ` <b>${yz(E.resmiOran(b))}</b>`}</span></span>` : ''}
      <button type="button">TÜFE sayfası ›</button></div>`);
    x.querySelector('button').onclick = () => GT.app.git('tufe');
    return x;
  };
  /** TÜFE sayfasından gidilen yerde TÜFE'nin geçtiği alanı gösterir ve kısa süre çerçeveler */
  E.goster = function (sayfa, secici) {
    let n = 0;
    const ara = () => {
      const kap = document.querySelector('#icerik'), x = kap && kap.dataset.sayfa === sayfa ? kap.querySelector(secici) : null;
      if (!x) { if (++n < 25) setTimeout(ara, 120); return; }
      x.scrollIntoView({ block: 'center' });
      x.classList.add('tufe-isaret'); setTimeout(() => x.classList.remove('tufe-isaret'), 2600);
    };
    setTimeout(ara, 60);
  };
})();
