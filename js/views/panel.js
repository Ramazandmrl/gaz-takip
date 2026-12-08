/* Ana sayfa (v21, kullanıcı istedi): sade, üç bölüm, kutucuklar ve ayrıntı pencereleri.
   1 Ödemeler ve birim fiyatlar
     - tek çerçeve: ödenecek toplam, hemen altında aynı çerçevede 18 / 25 ödeme günleri (küçük, silik "18 Aralık %70") ve LNG/CNG;
       çerçeveye tıklanınca "Ödenecek toplam" penceresi: v19'daki ay şeridi pencerenin içinde ("‹ Önceki ay" her tıklamada bir ay
       ekler, "Yılın tamamı", "Önceki yıllar").
     - sağ üstte "Hızlı bilgi": gaz birim fiyatı (penceresinde yıllar açılıp kapanır) ve TÜFE (TÜFE kutucuğuyla aynı pencere)
     - kutucuklar: Botaş ödemeleri, LNG/CNG ödemeleri, ortalama maliyet (Botaş ve LNG/CNG şirket bazında), kademelere göre alış
   2 Trend, TÜFE, hizmet bedelleri ve tedarikçiler: kutucuklar (tedarikçiler penceresinde tedarikçi → il → lokasyon ağacı)
   3 Kendi tablon: alanları sola (satır) ya da yukarı (sütun) taşıyıp değerleri seçerek tablo kurulur (GT.serbestTablo)
   Tutarlar milyon TL; "000" düğmesi o tabloyu / kutucuğu / pencereyi tam TL yapar (v19'daki gibi, kullanıcı istedi; saklanmaz).
   Kutucuğa tıklanınca pencere açılır: üstte karşılaştırma ve sadeleştirme seçenekleri, "000" ve Paylaş. Pencere seçimleri saklanır (gt.pn.<ad>).
   Botaş penceresi şirket (il) bazında ödenecek tutar ve 18 / 25 taksitleri; dönem faturası, fiyat farkı ve işaretleme Ödemeler sayfasında.
   Ana sayfada ödeme işaretleme yok. Ana sayfada hiçbir şey sayfanın ayını değiştirmez; ay yalnız üstteki takvim ve ‹ › oklarıyla
   değişir. Takvimden "yılın tamamı" seçilirse aynı sayfa o yılın toplamlarını gösterir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const ok = (v) => typeof v === 'number' && isFinite(v);

  function uyarilar(ay) {
    const h = GT.h, S = GT.S, l = [];
    const ka = h.tufeKaynakAy(ay);
    if (h.tufeUygulanan(ay) === null) l.push({ tip: 'kirmizi', m: `${u.ayAd(ka)} TÜFE endeksi girilmemiş; ${u.ayAd(ay)} hizmet bedelleri artışsız hesaplanıyor.`, git: 'tufe' });
    const d = S.donem[ay];
    const fiyatVar = d && d.botasFiyat && Object.keys(d.botasFiyat).length;
    if (!fiyatVar) {
      const k = (S.ana.kategoriler || [])[0];
      const kaynak = k ? h.botasFiyat(ay, k.ad).kaynak : null;
      l.push({ tip: '', m: `Bu ay için Botaş birim fiyatı girilmedi; ${kaynak ? u.ayAd(kaynak) + ' fiyatları' : 'önceki fiyatlar'} kullanılıyor.`, git: 'fiyatlar' });
    }
    const eksik = h.sirketler().filter((s) => !(d && d.botas && d.botas[s.ad] && (d.botas[s.ad].donem || []).some((x) => x.s1 || x.s2)));
    if (eksik.length) l.push({ tip: '', m: `Botaş miktarı girilmemiş şirketler: ${eksik.map((s) => s.ad).join(', ')}`, git: 'botas' });
    // ödenmemiş revize kaydı sayısı ana sayfada gösterilmez (kullanıcı istemedi; Revize sayfasında var)
    if (!GT.gh.ayarli()) l.push({ tip: 'mavi', m: 'GitHub yedeklemesi kurulmadı: veriler yalnızca bu cihazda. Telefondan erişim ve yedek için kurun.', git: 'ayarlar' });
    else if (GT.sync.durum === 'hata') l.push({ tip: 'kirmizi', m: 'Son senkron başarısız: ' + GT.sync.mesaj, git: 'ayarlar' });
    return l;
  }

  /** Kapanış takip ilerlemesi */
  function kapanis(ay) {
    const sut = GT.S.ana.takipSutunlari || [];
    const d = GT.S.donem[ay];
    const ss = GT.h.sirketler();
    const toplam = ss.length * sut.length;
    const dolu = u.sum(ss, (s) => sut.filter((c) => String((d && d.takip && d.takip[s.ad] && d.takip[s.ad][c]) || '').trim()).length);
    return { toplam, dolu, oran: toplam ? dolu / toplam : 0 };
  }

  // =====================================================================
  //  Tutar birimi: milyon TL (6 sıfır atılmış); "000" düğmesi o kabı tam TL yapar (v19'daki gibi, kullanıcı istedi)
  // =====================================================================
  const BIRIMLER = {
    mn: { id: 'mn', b: 'mn TL', mb: 'mn Sm3', bol: 1e6, d: 2 },
    tam: { id: 'tam', b: 'TL', mb: 'Sm3', bol: 1, d: 0 },
  };
  /** Birim: { id, b (tutar birimi), mb (miktar birimi), f (tutar), m (miktar) }; tamMi: tam TL, değilse milyon TL */
  function birimAl(tamMi) {
    const x = tamMi ? BIRIMLER.tam : BIRIMLER.mn;
    const f = (v) => (ok(v) ? u.fmt(v / x.bol, x.d) : '–');
    return Object.assign({}, x, { f, m: f });
  }
  const tl = (v) => u.fmt(v, 0);
  const tamT = (v) => (ok(v) ? ` title="${tl(v)} TL"` : '');
  /** İkili birim (ana sayfa çerçevesi ve kutucukları): milyon ve tam birlikte yazılır; kabın "tam-acik" sınıfı hangisinin
      görüneceğini seçer, böylece "000" yeniden çizmeden çalışır */
  const IKI = (() => {
    const M = birimAl(false), T = birimAl(true);
    const f = (v) => `<span class="p-mn">${M.f(v)}</span><span class="p-tam">${T.f(v)}</span>`;
    return { id: 'iki', b: '<span class="p-mn">mn TL</span><span class="p-tam">TL</span>', mb: '<span class="p-mn">mn Sm3</span><span class="p-tam">Sm3</span>', f, m: f };
  })();
  const TAM_IPUCU = 'Rakamları tam göster (6 sıfırıyla)', MN_IPUCU = 'Milyon TL göster (6 sıfır atılmış)';
  const tamBtn = (on = false) => `<button type="button" class="tam-btn" data-tam aria-pressed="${on}" title="${on ? MN_IPUCU : TAM_IPUCU}" aria-label="${TAM_IPUCU}"><span class="p-mn">000</span><span class="p-tam">mn</span></button>`;
  /** "000" düğmesine tıklandıysa kabını tam / milyon arasında çevirir ve true döner (tıklama başka işe gitmesin) */
  function tamCevir(e) {
    const b = e.target.closest('[data-tam]');
    if (!b) return false;
    e.stopPropagation();
    const k = b.closest('[data-tam-kap]');
    if (k) tamYaz(k, !k.classList.contains('tam-acik'));
    return true;
  }
  function tamYaz(k, on) {
    k.classList.toggle('tam-acik', on);
    u.$$('[data-tam]', k).forEach((x) => { x.setAttribute('aria-pressed', on); x.title = on ? MN_IPUCU : TAM_IPUCU; });
  }
  GT.tam = { IKI, birimAl, tamBtn, tamCevir, tamYaz };

  // =====================================================================
  //  Ortak yardımcılar
  // =====================================================================
  const veriAylari = () => GT.store.veriAylari();
  const ay3 = (a) => u.AYLAR[+a.slice(5) - 1].slice(0, 3);
  const ayKisa = (a) => `${ay3(a)} ${a.slice(2, 4)}`;
  const iki = (m) => String(m).padStart(2, '0');
  const donemYazi = (ay, yil) => (yil ? yil + ' toplamı' : u.ayAd(ay));
  /** Aylar listesinin adı: tek ay "Kasım 2026"; aynı yıl "2026 · Oca–Kas"; değilse "Haz 26 – Ağu 26" */
  const donemAdi = (l) => (!l || !l.length ? '' : l.length === 1 ? u.ayAd(l[0])
    : l[0].slice(0, 4) === l[l.length - 1].slice(0, 4) ? `${l[0].slice(0, 4)} · ${ay3(l[0])}–${ay3(l[l.length - 1])}` : `${ayKisa(l[0])} – ${ayKisa(l[l.length - 1])}`);
  const oncekiYil = (a) => `${+a.slice(0, 4) - 1}${a.slice(4)}`;
  const veriVar = (l) => { const v = veriAylari(); return !!(l && l.length) && l.every((a) => v.includes(a)); };
  /** Taksit kolonu başlığı: "18 Ara · %70" (yıl görünümünde "%70 · 18'i") */
  const taksitBaslik = (x, yil) => (yil ? `%${Math.round(x.oran * 100)} · ${x.gun}'i` : `${x.tarih.getDate()} ${u.AYLAR[x.tarih.getMonth()].slice(0, 3)} · %${Math.round(x.oran * 100)}`);
  const yuzde = (f) => u.fmtYuzde(f, 1);
  const payBar = (f) => `<span class="ku-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, f * 100)).toFixed(1)}%"></i></span>`;
  const KUTU_SATIR = 4;
  /** Rakamın üstündeki küçük ▲▼ (önceki değere göre); değişmediyse boş */
  const dgUst = (v, o, b = 1) => {
    if (!ok(v) || !ok(o) || !o) return '';
    const f = v / o - 1;
    if (Math.abs(f) < 5e-5) return '';
    return `<span class="dg ${f > 0 ? 'artis' : 'azalis'}">${f > 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(f), b)}</span>`;
  };
  const degisim = (v, o) => {
    if (!ok(v) || !ok(o) || !o) return '';
    const f = v / o - 1;
    if (Math.abs(f) < 5e-4) return '<span class="soluk">≈ aynı</span>';
    return `<span class="${f > 0 ? 'artis' : 'azalis'}">${f > 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(f), 1)}</span>`;
  };
  const oranF = (a, b) => (ok(a) && ok(b) && a ? b / a - 1 : null);
  const oranMetin = (f) => (f === null ? '–' : Math.abs(f) < 5e-5 ? '%0' : (f > 0 ? '▲ ' : '▼ ') + u.fmtYuzde(Math.abs(f), 1));
  /** Değişim hücresi: oran ve altında yönüne göre renkli çubuk (karşılaştırma hızlı okunsun) */
  const oranTd = (a, b) => {
    const f = oranF(a, b), yon = f === null || Math.abs(f) < 5e-5 ? '' : f > 0 ? 'artis' : 'azalis';
    return `<td class="dgh ${yon}">${oranMetin(f)}${yon ? `<span class="dg-cubuk ${yon}" aria-hidden="true"><i style="width:${Math.min(100, Math.abs(f) * 100).toFixed(1)}%"></i></span>` : ''}</td>`;
  };
  const farkTd = (a, b, f) => { const x = ok(a) && ok(b) ? b - a : null; return `<td class="${!x ? '' : x > 0 ? 'artis' : 'azalis'}">${x === null ? '–' : (x > 0 ? '+' : '') + f(x)}</td>`; };
  const farkMetin = (a, b, f) => (ok(a) && ok(b) ? (b - a > 0 ? '+' : '') + f(b - a) : '–');
  const oranM = (a, b) => Object.assign({ y: '' }, GT.paylas.degisim(b, a, 1));
  const satirSinif = (t) => ({ grup: 'grup-satir', alt: 'alt-satir', genel: 'genel', diger: 'diger' }[t] || '');
  const modelTip = (t) => ({ grup: 'grup', alt: 'alt', genel: 'toplam' }[t] || '');
  const satirAd = (s) => `${s.nokta ? `<i class="renk-nokta" style="--renk:${s.nokta}"></i>` : ''}${u.esc(s.ad)}${s.alt ? `<small>${u.esc(s.alt)}</small>` : ''}`;
  const modelAd = (s) => (s.nokta ? { y: s.ad, nokta: s.nokta } : s.ad);
  const tabloHtml = (bas, govde, sinif = '', ayak = '') => `<div class="tablo-kap"><table class="pn-tablo ${sinif}"><thead>${/^\s*<tr/.test(bas) ? bas : `<tr>${bas}</tr>`}</thead><tbody>${govde}</tbody>${ayak ? `<tfoot>${ayak}</tfoot>` : ''}</table></div>`;
  /** Seçili aya kadar son 12 ay (yıl görünümünde o yılın ayları), en yakın ay başta */
  const aySerisi = (ay, yil, aylar) => (yil ? aylar.slice().reverse() : veriAylari().filter((a) => a <= ay).slice(-12).reverse());
  /** Verisi olan yıllar (seçili aya kadar), en yeni başta */
  const yilListesi = (son) => Array.from(new Set(veriAylari().filter((a) => a <= son).map((a) => a.slice(0, 4)))).sort().reverse();
  const yilAylari = (y, son) => veriAylari().filter((a) => a.slice(0, 4) === y && a <= son);
  /** Yıllar yan yana tablosunun satırları: Aralık üstte; en az bir yılda verisi olan aylar */
  function yilMatrisi(yillar, son) {
    const veri = veriAylari(), l = [];
    for (let m = 12; m >= 1; m--) {
      const hc = yillar.map((y) => { const a = `${y}-${iki(m)}`; return a <= son && veri.includes(a) ? a : null; });
      if (hc.some(Boolean)) l.push({ m, hc });
    }
    return l;
  }
  const yilAraligi = (y, son) => { const l = yilAylari(y, son); return !l.length ? '' : l.length === 1 ? ay3(l[0]) : `${ay3(l[0])}–${ay3(l[l.length - 1])}`; };

  // ---- dağıtım şirketi seçimi: Tümü, şirket grubu ya da tek şirket ('T' | 'G:ad' | 'S:ad') ----
  const sirketYapi = (son) => GT.h.odemeBotas(son).gruplar.map((g) => ({ ad: GT.ozet.grupAdi(g), sirketler: g.satirlar.map((s) => s.sirket) }));
  const secSirketler = (sec, yapi) => (!sec || sec === 'T' ? null : sec.startsWith('G:') ? ((yapi.find((g) => g.ad === sec.slice(2)) || {}).sirketler || []) : [sec.slice(2)]);
  const secGecerli = (sec, yapi) => sec === 'T' || (/^G:/.test(sec || '') && yapi.some((g) => g.ad === sec.slice(2))) || (/^S:/.test(sec || '') && yapi.some((g) => g.sirketler.includes(sec.slice(2))));
  const secAd = (sec) => (!sec || sec === 'T' ? 'tüm şirketler' : sec.slice(2));
  const sirketSecimi = (sec, yapi, etiket = 'Dağıtım şirketi') => `<label class="pn-secim"><span class="et">${etiket}</span><select data-g="sec" aria-label="${etiket}">`
    + `<option value="T"${sec === 'T' ? ' selected' : ''}>Tüm şirketler</option>`
    + yapi.map((g) => `<optgroup label="${u.esc(g.ad)}"><option value="G:${u.esc(g.ad)}"${sec === 'G:' + g.ad ? ' selected' : ''}>${u.esc(g.ad)} · ${g.sirketler.length} şirket</option>${g.sirketler.map((s) => `<option value="S:${u.esc(s)}"${sec === 'S:' + s ? ' selected' : ''}>${u.esc(s)}</option>`).join('')}</optgroup>`).join('')
    + '</select></label>';

  // =====================================================================
  //  Kutucuk ve pencere
  // =====================================================================
  /** Kutucuk: başlık, kısa tablo; tıklanınca ayrıntı penceresi (ac(tamAcik)). tam: tutar / miktar içeriyorsa "000" düğmesi */
  function kutu({ sinif = '', baslik, alt, govde, ac, tam: tamVar, ipucu = 'karşılaştır · ayrıntı · paylaş ›' }) {
    const k = u.el(`<div class="kutu ${sinif}" role="button" tabindex="0" aria-label="${u.esc(baslik)}: ayrıntı"${tamVar ? ' data-tam-kap' : ''}>
      <div class="ku-bas"><h3>${u.esc(baslik)}</h3>${tamVar ? tamBtn() : ''}<span class="ku-ok" aria-hidden="true">›</span></div>
      ${alt ? `<div class="ku-alt">${alt}</div>` : ''}<div class="ku-govde">${govde}</div><div class="ku-ipucu">${ipucu}</div></div>`);
    const acil = () => ac(k.classList.contains('tam-acik'));
    k.addEventListener('click', (e) => { if (tamCevir(e)) return; acil(); });
    k.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === k) { e.preventDefault(); acil(); } });
    return k;
  }
  const PN = 'gt.pn.';
  /** Seçenekli ayrıntı penceresi. ciz(D, B) → { gruplar: [{ ad, anahtar, l: [{ v, y, kapali, ipucu }] }], ekSecim (html),
      aciklama, icerik (html | eleman), not, model, sonra(ic) }. D: pencerenin saklanan seçimleri; B: tutar birimi
      (milyon TL; "000" ile tam TL, saklanmaz). tamAcik: kutucukta tam TL açıksa pencere de tam açılır */
  function pencere({ id, baslik, vars = {}, ciz, git, birimVar = true, tamAcik = false, acilinca }) {
    const D = Object.assign({}, vars);
    try { Object.assign(D, JSON.parse(localStorage.getItem(PN + id) || '{}') || {}); } catch (e) { /* bozuk kayıt: varsayılanlar */ }
    let tam = !!(birimVar && tamAcik);
    const ic = u.el(`<div class="pn${tam ? ' tam-acik' : ''}" data-pn="${id}"><div class="pn-secenek"></div><div class="pn-arac"><span class="pn-aciklama"></span><span class="pn-sag"></span></div><div class="pn-govde"></div></div>`);
    let son = null;
    const sag = ic.querySelector('.pn-sag');
    if (birimVar) sag.insertAdjacentHTML('beforeend', tamBtn(tam));
    sag.appendChild(GT.paylas.buton(() => son.model()));
    function yenile() {
      son = ciz(D, birimAl(tam));
      ic.querySelector('.pn-secenek').innerHTML = (son.gruplar || []).filter(Boolean).map((g) => `<div class="pn-grup" role="group" aria-label="${u.esc(g.ad)}"><span class="et">${u.esc(g.ad)}</span>${g.l.map((o) => {
        const on = String(D[g.anahtar]) === String(o.v);
        return `<button type="button" class="kd-cip ${on ? 'aktif' : ''}" data-g="${g.anahtar}" data-v="${u.esc(o.v)}" aria-pressed="${on}"${o.kapali ? ' disabled' : ''}${o.ipucu ? ` title="${u.esc(o.ipucu)}"` : ''}>${u.esc(o.y)}</button>`;
      }).join('')}</div>`).join('') + (son.ekSecim || '');
      ic.querySelector('.pn-aciklama').innerHTML = son.aciklama || '';
      const gv = ic.querySelector('.pn-govde');
      gv.innerHTML = '';
      if (typeof son.icerik === 'string') gv.innerHTML = son.icerik; else if (son.icerik) gv.appendChild(son.icerik);
      if (son.not) gv.insertAdjacentHTML('beforeend', `<div class="pn-not">${son.not}</div>`);
      if (son.sonra) son.sonra(ic);
    }
    const kaydet = () => localStorage.setItem(PN + id, JSON.stringify(D));
    const secenekte = (el) => ic.querySelector('.pn-secenek').contains(el);
    ic.addEventListener('click', (e) => {
      if (e.target.closest('[data-tam]')) { tam = !tam; tamYaz(ic, tam); yenile(); return; }
      const b = e.target.closest('button[data-g]');
      if (!b || b.disabled || !secenekte(b)) return;
      D[b.dataset.g] = b.dataset.v; kaydet(); yenile();
    });
    ic.addEventListener('change', (e) => {
      const s = e.target.closest('select[data-g]');
      if (!s || !secenekte(s)) return;
      D[s.dataset.g] = s.value; kaydet(); yenile();
    });
    yenile();
    const butonlar = (git ? [{ yazi: git.yazi, deger: 'git' }] : []).concat([{ yazi: 'Kapat', tip: 'ana', deger: null }]);
    return u.modal({ baslik, icerik: ic, genis: true, butonlar, acilinca }).then((v) => { if (v === 'git' && git) git.f(); });
  }

  // =====================================================================
  //  Ödemeler: Botaş (şirket grubu → şirket), LNG/CNG (tedarikçi), toplam
  // =====================================================================
  function donemToplam(aylar) {
    const h = GT.h, t = { botas: 0, cng: 0 };
    for (const a of aylar) { t.botas += h.odemeBotas(a).toplam.J; t.cng += h.odemeCng(a).toplam.toplam; }
    t.toplam = t.botas + t.cng;
    return t;
  }
  /** Botaş: seçili şirketlerin (null = hepsi) ödenecek tutarı ve taksitleri */
  function botasOdeme(aylar, sirketler) {
    let J = 0;
    const tk = [];
    for (const a of aylar) {
      const ob = GT.h.odemeBotas(a);
      const l = sirketler ? ob.satirlar.filter((s) => sirketler.includes(s.sirket)) : [ob.toplam];
      for (const x of l) { J += x.J; (x.Jtk || []).forEach((v, i) => { tk[i] = (tk[i] || 0) + v; }); }
    }
    return { J, tk };
  }
  /** LNG/CNG: tedarikçinin (null = hepsi) ödenecek tutarı ve alışı */
  function cngOdeme(aylar, ted) {
    let toplam = 0, sm3 = 0;
    for (const a of aylar) for (const x of GT.h.odemeCng(a).satirlar) if (!ted || x.ted === ted) { toplam += x.toplam; sm3 += x.sm3; }
    return { toplam, sm3 };
  }
  /** Dönemin tedarikçileri, en çok ödenen başta */
  function tedarikciVerisi(aylar) {
    const m = new Map();
    for (const a of aylar) for (const s of GT.h.odemeCng(a).satirlar) {
      const x = m.get(s.ted) || { ted: s.ted, donem: 0, revize: 0, sm3: 0, toplam: 0 };
      x.donem += s.donem; x.revize += s.revize; x.sm3 += s.sm3; x.toplam += s.toplam;
      m.set(s.ted, x);
    }
    return Array.from(m.values()).filter((x) => Math.abs(x.toplam) > 0.005 || x.sm3).sort((a, b) => b.toplam - a.toplam);
  }
  const tedGaz = (t) => GT.h.tedarikci(t).gaz || '';
  /** Pencere satırları: { ad, alt, tip ('' | grup | alt | genel | diger), nokta, ted (LNG/CNG tedarikçisi, belirgin yazılır),
      v(aylar) ödenecek, tk(aylar) taksitler, sm3(aylar) }. Botaş: 'sirket' şirketler (il) grup başlıklarıyla, 'grup' yalnız gruplar */
  function odemeSatirlari(tur, ayr, son, aylar) {
    if (tur === 'botas') {
      const detay = ayr !== 'grup', l = [];
      for (const g of sirketYapi(son)) {
        l.push({ ad: g.ad, alt: `${g.sirketler.length} şirket`, tip: detay ? 'grup' : '', v: (al) => botasOdeme(al, g.sirketler).J, tk: (al) => botasOdeme(al, g.sirketler).tk });
        if (detay) for (const s of g.sirketler) l.push({ ad: s, tip: 'alt', nokta: u.sirketRenk(s), v: (al) => botasOdeme(al, [s]).J, tk: (al) => botasOdeme(al, [s]).tk });
      }
      return l.concat([{ ad: 'Toplam', tip: 'genel', v: (al) => botasOdeme(al, null).J, tk: (al) => botasOdeme(al, null).tk }]);
    }
    const tv = tedarikciVerisi(aylar);
    const ilk = ayr === 'detay' ? tv : tv.slice(0, KUTU_SATIR), kalan = ayr === 'detay' ? [] : tv.slice(KUTU_SATIR);
    const l = ilk.map((x) => ({ ad: x.ted, alt: tedGaz(x.ted), ted: true, v: (al) => cngOdeme(al, x.ted).toplam, sm3: (al) => cngOdeme(al, x.ted).sm3 }));
    if (kalan.length) {
      const adlar = kalan.map((x) => x.ted);
      l.push({ ad: `Diğer ${kalan.length} tedarikçi`, alt: adlar.join(', '), tip: 'diger', v: (al) => u.sum(adlar, (t) => cngOdeme(al, t).toplam), sm3: (al) => u.sum(adlar, (t) => cngOdeme(al, t).sm3) });
    }
    return l.concat([{ ad: 'Toplam', tip: 'genel', v: (al) => cngOdeme(al, null).toplam, sm3: (al) => cngOdeme(al, null).sm3 }]);
  }
  /** "Aylar" görünümünün kolonları ({ ad, v(ay), mik, ana }); ana kolonda ▲▼ önceki aya göre. Botaş: ödenecek ve 18 / 25 */
  function aylarKolonlari(tur, ayr, son, satirlar) {
    if (tur === 'botas') {
      return [{ ad: 'Ödenecek', ana: true, v: (a) => botasOdeme([a], null).J }]
        .concat(GT.h.taksitler(son).map((x, i) => ({ ad: `${x.gun}'i · %${Math.round(x.oran * 100)}`, v: (a) => botasOdeme([a], null).tk[i] || 0 })));
    }
    if (ayr !== 'detay') return [{ ad: 'Alış', mik: true, v: (a) => cngOdeme([a], null).sm3 }, { ad: 'Ödenecek', ana: true, v: (a) => cngOdeme([a], null).toplam }];
    return satirlar.filter((s) => s.tip !== 'alt' && s.tip !== 'diger').map((s) => ({ ad: s.ad, ana: s.tip === 'genel', v: (a) => s.v([a]) }));
  }
  const ODEME_TUR = {
    botas: {
      baslik: 'Botaş ödemeleri', ilk: 'Şirket', ayr: [['sirket', 'Şirketler (il)'], ['grup', 'Şirket grupları']],
      not: 'Ödenecek = dönem faturası + önceki ayın fiyat farkı, KDV dahil; 18 / 25 taksitleri Ayarlar\'daki oranlarla (%70 / %30). Dönem faturası, fiyat farkı ve ödeme işaretleme Ödemeler sayfasında.',
      git: { yazi: 'Ayrıntı: Ödemeler sayfası →', f: () => GT.app.git('odemeler') },
    },
    cng: {
      baslik: 'LNG / CNG ödemeleri', ilk: 'Tedarikçi', ayr: [['ozet', 'İlk 4 tedarikçi'], ['detay', 'Tüm tedarikçiler']],
      not: 'Ödenecek = dönem faturası + fiyat farkı (revize), KDV dahil. En çok ödenen tedarikçi üstte. Ödeme ayrıntısı ve işaretleme Ödemeler sayfasında.',
      git: { yazi: 'Ayrıntı: Ödemeler sayfası →', f: () => { GT.app.durum.odemeler = Object.assign(GT.app.durum.odemeler || {}, { odak: 'cng' }); GT.app.git('odemeler'); } },
    },
  };
  const satirCls = (s) => satirSinif(s.tip) + (s.ted ? ' ted' : '');
  const modelAdT = (s) => (s.ted ? { y: s.alt ? `${s.ad} · ${s.alt}` : s.ad, kalin: true } : modelAd(s));
  /** Ödeme penceresi: bu ay / önceki ay ile / geçen yılın aynı ayı / son 12 ay / yıllar yan yana; ayrıntı düzeyi seçilir */
  function odemePencere(tur, ay, yil, aylar, tamAcik) {
    const T = ODEME_TUR[tur], son = aylar[aylar.length - 1];
    const oncekiAy = yil ? null : [u.ayKaydir(ay, -1)], gecen = aylar.map(oncekiYil);
    const yillar = yilListesi(son);
    const gorunumler = [
      { v: 'bu', y: yil ? `${yil} (${aylar.length} ay)` : u.ayAd(ay) },
      { v: 'onceki', y: 'Önceki ay ile', kapali: !veriVar(oncekiAy), ipucu: yil ? 'Yıl görünümünde kullanılmaz' : `${u.ayAd(u.ayKaydir(ay, -1))} ile karşılaştır` },
      { v: 'gecen', y: yil ? 'Önceki yıl ile' : 'Geçen yılın aynı ayı', kapali: !veriVar(gecen), ipucu: veriVar(gecen) ? `${donemAdi(gecen)} ile karşılaştır` : `${donemAdi(gecen)} verisi yok` },
      { v: 'aylar', y: yil ? 'Aylar' : 'Son 12 ay' },
      { v: 'yillar', y: 'Yıllar yan yana', kapali: yillar.length < 2, ipucu: yillar.length < 2 ? 'Önceki yıl verisi yok' : 'Aylar alt alta, yıllar yan yana' },
    ];
    return pencere({
      id: 'odeme-' + tur, baslik: T.baslik, vars: { g: 'bu', ayr: T.ayr[0][0], ys: 'Toplam' }, git: T.git, tamAcik,
      ciz(D, B) {
        if (!gorunumler.some((o) => o.v === D.g && !o.kapali)) D.g = 'bu';
        if (!T.ayr.some(([v]) => v === D.ayr)) D.ayr = T.ayr[0][0];
        const satirlar = odemeSatirlari(tur, D.ayr, son, aylar);
        const ust = GT.ozet.baslik(), donem = donemYazi(ay, yil);
        const alt = (ek) => `${ek} · ${B.b}, KDV dahil`;
        let r;
        if (D.g === 'bu') r = buGorunum();
        else if (D.g === 'onceki' || D.g === 'gecen') r = karsGorunum(D.g === 'onceki' ? oncekiAy : gecen);
        else if (D.g === 'aylar') r = aylarGorunum();
        else r = yillarGorunum();
        return Object.assign({
          gruplar: [{ ad: 'Görünüm', anahtar: 'g', l: gorunumler }, D.g === 'yillar' || (tur === 'botas' && D.g === 'aylar') ? null : { ad: 'Ayrıntı', anahtar: 'ayr', l: T.ayr.map(([v, y]) => ({ v, y })) }],
          not: T.not,
        }, r);

        function buGorunum() {
          const tk = GT.h.taksitler(son);
          let bas, govde, kolon, satir;
          if (tur === 'botas') {
            bas = `<th>${T.ilk}</th><th>Ödenecek<small>${B.b}</small></th>${tk.map((x) => `<th>${u.esc(taksitBaslik(x, yil))}<small>${B.b}</small></th>`).join('')}`;
            govde = satirlar.map((s) => { const v = s.v(aylar), t = s.tk(aylar); return `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th><td class="top"${tamT(v)}>${B.f(v)}</td>${tk.map((_, i) => `<td${tamT(t[i])}>${B.f(t[i] || 0)}</td>`).join('')}</tr>`; }).join('');
            kolon = [{ ad: T.ilk }, { ad: `Ödenecek (${B.b})` }].concat(tk.map((x) => ({ ad: `${taksitBaslik(x, yil)} (${B.b})` })));
            satir = (s) => [modelAd(s), B.f(s.v(aylar))].concat(tk.map((_, i) => B.f(s.tk(aylar)[i] || 0)));
          } else {
            const top = cngOdeme(aylar, null).toplam;
            bas = `<th>${T.ilk}</th><th>Alış<small>${B.mb}</small></th><th>Ödenecek<small>${B.b}</small></th><th>Pay</th>`;
            govde = satirlar.map((s) => { const v = s.v(aylar); return `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th><td>${B.m(s.sm3(aylar))}</td><td class="top"${tamT(v)}>${B.f(v)}</td><td class="ku-pay">${top ? yuzde(v / top) + payBar(v / top) : '–'}</td></tr>`; }).join('');
            kolon = [{ ad: T.ilk }, { ad: `Alış (${B.mb})` }, { ad: `Ödenecek (${B.b})` }, { ad: 'Pay' }];
            satir = (s) => [modelAdT(s), B.m(s.sm3(aylar)), B.f(s.v(aylar)), top ? yuzde(s.v(aylar) / top) : '–'];
          }
          return {
            aciklama: `<b>${u.esc(donem)}</b> · ${B.b} · KDV dahil`,
            icerik: tabloHtml(bas, govde, 'pn-odeme'),
            model: () => ({ ust, baslik: `${T.baslik} · ${donem}`, alt: alt(yil ? `${aylar.length} ay` : `ödemesi ${u.ayAd(u.ayKaydir(ay, 1))}`), bolumler: [{ kolonlar: kolon, satirlar: satirlar.map((s) => ({ tip: modelTip(s.tip), h: satir(s) })) }], dosya: `${tur}-odemeleri-${yil || ay}` }),
          };
        }
        function karsGorunum(A) {
          const an = donemAdi(A), bn = yil ? `${yil}` : u.ayAd(ay);
          const g = satirlar.find((s) => s.tip === 'genel'), ga = g.v(A), gb = g.v(aylar);
          const govde = satirlar.map((s) => { const a = s.v(A), b = s.v(aylar); return `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th><td${tamT(a)}>${B.f(a)}</td><td class="top"${tamT(b)}>${B.f(b)}</td>${farkTd(a, b, B.f)}${oranTd(a, b)}</tr>`; }).join('');
          return {
            aciklama: `<b>${u.esc(an)}</b> ile <b>${u.esc(bn)}</b> · ${B.b} · KDV dahil`,
            icerik: `<div class="pn-manset">${u.esc(T.baslik)}: <b>${u.esc(an)}</b> ${B.f(ga)} → <b>${u.esc(bn)}</b> ${B.f(gb)} ${B.b} · ${degisim(gb, ga) || '–'} <span class="nowrap">(${farkMetin(ga, gb, B.f)} ${B.b})</span></div>`
              + tabloHtml(`<th>${T.ilk}</th><th>${u.esc(an)}<small>${B.b}</small></th><th>${u.esc(bn)}<small>${B.b}</small></th><th>Fark<small>${B.b}</small></th><th>Değişim</th>`, govde, 'pn-kars'),
            model: () => ({
              ust, baslik: `${T.baslik} · ${an} ile ${bn}`, alt: alt('karşılaştırma'),
              bolumler: [{ kolonlar: [{ ad: T.ilk }, { ad: `${an} (${B.b})` }, { ad: `${bn} (${B.b})` }, { ad: `Fark (${B.b})` }, { ad: 'Değişim' }],
                satirlar: satirlar.map((s) => { const a = s.v(A), b = s.v(aylar); return { tip: modelTip(s.tip), h: [modelAdT(s), B.f(a), B.f(b), farkMetin(a, b, B.f), oranM(a, b)] }; }) }],
              dosya: `${tur}-karsilastirma-${yil || ay}`,
            }),
          };
        }
        function aylarGorunum() {
          const al = aySerisi(ay, yil, aylar), kol = aylarKolonlari(tur, D.ayr, son, satirlar), veri = veriAylari();
          const fm = (k) => (k.mik ? B.m : B.f);
          const govde = al.map((a) => {
            const p = u.ayKaydir(a, -1), pv = veri.includes(p), sec = !yil && a === ay;
            return `<tr class="${sec ? 'secili' : ''}"><th>${u.esc(u.ayAd(a))}</th>${kol.map((k) => { const v = k.v(a); return `<td class="${k.ana ? 'top' : ''}"${k.mik ? '' : tamT(v)}>${k.ana && pv ? dgUst(v, k.v(p)) : ''}${fm(k)(v)}</td>`; }).join('')}</tr>`;
          }).join('');
          const ayak = `<tr class="genel"><th>Toplam<small>${al.length} ay</small></th>${kol.map((k) => `<td>${fm(k)(u.sum(al, (a) => k.v(a)))}</td>`).join('')}</tr>`;
          return {
            aciklama: `${yil ? `<b>${yil}</b> ayları` : `<b>${u.esc(donemAdi(al.slice().reverse()))}</b> · son ${al.length} ay`} · en yakın ay üstte · ▲▼ önceki aya göre · ${B.b}`,
            icerik: tabloHtml(`<th>Ay</th>${kol.map((k) => `<th>${u.esc(k.ad)}<small>${k.mik ? B.mb : B.b}</small></th>`).join('')}`, govde, 'pn-aylar', ayak),
            model: () => ({
              ust, baslik: `${T.baslik} · aylara göre`, alt: alt(donemAdi(al.slice().reverse())),
              bolumler: [{ kolonlar: [{ ad: 'Ay' }].concat(kol.map((k) => ({ ad: `${k.ad} (${k.mik ? B.mb : B.b})` }))),
                satirlar: al.map((a) => { const p = u.ayKaydir(a, -1), pv = veri.includes(p); return { tip: !yil && a === ay ? 'vurgu' : '', h: [u.ayAd(a)].concat(kol.map((k) => Object.assign({ y: fm(k)(k.v(a)) }, k.ana && pv ? GT.paylas.degisim(k.v(a), k.v(p)) : {}))) }; })
                  .concat([{ tip: 'toplam', h: [`Toplam (${al.length} ay)`].concat(kol.map((k) => fm(k)(u.sum(al, (a) => k.v(a))))) }]) }],
              dosya: `${tur}-aylar-${yil || ay}`,
            }),
          };
        }
        function yillarGorunum() {
          const secenek = odemeSatirlari(tur, 'detay', son, aylar).filter((s) => s.tip !== 'diger');
          const s = secenek.find((x) => x.ad === D.ys) || secenek.find((x) => x.tip === 'genel');
          const v = (a) => s.v([a]);
          const mx = yilMatrisi(yillar, son);
          const yt = (y) => u.sum(yilAylari(y, son), v);
          const govde = mx.map((r) => `<tr><th>${u.AYLAR[r.m - 1]}</th>${r.hc.map((a, i) => {
            if (!a) return '<td class="bos">–</td>';
            const p = oncekiYil(a), sec = !yil ? a === ay : aylar.includes(a);
            return `<td class="${sec ? 'secili' : ''}"${tamT(v(a))}>${veriAylari().includes(p) ? dgUst(v(a), v(p)) : ''}${B.f(v(a))}</td>`;
          }).join('')}</tr>`).join('');
          const ekSecim = `<label class="pn-secim"><span class="et">Satır</span><select data-g="ys" aria-label="Gösterilen tutar">${secenek.map((x) => `<option value="${u.esc(x.ad)}"${x === s ? ' selected' : ''}>${u.esc(x.tip === 'alt' ? '  ' + x.ad : x.ad)}</option>`).join('')}</select></label>`;
          return {
            ekSecim,
            aciklama: `<b>${u.esc(s.ad)}</b> · ${B.b} · en yeni yıl solda · ▲▼ önceki yılın aynı ayına göre`,
            icerik: tabloHtml(`<tr><th>Ay</th>${yillar.map((y) => `<th>${y}<small>${yilAraligi(y, son)}</small></th>`).join('')}</tr><tr class="yil-top"><th>Yıl toplamı</th>${yillar.map((y) => `<td${tamT(yt(y))}>${B.f(yt(y))}<small>${yilAylari(y, son).length} ay</small></td>`).join('')}</tr>`, govde, 'pn-yillar'),
            model: () => ({
              ust, baslik: `${T.baslik} · yıllar yan yana`, alt: `${s.ad} · ${B.b}, KDV dahil · ▲▼ önceki yılın aynı ayına göre`,
              bolumler: [{ kolonlar: [{ ad: 'Ay' }].concat(yillar.map((y) => ({ ad: `${y} (${B.b})` }))),
                satirlar: [{ tip: 'grup', h: ['Yıl toplamı'].concat(yillar.map((y) => B.f(yt(y)))) }].concat(mx.map((r) => ({ h: [u.AYLAR[r.m - 1]].concat(r.hc.map((a) => (!a ? { y: '–', soluk: true } : Object.assign({ y: B.f(v(a)), vurgu: !yil && a === ay }, veriAylari().includes(oncekiYil(a)) ? GT.paylas.degisim(v(a), v(oncekiYil(a))) : {})))) }))) }],
              dosya: `${tur}-yillar-${ay}`,
            }),
          };
        }
      },
    });
  }

  // =====================================================================
  //  Üst bölüm: tek çerçevede ödenecek toplam ve altında 18 / 25 ödeme günleri + LNG/CNG; sağ üstte hızlı bilgi
  // =====================================================================
  /** Sağ üstte "Hızlı bilgi": güncel gaz birim fiyatı (Konut, serbest tüketici) ve uygulanan TÜFE; tıklanınca ayrıntı açılır */
  function hizliBilgi(ay, yil, aylar) {
    const H = GT.h, son = yil ? aylar[aylar.length - 1] : ay;
    const kisa = (a) => `${ay3(a)} ${a.slice(0, 4)}`;
    const fiyatlar = GT.grafik.anaKademeler().map((k) => {
      const f = GT.grafik.fiyatOzet(k.id, son);
      const dg = f.onc === null ? '' : degisim(f.v, f.onc);
      const not = f.hepAyni ? 'dönem boyunca değişmedi' : `son değişim ${kisa(f.beri)} ${dg}`;
      return `<button type="button" class="hb-oge" data-hb="fiyat" title="Bütün kademelerin aylara göre fiyatları"><span class="hb-ad">${u.esc(k.ad)}${k.alt ? `<small>${u.esc(k.alt)}</small>` : ''}</span><span class="hb-deger">${f.v === null ? '–' : u.fmt(f.v, 4)}</span><span class="hb-not">${not}</span><span class="hb-ok" aria-hidden="true">›</span></button>`;
    }).join('');
    const uyg = H.tufeUygulanan(son), kaynak = H.tufeKaynakAy(son);
    const a0 = GT.S.ana.ayarlar || {}, gec = a0.tufeGecikme === undefined ? 2 : a0.tufeGecikme;
    return `<aside class="hizli-bilgi" aria-label="Hızlı bilgi">
      <div class="hb-bas">Hızlı bilgi <span>${u.esc(u.ayAd(son))}</span></div>
      <div class="hb-kutu fiyat"><div class="hb-grup">Gaz birim fiyatı <small>TL/Sm3 · ÖTV hariç</small></div>${fiyatlar}</div>
      <div class="hb-kutu"><div class="hb-grup">TÜFE <small>hizmet bedeline uygulanan</small></div>
      <button type="button" class="hb-oge tufe" data-hb="tufe" title="TÜFE: uygulanan oran, aylık değişimler ve endeksler"><span class="hb-ad">${u.esc(u.AYLAR[+son.slice(5) - 1])} hizmet bedeline<small>${u.esc(u.ayAd(kaynak))} TÜFE · n-${gec}</small></span><span class="hb-deger">${uyg === null ? 'girilmedi' : u.fmtYuzde(uyg, 2)}</span><span class="hb-not">${uyg === null ? 'TÜFE sayfasından girin' : `hizmet çarpanı × ${u.fmt(1 + uyg, 4)}`}</span><span class="hb-ok" aria-hidden="true">›</span></button></div>
      <div class="hb-ipucu">ayrıntı için tıklayın</div></aside>`;
  }

  /** Ödeme planı: 18 / 25 taksitleri (gelecekteki ilk ödeme günü "siradaki", kırmızı; ana sayfada işaretleme yok) ve LNG/CNG */
  function odemePlani(ay, yil, tkTutar, cng) {
    const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
    let siradakiVar = false;
    const plan = GT.h.taksitler(ay).map((x, i) => {
      let sinif = '';
      if (!yil && !siradakiVar && x.tarih >= bugun && tkTutar[i]) { sinif = 'siradaki'; siradakiVar = true; }
      const tarih = yil ? `Her ayın ${x.gun}'i` : `${x.tarih.getDate()} ${u.AYLAR[x.tarih.getMonth()]}`;
      return { sinif, tarih, oran: `%${Math.round(x.oran * 100)}`, alt: yil ? 'Botaş' : `${u.gunAd(x.tarih).toLocaleLowerCase('tr')} · Botaş`, tutar: tkTutar[i] || 0, tamTarih: yil ? tarih : `${tarih} ${x.tarih.getFullYear()}` };
    });
    plan.push({ sinif: 'lng', tarih: 'LNG / CNG', oran: '', alt: 'tedarikçi ödemeleri', tutar: cng, tamTarih: 'LNG / CNG' });
    return plan;
  }

  // =====================================================================
  //  Ödenecek toplam penceresi: v19'daki ay şeridi pencerenin içinde (kullanıcı istedi). "‹ Önceki ay" her tıklamada bir ay
  //  ekler (sağa doğru küçülerek); "Yılın tamamı" aylar alt alta + toplam; "Önceki yıllar" yıllar yan yana. Altta ödeme planı.
  // =====================================================================
  const SERIT_ANAHTAR = 'gt.panelSerit', YIL_GIZLI = 'gt.panelYilGizli';
  const listeOku = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.map(String) : []; } catch (e) { return []; } };
  const listeYaz = (k, l) => localStorage.setItem(k, JSON.stringify(l));
  /** { n: şeritteki önceki ay sayısı, yil: "Yılın tamamı" açık mı, yillar: "Önceki yıllar" açık mı }; saklanan: ay sayısı, 'yil' ya da 'yillar' */
  const seritDurum = () => {
    const v = localStorage.getItem(SERIT_ANAHTAR) || '0';
    if (v === 'yillar' || /^yil:\d{4}$/.test(v)) return { n: 0, yil: false, yillar: true };
    if (v === 'yil') return { n: 0, yil: true, yillar: false };
    const n = parseInt(v, 10);
    return { n: n > 0 ? n : 0, yil: false, yillar: false };
  };
  const seritYaz = (v) => localStorage.setItem(SERIT_ANAHTAR, String(v));
  /** "Önceki yıllar"da gösterilen yıllar: kapatılanlar dışındakiler (hepsi kapatılamaz; yeni yıl kendiliğinden gelir) */
  const seciliYillar = (ay) => { const tum = yilListesi(ay), giz = listeOku(YIL_GIZLI); const l = tum.filter((y) => !giz.includes(y)); return l.length ? l : tum; };
  /** "Yılın tamamı": seçili aydan Ocak'a kadar (Ocak'ta son 12 ay) */
  const yilTamamiN = (ay) => { const n = +ay.slice(5) - 1; return n > 0 ? n : 11; };
  /** Şeritteki aylar: seçili ay ve geriye doğru eklenenler (en yakın başta); yıl görünümünde o yılın ayları */
  function seritAylari(ay, yil, aylar) {
    if (yil) return aylar.slice().reverse();
    const sd = seritDurum();
    const n = sd.yillar ? 0 : sd.yil ? yilTamamiN(ay) : sd.n;
    const veri = veriAylari(), l = [ay];
    for (let i = 1; i <= n; i++) { const a = u.ayKaydir(ay, -i); if (!veri.includes(a)) break; l.push(a); }
    return l;
  }
  /** Şerit penceresinin içeriği (html) ve paylaşım modeli; tutarlar milyon ve tam birlikte (000 kabın sınıfıyla) */
  function seritIcerik(ay, yil, aylar, tamOn) {
    const h = GT.h, B = IKI, veri = veriAylari();
    const onb = new Map();
    const T = (a) => { if (!onb.has(a)) onb.set(a, donemToplam([a])); return onb.get(a); };
    const sl = seritAylari(ay, yil, aylar), sd = seritDurum();
    const tamAktif = !yil && sd.yil;
    const tyl = yilListesi(ay);
    const yillarAktif = !yil && sd.yillar && tyl.length > 1;
    const dikey = !!yil || tamAktif;
    const sy = yillarAktif ? seciliYillar(ay) : [];
    const geriVar = !yil && !tamAktif && !yillarAktif && veri.includes(u.ayKaydir(ay, -sl.length));
    // yatay: seçili ay ve önceki aylar, sağa doğru küçülerek; üstünde önceki aya göre ▲▼
    const ogeler = sl.map((a, i) => {
      const v = T(a).toplam, p = u.ayKaydir(a, -1);
      const o = veri.includes(p) ? T(p).toplam : null;
      const f = Math.max(0.5, Math.pow(0.9, i));
      const yilYaz = i === 0 || sl[i - 1].slice(0, 4) !== a.slice(0, 4);
      const ad = u.AYLAR[+a.slice(5) - 1] + (yilYaz ? ' ' + a.slice(0, 4) : '');
      const dg = o === null ? '' : degisim(v, o).replace(/([▲▼]) %/, '$1%');
      return `<div class="serit-ay${i === 0 ? ' secili' : ''}" data-ay="${a}" style="--o:${f.toFixed(3)}" title="${u.esc(u.ayAd(a))}: ${tl(v)} TL · Botaş ${tl(T(a).botas)} · LNG/CNG ${tl(T(a).cng)}"><span class="sa-d">${dg}</span><span class="sa-ad">${u.esc(ad)}</span><span class="sa-t">${B.f(v)}</span></div>`;
    }).join('');
    // dikey: aylar alt alta (en yakın ay üstte), Botaş / LNG-CNG / toplam ve önceki aya göre değişim; altta toplam
    let dikeyHtml = '';
    if (dikey) {
      const top = { botas: 0, cng: 0, toplam: 0 };
      const govde = sl.map((a) => {
        const x = T(a), p = u.ayKaydir(a, -1);
        top.botas += x.botas; top.cng += x.cng; top.toplam += x.toplam;
        const sec = !yil && a === ay;
        return `<tr data-ay="${a}" class="${sec ? 'secili' : ''}"${sec ? ' title="Seçili ay"' : ''}><th>${u.esc(u.ayAd(a))}</th><td${tamT(x.botas)}>${B.f(x.botas)}</td><td${tamT(x.cng)}>${B.f(x.cng)}</td><td class="top"${tamT(x.toplam)}>${B.f(x.toplam)}</td><td class="dg">${veri.includes(p) ? degisim(x.toplam, T(p).toplam) : ''}</td></tr>`;
      }).join('');
      dikeyHtml = `<div class="serit-dikey"><table class="yil-liste"><thead><tr><th>Ay</th><th>Botaş (${B.b})</th><th>LNG / CNG (${B.b})</th><th>Toplam (${B.b})</th><th title="Önceki aya göre değişim">Değişim</th></tr></thead>
        <tbody>${govde}</tbody><tfoot><tr><th>Toplam<small>${sl.length} ay</small></th><td${tamT(top.botas)}>${B.f(top.botas)}</td><td${tamT(top.cng)}>${B.f(top.cng)}</td><td class="top"${tamT(top.toplam)}>${B.f(top.toplam)}</td><td></td></tr></tfoot></table></div>`;
    }
    // önceki yıllar: yıllar yan yana (en yeni solda), hemen altında yıl toplamı; aylar alt alta (Aralık üstte)
    const mx = yillarAktif ? yilMatrisi(sy, ay) : [];
    let yillarHtml = '';
    if (yillarAktif) {
      const govde = mx.map((r) => `<tr><th>${u.AYLAR[r.m - 1]}</th>` + r.hc.map((a) => {
        if (!a) return '<td class="bos">–</td>';
        const x = T(a), p = oncekiYil(a), sec = a === ay;
        return `<td class="${sec ? 'secili' : ''}" title="${u.esc(u.ayAd(a))}${sec ? ' · seçili ay' : ''} · toplam ${tl(x.toplam)} TL · Botaş ${tl(x.botas)} · LNG/CNG ${tl(x.cng)}">${veri.includes(p) ? dgUst(x.toplam, T(p).toplam) : ''}${B.f(x.toplam)}</td>`;
      }).join('') + '</tr>').join('');
      yillarHtml = `<div class="serit-dikey yillar-kap"><table class="yil-liste yil-yan" style="--n:${sy.length}"><thead>
        <tr><th>Ay · ${B.b}</th>${sy.map((y) => `<th data-y="${y}">${y}<small>${yilAraligi(y, ay)}</small></th>`).join('')}</tr>
        <tr class="yil-top"><th>Toplam ödeme<small>yıl toplamı</small></th>${sy.map((y) => { const l = yilAylari(y, ay), v = u.sum(l, (a) => T(a).toplam); return `<td${tamT(v)}>${B.f(v)}<small>${l.length} ay</small></td>`; }).join('')}</tr></thead>
        <tbody>${govde}</tbody></table></div>
        <div class="serit-not">Botaş + LNG/CNG ödemeleri, KDV dahil · en yeni yıl solda · ▲▼ önceki yılın aynı ayına göre · yılları seçerek ekleyip çıkarın</div>`;
    }
    // düğmeler hep aynı yerde (gerekmeyen soluk)
    const arac = yil
      ? '<span class="serit-et">aylara göre · en yakın ay üstte</span><span class="bosluk"></span>'
      : `<button type="button" class="serit-btn" data-s="geri" ${geriVar ? '' : 'disabled'} title="${tamAktif || yillarAktif ? 'Yılın tamamı / önceki yıllar açıkken kullanılmaz' : 'Bir önceki ayı şeride ekle'}">‹ Önceki ay</button>
         <button type="button" class="serit-btn ${tamAktif ? 'aktif' : ''}" data-s="yil" aria-pressed="${tamAktif}" title="${+ay.slice(5) > 1 ? 'Ocak ayına kadar tüm aylar, alt alta' : 'Son 12 ay, alt alta'}">Yılın tamamı</button>
         <button type="button" class="serit-btn ${yillarAktif ? 'aktif' : ''}" data-s="yillar" aria-pressed="${yillarAktif}" ${tyl.length > 1 ? '' : 'disabled'} title="${tyl.length > 1 ? 'Yıllar yan yana: üstte yıllar ve yıl toplamı' : 'Önceki yıl verisi yok'}">Önceki yıllar</button>
         <span class="bosluk"></span>
         <button type="button" class="serit-btn" data-s="sifir" ${sd.n || sd.yil || sd.yillar ? '' : 'disabled'} title="Önceki ayları / yılları gizle">✕ Yalnız bu ay</button>`;
    const yilCip = yillarAktif
      ? `<div class="serit-yillar" role="group" aria-label="Gösterilen yıllar"><span class="et">Yıllar</span>`
        + tyl.map((y) => { const on = sy.includes(y); return `<button type="button" class="kd-cip ${on ? 'aktif' : ''}" data-yil="${y}" aria-pressed="${on}" title="${on ? (sy.length > 1 ? 'Tablodan çıkar' : 'En az bir yıl gösterilir') : 'Tabloya ekle'}">${y} <small>${yilAraligi(y, ay)}</small></button>`; }).join('') + '</div>'
      : '';
    // ödeme planı (seçili ay ya da yıl): 18 / 25 taksitleri ve LNG/CNG
    const tkTutar = h.taksitler(ay).map((_, i) => u.sum(aylar, (a) => h.odemeBotas(a).toplam.Jtk[i] || 0));
    const t = donemToplam(aylar);
    const plan = odemePlani(ay, yil, tkTutar, t.cng);
    const kaydir = GT.S.ana.ayarlar.odemeAyKaydir === undefined ? 1 : GT.S.ana.ayarlar.odemeAyKaydir;
    const planBas = yil ? `${yil} · ${aylar.length} ay` : `${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(u.ayKaydir(ay, kaydir))}`;
    const planHtml = `<h4 class="pn-ara">Ödeme planı · ${u.esc(planBas)}</h4>`
      + tabloHtml(`<th>Ödeme</th><th class="sol">Açıklama</th><th>Tutar<small>${B.b} · KDV dahil</small></th>`,
        plan.map((p) => `<tr class="${p.sinif === 'siradaki' ? 'secili' : ''}"><th>${u.esc(p.tamTarih)}${p.oran ? ` <span class="os-oran">${p.oran}</span>` : ''}</th><td class="sol">${u.esc(p.alt)}</td><td class="top"${tamT(p.tutar)}>${B.f(p.tutar)}</td></tr>`).join('')
        + `<tr class="genel"><th>Toplam</th><td></td><td class="top"${tamT(t.toplam)}>${B.f(t.toplam)}</td></tr>`, 'pn-plan dar');
    const html = `<div class="ay-serit pn-serit"><div class="serit-arac">${arac}${tamBtn(tamOn)}</div>${yilCip}${yillarAktif ? yillarHtml : dikey ? dikeyHtml : `<div class="serit-aylar">${ogeler}</div>`}</div>${planHtml}
      <div class="pn-not">Botaş + LNG/CNG ödemeleri, KDV dahil. "‹ Önceki ay" her tıklamada bir ay ekler; ▲▼ önceki aya göre. Botaş ödenecek tutarı iki taksitte ödenir (Ayarlar'daki oranlarla).</div>`;
    // paylaş: ödeme planı + şeritteki aylar ya da yıllar; tutarlar ekrandaki gibi (milyon ya da tam)
    const model = (tamMi) => {
      const P = birimAl(tamMi);
      const bolumler = [{
        baslik: 'Ödeme planı',
        kolonlar: [{ ad: 'Ödeme' }, { ad: 'Açıklama', sol: true }, { ad: `Tutar (${P.b})` }],
        satirlar: plan.map((p) => ({ tip: p.sinif === 'siradaki' ? 'vurgu' : '', h: [`${p.tamTarih}${p.oran ? ' · ' + p.oran : ''}`, p.alt, P.f(p.tutar)] }))
          .concat([{ tip: 'toplam', h: ['Toplam', '', P.f(t.toplam)] }]),
      }];
      if (yillarAktif) {
        const yt = (y) => u.sum(yilAylari(y, ay), (a) => T(a).toplam);
        bolumler.push({
          baslik: 'Yıllar yan yana · toplam ödeme (Botaş + LNG/CNG)',
          kolonlar: [{ ad: 'Ay' }].concat(sy.map((y) => ({ ad: `${y} (${P.b})` }))),
          satirlar: [{ tip: 'grup', h: ['Yıl toplamı'].concat(sy.map((y) => P.f(yt(y)))) }]
            .concat(mx.map((r) => ({ h: [u.AYLAR[r.m - 1]].concat(r.hc.map((a) => {
              if (!a) return { y: '–', soluk: true };
              const p = oncekiYil(a);
              return Object.assign({ y: P.f(T(a).toplam), vurgu: a === ay }, veri.includes(p) ? GT.paylas.degisim(T(a).toplam, T(p).toplam) : {});
            })) }))),
        });
      } else if (sl.length > 1 || dikey) {
        bolumler.push({
          baslik: yil ? 'Aylara göre ödenecek' : tamAktif ? 'Yılın tamamı · aylara göre' : 'Önceki aylarla',
          kolonlar: [{ ad: 'Ay' }, { ad: `Botaş (${P.b})` }, { ad: `LNG / CNG (${P.b})` }, { ad: `Toplam (${P.b})` }],
          satirlar: sl.map((a) => {
            const x = T(a), p = u.ayKaydir(a, -1);
            return { tip: !yil && a === ay ? 'vurgu' : '', h: [u.ayAd(a), P.f(x.botas), P.f(x.cng), Object.assign({ y: P.f(x.toplam) }, veri.includes(p) ? GT.paylas.degisim(x.toplam, T(p).toplam) : {})] };
          }).concat(dikey ? [{ tip: 'toplam', h: [`Toplam (${sl.length} ay)`, P.f(u.sum(sl, (a) => T(a).botas)), P.f(u.sum(sl, (a) => T(a).cng)), P.f(u.sum(sl, (a) => T(a).toplam))] }] : []),
        });
      }
      return {
        ust: GT.ozet.baslik(),
        baslik: `${yil || `${u.AYLAR[+ay.slice(5) - 1]} ${ay.slice(0, 4)}`} ödemeleri`,
        alt: yil ? `${u.ayAd(aylar[0])} – ${u.ayAd(aylar[aylar.length - 1])} alışları · ${P.b}, KDV dahil · toplam ${P.f(t.toplam)} ${P.b}`
          : `${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(u.ayKaydir(ay, kaydir))} · ${P.b}, KDV dahil`,
        bolumler,
        dosya: `odeme-ozeti-${yil || ay}`,
      };
    };
    return { html, model, sy };
  }
  /** Yatay şerit genişliğe sığmazsa tümünü orantılı küçültür (çok darda yan kaydırma kalır) */
  function seritSigdir(sa) {
    let o = 1;
    sa.style.setProperty('--olc', '1');
    for (let i = 0; i < 6 && sa.scrollWidth > sa.clientWidth + 1 && o > 0.6; i++) {
      o = Math.max(0.6, o * (sa.clientWidth / sa.scrollWidth) * 0.96);
      sa.style.setProperty('--olc', o.toFixed(3));
    }
  }
  function toplamPencere(ay, yil, aylar, tamAcik) {
    const ic = u.el(`<div class="pn pn-toplam${tamAcik ? ' tam-acik' : ''}" data-tam-kap></div>`);
    const tamMi = () => ic.classList.contains('tam-acik');
    let r = null, gozler = [], sonG = 0;
    function ciz() {
      r = seritIcerik(ay, yil, aylar, tamMi());
      ic.innerHTML = r.html;
      ic.querySelector('.serit-arac').appendChild(GT.paylas.buton(() => r.model(tamMi())));
      gozler.forEach((g) => g.disconnect()); gozler = []; sonG = 0;
      if (!window.ResizeObserver) return;
      const yk = ic.querySelector('.yillar-kap');
      if (yk) { const g = new ResizeObserver(() => yk.classList.toggle('kayar', yk.scrollWidth > yk.clientWidth + 1)); g.observe(yk); gozler.push(g); }
      const sa = ic.querySelector('.serit-aylar');
      if (sa) { const g = new ResizeObserver((e) => { const w = Math.round(e[0].contentRect.width); if (w && w !== sonG) { sonG = w; seritSigdir(sa); } }); g.observe(ic); gozler.push(g); }
    }
    ic.addEventListener('click', (e) => {
      if (tamCevir(e)) { const sa = ic.querySelector('.serit-aylar'); if (sa) requestAnimationFrame(() => seritSigdir(sa)); return; }
      // yıl düğmesi: tabloya ekle / çıkar (en az bir yıl kalır); eklenen yılın sütunu görünür olsun diye yana kaydırılır
      const yb = e.target.closest('[data-yil]');
      if (yb) {
        const y = yb.dataset.yil, ekle = !r.sy.includes(y), giz = listeOku(YIL_GIZLI);
        if (!ekle && r.sy.length <= 1) return;
        listeYaz(YIL_GIZLI, ekle ? giz.filter((x) => x !== y) : giz.concat(y));
        ciz();
        const kap = ic.querySelector('.yillar-kap'), th = ic.querySelector(`.yil-yan th[data-y="${y}"]`);
        if (ekle && kap && th) kap.scrollLeft = Math.max(0, th.offsetLeft - kap.querySelector('th').offsetWidth);
        return;
      }
      const b = e.target.closest('[data-s]');
      if (!b || b.disabled) return;
      const sd = seritDurum(), n = ic.querySelectorAll('.serit-ay').length;
      if (b.dataset.s === 'geri') seritYaz(Math.max(1, n));
      else if (b.dataset.s === 'yil') seritYaz(sd.yil ? 0 : 'yil');
      else if (b.dataset.s === 'yillar') seritYaz(sd.yillar ? 0 : 'yillar');
      else if (b.dataset.s === 'sifir') seritYaz(0);
      ciz();
    });
    ciz();
    return u.modal({ baslik: 'Ödenecek toplam', icerik: ic, genis: true, butonlar: [{ yazi: 'Ödemeler sayfası →', deger: 'git' }, { yazi: 'Kapat', tip: 'ana', deger: null }] })
      .then((v) => { gozler.forEach((g) => g.disconnect()); if (v === 'git') GT.app.git('odemeler'); });
  }

  function ustBolum(ay, yil, aylar) {
    const h = GT.h, B = IKI;
    const t = donemToplam(aylar);
    const tk = h.taksitler(ay);
    const tkTutar = tk.map((_, i) => u.sum(aylar, (a) => h.odemeBotas(a).toplam.Jtk[i] || 0));
    const kaydir = GT.S.ana.ayarlar.odemeAyKaydir === undefined ? 1 : GT.S.ana.ayarlar.odemeAyKaydir;
    const veri = veriAylari();
    let not;
    if (yil) {
      const aylik = aylar.map((a) => ({ a, v: donemToplam([a]).toplam }));
      const enY = aylik.reduce((m, x) => (x.v > m.v ? x : m), aylik[0]);
      const enD = aylik.reduce((m, x) => (x.v < m.v ? x : m), aylik[0]);
      not = `${u.ayAd(aylar[0])} – ${u.ayAd(aylar[aylar.length - 1])} alışları · aylık ortalama <b>${B.f(t.toplam / aylar.length)}</b> ${B.b}<br>en yüksek ${u.ayAd(enY.a)} <b>${B.f(enY.v)}</b> · en düşük ${u.ayAd(enD.a)} <b>${B.f(enD.v)}</b>`;
    } else {
      const onc = u.ayKaydir(ay, -1);
      const o = veri.includes(onc) ? donemToplam([onc]).toplam : null;
      not = `${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(u.ayKaydir(ay, kaydir))}` + (o === null ? '' : ` · ${u.AYLAR[+onc.slice(5) - 1]} ayına göre ${degisim(t.toplam, o)}`);
    }
    const baslik = yil ? u.esc(yil) : `${u.esc(u.AYLAR[+ay.slice(5) - 1])} ${ay.slice(0, 4)}`;
    // 18 / 25 yazısı küçük ve silik: "18 Aralık %70" (kullanıcı istedi); tutar belirgin kalır
    const plan = odemePlani(ay, yil, tkTutar, t.cng);
    const sec = u.el(`<section class="ana-ust">
      <div class="odeme-cerceve" role="button" tabindex="0" aria-label="Ödenecek toplam: önceki aylar ve yıllar" data-tam-kap>
        <div class="oc-bas"><span class="ust-et">${yil ? `Ödenecek toplam · ${aylar.length} ay` : 'Ödenecek toplam'}</span><span class="oc-arac">${tamBtn()}</span></div>
        <h1 class="hero-ay">${baslik}</h1>
        <div class="hero-tutar"${tamT(t.toplam)}>${B.f(t.toplam)} <small>${B.b}</small></div>
        <div class="hero-not">${not}</div>
        <div class="oc-taksit">${plan.map((p) => `<div class="os ${p.sinif}"><div class="os-tarih">${u.esc(p.tarih)}${p.oran ? ` <span class="os-oran">${p.oran}</span>` : ''}</div><div class="os-tutar"${tamT(p.tutar)}>${B.f(p.tutar)} <small>${B.b}</small></div><div class="os-alt">${u.esc(p.alt)}</div></div>`).join('')}</div>
        <div class="oc-ipucu">önceki aylar, yılın tamamı ve önceki yıllar · paylaş ›</div>
      </div>${hizliBilgi(ay, yil, aylar)}</section>`);
    const cer = sec.querySelector('.odeme-cerceve');
    const ac = () => toplamPencere(ay, yil, aylar, cer.classList.contains('tam-acik'));
    cer.addEventListener('click', (e) => { if (tamCevir(e)) return; ac(); });
    cer.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === cer) { e.preventDefault(); ac(); } });
    // hızlı bilgi: gaz birim fiyatı → kademeler × bütün aylar; TÜFE → TÜFE kutucuğuyla aynı pencere
    sec.querySelector('.hizli-bilgi').addEventListener('click', (e) => {
      const b = e.target.closest('[data-hb]');
      if (!b) return;
      const son = yil ? aylar[aylar.length - 1] : ay;
      if (b.dataset.hb === 'tufe') GT.grafik.tufeDetay(son, yil); else GT.grafik.fiyatDetay(son);
    });
    return sec;
  }

  // =====================================================================
  //  Bölüm 1 kutucukları
  // =====================================================================
  function botasKutu(ay, yil, aylar) {
    const B = IKI, son = aylar[aylar.length - 1];
    const yapi = sirketYapi(son);
    const govde = `<table class="ku-tablo"><tbody>${yapi.map((g) => { const v = botasOdeme(aylar, g.sirketler).J; return `<tr><th>${u.esc(g.ad)}<small>${g.sirketler.length} şirket</small></th><td${tamT(v)}>${B.f(v)}</td></tr>`; }).join('')}
      <tr class="genel"><th>Toplam</th><td${tamT(botasOdeme(aylar, null).J)}>${B.f(botasOdeme(aylar, null).J)}</td></tr></tbody></table>`;
    return kutu({ sinif: 'k-botas', baslik: 'Botaş ödemeleri', alt: `${donemYazi(ay, yil)} · ${B.b} · KDV dahil`, govde, tam: true, ipucu: 'şirketler (il) · 18 / 25 · paylaş ›', ac: (t) => odemePencere('botas', ay, yil, aylar, t) });
  }
  function cngKutu(ay, yil, aylar) {
    const B = IKI, l = tedarikciVerisi(aylar), top = u.sum(l, (x) => x.toplam);
    const ilk = l.slice(0, KUTU_SATIR), kalan = l.slice(KUTU_SATIR);
    // tedarikçi adları belirgin (kullanıcı istedi), yanında gaz türü
    let govde = ilk.map((x) => `<tr class="ted"><th>${u.esc(x.ted)}${tedGaz(x.ted) ? `<small>${u.esc(tedGaz(x.ted))}</small>` : ''}</th><td${tamT(x.toplam)}>${B.f(x.toplam)}</td></tr>`).join('');
    if (kalan.length) { const v = u.sum(kalan, (x) => x.toplam); govde += `<tr class="diger"><th>Diğer ${kalan.length} tedarikçi</th><td${tamT(v)}>${B.f(v)}</td></tr>`; }
    govde = l.length ? `<table class="ku-tablo"><tbody>${govde}<tr class="genel"><th>Toplam</th><td${tamT(top)}>${B.f(top)}</td></tr></tbody></table>`
      : '<div class="ku-bos">Bu dönemde LNG/CNG alışı yok</div>';
    return kutu({ sinif: 'k-cng', baslik: 'LNG / CNG ödemeleri', alt: `tedarikçi bazında · ${donemYazi(ay, yil)} · ${B.b}`, govde, tam: true, ac: (t) => odemePencere('cng', ay, yil, aylar, t) });
  }

  // ---- Ortalama maliyet: 1 Sm3 gaz kaça geldi (dönem faturası KDV dahil ÷ Sm3), Botaş ve LNG/CNG şirket bazında ----
  function malAyHesap(a) {
    const h = GT.h, m = new Map();
    for (const s of h.sirketler()) { const d = h.botasDonem(a, s.ad); m.set(s.ad, { bT: d.kdvli, bS: d.sm3, cT: 0, cS: 0 }); }
    for (const r of h.cngAy(a)) {
      if (r.revize) continue;
      const k = r.lok.sirket || '';
      if (!m.has(k)) m.set(k, { bT: 0, bS: 0, cT: 0, cS: 0 });
      const x = m.get(k); x.cT += r.V; x.cS += r.T;
    }
    return m;
  }
  /** Maliyet hesaplayıcı (çizim boyunca ay sonuçlarını saklar): (aylar, şirketler | null) → { botas, cng, genel, sm3, tutar } */
  function malHesapci() {
    const c = new Map();
    const ham = (a) => { if (!c.has(a)) c.set(a, malAyHesap(a)); return c.get(a); };
    return (aylar, sirketler) => {
      const t = { bT: 0, bS: 0, cT: 0, cS: 0 };
      for (const a of aylar) for (const [k, x] of ham(a)) if (!sirketler || sirketler.includes(k)) { t.bT += x.bT; t.bS += x.bS; t.cT += x.cT; t.cS += x.cS; }
      const b = (T, S) => (S > 0 ? T / S : null);
      return { botas: b(t.bT, t.bS), cng: b(t.cT, t.cS), genel: b(t.bT + t.cT, t.bS + t.cS), sm3: t.bS + t.cS, tutar: t.bT + t.cT };
    };
  }
  const MAL = [['botas', 'Botaş'], ['cng', 'LNG / CNG'], ['genel', 'Ortalama']];
  const mf = (v) => (ok(v) ? u.fmt(v, 2) : '–');
  /** Karşılaştırılan dönem: ay görünümünde bir önceki ay, yıl görünümünde önceki yılın aynı ayları */
  const oncekiDonem = (ay, yil, aylar) => { const l = yil ? aylar.map(oncekiYil) : [u.ayKaydir(ay, -1)]; return veriVar(l) ? l : null; };
  function maliyetKutu(ay, yil, aylar) {
    const M = malHesapci(), yapi = sirketYapi(aylar[aylar.length - 1]), op = oncekiDonem(ay, yil, aylar);
    const satir = (ad, sl, sinif) => {
      const x = M(aylar, sl), o = op ? M(op, sl) : null;
      return `<tr class="${sinif}"><th>${u.esc(ad)}</th>${MAL.map(([id]) => `<td>${o ? dgUst(x[id], o[id]) : ''}${mf(x[id])}</td>`).join('')}</tr>`;
    };
    const govde = `<table class="ku-tablo ku-mal"><thead><tr><th>TL/Sm3</th><th>Botaş</th><th>LNG/CNG</th><th>Ort.</th></tr></thead><tbody>${yapi.map((g) => satir(g.ad, g.sirketler, '')).join('')}${satir('Toplam', null, 'genel')}</tbody></table>`;
    return kutu({ sinif: 'k-maliyet', baslik: 'Ortalama maliyet', alt: `1 Sm3 gaz · Botaş ve LNG/CNG · KDV dahil · ▲▼ ${yil ? 'önceki yıla' : 'önceki aya'} göre`, govde, ac: () => maliyetPencere(ay, yil, aylar) });
  }
  function maliyetPencere(ay, yil, aylar, tamAcik) {
    const son = aylar[aylar.length - 1], yapi = sirketYapi(son), yillar = yilListesi(son);
    const oncekiAy = yil ? null : [u.ayKaydir(ay, -1)], gecen = aylar.map(oncekiYil);
    const NOT = 'Ortalama maliyet = dönem faturası (KDV dahil) ÷ alınan Sm3; önceki ayların fiyat farkı (revize) hariç. Botaş tutarı taşıma bedelini de içerir; LNG/CNG lokasyonları bağlı oldukları dağıtım şirketine (ile) yazılır.';
    return pencere({
      id: 'maliyet', baslik: 'Ortalama maliyet · TL/Sm3', vars: { g: 'sirket', kars: 'onceki', sec: 'T', olcu: 'genel' }, birimVar: true, tamAcik,
      ciz(D, B) {
        const M = malHesapci();
        if (!['sirket', 'aylar', 'yillar'].includes(D.g) || (D.g === 'yillar' && yillar.length < 2)) D.g = 'sirket';
        if (!secGecerli(D.sec, yapi)) D.sec = 'T';
        if (!MAL.some(([id]) => id === D.olcu)) D.olcu = 'genel';
        const karslar = [
          { v: 'onceki', y: 'Önceki ay ile', kapali: !veriVar(oncekiAy), ipucu: yil ? 'Yıl görünümünde kullanılmaz' : '' },
          { v: 'gecen', y: yil ? 'Önceki yıl ile' : 'Geçen yılın aynı ayı', kapali: !veriVar(gecen), ipucu: veriVar(gecen) ? '' : `${donemAdi(gecen)} verisi yok` },
        ];
        if (!karslar.some((k) => k.v === D.kars && !k.kapali)) D.kars = (karslar.find((k) => !k.kapali) || { v: 'onceki' }).v;
        const A = (karslar.find((k) => k.v === D.kars && !k.kapali) && (D.kars === 'onceki' ? oncekiAy : gecen)) || null;
        const ust = GT.ozet.baslik();
        const gruplar = [{ ad: 'Görünüm', anahtar: 'g', l: [{ v: 'sirket', y: 'Şirketler' }, { v: 'aylar', y: yil ? 'Aylar' : 'Son 12 ay' }, { v: 'yillar', y: 'Yıllar yan yana', kapali: yillar.length < 2 }] }];
        if (D.g === 'sirket') {
          gruplar.push({ ad: 'Karşılaştır', anahtar: 'kars', l: karslar });
          const satirlar = [];
          for (const g of yapi) {
            satirlar.push({ ad: g.ad, alt: `${g.sirketler.length} şirket`, tip: 'grup', sl: g.sirketler });
            for (const s of g.sirketler) satirlar.push({ ad: s, tip: 'alt', nokta: u.sirketRenk(s), sl: [s] });
          }
          satirlar.push({ ad: 'Toplam', tip: 'genel', sl: null });
          const govde = satirlar.map((s) => {
            const x = M(aylar, s.sl), o = A ? M(A, s.sl) : null;
            return `<tr class="${satirSinif(s.tip)}"><th>${satirAd(s)}</th>${MAL.map(([id]) => `<td class="${id === 'genel' ? 'top' : ''}">${o ? dgUst(x[id], o[id]) : ''}${mf(x[id])}</td>`).join('')}<td>${B.m(x.sm3)}</td><td${tamT(x.tutar)}>${B.f(x.tutar)}</td></tr>`;
          }).join('');
          return {
            gruplar,
            aciklama: `<b>${u.esc(donemYazi(ay, yil))}</b> · TL/Sm3 · KDV dahil${A ? ` · ▲▼ ${u.esc(donemAdi(A))} ile` : ''}`,
            icerik: tabloHtml(`<th>Şirket</th><th>Botaş<small>TL/Sm3</small></th><th>LNG / CNG<small>TL/Sm3</small></th><th>Ortalama<small>TL/Sm3</small></th><th>Alış<small>${B.mb}</small></th><th>Dönem faturası<small>${B.b}</small></th>`, govde, 'pn-mal'),
            not: NOT,
            model: () => ({
              ust, baslik: `Ortalama maliyet · şirketler · ${donemYazi(ay, yil)}`, alt: `TL/Sm3, KDV dahil${A ? ` · ▲▼ ${donemAdi(A)} ile` : ''}`,
              bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: 'Botaş' }, { ad: 'LNG / CNG' }, { ad: 'Ortalama' }, { ad: `Alış (${B.mb})` }, { ad: `Dönem faturası (${B.b})` }],
                satirlar: satirlar.map((s) => { const x = M(aylar, s.sl), o = A ? M(A, s.sl) : null; return { tip: modelTip(s.tip), h: [modelAd(s)].concat(MAL.map(([id]) => Object.assign({ y: mf(x[id]) }, o ? GT.paylas.degisim(x[id], o[id]) : {}))).concat([B.m(x.sm3), B.f(x.tutar)]) }; }) }],
              dosya: `ortalama-maliyet-sirketler-${yil || ay}`,
            }),
          };
        }
        const sl = secSirketler(D.sec, yapi);
        if (D.g === 'aylar') {
          const al = aySerisi(ay, yil, aylar), veri = veriAylari();
          const govde = al.map((a) => {
            const x = M([a], sl), p = u.ayKaydir(a, -1), o = veri.includes(p) ? M([p], sl) : null;
            return `<tr class="${!yil && a === ay ? 'secili' : ''}"><th>${u.esc(u.ayAd(a))}</th>${MAL.map(([id]) => `<td class="${id === 'genel' ? 'top' : ''}">${o ? dgUst(x[id], o[id]) : ''}${mf(x[id])}</td>`).join('')}<td>${B.m(x.sm3)}</td><td${tamT(x.tutar)}>${B.f(x.tutar)}</td></tr>`;
          }).join('');
          const t = M(al, sl);
          return {
            gruplar, ekSecim: sirketSecimi(D.sec, yapi),
            aciklama: `<b>${u.esc(secAd(D.sec))}</b> · TL/Sm3 · en yakın ay üstte · ▲▼ önceki aya göre`,
            icerik: tabloHtml(`<th>Ay</th><th>Botaş<small>TL/Sm3</small></th><th>LNG / CNG<small>TL/Sm3</small></th><th>Ortalama<small>TL/Sm3</small></th><th>Alış<small>${B.mb}</small></th><th>Dönem faturası<small>${B.b}</small></th>`, govde, 'pn-mal',
              `<tr class="genel"><th>Dönem ortalaması<small>${al.length} ay</small></th>${MAL.map(([id]) => `<td>${mf(t[id])}</td>`).join('')}<td>${B.m(t.sm3)}</td><td>${B.f(t.tutar)}</td></tr>`),
            not: NOT,
            model: () => ({
              ust, baslik: `Ortalama maliyet · ${secAd(D.sec)} · aylar`, alt: 'TL/Sm3, KDV dahil · ▲▼ önceki aya göre',
              bolumler: [{ kolonlar: [{ ad: 'Ay' }, { ad: 'Botaş' }, { ad: 'LNG / CNG' }, { ad: 'Ortalama' }, { ad: `Alış (${B.mb})` }, { ad: `Dönem faturası (${B.b})` }],
                satirlar: al.map((a) => { const x = M([a], sl), p = u.ayKaydir(a, -1), o = veri.includes(p) ? M([p], sl) : null; return { tip: !yil && a === ay ? 'vurgu' : '', h: [u.ayAd(a)].concat(MAL.map(([id]) => Object.assign({ y: mf(x[id]) }, o ? GT.paylas.degisim(x[id], o[id]) : {}))).concat([B.m(x.sm3), B.f(x.tutar)]) }; })
                  .concat([{ tip: 'toplam', h: [`Dönem ortalaması (${al.length} ay)`].concat(MAL.map(([id]) => mf(t[id]))).concat([B.m(t.sm3), B.f(t.tutar)]) }]) }],
              dosya: `ortalama-maliyet-aylar-${yil || ay}`,
            }),
          };
        }
        // yıllar yan yana
        gruplar.push({ ad: 'Ölçü', anahtar: 'olcu', l: MAL.map(([v, y]) => ({ v, y })) });
        const olcuAd = MAL.find(([id]) => id === D.olcu)[1];
        const mx = yilMatrisi(yillar, son), v = (a) => M([a], sl)[D.olcu];
        const yo = (y) => M(yilAylari(y, son), sl)[D.olcu];
        const govde = mx.map((r) => `<tr><th>${u.AYLAR[r.m - 1]}</th>${r.hc.map((a) => (!a ? '<td class="bos">–</td>' : `<td class="${!yil && a === ay ? 'secili' : ''}">${veriAylari().includes(oncekiYil(a)) ? dgUst(v(a), v(oncekiYil(a))) : ''}${mf(v(a))}</td>`)).join('')}</tr>`).join('');
        return {
          gruplar, ekSecim: sirketSecimi(D.sec, yapi),
          aciklama: `<b>${u.esc(secAd(D.sec))}</b> · ${olcuAd} TL/Sm3 · en yeni yıl solda · ▲▼ önceki yılın aynı ayına göre`,
          icerik: tabloHtml(`<tr><th>Ay</th>${yillar.map((y) => `<th>${y}<small>${yilAraligi(y, son)}</small></th>`).join('')}</tr><tr class="yil-top"><th>Yıl ortalaması</th>${yillar.map((y) => `<td>${mf(yo(y))}</td>`).join('')}</tr>`, govde, 'pn-yillar'),
          not: NOT,
          model: () => ({
            ust, baslik: `Ortalama maliyet · ${secAd(D.sec)} · yıllar`, alt: `${olcuAd} · TL/Sm3, KDV dahil · ▲▼ önceki yılın aynı ayına göre`,
            bolumler: [{ kolonlar: [{ ad: 'Ay' }].concat(yillar.map((y) => ({ ad: y }))),
              satirlar: [{ tip: 'grup', h: ['Yıl ortalaması'].concat(yillar.map((y) => mf(yo(y)))) }].concat(mx.map((r) => ({ h: [u.AYLAR[r.m - 1]].concat(r.hc.map((a) => (!a ? { y: '–', soluk: true } : Object.assign({ y: mf(v(a)), vurgu: !yil && a === ay }, veriAylari().includes(oncekiYil(a)) ? GT.paylas.degisim(v(a), v(oncekiYil(a))) : {})))) }))) }],
            dosya: `ortalama-maliyet-yillar-${ay}`,
          }),
        };
      },
    });
  }

  // ---- Kademelere göre Botaş alışı: kapsam (hangi şirketler) ve tutarın ödenecekle bağı açıkça yazılır ----
  function kademeVerisi(aylar, sirketler) {
    const h = GT.h, m = new Map();
    let tasima = 0;
    for (const a of aylar) for (const s of h.sirketler()) {
      if (sirketler && !sirketler.includes(s.ad)) continue;
      for (const r of h.botasDonem(a, s.ad).satirlar) {
        if (r.tip === 'Taşıma') { tasima += r.kdvli; continue; }
        if (!r.sm3 && !r.kdvli) continue;
        const x = m.get(r.kat) || { kat: r.kat, tip: r.tip, sm3: 0, matrah: 0, kdvli: 0 };
        x.sm3 += r.sm3; x.matrah += r.matrah; x.kdvli += r.kdvli;
        m.set(r.kat, x);
      }
    }
    const l = Array.from(m.values()).sort((a, b) => b.sm3 - a.sm3);
    const sm3 = u.sum(l, (x) => x.sm3);
    l.forEach((x) => { x.pay = sm3 ? x.sm3 / sm3 : 0; });
    return { l, sm3, matrah: u.sum(l, (x) => x.matrah), kdvli: u.sum(l, (x) => x.kdvli), tasima };
  }
  const kAd = (kat) => GT.grafik.kademeAd(kat);
  const serbestNot = (kat) => (/^kademe\s*1$/i.test(kat) ? '<small>serbest tüketici</small>' : '');
  function kademeKutu(ay, yil, aylar) {
    const B = IKI, v = kademeVerisi(aylar, null), ilk = v.l.slice(0, KUTU_SATIR), kalan = v.l.slice(KUTU_SATIR);
    let govde = ilk.map((x) => `<tr><th>${u.esc(kAd(x.kat))}</th><td>${B.m(x.sm3)}</td><td class="ku-pay">${yuzde(x.pay)}${payBar(x.pay)}</td></tr>`).join('');
    if (kalan.length) { const s = u.sum(kalan, (x) => x.sm3); govde += `<tr class="diger"><th>Diğer ${kalan.length} kademe</th><td>${B.m(s)}</td><td class="ku-pay">${yuzde(v.sm3 ? s / v.sm3 : 0)}${payBar(v.sm3 ? s / v.sm3 : 0)}</td></tr>`; }
    govde = v.l.length ? `<table class="ku-tablo"><tbody>${govde}<tr class="genel"><th>Toplam</th><td>${B.m(v.sm3)}</td><td class="ku-pay">%100</td></tr></tbody></table>` : '<div class="ku-bos">Bu dönemde Botaş alışı yok</div>';
    return kutu({ sinif: 'k-kademe', baslik: 'Kademelere göre alış', alt: `Botaş · ${h12(aylar)} şirket · ${donemYazi(ay, yil)} · ${B.mb}`, govde, tam: true, ac: (t) => kademePencere(ay, yil, aylar, t) });
  }
  const h12 = () => GT.h.sirketler().length;
  function kademePencere(ay, yil, aylar, tamAcik) {
    const son = aylar[aylar.length - 1], yapi = sirketYapi(son);
    const oncekiAy = yil ? null : [u.ayKaydir(ay, -1)], gecen = aylar.map(oncekiYil);
    return pencere({
      id: 'kademe', baslik: 'Kademelere göre Botaş alışı', vars: { g: 'kademe', sec: 'T', kars: 'yok' }, tamAcik,
      git: { yazi: 'Botaş Alışları →', f: () => GT.app.git('botas') },
      ciz(D, B) {
        if (!['kademe', 'bolge'].includes(D.g)) D.g = 'kademe';
        if (!secGecerli(D.sec, yapi)) D.sec = 'T';
        const karslar = [{ v: 'yok', y: 'Yok' }, { v: 'onceki', y: 'Önceki ay ile', kapali: !veriVar(oncekiAy) }, { v: 'gecen', y: yil ? 'Önceki yıl ile' : 'Geçen yılın aynı ayı', kapali: !veriVar(gecen), ipucu: veriVar(gecen) ? '' : `${donemAdi(gecen)} verisi yok` }];
        if (!karslar.some((k) => k.v === D.kars && !k.kapali)) D.kars = 'yok';
        const A = D.kars === 'onceki' ? oncekiAy : D.kars === 'gecen' ? gecen : null;
        const sl = D.g === 'kademe' ? secSirketler(D.sec, yapi) : null;
        const ust = GT.ozet.baslik(), donem = donemYazi(ay, yil);
        // kapsam ve mutabakat: kademe toplamı = Botaş dönem faturası; + fiyat farkı = ödenecek
        const v = kademeVerisi(aylar, sl);
        const ob = aylar.map((a) => GT.h.odemeBotas(a));
        const secS = (s) => !sl || sl.includes(s.sirket);
        const Btop = u.sum(ob, (o) => u.sum(o.satirlar.filter(secS), (s) => s.B)), Gtop = u.sum(ob, (o) => u.sum(o.satirlar.filter(secS), (s) => s.G));
        const kapsamGr = yapi.map((g) => ({ ad: g.ad, l: g.sirketler.filter((s) => !sl || sl.includes(s)) })).filter((g) => g.l.length);
        const nS = u.sum(kapsamGr, (g) => g.l.length);
        const kapsam = `<div class="pn-kapsam"><div><b>Kapsam:</b> ${nS} dağıtım şirketi — ${kapsamGr.map((g) => `<b>${u.esc(g.ad)}</b> (${g.l.length}): ${u.esc(g.l.join(', '))}`).join(' · ')}</div>
          <div><b>Tutar:</b> kademe toplamı <b>${B.f(v.kdvli)}</b>${v.tasima ? ` + taşıma ${B.f(v.tasima)}` : ''} = Botaş dönem faturası <b>${B.f(Btop)}</b> ${B.b} (KDV dahil, ${u.esc(donem)} alışları) · + önceki ayın fiyat farkı ${B.f(Gtop)} = ödenecek <b>${B.f(Btop + Gtop)}</b> ${B.b}</div></div>`;
        const gruplar = [{ ad: 'Görünüm', anahtar: 'g', l: [{ v: 'kademe', y: 'Kademeler' }, { v: 'bolge', y: 'Bölgeler (şirketler)' }] }, { ad: 'Karşılaştır', anahtar: 'kars', l: karslar }];
        if (D.g === 'kademe') {
          const o = A ? kademeVerisi(A, sl) : null;
          const oSm3 = (kat) => { if (!o) return null; const x = o.l.find((y) => y.kat === kat); return x ? x.sm3 : 0; };
          const satir = (x, sinif, ad, tip, oS) => `<tr class="${sinif}"><th>${ad}</th><td class="sol">${tip}</td>${o ? `<td>${B.m(oS)}</td>` : ''}<td class="top">${B.m(x.sm3)}</td>${o ? oranTd(oS, x.sm3) : ''}<td class="ku-pay">${yuzde(x.pay)}${payBar(x.pay)}</td><td>${x.sm3 ? u.fmt(x.matrah / x.sm3, 4) : '–'}</td><td${tamT(x.kdvli)}>${B.f(x.kdvli)}</td></tr>`;
          const govde = v.l.map((x) => satir(x, '', `${u.esc(kAd(x.kat))}${serbestNot(x.kat)}`, u.esc(x.tip || ''), oSm3(x.kat))).join('') + satir(Object.assign({ pay: 1 }, v), 'genel', 'Toplam', '', o ? o.sm3 : null);
          const an = A ? donemAdi(A) : '';
          return {
            gruplar, ekSecim: sirketSecimi(D.sec, yapi),
            aciklama: `<b>${u.esc(donem)}</b> · ${u.esc(secAd(D.sec))} · taşıma hariç`,
            icerik: kapsam + (v.l.length ? tabloHtml(`<th>Kademe</th><th class="sol">Tip</th>${o ? `<th>${u.esc(an)}<small>${B.mb}</small></th>` : ''}<th>Alış<small>${B.mb}</small></th>${o ? '<th>Değişim</th>' : ''}<th>Pay</th><th>Ort. birim fiyat<small>TL/Sm3 · KDV hariç</small></th><th>Dönem faturası<small>${B.b} · KDV dahil</small></th>`, govde, 'pn-kademe') : '<div class="ku-bos">Bu seçimde Botaş alışı yok</div>'),
            not: 'Botaş dönem faturasındaki kademeler, en çok alınan üstte (taşıma ayrı). Ortalama birim fiyat = fatura matrahı ÷ Sm3 (ÖTV ve hizmet bedeli dahil, KDV hariç).',
            model: () => ({
              ust, baslik: `Kademelere göre Botaş alışı · ${donem}`, alt: `${secAd(D.sec)} · ${nS} şirket · taşıma hariç · kademe toplamı = Botaş dönem faturası ${B.f(Btop)} ${B.b}`,
              bolumler: [{ kolonlar: [{ ad: 'Kademe' }, { ad: 'Tip', sol: true }].concat(o ? [{ ad: `${an} (${B.mb})` }] : []).concat([{ ad: `Alış (${B.mb})` }]).concat(o ? [{ ad: 'Değişim' }] : []).concat([{ ad: 'Pay' }, { ad: 'Ort. birim (TL/Sm3)' }, { ad: `Dönem faturası (${B.b})` }]),
                satirlar: v.l.map((x) => ({ h: [kAd(x.kat), x.tip || ''].concat(o ? [B.m(oSm3(x.kat))] : []).concat([B.m(x.sm3)]).concat(o ? [oranM(oSm3(x.kat), x.sm3)] : []).concat([yuzde(x.pay), x.sm3 ? u.fmt(x.matrah / x.sm3, 4) : '–', B.f(x.kdvli)]) }))
                  .concat([{ tip: 'toplam', h: ['Toplam', ''].concat(o ? [B.m(o.sm3)] : []).concat([B.m(v.sm3)]).concat(o ? [oranM(o.sm3, v.sm3)] : []).concat(['%100', v.sm3 ? u.fmt(v.matrah / v.sm3, 4) : '–', B.f(v.kdvli)]) }]) }],
              not: `Kapsam: ${kapsamGr.map((g) => `${g.ad} (${g.l.join(', ')})`).join('; ')}. Ödenecek = dönem faturası + önceki ayın fiyat farkı ${B.f(Gtop)} = ${B.f(Btop + Gtop)} ${B.b}.`,
              dosya: `kademe-alis-${yil || ay}`,
            }),
          };
        }
        // bölgeler: şirket grubu → şirket; Konut / serbest Sm3, pay, dönem faturası, ortalama birim fiyat
        const bolge = (sirketler, al) => {
          let sm3 = 0, konut = 0, serbest = 0, matrah = 0, kdvli = 0;
          for (const a of al) for (const s of sirketler) { const d = GT.h.botasDonem(a, s); sm3 += d.sm3; konut += d.konutSm3; serbest += d.serbestSm3; kdvli += d.kdvli; matrah += d.konutTL + d.serbestTL; }
          return { sm3, konut, serbest, matrah, kdvli };
        };
        const tum = GT.h.sirketler().map((s) => s.ad), T0 = bolge(tum, aylar);
        const satirlar = [];
        for (const g of yapi) {
          satirlar.push({ ad: g.ad, alt: `${g.sirketler.length} şirket`, tip: 'grup', sl: g.sirketler });
          for (const s of g.sirketler) satirlar.push({ ad: s, tip: 'alt', nokta: u.sirketRenk(s), sl: [s] });
        }
        satirlar.push({ ad: 'Toplam', tip: 'genel', sl: tum });
        const govde = satirlar.map((s) => {
          const x = bolge(s.sl, aylar), o = A ? bolge(s.sl, A) : null, p = T0.sm3 ? x.sm3 / T0.sm3 : 0;
          return `<tr class="${satirSinif(s.tip)}"><th>${satirAd(s)}</th><td>${B.m(x.konut)}</td><td>${B.m(x.serbest)}</td><td class="top">${o ? dgUst(x.sm3, o.sm3) : ''}${B.m(x.sm3)}</td><td class="ku-pay">${yuzde(p)}${payBar(p)}</td><td>${x.sm3 ? u.fmt(x.matrah / x.sm3, 4) : '–'}</td><td${tamT(x.kdvli)}>${B.f(x.kdvli)}</td></tr>`;
        }).join('');
        return {
          gruplar,
          aciklama: `<b>${u.esc(donem)}</b> · bütün bölgeler${A ? ` · ▲▼ ${u.esc(donemAdi(A))} ile` : ''}`,
          icerik: kapsam + tabloHtml(`<th>Şirket</th><th>Konut<small>${B.mb}</small></th><th>Serbest<small>${B.mb}</small></th><th>Toplam alış<small>${B.mb}</small></th><th>Pay</th><th>Ort. birim fiyat<small>TL/Sm3 · KDV hariç</small></th><th>Dönem faturası<small>${B.b} · KDV dahil</small></th>`, govde, 'pn-kademe'),
          not: 'Bölge = dağıtım şirketi (il). Konut ve serbest tüketici kademeleri ayrı; taşıma Sm3\'e katılmaz, dönem faturasında vardır.',
          model: () => ({
            ust, baslik: `Botaş alışı · bölgeler · ${donem}`, alt: `taşıma hariç Sm3 · dönem faturası KDV dahil${A ? ` · ▲▼ ${donemAdi(A)} ile` : ''}`,
            bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: `Konut (${B.mb})` }, { ad: `Serbest (${B.mb})` }, { ad: `Toplam alış (${B.mb})` }, { ad: 'Pay' }, { ad: 'Ort. birim (TL/Sm3)' }, { ad: `Dönem faturası (${B.b})` }],
              satirlar: satirlar.map((s) => { const x = bolge(s.sl, aylar), o = A ? bolge(s.sl, A) : null; return { tip: modelTip(s.tip), h: [modelAd(s), B.m(x.konut), B.m(x.serbest), Object.assign({ y: B.m(x.sm3) }, o ? GT.paylas.degisim(x.sm3, o.sm3) : {}), yuzde(T0.sm3 ? x.sm3 / T0.sm3 : 0), x.sm3 ? u.fmt(x.matrah / x.sm3, 4) : '–', B.f(x.kdvli)] }; }) }],
            dosya: `botas-bolgeler-${yil || ay}`,
          }),
        };
      },
    });
  }

  // =====================================================================
  //  Bölüm 2 kutucukları
  // =====================================================================
  // ---- Trend: ölçü seçilir, iki dönem tek tıkla karşılaştırılır (önceki ay, geçen yıl, yıl başından beri, son 3 ay, elle) ----
  function trendOlcu(id, hepsi) {
    const h = GT.h;
    if (id === 'fiyat') {
      const tum = GT.grafik.kademeSirasi();
      const ana = GT.grafik.anaKademeler().map((k) => k.id);
      const ids = hepsi ? tum : ana.concat(tum.filter((x) => /^kademe\s*2$/i.test(x) && !ana.includes(x)));
      const f = (kid) => (a) => { const x = h.botasFiyat(a, kid); return x.yok ? null : x.f1; };
      return { ad: 'Botaş birim fiyatı', kisa: 'fiyat', topla: false, birim: () => 'TL/Sm3', fmt: () => (v) => (ok(v) ? u.fmt(v, 4) : '–'), fark: (v) => u.fmt(v, 4),
        seriler: ids.map((kid, i) => ({ id: kid, ad: GT.grafik.kademeAd(kid), alt: /^kademe\s*1$/i.test(kid) ? 'serbest tüketici' : '', v: f(kid), ana: i === 0 })) };
    }
    if (id === 'sm3') {
      return { ad: 'Alış (Sm3)', kisa: 'alış', topla: true, birim: (B) => B.mb, fmt: (B) => B.m,
        seriler: [{ id: 'botas', ad: 'Botaş', v: (a) => h.ozet(a).botasSm3 }, { id: 'cng', ad: 'LNG / CNG', v: (a) => h.ozet(a).cngSm3 }, { id: 'toplam', ad: 'Toplam', ana: true, v: (a) => { const o = h.ozet(a); return o.botasSm3 + o.cngSm3; } }] };
    }
    return { ad: 'Ödeme', kisa: 'ödeme', topla: true, birim: (B) => B.b, fmt: (B) => B.f,
      seriler: [{ id: 'botas', ad: 'Botaş', v: (a) => botasOdeme([a], null).J }, { id: 'cng', ad: 'LNG / CNG', v: (a) => cngOdeme([a], null).toplam }, { id: 'toplam', ad: 'Toplam', ana: true, v: (a) => donemToplam([a]).toplam }] };
  }
  /** Dönem değeri: toplanan ölçülerde toplam, fiyatta ortalama */
  const donemDeger = (s, al, topla) => { const l = al.map((a) => s.v(a)).filter(ok); return !l.length ? null : topla ? u.sum(l) : u.sum(l) / l.length; };
  function trendKutu(ay, yil, aylar) {
    const B = IKI, veri = veriAylari();
    const l = aySerisi(ay, yil, aylar).slice(0, KUTU_SATIR);
    const T = (a) => donemToplam([a]).toplam;
    const S = (a) => { const o = GT.h.ozet(a); return o.botasSm3 + o.cngSm3; };
    const govde = `<table class="ku-tablo"><thead><tr><th>Ay</th><th>Ödeme</th><th>Alış</th></tr></thead><tbody>${l.map((a) => {
      const p = u.ayKaydir(a, -1), pv = veri.includes(p);
      return `<tr class="${!yil && a === ay ? 'secili' : ''}"><th>${u.esc(ayKisa(a))}</th><td${tamT(T(a))}>${pv ? dgUst(T(a), T(p)) : ''}${B.f(T(a))}</td><td>${pv ? dgUst(S(a), S(p)) : ''}${B.m(S(a))}</td></tr>`;
    }).join('')}</tbody></table>`;
    return kutu({ sinif: 'k-trend', baslik: 'Trend', alt: `ödeme ${B.b} · alış ${B.mb} · ▲▼ önceki aya göre`, govde, tam: true, ac: (t) => trendPencere(ay, yil, aylar, t) });
  }
  function trendPencere(ay, yil, aylar, tamAcik) {
    const veri = veriAylari(), son = aylar[aylar.length - 1], yillar = yilListesi(son);
    const B0 = yil ? aylar : [ay];
    const yilinAylari = (a) => veri.filter((x) => x.slice(0, 4) === a.slice(0, 4) && x <= a);
    const sonN = (n, kay = 0) => { const l = veri.filter((x) => x <= ay); return l.slice(Math.max(0, l.length - n - kay), l.length - kay); };
    const KARS = {
      onceki: { y: 'Önceki ay', d: () => (yil ? null : { A: [u.ayKaydir(ay, -1)], B: [ay] }) },
      gecen: { y: yil ? 'Önceki yıl' : 'Geçen yılın aynı ayı', d: () => ({ A: B0.map(oncekiYil), B: B0 }) },
      yilbasi: { y: 'Yıl başından beri', d: () => (yil ? null : { A: yilinAylari(ay).map(oncekiYil), B: yilinAylari(ay) }) },
      son3: { y: 'Son 3 ay ↔ önceki 3 ay', d: () => (yil ? null : { A: sonN(3, 3), B: sonN(3) }) },
      elle: { y: 'Elle seç', d: null },
    };
    const secenekDonem = veri.slice().reverse().map((a) => ({ v: a, y: u.ayAd(a) })).concat(yillar.map((y) => ({ v: 'Y' + y, y: `${y} yılı (${yilAylari(y, son).length} ay)` })));
    const ac = (p) => (!p ? [] : p[0] === 'Y' ? veri.filter((a) => a.slice(0, 4) === p.slice(1)) : veri.includes(p) ? [p] : []);
    const gecerliD = (d) => d && d.A.length && d.B.length && veriVar(d.A) && veriVar(d.B) && d.A.length === d.B.length;
    return pencere({
      id: 'trend', baslik: 'Trend ve karşılaştırma', vars: { olcu: 'odeme', kars: 'onceki', g: 'aylar', kd: 'ana', A: '', B: '' }, tamAcik,
      ciz(D, B) {
        if (!['odeme', 'sm3', 'fiyat'].includes(D.olcu)) D.olcu = 'odeme';
        if (!['aylar', 'yillar'].includes(D.g) || (D.g === 'yillar' && yillar.length < 2)) D.g = 'aylar';
        const O = trendOlcu(D.olcu, D.kd === 'hepsi'), fm = O.fmt(B), birim = O.birim(B), ust = GT.ozet.baslik();
        const karsL = Object.entries(KARS).map(([v, k]) => { const d = k.d ? k.d() : true; return { v, y: k.y, kapali: k.d ? !gecerliD(d) : false, ipucu: k.d && !gecerliD(d) ? (d ? `${donemAdi(d.A)} verisi yok` : 'Yıl görünümünde kullanılmaz') : (k.d ? `${donemAdi(d.A)} ↔ ${donemAdi(d.B)}` : 'İki dönemi listeden seçin') }; });
        if (!karsL.some((k) => k.v === D.kars && !k.kapali)) D.kars = (karsL.find((k) => !k.kapali) || { v: 'elle' }).v;
        let A, Bd;
        if (D.kars === 'elle') {
          if (!ac(D.B).length) D.B = yil ? 'Y' + yil : ay;
          if (!ac(D.A).length) D.A = yil ? 'Y' + (+yil - 1) : u.ayKaydir(ay, -1);
          if (!ac(D.A).length) D.A = secenekDonem[1] ? secenekDonem[1].v : D.B;
          A = ac(D.A); Bd = ac(D.B);
        } else { const d = KARS[D.kars].d(); A = d.A; Bd = d.B; }
        const an = donemAdi(A), bn = donemAdi(Bd);
        const anaS = O.seriler.find((s) => s.ana) || O.seriler[0];
        const va = donemDeger(anaS, A, O.topla), vb = donemDeger(anaS, Bd, O.topla);
        const gruplar = [
          { ad: 'Ölçü', anahtar: 'olcu', l: [{ v: 'odeme', y: 'Ödeme' }, { v: 'sm3', y: 'Alış (Sm3)' }, { v: 'fiyat', y: 'Botaş fiyatı' }] },
          { ad: 'Karşılaştır', anahtar: 'kars', l: karsL },
          D.olcu === 'fiyat' ? { ad: 'Kademe', anahtar: 'kd', l: [{ v: 'ana', y: 'Konut · Kademe 1 · 2' }, { v: 'hepsi', y: 'Tüm kademeler' }] } : null,
          { ad: 'Tablo', anahtar: 'g', l: [{ v: 'aylar', y: yil ? 'Aylar' : 'Son 12 ay' }, { v: 'yillar', y: 'Yıllar yan yana', kapali: yillar.length < 2 }] },
        ];
        const ekSecim = D.kars === 'elle' ? `<div class="pn-grup elle"><span class="et">Dönemler</span><select data-g="A" aria-label="İlk dönem">${u.secenekler(secenekDonem, D.A)}</select><span class="soluk">ile</span><select data-g="B" aria-label="İkinci dönem">${u.secenekler(secenekDonem, D.B)}</select></div>` : '';
        const ortYazi = O.topla ? (A.length > 1 ? 'toplam' : '') : (A.length > 1 ? 'ortalama' : '');
        // karşılaştırma tablosu: seri × (A, B, fark, değişim + çubuk)
        const kGovde = O.seriler.map((s) => { const a = donemDeger(s, A, O.topla), b = donemDeger(s, Bd, O.topla); return `<tr class="${s.ana && O.topla ? 'genel' : ''}"><th>${u.esc(s.ad)}${s.alt ? `<small>${u.esc(s.alt)}</small>` : ''}</th><td>${fm(a)}</td><td class="top">${fm(b)}</td>${farkTd(a, b, O.fark || fm)}${oranTd(a, b)}</tr>`; }).join('');
        const manset = `<div class="pn-manset">${u.esc(O.topla ? `${anaS.ad} ${O.kisa}` : `${anaS.ad} fiyatı`)}: <b>${u.esc(an)}</b> ${fm(va)} → <b>${u.esc(bn)}</b> ${fm(vb)} ${u.esc(birim)} · ${degisim(vb, va) || '–'} <span class="nowrap">(${farkMetin(va, vb, O.fark || fm)} ${u.esc(birim)})</span>${ortYazi ? ` <span class="soluk">· ${O.topla ? 'dönem toplamı' : 'dönem ortalaması'}</span>` : ''}</div>`;
        const kTablo = tabloHtml(`<th>${O.topla ? '' : 'Kademe'}</th><th>${u.esc(an)}<small>${u.esc(birim)}${ortYazi ? ' · ' + ortYazi : ''}</small></th><th>${u.esc(bn)}<small>${u.esc(birim)}${ortYazi ? ' · ' + ortYazi : ''}</small></th><th>Fark</th><th>Değişim</th>`, kGovde, 'pn-kars');
        // ayrıntı tablosu: aylar (A ve B ayları işaretli) ya da yıllar yan yana
        let dTablo, dModel;
        if (D.g === 'aylar') {
          const al = aySerisi(ay, yil, aylar);
          const govde = al.map((a) => {
            const p = u.ayKaydir(a, -1), pv = veri.includes(p);
            const sin = Bd.includes(a) ? 'kars-b' : A.includes(a) ? 'kars-a' : '';
            return `<tr class="${sin}"><th>${u.esc(u.ayAd(a))}${sin ? `<small>${sin === 'kars-b' ? 'karşılaştırılan' : 'önceki dönem'}</small>` : ''}</th>${O.seriler.map((s) => `<td class="${s.ana && O.topla ? 'top' : ''}">${pv ? dgUst(s.v(a), s.v(p), O.topla ? 1 : 2) : ''}${fm(s.v(a))}</td>`).join('')}</tr>`;
          }).join('');
          dTablo = tabloHtml(`<th>Ay</th>${O.seriler.map((s) => `<th>${u.esc(s.ad)}<small>${u.esc(birim)}</small></th>`).join('')}`, govde, 'pn-aylar');
          dModel = { baslik: 'Aylara göre', kolonlar: [{ ad: 'Ay' }].concat(O.seriler.map((s) => ({ ad: `${s.ad} (${birim})` }))),
            satirlar: al.map((a) => { const p = u.ayKaydir(a, -1), pv = veri.includes(p); return { tip: Bd.includes(a) ? 'vurgu' : '', h: [u.ayAd(a)].concat(O.seriler.map((s) => Object.assign({ y: fm(s.v(a)) }, pv ? GT.paylas.degisim(s.v(a), s.v(p), O.topla ? 1 : 2) : {}))) }; }) };
        } else {
          const mx = yilMatrisi(yillar, son), v = (a) => anaS.v(a);
          const yt = (y) => donemDeger(anaS, yilAylari(y, son), O.topla);
          const govde = mx.map((r) => `<tr><th>${u.AYLAR[r.m - 1]}</th>${r.hc.map((a) => (!a ? '<td class="bos">–</td>' : `<td class="${Bd.includes(a) ? 'secili' : ''}">${veri.includes(oncekiYil(a)) ? dgUst(v(a), v(oncekiYil(a)), O.topla ? 1 : 2) : ''}${fm(v(a))}</td>`)).join('')}</tr>`).join('');
          dTablo = tabloHtml(`<tr><th>${u.esc(anaS.ad)}</th>${yillar.map((y) => `<th>${y}<small>${yilAraligi(y, son)}</small></th>`).join('')}</tr><tr class="yil-top"><th>Yıl ${O.topla ? 'toplamı' : 'ortalaması'}</th>${yillar.map((y) => `<td>${fm(yt(y))}</td>`).join('')}</tr>`, govde, 'pn-yillar');
          dModel = { baslik: `${anaS.ad} · yıllar yan yana`, kolonlar: [{ ad: 'Ay' }].concat(yillar.map((y) => ({ ad: `${y} (${birim})` }))),
            satirlar: [{ tip: 'grup', h: [`Yıl ${O.topla ? 'toplamı' : 'ortalaması'}`].concat(yillar.map((y) => fm(yt(y)))) }].concat(mx.map((r) => ({ h: [u.AYLAR[r.m - 1]].concat(r.hc.map((a) => (!a ? { y: '–', soluk: true } : Object.assign({ y: fm(v(a)), vurgu: Bd.includes(a) }, veri.includes(oncekiYil(a)) ? GT.paylas.degisim(v(a), v(oncekiYil(a)), O.topla ? 1 : 2) : {})))) }))) };
        }
        return {
          gruplar, ekSecim,
          aciklama: `<b>${u.esc(an)}</b> ↔ <b>${u.esc(bn)}</b> · ${u.esc(birim)}${O.topla ? ' · KDV dahil' : ' · ÖTV hariç'}`,
          icerik: manset + kTablo + `<h4 class="pn-ara">${D.g === 'aylar' ? 'Aylara göre · en yakın ay üstte · ▲▼ önceki aya göre' : `${u.esc(anaS.ad)} · yıllar yan yana · ▲▼ önceki yılın aynı ayına göre`}</h4>` + dTablo,
          not: O.topla ? 'Ödeme: Botaş ödenecek + LNG/CNG ödenecek (KDV dahil). Alış: Botaş (taşıma hariç) ve LNG/CNG Sm3. Birden çok aylık dönemlerde toplam karşılaştırılır.' : 'Botaş satış fiyatı, 1. fiyat, ÖTV hariç. Birden çok aylık dönemlerde aylık fiyatların ortalaması karşılaştırılır.',
          model: () => ({
            ust, baslik: `${O.ad} · ${an} ile ${bn}`, alt: `${birim}${O.topla ? ', KDV dahil' : ', ÖTV hariç'}${ortYazi ? ` · ${O.topla ? 'dönem toplamı' : 'dönem ortalaması'}` : ''}`,
            bolumler: [
              { baslik: 'Karşılaştırma', kolonlar: [{ ad: O.topla ? '' : 'Kademe' }, { ad: `${an} (${birim})` }, { ad: `${bn} (${birim})` }, { ad: 'Fark' }, { ad: 'Değişim' }],
                satirlar: O.seriler.map((s) => { const a = donemDeger(s, A, O.topla), b = donemDeger(s, Bd, O.topla); return { tip: s.ana && O.topla ? 'toplam' : '', h: [s.ad, fm(a), fm(b), farkMetin(a, b, O.fark || fm), oranM(a, b)] }; }) },
              dModel,
            ],
            dosya: `trend-${D.olcu}-${yil || ay}`,
          }),
        };
      },
    });
  }

  // ---- TÜFE: uygulanan oran ve son kayıtlar; pencere Hızlı bilgideki TÜFE ile aynı (GT.grafik.tufeDetay) ----
  function tufeKutu(ay, yil, aylar) {
    const H = GT.h, son = aylar[aylar.length - 1];
    const a0 = GT.S.ana.ayarlar || {}, gec = a0.tufeGecikme === undefined ? 2 : a0.tufeGecikme;
    const kaynak = H.tufeKaynakAy(son), uyg = H.tufeUygulanan(son);
    const l = (GT.S.ana.tufe || []).map((t) => t.ay).filter((a) => ok(H.tufeDegisim(a))).sort().reverse().slice(0, 3);
    const govde = `<div class="ku-tufe"><span class="ku-buyuk">${uyg === null ? '–' : u.fmtYuzde(uyg, 2)}</span><span class="ku-alt">${u.esc(u.AYLAR[+son.slice(5) - 1])} hizmet bedeline<br>${u.esc(u.ayAd(kaynak))} TÜFE · n-${gec}</span></div>
      <table class="ku-tablo"><thead><tr><th>TÜFE ayı</th><th>Aylık</th><th>Uygulandığı</th></tr></thead><tbody>${l.map((a) => `<tr class="${a === kaynak ? 'secili' : ''}"><th>${u.esc(ayKisa(a))}</th><td>${u.fmtYuzde(H.tufeDegisim(a), 2)}</td><td>${u.esc(ayKisa(u.ayKaydir(a, gec)))}</td></tr>`).join('')}</tbody></table>`;
    return kutu({ sinif: 'k-tufe', baslik: 'TÜFE', alt: 'hizmet bedeline uygulanan aylık değişim', govde, ipucu: 'yıllar · endeksler · paylaş ›', ac: () => GT.grafik.tufeDetay(son, yil) });
  }

  // ---- LNG / CNG hizmet bedelleri: tedarikçi ortalaması (TL/Sm3); penceresinde il → lokasyon tablosu ----
  const HZ_SEC = 'gt.hizmetSec';
  function hizmetOzet(son) {
    const H = GT.h, onc = u.ayKaydir(son, -1), oncVar = veriAylari().includes(onc);
    const hz = (a, id) => { const x = H.hizmet(a, id); return x && x.h > 0 && !x.eksik ? x.h : null; };
    const m = new Map();
    for (const l of (GT.S.ana.lokasyonlar || []).filter((x) => x.aktif !== false && x.ted)) {
      const v = hz(son, l.id);
      if (!ok(v)) continue;
      const x = m.get(l.ted) || { ted: l.ted, n: 0, top: 0, cV: 0, cO: 0 };
      x.n++; x.top += v;
      const o = oncVar ? hz(onc, l.id) : null;
      if (ok(o)) { x.cV += v; x.cO += o; }
      m.set(l.ted, x);
    }
    return Array.from(m.values()).map((x) => Object.assign(x, { ort: x.top / x.n, deg: x.cO ? x.cV / x.cO - 1 : null })).sort((a, b) => b.n - a.n || u.karsilastir(a.ted, b.ted));
  }
  function hizmetKutu(ay, yil, aylar) {
    const son = aylar[aylar.length - 1], l = hizmetOzet(son), uyg = GT.h.tufeUygulanan(son);
    const ilk = l.slice(0, KUTU_SATIR + 1);
    const govde = l.length ? `<table class="ku-tablo"><thead><tr><th>Tedarikçi</th><th>Lok.</th><th>Ort. TL/Sm3</th></tr></thead><tbody>${ilk.map((x) => `<tr><th>${u.esc(x.ted)}</th><td>${x.n}</td><td>${x.deg === null ? '' : dgUst(1 + x.deg, 1, 2)}${u.fmt(x.ort, 4)}</td></tr>`).join('')}${l.length > ilk.length ? `<tr class="diger"><th>+${l.length - ilk.length} tedarikçi</th><td></td><td></td></tr>` : ''}</tbody></table>`
      : '<div class="ku-bos">Bu ay için hizmet bedeli yok</div>';
    return kutu({ sinif: 'k-hizmet', baslik: 'LNG / CNG hizmet bedelleri', alt: `${u.esc(u.ayAd(son))} · TL/Sm3 · KDV hariç · uygulanan TÜFE ${uyg === null ? '–' : u.fmtYuzde(uyg, 2)}`, govde, ipucu: 'il ve lokasyon ayrıntısı ›', ac: () => hizmetPencere(ay, yil) });
  }
  function hizmetPencere(ay, yil) {
    const ic = u.el('<div class="pn pn-hizmet"></div>');
    ic.appendChild(GT.grafik.hizmetKart(ay, yil));
    return u.modal({ baslik: 'LNG / CNG hizmet bedelleri · TL/Sm3', icerik: ic, genis: true, butonlar: [{ yazi: 'Hizmet bedeli girişi →', deger: 'git' }, { yazi: 'Kapat', tip: 'ana', deger: null }] })
      .then((v) => { if (v === 'git') { GT.app.durum.fiyatlar = Object.assign(GT.app.durum.fiyatlar || {}, { sekme: 'hizmet' }); GT.app.git('fiyatlar'); } });
  }

  // ---- Tedarikçiler: güncel (aktif) ya da tümü (aktif + pasif); tedarikçi ya da lokasyon listesi ----
  function tedarikciListesi(aylar) {
    const H = GT.h, A = GT.S.ana, son = aylar[aylar.length - 1];
    const lokTum = (A.lokasyonlar || []).filter((l) => l.ted);
    const tanim = (A.tedarikciler || []).filter((t) => u.trUpper(t.ad) !== 'BOTAŞ' && t.gaz !== 'Boru Gazı');
    const adlar = Array.from(new Set(tanim.map((t) => t.ad).concat(lokTum.map((l) => l.ted))));
    const lokV = new Map();
    for (const a of aylar) for (const r of H.cngAy(a)) {
      if (r.revize) continue;
      const x = lokV.get(r.row.lok) || { sm3: 0, tutar: 0 };
      x.sm3 += r.T; x.tutar += r.V;
      lokV.set(r.row.lok, x);
    }
    const tv = new Map(tedarikciVerisi(aylar).map((x) => [x.ted, x]));
    const hz = (id) => { const x = H.hizmet(son, id); return x && x.h > 0 && !x.eksik ? x.h : null; };
    return adlar.map((ad) => {
      const t = H.tedarikci(ad);
      const lok = lokTum.filter((l) => l.ted === ad).map((l) => Object.assign({ l, aktif: l.aktif !== false, hz: hz(l.id) }, lokV.get(l.id) || { sm3: 0, tutar: 0 }))
        .sort((a, b) => (b.aktif - a.aktif) || u.karsilastir(a.l.sirket || '', b.l.sirket || '') || u.karsilastir(a.l.lokasyon, b.l.lokasyon));
      const aktif = t.aktif !== undefined ? t.aktif !== false : lok.some((x) => x.aktif);
      const v = tv.get(ad) || { sm3: 0, toplam: 0 };
      return { ad, gaz: t.gaz || (lok[0] && lok[0].l.gaz) || '', aktif, lok, odeme: v.toplam, sm3: v.sm3 };
    }).sort((a, b) => (b.aktif - a.aktif) || (b.lok.filter((x) => x.aktif).length - a.lok.filter((x) => x.aktif).length) || u.karsilastir(a.ad, b.ad));
  }
  function tedarikciKutu(ay, yil, aylar) {
    const l = tedarikciListesi(aylar), akt = l.filter((x) => x.aktif);
    const nA = u.sum(l, (x) => x.lok.filter((y) => y.aktif).length), nP = u.sum(l, (x) => x.lok.filter((y) => !y.aktif).length);
    const ilk = akt.slice(0, KUTU_SATIR + 1);
    const govde = l.length ? `<table class="ku-tablo"><thead><tr><th>Tedarikçi</th><th>İl</th><th>Lokasyon</th></tr></thead><tbody>${ilk.map((x) => { const la = x.lok.filter((y) => y.aktif), p = x.lok.length - la.length; return `<tr><th>${u.esc(x.ad)}<small>${u.esc(x.gaz)}</small></th><td>${new Set(la.map((y) => y.l.sirket)).size}</td><td>${la.length}${p ? `<small class="pasif-say"> +${p} pasif</small>` : ''}</td></tr>`; }).join('')}${l.length > ilk.length ? `<tr class="diger"><th>+${l.length - ilk.length} tedarikçi${l.length - akt.length ? ` (${l.length - akt.length} pasif)` : ''}</th><td></td><td></td></tr>` : ''}</tbody></table>`
      : '<div class="ku-bos">Tanımlı tedarikçi yok</div>';
    return kutu({ sinif: 'k-ted', baslik: 'Tedarikçiler', alt: `LNG / CNG · ${akt.length} aktif${l.length - akt.length ? ` / ${l.length - akt.length} pasif` : ''} tedarikçi · ${nA} aktif${nP ? ` / ${nP} pasif` : ''} lokasyon`, govde, ipucu: 'aktif · pasif · lokasyonlar ›', ac: () => tedarikciPencere(ay, yil, aylar) });
  }
  /** Tedarikçiler penceresi: tedarikçi → il → lokasyon ağacı (kullanıcı istedi); + / − ile açılıp kapanır, "Göster" hepsini
      bir düzeye kadar açar. Kapsam: güncel (aktif) ya da tümü (aktif + pasif). Paylaşım ekranda açık olan satırları alır */
  function tedarikciPencere(ay, yil, aylar, tamAcik) {
    const tumL = tedarikciListesi(aylar), donem = donemYazi(ay, yil), son = aylar[aylar.length - 1];
    const ort = (l) => { const x = l.filter((v) => ok(v) && v > 0); return x.length ? u.sum(x) / x.length : null; };
    const topla = (l) => ({ sm3: u.sum(l, (y) => y.sm3), tutar: u.sum(l, (y) => y.tutar), hz: ort(l.map((y) => y.hz)), aktif: l.some((y) => y.aktif) });
    let acik = null, seviye = null, kapat = null;
    return pencere({
      id: 'ted', baslik: 'LNG / CNG tedarikçileri', vars: { kapsam: 'guncel', g: 'ted' }, tamAcik,
      git: { yazi: 'Tanımlar →', f: () => GT.app.git('tanimlar') },
      ciz(D, B) {
        if (!['guncel', 'tumu'].includes(D.kapsam)) D.kapsam = 'guncel';
        if (!['ted', 'il', 'lok'].includes(D.g)) D.g = 'ted';
        const guncel = D.kapsam === 'guncel';
        // ağaç: tedarikçi → il (lokasyonun bağlı olduğu dağıtım şirketi) → lokasyon
        const agac = tumL.filter((x) => !guncel || x.aktif).map((x) => {
          const lokG = x.lok.filter((y) => !guncel || y.aktif), iller = [];
          for (const y of lokG) {
            const ad = y.l.sirket || '(il yok)';
            let il = iller.find((z) => z.ad === ad);
            if (!il) { il = { ad, lok: [] }; iller.push(il); }
            il.lok.push(y);
          }
          iller.forEach((il) => Object.assign(il, topla(il.lok)));
          return Object.assign({}, x, { lokG, iller, t: topla(lokG) });
        });
        // "Göster" değişince açık düğümler o düzeye göre yeniden kurulur; + / − ile tek tek açılıp kapanır
        if (seviye !== D.g || !acik) {
          seviye = D.g; acik = new Set();
          if (D.g !== 'ted') agac.forEach((x) => { acik.add('t:' + x.ad); if (D.g === 'lok') x.iller.forEach((il) => acik.add(`i:${x.ad}|${il.ad}`)); });
        }
        const gorunur = () => {
          const l = [];
          for (const x of agac) {
            const tk = 't:' + x.ad, tA = acik.has(tk);
            l.push({ tur: 't', x, k: tk, acik: tA });
            if (!tA) continue;
            for (const il of x.iller) {
              const ik = `i:${x.ad}|${il.ad}`, iA = acik.has(ik);
              l.push({ tur: 'i', x, il, k: ik, acik: iA });
              if (iA) for (const y of il.lok) l.push({ tur: 'l', x, il, y });
            }
          }
          return l;
        };
        const hzF = (v) => (ok(v) ? u.fmt(v, 4) : '–');
        const durum = (on) => `<span class="durum ${on ? 'aktif' : 'pasif'}">${on ? 'aktif' : 'pasif'}</span>`;
        const acBtn = (r, ad) => `<button type="button" class="agac-ac" data-ac="${u.esc(r.k)}" aria-expanded="${r.acik}" title="${r.acik ? 'Kapat' : 'Aç'}: ${u.esc(ad)}">${r.acik ? '−' : '+'}</button>`;
        const tedAlt = (x) => [x.gaz, `${x.iller.length} il`, `${x.lokG.length} lokasyon`].filter(Boolean).join(' · ');
        const satirHtml = (r) => {
          if (r.tur === 't') {
            const x = r.x, t = x.t;
            return `<tr class="grup-satir agac-t ted${x.aktif ? '' : ' pasif'}" data-k="${u.esc(r.k)}"><th>${acBtn(r, x.ad)}<span class="agac-ad">${u.esc(x.ad)}</span><small>${u.esc(tedAlt(x))}</small></th><td class="sol">${durum(x.aktif)}</td><td>${B.m(t.sm3)}</td><td${tamT(t.tutar)}>${B.f(t.tutar)}</td><td class="top"${tamT(x.odeme)}>${B.f(x.odeme)}</td><td>${hzF(t.hz)}</td><td class="sol">${x.lokG.some((y) => y.aktif) ? `<button type="button" class="btn kucuk" data-hz="${u.esc(x.ad)}" title="Bu tedarikçinin hizmet bedellerini aç">Hizmet bedelleri →</button>` : ''}</td></tr>`;
          }
          if (r.tur === 'i') {
            const il = r.il;
            return `<tr class="alt-satir agac-i${il.aktif ? '' : ' pasif'}" data-k="${u.esc(r.k)}"><th>${acBtn(r, il.ad)}<span class="agac-ad">${u.esc(il.ad)}</span><small>${il.lok.length} lokasyon</small></th><td class="sol">${durum(il.aktif)}</td><td>${B.m(il.sm3)}</td><td${tamT(il.tutar)}>${B.f(il.tutar)}</td><td></td><td>${hzF(il.hz)}</td><td></td></tr>`;
          }
          const y = r.y;
          return `<tr class="agac-l${y.aktif ? '' : ' pasif'}"><th><span class="agac-ad">${u.esc(y.l.lokasyon)}</span>${y.l.gaz ? `<small>${u.esc(y.l.gaz)}</small>` : ''}</th><td class="sol">${durum(y.aktif)}</td><td>${B.m(y.sm3)}</td><td${tamT(y.tutar)}>${B.f(y.tutar)}</td><td></td><td>${hzF(y.hz)}</td><td></td></tr>`;
        };
        const T0 = { sm3: u.sum(agac, (x) => x.t.sm3), tutar: u.sum(agac, (x) => x.t.tutar), odeme: u.sum(agac, (x) => x.odeme) };
        const nIl = new Set(agac.flatMap((x) => x.iller.map((il) => il.ad))).size, nLok = u.sum(agac, (x) => x.lokG.length);
        const govdeHtml = () => gorunur().map(satirHtml).join('')
          + `<tr class="genel"><th>Toplam<small>${agac.length} tedarikçi · ${nLok} lokasyon</small></th><td></td><td>${B.m(T0.sm3)}</td><td${tamT(T0.tutar)}>${B.f(T0.tutar)}</td><td class="top"${tamT(T0.odeme)}>${B.f(T0.odeme)}</td><td></td><td></td></tr>`;
        const nP = u.sum(tumL, (x) => x.lok.filter((y) => !y.aktif).length), tP = tumL.filter((x) => !x.aktif).length;
        const gruplar = [
          { ad: 'Kapsam', anahtar: 'kapsam', l: [{ v: 'guncel', y: 'Güncel (aktif)' }, { v: 'tumu', y: `Tümü · aktif + pasif${tP || nP ? ` (${tP ? tP + ' tedarikçi, ' : ''}${nP} lokasyon pasif)` : ''}` }] },
          { ad: 'Göster', anahtar: 'g', l: [{ v: 'ted', y: 'Tedarikçiler' }, { v: 'il', y: '+ İller' }, { v: 'lok', y: '+ Lokasyonlar' }] },
        ];
        const bas = `<th>Tedarikçi → il → lokasyon<small>+ / − ile açın</small></th><th class="sol">Durum</th><th>Alış<small>${B.mb}</small></th><th>Dönem faturası<small>${B.b} · KDV dahil</small></th><th>Ödenecek<small>${B.b} · + fiyat farkı</small></th><th>Hizmet bedeli<small>TL/Sm3 · ${u.esc(u.ayAd(son))}</small></th><th></th>`;
        return {
          gruplar,
          aciklama: `${agac.length} tedarikçi · ${nIl} il · ${nLok} lokasyon · alış ve ödeme <b>${u.esc(donem)}</b>`,
          icerik: tabloHtml(bas, govdeHtml(), 'ted-tablo agac-tablo'),
          not: 'Tedarikçiye tıklayınca illeri, ile tıklayınca lokasyonları açılır. İl = lokasyonun bağlı olduğu dağıtım şirketi. Dönem faturası lokasyonların toplamı; ödenecek tedarikçinin fiyat farkını (revize) da içerir. Hizmet bedeli illerde ve tedarikçide lokasyonların ortalaması. Durum ve lokasyonlar Tanımlar sayfasından.',
          model: () => ({
            ust: GT.ozet.baslik(), baslik: `LNG / CNG tedarikçileri · ${guncel ? 'güncel' : 'tümü'}`, alt: `${donem} · ${B.b}, KDV dahil · hizmet bedeli TL/Sm3 ${u.ayAd(son)}`,
            bolumler: [{
              kolonlar: [{ ad: 'Tedarikçi → il → lokasyon' }, { ad: 'Durum', sol: true }, { ad: `Alış (${B.mb})` }, { ad: `Dönem faturası (${B.b})` }, { ad: `Ödenecek (${B.b})` }, { ad: 'Hizmet bedeli (TL/Sm3)' }],
              satirlar: gorunur().map((r) => {
                if (r.tur === 't') return { tip: 'grup', h: [{ y: `${r.x.ad} · ${tedAlt(r.x)}`, kalin: true }, r.x.aktif ? 'aktif' : 'pasif', B.m(r.x.t.sm3), B.f(r.x.t.tutar), B.f(r.x.odeme), hzF(r.x.t.hz)] };
                if (r.tur === 'i') return { tip: 'alt', h: [`${r.il.ad} (${r.il.lok.length} lokasyon)`, r.il.aktif ? 'aktif' : 'pasif', B.m(r.il.sm3), B.f(r.il.tutar), '', hzF(r.il.hz)] };
                return { h: [`   · ${r.y.l.lokasyon}${r.y.l.gaz ? ' (' + r.y.l.gaz + ')' : ''}`, r.y.aktif ? 'aktif' : 'pasif', B.m(r.y.sm3), B.f(r.y.tutar), '', hzF(r.y.hz)] };
              }).concat([{ tip: 'toplam', h: ['Toplam', '', B.m(T0.sm3), B.f(T0.tutar), B.f(T0.odeme), ''] }]),
            }],
            dosya: `tedarikciler-${D.kapsam}-${yil || ay}`,
          }),
          sonra: (ic) => {
            const tb = ic.querySelector('.agac-tablo');
            if (!tb) return;
            tb.addEventListener('click', (e) => {
              const hb = e.target.closest('[data-hz]');
              if (hb) {
                localStorage.setItem(HZ_SEC, JSON.stringify({ teds: [hb.dataset.hz], iller: [] }));
                if (kapat) kapat(null);
                hizmetPencere(ay, yil);
                return;
              }
              const tr = e.target.closest('tr[data-k]');
              if (!tr) return;
              const k = tr.dataset.k;
              if (acik.has(k)) acik.delete(k); else acik.add(k);
              tb.querySelector('tbody').innerHTML = govdeHtml();
              const nb = u.$$('[data-ac]', tb).find((x) => x.dataset.ac === k);
              if (nb && e.target.closest('[data-ac]')) nb.focus();
            });
          },
        };
      },
      acilinca: (ic, k) => { kapat = k; },
    });
  }

  function uyariKutusu(ay) {
    const uy = uyarilar(ay);
    if (!uy.length) return null;
    const ciddi = uy.some((x) => x.tip === 'kirmizi');
    const d = u.el(`<details class="uyari-ozet ${ciddi ? 'kirmizi' : ''}"><summary>⚠ ${uy.length} uyarı <span class="soluk">${u.esc(uy[0].m.slice(0, 70))}${uy[0].m.length > 70 ? '…' : ''}</span></summary><div class="uyarilar"></div></details>`);
    const k = d.querySelector('.uyarilar');
    uy.forEach((x) => { const e = u.el(`<div class="uyari-kutu ${x.tip}" style="cursor:pointer">${u.esc(x.m)} <u>Git →</u></div>`); e.onclick = () => GT.app.git(x.git); k.appendChild(e); });
    return d;
  }

  GT.sayfalar.panel = {
    yilDestek: true,
    ciz(kap, ay) {
      const app = GT.app;
      const veri = veriAylari();
      let yil = app.yil;
      let aylar = yil ? veri.filter((a) => a.slice(0, 4) === yil) : [ay];
      if (yil && !aylar.length) { app.yil = null; yil = null; aylar = [ay]; app.ayDoldur(); }
      const kp = kapanis(ay), yz = Math.round(kp.oran * 100);
      // ödeme işaretleme düğmesi ana sayfada yok (kullanıcı istemedi; Ödemeler sayfasında)
      app.baslik(kap, GT.ozet.baslik(), null, [
        yil ? null : { html: `<span class="mini-halka" style="--o:${yz}%"></span>Kapanış %${yz}`, ipucu: `Kapanış takip listesi · ${kp.dolu}/${kp.toplam} adım`, tik: () => app.popupAc('takip') },
        { yazi: '＋ Yeni ay aç', tik: () => app.yeniAy() },
      ]);
      const cari = veri.length ? veri[veri.length - 1] : app.sonAy();
      if (yil) {
        const n = u.el(`<div class="uyari-kutu mavi bilgi-serit"><b>${yil}</b> yılının toplamları gösteriliyor. <button class="btn kucuk">${u.ayAd(ay)} ayına dön</button></div>`);
        n.querySelector('button').onclick = () => app.ayDegistir(ay);
        kap.appendChild(n);
      } else if (ay !== cari) {
        const n = u.el(`<div class="uyari-kutu mavi bilgi-serit">Şu an <b>${u.ayAd(ay)}</b> görüntüleniyor. Cari (en son) ay <b>${u.ayAd(cari)}</b>. <button class="btn kucuk">Cari aya dön</button></div>`);
        n.querySelector('button').onclick = () => app.ayDegistir(cari);
        kap.appendChild(n);
      }
      if (!yil) { const uy = uyariKutusu(ay); if (uy) kap.appendChild(uy); }

      // iki bölüm (kullanıcı istedi): kutucuklar kısa; tıklanınca karşılaştırma, ayrıntı ve paylaş penceresi
      const kutular = (l) => { const d = u.el('<div class="kutular"></div>'); l.forEach((f) => d.appendChild(f(ay, yil, aylar))); return d; };
      const b1 = bolum('1', 'Ödemeler ve birim fiyatlar', `${donemYazi(ay, yil)} · tutarlar milyon TL · 000 ile tam rakam · KDV dahil`);
      b1.appendChild(ustBolum(ay, yil, aylar));
      b1.appendChild(kutular([botasKutu, cngKutu, maliyetKutu, kademeKutu]));
      kap.appendChild(b1);
      const b2 = bolum('2', 'Trend, TÜFE, hizmet bedelleri ve tedarikçiler', 'kutucuğa tıklayınca karşılaştırma, ayrıntı ve paylaş açılır');
      b2.appendChild(kutular([trendKutu, tufeKutu, hizmetKutu, tedarikciKutu]));
      kap.appendChild(b2);
      // kendi tablon (kullanıcı istedi): alanları sola / yukarı taşıyıp değerleri seçerek tablo kurulur
      if (GT.serbestTablo) {
        const b3 = bolum('3', 'Kendi tablon', 'alanları sola (satır) ya da yukarı (sütun) taşıyın · değerleri seçin · seçimler bu cihazda saklanır');
        b3.appendChild(GT.serbestTablo.kutu(ay, yil, aylar));
        kap.appendChild(b3);
      }
    },
  };
  /** Ana sayfa bölümü: numaralı başlık şeridi + içerik */
  function bolum(no, baslik, alt) {
    return u.el(`<section class="ana-bolum"><header class="bolum-bas"><span class="no">${no}</span><h2>${u.esc(baslik)}</h2>${alt ? `<span class="alt">${u.esc(alt)}</span>` : ''}</header></section>`);
  }
})();
