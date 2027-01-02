/* Gaz Takip Programı - Tüketim limitleri "Güncelle" düğmesi (v83, kullanıcı istedi: "güncelle ile yeni ayın tüketim limitleri gelsin")
   Botaş'ın sitesi programla okunmaya izin vermiyor; PDF'lerinin adresi de her listede değişiyor. Bu yüzden Botaş listesini 81 il için aynen yayımlayan
   herkese açık bir sayfa okunur (02.01.2027'de programdaki resmî listeyle 972 rakamın tamamı aynıydı). Sayfa metni TÜFE'deki gibi aracı
   okuyucudan (js/endeks-cek.js › metinAl) alınır: oraya yalnız sayfanın adresi gider, programdaki hiçbir veri gitmez.
   Okunan liste 81 ilin hepsini vermiyorsa ya da rakamlar akla yatkın değilse kullanılmaz; yeni rakamlar önce gösterilir, Kaydet'e basılınca yazılır.
   Sayfa okunamazsa Botaş PDF'sinden kopyalanan metin yapıştırılabilir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, L = GT.limitIl, esc = u.esc;
  L.SAYFA = { ad: 'enerjist.com.tr', url: 'https://enerjist.com.tr/dogalgaz-kademe-limitleri' };
  const ASCII = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
  const sade = (s) => String(s).toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (c) => ASCII[c]).replace(/[^a-z]/g, '');
  const TAKMA = { afyon: 'afyonkarahisar', icel: 'mersin', kmaras: 'kahramanmaras', maras: 'kahramanmaras', urfa: 'sanliurfa', antep: 'gaziantep', izmit: 'kocaeli', adapazari: 'sakarya' };
  const IL = new Map(Object.keys(L.taban).map((il) => [sade(il), il]));
  const ilBul = (s) => { const k = sade(s); return IL.get(TAKMA[k] || k) || ''; };
  const AYNO = new Map(u.AYLAR.map((a, i) => [sade(a), i + 1]));
  const sayi = (s) => { const t = String(s).replace(/[*\s]/g, ''); if (!/^\d{1,4}([.,]\d{1,3})?$/.test(t)) return null; const v = Number(t.replace(',', '.')); return v >= 1 && v <= 3000 ? v : null; };

  /** Metindeki il × ay tabloları (sayfa ya da PDF'den kopyalanmış metin): [{ yil, aylar: [ay no…], sat: { il: [rakam…] } }] */
  L.coz = function (metin) {
    const r = []; let t = null, yil = 0;
    for (const ham of String(metin).split(/\r?\n/)) {
      const s = ham.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').trim(); if (!s) continue;
      const bolum = s.includes('|') ? s.split('|').map((x) => x.trim()).filter(Boolean) : s.split(/\t|\s{2,}|\s(?=\d)|(?<=\d)\s/).map((x) => x.trim()).filter(Boolean);
      const il = ilBul(String(bolum[0]).replace(/^\d+[.)]?\s*/, '')) || (/^\d{1,2}$/.test(bolum[0]) ? ilBul(bolum[1] || '') : ''), y = /\b(20[2-9]\d)\b/.exec(s);
      if (il && t) { const v = bolum.slice(ilBul(bolum[0]) ? 1 : 2).map(sayi).filter((x) => x !== null); if (v.length >= t.aylar.length) t.sat[il] = v.slice(0, t.aylar.length); continue; }
      const aylar = s.split(/[|\s/]+/).map((x) => AYNO.get(sade(x))).filter(Boolean);
      if (!il && aylar.length && (/^\|?\s*il\b/i.test(s.toLocaleLowerCase('tr')) || (s.length < 160 && aylar.length >= Math.ceil(s.split(/[|\s/]+/).filter(Boolean).length / 2)))) { t = { yil: y ? +y[1] : yil, aylar, sat: {} }; r.push(t); continue; }
      if (y && s.length < 200) yil = +y[1]; // tablonun başlığındaki yıl
    }
    return r.filter((x) => Object.keys(x.sat).length === IL.size).sort((a, b) => b.aylar.length - a.aylar.length);
  };
  /** Okunan tablodan yeni aylar: { '2027-01': { il: rakam } }. Programdakiyle aynı olan ay yazılmaz */
  L.yeniler = function (t) {
    const g = L.guncel, son = Object.keys(g).sort().pop(), r = {};
    t.aylar.forEach((m, i) => {
      const al = (il) => t.sat[il][i], mm = String(m).padStart(2, '0');
      let ay = `${t.yil || son.slice(0, 4)}-${mm}`;
      if (ay <= son && !g[ay]) { const y = +son.slice(0, 4); ay = `${mm > son.slice(5) ? y : y + 1}-${mm}`; } // sayfa eski listenin sütununu sürdürüyorsa sıradaki aynı ay
      const fark = [...IL.values()].filter((il) => Math.abs((L.deger(il, ay) ?? L.taban[il][m - 1]) - al(il)) > 0.004);
      if (fark.length) r[ay] = Object.fromEntries([...IL.values()].map((il) => [il, al(il)]));
    });
    // on iki ayın hemen hepsi değiştiyse bu yeni yılın listesidir: geçen yılın Kasım ve Aralık'ı ezilmez
    if (Object.keys(r).length >= 10) for (const ay of Object.keys(r)) if (ay <= son) { r[u.ayKaydir(ay, 12)] = r[ay]; delete r[ay]; }
    return r;
  };
  L.oku = async function () {
    for (const taze of [true, false]) {
      try { const l = L.coz(await GT.endeks.metinAl('https://r.jina.ai/' + L.SAYFA.url, taze ? { 'X-No-Cache': 'true' } : {})); if (l.length && l[0].aylar.length === 12) return l[0]; } catch (e) { /* bir kez daha denenir */ }
    }
    return null;
  };
  L.sonBakis = (v) => { if (v) localStorage.setItem('gt.limitBakis', v); return localStorage.getItem('gt.limitBakis') || ''; };
  const yazdir = (yeni, kaynak) => {
    const a = GT.S.ana, e = a.limitler || {};
    a.limitler = { liste: Object.assign({}, e.liste, yeni), okundu: new Date().toISOString(), kaynak };
    GT.store.anaDegisti();
  };

  /** aylar en yenisi başta */
  const ayYazi = (l) => (l.length > 3 ? `${u.ayAd(l[l.length - 1])} – ${u.ayAd(l[0])}` : l.slice().reverse().map((a) => u.ayAd(a)).join(', '));
  /** Yeni rakamları gösterir, onaylanınca yazar */
  async function goster(yeni, iller, kaynak) {
    const aylar = Object.keys(yeni).sort().reverse(), f = (v) => u.fmt(v, 2);
    const ic = u.el(`<div><p><b>${ayYazi(aylar)}</b> için yeni limit bulundu. Kaydedince 81 ilin tamamı güncellenir; altta küçük yazan eski limittir.</p><div class="bs-sar"><table class="bs-t lim-t"><thead><tr><th class="sol">İl</th>${aylar.map((a) => `<th>${u.ayAd(a)}</th>`).join('')}</tr></thead><tbody>${iller.map((il) => `<tr><th class="sol">${esc(il)}</th>${aylar.map((a) => { const e = L.deger(il, a) ?? L.taban[il][+a.slice(5) - 1]; return `<td>${f(yeni[a][il])}<span class="kd">${f(e)}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="tn-not">Kaynak: ${kaynak}. Konutta 1. Kademe, Sm3 / ay.</p></div>`);
    const ok = await u.modal({ baslik: 'Yeni tüketim limitleri', icerik: ic, genis: aylar.length > 3, butonlar: [{ yazi: 'Vazgeç', deger: false }, { yazi: 'Kaydet', tip: 'ana', deger: true }] });
    if (ok) { yazdir(yeni, kaynak); u.toast(`${ayYazi(aylar)} limitleri kaydedildi`, 'ok'); }
    return !!ok;
  }
  /** Sayfa okunamadıysa: Botaş'ın PDF'sinden kopyalanan metin */
  async function yapistir(iller) {
    const ic = u.el(`<div class="lim-yap"><p>Liste şu an okunamadı. Botaş'ın yeni PDF'sini açıp tamamını seçin (Ctrl+A), kopyalayın ve buraya yapıştırın; ya da biraz sonra yeniden deneyin.</p><p><a href="https://www.botas.gov.tr/Sayfa/tarifeler/9" target="_blank" rel="noopener">Botaş tarifeler sayfası</a> · <a href="${L.SAYFA.url}" target="_blank" rel="noopener">${L.SAYFA.ad} limit tablosu</a></p><label>Kopyalanan liste<textarea name="m" placeholder="İl  Ocak  Şubat …"></textarea></label></div>`);
    const m = await u.modal({ baslik: 'Liste okunamadı', icerik: ic, butonlar: [{ yazi: 'Kapat', deger: null }, { yazi: 'Listeyi oku', tip: 'ana', dogrula: (c) => { const l = L.coz(c.querySelector('[name=m]').value); if (!l.length) u.toast('81 ilin tamamı ve ay başlıkları bulunamadı', 'hata'); return l.length > 0; }, deger: (c) => c.querySelector('[name=m]').value }] });
    if (!m) return false;
    const y = L.yeniler(L.coz(m)[0]);
    if (!Object.keys(y).length) { u.bilgi('Yapıştırılan liste programdakiyle aynı; değişen limit yok.'); return false; }
    return goster(y, iller, 'yapıştırılan Botaş listesi');
  }
  /** Güncelle düğmesi. iller: ön izlemede gösterilecek iller → { durum: 'yeni' | 'ayni' | 'yok' } */
  L.guncelle = async function (iller) {
    const t = await L.oku();
    if (!t) return { durum: (await yapistir(iller)) ? 'yeni' : 'yok' };
    L.sonBakis(new Date().toISOString());
    const y = L.yeniler(t);
    if (!Object.keys(y).length) return { durum: 'ayni' };
    return { durum: (await goster(y, iller, `<a href="${L.SAYFA.url}" target="_blank" rel="noopener">${L.SAYFA.ad}</a>`)) ? 'yeni' : 'yok' };
  };
})();
