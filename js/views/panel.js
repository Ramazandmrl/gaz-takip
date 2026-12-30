/* Ana sayfa (v23, kullanıcı istedi): sade, iki bölüm, kutucuklar ve ayrıntı pencereleri.
   1 Ödemeler ve birim fiyatlar
     - tek çerçeve: ödenecek toplam; çizginin altında Botaş toplamı (altında küçük 18 / 25 tutarları) ve LNG / CNG toplamı;
       çerçeveye tıklanınca "Ödenecek toplam" penceresi: ay şeridi ("‹ Önceki ay", "Yılın tamamı", "Önceki yıllar") ve
       ödeme planı (üstte Botaş toplamı, altında 18 / 25; sonra LNG / CNG; açıklama sütunu yok).
     - sağ üstte "Hızlı bilgi": gaz birim fiyatı (penceresinde yıllar açılıp kapanır) ve TÜFE (yalnız oran; TÜFE penceresi açılır)
     - kutucuklar: Botaş ödemeleri, LNG/CNG ödemeleri, kademelere göre alış (ortalama maliyet v23'te kaldırıldı)
   2 Trend, TÜFE, hizmet bedelleri ve tedarikçiler: kutucuklar (tedarikçiler penceresinde tedarikçi → il → lokasyon ağacı)
   ("Kendi tablon" bölümü v23'te kullanıcı isteğiyle kaldırıldı.)
   Tutarlar milyon TL; "000" düğmesi o tabloyu / kutucuğu / pencereyi tam TL yapar (v19'daki gibi, kullanıcı istedi; saklanmaz).
   Kutucuğa tıklanınca pencere açılır: üstte seçenekler, "000" ve Paylaş. Pencere seçimleri saklanır (gt.pn.<ad>).
   "Önceki aylar" görünümü (Botaş, LNG/CNG, kademe): aylar yan yana, en çok 12 ay; ▲▼ küçük, aylar arasında; fark sütunu yok;
   daha eski yıllar üstte kapalı (+ / − ile açılır). Botaş penceresinde "Fiyat farkı", LNG/CNG'de "Alış (Sm3)" isteğe bağlı eklenir.
   Botaş penceresi şirket (il) bazında ödenecek tutar ve 18 / 25 taksitleri; dönem faturası ve işaretleme Ödemeler sayfasında.
   Ana sayfada ödeme işaretleme yok. Ana sayfada hiçbir şey sayfanın ayını değiştirmez; ay yalnız üstteki takvim ve ‹ › oklarıyla
   değişir. Takvimden "yılın tamamı" seçilirse aynı sayfa o yılın toplamlarını gösterir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const ok = (v) => typeof v === 'number' && isFinite(v);

  function uyarilar(ay) {
    // veri kontrolünün hata ve uyarıları (GT.kontrol); bilgi seviyesi ve ödenmemiş revize sayısı ana sayfada gösterilmez
    // (kullanıcı ana sayfayı sade istedi; tam liste "Veri Kontrolü" penceresinde)
    const l = GT.kontrol.onemli(ay).map((b) => ({ tip: b.sev === 'hata' ? 'kirmizi' : '', m: b.m, git: b.git }));
    if (!GT.gh.ayarli()) l.push({ tip: 'mavi', m: 'GitHub yedeklemesi kurulmadı: veriler yalnızca bu cihazda. Telefondan erişim ve yedek için kurun.', git: 'ayarlar' });
    else if (GT.sync.durum === 'hata') l.push({ tip: 'kirmizi', m: 'Son senkron başarısız: ' + GT.sync.mesaj, git: 'ayarlar' });
    return l;
  }

  /** Kapanış takip ilerlemesi */
  function kapanis(ay) {
    // v27: kapanış konuları şirketlere ve "Tümü"ne göre (GT.takip); yalnız tamamlananlar sayılır
    return GT.takip.ilerleme(ay);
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
  let kdvC = 1; // v75: pencere çizilirken KDV hariç çarpanı (ipucundaki tam TL de seçime uysun)
  const tamT = (v) => (ok(v) ? ` title="${tl(v * kdvC)} TL"` : '');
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
  const satirSinif = (t) => ({ grup: 'grup-satir', alt: 'alt-satir', genel: 'genel', diger: 'diger', ek: 'ek-satir' }[t] || '');
  const modelTip = (t) => ({ grup: 'grup', alt: 'alt', genel: 'toplam', ek: 'alt' }[t] || '');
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

  // ---- aylar matrisi (v23, kullanıcı istedi): "önceki ay" gidebildiği kadar, en çok 12 ay; fark sütunu yok, ▲▼ küçük ve aylar
  //      arasında; 12 aydan eski yıllar üstte kapalı (+ / − ile açılır, kapalı yıl tek sütunda yıl toplamı) ----
  /** Sütun grupları (en yeni yıl solda): son 12 ayın yılları açık, daha eskileri kapalı. yk: { yıl: 'a' açık | 'k' kapalı }.
      Açık yıl son 12 aydaki aylarını, tamamı eskiyse bütün aylarını gösterir */
  function matrisGruplari(son, yk) {
    const tum = veriAylari().filter((a) => a <= son), son12 = tum.slice(-12);
    return Array.from(new Set(tum.map((a) => a.slice(0, 4)))).sort().reverse().map((y) => {
      const l = tum.filter((a) => a.slice(0, 4) === y).reverse(), ic = l.filter((a) => son12.includes(a));
      const acik = yk && yk[y] ? yk[y] === 'a' : ic.length > 0;
      return { y, l, acik, aylar: acik ? (ic.length ? ic : l) : [] };
    });
  }
  const aralikYaz = (l) => (l.length === 1 ? ay3(l[0]) : `${ay3(l[l.length - 1])}–${ay3(l[0])}`); // l: en yeni başta
  /** Aylar matrisi görünümü: satırlar × aylar (en yeni ay solda). satirlar: [{ ad, alt, tip, nokta, ted, v(aylar), f (bu satırın
      biçimi), mik (miktar: tam TL ipucu yok) }]; f: rakam biçimi; tutarMi: hücrede tam TL ipucu. → { aciklama, icerik, model } */
  function matrisGorunum({ ay, yil, son, D, ilk, satirlar, f, tutarMi = true, birim, baslik, alt, dosya, ortalama = false }) {
    // ortalama: değerler oran / fiyat (kapalı yıl sütunu yıl ortalaması; s.v ağırlıklı ortalamayı kendisi hesaplar)
    const kAd = ortalama ? 'Ort.' : 'Toplam', kYazi = ortalama ? 'ortalaması' : 'toplamı';
    const gr = matrisGruplari(son, D.yk), veri = veriAylari();
    const sut = gr.flatMap((g) => (g.acik ? g.aylar.map((a, i) => ({ a, y: g.y, yb: i === 0 })) : [{ y: g.y, l: g.l, kapali: true, yb: true }]));
    const sec = (c) => !yil && !c.kapali && c.a === ay;
    const deger = (s, c) => (c.kapali ? s.v(c.l) : s.v([c.a]));
    const onceki = (s, c) => { if (c.kapali) return null; const p = u.ayKaydir(c.a, -1); return veri.includes(p) ? s.v([p]) : null; };
    const fs = (s) => s.f || f;
    const cls = (c, i) => [sec(c) ? 'secili' : '', c.kapali ? 'kapali' : '', c.yb && i ? 'yb' : ''].filter(Boolean).join(' ');
    const yilBas = gr.map((g, i) => `<th colspan="${g.acik ? g.aylar.length : 1}" class="fd-yil${i ? ' yb' : ''}" scope="colgroup"><button type="button" class="fd-ac" data-yt="${g.y}" data-ac="${g.acik ? 1 : 0}" aria-expanded="${g.acik}" title="${g.acik ? `${g.y}: tek sütunda yıl ${kYazi}` : `${g.y}: ayları aç`}">${g.acik ? '−' : '+'}</button>${g.y}<small>${g.acik ? aralikYaz(g.aylar) : `${g.l.length} ay ${kYazi}`}</small></th>`).join('');
    const ayBas = sut.map((c, i) => `<th class="${cls(c, i)}" title="${u.esc(c.kapali ? `${c.y} ${kYazi} (${aralikYaz(c.l)})` : u.ayAd(c.a))}">${c.kapali ? `${kAd}<small>${aralikYaz(c.l)}</small>` : ay3(c.a)}</th>`).join('');
    const govde = satirlar.map((s) => `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th>${sut.map((c, i) => { const v = deger(s, c); return `<td class="${cls(c, i)}"${tutarMi && !s.mik ? tamT(v) : ''}>${dgUst(v, onceki(s, c))}${fs(s)(v)}</td>`; }).join('')}</tr>`).join('');
    const acikAy = sut.filter((c) => !c.kapali).map((c) => c.a).reverse();
    const kapaliYil = gr.filter((g) => !g.acik).length;
    return {
      aciklama: [acikAy.length ? `<b>${u.esc(donemAdi(acikAy))}</b> · ${acikAy.length} ay` : '', 'en yeni ay solda', '▲▼ önceki aya göre', birim, kapaliYil ? 'eski yıllar kapalı (+ ile açılır)' : ''].filter(Boolean).join(' · '),
      icerik: `<div class="tablo-kap"><table class="pn-tablo pn-matris fd-yilli" style="--n:${sut.length}"><thead><tr class="fd-yillar"><th>Yıl</th>${yilBas}</tr><tr class="fd-aylar"><th>${u.esc(ilk)}</th>${ayBas}</tr></thead><tbody>${govde}</tbody></table></div>`,
      model: () => ({
        ust: GT.ozet.baslik(), baslik, alt: `${alt} · ▲▼ önceki aya göre`,
        bolumler: [{
          kolonlar: [{ ad: ilk }].concat(sut.map((c) => ({ ad: c.kapali ? `${c.y} ${kYazi} (${aralikYaz(c.l)})` : ayKisa(c.a) }))),
          satirlar: satirlar.map((s) => ({ tip: modelTip(s.tip), h: [modelAdT(s)].concat(sut.map((c) => Object.assign({ y: fs(s)(deger(s, c)), vurgu: sec(c) }, GT.paylas.degisim(deger(s, c), onceki(s, c))))) })),
        }],
        dosya,
      }),
    };
  }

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
  /** Birim rozeti (v25, kullanıcı istedi: her kutuda ve pencerede rakamların TL mi Sm3 mü olduğu ilk bakışta anlaşılsın).
      B: pencerenin birimi (birimAl); verilmezse milyon ve tam birlikte yazılır (kabın 000 düğmesi seçer) */
  const rz = (tur, ek = '', B = null) => u.birimRozet(tur, ek, B ? B.id === 'tam' : 'iki');
  /** Sürükleme tutamacı (v25, kullanıcı istedi): kutunun yeri tutup sürükleyerek ya da ok tuşlarıyla değiştirilir */
  const tasiBtn = (ad) => `<button type="button" class="tasi-btn" data-tasi aria-label="${u.esc(ad)}: yerini değiştir (sürükleyin ya da ok tuşlarıyla taşıyın)" title="Tutup sürükleyerek yerini değiştirin"><span aria-hidden="true">⠿</span></button>`;
  /** Boyut tutamacı (v26, kullanıcı istedi): kutunun sağ alt köşesinden tutup sürükleyerek büyütülür / makul ölçüde küçültülür */
  const boyutBtn = (ad) => `<button type="button" class="boyut-btn" data-boyut aria-label="${u.esc(ad)}: boyutunu değiştir (sürükleyin ya da ok tuşlarıyla; çift tık ilk boyut)" title="Köşeden tutup sürükleyerek büyütün / küçültün · çift tıklayınca ilk boyutuna döner"><span aria-hidden="true"></span></button>`;
  /** Kutucuk: başlık, kısa tablo; tıklanınca ayrıntı penceresi (ac(tamAcik)). tam: tutar / miktar içeriyorsa "000" düğmesi.
      birim: başlıktaki birim rozeti (rz); sk: sıralama anahtarı (kutunun yeri sürüklenerek değişir, sıra saklanır; köşeden
      boyutu değişir); arac: başlıkta ek düğmeler (data-ku-arac içinde; tıklanınca pencere açılmaz) */
  function kutu({ sinif = '', sk = '', baslik, alt, govde, ac, tam: tamVar, birim = '', arac = '', ipucu = 'karşılaştır · ayrıntı · paylaş ›' }) {
    const k = u.el(`<div class="kutu ${sinif}" role="button" tabindex="0" aria-label="${u.esc(baslik)}: ayrıntı"${sk ? ` data-sk="${sk}"` : ''}${tamVar ? ' data-tam-kap' : ''}>
      <div class="ku-bas">${sk ? tasiBtn(baslik) : ''}<h3>${u.esc(baslik)}</h3>${birim ? `<span class="ku-birim">${birim}</span>` : ''}${arac}${tamVar ? tamBtn() : ''}<span class="ku-ok" aria-hidden="true">›</span></div>
      ${alt ? `<div class="ku-alt">${alt}</div>` : ''}<div class="ku-govde">${govde}</div><div class="ku-ipucu">${ipucu}</div>${sk ? boyutBtn(baslik) : ''}</div>`);
    const acil = () => ac(k.classList.contains('tam-acik'));
    k.addEventListener('click', (e) => { if (e.target.closest('[data-tasi],[data-boyut],[data-ku-arac]')) return; if (tamCevir(e)) return; acil(); });
    k.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === k) { e.preventDefault(); acil(); } });
    return k;
  }

  // ---- Kutuların yerini değiştirme (v25, kullanıcı istedi): tutamaçtan tutup sürükle (fare ve dokunmatik) ya da tutamaç
  //      seçiliyken ok tuşları; sıra bu cihazda saklanır (gt.panelSira: { kap adı: [anahtarlar] }), "Varsayılan sıra" ile döner ----
  const SIRA = 'gt.panelSira';
  const siraOku = () => { try { const v = JSON.parse(localStorage.getItem(SIRA) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const siraOgeleri = (kap) => Array.from(kap.children).filter((c) => c.dataset.sk);
  // sıra ya da boyut değişince düzen araçları güncellenir (tek dinleyici; sayfa her çizildiğinde yeniden eklenmez)
  document.addEventListener('gt-sira', () => document.querySelectorAll('.duzen-arac').forEach((d) => { if (d.guncelle) d.guncelle(); }));
  // v33: ekran kilidi değişince iki düğme de (bölüm 1 başlığındaki ve hızlı bilgideki) aynı durumu gösterir
  document.addEventListener('gt-ekran-kilit', () => {
    document.querySelectorAll('.duzen-arac').forEach((d) => { if (d.guncelle) d.guncelle(); });
    document.querySelectorAll('.hizli-bilgi.ray').forEach((r) => { if (r.yenile) r.yenile(); });
  });

  // ---- Düzen araçları. v27'deki "Düzeni aç / Kaydet" kilidi v28'de kaldırıldı (kullanıcı istedi: kutularda aç / kapa olmasın):
  //      ⠿ ve köşe tutamacı her zaman görünür, değişiklik kendiliğinden saklanır; "Varsayılan düzen" sorarak ilk düzene döndürür.
  //      Kilit yalnız Hızlı bilgide var. sayfa: { sira(ad) → bool, sk(anahtar) → bool } o sayfanın kayıtları ----
  const ANA_SAYFA = { ad: 'ana', sira: (ad) => !/^od/.test(ad), sk: (k) => !/^od-/.test(k) };
  const sayfaDegisti = (sayfa) => Object.keys(siraOku()).some(sayfa.sira) || Object.keys(boyutOku()).some(sayfa.sk);
  function duzenSifirla(sayfa) {
    const s = siraOku(), b = boyutOku();
    Object.keys(s).forEach((k) => { if (sayfa.sira(k)) delete s[k]; });
    Object.keys(b).forEach((k) => { if (sayfa.sk(k)) delete b[k]; });
    if (Object.keys(s).length) localStorage.setItem(SIRA, JSON.stringify(s)); else localStorage.removeItem(SIRA);
    boyutYaz(b);
  }
  // ---- v29 (kullanıcı istedi): Ödemeler sayfasında düzen kilidi geri geldi (ana sayfada yok). Kilitliyken ⠿ ve köşe tutamaçları
  //      gizli; "Düzen kilitli · aç" ile açılır, değişiklikten sonra "Kilitle" ile kapanır. Açıkken "Geri al": bu açılıştaki
  //      değişiklikleri geri alır; bu açılışta değişiklik yoksa bir önceki kilitlemeden önceki düzene döner (en çok 5 adım).
  //      Saklama: gt.duzenKilit.<ad> ('0' açık), gt.duzenOnce.<ad> (açıldığı andaki düzen), gt.duzenGecmis.<ad> (önceki düzenler) ----
  const DK = 'gt.duzenKilit.', DO = 'gt.duzenOnce.', DG = 'gt.duzenGecmis.';
  const jsonOku = (k, v) => { try { const x = JSON.parse(localStorage.getItem(k)); return x === null || x === undefined ? v : x; } catch (e) { return v; } };
  const duzenKilitli = (sayfa) => GT.app.anaKilitli() || localStorage.getItem(DK + sayfa.ad) !== '0'; // v60: ana kilit kapalıyken düzen de kapalı
  const duzenSayfalari = {}; // ad → sayfa (düzen aracı çizilmiş sayfalar)
  /** Düzeni kilitler; açıkken değişen düzenin önceki hâli geçmişe yazılır */
  function duzenKilitle(sayfa) {
    const once = jsonOku(DO + sayfa.ad, null), simdi = duzenAl(sayfa);
    if (once && !duzenAyni(once, simdi)) { const g = duzenGecmis(sayfa).concat([once]).slice(-5); localStorage.setItem(DG + sayfa.ad, JSON.stringify(g)); }
    localStorage.removeItem(DO + sayfa.ad);
    localStorage.removeItem(DK + sayfa.ad);
  }
  /** v60: ana kilit ve Çıkış: açık kalan bütün düzen kilitlerini kapatır (js/kilit.js) */
  function hepsiniKilitle() {
    for (const k of Object.keys(localStorage).filter((x) => x.startsWith(DK) && localStorage.getItem(x) === '0')) { const s = duzenSayfalari[k.slice(DK.length)]; if (s) duzenKilitle(s); else localStorage.removeItem(k); }
    if (localStorage.getItem(HB_KILIT) === '0') localStorage.setItem(HB_KILIT, '1');
    document.dispatchEvent(new CustomEvent('gt-ekran-kilit'));
  }
  /** Sayfanın o anki düzeni (yalnız o sayfanın sıra ve boyut kayıtları; anahtarlar sıralı: karşılaştırılabilir) */
  function duzenAl(sayfa) {
    const s = siraOku(), b = boyutOku(), r = { s: {}, b: {} };
    Object.keys(s).sort().forEach((k) => { if (sayfa.sira(k)) r.s[k] = s[k]; });
    Object.keys(b).sort().forEach((k) => { if (sayfa.sk(k)) r.b[k] = b[k]; });
    return r;
  }
  function duzenKoy(sayfa, r) {
    duzenSifirla(sayfa);
    const s = Object.assign(siraOku(), (r && r.s) || {}), b = Object.assign(boyutOku(), (r && r.b) || {});
    if (Object.keys(s).length) localStorage.setItem(SIRA, JSON.stringify(s)); else localStorage.removeItem(SIRA);
    boyutYaz(b);
  }
  const duzenAyni = (a, b) => JSON.stringify(a || { s: {}, b: {} }) === JSON.stringify(b || { s: {}, b: {} });
  const duzenGecmis = (sayfa) => { const l = jsonOku(DG + sayfa.ad, []); return Array.isArray(l) ? l : []; };
  /** Geri alınacak düzen: bu açılışta değişiklik varsa açıldığı andaki düzen, yoksa geçmişteki son düzen */
  function geriHedef(sayfa) {
    if (duzenKilitli(sayfa)) return null;
    const once = jsonOku(DO + sayfa.ad, null), simdi = duzenAl(sayfa);
    if (once && !duzenAyni(once, simdi)) return { r: once, tur: 'oturum' };
    const g = duzenGecmis(sayfa);
    return g.length ? { r: g[g.length - 1], tur: 'gecmis' } : null;
  }
  /** Bölüm başlığındaki küçük düzen aracı: ipucu ve "Varsayılan düzen" (sorar; düzen değişmemişse pasif).
      kilit: true ise kilit / geri al düğmeleri (Ödemeler); kok: kilitliyken "duzen-kilitli" sınıfı alan kap */
  function duzenAraci(sayfa = ANA_SAYFA, { kilit = false, kok = null } = {}) {
    // v33 (kullanıcı istedi): ana sayfada ekran kilidi. Kilit kapalıyken (🔒) kutular taşınmaz, boyutlandırılmaz; açıkken (🔓) değişir.
    // Hızlı bilgideki kilit düğmesiyle aynı kayıt (gt.hbKilit)
    const ekran = !kilit && sayfa === ANA_SAYFA, oz = GT.app.girisOz();
    duzenSayfalari[sayfa.ad] = sayfa;
    const d = u.el(`<span class="duzen-arac${kilit ? ' kilitli-mod' : ''}${ekran ? ' ekran-mod' : ''}" role="group" aria-label="Kutuların düzeni">
      <span class="sira-ipucu">⠿ tutup sürükleyerek yerini, sağ alt köşeden boyutunu değiştirin</span>
      ${kilit ? `<button type="button" class="btn kucuk duzen-geri" data-duzen="geri"${oz}>↶ Geri al</button>` : ''}
      <button type="button" class="btn kucuk duzen-sifirla" data-duzen="sifirla"${oz} title="Kutuları ilk yerlerine ve ilk boyutlarına döndürür (sorar)">↺ Varsayılan düzen</button>
      ${kilit ? `<button type="button" class="btn kucuk duzen-kilit" data-duzen="kilit"${oz}></button>` : ''}
      ${ekran ? `<button type="button" class="btn kucuk duzen-kilit ekran-kilit" data-duzen="ekran"${oz}></button>` : ''}</span>`);
    d.guncelle = () => {
      const sf = d.querySelector('[data-duzen="sifirla"]');
      sf.disabled = !sayfaDegisti(sayfa);
      sf.title = sf.disabled ? 'Düzen zaten varsayılan' : 'Kutuları ilk yerlerine ve ilk boyutlarına döndürür (sorar)';
      if (ekran) {
        const kl = hbKilitli(), eb = d.querySelector('[data-duzen="ekran"]');
        d.classList.toggle('acik', !kl);
        // v36 (kullanıcı istedi): düğme durumu gösterir — kilitliyken "🔒 Kilitli", açıkken "🔓 Açık"
        eb.innerHTML = kl ? '<span aria-hidden="true">🔒</span> Kilitli' : '<span aria-hidden="true">🔓</span> Açık';
        eb.classList.toggle('ana', !kl);
        eb.setAttribute('aria-pressed', String(kl));
        eb.title = kl ? 'Ekran kilitli. Kutuları taşımak, boyutlandırmak ve hızlı bilgi konularını değiştirmek için tıklayıp açın' : 'Ekran açık. Kutular yanlışlıkla taşınmasın diye kilitlemek için tıklayın';
      }
      if (!kilit) return;
      const kl = duzenKilitli(sayfa), kb = d.querySelector('[data-duzen="kilit"]'), gb = d.querySelector('[data-duzen="geri"]');
      d.classList.toggle('acik', !kl);
      if (kok) kok.classList.toggle('duzen-kilitli', kl);
      kb.innerHTML = kl ? '<span aria-hidden="true">🔒</span> Kilitli' : '<span aria-hidden="true">🔓</span> Açık';
      kb.classList.toggle('ana', !kl);
      kb.setAttribute('aria-pressed', String(kl));
      kb.title = kl ? 'Düzen kilitli. Kutuların yerini ve boyutunu değiştirmek için tıklayıp açın' : 'Düzen açık. Değişiklikleri saklayıp kilitlemek için tıklayın';
      const h = geriHedef(sayfa);
      gb.disabled = !h;
      gb.title = !h ? 'Geri alınacak değişiklik yok' : h.tur === 'oturum' ? 'Kilidi açtıktan sonra yaptığınız değişiklikleri geri alır' : 'Bir önceki düzene döner';
    };
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-duzen]');
      if (!b || b.disabled || !GT.app.anaKontrol()) return;
      const tur = b.dataset.duzen;
      if (tur === 'sifirla') {
        if (!(await u.onay('Kutular ilk yerlerine ve ilk boyutlarına dönsün mü?\nBu sayfada yaptığınız yer ve boyut değişiklikleri silinir.', { baslik: 'Varsayılan düzen', evet: 'Varsayılana dön' }))) return;
        duzenSifirla(sayfa); GT.app.ciz(); u.toast('Varsayılan düzene dönüldü', 'ok');
      } else if (tur === 'ekran') {
        ekranKilitDegis(true);
        const nb = d.querySelector('[data-duzen="ekran"]'); if (nb) nb.focus();
      } else if (tur === 'kilit') {
        if (duzenKilitli(sayfa)) {
          localStorage.setItem(DK + sayfa.ad, '0');
          localStorage.setItem(DO + sayfa.ad, JSON.stringify(duzenAl(sayfa)));
          d.guncelle();
          u.toast('Düzen açık: kutuları taşıyabilir, köşeden boyutlandırabilirsiniz', 'ok');
        } else {
          duzenKilitle(sayfa);
          d.guncelle();
          u.toast('Düzen kilitlendi', 'ok');
        }
        const nb = d.querySelector('[data-duzen="kilit"]'); if (nb) nb.focus();
      } else if (tur === 'geri') {
        const h = geriHedef(sayfa);
        if (!h) return;
        if (h.tur === 'gecmis') localStorage.setItem(DG + sayfa.ad, JSON.stringify(duzenGecmis(sayfa).slice(0, -1)));
        duzenKoy(sayfa, h.r);
        localStorage.setItem(DO + sayfa.ad, JSON.stringify(duzenAl(sayfa)));
        GT.app.ciz();
        u.toast(h.tur === 'oturum' ? 'Değişiklikler geri alındı' : 'Önceki düzene dönüldü', 'ok');
      }
    });
    d.guncelle();
    return d;
  }
  /** Saklanan sırayı uygular; saklı listede olmayan (yeni) kutular varsayılan yerlerine göre sona eklenir */
  function siraUygula(kap, ad) {
    const l = siraOku()[ad];
    if (!Array.isArray(l)) return;
    const og = siraOgeleri(kap), m = new Map(og.map((e) => [e.dataset.sk, e]));
    const sira = l.filter((k) => m.has(k)).map((k) => m.get(k)).concat(og.filter((e) => !l.includes(e.dataset.sk)));
    sira.forEach((e) => kap.appendChild(e));
  }
  function siraKaydet(kap, ad, varsayilan) {
    const s = siraOku(), l = siraOgeleri(kap).map((e) => e.dataset.sk);
    if (l.join('|') === varsayilan.join('|')) delete s[ad]; else s[ad] = l;
    if (Object.keys(s).length) localStorage.setItem(SIRA, JSON.stringify(s)); else localStorage.removeItem(SIRA);
    document.dispatchEvent(new CustomEvent('gt-sira'));
  }
  /** Kabın kutularını sürüklenebilir yapar. ad: saklama adı. kaydet(sira): sırayı kendisi saklar (hızlı bilgi konuları);
      dikey: alt alta liste (imleç kutunun üst yarısındaysa önüne) */
  function siralanabilir(kap, ad, { kaydet, dikey = false, kompakt = 0 } = {}) {
    const varsayilan = siraOgeleri(kap).map((e) => e.dataset.sk);
    if (!kaydet) siraUygula(kap, ad);
    kap.dataset.sira = ad;
    const sakla = () => (kaydet ? kaydet(siraOgeleri(kap).map((e) => e.dataset.sk)) : siraKaydet(kap, ad, varsayilan));
    // klavye: tutamaç seçiliyken ← ↑ öne, → ↓ arkaya
    kap.addEventListener('keydown', (e) => {
      const h = e.target.closest('[data-tasi]');
      if (!h || !['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) return;
      const el = h.closest('[data-sk]');
      if (!el || el.parentElement !== kap) return;
      e.preventDefault(); e.stopPropagation();
      const og = siraOgeleri(kap), i = og.indexOf(el), geri = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
      const j = geri ? i - 1 : i + 1;
      if (j < 0 || j >= og.length) return;
      if (geri) kap.insertBefore(el, og[j]); else kap.insertBefore(el, og[j].nextSibling);
      sakla();
      h.focus();
    });
    kap.addEventListener('pointerdown', (e) => {
      const h = e.target.closest('[data-tasi]');
      if (!h || (e.button !== undefined && e.button !== 0)) return;
      const el = h.closest('[data-sk]');
      if (!el || el.parentElement !== kap) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      // v30 (kullanıcı istedi: Ödemeler'de taşıma kolay olsun): kompakt kapta sürüklerken bütün kutular kısa şerit olur
      // (yalnız başlıkları görünür), sıra bir liste gibi kolayca değişir; bırakınca eski boylarına döner
      const boy = kompakt ? Math.min(r.height, kompakt) : r.height;
      if (kompakt) { kap.style.setProperty('--kompakt', kompakt + 'px'); kap.classList.add('tasima-kompakt'); }
      const yer = document.createElement('div');
      yer.className = 'tasi-yer'; yer.style.width = r.width + 'px'; yer.style.height = boy + 'px';
      yer.style.gridColumn = getComputedStyle(el).gridColumn; // ızgarada kutu kadar yer (v26; "span n")
      const ilk = siraOgeleri(kap).map((x) => x.dataset.sk).join('|');
      kap.insertBefore(yer, el);
      Object.assign(el.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: boy + 'px', zIndex: 60, pointerEvents: 'none' });
      // üst kap "container" ise fixed onun içine göre konumlanır: ekrandaki yerden sapmayı ölçüp düzelt
      const konumla = (x, y) => {
        const q = el.getBoundingClientRect(), ox = q.left - parseFloat(el.style.left), oy = q.top - parseFloat(el.style.top);
        el.style.left = (x - ox) + 'px'; el.style.top = (y - oy) + 'px';
      };
      konumla(r.left, r.top);
      el.classList.add('tasiniyor');
      document.documentElement.classList.add('tasima-var');
      let sonX = e.clientX, sonY = e.clientY, kaydirma = 0;
      const yerles = () => {
        // imlecin üstünde olduğu kutunun önüne / arkasına; boşluktaysa en yakın kutuya göre. İmleç boş yerin (yer tutucunun)
        // üstündeyse yer değişmez (v30: yer tutucu ile komşu kutu arasında gidip gelmesin)
        const yq = yer.getBoundingClientRect();
        if (sonX >= yq.left && sonX <= yq.right && sonY >= yq.top && sonY <= yq.bottom) return;
        const og = siraOgeleri(kap).filter((x) => x !== el);
        let hedef = null, once = true, enY = Infinity;
        for (const x of og) {
          const q = x.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2;
          const ic = sonX >= q.left && sonX <= q.right && sonY >= q.top && sonY <= q.bottom;
          const d = ic ? -1 : Math.hypot(sonX - cx, sonY - cy);
          // satırı tek başına dolduran (geniş) kutuda önü / arkası imlecin yüksekliğine göre (v30: alt alta dizili kutularda kolay)
          const genis = q.width >= kap.clientWidth * 0.66;
          if (d < enY) { enY = d; hedef = x; once = sonY < q.top ? true : sonY > q.bottom ? false : dikey || genis ? sonY < cy : sonX < cx; }
        }
        if (!hedef) return;
        const yeni = once ? hedef : hedef.nextSibling;
        if (yeni !== yer && yer.nextSibling !== yeni) kap.insertBefore(yer, yeni);
      };
      const kaydir = () => {
        // sayfanın kenarına yaklaşınca sayfa kayar (uzun sayfada aşağıdaki kutuya taşımak için)
        const p = 70, v = sonY < p ? -(p - sonY) / 4 : sonY > innerHeight - p ? (sonY - (innerHeight - p)) / 4 : 0;
        if (v) { window.scrollBy(0, v); konumla(sonX - dx, sonY - dy); yerles(); }
        kaydirma = v ? requestAnimationFrame(kaydir) : 0;
      };
      const hareket = (ev) => {
        sonX = ev.clientX; sonY = ev.clientY;
        konumla(sonX - dx, sonY - dy);
        yerles();
        if (!kaydirma) kaydirma = requestAnimationFrame(kaydir);
      };
      const bitir = () => {
        window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', bitir); window.removeEventListener('pointercancel', bitir);
        if (kaydirma) cancelAnimationFrame(kaydirma);
        kap.insertBefore(el, yer); yer.remove();
        ['position', 'left', 'top', 'width', 'height', 'zIndex', 'pointerEvents'].forEach((k) => { el.style[k] = ''; });
        el.classList.remove('tasiniyor');
        if (kompakt) kap.classList.remove('tasima-kompakt');
        document.documentElement.classList.remove('tasima-var');
        if (siraOgeleri(kap).map((x) => x.dataset.sk).join('|') !== ilk) sakla();
      };
      window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', bitir); window.addEventListener('pointercancel', bitir);
    });
    return kap;
  }

  // ---- Kutuların boyutu (v26, kullanıcı istedi): sağ alt köşeden tutup sürükle → genişlik (24 sütunluk ızgarada adım adım)
  //      ve yükseklik; makul sınırlar: en az ~240 px genişlik (ödenecek / yıl çerçevelerinde 360), en az 150 px yükseklik
  //      (çerçevelerde 200; içerik sığmazsa kutunun içinde kayar). Genişlik yalnız kutular yan yana dizilebiliyorsa değişir
  //      (telefonda kutular tam genişlik). Bu cihazda saklanır (gt.panelBoyut = { anahtar: { s: sütun, h: px } }) ----
  const BOYUT = 'gt.panelBoyut', IZ = 24;
  const boyutOku = () => { try { const v = JSON.parse(localStorage.getItem(BOYUT) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const boyutYaz = (b) => {
    if (Object.keys(b).length) localStorage.setItem(BOYUT, JSON.stringify(b)); else localStorage.removeItem(BOYUT);
    document.dispatchEvent(new CustomEvent('gt-sira'));
  };
  const cerceveMi = (el) => el.matches('.odeme-cerceve, .yil-cerceve');
  const enAzG = (el) => (cerceveMi(el) ? 360 : 240);
  const enAzY = (el) => (cerceveMi(el) ? 200 : 150);
  /** Kabın bir sütunu (boşluk dahil) kaç px; acik: kutular yan yana dizilebiliyor (genişlik değişebilir) */
  function izgaraOlc(kap) {
    const cs = getComputedStyle(kap), g = parseFloat(cs.columnGap) || 0;
    return { g, kol: (kap.clientWidth + g) / IZ, acik: cs.getPropertyValue('--boy-gen').trim() === '1' };
  }
  /** Saklanan boyutu kutuya uygular (genişlik o anki ekrana göre en az sınırına yükseltilir); içerik kutuyla birlikte ölçeklenir */
  function boyutUygula(el, b = boyutOku()) {
    const x = b[el.dataset.sk] || {}, kap = el.parentElement;
    el.style.removeProperty('--sp'); el.style.removeProperty('--h');
    el.classList.remove('boy-h');
    let z = null;
    if (x.s && kap && kap.clientWidth) {
      z = izgaraOlc(kap);
      if (z.acik) el.style.setProperty('--sp', String(Math.min(IZ, Math.max(Math.ceil((enAzG(el) + z.g) / z.kol), x.s))));
    }
    if (x.h) { el.style.setProperty('--h', Math.max(enAzY(el), x.h) + 'px'); el.classList.add('boy-h'); }
    olcekUygula(el, x, z);
  }
  // ---- v27 (kullanıcı istedi): kutu küçülünce içeriği de küçülür (hepsi görünür), büyüyünce büyür. Ölçek = kutunun genişliği /
  //      ilk (varsayılan) genişliği; yükseklik verildiyse ve içerik sığmıyorsa ölçek sığana kadar küçülür. CSS zoom ile
  //      (kutunun çocukları; köşe tutamacı hariç). Kutu ilk boyutundaysa ölçek yok ----
  // v29 (kullanıcı istedi): Ödemeler kutularında rakamlar okunaksız olmasın: içerik en çok %90'a küçülür, sığmayan kısım kutuda kayar
  // v33 (kullanıcı istedi: "masaüstünde kutulardaki yazılar hâlâ küçük"): ana sayfada yazı ilk boyutunun altına inmez. Kutu ilk
  //      genişliğinden darsa içerik yalnız sığmadığı kadar (en çok %85'e) küçülür; kayıtlı yükseklik içerikten azsa kutu içeriğe göre
  //      uzar (CSS: yükseklik en az yükseklik olur). Genişletilen kutuda içerik eskisi gibi büyür. Ödemeler sayfası değişmedi (v29)
  const OLCEK_AZ = 0.5, OLCEK_COK = 1.6, OLCEK_OD = 0.9, OLCEK_ANA = 0.85;
  const olcekAz = (el) => (el.parentElement && el.parentElement.classList.contains('od-sira') ? OLCEK_OD : OLCEK_AZ);
  const anaKutuMu = (el) => !!el.parentElement && !el.parentElement.classList.contains('od-sira');
  /** İçeriğin kutuya sığmayan genişliği (px): kutu ya da gövdesi yana taşıyorsa */
  const tasanGen = (el) => [el, ...el.querySelectorAll(':scope > .ku-govde, :scope > .ku-govde .tablo-kap')].reduce((m, x) => Math.max(m, x.scrollWidth - x.clientWidth), 0);
  function olcekYaz(el, s) {
    if (Math.abs(s - 1) < 0.02) { el.style.removeProperty('--olcek'); el.classList.remove('olcekli'); }
    else { el.style.setProperty('--olcek', s.toFixed(3)); el.classList.add('olcekli'); }
  }
  function olcekUygula(el, x, z) {
    olcekYaz(el, 1);
    const kap = el.parentElement;
    if (!x || (!x.s && !x.h) || !kap || !kap.clientWidth) return;
    let s = 1;
    if (x.s) {
      z = z || izgaraOlc(kap);
      const spv = parseFloat(getComputedStyle(el).getPropertyValue('--sp-v')) || IZ;
      const ilk = Math.min(IZ, spv) * z.kol - z.g, w = el.getBoundingClientRect().width;
      if (z.acik && ilk > 0 && w > 0) s = w / ilk;
    }
    if (anaKutuMu(el)) {
      // ana sayfa (v33): ölçek en az 1; sığmıyorsa yalnız sığacak kadar küçülür (en çok OLCEK_ANA). Yükseklik ölçeği değiştirmez
      s = Math.min(OLCEK_COK, Math.max(1, s));
      olcekYaz(el, s);
      for (let i = 0; i < 4 && s > OLCEK_ANA; i++) {
        const t = tasanGen(el);
        if (t <= 1) break;
        const w = el.clientWidth;
        s = Math.max(OLCEK_ANA, s * (w / Math.max(1, w + t)) - 0.005);
        olcekYaz(el, s);
      }
      return;
    }
    const az = olcekAz(el);
    s = Math.max(az, Math.min(OLCEK_COK, s));
    olcekYaz(el, s);
    if (!x.h) return;
    // yükseklik: içeriğin doğal yüksekliği kutuya sığmıyorsa ölçeği küçült (satır kaymaları için birkaç kez). Ölçeklenmeyen
    // kısım (kenar boşluğu, çerçeve, aralıklar) = doğal yükseklik − ölçeklenen çocukların yüksekliği
    const hedef = el.getBoundingClientRect().height;
    const cocuk = Array.from(el.children).filter((c) => !c.matches('.boyut-btn') && getComputedStyle(c).position !== 'absolute');
    for (let i = 0; i < 6; i++) {
      const as = el.style.alignSelf;
      el.classList.remove('boy-h'); el.style.alignSelf = 'start';
      const H = el.getBoundingClientRect().height, K = cocuk.reduce((t, c) => t + c.getBoundingClientRect().height, 0);
      el.classList.add('boy-h'); el.style.alignSelf = as;
      if (H <= hedef + 0.5 || s <= az) break;
      s = Math.max(az, s * Math.max(0.1, hedef - (H - K)) / Math.max(1, K) - 0.003);
      olcekYaz(el, s);
    }
  }
  /** Kabın kutularına köşeden boyutlandırma (fare, dokunmatik, ok tuşları; çift tık ilk boyut) */
  function boyutlanabilir(kap) {
    const bul = (e) => { const h = e.target.closest && e.target.closest('[data-boyut]'); const el = h && h.closest('[data-sk]'); return el && el.parentElement === kap ? el : null; };
    const kaydet = (el, x) => {
      const b = boyutOku();
      if (x && (x.s || x.h)) b[el.dataset.sk] = x; else delete b[el.dataset.sk];
      boyutYaz(b); boyutUygula(el, b);
    };
    const sutun = (el, z) => Math.round((el.getBoundingClientRect().width + z.g) / z.kol);
    kap.addEventListener('dblclick', (e) => { const el = bul(e); if (!el) return; e.preventDefault(); e.stopPropagation(); kaydet(el, null); });
    kap.addEventListener('keydown', (e) => {
      const el = bul(e);
      if (!el || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation();
      const z = izgaraOlc(kap), x = Object.assign({}, boyutOku()[el.dataset.sk]);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (!z.acik) return;
        const s = Math.max(Math.ceil((enAzG(el) + z.g) / z.kol), Math.min(IZ, sutun(el, z) + (e.key === 'ArrowRight' ? 1 : -1)));
        x.s = Math.min(IZ, s);
      } else x.h = Math.max(enAzY(el), Math.round(el.getBoundingClientRect().height) + (e.key === 'ArrowDown' ? 20 : -20));
      kaydet(el, x);
    });
    kap.addEventListener('pointerdown', (e) => {
      const el = bul(e);
      if (!el || (e.button !== undefined && e.button !== 0)) return;
      e.preventDefault(); e.stopPropagation();
      const z = izgaraOlc(kap), r = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      const s0 = sutun(el, z), minS = Math.min(IZ, Math.ceil((enAzG(el) + z.g) / z.kol));
      const x = Object.assign({}, boyutOku()[el.dataset.sk]);
      let dikey = !!x.h, degisti = false;
      el.classList.add('boyutlaniyor');
      document.documentElement.classList.add('boyut-var');
      const hareket = (ev) => {
        if (z.acik) {
          const s = Math.max(minS, Math.min(IZ, Math.round((r.width + ev.clientX - x0 + z.g) / z.kol)));
          if (s !== s0 || x.s) { x.s = s; degisti = true; }
        }
        const dy = ev.clientY - y0;
        if (Math.abs(dy) > 8) dikey = true;
        if (dikey) { x.h = Math.max(enAzY(el), Math.round(r.height + dy)); degisti = true; }
        boyutUygula(el, { [el.dataset.sk]: x });
      };
      const bitir = () => {
        window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', bitir); window.removeEventListener('pointercancel', bitir);
        el.classList.remove('boyutlaniyor');
        document.documentElement.classList.remove('boyut-var');
        if (degisti) kaydet(el, x); else boyutUygula(el);
      };
      window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', bitir); window.addEventListener('pointercancel', bitir);
    });
    return kap;
  }
  const PN = 'gt.pn.';
  /** Seçenekli ayrıntı penceresi. ciz(D, B) → { gruplar: [{ ad, anahtar, l: [{ v, y, kapali, ipucu }] }], ustSecim (html, en üstte),
      ekSecim (html), aciklama, icerik (html | eleman), not, model, sonra(ic) }. Grup { ek: true, l: [{ anahtar, y }] }: her seçenek
      ayrı aç / kapa ("Sütun ekle"; D[anahtar] '1' | '0'). Tablodaki yıl düğmeleri (data-yt) D.yk'yi değiştirir (aylar matrisi).
      D: pencerenin saklanan seçimleri; B: tutar birimi (milyon TL; "000" ile tam TL, saklanmaz). tamAcik: kutucukta tam TL açıksa pencere de.
      genisAc (v71): pencere geniş açılır, içeriğe göre daralmaz */
  function pencere({ id, baslik, vars = {}, ciz, git, birimVar = true, tamAcik = false, acilinca, birim, genisAc = false }) {
    // birim(D, B): başlığın yanındaki birim rozeti (v25); seçim değişince yenilenir
    const birimYaz = () => (typeof birim === 'function' ? birim(D, birimAl(tam)) : birim || '');
    const D = Object.assign({}, vars);
    try { Object.assign(D, JSON.parse(localStorage.getItem(PN + id) || '{}') || {}); } catch (e) { /* bozuk kayıt: varsayılanlar */ }
    let tam = !!(birimVar && tamAcik);
    const ic = u.el(`<div class="pn${tam ? ' tam-acik' : ''}${genisAc ? ' pn-genis' : ''}" data-pn="${id}"><div class="pn-secenek"></div><div class="pn-arac"><span class="pn-aciklama"></span><span class="pn-sag"></span></div><div class="pn-govde"></div></div>`);
    let son = null;
    const sag = ic.querySelector('.pn-sag');
    if (birimVar) sag.insertAdjacentHTML('beforeend', tamBtn(tam));
    sag.appendChild(GT.paylas.buton(() => son.model()));
    function yenile() {
      son = ciz(D, birimAl(tam));
      ic.querySelector('.pn-secenek').innerHTML = (son.ustSecim || '') + (son.gruplar || []).filter(Boolean).map((g) => `<div class="pn-grup${g.ek ? ' pn-ek' : ''}${g.alt ? ` pn-alt pn-alt${g.alt}` : ''}${g.cls ? ' ' + g.cls : ''}" role="group" aria-label="${u.esc(g.ad)}"><span class="et">${u.esc(g.ad)}${g.etAlt ? `<small>${u.esc(g.etAlt)}</small>` : ''}</span>${g.l.map((o) => {
        if (g.ek) {
          const on = D[o.anahtar] === '1';
          return `<button type="button" class="kd-cip ${on ? 'aktif' : ''}" data-g="${o.anahtar}" data-v="1" data-ek aria-pressed="${on}" title="${u.esc(o.ipucu || (on ? 'Sütunu kaldır' : 'Sütun ekle'))}">${on ? '✓' : '＋'} ${u.esc(o.y)}</button>`;
        }
        const on = String(D[g.anahtar]) === String(o.v);
        return `<button type="button" class="kd-cip ${on ? 'aktif' : ''}" data-g="${g.anahtar}" data-v="${u.esc(o.v)}" aria-pressed="${on}"${o.kapali ? ' disabled' : ''}${o.ipucu ? ` title="${u.esc(o.ipucu)}"` : ''}>${on && g.tik && String(o.v) !== 'T' ? '✓ ' : ''}${u.esc(o.y)}${o.n !== undefined ? ` <small>${o.n}</small>` : ''}</button>`;
      }).join('')}</div>`).join('') + (son.ekSecim || '');
      ic.querySelector('.pn-aciklama').innerHTML = son.aciklama || '';
      const gv = ic.querySelector('.pn-govde');
      gv.innerHTML = '';
      if (typeof son.icerik === 'string') gv.innerHTML = son.icerik; else if (son.icerik) gv.appendChild(son.icerik);
      if (son.not) gv.insertAdjacentHTML('beforeend', `<div class="pn-not">${son.kdvNotu ? kdvNot(son.not, D) : son.not}</div>`); // v75: KDV hariç seçiliyse notta da hariç
      if (son.sonra) son.sonra(ic);
      const mb = ic.closest('.modal');
      if (mb) mb.querySelector('.modal-birim').innerHTML = birimYaz();
    }
    const kaydet = () => localStorage.setItem(PN + id, JSON.stringify(D));
    const secenekte = (el) => ic.querySelector('.pn-secenek').contains(el);
    ic.addEventListener('click', (e) => {
      if (e.target.closest('[data-tam]')) { tam = !tam; tamYaz(ic, tam); yenile(); return; }
      // aylar matrisinde yıl aç / kapa (+ / −): seçim saklanır, odak aynı düğmede kalır
      const yt = e.target.closest('button[data-yt]');
      if (yt) {
        const y = yt.dataset.yt;
        D.yk = Object.assign({}, D.yk, { [y]: yt.dataset.ac === '1' ? 'k' : 'a' }); kaydet(); yenile();
        const nb = ic.querySelector(`button[data-yt="${y}"]`); if (nb) nb.focus();
        return;
      }
      const b = e.target.closest('button[data-g]');
      if (!b || b.disabled || !secenekte(b)) return;
      if (b.hasAttribute('data-ek')) D[b.dataset.g] = D[b.dataset.g] === '1' ? '0' : '1'; else D[b.dataset.g] = b.dataset.v;
      kaydet(); yenile();
    });
    ic.addEventListener('change', (e) => {
      const s = e.target.closest('select[data-g]');
      if (!s || !secenekte(s)) return;
      D[s.dataset.g] = s.value; kaydet(); yenile();
    });
    yenile();
    // git: { yazi, f } ya da birden çok [{ yazi, f }] (v26: tedarikçiler → hizmet bedelleri / tanımlar)
    const gitL = Array.isArray(git) ? git.filter(Boolean) : git ? [git] : [];
    const butonlar = gitL.map((g, i) => ({ yazi: g.yazi, deger: 'git' + i, sayfa: true }));
    return u.modal({ baslik, icerik: ic, genis: true, sigdir: true, butonlar, acilinca, birim: birimYaz() }).then((v) => {
      const i = typeof v === 'string' && v.startsWith('git') ? +v.slice(3) : -1;
      if (gitL[i]) gitL[i].f();
      return D;
    });
  }
  /** Pencerenin saklanan seçimleri (kutucuk da okur: kademe ölçüsü) */
  const pnOku = (id) => { try { return JSON.parse(localStorage.getItem(PN + id) || '{}') || {}; } catch (e) { return {}; } };
  const pnYaz = (id, D) => localStorage.setItem(PN + id, JSON.stringify(D));
  /** Kutucuğu yerinde yeniden çizer (yeri, boyutu ve 000 durumu korunur) */
  function kutuYenile(eski, uret) {
    if (!eski || !eski.isConnected) return;
    const tam = eski.classList.contains('tam-acik'), odak = eski.contains(document.activeElement) ? document.activeElement : null;
    const yeni = uret();
    if (tam) tamYaz(yeni, true);
    eski.replaceWith(yeni);
    boyutUygula(yeni);
    if (odak) { const s = odak.dataset && odak.dataset.olcu ? yeni.querySelector(`[data-olcu="${odak.dataset.olcu}"]`) : null; (s || yeni).focus(); }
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
  /** Botaş: seçili şirketlerin (null = hepsi) ödenecek tutarı, taksitleri ve içindeki fiyat farkı (G) */
  function botasOdeme(aylar, sirketler) {
    let J = 0, G = 0;
    const tk = [];
    for (const a of aylar) {
      const ob = GT.h.odemeBotas(a);
      const l = sirketler ? ob.satirlar.filter((s) => sirketler.includes(s.sirket)) : [ob.toplam];
      for (const x of l) { J += x.J; G += x.G || 0; (x.Jtk || []).forEach((v, i) => { tk[i] = (tk[i] || 0) + v; }); }
    }
    return { J, G, tk };
  }
  /** LNG/CNG: tedarikçinin (null = hepsi) ödenecek tutarı, alışı ve dönem faturası (revize hariç) */
  function cngOdeme(aylar, ted) {
    let toplam = 0, sm3 = 0, donem = 0;
    for (const a of aylar) for (const x of GT.h.odemeCng(a).satirlar) if (!ted || x.ted === ted) { toplam += x.toplam; sm3 += x.sm3; donem += x.donem; }
    return { toplam, sm3, donem };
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
      v(aylar) ödenecek, tk(aylar) taksitler, ff(aylar) fiyat farkı, sm3(aylar) }. Botaş: 'sirket' şirketler (il) grup başlıklarıyla,
      'grup' yalnız gruplar. LNG/CNG: aylar yalnız tedarikçi sırası için (en çok ödenen üstte) */
  function odemeSatirlari(tur, ayr, son, aylar) {
    if (tur === 'botas') {
      const detay = ayr !== 'grup', l = [];
      const sat = (ad, sl, ek) => Object.assign({ ad, v: (al) => botasOdeme(al, sl).J, tk: (al) => botasOdeme(al, sl).tk, ff: (al) => botasOdeme(al, sl).G }, ek);
      for (const g of sirketYapi(son)) {
        l.push(sat(g.ad, g.sirketler, { alt: `${g.sirketler.length} şirket`, tip: detay ? 'grup' : '' }));
        if (detay) for (const s of g.sirketler) l.push(sat(s, [s], { tip: 'alt', nokta: u.sirketRenk(s) }));
      }
      return l.concat([sat('Toplam', null, { tip: 'genel' })]);
    }
    const tv = tedarikciVerisi(aylar);
    const ilk = ayr === 'detay' ? tv : tv.slice(0, KUTU_SATIR), kalan = ayr === 'detay' ? [] : tv.slice(KUTU_SATIR);
    const l = ilk.map((x) => ({ ad: x.ted, alt: tedGaz(x.ted), ted: true, v: (al) => cngOdeme(al, x.ted).toplam, sm3: (al) => cngOdeme(al, x.ted).sm3, fat: (al) => cngOdeme(al, x.ted).donem }));
    if (kalan.length) {
      const adlar = kalan.map((x) => x.ted);
      l.push({ ad: `Diğer ${kalan.length} tedarikçi`, alt: adlar.join(', '), tip: 'diger', v: (al) => u.sum(adlar, (t) => cngOdeme(al, t).toplam), sm3: (al) => u.sum(adlar, (t) => cngOdeme(al, t).sm3), fat: (al) => u.sum(adlar, (t) => cngOdeme(al, t).donem) });
    }
    return l.concat([{ ad: 'Toplam', tip: 'genel', v: (al) => cngOdeme(al, null).toplam, sm3: (al) => cngOdeme(al, null).sm3, fat: (al) => cngOdeme(al, null).donem }]);
  }
  const ODEME_TUR = {
    botas: {
      baslik: 'Botaş ödemeleri', ilk: 'Şirket', ayr: [['sirket', 'Şirketler (il)'], ['grup', 'Şirket grupları']],
      not: 'Ödenecek = dönem faturası + önceki ayın fiyat farkı, KDV dahil; 18 / 25 taksitleri Ayarlar\'daki oranlarla (%70 / %30). Dönem faturası, fiyat farkı ve ödeme işaretleme Ödemeler sayfasında.',
      git: { yazi: 'Ayrıntı: Ödemeler sayfası →', f: () => GT.app.git('odemeler') },
    },
    cng: {
      baslik: 'LNG / CNG ödemeleri', ilk: 'Tedarikçi', ayr: [['ozet', 'İlk 4 tedarikçi'], ['detay', 'Tüm tedarikçiler'], ['lok', 'Tedarikçi → il → lokasyon']],
      not: 'Ödenecek = dönem faturası + fiyat farkı (revize), KDV dahil. En çok ödenen tedarikçi üstte. Ödeme ayrıntısı ve işaretleme Ödemeler sayfasında.',
      git: { yazi: 'Ayrıntı: Ödemeler sayfası →', f: () => GT.app.git('odemeler', { odak: 'cng' }) },
    },
  };
  const satirCls = (s) => satirSinif(s.tip) + (s.ted ? ' ted' : '');
  const modelAdT = (s) => (s.ted ? { y: s.alt ? `${s.ad} · ${s.alt}` : s.ad, kalin: true } : modelAd(s));
  /** Ödeme penceresi: bu ay / önceki aylar (aylar yan yana, en çok 12 ay) / geçen yılın aynı ayı / yıllar yan yana; ayrıntı düzeyi
      seçilir. Botaş'ta "Fiyat farkı", LNG/CNG'de "Alış (Sm3)" isteğe bağlı eklenir (kullanıcı istedi; standartta yok) */
  function odemePencere(tur, ay, yil, aylar, tamAcik) {
    const T = ODEME_TUR[tur], son = aylar[aylar.length - 1];
    const gecen = aylar.map(oncekiYil);
    const yillar = yilListesi(son), oncesi = veriAylari().filter((a) => a <= son);
    const gorunumler = [
      { v: 'bu', y: yil ? `${yil} (${aylar.length} ay)` : u.ayAd(ay) },
      { v: 'onceki', y: yil ? 'Aylar' : 'Önceki aylar', kapali: oncesi.length < 2, ipucu: oncesi.length < 2 ? 'Önceki ay verisi yok' : 'Aylar yan yana, en çok 12 ay (en yeni solda); daha eski yıllar üstte kapalı' },
      { v: 'gecen', y: yil ? 'Önceki yıl ile' : 'Geçen yılın aynı ayı', kapali: !veriVar(gecen), ipucu: veriVar(gecen) ? `${donemAdi(gecen)} ile karşılaştır` : `${donemAdi(gecen)} verisi yok` },
      { v: 'yillar', y: 'Yıllar yan yana', kapali: yillar.length < 2, ipucu: yillar.length < 2 ? 'Önceki yıl verisi yok' : 'Aylar alt alta, yıllar yan yana' },
    ];
    const EK = tur === 'botas' ? { anahtar: 'ff', y: 'Fiyat farkı', ipucu: 'Önceki ayın fiyat farkı (ödenecek tutarın içinde)' } : { anahtar: 'sm3', y: 'Alış (Sm3)', ipucu: 'LNG / CNG alış miktarı' };
    // v26 (kullanıcı istedi: tedarikçilerin TL / Sm3 alış bilgileri LNG/CNG ödemelerinde): dönem faturası da eklenebilir
    const EK2 = tur === 'cng' ? { anahtar: 'fat', y: 'Dönem faturası (TL)', ipucu: 'Dönem alışının faturası, KDV dahil (revize hariç)' } : null;
    return pencere({
      id: 'odeme-' + tur, baslik: T.baslik, vars: Object.assign({ g: 'bu', ayr: T.ayr[0][0], ys: 'Toplam', [EK.anahtar]: '0' }, EK2 ? { [EK2.anahtar]: '0' } : {}), git: T.git, tamAcik,
      birim: (D, B) => rz('tl', 'KDV dahil', B) + (tur === 'cng' && D.g === 'bu' && (D.sm3 === '1' || D.ayr === 'lok') ? rz('sm3', 'alış', B) : tur === 'cng' && D.sm3 === '1' && D.g === 'onceki' ? rz('sm3', 'alış', B) : ''),
      ciz(D, B) {
        if (D.g === 'aylar') D.g = 'onceki'; // v22'deki "Son 12 ay" görünümü "Önceki aylar"a katıldı
        if (!gorunumler.some((o) => o.v === D.g && !o.kapali)) D.g = 'bu';
        if (!T.ayr.some(([v]) => v === D.ayr)) D.ayr = T.ayr[0][0];
        // il → lokasyon kırılımı yalnız seçili dönem görünümünde (diğerlerinde tüm tedarikçiler)
        if (D.ayr === 'lok' && D.g !== 'bu') D.ayr = 'detay';
        const ek = D[EK.anahtar] === '1', ek2 = !!EK2 && D[EK2.anahtar] === '1', lokMu = D.ayr === 'lok';
        const satirlar = odemeSatirlari(tur, lokMu ? 'detay' : D.ayr, son, aylar);
        const ust = GT.ozet.baslik(), donem = donemYazi(ay, yil);
        const alt = (x) => `${x} · ${B.b}, KDV dahil`;
        let r;
        if (D.g === 'bu') r = lokMu ? lokGorunum() : buGorunum();
        else if (D.g === 'onceki') r = oncekiGorunum();
        else if (D.g === 'gecen') r = karsGorunum(gecen);
        else r = yillarGorunum();
        const ekler = D.g === 'bu' && EK2 ? [EK, EK2] : [EK];
        return Object.assign({
          gruplar: [
            { ad: 'Görünüm', anahtar: 'g', l: gorunumler },
            D.g === 'yillar' ? null : { ad: 'Ayrıntı', anahtar: 'ayr', l: T.ayr.filter(([v]) => v !== 'lok' || D.g === 'bu').map(([v, y]) => ({ v, y, ipucu: v === 'lok' ? 'Her tedarikçinin illeri ve lokasyonları: alış (Sm3) ve dönem faturası (TL)' : '' })) },
            (D.g === 'bu' && !lokMu) || D.g === 'onceki' ? { ad: D.g === 'bu' ? 'Sütun ekle' : 'Satır ekle', ek: true, l: ekler } : null,
          ],
          not: T.not,
        }, r);

        // tedarikçi → il → lokasyon (v26): alış (Sm3) ve dönem faturası (TL, KDV dahil) her satırda; ödenecek ve pay tedarikçide
        function lokGorunum() {
          const m = new Map();
          for (const a of aylar) for (const c of GT.h.cngAy(a)) {
            if (c.revize) continue;
            const ted = c.lok.ted || '(tedarikçi yok)', il = c.lok.sirket || '(il yok)', lk = c.lok.lokasyon || '–';
            if (!m.has(ted)) m.set(ted, { sm3: 0, fat: 0, iller: new Map() });
            const x = m.get(ted); x.sm3 += c.T; x.fat += c.V;
            if (!x.iller.has(il)) x.iller.set(il, { sm3: 0, fat: 0, lok: new Map() });
            const y = x.iller.get(il); y.sm3 += c.T; y.fat += c.V;
            const z = y.lok.get(lk) || { sm3: 0, fat: 0 }; z.sm3 += c.T; z.fat += c.V; y.lok.set(lk, z);
          }
          const top = cngOdeme(aylar, null).toplam;
          const sira = tedarikciVerisi(aylar).map((x) => x.ted);
          const tedler = Array.from(m.keys()).sort((a, b) => { const i = sira.indexOf(a), j = sira.indexOf(b); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j) || u.karsilastir(a, b); });
          const satirlarL = [];
          for (const ted of tedler) {
            const x = m.get(ted), od = cngOdeme(aylar, ted).toplam;
            satirlarL.push({ ad: ted, alt: tedGaz(ted), tip: 'grup', ted: true, sm3: x.sm3, fat: x.fat, od });
            Array.from(x.iller.entries()).sort((a, b) => b[1].sm3 - a[1].sm3).forEach(([il, y]) => {
              satirlarL.push({ ad: il, alt: `${y.lok.size} lokasyon`, tip: 'alt', nokta: il === '(il yok)' ? null : u.sirketRenk(il), sm3: y.sm3, fat: y.fat });
              Array.from(y.lok.entries()).sort((a, b) => b[1].sm3 - a[1].sm3).forEach(([lk, z]) => satirlarL.push({ ad: lk, tip: 'lok', sm3: z.sm3, fat: z.fat }));
            });
          }
          const T0 = { sm3: u.sum(tedler, (t) => m.get(t).sm3), fat: u.sum(tedler, (t) => m.get(t).fat) };
          satirlarL.push({ ad: 'Toplam', tip: 'genel', sm3: T0.sm3, fat: T0.fat, od: top });
          const hucreAd = (s) => (s.tip === 'lok' ? `<span class="lok-ad">${u.esc(s.ad)}</span>` : satirAd(s));
          const govde = satirlarL.map((s) => `<tr class="${s.tip === 'lok' ? 'lok-satir' : satirCls(s)}"><th>${hucreAd(s)}</th><td>${B.m(s.sm3)}</td><td${tamT(s.fat)}>${B.f(s.fat)}</td><td class="top"${s.od === undefined ? '' : tamT(s.od)}>${s.od === undefined ? '' : B.f(s.od)}</td><td class="ku-pay">${s.od === undefined || !top ? '' : yuzde(s.od / top) + payBar(s.od / top)}</td></tr>`).join('');
          return {
            aciklama: `<b>${u.esc(donem)}</b> · tedarikçi → il → lokasyon · alış ${B.mb} · tutar ${B.b}, KDV dahil`,
            icerik: tabloHtml(`<th>Tedarikçi → il → lokasyon</th><th>Alış<small>${B.mb}</small></th><th>Dönem faturası<small>${B.b} · KDV dahil</small></th><th>Ödenecek<small>${B.b} · + revize</small></th><th>Pay %</th>`, govde, 'pn-odeme pn-lok'),
            not: 'Alış ve dönem faturası lokasyonların dönem alışından (revize hariç). Ödenecek = dönem faturası + fiyat farkı (revize), tedarikçi satırında. İl = lokasyonun bağlı olduğu dağıtım şirketi.',
            model: () => ({
              ust, baslik: `${T.baslik} · ${donem} · tedarikçi → il → lokasyon`, alt: `alış ${B.mb} · ${B.b}, KDV dahil`,
              bolumler: [{ kolonlar: [{ ad: 'Tedarikçi → il → lokasyon' }, { ad: `Alış (${B.mb})` }, { ad: `Dönem faturası (${B.b})` }, { ad: `Ödenecek (${B.b})` }, { ad: 'Pay %' }],
                satirlar: satirlarL.map((s) => ({ tip: s.tip === 'lok' ? '' : modelTip(s.tip), h: [s.tip === 'lok' ? `   · ${s.ad}` : s.ted ? { y: s.alt ? `${s.ad} · ${s.alt}` : s.ad, kalin: true } : modelAd(s), B.m(s.sm3), B.f(s.fat), s.od === undefined ? '' : B.f(s.od), s.od === undefined || !top ? '' : yuzde(s.od / top)] })) }],
              dosya: `cng-lokasyonlar-${yil || ay}`,
            }),
          };
        }

        function buGorunum() {
          const tk = GT.h.taksitler(son);
          let bas, govde, kolon, satir;
          if (tur === 'botas') {
            // v24 (kullanıcı istedi): eklenen sütun ilgili sütunun yanında: fiyat farkı ödenecek tutarın içinde, hemen sağında
            bas = `<th>${T.ilk}</th><th>Ödenecek<small>${B.b}</small></th>${ek ? `<th class="ek">Fiyat farkı<small>${B.b} · ödenecek içinde</small></th>` : ''}${tk.map((x) => `<th>${u.esc(taksitBaslik(x, yil))}<small>${B.b}</small></th>`).join('')}`;
            govde = satirlar.map((s) => { const v = s.v(aylar), t = s.tk(aylar), g = ek ? s.ff(aylar) : 0; return `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th><td class="top"${tamT(v)}>${B.f(v)}</td>${ek ? `<td class="ek"${tamT(g)}>${B.f(g)}</td>` : ''}${tk.map((_, i) => `<td${tamT(t[i])}>${B.f(t[i] || 0)}</td>`).join('')}</tr>`; }).join('');
            kolon = [{ ad: T.ilk }, { ad: `Ödenecek (${B.b})` }].concat(ek ? [{ ad: `Fiyat farkı (${B.b})` }] : []).concat(tk.map((x) => ({ ad: `${taksitBaslik(x, yil)} (${B.b})` })));
            satir = (s) => [modelAd(s), B.f(s.v(aylar))].concat(ek ? [B.f(s.ff(aylar))] : []).concat(tk.map((_, i) => B.f(s.tk(aylar)[i] || 0)));
          } else {
            const top = cngOdeme(aylar, null).toplam;
            bas = `<th>${T.ilk}</th>${ek ? `<th class="ek">Alış<small>${B.mb}</small></th>` : ''}${ek2 ? `<th class="ek">Dönem faturası<small>${B.b} · KDV dahil</small></th>` : ''}<th>Ödenecek<small>${B.b}</small></th><th>Pay %</th>`;
            govde = satirlar.map((s) => { const v = s.v(aylar), fa = ek2 ? s.fat(aylar) : 0; return `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th>${ek ? `<td class="ek">${B.m(s.sm3(aylar))}</td>` : ''}${ek2 ? `<td class="ek"${tamT(fa)}>${B.f(fa)}</td>` : ''}<td class="top"${tamT(v)}>${B.f(v)}</td><td class="ku-pay">${top ? yuzde(v / top) + payBar(v / top) : '–'}</td></tr>`; }).join('');
            kolon = [{ ad: T.ilk }].concat(ek ? [{ ad: `Alış (${B.mb})` }] : []).concat(ek2 ? [{ ad: `Dönem faturası (${B.b})` }] : []).concat([{ ad: `Ödenecek (${B.b})` }, { ad: 'Pay %' }]);
            satir = (s) => [modelAdT(s)].concat(ek ? [B.m(s.sm3(aylar))] : []).concat(ek2 ? [B.f(s.fat(aylar))] : []).concat([B.f(s.v(aylar)), top ? yuzde(s.v(aylar) / top) : '–']);
          }
          return {
            aciklama: `<b>${u.esc(donem)}</b> · ${B.b} · KDV dahil`,
            icerik: tabloHtml(bas, govde, 'pn-odeme'),
            model: () => ({ ust, baslik: `${T.baslik} · ${donem}`, alt: alt(yil ? `${aylar.length} ay` : `ödemesi ${u.ayAd(u.ayKaydir(ay, 1))}`), bolumler: [{ kolonlar: kolon, satirlar: satirlar.map((s) => ({ tip: modelTip(s.tip), h: satir(s) })) }], dosya: `${tur}-odemeleri-${yil || ay}` }),
          };
        }
        // geçen yılın aynı ayı (yıl görünümünde önceki yıl) ile: iki sütun (yeni dönem solda, v43) ve değişim; fark sütunu yok (kullanıcı istedi)
        function karsGorunum(A) {
          const an = donemAdi(A), bn = yil ? `${yil}` : u.ayAd(ay);
          const g = satirlar.find((s) => s.tip === 'genel'), ga = g.v(A), gb = g.v(aylar);
          const govde = satirlar.map((s) => { const a = s.v(A), b = s.v(aylar); return `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th><td class="top"${tamT(b)}>${B.f(b)}</td><td${tamT(a)}>${B.f(a)}</td>${oranTd(a, b)}</tr>`; }).join('');
          return {
            aciklama: `<b>${u.esc(an)}</b> ile <b>${u.esc(bn)}</b> · ${B.b} · KDV dahil`,
            icerik: `<div class="pn-manset">${u.esc(T.baslik)}: <b>${u.esc(an)}</b> ${B.f(ga)} → <b>${u.esc(bn)}</b> ${B.f(gb)} ${B.b} · ${degisim(gb, ga) || '–'}</div>`
              + tabloHtml(`<th>${T.ilk}</th><th>${u.esc(bn)}<small>${B.b}</small></th><th>${u.esc(an)}<small>${B.b}</small></th><th>Değişim</th>`, govde, 'pn-kars'),
            model: () => ({
              ust, baslik: `${T.baslik} · ${an} ile ${bn}`, alt: alt('karşılaştırma'),
              bolumler: [{ kolonlar: [{ ad: T.ilk }, { ad: `${bn} (${B.b})` }, { ad: `${an} (${B.b})` }, { ad: 'Değişim' }],
                satirlar: satirlar.map((s) => { const a = s.v(A), b = s.v(aylar); return { tip: modelTip(s.tip), h: [modelAdT(s), B.f(b), B.f(a), oranM(a, b)] }; }) }],
              dosya: `${tur}-karsilastirma-${yil || ay}`,
            }),
          };
        }
        // önceki aylar: aylar yan yana (en çok 12 ay), ▲▼ aylar arasında; isteğe bağlı fiyat farkı / alış satırı en altta
        function oncekiGorunum() {
          const ms = tur === 'cng' ? odemeSatirlari(tur, D.ayr, son, oncesi) : satirlar;
          const ekSatir = !ek ? [] : tur === 'botas'
            ? [{ ad: 'Fiyat farkı', alt: 'ödenecek içinde', tip: 'ek', v: (al) => botasOdeme(al, null).G }]
            : [{ ad: 'Alış', alt: B.mb, tip: 'ek', mik: true, f: B.m, v: (al) => cngOdeme(al, null).sm3 }];
          return matrisGorunum({ ay, yil, son, D, ilk: T.ilk, satirlar: ms.concat(ekSatir), f: B.f, birim: `${B.b} · KDV dahil`,
            baslik: `${T.baslik} · aylara göre`, alt: alt(D.ayr === 'grup' ? 'şirket grupları' : tur === 'cng' && D.ayr === 'ozet' ? 'ilk 4 tedarikçi' : T.ilk === 'Şirket' ? 'şirketler (il)' : 'tüm tedarikçiler'), dosya: `${tur}-aylar-${yil || ay}` });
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
  //  Üst bölüm: yıl toplamı ve ödenecek toplam çerçeveleri (altında 18 / 25 ödeme günleri + LNG/CNG); hızlı bilgi sağda
  // =====================================================================
  // =====================================================================
  //  Hızlı bilgi (v26, kullanıcı istedi): sağda yukarıdan aşağıya kendi alanı (belirgin çerçeve ve zemin). Tepesindeki küçük ＋
  //  simgesiyle açılan pencereden konu seçilir; seçilen konu en alta eklenir, alan aşağı doğru uzar. Her konu ayrı kart:
  //  ⠿ ile yeri değişir, ✕ ile çıkar. Seçim bu cihazda saklanır (gt.hbKonular). Varsayılan: gaz birim fiyatı (altında ÖTV,
  //  v25'teki gibi) ve TÜFE. Dar ekranda hızlı bilgi ödeme çerçevelerinin altına iner.
  //  v23-v25 kararları korunur: ana satırlar yalnız "Konut" ve "Serbest tüketici"; ÖTV Konut gibi bir satır (altında hangisi olduğu);
  //  "Fiyatları ÖTV dahil göster" üstte sağda; TÜFE: güncel TÜFE ve altında cari aya etki eden TÜFE (n-2).
  // =====================================================================
  const OTV_DAHIL = 'gt.hbOtv', HB_KONU = 'gt.hbKonular', HB_VARSAYILAN = ['fiyat', 'tufe'];
  const otvDahil = () => localStorage.getItem(OTV_DAHIL) === '1';
  const hbKonular = () => {
    const v = localStorage.getItem(HB_KONU);
    if (v === null) return HB_VARSAYILAN.slice();
    try { const l = JSON.parse(v); return Array.isArray(l) ? l.filter((k, i) => HB[k] && l.indexOf(k) === i) : HB_VARSAYILAN.slice(); } catch (e) { return HB_VARSAYILAN.slice(); }
  };
  const hbKaydet = (l) => localStorage.setItem(HB_KONU, JSON.stringify(l));
  /** Birim yazısının türü (renk için): TL/Sm3 fiyat, Sm3 miktar, TL tutar */
  const birimSinif = (b) => (!b ? '' : b.includes('/') ? 'bk-fiyat' : /Sm3/.test(b) ? 'bk-sm3' : /TL/.test(b) ? 'bk-tl' : 'bk-diger');
  /** Bir bilgi satırı: ad (altında küçük açıklama), değer ve birimi (TL / Sm3 / TL/Sm3 değerin hemen yanında), not */
  const hbOge = ({ hb, kad = '', ad, alt = '', deger, ikinci = null, birim = '', not = '', notSinif = '', sinif = '', ipucu = '', etiket = '' }) => `<button type="button" class="hb-oge ${sinif}" data-hb="${hb}"${kad ? ` data-hb-kad="${u.esc(kad)}"` : ''}${ipucu ? ` title="${u.esc(ipucu)}"` : ''}${etiket ? ` aria-label="${u.esc(etiket)}"` : ''}><span class="hb-ad">${ad}${alt ? `<small>${alt}</small>` : ''}</span><span class="hb-deger">${deger}</span><span class="hb-b ${birimSinif(birim)}">${birim}</span>${ikinci ? `<span class="hb-deger hb-iki">${ikinci.y}</span><span class="hb-b hb-iki bk-kwh">${ikinci.b}</span>` : ''}${not ? `<span class="hb-not${notSinif ? ' ' + notSinif : ''}">${not}</span>` : ''}<span class="hb-ok" aria-hidden="true">›</span></button>`;
  const hbBos = (m) => `<div class="hb-bos">${u.esc(m)}</div>`;
  /** Konuların ortak bağlamı: seçili dönem, son ay, ÖTV dahil mi, milyon birim, fiyat notu */
  function hbBaglam(ay, yil, aylar) {
    const son = yil ? aylar[aylar.length - 1] : ay;
    const kisa = (a) => `${ay3(a)} ${a.slice(0, 4)}`;
    return {
      ay, yil, aylar, son, dahil: otvDahil(), M: birimAl(false),
      // v41 (kullanıcı istedi: değişim net anlaşılsın): değişimin günü ve oranı, yanında son 12 ayın oranı; fiyat geçmişi yoksa programdaki aylardan
      notYaz: (f, id, alan) => {
        if (f.v === null) return '';
        const T = GT.tarife, x = T && id ? T.kisaOzet(id, son, alan, f.v) : null;
        const or = (v) => (T.oranKisa(v) ? `<b class="${v > 0 ? 'artis' : 'azalis'}">${T.oranKisa(v)}</b>` : '<b class="ayn">aynı</b>');
        if (x) return `<span class="hb-dgs"><span>${u.esc(x.tarih)}${x.f === null ? ' ilk kayıt' : ' ' + or(x.f)}</span>${x.y1 === null ? '' : `<span>12 ayda ${or(x.y1)}</span>`}</span>`;
        return f.hepAyni ? 'dönem boyunca değişmedi' : `son değişim ${kisa(f.beri)} ${f.onc === null ? '' : degisim(f.v, f.onc)}`;
      },
    };
  }
  /** Tutar satırı (milyon TL; üzerine gelince tam TL) */
  const hbTL = (c, hb, ad, v, alt = '', not = '', sinif = '') => hbOge({ hb, ad: u.esc(ad), alt: alt ? u.esc(alt) : '', deger: c.M.f(v), birim: 'mn TL', not, sinif, ipucu: ok(v) ? `${tl(v)} TL` : '' });
  const fiyat4 = (v) => (ok(v) ? u.fmt(v, 4) : '–');
  /** Botaş fiyatı, seçili birimde (v42, kullanıcı istedi: Sm3 | kWh): Sm3'te 4, kWh'te 6 hane */
  const fiyatB = (v) => (ok(v) ? u.fmt(GT.birim.al(v), GT.birim.bas(4)) : '–');
  /** "Sm3 + kWh" seçiliyken (v43) hızlı bilgi satırının ikinci rakamı: altta kWh fiyatı */
  const fiyatK = (v) => (GT.birim.iki() && ok(v) ? { y: GT.birim.altYazi(v), b: 'TL/kWh' } : null);
  const HB_GRUP = [
    { ad: 'Fiyatlar ve vergi', r: 'fiyat' }, { ad: 'TÜFE', r: 'tufe' }, { ad: 'Ödemeler', r: 'odeme' }, { ad: 'Alışlar', r: 'alis' }, { ad: 'Takip', r: 'takip' },
  ];
  /** Hızlı bilgiye eklenebilen konular: { grup, ad, aciklama, birim(c), ciz(c) → satırlar, ac(c) → ayrıntı penceresi } */
  const HB = {
    fiyat: {
      grup: 0, ad: 'Gaz birim fiyatı', aciklama: 'Konut ve serbest tüketici, altında ÖTV; son değişim', kwh: true, birim: (c) => GT.birim.rozetKisa(c.dahil ? 'ÖTV dahil' : 'ÖTV hariç'),
      ciz(c) {
        const G = GT.grafik, ak = G.anaKademeler();
        const fiyatlar = ak.map((k) => { const f = G.fiyatOzet(k.id, c.son, c.dahil ? 'top' : 'f1'); return hbOge({ hb: 'fiyat', kad: k.id, ad: u.esc(k.ad), deger: fiyatB(f.v), ikinci: fiyatK(f.v), birim: GT.birim.tek(), not: c.notYaz(f, k.id, c.dahil ? 'top' : 'f1'), ipucu: `${k.ad}: yalnız bu kullanım amacının fiyat değişimleri${c.dahil ? ' (ÖTV dahil)' : ''}` }); }).join('');
        // ÖTV (v25): "ÖTV" Konut gibi satır adı, altında hangi kullanım amacı olduğu; hepsinde aynıysa tek satır
        const kadTum = G.kademeSirasi().filter((id) => G.fiyatAl(id, c.son) !== null);
        const tek = kadTum.length && kadTum.every((id) => G.ayniFiyat(G.fiyatAl(id, c.son, 'o1'), G.fiyatAl(kadTum[0], c.son, 'o1')));
        const otv = (tek ? [{ id: kadTum[0], ad: 'bütün kullanım amaçları' }] : ak).map((k) => { const f = G.fiyatOzet(k.id, c.son, 'o1'); return hbOge({ hb: 'otv', kad: tek ? '' : k.id, ad: 'ÖTV', alt: u.esc(k.ad), deger: fiyatB(f.v), ikinci: fiyatK(f.v), birim: GT.birim.tek(), not: c.notYaz(f, k.id, 'o1'), sinif: 'otv', ipucu: 'ÖTV\'nin aylara göre değişimi' }); }).join('');
        return fiyatlar + otv;
      },
      ac: (c, kad) => GT.grafik.fiyatDetay(c.son, c.dahil ? 'dahil' : 'haric', kad),
    },
    kfiyat: {
      grup: 0, ad: 'Bütün gaz fiyatları', aciklama: 'Her kullanım amacının ve kademenin güncel birim fiyatı', kwh: true, birim: (c) => GT.birim.rozetKisa(c.dahil ? 'ÖTV dahil' : 'ÖTV hariç'),
      ciz(c) {
        const G = GT.grafik, l = G.kademeSirasi().filter((id) => G.fiyatAl(id, c.son) !== null);
        return l.length ? l.map((id) => { const f = G.fiyatOzet(id, c.son, c.dahil ? 'top' : 'f1'); return hbOge({ hb: 'kfiyat', kad: id, ad: u.esc(u.amac(id).amac), alt: u.esc(u.amac(id).alt), deger: fiyatB(f.v), ikinci: fiyatK(f.v), birim: GT.birim.tek(), sinif: 'sik', ipucu: `${G.kademeAd(id)}: yalnız bunun fiyat değişimleri` }); }).join('') : hbBos('Bu ay için fiyat girilmemiş');
      },
      ac: (c, kad) => GT.grafik.fiyatDetay(c.son, c.dahil ? 'dahil' : 'haric', kad),
    },
    hizmet: {
      grup: 0, ad: 'LNG / CNG hizmet bedeli', aciklama: 'Tedarikçi başına ortalama hizmet bedeli ve değişimi', birim: () => u.birimRozet('fiyat', 'KDV hariç'),
      ciz(c) {
        const ref = hizmetRef(c.son), l = hizmetOzet(c.son, ref);
        return l.length ? l.map((x) => hbOge({ hb: 'hizmet', ad: u.esc(x.ted), alt: `${x.n} lokasyon`, deger: fiyat4(x.ort), birim: 'TL/Sm3', sinif: 'sik', not: ref && x.cR ? `${u.esc(ayKisa(ref))}'e göre ${degisim(x.cV, x.cR)}` : '' })).join('') : hbBos('Bu ay için hizmet bedeli yok');
      },
      ac: (c) => hizmetPencere(c.ay, c.yil),
    },
    tufe: {
      grup: 1, ad: 'TÜFE', aciklama: 'Güncel TÜFE ve cari aya etki eden TÜFE (n-2)', birim: () => u.birimRozet('oran', 'aylık'),
      ciz(c) {
        const H = GT.h, uyg = H.tufeUygulanan(c.son), kaynak = H.tufeKaynakAy(c.son), gn = GT.grafik.tufeGuncel(c.son);
        const a0 = GT.S.ana.ayarlar || {}, gec = a0.tufeGecikme === undefined ? 2 : a0.tufeGecikme;
        const gY = gn ? `${u.ayAd(gn.ay)} ${u.fmtYuzde(gn.d, 2)}` : 'girilmedi', uY = uyg === null ? 'girilmedi' : u.fmtYuzde(uyg, 2);
        return hbOge({ hb: 'tufe', sinif: 'tufe', ad: gn ? u.esc(u.ayAd(gn.ay)) : '–', alt: 'güncel TÜFE', deger: gn ? u.fmtYuzde(gn.d, 2) : 'girilmedi',
          not: `cari aya etki eden TÜFE · ${u.esc(u.ayAd(kaynak))} <b>${uY}</b>`, notSinif: 'hb-etki',
          ipucu: `Güncel TÜFE: ${gY} · ${u.ayAd(c.son)} hizmet bedeline etki eden: ${u.ayAd(kaynak)} TÜFE (n-${gec}) · ayrıntı için tıklayın`,
          etiket: `Güncel TÜFE ${gY}; cari aya etki eden ${u.ayAd(kaynak)} ${uY}: ayrıntı` });
      },
      ac: (c) => GT.grafik.tufeDetay(c.son, c.yil),
    },
    tbirik: {
      grup: 1, ad: 'TÜFE birikimli', aciklama: 'Son 12 ay ve yılbaşından bu yana toplam artış', birim: () => u.birimRozet('oran', 'birikimli'),
      ciz(c) {
        const H = GT.h, gn = GT.grafik.tufeGuncel(c.son);
        if (!gn) return hbBos('TÜFE girilmemiş');
        const bir = (l) => (l.every((a) => ok(H.tufeDegisim(a))) ? l.reduce((m, a) => m * (1 + H.tufeDegisim(a)), 1) - 1 : null);
        const s12 = Array.from({ length: 12 }, (_, i) => u.ayKaydir(gn.ay, -i)), y = gn.ay.slice(0, 4);
        const yb = Array.from({ length: +gn.ay.slice(5) }, (_, i) => `${y}-${iki(i + 1)}`);
        const a = bir(s12), b = bir(yb);
        return hbOge({ hb: 'tbirik', ad: 'Son 12 ay', alt: `${ayKisa(s12[11])} – ${ayKisa(gn.ay)}`, deger: a === null ? 'eksik' : u.fmtYuzde(a, 2) })
          + hbOge({ hb: 'tbirik', ad: `${y} yılbaşından`, alt: `Oca – ${ay3(gn.ay)} ${y}`, deger: b === null ? 'eksik' : u.fmtYuzde(b, 2) });
      },
      ac: (c) => GT.grafik.tufeDetay(c.son, c.yil),
    },
    odeme: {
      grup: 2, ad: 'Ödenecek toplam', aciklama: 'Seçili dönemin Botaş ve LNG / CNG ödemesi', birim: () => u.birimRozet('tl', 'KDV dahil'),
      ciz(c) { const t = donemToplam(c.aylar); return hbTL(c, 'odeme', 'Toplam', t.toplam, donemYazi(c.ay, c.yil), '', 'top') + hbTL(c, 'odeme', 'Botaş', t.botas) + hbTL(c, 'odeme', 'LNG / CNG', t.cng); },
      ac: (c) => toplamPencere(c.ay, c.yil, c.aylar, false),
    },
    takvim: {
      grup: 2, ad: 'Ödeme takvimi', aciklama: 'Botaş 18 / 25 taksitleri ve LNG / CNG; sıradaki ödeme renkli', birim: () => u.birimRozet('tl', 'KDV dahil'),
      ciz(c) {
        const h = GT.h, t = donemToplam(c.aylar);
        const tk = h.taksitler(c.ay).map((_, i) => u.sum(c.aylar, (a) => h.odemeBotas(a).toplam.Jtk[i] || 0));
        return odemePlani(c.ay, c.yil, tk, t.cng).map((p) => hbOge({ hb: 'takvim', ad: `${u.esc(p.tarih)}${p.oran ? ` <span class="os-oran">${p.oran}</span>` : ''}`, alt: u.esc(p.alt), deger: c.M.f(p.tutar), birim: 'mn TL', sinif: p.sinif, ipucu: `${p.tamTarih} · ${tl(p.tutar)} TL` })).join('');
      },
      ac: (c) => odemePencere('botas', c.ay, c.yil, c.aylar, false),
    },
    yil: {
      grup: 2, ad: 'Yıl toplamı', aciklama: 'Yılın Botaş ve LNG / CNG ödemeleri', birim: () => u.birimRozet('tl', 'KDV dahil'),
      ciz(c) { const y = c.son.slice(0, 4), l = yilAylari(y, c.son), t = donemToplam(l); return l.length ? hbTL(c, 'yil', `${y} toplamı`, t.toplam, `${l.length} ay`, '', 'top') + hbTL(c, 'yil', 'Botaş', t.botas) + hbTL(c, 'yil', 'LNG / CNG', t.cng) : hbBos('Bu yıl için veri yok'); },
      ac: (c) => toplamPencere(c.son, null, [c.son], false, 'yil'),
    },
    kars: {
      grup: 2, ad: 'Ödeme karşılaştırması', aciklama: 'Önceki ay ve geçen yılın aynı ayı ile', birim: () => u.birimRozet('tl', 'KDV dahil'),
      ciz(c) {
        const veri = veriAylari(), t = donemToplam(c.aylar).toplam, l = [], bu = u.esc(donemYazi(c.ay, c.yil));
        const p = c.yil ? null : u.ayKaydir(c.ay, -1);
        if (p && veri.includes(p)) { const v = donemToplam([p]).toplam; l.push(hbTL(c, 'kars', u.ayAd(p), v, 'önceki ay', `${bu} ${degisim(t, v)}`)); }
        const g = c.aylar.map(oncekiYil);
        if (veriVar(g)) { const v = donemToplam(g).toplam; l.push(hbTL(c, 'kars', donemAdi(g), v, c.yil ? 'önceki yıl' : 'geçen yılın aynı ayı', `${bu} ${degisim(t, v)}`)); }
        return l.join('') || hbBos('Karşılaştırılacak dönem verisi yok');
      },
      ac: (c) => toplamPencere(c.ay, c.yil, c.aylar, false),
    },
    sgrup: {
      grup: 2, ad: 'Botaş · şirket grupları', aciklama: 'Şirket gruplarının Botaş ödemesi', birim: () => u.birimRozet('tl', 'KDV dahil'),
      ciz: (c) => sirketYapi(c.son).map((g) => hbTL(c, 'sgrup', g.ad, botasOdeme(c.aylar, g.sirketler).J, `${g.sirketler.length} şirket`)).join('') + hbTL(c, 'sgrup', 'Toplam', botasOdeme(c.aylar, null).J, '', '', 'top'),
      ac: (c) => odemePencere('botas', c.ay, c.yil, c.aylar, false),
    },
    tedo: {
      grup: 2, ad: 'LNG / CNG · tedarikçiler', aciklama: 'En çok ödenen tedarikçiler', birim: () => u.birimRozet('tl', 'KDV dahil'),
      ciz(c) {
        const l = tedarikciVerisi(c.aylar);
        if (!l.length) return hbBos('Bu dönemde LNG / CNG alışı yok');
        const k = l.slice(KUTU_SATIR);
        return l.slice(0, KUTU_SATIR).map((x) => hbTL(c, 'tedo', x.ted, x.toplam, tedGaz(x.ted))).join('') + (k.length ? hbTL(c, 'tedo', `Diğer ${k.length} tedarikçi`, u.sum(k, (x) => x.toplam)) : '');
      },
      ac: (c) => odemePencere('cng', c.ay, c.yil, c.aylar, false),
    },
    fark: {
      grup: 2, ad: 'Fiyat farkı (revize)', aciklama: 'Ödenecek tutarın içindeki fiyat farkı', birim: () => u.birimRozet('tl', 'KDV dahil'),
      ciz(c) { const g = botasOdeme(c.aylar, null).G, r = u.sum(tedarikciVerisi(c.aylar), (x) => x.revize); return hbTL(c, 'fark', 'Botaş fiyat farkı', g, 'önceki ayın revizesi') + hbTL(c, 'fark', 'LNG / CNG revize', r) + hbTL(c, 'fark', 'Toplam', g + r, '', '', 'top'); },
      ac: (c) => odemePencere('botas', c.ay, c.yil, c.aylar, false),
    },
    alis: {
      grup: 3, ad: 'Alış miktarı', aciklama: 'Botaş + LNG / CNG alış miktarı (Sm3); önceki aya göre', birim: () => u.birimRozet('sm3', 'alış'),
      ciz(c) {
        const V = ilOnbellek(), p = c.yil ? null : u.ayKaydir(c.ay, -1), pv = !!p && veriAylari().includes(p);
        return [['toplam', 'Toplam'], ['botas', 'Botaş'], ['cng', 'LNG / CNG']].map(([k, ad]) => {
          const v = trendDeger(V, k, 'sm3', null, c.aylar);
          return hbOge({ hb: 'alis', ad, deger: c.M.m(v), birim: 'mn Sm3', sinif: k === 'toplam' ? 'top' : '', not: pv ? `${u.esc(u.AYLAR[+p.slice(5) - 1])} ayına göre ${degisim(v, trendDeger(V, k, 'sm3', null, [p]))}` : '' });
        }).join('');
      },
      ac: (c) => { const D = pnOku('trend2'); D.olcu = 'sm3'; pnYaz('trend2', D); return trendPencere(c.ay, c.yil, c.aylar, false); },
    },
    alistl: {
      grup: 3, ad: 'Alış tutarı', aciklama: 'Botaş + LNG / CNG dönem faturası (KDV dahil); önceki aya göre', birim: () => u.birimRozet('tl', 'KDV dahil'),
      ciz(c) {
        const V = ilOnbellek(), p = c.yil ? null : u.ayKaydir(c.ay, -1), pv = !!p && veriAylari().includes(p);
        return [['toplam', 'Toplam'], ['botas', 'Botaş'], ['cng', 'LNG / CNG']].map(([k, ad]) => {
          const v = trendDeger(V, k, 'tl', null, c.aylar);
          return hbOge({ hb: 'alistl', ad, deger: c.M.f(v), birim: 'mn TL', sinif: k === 'toplam' ? 'top' : '', ipucu: ok(v) ? `${tl(v)} TL` : '', not: pv ? `${u.esc(u.AYLAR[+p.slice(5) - 1])} ayına göre ${degisim(v, trendDeger(V, k, 'tl', null, [p]))}` : '' });
        }).join('');
      },
      ac: (c) => { const D = pnOku('trend2'); D.olcu = 'tl'; pnYaz('trend2', D); return trendPencere(c.ay, c.yil, c.aylar, false); },
    },
    kalis: {
      grup: 3, ad: 'Kullanım amacına göre alış', aciklama: 'En çok alınan kullanım amaçları ve payları', birim: () => u.birimRozet('sm3', 'alış'),
      ciz(c) { const v = kademeVerisi(c.aylar, null); return v.l.length ? v.l.slice(0, KUTU_SATIR).map((x) => hbOge({ hb: 'kalis', ad: u.esc(kAd(x.kat)), deger: c.M.m(x.sm3), birim: 'mn Sm3', sinif: 'sik', not: `pay ${yuzde(x.pay)}` })).join('') : hbBos('Bu dönemde Botaş alışı yok'); },
      ac: (c) => kademePencere(c.ay, c.yil, c.aylar, false),
    },
    kapanis: {
      grup: 4, ad: 'Kapanış durumu', aciklama: 'Kapanış takip listesinde tamamlanan adımlar', birim: () => u.birimRozet('oran', 'tamamlanan'),
      ciz(c) { const k = kapanis(c.ay), y = Math.round(k.oran * 100); return hbOge({ hb: 'kapanis', ad: u.esc(u.ayAd(c.ay)), alt: `${k.dolu} / ${k.toplam} adım`, deger: `%${y}`, not: `<span class="ku-bar"><i style="width:${y}%"></i></span>` }); },
      ac: () => GT.app.popupAc('takip'),
    },
    kontrol: {
      grup: 4, ad: 'Veri kontrolü', aciklama: 'Hata ve uyarı sayısı; ilk uyarılar', birim: () => u.birimRozet('adet', 'uyarı'),
      ciz(c) { const l = GT.kontrol.onemli(c.ay), h = l.filter((b) => b.sev === 'hata').length; return hbOge({ hb: 'kontrol', ad: l.length ? `${l.length} uyarı` : 'Sorun yok', alt: h ? `${h} hata` : '', deger: String(l.length), birim: 'adet', sinif: h ? 'hata' : '', not: l.slice(0, 2).map((b) => u.esc(b.m.length > 90 ? b.m.slice(0, 90) + '…' : b.m)).join('<br>') }); },
      ac: (c) => GT.kontrol.ac(c.ay),
    },
  };
  /** Konu kartı: başlık (⠿ · ad · birim · ✕) ve satırlar */
  function hbKart(k, c) {
    const T = HB[k];
    let ic;
    try { ic = T.ciz(c); } catch (e) { console.warn('hızlı bilgi', k, e); ic = hbBos('Hesaplanamadı'); }
    // "fiyat" / "tufe" sınıfları eski adlarla da kalır (v24-v25 düzeni ve testleri)
    return `<section class="hb-kutu hb-kart hb-k-${k}${k === 'fiyat' || k === 'tufe' ? ' ' + k : ''}${k === 'fiyat' && c.dahil ? ' dahil' : ''} g-${HB_GRUP[T.grup].r}" data-sk="${k}" aria-label="${u.esc(T.ad)}">`
      + `<div class="hb-kart-bas">${tasiBtn(T.ad)}<div class="hb-grup">${u.esc(T.ad)} ${T.birim(c)}</div>${T.kwh ? GT.birim.dugme() : ''}<button type="button" class="hb-cikar" data-hb-cikar="${k}" title="Hızlı bilgiden çıkar" aria-label="${u.esc(T.ad)}: hızlı bilgiden çıkar">✕</button></div>${ic}</section>`;
  }
  /** Sağdaki hızlı bilgi alanı: ray.yenile() ile yeniden yazılır (konu eklenince / çıkınca, ÖTV dahil değişince) */
  // v27 (kullanıcı istedi): hızlı bilginin tepesinde kilit. Kilitliyken (varsayılan) konular ✕ ile çıkarılamaz, yeri değişmez,
  // ＋ görünmez; 🔓 ile açılır, 🔒 ile kapanır. Bu cihazda saklanır (gt.hbKilit: '0' açık)
  const HB_KILIT = 'gt.hbKilit';
  const hbKilitli = () => GT.app.anaKilitli() || localStorage.getItem(HB_KILIT) !== '0';
  /** v33 (kullanıcı istedi): ana sayfada bu kilit ekranın kilididir: kilitliyken (🔒) kutular taşınmaz / boyutlandırılmaz ve hızlı bilgi
      konuları değişmez (CSS: .ana-duzen:has(.hizli-bilgi.ray.kilitli)); açıkken (🔓) hepsi değişebilir. Bütün düğmeler güncellenir */
  function ekranKilitDegis(bildir) {
    if (!GT.app.anaKontrol()) return;
    const kl = !hbKilitli();
    localStorage.setItem(HB_KILIT, kl ? '1' : '0');
    document.dispatchEvent(new CustomEvent('gt-ekran-kilit'));
    if (bildir) u.toast(kl ? '🔒 Ekran kilitlendi: kutular taşınmaz, boyutu değişmez' : '🔓 Ekran açık: kutuları ⠿ ile taşıyabilir, sağ alt köşeden boyutlandırabilirsiniz', 'ok');
  }
  /** ekran: true ise (ana sayfa) kilit bütün ekranı kilitler */
  function hizliBilgiRay(ay, yil, aylar, { ekran = false } = {}) {
    const ray = u.el('<aside class="hizli-bilgi ray" aria-label="Hızlı bilgi"></aside>');
    const ciz = () => {
      const c = hbBaglam(ay, yil, aylar), l = hbKonular(), kl = hbKilitli();
      ray.classList.toggle('kilitli', kl);
      const kt = ekran
        ? (kl ? 'Ekran kilitli: kutuları taşımak, boyutlandırmak ya da hızlı bilgi konularını değiştirmek için açın' : 'Ekran açık: kilitlemek için tıklayın')
        : (kl ? 'Kilitli: konuları eklemek, çıkarmak ya da yerini değiştirmek için açın' : 'Açık: kilitlemek için tıklayın');
      const ka = ekran ? (kl ? 'Ekran kilitli: aç' : 'Ekran açık: kilitle') : (kl ? 'Hızlı bilgi kilitli: aç' : 'Hızlı bilgi açık: kilitle');
      ray.innerHTML = `<div class="hb-bas"><span class="hb-bas-ad">Hızlı bilgi <span class="hb-bas-ay">${u.esc(u.ayAd(c.son))}</span></span>`
        + `<button type="button" class="hb-kilit-btn${kl ? '' : ' acik'}" data-hb-kilit${GT.app.girisOz()} aria-pressed="${kl}" title="${kt}" aria-label="${ka}"><span aria-hidden="true">${kl ? '🔒' : '🔓'}</span><span class="hb-kilit-yazi">${kl ? 'Kilitli' : 'Açık'}</span></button>`
        + '<button type="button" class="hb-ekle-btn" data-hb-ekle' + GT.app.girisOz() + ' title="Hızlı bilgiye ekle: konu seçin" aria-label="Hızlı bilgiye ekle" aria-haspopup="dialog"><span aria-hidden="true">＋</span></button><span class="hb-kir" aria-hidden="true"></span>'
        + `<label class="hb-isaret${c.dahil ? ' dahil' : ''}" title="İşaretlenince gaz birim fiyatları ÖTV dahil gösterilir"><input type="checkbox" data-hb-otv${c.dahil ? ' checked' : ''}> Fiyatları ÖTV dahil göster</label></div>`
        + `<div class="hb-liste">${l.map((k) => hbKart(k, c)).join('')}</div>`
        + `<button type="button" class="hb-bos-ekle" data-hb-ekle${GT.app.girisOz()} aria-haspopup="dialog"><b>＋ Hızlı bilgiye ekle</b><small>${l.length ? 'fiyat, TÜFE, ödeme, alış, takip… konuları' : 'Hızlı bilgi boş: göstermek istediğiniz konuları seçin'}</small></button>`;
      siralanabilir(ray.querySelector('.hb-liste'), 'hb', { dikey: true, kaydet: hbKaydet });
    };
    ray.yenile = ciz;
    ray.addEventListener('click', (e) => {
      if (e.target.closest('[data-hb-kilit]')) {
        ekranKilitDegis(ekran); if (!ray.isConnected) ciz();
        const nb = ray.querySelector('[data-hb-kilit]'); if (nb) nb.focus();
        return;
      }
      if (e.target.closest('[data-hb-ekle]')) {
        // kilitliyken yalnız boş alandaki "ekle" görünür: kilidi açıp pencereyi açar
        if (hbKilitli()) { ekranKilitDegis(false); if (hbKilitli()) return; if (!ray.isConnected) ciz(); }
        hbEklePenceresi(ray); return;
      }
      const cx = e.target.closest('[data-hb-cikar]');
      if (cx) {
        if (hbKilitli()) return;
        const k = cx.dataset.hbCikar, l = hbKonular(), i = l.indexOf(k);
        hbKaydet(l.filter((x) => x !== k)); ciz();
        const yeni = ray.querySelectorAll('[data-hb-cikar]'); (yeni[Math.min(i, yeni.length - 1)] || ray.querySelector('.hb-ekle-btn')).focus();
        return;
      }
      if (e.target.closest('[data-tasi]')) return;
      // v42 (kullanıcı istedi): fiyat konusunun tepesinde Sm3 | kWh
      const bd = e.target.closest('[data-birim]');
      if (bd) {
        const kart = bd.closest('[data-sk]').dataset.sk;
        GT.birim.sec(bd.dataset.birim); ciz();
        const nb = ray.querySelector(`[data-sk="${kart}"] [data-birim="${bd.dataset.birim}"]`); if (nb) nb.focus({ preventScroll: true });
        return;
      }
      const b = e.target.closest('[data-hb]');
      if (!b) return;
      const c = hbBaglam(ay, yil, aylar);
      // v39 (kullanıcı istedi): fiyat satırına tıklanınca yalnız o kademenin değişimleri açılır
      if (b.dataset.hb === 'otv') GT.grafik.fiyatDetay(c.son, 'otv', b.dataset.hbKad); else if (HB[b.dataset.hb]) HB[b.dataset.hb].ac(c, b.dataset.hbKad);
    });
    ray.addEventListener('change', (e) => {
      const cb = e.target.closest('[data-hb-otv]');
      if (!cb) return;
      localStorage.setItem(OTV_DAHIL, cb.checked ? '1' : '0');
      ciz();
      const nc = ray.querySelector('[data-hb-otv]'); if (nc) nc.focus();
    });
    ciz();
    return ray;
  }
  /** "Hızlı bilgiye ekle" penceresi: konular gruplar hâlinde; tıklanan konu hemen hızlı bilgiye eklenir (en alta) ya da çıkar */
  function hbEklePenceresi(ray) {
    const ic = u.el('<div class="hb-katalog"></div>');
    const yaz = () => {
      const sec = hbKonular(), c = { dahil: otvDahil() };
      ic.innerHTML = '<p class="hbk-ipucu">Seçtiğiniz konu hızlı bilginin en altına eklenir; tekrar tıklayınca çıkar. Sırasını hızlı bilgide ⠿ ile değiştirebilirsiniz.</p>'
        + HB_GRUP.map((g, gi) => `<div class="hbk-grup g-${g.r}"><h4>${u.esc(g.ad)}</h4><div class="hbk-l">${Object.keys(HB).filter((k) => HB[k].grup === gi).map((k) => {
          const on = sec.includes(k);
          return `<button type="button" class="hbk-oge${on ? ' secili' : ''}" data-konu="${k}" aria-pressed="${on}"><span class="hbk-isaret" aria-hidden="true">${on ? '✓' : '＋'}</span><span class="hbk-ad">${u.esc(HB[k].ad)}<small>${u.esc(HB[k].aciklama)}</small></span>${HB[k].birim(c)}</button>`;
        }).join('')}</div></div>`).join('');
    };
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('[data-konu]');
      if (!b) return;
      const k = b.dataset.konu, l = hbKonular();
      hbKaydet(l.includes(k) ? l.filter((x) => x !== k) : l.concat([k]));
      yaz(); ray.yenile();
      const nb = ic.querySelector(`[data-konu="${k}"]`); if (nb) nb.focus();
    });
    yaz();
    return u.modal({ baslik: 'Hızlı bilgiye ekle', icerik: ic, genis: true, butonlar: [{ yazi: 'Varsayılan konular', deger: 'v' }, { yazi: 'Tamam', tip: 'ana', deger: true }] })
      .then((v) => { if (v === 'v') { localStorage.removeItem(HB_KONU); ray.yenile(); } });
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
  // pencere yıl toplamı kutusundan açılınca ilk görünüm "Yılın tamamı" olur; saklanan seçim değişmez (bir düğmeye basılana kadar)
  let seritGecici = null;
  const seritDurum = () => {
    const v = seritGecici || localStorage.getItem(SERIT_ANAHTAR) || '0';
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
      : `<span class="et">Görünüm</span><button type="button" class="serit-btn" data-s="geri" ${geriVar ? '' : 'disabled'} title="${tamAktif || yillarAktif ? 'Yılın tamamı / önceki yıllar açıkken kullanılmaz' : 'Bir önceki ayı şeride ekle'}">‹ Önceki ay</button>
         <button type="button" class="serit-btn ${tamAktif ? 'aktif' : ''}" data-s="yil" aria-pressed="${tamAktif}" title="${+ay.slice(5) > 1 ? 'Ocak ayına kadar tüm aylar, alt alta' : 'Son 12 ay, alt alta'}">Yılın tamamı</button>
         <button type="button" class="serit-btn ${yillarAktif ? 'aktif' : ''}" data-s="yillar" aria-pressed="${yillarAktif}" ${tyl.length > 1 ? '' : 'disabled'} title="${tyl.length > 1 ? 'Yıllar yan yana: üstte yıllar ve yıl toplamı' : 'Önceki yıl verisi yok'}">Önceki yıllar</button>
         <span class="bosluk"></span>
         <button type="button" class="serit-btn" data-s="sifir" ${sd.n || sd.yil || sd.yillar ? '' : 'disabled'} title="Önceki ayları / yılları gizle">✕ Yalnız bu ay</button>`;
    const yilCip = yillarAktif
      ? `<div class="serit-yillar" role="group" aria-label="Gösterilen yıllar"><span class="et">Yıllar</span>`
        + tyl.map((y) => { const on = sy.includes(y); return `<button type="button" class="kd-cip ${on ? 'aktif' : ''}" data-yil="${y}" aria-pressed="${on}" title="${on ? (sy.length > 1 ? 'Tablodan çıkar' : 'En az bir yıl gösterilir') : 'Tabloya ekle'}">${y} <small>${yilAraligi(y, ay)}</small></button>`; }).join('') + '</div>'
      : '';
    // ödeme planı (seçili ay ya da yıl), v23 (kullanıcı istedi): üstte Botaş toplamı, altında 18 / 25 alt alta; sonra LNG / CNG ve
    // toplam; açıklama sütunu yok
    const tkTutar = h.taksitler(ay).map((_, i) => u.sum(aylar, (a) => h.odemeBotas(a).toplam.Jtk[i] || 0));
    const t = donemToplam(aylar);
    const plan = odemePlani(ay, yil, tkTutar, t.cng);
    const kaydir = GT.S.ana.ayarlar.odemeAyKaydir === undefined ? 1 : GT.S.ana.ayarlar.odemeAyKaydir;
    const planBas = yil ? `${yil} · ${aylar.length} ay` : `${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(u.ayKaydir(ay, kaydir))}`;
    const planSatir = [{ ad: 'Botaş', tip: 'grup', tutar: t.botas }]
      .concat(plan.filter((p) => p.sinif !== 'lng').map((p) => ({ ad: p.tamTarih, oran: p.oran, tip: 'alt', sec: p.sinif === 'siradaki', tutar: p.tutar })))
      .concat([{ ad: 'LNG / CNG', tip: 'grup', tutar: t.cng }]);
    const planHtml = `<h4 class="pn-ara">Ödeme planı · ${u.esc(planBas)}</h4>`
      + tabloHtml(`<th>Ödeme</th><th>Tutar<small>${B.b} · KDV dahil</small></th>`,
        planSatir.map((p) => `<tr class="${satirSinif(p.tip)}${p.sec ? ' secili' : ''}"${p.sec ? ' title="Sıradaki ödeme"' : ''}><th>${u.esc(p.ad)}${p.oran ? ` <span class="os-oran">${p.oran}</span>` : ''}</th><td class="${p.tip === 'grup' ? 'top' : ''}"${tamT(p.tutar)}>${B.f(p.tutar)}</td></tr>`).join('')
        + `<tr class="genel"><th>Toplam</th><td class="top"${tamT(t.toplam)}>${B.f(t.toplam)}</td></tr>`, 'pn-plan dar');
    const html = `<div class="ay-serit pn-serit"><div class="serit-arac">${arac}${tamBtn(tamOn)}</div>${yilCip}${yillarAktif ? yillarHtml : dikey ? dikeyHtml : `<div class="serit-aylar">${ogeler}</div>`}</div>${planHtml}
      <div class="pn-not">Botaş + LNG/CNG ödemeleri, KDV dahil. "‹ Önceki ay" her tıklamada bir ay ekler; ▲▼ önceki aya göre. Botaş ödenecek tutarı iki taksitte ödenir (Ayarlar'daki oranlarla).</div>`;
    // paylaş: ödeme planı + şeritteki aylar ya da yıllar; tutarlar ekrandaki gibi (milyon ya da tam)
    const model = (tamMi) => {
      const P = birimAl(tamMi);
      const bolumler = [{
        baslik: 'Ödeme planı',
        kolonlar: [{ ad: 'Ödeme' }, { ad: `Tutar (${P.b})` }],
        satirlar: planSatir.map((p) => ({ tip: p.sec ? 'vurgu' : modelTip(p.tip), h: [`${p.ad}${p.oran ? ' · ' + p.oran : ''}`, P.f(p.tutar)] }))
          .concat([{ tip: 'toplam', h: ['Toplam', P.f(t.toplam)] }]),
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
  function toplamPencere(ay, yil, aylar, tamAcik, bas) {
    seritGecici = !yil && bas ? bas : null;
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
    const birimYaz = () => { const mb = ic.closest('.modal'); if (mb) mb.querySelector('.modal-birim').innerHTML = rz('tl', 'KDV dahil', birimAl(tamMi())); };
    ic.addEventListener('click', (e) => {
      if (tamCevir(e)) { birimYaz(); const sa = ic.querySelector('.serit-aylar'); if (sa) requestAnimationFrame(() => seritSigdir(sa)); return; }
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
      seritGecici = null;
      if (b.dataset.s === 'geri') seritYaz(Math.max(1, n));
      else if (b.dataset.s === 'yil') seritYaz(sd.yil ? 0 : 'yil');
      else if (b.dataset.s === 'yillar') seritYaz(sd.yillar ? 0 : 'yillar');
      else if (b.dataset.s === 'sifir') seritYaz(0);
      ciz();
    });
    ciz();
    const baslik = seritGecici === 'yil' ? `${ay.slice(0, 4)} yıl toplamı · aylara göre` : 'Ödenecek toplam';
    return u.modal({ baslik, icerik: ic, genis: true, sigdir: true, birim: rz('tl', 'KDV dahil', birimAl(tamMi())), butonlar: [{ yazi: 'Ödemeler sayfası →', deger: 'git', sayfa: true }] })
      .then((v) => { seritGecici = null; gozler.forEach((g) => g.disconnect()); if (v === 'git') GT.app.git('odemeler'); });
  }

  // =====================================================================
  //  v69 (kullanıcı istedi): yıl toplamı ve ödenecek toplam TEK büyük kutu, ortada: seçili dönemin alışı (Sm3) ve ödenecek
  //  tutarı (TL, KDV dahil), Tüm şirketler / Enerya Grubu / B. Marmara Grubu; altta Botaş ve LNG / CNG ayrı, tıklanınca dönem
  //  seçilebilen ayrıntı pencereleri.
  //  v70 (kullanıcı istedi): yıl "‹ 2026 ›" küçük oklarla; altında "Ay": tıklanınca 12 ay açılır, birden çok ay seçilir, seçilmezse
  //  cari ay; dönem A 1Y 3Y 5Y Tüm (3A / 6A / 9A çıktı). Pencerede Şirketler görünümünde grup seçimi (Tüm / Enerya Grubu /
  //  B. Marmara), gruplar açılıp kapanır, gruba ya da şirkete tıklayınca ayrıntı penceresi (kapsamPencere). LNG / CNG'de Sm3 ve
  //  TL payı ayrı ayrı
  //  v71 (kullanıcı istedi): kutunun adı "Enerya ve Büyük Marmara Gaz Hacim Sm3 ve TL Toplamları"; 11 dağıtım şirketi (Nevşehir ve
  //  Niğde tek şirket: Kapadokya); Sm3 solda, TL sağda, büyük; Botaş ve LNG / CNG dahil yazar; 18 / 25 ön ekranda yok. Pencereler
  //  geniş açılır (daralmaz); seçimler iki eşit kutuda (Dönem seçimi | Görünüm seçimi); dönem ve açılan grup / şirket üstte belirgin;
  //  pay neyin %'si olduğunu yazar; LNG / CNG payı; "＋ Sütun ekle"; kullanım amacına göre seçim
  // =====================================================================
  /** Dönem düğmeleri: ay sayısı (1: seçili aylar, 0: hepsi), yazı, ne olduğu */
  const DONEM_DUG = [[1, 'A', 'Ay: "Ay" ile bir ya da birden çok ay seçilir; seçilmezse cari ay'], [12, '1Y', 'Takvim yılı: yılbaşından bu yana'],
    [36, '3Y', 'Bu yıl ve önceki 2 yıl'], [60, '5Y', 'Bu yıl ve önceki 4 yıl'], [0, 'Tüm', 'Verisi olan bütün aylar']];
  const AYT = (a) => u.AYLAR[+a.slice(5) - 1];
  const tamS = (v) => (ok(v) ? ` title="${tl(v)} Sm3"` : '');
  const odemeKaydir = () => (GT.S.ana.ayarlar.odemeAyKaydir === undefined ? 1 : GT.S.ana.ayarlar.odemeAyKaydir);
  const payYaz = (v, t) => (!t ? '–' : Math.abs(v - t) < 0.5 ? '%100' : yuzde(v / t));
  /** 1Y / 3Y / 5Y / Tüm: { al (verisi olan aylar, eskiden yeniye), b, s (ilk / son ay) }. Dayanak ay cari yılda çalışma ayı,
      geçmiş yılda Aralık */
  function donemAraligi(y, n, cari) {
    const s = y === cari.slice(0, 4) ? cari : `${y}-12`;
    const b = n === 12 ? `${y}-01` : n > 12 ? `${+y - n / 12 + 1}-01` : '0000-00';
    return { al: veriAylari().filter((a) => a >= b && a <= s), b, s };
  }
  /** Yılın varsayılan ayı: cari yılda çalışma ayı; geçmiş yılda aynı ay, o ayın verisi yoksa yılın son verili ayı */
  function varsayilanAy(y, cari) {
    const l = yilAylari(y, cari), a = `${y}-${cari.slice(5)}`;
    return l.includes(a) ? a : l[l.length - 1] || a;
  }
  /** Seçim (kutu ve pencereler aynı): D = { y, n, aylar: ['2026-09', …] (seçilen aylar; yoksa cari ay), ayAc ('1': 12 ay açık) }.
      Düğmelerin bıraktığı işaretler: ayTik (tıklanan ay seçime girer / çıkar, A'ya geçilir), aylarSil (seçim kalkar, cari ay) */
  function secimDuzelt(D, cari) {
    const yillar = yilListesi(cari);
    D.y = String(D.y || '');
    if (!yillar.includes(D.y)) D.y = yillar.includes(cari.slice(0, 4)) ? cari.slice(0, 4) : yillar[0] || cari.slice(0, 4);
    if (!Array.isArray(D.aylar)) D.aylar = [];
    const buYil = (a) => a.slice(0, 4) === D.y;
    if (D.ayTik) {
      const a = String(D.ayTik), es = String(D.n) === '1' ? D.aylar.filter(buYil) : [];
      D.aylar = D.aylar.filter((x) => !buYil(x)).concat(es.includes(a) ? es.filter((x) => x !== a) : es.concat(a).sort());
      D.n = '1';
    }
    if (D.aylarSil) { D.aylar = D.aylar.filter((x) => !buYil(x)); D.n = '1'; }
    delete D.ayTik; delete D.aylarSil;
    if (!DONEM_DUG.some(([k]) => String(k) === String(D.n))) D.n = '12';
    if (String(D.n) !== '1' && !donemAraligi(D.y, +D.n, cari).al.length) D.n = '12';
    D.ayAc = D.ayAc === '1' ? '1' : '0';
    return D;
  }
  /** Seçimin ayları ve adı: { al, acik (ay elle seçildi), n, y (başlık), k (aralık), v (veri notu), tek (tek ay) } */
  function secimAylari(D, cari) {
    const n = +D.n, veri = veriAylari();
    if (n === 1) {
      const s = D.aylar.filter((a) => a.slice(0, 4) === D.y && veri.includes(a) && a <= cari).sort();
      const al = s.length ? s : [varsayilanAy(D.y, cari)].filter((a) => veri.includes(a));
      const ad = al.length <= 1 ? u.ayAd(al[0] || varsayilanAy(D.y, cari)) : ayListeYaz(al);
      return { al, acik: s.length > 0, n, y: ad, k: al.length > 1 ? `${al.length} ay seçili` : s.length ? 'seçili ay' : al[0] === cari ? 'cari ay' : 'ay', v: '', tek: al.length === 1 };
    }
    const d = donemAraligi(D.y, n, cari), al = d.al, ys = d.s.slice(0, 4);
    let y, k;
    if (n === 12) { y = ys; k = d.s.endsWith('-12') ? 'Ocak – Aralık' : `Ocak – ${AYT(d.s)}`; }
    else if (n > 12) { y = `${d.b.slice(0, 4)} – ${ys}`; k = `${n / 12} takvim yılı`; }
    else { y = 'Bütün aylar'; k = al.length ? `${u.ayAd(al[0])} – ${u.ayAd(al[al.length - 1])}` : ''; }
    const v = n && al.length && (al[0] !== d.b || al[al.length - 1] !== d.s) ? (al.length === 1 ? `veri yalnız ${u.ayAd(al[0])}` : `veri ${u.ayAd(al[0])} – ${u.ayAd(al[al.length - 1])}`) : '';
    return { al, acik: false, n, y, k, v, tek: false };
  }
  /** Aynı yılın ayları: "Eylül – Kasım 2026", "Temmuz, Eylül – Kasım 2026" */
  function ayListeYaz(al) {
    const m = al.map((a) => +a.slice(5)), r = [];
    for (const x of m) { const g = r[r.length - 1]; if (g && g[1] === x - 1) g[1] = x; else r.push([x, x]); }
    return r.map(([b, s]) => (b === s ? u.AYLAR[b - 1] : `${u.AYLAR[b - 1]} – ${u.AYLAR[s - 1]}`)).join(', ') + ' ' + al[0].slice(0, 4);
  }
  /** Yıl (‹ 2026 ›), Ay (açılır 12 ay, çoklu seçim) ve Dönem (A 1Y 3Y 5Y Tüm) satırları. Düğmeler data-g / data-v taşır:
      pencerede pencere() işler, kutuda kutunun dinleyicisi (ikisi de sonra secimDuzelt) */
  function secimHtml(D, cari, S) {
    const yillar = yilListesi(cari), i = yillar.indexOf(D.y), onceki = yillar[i + 1], sonraki = i > 0 ? yillar[i - 1] : '';
    const okB = (v, sim, ad) => `<button type="button" class="kd-cip sc-ok" data-g="y" data-v="${v || ''}"${v ? '' : ' disabled'} title="${v ? `${ad} yıl: ${v}` : `${ad} yıl yok`}" aria-label="${ad} yıl">${sim}</button>`;
    const ayAcik = D.ayAc === '1', n1 = S.n === 1;
    const ozet = !n1 ? '' : S.al.length > 1 ? `${S.al.length} ay` : S.al[0] ? (S.acik ? AYT(S.al[0]) : `cari: ${AYT(S.al[0])}`) : '';
    const veri = veriAylari();
    const aylar = !ayAcik ? '' : `<span class="sc-aylar">${u.AYLAR.map((ad, k) => {
      const a = `${D.y}-${iki(k + 1)}`, var_ = veri.includes(a) && a <= cari, on = n1 && S.al.includes(a), vs = on && !S.acik;
      return `<button type="button" class="kd-cip sc-a${on ? (vs ? ' sc-varsay' : ' aktif') : ''}" data-g="ayTik" data-v="${a}" aria-pressed="${on && !vs}"${var_ ? '' : ' disabled'} title="${!var_ ? `${ad} ${D.y}: verisi yok` : vs ? `${ad} ${D.y}: cari ay (ay seçilmedi)` : on ? `${ad} ${D.y}: seçimden çıkar` : `${ad} ${D.y}: seçime ekle`}">${ad.slice(0, 3)}</button>`;
    }).join('')}${n1 && S.acik ? '<button type="button" class="kd-cip sc-sil" data-g="aylarSil" data-v="1" title="Seçimi kaldır: cari ay">× Temizle</button>' : ''}</span>`;
    const don = DONEM_DUG.map(([k, y, ip]) => {
      const on = k === S.n, bos = k === 1 ? !yilAylari(D.y, cari).length : !donemAraligi(D.y, k, cari).al.length;
      return `<button type="button" class="kd-cip${on ? ' aktif' : ''}" data-g="n" data-v="${k}" aria-pressed="${on}" title="${u.esc(bos ? 'Bu dönemin verisi yok' : ip)}"${bos ? ' disabled' : ''}>${y}</button>`;
    }).join('');
    return {
      yil: `<span class="sc-yil">${okB(onceki, '‹', 'Önceki')}<b class="sc-yil-ad">${D.y}</b>${okB(sonraki, '›', 'Sonraki')}</span>`,
      ay: `<button type="button" class="kd-cip sc-ay${ayAcik ? ' acik' : ''}" data-g="ayAc" data-ek aria-expanded="${ayAcik}" title="${ayAcik ? 'Ayları kapat' : '12 ayı aç: bir ya da birden çok ay seçilir'}">Ay <span aria-hidden="true">${ayAcik ? '▴' : '▾'}</span>${ozet ? `<small>${u.esc(ozet)}</small>` : ''}</button>${aylar}`,
      don,
    };
  }
  /** Pencere seçimleri (v71, kullanıcı istedi: simetrik seçim alanları): solda "Dönem seçimi" (Yıl, Ay, Dönem), sağda
      "Görünüm seçimi" (sag: satırlar). İki kutu eşit genişlikte; telefonda alt alta */
  function secimKutulari(D, cari, S, sag) {
    const h = secimHtml(D, cari, S);
    return `<div class="sx-iki"><div class="sx-kutu" role="group" aria-label="Dönem seçimi"><div class="sx-bas">Dönem seçimi</div>`
      + `<div class="pn-grup sc-satir" role="group" aria-label="Yıl"><span class="et">Yıl</span>${h.yil}</div>`
      + `<div class="pn-grup sc-satir" role="group" aria-label="Ay"><span class="et">Ay</span>${h.ay}</div>`
      + `<div class="pn-grup" role="group" aria-label="Dönem"><span class="et">Dönem</span>${h.don}</div></div>`
      + `<div class="sx-kutu" role="group" aria-label="Görünüm seçimi"><div class="sx-bas">Görünüm seçimi</div>${sag}</div></div>`;
  }
  /** Seçenek satırı: l [{ v, y, ip, kapali }] */
  const cipSatiri = (ad, anahtar, D, l) => `<div class="pn-grup" role="group" aria-label="${u.esc(ad)}"><span class="et">${u.esc(ad)}</span>${l.map((o) => {
    const on = String(D[anahtar]) === String(o.v);
    return `<button type="button" class="kd-cip${on ? ' aktif' : ''}" data-g="${anahtar}" data-v="${u.esc(o.v)}" aria-pressed="${on}"${o.kapali ? ' disabled' : ''}${o.ip ? ` title="${u.esc(o.ip)}"` : ''}>${u.esc(o.y)}</button>`;
  }).join('')}</div>`;
  /** Kutunun ve pencerelerin seçim düğmesi: data-ek ise aç / kapa, değilse değeri yazar */
  const secimUygula = (D, b) => { const g = b.dataset.g; if (b.hasAttribute('data-ek')) D[g] = D[g] === '1' ? '0' : '1'; else D[g] = b.dataset.v; };

  // ---- dağıtım şirketleri (v71, kullanıcı istedi: 11 dağıtım şirketi; Nevşehir ve Niğde tek şirket, Kapadokya) ----
  /** Aynı şirket koduyla girilmiş iller tek dağıtım şirketidir: kod → ad (bilinmeyen kodda illerin adı birleşir) */
  const BIRLESIK = { 3200: 'Kapadokya' };
  /** Dağıtım şirketleri, programın sırasıyla: [{ ad, sirketler (programdaki il / şirket adları), grup }] */
  function dagitimSirketleri() {
    const tum = GT.h.sirketler(), say = new Map(), l = [], by = new Map();
    tum.forEach((s) => { const k = String(s.sk || ''); if (k) say.set(k, (say.get(k) || 0) + 1); });
    for (const s of tum) {
      const k = String(s.sk || ''), ad = k && say.get(k) > 1 ? BIRLESIK[k] || tum.filter((x) => String(x.sk || '') === k).map((x) => x.ad).join('-') : s.ad;
      if (!by.has(ad)) { const b = { ad, sirketler: [], grup: s.grup }; by.set(ad, b); l.push(b); }
      by.get(ad).sirketler.push(s.ad);
    }
    return l;
  }

  // ---- kullanım amacı (v71, kullanıcı istedi: kullanım amacına göre seçim) ----
  /** 'T' hepsi | 'Konut' / 'Serbest' (o tipteki bütün kullanım amaçları) | 'k:<ad>' tek kullanım amacı. Seçiliyse yalnız Botaş:
      Sm3 o satırların alışı, TL dönem faturası (KDV dahil; fiyat farkı ve taksit yok); LNG / CNG katılmaz */
  const AMAC_TIP = [{ v: 'T', y: 'Tümü', ip: 'Bütün kullanım amaçları; LNG / CNG dahil' }, { v: 'Konut', y: 'Konut', ip: 'Konut tipindeki bütün kullanım amaçları (yalnız Botaş)' },
    { v: 'Serbest', y: 'Serbest tüketici', ip: 'Konut dışındaki bütün kullanım amaçları (yalnız Botaş)' }];
  const amacUyar = (amac, sa) => (!amac || amac === 'T' ? true : amac.startsWith('k:') ? sa.kat === amac.slice(2) : sa.tip === amac);
  const amacAd = (amac) => (!amac || amac === 'T' ? 'Tümü' : amac.startsWith('k:') ? u.amac(amac.slice(2)).ad : amac === 'Konut' ? 'Konut (hepsi)' : 'Serbest tüketici (hepsi)');
  const amacDuzelt = (D, tur) => { if (tur === 'cng' || !(D.amac === 'T' || D.amac === 'Konut' || D.amac === 'Serbest' || /^k:./.test(D.amac || ''))) D.amac = 'T'; D.amacAc = D.amacAc === '1' ? '1' : '0'; };
  /** Dönemde Botaş alışı olan kullanım amaçları (L şirketleri, taşıma hariç): programın sırasıyla (Konut başta), sonra adına göre */
  function donemAmaclari(al, L) {
    const v = new Set();
    for (const a of al) for (const s of botasSirket(L)) for (const sa of GT.h.botasDonem(a, s).satirlar) if (sa.tip !== 'Taşıma' && (sa.sm3 || sa.kdvli)) v.add(sa.kat);
    const sira = GT.grafik.kademeSirasi(), yer = (k) => { const i = sira.indexOf(k); return i < 0 ? 99 : i; };
    return Array.from(v).sort((a, b) => yer(a) - yer(b) || u.karsilastir(u.amac(a).ad, u.amac(b).ad));
  }
  /** Kullanım amacı satırı: Tümü / Konut / Serbest tüketici; "Tek tek ▾" bütün kullanım amaçlarını açar (seçili olan kapalıyken de görünür) */
  function amacSatiri(D, kats) {
    const acik = D.amacAc === '1', tek = /^k:/.test(D.amac || '');
    const cip = (v, y, ip) => { const on = D.amac === v; return `<button type="button" class="kd-cip${on ? ' aktif' : ''}" data-g="amac" data-v="${u.esc(v)}" aria-pressed="${on}" title="${u.esc(ip)}">${u.esc(y)}</button>`; };
    const l = acik ? kats.concat(tek && !kats.includes(D.amac.slice(2)) ? [D.amac.slice(2)] : []) : tek ? [D.amac.slice(2)] : [];
    const tekler = l.map((k) => cip('k:' + k, u.amac(k).ad, `${u.amac(k).ad}: yalnız bu kullanım amacı (Botaş)`)).join('');
    return `<div class="pn-grup sx-amac" role="group" aria-label="Kullanım amacı"><span class="et">Kullanım amacı</span>${AMAC_TIP.map((o) => cip(o.v, o.y, o.ip)).join('')}`
      + `<button type="button" class="kd-cip sx-ac${acik ? ' acik' : ''}" data-g="amacAc" data-ek aria-expanded="${acik}" title="${acik ? 'Kullanım amaçlarını kapat' : 'Kullanım amaçlarını tek tek aç'}">Tek tek <span aria-hidden="true">${acik ? '▴' : '▾'}</span></button>`
      + `${tekler ? `<span class="sx-liste">${tekler}</span>` : ''}</div>`;
  }

  // ---- veri ----
  /** Botaş satırı olan şirketler (LNG / CNG'deki "(il yok)" gibi adlar çıkar) */
  const botasSirket = (L) => { const b = new Set(GT.h.sirketler().map((s) => s.ad)); return L.filter((s) => b.has(s)); };
  const bosX = () => ({ bs: 0, bt: 0, cs: 0, ct: 0, s: 0, t: 0, tk: [] });
  function xTopla(l) {
    const t = bosX();
    for (const x of l) { t.bs += x.bs || 0; t.bt += x.bt || 0; t.cs += x.cs || 0; t.ct += x.ct || 0; (x.tk || []).forEach((v, i) => { t.tk[i] = (t.tk[i] || 0) + v; }); }
    t.s = t.bs + t.cs; t.t = t.bt + t.ct;
    return t;
  }
  /** Aylar boyunca şirket şirket: Map(şirket → { bs Botaş alışı Sm3 (taşıma hariç), bt Botaş ödenecek TL, tk Botaş taksitleri,
      cs LNG/CNG alışı Sm3 (revize hariç), ct LNG/CNG ödenecek TL (revize dahil) }); TL KDV dahil. amac: kullanım amacı (yukarıda) */
  function donemSirket(al, amac = 'T') {
    const H = GT.h, m = new Map(), hepsi = !amac || amac === 'T';
    const r = (s) => { if (!m.has(s)) m.set(s, { bs: 0, bt: 0, tk: [], cs: 0, ct: 0 }); return m.get(s); };
    for (const a of al) {
      if (hepsi) for (const x of H.odemeBotas(a).satirlar) { const o = r(x.sirket); o.bt += x.J; (x.Jtk || []).forEach((v, i) => { o.tk[i] = (o.tk[i] || 0) + v; }); }
      for (const s of H.sirketler()) for (const sa of H.botasDonem(a, s.ad).satirlar) if (sa.tip !== 'Taşıma' && amacUyar(amac, sa)) { const o = r(s.ad); o.bs += sa.sm3; if (!hepsi) o.bt += sa.kdvli; }
      if (hepsi) for (const c of H.cngAy(a)) { const o = r(c.lok.sirket || '(il yok)'); o.ct += c.V; if (!c.revize) o.cs += c.T; }
    }
    return m;
  }
  /** Şirket grupları (kullanıcının adlarıyla): Enerya Grubu, B. Marmara Grubu; birimler: dağıtım şirketleri (Kapadokya tek);
      dönemde verisi olup listede olmayan şirket de eklenir (diger: sayılmaz) */
  function donemGruplari(m) {
    const g = new Map([['Enerya Grubu', []], ['B. Marmara Grubu', []]]), tum = GT.S.ana.sirketler || [];
    const ds = dagitimSirketleri(), bilinen = new Set([].concat(...ds.map((b) => b.sirketler)));
    const ek = Array.from(m.keys()).filter((x) => !bilinen.has(x)).map((x) => ({ ad: x, sirketler: [x], grup: (tum.find((s) => s.ad === x) || {}).grup, diger: x === '(il yok)' }));
    for (const b of ds.concat(ek)) g.get(b.grup === 'Enerya' ? 'Enerya Grubu' : 'B. Marmara Grubu').push(b);
    return Array.from(g, ([ad, birimler]) => ({ ad, birimler, say: birimler.filter((b) => !b.diger).length, sirketler: [].concat(...birimler.map((b) => b.sirketler)) })).filter((x) => x.birimler.length);
  }
  function dsTopla(m, l) {
    const t = { bs: 0, bt: 0, tk: [], cs: 0, ct: 0 };
    for (const s of l) { const o = m.get(s); if (!o) continue; t.bs += o.bs; t.bt += o.bt; t.cs += o.cs; t.ct += o.ct; o.tk.forEach((v, i) => { t.tk[i] = (t.tk[i] || 0) + v; }); }
    t.s = t.bs + t.cs; t.t = t.bt + t.ct;
    return t;
  }

  // ---- ana sayfa kutusu ----
  const TOP_ID = 'ana-toplam';
  /** Kutunun seçimi: yıl, aylar ve 12 ayın açıklığı bu oturumda (çalışma ayı değişince cari yıla döner), dönem düğmesi bu cihazda
      saklanır (ilk: 1Y) */
  function toplamSecim(ay, yil) {
    const d = (GT.app.durum.anaToplam = GT.app.durum.anaToplam || {});
    if (d.ay !== ay) { Object.assign(d, { ay, y: yil ? String(yil).slice(0, 4) : ay.slice(0, 4), aylar: [], ayAc: '0' }); }
    const p0 = pnOku(TOP_ID), p = p0.n;
    d.n = p === undefined ? '12' : String(p);
    d.gor = p0.gor === 's' || p0.gor === 't' ? p0.gor : 'iki'; // v75: Sm3 | TL | Sm3 + TL
    d.kdv = p0.kdv === 'h' ? 'h' : 'd';
    secimDuzelt(d, ay);
    return d;
  }
  const TUR_AD = { toplam: 'Botaş + LNG / CNG', botas: 'Botaş', cng: 'LNG / CNG' };
  // ---- v75 (kullanıcı istedi): "Kdv dahil hariç rakamlarda olsun" ----
  /** TL rakamları programda KDV dahil hesaplanır (net × (1 + KDV oranı)); KDV hariç = dahil ÷ (1 + KDV oranı) */
  const kdvCarpan = (D) => (D && D.kdv === 'h' ? 1 / (1 + GT.h.kdv()) : 1);
  const kdvAd = (D) => (D && D.kdv === 'h' ? 'KDV hariç' : 'KDV dahil');
  const kdvNot = (t, D) => (D && D.kdv === 'h' ? String(t).replace(/KDV dahil/g, 'KDV hariç') : t);
  /** Pencerenin birimi: TL rakamları seçime göre yazılır, Sm3 aynı kalır */
  const kdvB = (B, D) => { const c = kdvCarpan(D); return c === 1 ? B : Object.assign({}, B, { f: (v) => B.m(typeof v === 'number' ? v * c : v) }); };
  /** Dönemin şirket verisinde TL rakamları (ödenecek, taksitler) KDV hariç */
  const kdvOlcek = (m, c) => { if (c === 1) return m; const y = new Map(); for (const [k, o] of m) y.set(k, Object.assign({}, o, { bt: o.bt * c, ct: o.ct * c, tk: (o.tk || []).map((v) => v * c) })); return y; };
  const KDV_SEC = [{ v: 'd', y: 'Dahil', ip: 'TL rakamları KDV dahil' }, { v: 'h', y: 'Hariç', ip: 'TL rakamları KDV hariç (KDV dahil ÷ 1 + KDV oranı)' }];
  /** Paylaşılan tablonun birim yazısı, tekrarsız: "mn Sm3 ve mn TL, KDV dahil" (v75: "Sm3 Sm3 · TL TL" yazıyordu) */
  const birimYazi = (B, D, ss = true, tt = true) => [ss ? B.mb : '', tt ? `${B.b}, ${kdvAd(D)}` : ''].filter(Boolean).join(' ve ');
  const odemeGit = (tur) => ({ yazi: 'Ödemeler sayfası →', f: () => GT.app.git('odemeler', tur === 'cng' ? { odak: 'cng' } : undefined) });
  const KUTU_AD = 'Enerya ve Büyük Marmara Gaz Hacmi ve TL Rakamları'; // v72 (kullanıcı istedi)
  /** Geçen yılın aynı ayları (verisi olanlar) */
  const gecenYil = (al) => { const v = veriAylari(); return al.map((a) => u.ayKaydir(a, -12)).filter((a) => v.includes(a)); };
  /** Kutudaki karşılaştırma: tek ayda önceki ay; birden çok ayda geçen yılın aynı ayları (hepsinin verisi varsa); Tüm'de yok */
  function karsiDonem(S) {
    const al = S.al, v = veriAylari();
    if (!al.length || S.n === 0) return null;
    if (S.tek) { const o = u.ayKaydir(al[0], -1); return v.includes(o) ? { ad: 'önceki aya göre', kisa: 'önceki aya göre', ipucu: u.ayAd(o), al: [o] } : null; }
    const g = gecenYil(al);
    return g.length === al.length ? { ad: 'geçen yılın aynı aylarına göre', kisa: 'geçen yıla göre', ipucu: ayListeYaz(g), al: g } : null;
  }
  /** Dönemin tam adı ve açıklaması (kutunun ve pencerelerin üstünde): { ad: "Ocak – Kasım 2026", alt: "1Y · takvim yılı · 11 ay" } */
  function donemYaz(S) {
    const n = S.n, kis = (DONEM_DUG.find(([k]) => k === n) || [])[1] || '';
    const ad = n === 12 ? `${S.k} ${S.y}` : n === 0 ? S.k || 'Bütün aylar' : S.y;
    const tur = n === 1 ? (S.acik ? (S.al.length > 1 ? `${S.al.length} ay seçili` : 'seçili ay') : 'cari ay') : n === 12 ? 'takvim yılı' : n > 12 ? `${n / 12} takvim yılı` : 'bütün aylar';
    return { ad, alt: `${kis} · ${tur} · ${S.al.length} ay${S.v ? ` · ${S.v}` : ''}` };
  }

  /** v71 / v72 kutu: Sm3 solda, TL sağda; altlarında Enerya Grubu / B. Marmara Grubu ve payı; en altta Botaş ve LNG / CNG.
      v72 (kullanıcı istedi): daha küçük ve sıkı, az yazı; yıl, Ay ve dönem düğmeleri yan yana; dönemin yanında ek küçük yazı yok;
      "gruba tıklayınca" yazısı yok: tıklanabilen grup ayrı renkte, üzerine gelince "tıklayınız" */
  /** v73 (kullanıcı istedi): kutuda şirket seçimi (her bileşim; Sm3 ve TL birlikte toplanır), yıl düğmesi yalnız "2026": tıklanınca
      küçük panel; paylar dolgulu "%" kutucuğu.
      v74 (kullanıcı istedi): kutunun yüzünde şirket renkleri yok; altta solda Sm3 (Botaş, LNG / CNG ve payı), sağda TL (Botaş,
      LNG / CNG ve payı); paneller yukarı açılır, seçimde açık kalır (değişim aşağıda görülür), × ile kapanır; aylar "Aylar ▾" ile
      açılır; çerçeve belirgin, sade renkler (şirket renkleri yok); Paylaş (WhatsApp / E-posta · Resim / Excel) */
  const birimGrup = (b) => (b.grup === 'Enerya' ? 'Enerya Grubu' : 'B. Marmara Grubu');
  /** Seçili dağıtım şirketleri: null hepsi; yoksa ds içinden seçilenler (sıra programın sırası) */
  function seciliBirimler(D, ds) {
    const sk = Array.isArray(D.sk) ? D.sk.filter((x) => ds.some((b) => b.ad === x)) : [];
    D.sk = sk.length && sk.length < ds.length ? sk : [];
    return D.sk.length ? ds.filter((b) => D.sk.includes(b.ad)) : null;
  }
  /** Seçimin adı: grup tam seçiliyse grubun adı; 3 şirkete kadar adları; değilse "5 şirket" */
  function secimAdi(sec, ds) {
    for (const g of ['Enerya Grubu', 'B. Marmara Grubu']) {
      const gl = ds.filter((b) => birimGrup(b) === g);
      if (gl.length === sec.length && gl.every((b) => sec.includes(b))) return g;
    }
    return sec.length <= 3 ? sec.map((b) => b.ad).join(' + ') : `${sec.length} şirket`;
  }
  /** Pay kutucuğu: "%82,6", arkasında payın dolgusu */
  const payKutu = (v, t, ip) => {
    const p = t ? Math.max(0, Math.min(1, v / t)) : 0;
    return `<span class="tc-pay" style="--p:${(p * 100).toFixed(1)}%" title="${u.esc(ip)}">${payYaz(v, t)}</span>`;
  };
  const POP = 'popover' in HTMLElement.prototype ? ' popover="manual"' : '';
  /** Üst çubuğun altı: panel yukarı açılırken bunun üstüne çıkmaz */
  const ustSinir = () => { const h = document.querySelector('header.ust'); return h ? Math.max(8, h.getBoundingClientRect().bottom + 4) : 8; };
  /** v75 (kullanıcı istedi): kutunun üstünde Sm3 | TL | Sm3 + TL ve KDV dahil | hariç; Sm3 seçilince kutu tamamen Sm3, TL seçilince
      tamamen TL, ikisinde ayrımlı görünüm; küçük üst yazı seçime göre değişir; renkler Enerya'nın renkleri (lacivert, petrol mavisi, amber) */
  const GOR_SEC = [['s', 'Sm3', 'Yalnız gaz hacmi (Sm3)'], ['t', 'TL', 'Yalnız tutar (TL)'], ['iki', 'Sm3 + TL', 'Gaz hacmi ve tutar yan yana']];
  function toplamKutusu(ay, yil) {
    const kok = u.el('<div class="toplam-cerceve tc-belirgin" data-tam-kap data-sk="toplam"></div>');
    let acik = '', aylarAcik = false, son = null; // açık küçük panel: 'don' (dönem) | 'sir' (şirket) | ''
    const pay = GT.paylas.buton(() => kutuModel(), '', { ikon: true, ad: KUTU_AD });
    function ciz() {
      const D = toplamSecim(ay, yil), B = IKI, S = secimAylari(D, ay), al = S.al, dy = donemYaz(S);
      const gor = D.gor, gS = gor !== 't', gT = gor !== 's', kc = kdvCarpan(D);
      const ds = dagitimSirketleri(), sec = seciliBirimler(D, ds), hepsi = !sec;
      const m = kdvOlcek(donemSirket(al), kc), gr = donemGruplari(m), tumL = [].concat(...gr.map((g) => g.sirketler));
      const L = hepsi ? tumL : [].concat(...sec.map((b) => b.sirketler));
      const T = dsTopla(m, L), TT = hepsi ? T : dsTopla(m, tumL), kr = karsiDonem(S);
      const K = kr ? (() => { const mk = kdvOlcek(donemSirket(kr.al), kc); return dsTopla(mk, hepsi ? Array.from(mk.keys()) : L); })() : null;
      // satırlar: hepsi → gruplar; 2–6 şirket → şirketler; daha çoğu → grupların seçilen kısmı; tek şirket → satır yok
      let R = [];
      if (hepsi) R = gr.map((g) => ({ kp: 'g:' + g.ad, ad: g.ad, alt: `${g.say} şirket`, x: dsTopla(m, g.sirketler) }));
      else if (sec.length > 1 && sec.length <= 6) R = sec.map((b) => ({ kp: 'b:' + b.ad, ad: b.ad, alt: b.sirketler.length > 1 ? b.sirketler.join(' + ') : '', x: dsTopla(m, b.sirketler) }));
      else if (sec.length > 6) {
        R = gr.map((g) => {
          const bl = g.birimler.filter((b) => D.sk.includes(b.ad));
          return bl.length ? { kp: 'g:' + g.ad, ad: g.ad, alt: `${bl.length} / ${g.say} şirket`, x: dsTopla(m, [].concat(...bl.map((b) => b.sirketler))) } : null;
        }).filter(Boolean);
      }
      const secAd = hepsi ? '' : secimAdi(sec, ds), kimin = hepsi ? 'toplam' : 'seçilen şirketlerin toplam';
      son = { dy, hepsi, secAd, R, T, TT, say: hepsi ? ds.length : sec.length, m, gr, sec, D };
      const yan = (sm) => {
        const v = sm ? T.s : T.t, f = sm ? B.m : B.f, tam = sm ? tamS : tamT, tt = sm ? 'Sm3' : 'TL';
        const sat = R.map((r) => {
          const x = sm ? r.x.s : r.x.t;
          return `<div class="tc-d" data-kp="${u.esc(r.kp)}" role="button" tabindex="0" title="${u.esc(r.ad)}: ayrıntı için tıklayınız">`
            + `<span class="tc-d-ad">${u.esc(r.ad)}<span class="tc-ok" aria-hidden="true">›</span><span class="tc-tikla" aria-hidden="true">tıklayınız</span>${r.alt ? `<small>${u.esc(r.alt)}</small>` : ''}</span>`
            + `<span class="tc-d-v"${tam(x)}>${f(x)}</span>${payKutu(x, v, `Pay: ${kimin} ${tt} içindeki payı`)}</div>`;
        }).join('');
        const fark = K ? degisim(v, sm ? K.s : K.t) : '';
        const oran = hepsi ? '' : `<div class="tc-oran">tüm şirketler içinde ${payKutu(v, sm ? TT.s : TT.t, `Pay: 11 şirketin toplam ${tt} içindeki payı`)}</div>`;
        return `<div class="tc-yan ${sm ? 'sm3' : 'tl'}"><div class="tc-yan-sol">
          <div class="tc-yan-bas"><span class="tc-yan-ad">${sm ? 'Gaz hacmi' : 'Tutar'}</span>${sm ? rz('sm3', 'alış') : rz('tl', kdvAd(D))}</div>
          <div class="tc-buyuk"${tam(v)}><b>${f(v)}</b> <span class="tc-bb">${sm ? B.mb : B.b}</span></div>
          ${fark ? `<div class="tc-fark" title="${u.esc(kr.ad + ': ' + kr.ipucu)}">${fark} <small>${kr.kisa}</small></div>` : ''}${oran}</div>
          ${sat ? `<div class="tc-dag">${sat}</div>` : ''}
        </div>`;
      };
      // altta: solda Sm3 (Botaş, LNG / CNG), sağda TL (Botaş, LNG / CNG); her satır kendi penceresini açar
      const kaynak = (sm) => {
        const v = sm ? T.s : T.t, f = sm ? B.m : B.f, tam = sm ? tamS : tamT, tt = sm ? 'Sm3' : 'TL', bb = sm ? B.mb : B.b;
        const sat = (tur, adK, x) => `<div class="tc-ks" role="button" tabindex="0" data-tk="${tur}" title="${adK}: ayrıntı için tıklayınız" aria-label="${adK} ${tt}: ayrıntı">`
          + `<span class="tc-ks-ad">${adK}<span class="tc-ok" aria-hidden="true">›</span><span class="tc-tikla" aria-hidden="true">tıklayınız</span></span>`
          + `<span class="tc-ks-v"${tam(x)}><b>${f(x)}</b> <small>${bb}</small></span>${payKutu(x, v, `${tt} payı: ${kimin} ${tt} içindeki payı`)}</div>`;
        return `<div class="tc-kaynak2 ${sm ? 'sm3' : 'tl'}">${sat('botas', 'Botaş', sm ? T.bs : T.bt)}${sat('cng', 'LNG / CNG', sm ? T.cs : T.ct)}</div>`;
      };
      // seçim satırı: [2026 ▾] [Tüm şirketler · 11 ▾] · Botaş + LNG / CNG · TL KDV dahil
      const sirketIpucu = ds.map((b) => (b.sirketler.length > 1 ? `${b.ad} (${b.sirketler.join(' + ')})` : b.ad)).join(', ');
      const yilDug = `<button type="button" class="tc-pdug tc-yil-dug${acik === 'don' ? ' acik' : ''}" data-pac="don" aria-expanded="${acik === 'don'}" aria-haspopup="dialog" title="Yıl, ay ve dönem seçimi">${u.esc(D.y)}<span class="tc-ac" aria-hidden="true">▾</span></button>`;
      const sirDug = `<button type="button" class="tc-pdug tc-sir-dug${acik === 'sir' ? ' acik' : ''}${hepsi ? '' : ' secili'}" data-pac="sir" aria-expanded="${acik === 'sir'}" aria-haspopup="dialog" title="${u.esc(hepsi ? `Şirket seçimi · ${ds.length} dağıtım şirketi: ${sirketIpucu}` : `Seçilen: ${sec.map((b) => b.ad).join(', ')}`)}">`
        + `${u.esc(hepsi ? `Tüm şirketler · ${ds.length}` : secAd)}<span class="tc-ac" aria-hidden="true">▾</span></button>`;
      const kapatX = (ad) => `<button type="button" class="ikon-btn kapat tc-pop-x" data-pkapat title="Kapat (Esc)" aria-label="${ad} panelini kapat"><span aria-hidden="true">${u.simge('kapat')}</span></button>`;
      let pan = '';
      if (acik === 'don') {
        const sc = secimHtml(Object.assign({}, D, { ayAc: '1' }), ay, S), ai = sc.ay.indexOf('<span class="sc-aylar">');
        const ayListe = ai < 0 ? '' : sc.ay.slice(ai);
        const veri = veriAylari(), taban = al[al.length - 1] || varsayilanAy(D.y, ay);
        const adim = (d) => { let a = taban; for (let i = 0; i < 400; i++) { a = u.ayKaydir(a, d); if (a > ay || (veri.length && a < veri[0])) return ''; if (veri.includes(a)) return a; } return ''; };
        const oa = adim(-1), sa = adim(1);
        const ayOk = (a, sim, ad) => `<button type="button" class="kd-cip sc-ok" data-g="ayOk" data-v="${a}"${a ? '' : ' disabled'} title="${a ? `${ad} ay: ${u.ayAd(a)}` : `${ad} ay yok`}" aria-label="${ad} ay">${sim}</button>`;
        const secSay = S.n === 1 && S.acik ? S.al.length : 0;
        pan = `<div class="tc-pop tc-pop-don"${POP} role="dialog" aria-label="Dönem seçimi">${kapatX('Dönem')}`
          + `<div class="tp-sat tp-ilk"><span class="tp-kume"><span class="tp-et">Yıl</span>${sc.yil}</span>`
          + `<span class="tp-kume"><span class="tp-et">Ay</span><span class="sc-yil">${ayOk(oa, '‹', 'Önceki')}<b class="tp-ay${S.tek ? '' : ' soluk'}">${u.esc(u.ayAd(taban))}</b>${ayOk(sa, '›', 'Sonraki')}</span></span></div>`
          + `<div class="tp-sat"><span class="tp-kume"><span class="tp-et">Dönem</span><span class="tc-donem" role="group" aria-label="Dönem">${sc.don}</span></span>`
          + `<button type="button" class="kd-cip tp-aylar-ac${aylarAcik ? ' acik' : ''}" data-paylar aria-expanded="${aylarAcik}" title="${aylarAcik ? 'Ayları kapat' : '12 ayı aç: bir ya da birden çok ay seçilir'}">Aylar${secSay > 1 ? ` · ${secSay}` : ''} <span aria-hidden="true">${aylarAcik ? '▴' : '▾'}</span></button></div>`
          + `${aylarAcik ? `<div class="tp-aylar">${ayListe}</div>` : ''}</div>`;
      } else if (acik === 'sir') {
        const grD = (g) => { const gl = ds.filter((b) => birimGrup(b) === g); return { g, gl, on: !hepsi && gl.length === sec.length && gl.every((b) => sec.includes(b)) }; };
        const gd = ['Enerya Grubu', 'B. Marmara Grubu'].map(grD).filter((x) => x.gl.length);
        pan = `<div class="tc-pop tc-pop-sir"${POP} role="dialog" aria-label="Şirket seçimi: birden çok şirket seçilebilir, Sm3 ve TL birlikte toplanır">${kapatX('Şirket')}`
          + `<div class="tp-sat tp-grp"><button type="button" class="tc-sc tum${hepsi ? ' aktif' : ''}" data-skv="T" aria-pressed="${hepsi}">Tümü</button>`
          + gd.map((x) => `<button type="button" class="tc-sc grp${x.on ? ' aktif' : ''}" data-skv="G:${u.esc(x.g)}" aria-pressed="${x.on}" title="${u.esc(x.g)}: ${u.esc(x.gl.map((b) => b.ad).join(', '))}">${u.esc(x.g)}</button>`).join('') + '</div>'
          + `<div class="tp-sirk">${ds.map((b) => {
            const on = !hepsi && sec.includes(b);
            return `<button type="button" class="tc-sc sirket${on ? ' aktif' : ''}" data-skv="b:${u.esc(b.ad)}" aria-pressed="${on}" title="${u.esc(b.ad)}${b.sirketler.length > 1 ? ` (${u.esc(b.sirketler.join(' + '))})` : ''} · ${on ? 'seçimden çıkar' : hepsi ? 'yalnız bunu seç' : 'seçime ekle'}">${u.esc(b.ad)}</button>`;
          }).join('')}</div></div>`;
      }
      // v75: gösterim (Sm3 | TL | Sm3 + TL) ve KDV (dahil | hariç); küçük yazı seçime göre
      const seg = (ad, ozn, l, deger) => `<span class="tc-seg" role="group" aria-label="${ad}">${l.map(([v, y, ip]) => `<button type="button" class="tc-sg${deger === v ? ' aktif' : ''}" data-${ozn}="${v}" aria-pressed="${deger === v}" title="${u.esc(ip)}">${y}</button>`).join('')}</span>`;
      const kdvOran = u.fmt(GT.h.kdv() * 100, 0);
      const segG = seg('Gösterim: Sm3, TL ya da ikisi', 'gor', GOR_SEC, gor);
      const segK = gT ? seg('TL: KDV dahil ya da hariç', 'kdv', [['d', 'KDV dahil', `TL rakamları KDV dahil (%${kdvOran})`], ['h', 'KDV hariç', `TL rakamları KDV hariç: KDV dahil ÷ ${u.fmt(1 + GT.h.kdv(), 2)}`]], D.kdv) : '';
      const dahilY = `Botaş + LNG / CNG · ${gor === 's' ? 'gaz hacmi, Sm3' : gor === 't' ? `tutar, TL ${kdvAd(D)}` : `Sm3 ve TL, ${kdvAd(D)}`}`;
      const tek = gor === 'iki' ? '' : ' tc-tek';
      kok.classList.toggle('tc-gor-s', gor === 's'); kok.classList.toggle('tc-gor-t', gor === 't');
      kok.innerHTML = `<div class="oc-bas"><span class="ust-et tc-ad">${KUTU_AD}</span><span class="oc-arac"><span class="tc-pay-yer"></span>${tamBtn(kok.classList.contains('tam-acik'))}</span></div>
        <div class="tc-sec tc-sec2"><span class="tc-pk">${yilDug}${acik === 'don' ? pan : ''}</span><span class="tc-pk">${sirDug}${acik === 'sir' ? pan : ''}</span>${segG}${segK}<span class="tc-dahil" aria-live="polite">${u.esc(dahilY)}</span></div>
        <div class="tc-ust" role="button" tabindex="0" title="Ayrıntı için tıklayınız" aria-label="${u.esc(dy.ad)}: şirketlere, aylara ve kullanım amacına göre ayrıntı">
          <div class="tc-baslik"><span class="tc-donem-et">Dönem</span><h1 class="hero-ay">${u.esc(dy.ad)}</h1>${hepsi ? '' : `<span class="tc-secad">${u.esc(secAd)}</span>`}<span class="tc-tikla" aria-hidden="true">tıklayınız</span></div>
          ${al.length ? '' : '<div class="bos">Bu dönemin verisi yok</div>'}
          <div class="tc-iki${tek}">${gS ? yan(true) : ''}${gT ? yan(false) : ''}</div></div>
        <div class="tc-alt tc-alt2${tek}">${gS ? kaynak(true) : ''}${gT ? kaynak(false) : ''}</div>`;
      kok.querySelector('.tc-pay-yer').replaceWith(pay);
      const pop = kok.querySelector('.tc-pop');
      if (pop) yerles(pop);
    }
    /** Küçük panel düğmesinin üstünde açılır (tarayıcının en üst katmanında: kutu ve üst çubuk kesmez); üstte yer yoksa altında */
    function yerles(pop) {
      const dug = pop.parentElement && pop.parentElement.querySelector('[data-pac]');
      if (!dug) return;
      const ust = ustSinir(), bos = 8, H = window.innerHeight;
      if (!POP) { pop.classList.toggle('asagi', dug.getBoundingClientRect().top - 6 - pop.offsetHeight < ust); return; }
      if (!pop.matches(':popover-open')) pop.showPopover();
      const z = pop.currentCSSZoom || 1, b = dug.getBoundingClientRect(), r = pop.getBoundingClientRect(), W = document.documentElement.clientWidth;
      const yukari = b.top - 6 - ust, asagi = H - b.bottom - 6 - bos, yuk = r.height <= yukari || yukari >= asagi;
      pop.classList.toggle('asagi', !yuk);
      const top = yuk ? Math.max(bos, b.top - 6 - r.height) : Math.max(bos, Math.min(b.bottom + 6, H - bos - r.height));
      pop.style.top = `${top / z}px`;
      pop.style.left = `${Math.max(bos, Math.min(b.left, W - bos - r.width)) / z}px`;
    }
    // sayfa kayınca panel düğmesiyle birlikte gider
    const izle = () => {
      if (!kok.isConnected) { document.removeEventListener('scroll', izle, true); window.removeEventListener('resize', izle); return; }
      const p = kok.querySelector('.tc-pop'); if (p) yerles(p);
    };
    document.addEventListener('scroll', izle, { capture: true, passive: true });
    window.addEventListener('resize', izle);
    /** Paylaşılan tablo: gruplar (ya da seçilen şirketler), toplam; Botaş ve LNG / CNG */
    /** Paylaşılan tablo (v75): tek tablo; satırlar gruplar ve şirketleri (ya da seçilen şirketler), en altta toplam; sütunlar
        "Gaz hacmi · mn Sm3" ve "Tutar · mn TL, KDV dahil" grupları altında Botaş | LNG / CNG | Toplam | Pay % (kutudaki seçime göre) */
    function kutuModel() {
      if (!son) ciz();
      const { dy, hepsi, secAd, T, say, m, gr, sec, D } = son, Bm = birimAl(tamMi()), sS = D.gor !== 't', sT = D.gor !== 's';
      const gAdS = `Gaz hacmi · ${Bm.mb}`, gAdT = `Tutar · ${Bm.b}, ${kdvAd(D)}`;
      const dort = (g, tur) => ['Botaş', 'LNG / CNG', 'Toplam', 'Pay %'].map((ad) => ({ ad, grup: g, grupTur: tur }));
      const kol = [{ ad: hepsi ? 'Grup / şirket' : 'Şirket' }].concat(sS ? dort(gAdS, 'sm3') : [], sT ? dort(gAdT, 'tl') : []);
      const sat = (ad, x, tip) => ({ tip, h: [ad].concat(sS ? [Bm.m(x.bs), Bm.m(x.cs), Bm.m(x.s), payYaz(x.s, T.s)] : [], sT ? [Bm.f(x.bt), Bm.f(x.ct), Bm.f(x.t), payYaz(x.t, T.t)] : []) });
      const dolu = (x) => Math.abs(x.s) > 0.5 || Math.abs(x.t) > 0.005;
      const l = [];
      if (hepsi) for (const g of gr) { l.push(sat(`${g.ad} (${g.say} şirket)`, dsTopla(m, g.sirketler), 'grup')); for (const b of g.birimler) { const x = dsTopla(m, b.sirketler); if (dolu(x)) l.push(sat(b.ad, x, 'alt')); } }
      else if (sec.length > 1) for (const b of sec) l.push(sat(b.ad, dsTopla(m, b.sirketler), 'alt'));
      l.push(sat(hepsi ? 'Toplam' : `${secAd} toplamı`, T, 'toplam'));
      const ad = D.gor === 's' ? 'Enerya ve Büyük Marmara Gaz Hacmi (Sm3)' : D.gor === 't' ? 'Enerya ve Büyük Marmara TL Rakamları' : KUTU_AD;
      return {
        baslik: `${ad} · ${dy.ad}`, alt: `${hepsi ? `${say} dağıtım şirketi` : secAd} · Botaş + LNG / CNG · ${birimYazi(Bm, D, sS, sT)}`,
        dosya: `enerya-bm-${D.gor === 's' ? 'gaz-hacmi' : D.gor === 't' ? 'tl' : 'gaz-hacmi-tl'}${sT && D.kdv === 'h' ? '-kdv-haric' : ''}`,
        bolumler: [{ kolonlar: kol, satirlar: l }],
        not: [sS ? 'Gaz hacmi: dönem alışı (Botaş\'ta taşıma, LNG / CNG\'de revize hariç).' : '', sT ? `Tutar: ödenecek, ${kdvAd(D)}.` : '', 'Pay: toplam içindeki payı.'].filter(Boolean).join(' '),
      };
    }
    const tamMi = () => kok.classList.contains('tam-acik');
    /** Pencere: hepsi seçiliyse dönem penceresi; tek şirkette şirket, birden çok şirkette seçimin ayrıntısı */
    const ac = (tur) => {
      const D = toplamSecim(ay, yil), ds = dagitimSirketleri(), sec = seciliBirimler(D, ds);
      if (!sec) { donemPencere(tur, ay, D, tamMi()); return; }
      if (sec.length === 1) { kapsamPencere({ ad: sec[0].ad, sirketler: sec[0].sirketler, grup: false, grupAd: birimGrup(sec[0]) }, tur, ay, D, tamMi()); return; }
      kapsamPencere({ ad: secimAdi(sec, ds), sirketler: [].concat(...sec.map((b) => b.sirketler)), birimler: sec, grup: true, tipAd: 'Seçim', turAd: 'seçim' }, tur, ay, D, tamMi());
    };
    const satirAc = (kp) => {
      const D = toplamSecim(ay, yil), ds = dagitimSirketleri(), sec = seciliBirimler(D, ds), ad = kp.slice(2);
      if (kp[0] === 'b') { const b = ds.find((x) => x.ad === ad); if (b) kapsamPencere({ ad: b.ad, sirketler: b.sirketler, grup: false, grupAd: birimGrup(b) }, 'toplam', ay, D, tamMi()); return; }
      const g = donemGruplari(donemSirket(secimAylari(D, ay).al)).find((x) => x.ad === ad);
      if (!g) return;
      const bl = sec ? g.birimler.filter((b) => sec.some((s) => s.ad === b.ad)) : g.birimler;
      kapsamPencere({ ad: g.ad, sirketler: [].concat(...bl.map((b) => b.sirketler)), birimler: bl, grup: true }, 'toplam', ay, D, tamMi());
    };
    const panelKapat = () => { if (!acik) return; acik = ''; aylarAcik = false; kok.querySelectorAll('.tc-pop').forEach((p) => p.remove()); kok.querySelectorAll('[data-pac]').forEach((b) => { b.classList.remove('acik'); b.setAttribute('aria-expanded', 'false'); }); };
    const odakla = (sec, yedek) => { const nb = kok.querySelector(sec); if (nb && !nb.disabled) nb.focus(); else if (yedek) { const y = kok.querySelector(yedek); if (y) y.focus(); } };
    kok.addEventListener('click', (e) => {
      if (tamCevir(e)) return;
      if (e.target.closest('.paylas')) return;
      if (e.target.closest('[data-pkapat]')) { const k = acik; panelKapat(); odakla(`[data-pac="${k}"]`); return; }
      const pd = e.target.closest('[data-pac]');
      if (pd) { acik = acik === pd.dataset.pac ? '' : pd.dataset.pac; ciz(); const p = kok.querySelector('.tc-pop'); if (p) p.classList.add('anim'); odakla(`[data-pac="${pd.dataset.pac}"]`); return; }
      if (e.target.closest('[data-paylar]')) { aylarAcik = !aylarAcik; ciz(); odakla('[data-paylar]'); return; }
      const sg = e.target.closest('[data-gor], [data-kdv]');
      if (sg) {
        const p = pnOku(TOP_ID), ne = sg.dataset.gor ? 'gor' : 'kdv';
        p[ne] = sg.dataset[ne]; pnYaz(TOP_ID, p);
        ciz(); odakla(`[data-${ne}="${sg.dataset[ne]}"]`, '[data-gor]');
        return;
      }
      const sk = e.target.closest('[data-skv]');
      if (sk) {
        const D = toplamSecim(ay, yil), ds = dagitimSirketleri(), sec = seciliBirimler(D, ds), v = sk.dataset.skv;
        if (v === 'T') D.sk = [];
        else if (v.startsWith('G:')) D.sk = ds.filter((b) => birimGrup(b) === v.slice(2)).map((b) => b.ad);
        else {
          const ad = v.slice(2);
          if (!sec) D.sk = [ad];
          else D.sk = D.sk.includes(ad) ? D.sk.filter((x) => x !== ad) : D.sk.concat(ad);
        }
        seciliBirimler(D, ds);
        ciz(); odakla(`[data-skv="${v.replace(/"/g, '\\"')}"]`, '.tc-pop [data-skv]');
        return;
      }
      const b = e.target.closest('.tc-pop button[data-g]');
      if (b) {
        if (b.disabled) return;
        const D = toplamSecim(ay, yil);
        if (b.dataset.g === 'ayOk') { const a = b.dataset.v; if (!a) return; D.y = a.slice(0, 4); D.aylar = [a]; D.n = '1'; }
        else secimUygula(D, b);
        secimDuzelt(D, ay);
        pnYaz(TOP_ID, Object.assign(pnOku(TOP_ID), { n: D.n }));
        const g = b.dataset.g, v = b.dataset.v, yon = b.classList.contains('sc-ok') ? b.textContent : '';
        ciz();
        // odak aynı düğmede kalır (oklarda aynı yöndeki ok; kapalıysa yanındaki diğer ok)
        if (yon) {
          const ok = Array.from(kok.querySelectorAll(`.tc-pop .sc-ok[data-g="${g}"]`)).find((x) => x.textContent === yon && !x.disabled) || kok.querySelector(`.tc-pop .sc-ok[data-g="${g}"]:not([disabled])`);
          if (ok) ok.focus();
        } else odakla(`.tc-pop button[data-g="${g}"][data-v="${v}"]`, '.tc-pop button[data-g]:not([disabled])');
        return;
      }
      if (e.target.closest('.tc-pop')) return;
      const kb = e.target.closest('[data-tk]');
      if (kb) { ac(kb.dataset.tk); return; }
      const gs = e.target.closest('.tc-dag [data-kp]');
      if (gs) { satirAc(gs.dataset.kp); return; }
      if (e.target.closest('.tc-ust')) ac('toplam');
    });
    kok.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && acik) { const k = acik; e.preventDefault(); e.stopPropagation(); panelKapat(); const t = kok.querySelector(`[data-pac="${k}"]`); if (t) t.focus(); return; }
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('.tc-pop, .paylas')) return;
      if (e.target.matches('.tc-dag [data-kp]')) { e.preventDefault(); e.stopPropagation(); satirAc(e.target.dataset.kp); return; }
      if (e.target.matches('.tc-ust, [data-tk]')) { e.preventDefault(); ac(e.target.dataset.tk || 'toplam'); }
    });
    ciz();
    return kok;
  }

  // ---- pencereler (v71, v72 üstü sıkı + Şirket × ay): geniş açılır; üstte iki eşit seçim kutusu; dönem ve açılan grup / şirket belirgin; Sm3 solda, TL sağda ----
  /** "＋ Sütun ekle" seçenekleri: k (D['k_' + k] '1' | '0'), yazı, ipucu, ilk değer */
  const SUTUN = [
    { k: 'kay', y: 'Botaş ve LNG / CNG ayrı', ip: 'Toplamın yanında Botaş ve LNG / CNG sütunları', ilk: '1' },
    { k: 'pay', y: 'Pay %', ip: 'Satırın, en alttaki toplam satırı içindeki payı (%)', ilk: '1' },
    { k: 'lp', y: 'LNG / CNG payı %', ip: 'Satırın kendi Sm3\'ü ve TL\'si içinde LNG / CNG\'nin payı (%)', ilk: '1' },
    { k: 'tk', y: '18 / 25 taksitleri', ip: 'Botaş ödemesinin 18\'i ve 25\'i taksitleri (TL)', ilk: '1' },
    { k: 'gy', y: 'Geçen yıl', ip: 'Geçen yılın aynı ayları (Sm3 ve TL)', ilk: '0' },
    { k: 'dg', y: 'Değişim', ip: 'Geçen yılın aynı aylarına göre değişim (%)', ilk: '0' },
    { k: 'ort', y: 'Aylık ortalama', ip: 'Dönem toplamı ÷ ay sayısı', ilk: '0' },
  ];
  const sutIlk = () => Object.fromEntries(SUTUN.map((c) => ['k_' + c.k, c.ilk]));
  /** Sütunlar satırı: açık sütunlar ✓ ile görünür (tıklayınca kalkar); "＋ Sütun ekle ▾" eklenebilecekleri açar. uygun(k): bu görünümde var mı */
  function sutunSatiri(D, uygun, gyYok) {
    const acik = D.sutAc === '1', l = SUTUN.filter((c) => uygun(c.k));
    const cip = (c) => {
      const on = D['k_' + c.k] === '1', kap = gyYok && (c.k === 'gy' || c.k === 'dg');
      return `<button type="button" class="kd-cip sx-sut${on ? ' aktif' : ''}" data-g="k_${c.k}" data-v="1" data-ek aria-pressed="${on}"${kap ? ' disabled' : ''} title="${u.esc(kap ? 'Bütün aylarda geçen yıl karşılaştırması yok' : (on ? 'Sütunu kaldır: ' : 'Sütun ekle: ') + c.ip)}">${on ? '✓' : '＋'} ${u.esc(c.y)}</button>`;
    };
    return `<div class="pn-grup sx-sutun" role="group" aria-label="Sütunlar"><span class="et">Sütunlar</span>${l.filter((c) => acik || D['k_' + c.k] === '1').map(cip).join('')}`
      + `<button type="button" class="kd-cip sx-ekle${acik ? ' acik' : ''}" data-g="sutAc" data-ek aria-expanded="${acik}" title="${acik ? 'Sütun listesini kapat' : 'Eklenebilecek sütunları göster'}">${acik ? 'Kapat ▴' : '＋ Sütun ekle ▾'}</button></div>`;
  }
  /** Sütun blokları: Sm3 solda, TL sağda. k: değer kaynağı 'toplam' (s / t), 'botas' (bs / bt), 'cng' (cs / ct).
      o: { kay (Botaş ve LNG / CNG ayrılabilir), tk (taksitler), tlAd, n (ay sayısı), tek (tek ay) } */
  function sutunBloklari(k, D, o) {
    const on = (x) => D['k_' + x] === '1';
    const blok = (sm) => {
      const ana = { toplam: sm ? 's' : 't', botas: sm ? 'bs' : 'bt', cng: sm ? 'cs' : 'ct' }[k], bF = sm ? 'bs' : 'bt', lF = sm ? 'cs' : 'ct';
      const c = [];
      if (o.kay && on('kay')) c.push({ ad: 'Botaş', v: (x) => x[bF] }, { ad: 'LNG / CNG', v: (x) => x[lF] });
      c.push({ ad: k === 'toplam' ? 'Toplam' : sm ? 'Alış' : o.tlAd || 'Ödenecek', v: (x) => x[ana], ana: true });
      if (on('pay')) c.push({ ad: 'Pay %', alt: `toplam ${sm ? "Sm3'ün" : "TL'nin"} %'si`, yz: 'pay', v: (x) => x[ana] });
      if (o.kay && on('lp')) c.push({ ad: 'LNG / CNG payı %', alt: `satırın ${sm ? "Sm3'ü" : "TL'si"} içinde`, yz: 'oran', v: (x) => x[lF], w: (x) => x[ana] });
      if (!sm && o.tk && on('tk')) o.tk.forEach((t, i) => c.push({ ad: taksitBaslik(t, !o.tek), alt: 'taksit', v: (x) => (x.tk && x.tk[i]) || 0, cls: 'tk' }));
      if (on('gy')) c.push({ ad: 'Geçen yıl', alt: 'aynı aylar', gecen: true, v: (x) => x[ana] });
      if (on('dg')) c.push({ ad: 'Değişim', alt: 'geçen yıla göre', yz: 'dg', v: (x) => x[ana] });
      if (on('ort') && o.n > 1) c.push({ ad: 'Aylık ort.', alt: `÷ ${o.n} ay`, v: (x) => x[ana] / o.n });
      return c;
    };
    return { sm3: blok(true), tl: blok(false) };
  }
  /** Tablo: iki satırlı başlık, solda "Gaz hacmi" (Sm3), sağda "Tutar" (TL). satirlar: { ad, alt, tip, nokta, ted, x, g (geçen yıl),
      kp (tıklanınca ayrıntı: 'g:Grup' / 's:Şirket'), ust (gruba bağlı), ipucu }; en alttaki satır toplamdır (Pay ona göre) */
  function blokTablosu({ ilkAd, bl, satirlar, B, kap, tlBirim, ust, baslik, alt, dosya }) {
    const top = satirlar[satirlar.length - 1].x;
    const yzH = (v, t) => (!t ? '<td class="ku-pay">–</td>' : payTd(v, t));
    const sinifEkle = (h, sn) => (!sn ? h : h.replace(/^<td( class="([^"]*)")?/, (m0, a, cl) => `<td class="${[cl, sn].filter(Boolean).join(' ')}"`));
    const td = (c, s, sm, ilk) => {
      let h;
      if (c.yz === 'pay') h = yzH(c.v(s.x), c.v(top));
      else if (c.yz === 'oran') h = yzH(c.v(s.x), c.w(s.x));
      else if (c.yz === 'dg') h = s.g ? oranTd(c.v(s.g), c.v(s.x)) : '<td class="dgh">–</td>';
      else { const v = c.gecen ? (s.g ? c.v(s.g) : null) : c.v(s.x); h = `<td${v === null ? '' : sm ? tamS(v) : tamT(v)}>${v === null ? '–' : sm ? B.m(v) : B.f(v)}</td>`; }
      return sinifEkle(h, [ilk ? 'pd-bb' : '', c.ana ? 'pd-ana' : '', c.cls || ''].filter(Boolean).join(' '));
    };
    const sut = (c, sm, i) => `<th class="${sm ? 'sm3' : 'tl'}${i === 0 && !sm ? ' pd-bb' : ''}${c.ana ? ' pd-ana' : ''}">${u.esc(c.ad)}${c.alt ? `<small class="duz">${u.esc(c.alt)}</small>` : ''}</th>`;
    const bas = `<tr><th rowspan="2" class="pd-ilk">${u.esc(ilkAd)}</th><th colspan="${bl.sm3.length}" class="pd-blok sm3">Gaz hacmi<small>${B.mb}</small></th><th colspan="${bl.tl.length}" class="pd-blok tl pd-bb">Tutar<small>${tlBirim}</small></th></tr>`
      + `<tr>${bl.sm3.map((c, i) => sut(c, true, i)).join('')}${bl.tl.map((c, i) => sut(c, false, i)).join('')}</tr>`;
    const adH = (s) => {
      const acKapa = s.tip === 'grup' && kap ? `<button type="button" class="ac-kapa" data-ac="${u.esc(s.ad)}" aria-expanded="${!kap[s.ad]}" title="${kap[s.ad] ? 'Şirketleri göster' : 'Şirketleri gizle'}">${kap[s.ad] ? '▸' : '▾'}</button>` : '';
      return acKapa + satirAd(Object.assign({}, s, { alt: '' })) + (s.kp ? '<span class="tc-ok" aria-hidden="true">›</span>' : '') + (s.alt ? `<small>${u.esc(s.alt)}</small>` : '');
    };
    const govde = satirlar.map((s) => `<tr class="${satirCls(s)}${s.kp ? ' pd-tik' : ''}${s.ust && kap && kap[s.ust] ? ' pd-gizli' : ''}"${s.kp ? ` data-kp="${u.esc(s.kp)}" title="${u.esc(s.ipucu || s.ad + ': ayrıntı')}"` : ''}${s.ust ? ` data-ust="${u.esc(s.ust)}"` : ''}><th>${adH(s)}</th>${bl.sm3.map((c) => td(c, s, true, false)).join('')}${bl.tl.map((c, i) => td(c, s, false, i === 0)).join('')}</tr>`).join('');
    const metin = (c, s, sm) => {
      if (c.yz === 'pay') return c.v(top) ? payYaz(c.v(s.x), c.v(top)) : '–';
      if (c.yz === 'oran') return c.w(s.x) ? payYaz(c.v(s.x), c.w(s.x)) : '–';
      if (c.yz === 'dg') return s.g ? oranMetin(oranF(c.v(s.g), c.v(s.x))) : '–';
      const v = c.gecen ? (s.g ? c.v(s.g) : null) : c.v(s.x);
      return v === null ? '–' : sm ? B.m(v) : B.f(v);
    };
    return {
      icerik: tabloHtml(bas, govde, 'pn-odeme pn-donem pn-blok'),
      model: () => ({
        ust, baslik, alt,
        // v75 (kullanıcı istedi): sütun adları sade (Botaş, LNG / CNG, Toplam, Pay %); birim grup başlığında bir kez
        bolumler: [{ kolonlar: [{ ad: ilkAd }].concat(bl.sm3.map((c) => ({ ad: c.ad, grup: `Gaz hacmi · ${B.mb}`, grupTur: 'sm3' })), bl.tl.map((c) => ({ ad: c.ad, grup: `Tutar · ${String(tlBirim).replace(' · ', ', ')}`, grupTur: 'tl' }))),
          satirlar: satirlar.map((s) => ({ tip: modelTip(s.tip), h: [modelAdT(s)].concat(bl.sm3.map((c) => metin(c, s, true)), bl.tl.map((c) => metin(c, s, false))) })) }],
        dosya,
      }),
    };
  }
  /** Tablodaki tıklamalar: ▾ / ▸ grubu açar / kapar (saklanır), satır ayrıntı penceresini açar */
  function tabloTiklama(ic, D, id, ac) {
    const t = ic.querySelector('.pn-govde table');
    if (!t) return;
    t.addEventListener('click', (e) => {
      const k = e.target.closest('.ac-kapa');
      if (k) {
        e.stopPropagation();
        const g = k.dataset.ac, kapali = !(D.kap && D.kap[g]);
        D.kap = Object.assign({}, D.kap, { [g]: kapali ? 1 : 0 }); pnYaz(id, D);
        k.textContent = kapali ? '▸' : '▾'; k.setAttribute('aria-expanded', String(!kapali)); k.title = kapali ? 'Şirketleri göster' : 'Şirketleri gizle';
        t.querySelectorAll('tr[data-ust]').forEach((r) => { if (r.dataset.ust === g) r.classList.toggle('pd-gizli', kapali); });
        return;
      }
      const r = e.target.closest('tr[data-kp]');
      if (r) ac(r.dataset.kp);
    });
  }
  const bosCng = (k, x) => k === 'cng' && !x.cs && Math.abs(x.ct) < 0.005;
  const birimSatiri = (b, m, ust) => ({ key: b.ad, ad: b.ad, alt: b.sirketler.length > 1 ? b.sirketler.join(' + ') : '', tip: 'alt', nokta: b.ad === '(il yok)' ? null : u.sirketRenk(b.ad), x: dsTopla(m, b.sirketler), kp: 's:' + b.ad, ipucu: `${b.ad}: şirket ayrıntısı`, ust });
  /** Şirketler görünümü: grup 'T' (iki grup, açılır / kapanır; en altta toplam) ya da tek grup (şirketler + grup toplamı) */
  function sirketSatirlari(m, gr, grup, k) {
    const l = [], bir = (g) => g.birimler.map((b) => birimSatiri(b, m, grup === 'T' ? g.ad : '')).filter((s) => !bosCng(k, s.x));
    if (grup === 'T') {
      for (const g of gr) l.push({ key: g.ad, ad: g.ad, alt: `${g.say} şirket`, tip: 'grup', x: dsTopla(m, g.sirketler), kp: 'g:' + g.ad, ipucu: `${g.ad}: grup ayrıntısı` }, ...bir(g));
      l.push({ key: 'top', ad: 'Toplam', alt: `${gr.reduce((t, g) => t + g.say, 0)} dağıtım şirketi`, tip: 'genel', x: dsTopla(m, [].concat(...gr.map((g) => g.sirketler))) });
    } else {
      const g = gr.find((x) => x.ad === grup) || gr[0];
      if (!g) return [{ key: 'top', ad: 'Toplam', tip: 'genel', x: bosX() }];
      l.push(...bir(g), { key: 'top', ad: `${g.ad} toplamı`, alt: `${g.say} şirket`, tip: 'genel', x: dsTopla(m, g.sirketler), kp: 'g:' + g.ad, ipucu: `${g.ad}: grup ayrıntısı` });
    }
    return l;
  }
  /** Görünümün satırları (her satırın key'i geçen yılla eşleşir). c: { amac, L (kapsamın şirketleri), grup, k (değer kaynağı),
      kapsam (grup / şirket ayrıntısında) }. kay: geçen yıl hesaplanırken aylar görünümünde ay anahtarı 12 ay ileri alınır */
  function satirUret(g, c, aylar, kay = 0) {
    if (g === 'sirket' && !c.kapsam) { const m = donemSirket(aylar, c.amac); return sirketSatirlari(m, donemGruplari(m), c.grup, c.k); }
    if (g === 'sirket' || g === 'il') {
      const m = donemSirket(aylar, c.amac), kp = c.kapsam;
      const l = g === 'sirket' ? kp.birimler.map((b) => birimSatiri(b, m, '')) : c.L.map((s) => ({ key: s, ad: s, tip: 'alt', nokta: u.sirketRenk(s), x: dsTopla(m, [s]) }));
      return l.filter((s) => !bosCng(c.k, s.x)).concat([{ key: 'top', ad: `${kp.ad} toplamı`, alt: g === 'sirket' ? `${kp.birimler.filter((b) => !b.diger).length} şirket` : c.L.join(' + '), tip: 'genel', x: dsTopla(m, c.L) }]);
    }
    if (g === 'aylar') {
      const l = aylar.slice().reverse().map((a) => ({ key: kay ? u.ayKaydir(a, kay) : a, ad: u.ayAd(a), x: dsTopla(donemSirket([a], c.amac), c.L) }));
      return l.concat([{ key: 'top', ad: 'Toplam', alt: `${aylar.length} ay`, tip: 'genel', x: xTopla(l.map((r) => r.x)) }]);
    }
    const k = new Map();
    if (g === 'kademe') {
      for (const a of aylar) for (const s of botasSirket(c.L)) for (const sa of GT.h.botasDonem(a, s).satirlar) {
        if (sa.tip === 'Taşıma' || !amacUyar(c.amac, sa)) continue;
        const r = k.get(sa.kat) || { key: sa.kat, ad: u.amac(sa.kat).ad, alt: sa.tip === 'Konut' ? 'Konut' : 'Serbest tüketici', x: bosX() };
        r.x.bs += sa.sm3; r.x.bt += sa.kdvli; k.set(sa.kat, r);
      }
    } else if (g === 'lok') {
      for (const a of aylar) for (const cg of GT.h.cngAy(a)) {
        if (!c.L.includes(cg.lok.sirket || '(il yok)')) continue;
        const lk = cg.lok.lokasyon || '–', ted = cg.lok.ted || '', key = lk + '|' + ted;
        const r = k.get(key) || { key, ad: lk, alt: [ted, c.L.length > 1 ? cg.lok.sirket : ''].filter(Boolean).join(' · '), x: bosX() };
        r.x.ct += cg.V; if (!cg.revize) r.x.cs += cg.T; k.set(key, r);
      }
    } else if (g === 'ted') {
      for (const t of tedarikciVerisi(aylar)) k.set(t.ted, { key: t.ted, ad: t.ted, alt: tedGaz(t.ted), ted: true, x: Object.assign(bosX(), { cs: t.sm3, ct: t.toplam }) });
    }
    const l = Array.from(k.values()).filter((r) => r.x.bs || r.x.bt || r.x.cs || r.x.ct);
    l.forEach((r) => { r.x.s = r.x.bs + r.x.cs; r.x.t = r.x.bt + r.x.ct; });
    l.sort((a, b) => b.x.s - a.x.s || b.x.t - a.x.t);
    return l.concat([{ key: 'top', ad: 'Toplam', tip: 'genel', x: xTopla(l.map((r) => r.x)) }]);
  }
  /** Geçen yılın aynı aylarını satırlara ekler (s.g); not döner */
  function gecenEkle(satirlar, g, c, al) {
    const alG = gecenYil(al);
    if (!alG.length) return 'Geçen yılın bu ayları için veri yok. ';
    const m = new Map(satirUret(g, c, alG, 12).map((r) => [r.key, r.x]));
    satirlar.forEach((r) => { if (m.has(r.key)) r.g = m.get(r.key); });
    return alG.length === al.length ? '' : `Geçen yıl: ${al.length} ayın ${alG.length} ayının verisi var. `;
  }
  /** Pencerenin üstü (v72, kullanıcı istedi: daha sıkı): tek satırda Dönem | Kapsam (Grup / Şirket) | Gaz hacmi | Tutar */
  function ustBant({ dy, tip, tipAd, ad, alt, x, k, B, tlAd }) {
    const sm = { toplam: x.s, botas: x.bs, cng: x.cs }[k], tv = { toplam: x.t, botas: x.bt, cng: x.ct }[k];
    const lp = k === 'toplam' ? { s: `LNG / CNG payı ${payYaz(x.cs, x.s)}`, t: `LNG / CNG payı ${payYaz(x.ct, x.t)}` } : null;
    return `<div class="pd-ust4"><div class="pd-b donem"><span class="pd-et">Dönem</span><b>${u.esc(dy.ad)}</b></div>`
      + `<div class="pd-b ${tip}"><span class="pd-et"><span class="pd-tur">${u.esc(tipAd)}</span></span><b>${u.esc(ad)}</b>${alt ? `<small>${u.esc(alt)}</small>` : ''}</div>`
      + `<div class="pd-o sm3"><span class="pd-et">Gaz hacmi</span><span class="pd-sayi"><b${tamS(sm)}>${B.m(sm)}</b> ${B.mb}</span>${lp ? `<small>${lp.s}</small>` : ''}</div>`
      + `<div class="pd-o tl"><span class="pd-et">Tutar · ${u.esc(tlAd)}</span><span class="pd-sayi"><b${tamT(tv)}>${B.f(tv)}</b> ${B.b}</span>${lp ? `<small>${lp.t}</small>` : ''}</div></div>`;
  }
  const GRUP_SEC = [{ v: 'T', y: 'Tüm', ip: 'Enerya Grubu ve B. Marmara Grubu (▾ / ▸ ile açılır, kapanır)' }, { v: 'Enerya Grubu', y: 'Enerya Grubu', ip: 'Yalnız Enerya Grubu şirketleri' }, { v: 'B. Marmara Grubu', y: 'B. Marmara', ip: 'Yalnız B. Marmara Grubu şirketleri' }];
  const GOR_AD = { matris: 'Şirket × ay', sirket: 'Şirketler', il: 'İller', aylar: 'Aylar', kademe: 'Kullanım amacı', ted: 'Tedarikçiler', lok: 'LNG / CNG lokasyonları' };
  const ILK_AD = { matris: 'Şirket', sirket: 'Şirket', il: 'İl', aylar: 'Ay', kademe: 'Kullanım amacı', ted: 'Tedarikçi', lok: 'Lokasyon' };
  const NOT_DONEM = 'Dönem: A seçili aylar (seçilmezse cari ay), 1Y yılbaşından bu yana, 3Y / 5Y bu yıl ve önceki yıllar, Tüm bütün aylar.';
  const NOT_PAY = 'Pay: satırın, tablonun en altındaki toplam satırı içindeki payı (%). LNG / CNG payı: satırın kendi Sm3\'ü (TL\'si) içinde LNG / CNG\'nin payı. ';
  const NOT_HESAP = (tur) => 'Alış: dönem alışı, Sm3 (Botaş\'ta taşıma, LNG / CNG\'de revize hariç). Ödenecek: dönem faturası + fiyat farkı / revize, KDV dahil'
    + (tur === 'cng' ? '' : '; Botaş 18 / 25 taksitleri Ayarlar\'daki oranlarla') + '. ';
  const NOT_AMAC = 'Kullanım amacı seçiliyken yalnız Botaş: tutar o satırların dönem faturası (KDV dahil; fiyat farkı ve taksit hariç). ';
  /** Değer kaynağı: kullanım amacı görünümü ya da seçimi → Botaş; tedarikçi / lokasyon → LNG / CNG; değilse pencerenin türü */
  const kaynakAl = (tur, g, amac) => (g === 'kademe' || (amac && amac !== 'T') ? 'botas' : g === 'ted' || g === 'lok' ? 'cng' : tur);

  // ---- v72 (kullanıcı istedi): Şirket × ay tablosu. Aylar sağa doğru (kaydırılır), Sm3 ve TL; en üstte dönem toplamı, altında
  //      grup ve şirket alt toplamları, şirketin altında kullanım amacı (LNG / CNG'de tedarikçi) alt kırılımı ----
  const OLCU = [{ v: 'iki', y: 'Sm3 ve TL', ip: 'Her ayda Sm3 ve TL yan yana' }, { v: 's', y: 'Sm3', ip: 'Yalnız gaz hacmi (Sm3)' }, { v: 't', y: 'TL', ip: 'Yalnız tutar (TL, KDV dahil)' }];
  /** Her dağıtım şirketi için ay ay toplam ve alt kırılım: [{ b, top: { ay: { s, t } }, alt: [{ key, ad, ay }] }].
      Botaş: kullanım amacı satırları (Sm3 alış, TL dönem faturası) + "Revize farkı" (ödenecek − dönem faturası, yalnız TL); LNG / CNG
      tek satır (toplamda) ya da tedarikçi tedarikçi (LNG / CNG penceresinde); Sm3 revize hariç. Kullanım amacı seçiliyse yalnız o Botaş satırları */
  function matrisVeri(al, birimler, tur, amac) {
    const H = GT.h, hepsi = !amac || amac === 'T', botasVar = tur !== 'cng', cngVar = tur !== 'botas' && hepsi;
    const sira = GT.grafik.kademeSirasi(), yer = (k) => { const i = sira.indexOf(k); return i < 0 ? 50 : i; };
    const ob = {}, cg = {};
    for (const a of al) { if (botasVar && hepsi) ob[a] = H.odemeBotas(a).satirlar; if (cngVar) cg[a] = H.cngAy(a); }
    const bos = () => Object.fromEntries(al.map((a) => [a, { s: 0, t: 0 }]));
    return birimler.map((b) => {
      const top = bos(), alt = new Map();
      const ekle = (key, ad, sr, a, s, t) => {
        let r = alt.get(key);
        if (!r) { r = { key, ad, sr, ay: bos() }; alt.set(key, r); }
        r.ay[a].s += s; r.ay[a].t += t; top[a].s += s; top[a].t += t;
      };
      for (const a of al) {
        if (botasVar) {
          let fat = 0;
          for (const s of botasSirket(b.sirketler)) for (const sa of H.botasDonem(a, s).satirlar) {
            if (sa.tip === 'Taşıma' || !amacUyar(amac, sa) || (!sa.sm3 && !sa.kdvli)) continue;
            ekle('k:' + sa.kat, u.amac(sa.kat).ad, yer(sa.kat), a, sa.sm3, sa.kdvli); fat += sa.kdvli;
          }
          if (hepsi) {
            const J = ob[a].filter((x) => b.sirketler.includes(x.sirket)).reduce((t, x) => t + x.J, 0);
            if (Math.abs(J - fat) > 0.5) ekle('rev', 'Revize farkı', 90, a, 0, J - fat);
          }
        }
        if (cngVar) for (const c of cg[a]) {
          if (!b.sirketler.includes(c.lok.sirket || '(il yok)')) continue;
          const s = c.revize ? 0 : c.T;
          if (tur === 'cng') ekle('t:' + (c.lok.ted || '–'), c.lok.ted || '–', 0, a, s, c.V); else ekle('cng', 'LNG / CNG', 95, a, s, c.V);
        }
      }
      const l = Array.from(alt.values()), buyuk = (r) => al.reduce((t, a) => t + Math.abs(r.ay[a].t), 0);
      l.sort((x, y) => x.sr - y.sr || (tur === 'cng' ? buyuk(y) - buyuk(x) : u.karsilastir(x.ad, y.ad)));
      return { b, top, alt: l };
    });
  }
  /** gr: [{ ad, birimler, say }]; grupGoster: grup alt toplamı satırı; tek: tek şirket (şirket satırı yok, alt kırılım hep açık) */
  function matrisTablosu({ al, gr, grupGoster, tek, tur, amac, D, B, dy, baslik, dosya }) {
    if (!OLCU.some((o) => o.v === D.olc)) D.olc = 'iki';
    const ss = D.olc !== 't', tt = D.olc !== 's', ks = (ss ? 1 : 0) + (tt ? 1 : 0);
    const aylar = al.slice().reverse(); // en yeni ay başta (v43)
    const V = matrisVeri(al, [].concat(...gr.map((g) => g.birimler)), tur, amac), vm = new Map(V.map((v) => [v.b.ad, v]));
    const bos = () => Object.fromEntries(al.map((a) => [a, { s: 0, t: 0 }]));
    const birles = (l) => { const o = bos(); l.forEach((y) => al.forEach((a) => { o[a].s += y[a].s; o[a].t += y[a].t; })); return o; };
    const topla = (o) => al.reduce((t, a) => ({ s: t.s + o[a].s, t: t.t + o[a].t }), { s: 0, t: 0 });
    const bosMu = (o) => al.every((a) => !o[a].s && Math.abs(o[a].t) < 0.005);
    const acik = (ad) => { const v = (D.mk || {})[ad]; return v === undefined ? D.akr === '1' : v === 1; };
    const ilkAd = tur === 'cng' ? 'Şirket / tedarikçi' : 'Şirket / kullanım amacı';
    const S = [{ tip: 'genel', ad: tek && V[0] ? `${V[0].b.ad} toplamı` : 'Toplam', alt: dy.ad, o: birles(V.map((v) => v.top)) }];
    for (const g of gr) {
      const gl = g.birimler.map((b) => vm.get(b.ad)).filter((v) => v && !bosMu(v.top));
      if (grupGoster) S.push({ tip: 'grup', ad: g.ad, alt: `${g.say} şirket`, o: birles(gl.map((v) => v.top)) });
      for (const v of gl) {
        if (tek) { for (const r of v.alt) S.push({ tip: 'alt', ad: r.ad, o: r.ay, ust: '', rev: r.key === 'rev' }); continue; }
        S.push({ tip: 'sirket', ad: v.b.ad, alt: v.b.sirketler.length > 1 ? v.b.sirketler.join(' + ') : '', o: v.top, mk: v.alt.length ? v.b.ad : '', nokta: v.b.ad === '(il yok)' ? null : u.sirketRenk(v.b.ad) });
        for (const r of v.alt) S.push({ tip: 'alt', ad: r.ad, o: r.ay, ust: v.b.ad, rev: r.key === 'rev' });
      }
    }
    const say = (v, sm) => (v === null || (sm ? !v : Math.abs(v) < 0.005) ? '–' : sm ? B.m(v) : B.f(v));
    const hucre = (o, rev, tp) => {
      const c = (ilk) => `${ilk ? ' mt-bb' : ''}${tp ? ' mt-tp' : ''}`;
      return (ss ? `<td class="mt-s${c(true)}"${rev ? '' : tamS(o.s)}>${say(rev ? null : o.s, true)}</td>` : '') + (tt ? `<td class="mt-t${c(!ss)}"${tamT(o.t)}>${say(o.t, false)}</td>` : '');
    };
    const adH = (s) => {
      const k = s.tip === 'sirket' && s.mk ? (() => { const a = acik(s.ad); return `<button type="button" class="ac-kapa" aria-expanded="${a}" title="${a ? 'Alt kırılımı gizle' : 'Alt kırılımı göster'}">${a ? '▾' : '▸'}</button>`; })() : '';
      return `${k}${s.nokta ? `<i class="renk-nokta" style="--renk:${s.nokta}"></i>` : ''}${u.esc(s.ad)}${s.alt ? `<small>${u.esc(s.alt)}</small>` : ''}`;
    };
    const cls = (s) => ({ genel: 'genel mt-ust', grup: 'grup-satir', sirket: 'mt-sirket' + (s.mk ? ' pd-tik' : ''), alt: 'mt-alt' + (s.rev ? ' mt-rev' : '') + (s.ust && !acik(s.ust) ? ' pd-gizli' : '') }[s.tip]);
    const govde = S.map((s) => `<tr class="${cls(s)}"${s.mk ? ` data-mk="${u.esc(s.mk)}" title="${u.esc(s.ad)}: alt kırılım için tıklayınız"` : ''}${s.ust ? ` data-ust="${u.esc(s.ust)}"` : ''}><th>${adH(s)}</th>${hucre(topla(s.o), s.rev, true)}${aylar.map((a) => hucre(s.o[a], s.rev, false)).join('')}</tr>`).join('');
    const bloklar = [{ ad: 'Toplam', alt: `${al.length} ay`, tp: true }].concat(aylar.map((a) => ({ ad: u.ayAd(a) })));
    const blokTh = (b, ek) => `<th${ek} class="mt-blok mt-bb${b.tp ? ' mt-tp' : ''}">${b.ad}${b.alt ? `<small class="duz">${b.alt}</small>` : ''}</th>`;
    const bas = ks === 2
      ? `<tr><th rowspan="2" class="mt-ilk">${ilkAd}</th>${bloklar.map((b) => blokTh(b, ' colspan="2"')).join('')}</tr><tr>${bloklar.map((b) => `<th class="mt-s mt-bb${b.tp ? ' mt-tp' : ''}">Sm3</th><th class="mt-t${b.tp ? ' mt-tp' : ''}">TL</th>`).join('')}</tr>`
      : `<tr><th class="mt-ilk">${ilkAd}<small>${ss ? B.mb : B.b}</small></th>${bloklar.map((b) => blokTh(b, '')).join('')}</tr>`;
    const birimNot = ks === 2 ? `<div class="mt-birim">Sm3: ${B.mb} · TL: ${B.b}, ${kdvAd(D)}</div>` : '';
    return {
      icerik: birimNot + tabloHtml(bas, govde, 'pn-matris'),
      model: () => ({
        ust: GT.ozet.baslik(), baslik, alt: `şirket × ay · ${birimYazi(B, D, ss, tt)}`, dosya,
        // v75: her ayın Sm3 ve TL'si ayın başlığı altında (sütun grubu); tek ölçüde sütun adı ayın adı
        bolumler: [{ kolonlar: [{ ad: ilkAd }].concat(...bloklar.map((b) => (ks === 2 ? [{ ad: 'Sm3', grup: b.alt ? `${b.ad} · ${b.alt}` : b.ad }, { ad: 'TL', grup: b.alt ? `${b.ad} · ${b.alt}` : b.ad }] : [{ ad: b.alt ? `${b.ad} (${b.alt})` : b.ad }]))),
          satirlar: S.filter((s) => s.tip !== 'alt' || !s.ust || acik(s.ust)).map((s) => {
            const h = [s.tip === 'sirket' ? { y: s.alt ? `${s.ad} (${s.alt})` : s.ad, kalin: true, nokta: s.nokta || undefined } : s.tip === 'alt' ? `   ${s.ad}` : s.alt ? `${s.ad} · ${s.alt}` : s.ad];
            [topla(s.o)].concat(aylar.map((a) => s.o[a])).forEach((o) => { if (ss) h.push(say(s.rev ? null : o.s, true)); if (tt) h.push(say(o.t, false)); });
            return { tip: modelTip(s.tip === 'sirket' ? '' : s.tip), h };
          }) }],
      }),
    };
  }
  /** Şirket satırına tıklayınca alt kırılım açılır / kapanır (bu cihazda saklanır) */
  function matrisTiklama(ic, D, id) {
    const t = ic.querySelector('.pn-govde table.pn-matris');
    if (!t) return;
    t.addEventListener('click', (e) => {
      const r = e.target.closest('tr[data-mk]');
      if (!r) return;
      const ad = r.dataset.mk, b = r.querySelector('.ac-kapa'), acik = !!b && b.getAttribute('aria-expanded') === 'true';
      D.mk = Object.assign({}, D.mk, { [ad]: acik ? 0 : 1 }); pnYaz(id, D);
      if (b) { b.textContent = acik ? '▸' : '▾'; b.setAttribute('aria-expanded', String(!acik)); b.title = acik ? 'Alt kırılımı göster' : 'Alt kırılımı gizle'; }
      t.querySelectorAll('tr[data-ust]').forEach((x) => { if (x.dataset.ust === ad) x.classList.toggle('pd-gizli', acik); });
    });
  }
  /** Pencerede Şirket × ay görünümü: seçimler (+ Ölçü, Alt kırılım), üst bant, tablo ve not */
  function matrisPencereIcerik({ D, id, tur, al, dy, gr, grupGoster, tek = false, k, B, tlAd, kap, sag, baslik, dosya, S, ay }) {
    if (D.akr !== '1') D.akr = '0';
    if (D.akrSon !== D.akr) { D.mk = {}; D.akrSon = D.akr; pnYaz(id, D); } // "Alt kırılım" düğmesi tek tek açılanları sıfırlar
    const Ls = [].concat(...gr.map((g) => [].concat(...g.birimler.map((b) => b.sirketler))));
    const x = dsTopla(donemSirket(al, D.amac), Ls);
    const r = matrisTablosu({ al, gr, grupGoster, tek, tur, amac: D.amac, D, B, dy, baslik, dosya });
    const altAd = tur === 'cng' ? 'Tedarikçi' : 'Kullanım amacı', altK = altAd.toLocaleLowerCase('tr');
    const sag2 = sag + cipSatiri('Ölçü', 'olc', D, OLCU)
      + (tek ? '' : cipSatiri('Alt kırılım', 'akr', D, [{ v: '0', y: 'Kapalı', ip: 'Yalnız şirket satırları (şirkete tıklayınca tek tek açılır)' }, { v: '1', y: altAd, ip: `Her şirketin altında ${altK} satırları` }]));
    return {
      ustSecim: secimKutulari(D, ay, S, sag2),
      aciklama: '',
      icerik: ustBant({ dy, tip: kap.tip, tipAd: kap.tipAd, ad: kap.ad, alt: kap.alt, x, k, B, tlAd }) + (al.length ? '' : '<div class="bos">Bu dönemin verisi yok</div>') + r.icerik,
      model: r.model,
      not: (tek ? `En üstte dönem toplamı, altında ${altK} satırları. ` : `En üstte dönem toplamı, altında ${grupGoster ? 'grup ve ' : ''}şirket alt toplamları; şirkete tıklayınca ${altK} alt kırılımı açılır, kapanır. `) + `Sütunlar: Toplam, sonra aylar (en yeni ay başta), sağa kaydırılır. `
        + (tur === 'cng' ? 'Sm3 revize hariç, TL revize dahil (KDV dahil). ' : D.amac !== 'T' ? NOT_AMAC : 'TL: kullanım amacı satırlarında dönem faturası (KDV dahil); "Revize farkı" Botaş ödenecek ile dönem faturası arasındaki fark; LNG / CNG Sm3 revize hariç. ')
        + NOT_DONEM,
      sonra: (ic) => matrisTiklama(ic, D, id),
      kdvNotu: true,
    };
  }

  /** v69-v71: dönem seçilebilen ayrıntı penceresi. tur: 'toplam' (Botaş + LNG / CNG), 'botas', 'cng'. bas: kutunun seçimi;
      pencere kutunun yılı, ayları ve dönemiyle açılır; görünüm / grup / kullanım amacı / sütunlar / kapalı gruplar saklanır */
  function donemPencere(tur, ay, bas, tamAcik) {
    const id = 'donem-' + tur;
    pnYaz(id, Object.assign(pnOku(id), { y: bas.y, n: String(bas.n), aylar: (bas.aylar || []).slice(), ayAc: '0', kdv: bas.kdv === 'h' ? 'h' : 'd' }));
    const gor = { toplam: ['sirket', 'matris', 'aylar', 'kademe'], botas: ['sirket', 'matris', 'aylar', 'kademe'], cng: ['ted', 'sirket', 'matris', 'aylar'] }[tur];
    const baslikP = TUR_AD[tur]; // v75: birim rozetlerde (Sm3 · TL), başlıkta tekrar yok
    let Dp = null;
    return pencere({
      id, baslik: baslikP, tamAcik, genisAc: true,
      vars: Object.assign({ y: bas.y, n: String(bas.n), aylar: [], ayAc: '0', g: gor[0], grup: 'T', amac: 'T', amacAc: '0', sutAc: '0', kap: {}, olc: 'iki', akr: '0', mk: {}, kdv: 'd' }, sutIlk()),
      git: odemeGit(tur),
      birim: (D, B) => rz('sm3', 'alış', B) + rz('tl', kdvAd(D), B),
      ciz(D, B0) { const eskiC = kdvC; kdvC = kdvCarpan(D); try { const B = kdvB(B0, D);
        Dp = D;
        secimDuzelt(D, ay);
        if (!gor.includes(D.g)) D.g = gor[0];
        if (!GRUP_SEC.some((o) => o.v === D.grup)) D.grup = 'T';
        amacDuzelt(D, tur);
        if (D.amac !== 'T' && D.g === 'ted') D.g = 'sirket';
        pnYaz(id, D);
        const S = secimAylari(D, ay), al = S.al, son = al[al.length - 1] || ay, dy = donemYaz(S);
        const m = donemSirket(al, D.amac), gr = donemGruplari(m), grup = D.g === 'ted' ? 'T' : D.grup;
        const grS = grup === 'T' ? null : gr.find((g) => g.ad === grup), L = grS ? grS.sirketler : [].concat(...gr.map((g) => g.sirketler));
        const k = kaynakAl(tur, D.g, D.amac), tkVar = k === 'botas' && tur === 'botas' && D.amac === 'T' && D.g !== 'kademe';
        const tlAd = k === 'botas' && (D.amac !== 'T' || D.g === 'kademe') ? 'Dönem faturası' : 'Ödenecek';
        const kapAd = grS ? grS.ad : 'Enerya ve Büyük Marmara', kapSay = grS ? grS.say : gr.reduce((t, g) => t + g.say, 0);
        const kapAlt = `${kapSay} dağıtım şirketi · ${k === 'botas' && tur === 'toplam' ? 'yalnız Botaş' : TUR_AD[k === 'cng' ? 'cng' : tur]}${D.amac !== 'T' ? ' · kullanım amacı: ' + amacAd(D.amac) : ''}`;
        // v72 (kullanıcı istedi): şirketler aylar boyunca sağa doğru, alt kırılımda kullanım amacı; üstte dönem toplamı
        if (D.g === 'matris') {
          const sagM = cipSatiri('Görünüm', 'g', D, gor.map((v) => ({ v, y: GOR_AD[v] }))) + cipSatiri('Grup', 'grup', D, GRUP_SEC)
            + (tur !== 'cng' ? amacSatiri(D, donemAmaclari(al, L)) : '') + cipSatiri('KDV', 'kdv', D, KDV_SEC);
          return matrisPencereIcerik({ D, id, tur, al, dy, gr: grS ? [grS] : gr, grupGoster: !grS, k, B, tlAd, S, ay, sag: sagM,
            kap: { tip: grS ? 'grup' : 'kapsam', tipAd: grS ? 'Grup' : 'Kapsam', ad: kapAd, alt: kapAlt },
            baslik: `${TUR_AD[tur]} · ${kapAd} · ${dy.ad} · şirket × ay`, dosya: `${tur === 'toplam' ? 'botas-lng' : tur}-matris-${al[0] || ''}_${son}` });
        }
        const c = { amac: D.amac, L, grup, k };
        const satirlar = satirUret(D.g, c, al), gyYok = S.n === 0;
        const gyNot = !gyYok && (D.k_gy === '1' || D.k_dg === '1') ? gecenEkle(satirlar, D.g, c, al) : '';
        const bl = sutunBloklari(k, D, { kay: k === 'toplam', tk: tkVar ? GT.h.taksitler(son) : null, tlAd, n: al.length, tek: S.tek });
        const r = blokTablosu({ ilkAd: ILK_AD[D.g], bl, satirlar, B, kap: D.g === 'sirket' && grup === 'T' ? D.kap || {} : null, tlBirim: `${B.b} · ${kdvAd(D)}`,
          ust: GT.ozet.baslik(), baslik: `${TUR_AD[tur]} · ${kapAd} · ${dy.ad}`, alt: `${GOR_AD[D.g].toLocaleLowerCase('tr')}${D.amac !== 'T' ? ' · ' + amacAd(D.amac) : ''} · ${birimYazi(B, D)}`,
          dosya: `${tur === 'toplam' ? 'botas-lng' : tur}-${D.g}-${al[0] || ''}_${son}` });
        const bant = ustBant({ dy, tip: grS ? 'grup' : 'kapsam', tipAd: grS ? 'Grup' : 'Kapsam', ad: kapAd, alt: kapAlt, x: dsTopla(m, L), k, B, tlAd });
        r.icerik = bant + (al.length ? '' : '<div class="bos">Bu dönemin verisi yok</div>') + r.icerik;
        const sag = cipSatiri('Görünüm', 'g', D, gor.map((v) => ({ v, y: GOR_AD[v], kapali: D.amac !== 'T' && v === 'ted', ip: D.amac !== 'T' && v === 'ted' ? 'Kullanım amacı seçiliyken yalnız Botaş' : '' })))
          + cipSatiri('Grup', 'grup', D, GRUP_SEC.map((o) => Object.assign({}, o, D.g === 'ted' ? { kapali: true, ip: 'Tedarikçiler görünümünde grup yok' } : {})))
          + (tur !== 'cng' ? amacSatiri(D, donemAmaclari(al, L)) : '')
          + sutunSatiri(D, (x) => (x === 'kay' || x === 'lp' ? k === 'toplam' : x === 'tk' ? tkVar : true), gyYok) + cipSatiri('KDV', 'kdv', D, KDV_SEC);
        return Object.assign({
          ustSecim: secimKutulari(D, ay, S, sag),
          aciklama: '', // v72: seçim zaten üstte (pencerenin üstü sıkı)
          kdvNotu: true,
          not: gyNot + NOT_PAY + (D.amac !== 'T' || D.g === 'kademe' ? NOT_AMAC : '') + NOT_HESAP(tur) + (D.g === 'sirket' ? 'Gruba ya da şirkete tıklayınca ayrıntısı açılır; ▾ / ▸ grubu açar, kapar. Nevşehir ve Niğde tek şirkettir: Kapadokya. ' : '') + NOT_DONEM,
          sonra: (ic) => tabloTiklama(ic, D, id, (kp) => {
            const ad = kp.slice(2), tam = ic.classList.contains('tam-acik');
            if (kp[0] === 'g') { const g = gr.find((x) => x.ad === ad); if (g) kapsamPencere({ ad, sirketler: g.sirketler, birimler: g.birimler, grup: true }, tur, ay, Dp, tam); return; }
            for (const g of gr) { const b = g.birimler.find((x) => x.ad === ad); if (b) { kapsamPencere({ ad, sirketler: b.sirketler, grup: false, grupAd: g.ad }, tur, ay, Dp, tam); return; } }
          }),
        }, r);
      } finally { kdvC = eskiC; } },
    });
  }

  /** v70 / v71: grup ya da şirket ayrıntısı (pencerede gruba / şirkete, kutuda gruba tıklayınca; üstte açılır, geri ile dönülür).
      kapsam: { ad, sirketler, grup, birimler (grupta), grupAd (şirkette) }. Görünümler: Şirketler (grupta), İller (Kapadokya gibi
      birden çok ilde), Aylar, Kullanım amacı (Botaş), LNG / CNG lokasyonları. Üstte ne açıldığı (Grup / Şirket) belirgin */
  function kapsamPencere(kapsam, tur, ay, bas, tamAcik) {
    const id = `kapsam-${kapsam.grup ? 'grup' : 'sirket'}-${tur}`, L = kapsam.sirketler, cok = !kapsam.grup && L.length > 1;
    pnYaz(id, Object.assign(pnOku(id), { y: bas.y, n: String(bas.n), aylar: (bas.aylar || []).slice(), ayAc: '0', amac: tur === 'cng' ? 'T' : bas.amac || 'T', kdv: bas.kdv === 'h' ? 'h' : 'd' }));
    const gor = [kapsam.grup ? 'sirket' : null, 'matris', cok ? 'il' : null, 'aylar', tur !== 'cng' ? 'kademe' : null, tur !== 'botas' ? 'lok' : null].filter(Boolean);
    const ilk = kapsam.grup ? 'sirket' : cok ? 'il' : tur === 'cng' ? 'lok' : tur === 'botas' ? 'kademe' : 'aylar';
    const turAd = kapsam.turAd || (kapsam.grup ? 'grup' : 'şirket'), baslikP = `${kapsam.ad} · ${turAd} ayrıntısı · ${TUR_AD[tur]}`;
    const birimler = kapsam.birimler || [], grupAd = kapsam.grupAd || '';
    const kapAlt = kapsam.grup ? `${birimler.filter((b) => !b.diger).length} dağıtım şirketi: ${birimler.map((b) => b.ad).join(', ')}`
      : [cok ? L.join(' + ') : '', grupAd].filter(Boolean).join(' · ');
    let Dp = null;
    return pencere({
      id, baslik: baslikP, tamAcik, genisAc: true,
      vars: Object.assign({ y: bas.y, n: String(bas.n), aylar: [], ayAc: '0', g: ilk, amac: 'T', amacAc: '0', sutAc: '0', olc: 'iki', akr: '0', mk: {}, kdv: 'd' }, sutIlk()),
      git: odemeGit(tur),
      birim: (D, B) => rz('sm3', 'alış', B) + rz('tl', kdvAd(D), B),
      ciz(D, B0) { const eskiC = kdvC; kdvC = kdvCarpan(D); try { const B = kdvB(B0, D);
        Dp = D;
        secimDuzelt(D, ay);
        if (!gor.includes(D.g)) D.g = ilk;
        amacDuzelt(D, tur);
        if (D.amac !== 'T' && D.g === 'lok') D.g = gor.includes('kademe') ? 'kademe' : 'aylar';
        pnYaz(id, D);
        const S = secimAylari(D, ay), al = S.al, son = al[al.length - 1] || ay, dy = donemYaz(S);
        const k = kaynakAl(tur, D.g, D.amac), tkVar = tur === 'botas' && D.amac === 'T' && D.g !== 'kademe';
        const tlAd = k === 'botas' && (D.amac !== 'T' || D.g === 'kademe') ? 'Dönem faturası' : 'Ödenecek';
        const gorSec = () => cipSatiri('Görünüm', 'g', D, gor.map((v) => ({ v, y: GOR_AD[v], kapali: D.amac !== 'T' && v === 'lok', ip: D.amac !== 'T' && v === 'lok' ? 'Kullanım amacı seçiliyken yalnız Botaş' : '' })));
        const altYaz = () => `${kapAlt}${kapAlt ? ' · ' : ''}${k === 'botas' && tur === 'toplam' ? 'yalnız Botaş' : TUR_AD[k === 'cng' ? 'cng' : tur]}${D.amac !== 'T' ? ' · kullanım amacı: ' + amacAd(D.amac) : ''}`;
        if (D.g === 'matris') { // v72: grupta şirketler × aylar; şirkette kullanım amacı (LNG / CNG'de tedarikçi) × aylar
          const grM = kapsam.grup ? [{ ad: kapsam.ad, birimler, say: birimler.filter((b) => !b.diger).length }] : [{ ad: kapsam.ad, birimler: [{ ad: kapsam.ad, sirketler: L }], say: 1 }];
          return matrisPencereIcerik({ D, id, tur, al, dy, gr: grM, grupGoster: false, tek: !kapsam.grup, k, B, tlAd, S, ay,
            sag: gorSec() + (tur !== 'cng' ? amacSatiri(D, donemAmaclari(al, L)) : '') + cipSatiri('KDV', 'kdv', D, KDV_SEC),
            kap: { tip: kapsam.grup ? 'grup' : 'sirket', tipAd: kapsam.tipAd || (kapsam.grup ? 'Grup' : 'Şirket'), ad: kapsam.ad, alt: altYaz() },
            baslik: `${baslikP} · ${dy.ad} · ${kapsam.grup ? 'şirket × ay' : 'kullanım amacı × ay'}`, dosya: `${kapsam.ad}-matris-${al[0] || ''}_${son}` });
        }
        const c = { amac: D.amac, L, grup: 'T', k, kapsam };
        const satirlar = satirUret(D.g, c, al), gyYok = S.n === 0;
        const gyNot = !gyYok && (D.k_gy === '1' || D.k_dg === '1') ? gecenEkle(satirlar, D.g, c, al) : '';
        const bl = sutunBloklari(k, D, { kay: k === 'toplam', tk: tkVar ? GT.h.taksitler(son) : null, tlAd, n: al.length, tek: S.tek });
        const r = blokTablosu({ ilkAd: ILK_AD[D.g], bl, satirlar, B, tlBirim: `${B.b} · ${kdvAd(D)}`,
          ust: GT.ozet.baslik(), baslik: `${kapsam.ad} · ${turAd} ayrıntısı · ${TUR_AD[tur]} · ${dy.ad}`, alt: `${GOR_AD[D.g].toLocaleLowerCase('tr')}${D.amac !== 'T' ? ' · ' + amacAd(D.amac) : ''} · ${birimYazi(B, D)}`,
          dosya: `${kapsam.ad}-${D.g}-${al[0] || ''}_${son}` });
        const alt = altYaz();
        const bant = ustBant({ dy, tip: kapsam.grup ? 'grup' : 'sirket', tipAd: kapsam.tipAd || (kapsam.grup ? 'Grup' : 'Şirket'), ad: kapsam.ad, alt, x: satirlar[satirlar.length - 1].x, k, B, tlAd });
        r.icerik = bant + (al.length ? '' : '<div class="bos">Bu dönemin verisi yok</div>') + r.icerik;
        const sag = gorSec()
          + (tur !== 'cng' ? amacSatiri(D, donemAmaclari(al, L)) : '')
          + sutunSatiri(D, (x) => (x === 'kay' || x === 'lp' ? k === 'toplam' : x === 'tk' ? tkVar : true), gyYok) + cipSatiri('KDV', 'kdv', D, KDV_SEC);
        return Object.assign({
          ustSecim: secimKutulari(D, ay, S, sag),
          aciklama: '', // v72: seçim zaten üstte
          kdvNotu: true,
          not: gyNot + NOT_PAY + (D.amac !== 'T' || D.g === 'kademe' ? NOT_AMAC : '') + (D.g === 'lok' ? 'Lokasyon: alış revize hariç, ödenecek revize dahil (KDV dahil). ' : '') + NOT_HESAP(tur) + (D.g === 'sirket' ? 'Şirkete tıklayınca ayrıntısı açılır. ' : '') + NOT_DONEM,
          sonra: (ic) => tabloTiklama(ic, D, id, (kp) => {
            const b = birimler.find((x) => x.ad === kp.slice(2));
            if (b) kapsamPencere({ ad: b.ad, sirketler: b.sirketler, grup: false, grupAd: kapsam.ad }, tur, ay, Dp, ic.classList.contains('tam-acik'));
          }),
        }, r);
      } finally { kdvC = eskiC; } },
    });
  }

  function ustBolum(ay, yil) {
    const sec = u.el('<section class="ana-ust"></section>');
    sec.appendChild(toplamKutusu(ay, yil));
    return sec;
  }

  // =====================================================================
  //  Bölüm 1 kutucukları
  // =====================================================================
  function botasKutu(ay, yil, aylar) {
    const B = IKI, son = aylar[aylar.length - 1];
    const yapi = sirketYapi(son);
    // v24: bütün kutucuk tablolarında belirgin sütun başlıkları (kullanıcı istedi)
    const govde = `<table class="ku-tablo"><thead><tr><th>Şirket grubu</th><th>Ödenecek<small>${B.b}</small></th></tr></thead><tbody>${yapi.map((g) => { const v = botasOdeme(aylar, g.sirketler).J; return `<tr><th>${u.esc(g.ad)}<small>${g.sirketler.length} şirket</small></th><td${tamT(v)}>${B.f(v)}</td></tr>`; }).join('')}
      <tr class="genel"><th>Toplam</th><td${tamT(botasOdeme(aylar, null).J)}>${B.f(botasOdeme(aylar, null).J)}</td></tr></tbody></table>`;
    return kutu({ sinif: 'k-botas', sk: 'botas', birim: rz('tl', 'KDV dahil'), baslik: 'Botaş ödemeleri', alt: `${donemYazi(ay, yil)} · KDV dahil`, govde, tam: true, ipucu: 'şirketler (il) · 18 / 25 · paylaş ›', ac: (t) => odemePencere('botas', ay, yil, aylar, t) });
  }
  function cngKutu(ay, yil, aylar) {
    const B = IKI, l = tedarikciVerisi(aylar), top = u.sum(l, (x) => x.toplam);
    const ilk = l.slice(0, KUTU_SATIR), kalan = l.slice(KUTU_SATIR);
    // tedarikçi adları belirgin (kullanıcı istedi), yanında gaz türü
    let govde = ilk.map((x) => `<tr class="ted"><th>${u.esc(x.ted)}${tedGaz(x.ted) ? `<small>${u.esc(tedGaz(x.ted))}</small>` : ''}</th><td${tamT(x.toplam)}>${B.f(x.toplam)}</td></tr>`).join('');
    if (kalan.length) { const v = u.sum(kalan, (x) => x.toplam); govde += `<tr class="diger"><th>Diğer ${kalan.length} tedarikçi</th><td${tamT(v)}>${B.f(v)}</td></tr>`; }
    govde = l.length ? `<table class="ku-tablo"><thead><tr><th>Tedarikçi</th><th>Ödenecek<small>${B.b}</small></th></tr></thead><tbody>${govde}<tr class="genel"><th>Toplam</th><td${tamT(top)}>${B.f(top)}</td></tr></tbody></table>`
      : '<div class="ku-bos">Bu dönemde LNG/CNG alışı yok</div>';
    return kutu({ sinif: 'k-cng', sk: 'cng', birim: rz('tl', 'KDV dahil'), baslik: 'LNG / CNG ödemeleri', alt: `${donemYazi(ay, yil)} · KDV dahil`, govde, tam: true, ac: (t) => odemePencere('cng', ay, yil, aylar, t) });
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
    const sm3 = u.sum(l, (x) => x.sm3), kdvli = u.sum(l, (x) => x.kdvli);
    l.forEach((x) => { x.pay = sm3 ? x.sm3 / sm3 : 0; x.payTL = kdvli ? x.kdvli / kdvli : 0; });
    return { l, sm3, matrah: u.sum(l, (x) => x.matrah), kdvli, tasima };
  }
  const kAd = (kat) => GT.grafik.kademeAd(kat);
  /** Kademe ölçüsü (v26, kullanıcı istedi: kademelere göre alışta TL de seçilebilsin): 'sm3' alış miktarı, 'tl' tutar (KDV dahil,
      taşıma hariç). Kutucuk ve pencere aynı seçimi kullanır */
  const kademeOlcu = (D) => (D && D.olcu === 'tl' ? 'tl' : 'sm3');
  const olcuSecici = (olcu) => `<span class="ku-olcu" data-ku-arac role="group" aria-label="Ölçü: alış (Sm3) ya da tutar (TL)">`
    + `<button type="button" class="sm3" data-olcu="sm3" aria-pressed="${olcu === 'sm3'}" title="Alış miktarı (Sm3)">Sm3</button>`
    + `<button type="button" class="tl" data-olcu="tl" aria-pressed="${olcu === 'tl'}" title="Tutar (TL, KDV dahil, taşıma hariç)">TL</button></span>`;
  // ---- v68 (kullanıcı istedi): kullanım amacına göre alış — Sm3 toplamı aylık ve yıllık; Enerya grubu / Büyük Marmara grubu,
  //      şirket bazlı ve kullanım amacına göre, hepsi yüzdeli. Grup adı Botaş Alışları'ndaki kuralla: grubu boş ya da "Diğer"
  //      olan şirketler (Yalova, Çorlu) Büyük Marmara'dır ----
  /** Şirket grupları (son ayın ödeme yapısından): [{ ad, sirketler }] */
  const alisGruplari = (son) => GT.h.odemeBotas(son).gruplar.map((g) => ({ ad: !g.ad || g.ad === 'Diğer' ? 'Büyük Marmara' : g.ad, sirketler: g.satirlar.map((s) => s.sirket) }));
  /** Dönemin küpü: şirket → kullanım amacı → { kat, tip, sm3, kdvli } (taşıma hariç) */
  function alisKupu(aylar) {
    const h = GT.h, k = new Map();
    for (const s of h.sirketler()) k.set(s.ad, new Map());
    for (const a of aylar) for (const s of h.sirketler()) {
      const m = k.get(s.ad);
      for (const r of h.botasDonem(a, s.ad).satirlar) {
        if (r.tip === 'Taşıma' || (!r.sm3 && !r.kdvli)) continue;
        const x = m.get(r.kat) || { kat: r.kat, tip: r.tip, sm3: 0, kdvli: 0 };
        x.sm3 += r.sm3; x.kdvli += r.kdvli;
        m.set(r.kat, x);
      }
    }
    return k;
  }
  /** Küpte seçili şirketlerin (null = hepsi) toplamı: { top, kat: Map(kat → değer), tip: Map(kat → tip), konut, serbest } */
  function kupOzet(kup, sirketler, deg) {
    const kat = new Map(), tip = new Map();
    let top = 0, konut = 0;
    for (const [s, m] of kup) {
      if (sirketler && !sirketler.includes(s)) continue;
      for (const x of m.values()) {
        const v = deg(x);
        top += v; kat.set(x.kat, (kat.get(x.kat) || 0) + v); tip.set(x.kat, x.tip);
        if (x.tip === 'Konut') konut += v;
      }
    }
    return { top, kat, tip, konut, serbest: top - konut };
  }
  /** Kullanım amaçları, en çok alınan üstte (Y: sıranın dönemi; A: eşitse ikinci ölçüt) */
  const katSirala = (Y, A) => Array.from(Y.kat.keys()).filter((k) => Y.kat.get(k) || (A && A.kat.get(k)))
    .sort((a, b) => (Y.kat.get(b) || 0) - (Y.kat.get(a) || 0) || (A ? (A.kat.get(b) || 0) - (A.kat.get(a) || 0) : 0));
  /** İki dönem: ay (seçili ay; yıl görünümünde yılın son ayı) ve yıl (yılbaşından o aya; yıl görünümünde bütün yıl) */
  function alisDonemleri(ay, yil, aylar) {
    const son = aylar[aylar.length - 1] || ay, y = son.slice(0, 4), yl = yil ? aylar : yilAylari(y, son), ar = yilAraligi(y, son);
    return { son, y, ayL: [son], yilL: yl.length ? yl : [son], ayAd: u.ayAd(son), yilAd: `${y}${ar ? ' · ' + ar : ''}` };
  }
  const payTd = (v, t) => { if (t && v === t) return '<td class="ku-pay">%100</td>'; const p = t ? v / t : 0; return `<td class="ku-pay">${yuzde(p)}${payBar(p)}</td>`; };
  /** Dar yerde (telefon, dar kutu) Pay sütunu gizlenir; pay rakamın altında küçük yazılır */
  const kP = (v, t) => `<small class="k-p">${!t ? '' : v === t ? '%100' : yuzde(v / t)}</small>`;
  function kademeKutu(ay, yil, aylar) {
    const olcu = kademeOlcu(pnOku('kademe')), tlMi = olcu === 'tl', B = IKI, f = tlMi ? B.f : B.m, ub = tlMi ? B.b : B.mb;
    const deg = (x) => (tlMi ? x.kdvli : x.sm3), dn = alisDonemleri(ay, yil, aylar), gr = alisGruplari(dn.son);
    const kA = alisKupu(dn.ayL), kY = alisKupu(dn.yilL), A = kupOzet(kA, null, deg), Y = kupOzet(kY, null, deg);
    // satıra tıklanınca pencere o satırın görünümüyle açılır (toplam ve gruplar → şirketler; kullanım amacı → Enerya / B. Marmara)
    const satir = (sinif, ad, a, y, g) => `<tr class="${sinif}" data-kg="${g}"><th>${ad}</th><td>${f(a)}${kP(a, A.top)}</td>${payTd(a, A.top)}<td>${f(y)}${kP(y, Y.top)}</td>${payTd(y, Y.top)}</tr>`;
    const katlar = katSirala(Y, A), ilk = katlar.slice(0, KUTU_SATIR), kalan = katlar.slice(KUTU_SATIR);
    let govde = satir('k-top', 'Toplam', A.top, Y.top, 'bolge')
      + gr.map((g) => satir('k-grup', `${g.ad === 'Büyük Marmara' ? '<span class="k-uzun">Büyük Marmara</span><span class="k-kisa">B.&nbsp;Marmara</span>' : u.esc(g.ad)}<small>${g.sirketler.length} şirket</small>`, kupOzet(kA, g.sirketler, deg).top, kupOzet(kY, g.sirketler, deg).top, 'bolge')).join('')
      + '<tr class="k-ara"><th colspan="5">Kullanım amacı</th></tr>'
      + ilk.map((kat) => satir('', u.amacHtml(kat), A.kat.get(kat) || 0, Y.kat.get(kat) || 0, 'grup')).join('');
    if (kalan.length) govde += satir('diger', `Diğer ${kalan.length} satır`, u.sum(kalan, (x) => A.kat.get(x) || 0), u.sum(kalan, (x) => Y.kat.get(x) || 0), 'kademe');
    govde = Y.top ? `<table class="ku-tablo k-alis"><thead><tr><th>${tlMi ? 'Tutar' : 'Alış'}</th><th>${u.esc(dn.ayAd)}<small>${ub}</small></th><th class="k-payb">Pay %</th><th>${u.esc(dn.yilAd).replace(/(\S+–\S+)$/, '<span class="k-nw">$1</span>')}<small>${ub}</small></th><th class="k-payb">Pay %</th></tr></thead><tbody>${govde}</tbody></table>`
      : '<div class="ku-bos">Bu dönemde Botaş alışı yok</div>';
    const k = kutu({
      sinif: 'k-kademe', sk: 'kademe', birim: tlMi ? rz('tl', 'KDV dahil · taşıma hariç') : rz('sm3', 'alış'), arac: olcuSecici(olcu),
      baslik: 'Kullanım amacına göre alış', alt: `Botaş · ${gr.map((g) => `${u.esc(g.ad)} ${g.sirketler.length}`).join(' + ')} şirket · ay ve yıl toplamı${tlMi ? ' · dönem faturası' : ''}`, govde, tam: true,
      ac: (t) => kademePencere(ay, yil, aylar, t).then((D) => { if (D && kademeOlcu(D) !== olcu) kutuYenile(k, () => kademeKutu(ay, yil, aylar)); }),
    });
    const tb = k.querySelector('.k-alis');
    if (tb) tb.addEventListener('click', (e) => { const r = e.target.closest('tr[data-kg]'); if (!r) return; pnYaz('kademe', Object.assign(pnOku('kademe'), { g: r.dataset.kg, v68: 1 })); });
    k.querySelector('.ku-olcu').addEventListener('click', (e) => {
      const b = e.target.closest('[data-olcu]');
      if (!b) return;
      e.stopPropagation();
      if (b.dataset.olcu === olcu) return;
      const D = pnOku('kademe'); D.olcu = b.dataset.olcu; pnYaz('kademe', D);
      kutuYenile(k, () => kademeKutu(ay, yil, aylar));
    });
    k.querySelector('.ku-olcu').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
    return k;
  }
  /** Kademe penceresi. v68 (kullanıcı istedi): görünümler Enerya / B. Marmara (kullanım amacı × grup), Şirketler (grup → şirket),
      Kullanım amacı (şirket ya da grup seçilir) ve Aylar; dönem ay, yıl ya da ikisi yan yana; her kırılımda pay (%) */
  function kademePencere(ay, yil, aylar, tamAcik) {
    const dn = alisDonemleri(ay, yil, aylar), son = dn.son, yapi = alisGruplari(son);
    const oncesi = veriAylari().filter((a) => a <= son);
    const D0 = pnOku('kademe');
    if (!D0.v68) pnYaz('kademe', Object.assign(D0, { v68: 1, g: 'grup', donem: 'iki' })); // v68 açılışı: Enerya / B. Marmara, ay ve yıl
    return pencere({
      id: 'kademe', baslik: 'Kullanım amacına göre Botaş alışı', vars: { g: 'grup', sec: 'T', kars: 'yok', olcu: 'sm3', donem: 'iki' }, tamAcik,
      birim: (D, B) => (kademeOlcu(D) === 'tl' ? rz('tl', 'KDV dahil · taşıma hariç', B) : rz('sm3', 'taşıma hariç', B)),
      git: { yazi: 'Botaş Alışları →', f: () => GT.app.git('botas') },
      ciz(D, B) {
        const gorunumler = [
          { v: 'grup', y: 'Enerya / B. Marmara', ipucu: 'Kullanım amaçları Enerya grubu, Büyük Marmara grubu ve toplam olarak, yüzdeleriyle' },
          { v: 'bolge', y: 'Şirketler', ipucu: 'Grup → şirket, toplam içindeki payıyla' },
          { v: 'kademe', y: 'Kullanım amacı', ipucu: 'Bütün kullanım amaçları; üstte dağıtım şirketi ya da grup seçilir' },
          { v: 'aylar', y: 'Aylar', kapali: oncesi.length < 2, ipucu: oncesi.length < 2 ? 'Önceki ay verisi yok' : 'Aylar yan yana, en çok 12 ay (en yeni solda); daha eski yıllar üstte kapalı' },
        ];
        if (!gorunumler.some((o) => o.v === D.g && !o.kapali)) D.g = 'grup';
        if (!secGecerli(D.sec, yapi)) D.sec = 'T';
        // ölçü (v26, kullanıcı istedi): alış Sm3 ya da tutar TL (KDV dahil, taşıma hariç)
        D.olcu = kademeOlcu(D);
        const tlMi = D.olcu === 'tl', fm = tlMi ? B.f : B.m, ub = tlMi ? B.b : B.mb, olcuAd = tlMi ? 'Tutar' : 'Alış';
        const deg = (x) => (tlMi ? x.kdvli : x.sm3), tt = (v) => (tlMi ? tamT(v) : '');
        const olcuNot = tlMi ? 'KDV dahil, taşıma hariç' : 'taşıma hariç';
        const donemler = [{ v: 'ay', y: dn.ayAd }, { v: 'yil', y: dn.yilAd, ipucu: yil ? `${dn.y} yılı` : `${dn.y} yılbaşından ${dn.ayAd} sonuna` }, { v: 'iki', y: 'Ay ve yıl', ipucu: 'Ay ve yıl toplamı yan yana' }];
        if (!donemler.some((o) => o.v === D.donem)) D.donem = 'iki';
        const tek = D.donem !== 'iki', P = D.donem === 'yil' ? dn.yilL : dn.ayL, PAd = D.donem === 'yil' ? dn.yilAd : dn.ayAd;
        const gecen = P.map(oncekiYil);
        const karslar = [{ v: 'yok', y: 'Yok' }, { v: 'gecen', y: D.donem === 'yil' ? 'Önceki yıl ile' : 'Geçen yılın aynı ayı', kapali: !veriVar(gecen), ipucu: veriVar(gecen) ? `${donemAdi(gecen)} ile karşılaştır` : `${donemAdi(gecen)} verisi yok` }];
        if (!karslar.some((k) => k.v === D.kars && !k.kapali)) D.kars = 'yok';
        const karsVar = tek && (D.g === 'kademe' || D.g === 'bolge');
        const A = karsVar && D.kars === 'gecen' ? gecen : null;
        const secimli = D.g === 'kademe' || D.g === 'aylar', sl = secimli ? secSirketler(D.sec, yapi) : null;
        const ust = GT.ozet.baslik(), dAd = tek ? PAd : `${dn.ayAd} ve ${dn.yilAd}`;
        // kapsam: hangi şirketler (tutar satırı yok; kullanıcı istedi)
        const kapsamGr = yapi.map((g) => ({ ad: g.ad, l: g.sirketler.filter((s) => !sl || sl.includes(s)) })).filter((g) => g.l.length);
        const nS = u.sum(kapsamGr, (g) => g.l.length);
        const kapsam = `<div class="pn-kapsam"><div><b>Kapsam:</b> ${nS} dağıtım şirketi — ${kapsamGr.map((g) => `<b>${u.esc(g.ad)}</b> (${g.l.length}): ${u.esc(g.l.join(', '))}`).join(' · ')}</div></div>`;
        const kapsamNot = `Kapsam: ${kapsamGr.map((g) => `${g.ad} (${g.l.join(', ')})`).join('; ')}.`;
        const ustSecim = secimli ? sirketSecimi(D.sec, yapi) : '';
        const olculer = [{ v: 'sm3', y: 'Alış (Sm3)', ipucu: 'Alış miktarı (Sm3)' }, { v: 'tl', y: 'Tutar (TL)', ipucu: 'Dönem faturası tutarı (TL, KDV dahil, taşıma hariç)' }];
        const gruplar = [{ ad: 'Ölçü', anahtar: 'olcu', l: olculer }, { ad: 'Görünüm', anahtar: 'g', l: gorunumler },
          D.g === 'aylar' ? null : { ad: 'Dönem', anahtar: 'donem', l: donemler }, karsVar ? { ad: 'Karşılaştır', anahtar: 'kars', l: karslar } : null];
        const pM = (v, t) => yuzde(t ? v / t : 0);
        if (D.g === 'aylar') {
          // önceki aylar: kademeler × aylar (Sm3 ya da TL); sıra bütün dönemde en çok alınan (en yüksek tutar) üstte
          const kv = new Map();
          const kAy = (a) => { if (!kv.has(a)) kv.set(a, kademeVerisi([a], sl)); return kv.get(a); };
          const katDeg = (al, kat) => u.sum(al, (a) => { const x = kAy(a).l.find((y) => y.kat === kat); return x ? deg(x) : 0; });
          const satirlar = kademeVerisi(oncesi, sl).l.slice().sort((a, b) => deg(b) - deg(a)).map((x) => ({ ad: kAd(x.kat), alt: '', v: (al) => katDeg(al, x.kat) }))
            .concat([{ ad: 'Toplam', tip: 'genel', v: (al) => u.sum(al, (a) => deg(kAy(a))) }]);
          const r = matrisGorunum({ ay, yil, son, D, ilk: 'Kullanım amacı', satirlar, f: fm, tutarMi: tlMi, birim: `${ub} · ${olcuNot}`,
            baslik: `Kullanım amacına göre Botaş ${tlMi ? 'tutarı' : 'alışı'} · ${secAd(D.sec)} · aylar`, alt: `${secAd(D.sec)} · ${nS} şirket · ${ub}, ${olcuNot}`, dosya: `kademe-aylar-${yil || ay}` });
          return Object.assign({ ustSecim, gruplar, not: `Botaş dönem faturasındaki kullanım amaçları ve kademeleri (taşıma ayrı), ${tlMi ? 'en yüksek tutar' : 'en çok alınan'} üstte.` }, r, { icerik: kapsam + r.icerik });
        }
        const tlNot = tlMi ? ' Tutar dönem faturasıdır (KDV dahil); taşıma bedeli ayrıca faturalanır. Ödenecek tutar önceki ayın fiyat farkını da içerir.' : '';
        const aciklama = `<b>${u.esc(dAd)}</b> · ${u.esc(secimli ? secAd(D.sec) : 'Enerya ve Büyük Marmara')} · ${ub} · ${olcuNot}${A ? ` · ${u.esc(donemAdi(A))} ile` : ''}`;
        if (D.g === 'grup') {
          // kullanım amacı × grup: her grubun sütununda kullanım amacının o gruptaki payı; altta grupların toplam içindeki payı
          const tablo = (L) => {
            const kup = alisKupu(L), G = yapi.map((g) => kupOzet(kup, g.sirketler, deg)), T = kupOzet(kup, null, deg), katlar = katSirala(T);
            const hc = (v, t, sinif = '') => `<td${sinif}${tt(v)}>${fm(v)}${kP(v, t)}</td>${payTd(v, t)}`;
            const govde = katlar.map((kat) => `<tr><th>${u.amacHtml(kat)}</th>${G.map((x) => hc(x.kat.get(kat) || 0, x.top)).join('')}${hc(T.kat.get(kat) || 0, T.top, ' class="top"')}</tr>`).join('')
              + `<tr class="genel"><th>Toplam</th>${G.concat([T]).map((x) => hc(x.top, x.top, ' class="top"')).join('')}</tr>`
              + `<tr class="ek-satir k-grup-pay"><th>Grup payı<small>toplam içinde</small></th>${G.concat([T]).map((x) => `<td>${kP(x.top, T.top)}</td>${payTd(x.top, T.top)}`).join('')}</tr>`;
            const bas = yapi.map((g) => `<th>${u.esc(g.ad)}<small>${ub}</small></th><th class="k-payb">Pay %</th>`).join('') + `<th>Toplam<small>${ub}</small></th><th class="k-payb">Pay %</th>`;
            const html = T.top ? tabloHtml(`<th>Kullanım amacı</th>${bas}`, govde, 'pn-kademe pn-alis') : '<div class="ku-bos">Bu dönemde Botaş alışı yok</div>';
            const model = {
              kolonlar: [{ ad: 'Kullanım amacı' }].concat(...yapi.map((g) => [{ ad: `${g.ad} (${ub})` }, { ad: 'Pay %' }]), [{ ad: `Toplam (${ub})` }, { ad: 'Pay %' }]),
              satirlar: katlar.map((kat) => ({ h: [kAd(kat)].concat(...G.map((x) => [fm(x.kat.get(kat) || 0), pM(x.kat.get(kat) || 0, x.top)]), [fm(T.kat.get(kat) || 0), pM(T.kat.get(kat) || 0, T.top)]) }))
                .concat([{ tip: 'toplam', h: ['Toplam'].concat(...G.map((x) => [fm(x.top), '%100']), [fm(T.top), '%100']) },
                  { tip: 'alt', h: ['Grup payı (toplam içinde)'].concat(...G.map((x) => ['', pM(x.top, T.top)]), ['', '%100']) }]),
            };
            return { html, model };
          };
          const bol = tek ? [{ ad: PAd, t: tablo(P) }] : [{ ad: dn.ayAd, t: tablo(dn.ayL) }, { ad: dn.yilAd, t: tablo(dn.yilL) }];
          return {
            gruplar, aciklama,
            icerik: kapsam + bol.map((b) => (tek ? '' : `<h4 class="pn-ara">${u.esc(b.ad)}</h4>`) + b.t.html).join(''),
            not: `Her grubun Pay sütunu kullanım amacının o gruptaki payıdır (grup toplamı %100); "Grup payı" satırı grubun toplam içindeki payıdır. Büyük Marmara = ${u.esc((yapi.find((g) => g.ad === 'Büyük Marmara') || { sirketler: [] }).sirketler.join(' + ') || '–')}.${tlNot}`,
            model: () => ({ ust, baslik: `Kullanım amacına göre Botaş ${tlMi ? 'tutarı' : 'alışı'} · Enerya / Büyük Marmara · ${dAd}`, alt: `${ub}, ${olcuNot}`,
              bolumler: bol.map((b) => Object.assign({ baslik: tek ? '' : b.ad }, b.t.model)), not: kapsamNot + tlNot, dosya: `kademe-grup-${tlMi ? 'tutar' : 'alis'}-${yil || ay}` }),
          };
        }
        if (D.g === 'kademe') {
          if (!tek) {
            const a = kupOzet(alisKupu(dn.ayL), sl, deg), y = kupOzet(alisKupu(dn.yilL), sl, deg), katlar = katSirala(y, a);
            const satir = (sinif, ad, tip, va, vy) => `<tr class="${sinif}"><th>${ad}</th><td class="sol">${tip}</td><td class="top"${tt(va)}>${fm(va)}${kP(va, a.top)}</td>${payTd(va, a.top)}<td class="top"${tt(vy)}>${fm(vy)}${kP(vy, y.top)}</td>${payTd(vy, y.top)}</tr>`;
            const govde = katlar.map((kat) => satir('', u.amacHtml(kat), u.esc(y.tip.get(kat) || ''), a.kat.get(kat) || 0, y.kat.get(kat) || 0)).join('') + satir('genel', 'Toplam', '', a.top, y.top);
            return {
              ustSecim, gruplar, aciklama,
              icerik: kapsam + (y.top ? tabloHtml(`<th>Kullanım amacı</th><th class="sol">Tip</th><th>${u.esc(dn.ayAd)}<small>${ub}</small></th><th class="k-payb">Pay %</th><th>${u.esc(dn.yilAd)}<small>${ub}</small></th><th class="k-payb">Pay %</th>`, govde, 'pn-kademe pn-alis') : '<div class="ku-bos">Bu seçimde Botaş alışı yok</div>'),
              not: `Botaş dönem faturasındaki kullanım amaçları ve kademeleri, yılda ${tlMi ? 'en yüksek tutar' : 'en çok alınan'} üstte (taşıma ayrı).${tlNot}`,
              model: () => ({ ust, baslik: `Kullanım amacına göre Botaş ${tlMi ? 'tutarı' : 'alışı'} · ${dAd}`, alt: `${secAd(D.sec)} · ${nS} şirket · ${ub}, ${olcuNot}`,
                bolumler: [{ kolonlar: [{ ad: 'Kullanım amacı' }, { ad: 'Tip', sol: true }, { ad: `${dn.ayAd} (${ub})` }, { ad: 'Pay %' }, { ad: `${dn.yilAd} (${ub})` }, { ad: 'Pay %' }],
                  satirlar: katlar.map((kat) => ({ h: [kAd(kat), y.tip.get(kat) || '', fm(a.kat.get(kat) || 0), pM(a.kat.get(kat) || 0, a.top), fm(y.kat.get(kat) || 0), pM(y.kat.get(kat) || 0, y.top)] }))
                    .concat([{ tip: 'toplam', h: ['Toplam', '', fm(a.top), '%100', fm(y.top), '%100'] }]) }],
                not: kapsamNot + tlNot, dosya: `kademe-${tlMi ? 'tutar' : 'alis'}-${yil || ay}` }),
            };
          }
          const v = kupOzet(alisKupu(P), sl, deg), o = A ? kupOzet(alisKupu(A), sl, deg) : null, katlar = katSirala(v);
          const oDeg = (kat) => (o ? o.kat.get(kat) || 0 : null);
          const satir = (sinif, ad, tip, x, oS) => `<tr class="${sinif}"><th>${ad}</th><td class="sol">${tip}</td><td class="top"${tt(x)}>${fm(x)}</td>${o ? `<td${tt(oS)}>${fm(oS)}</td>${oranTd(oS, x)}` : ''}${payTd(x, v.top)}</tr>`;
          const govde = katlar.map((kat) => satir('', u.amacHtml(kat), u.esc(v.tip.get(kat) || ''), v.kat.get(kat) || 0, oDeg(kat))).join('') + satir('genel', 'Toplam', '', v.top, o ? o.top : null);
          const an = A ? donemAdi(A) : '';
          return {
            ustSecim, gruplar, aciklama,
            icerik: kapsam + (v.top ? tabloHtml(`<th>Kullanım amacı</th><th class="sol">Tip</th><th>${olcuAd}<small>${ub}</small></th>${o ? `<th>${u.esc(an)}<small>${ub}</small></th><th>Değişim</th>` : ''}<th>Pay %</th>`, govde, 'pn-kademe dar') : '<div class="ku-bos">Bu seçimde Botaş alışı yok</div>'),
            not: `Botaş dönem faturasındaki kullanım amaçları ve kademeleri, ${tlMi ? 'en yüksek tutar' : 'en çok alınan'} üstte (taşıma ayrı).${tlNot}`,
            model: () => ({
              ust, baslik: `Kullanım amacına göre Botaş ${tlMi ? 'tutarı' : 'alışı'} · ${PAd}`, alt: `${secAd(D.sec)} · ${nS} şirket · ${ub}, ${olcuNot}`,
              bolumler: [{ kolonlar: [{ ad: 'Kullanım amacı' }, { ad: 'Tip', sol: true }, { ad: `${olcuAd} (${ub})` }].concat(o ? [{ ad: `${an} (${ub})` }, { ad: 'Değişim' }] : []).concat([{ ad: 'Pay %' }]),
                satirlar: katlar.map((kat) => ({ h: [kAd(kat), v.tip.get(kat) || '', fm(v.kat.get(kat) || 0)].concat(o ? [fm(oDeg(kat)), oranM(oDeg(kat), v.kat.get(kat) || 0)] : []).concat([pM(v.kat.get(kat) || 0, v.top)]) }))
                  .concat([{ tip: 'toplam', h: ['Toplam', '', fm(v.top)].concat(o ? [fm(o.top), oranM(o.top, v.top)] : []).concat(['%100']) }]) }],
              not: kapsamNot + tlNot, dosya: `kademe-${tlMi ? 'tutar' : 'alis'}-${yil || ay}`,
            }),
          };
        }
        // şirketler: grup → şirket; pay = toplam içindeki payı (grup satırı grubun payı)
        const satirlar = [];
        for (const g of yapi) {
          satirlar.push({ ad: g.ad, alt: `${g.sirketler.length} şirket`, tip: 'grup', sl: g.sirketler });
          for (const s of g.sirketler) satirlar.push({ ad: s, tip: 'alt', nokta: u.sirketRenk(s), sl: [s] });
        }
        satirlar.push({ ad: 'Toplam', tip: 'genel', sl: null });
        const topAd = tlMi ? 'Toplam tutar' : 'Toplam alış';
        if (!tek) {
          const kA = alisKupu(dn.ayL), kY = alisKupu(dn.yilL), TA = kupOzet(kA, null, deg).top, TY = kupOzet(kY, null, deg).top;
          const sv = satirlar.map((s) => ({ s, a: kupOzet(kA, s.sl, deg).top, y: kupOzet(kY, s.sl, deg).top }));
          const govde = sv.map(({ s, a, y }) => `<tr class="${satirSinif(s.tip)}"><th>${satirAd(s)}</th><td class="top"${tt(a)}>${fm(a)}${kP(a, TA)}</td>${payTd(a, TA)}<td class="top"${tt(y)}>${fm(y)}${kP(y, TY)}</td>${payTd(y, TY)}</tr>`).join('');
          return {
            gruplar, aciklama,
            icerik: kapsam + tabloHtml(`<th>Şirket</th><th>${u.esc(dn.ayAd)}<small>${ub}</small></th><th class="k-payb">Pay %</th><th>${u.esc(dn.yilAd)}<small>${ub}</small></th><th class="k-payb">Pay %</th>`, govde, 'pn-kademe pn-alis'),
            not: `Pay, şirketin (grup satırında grubun) bütün şirketlerin toplamı içindeki payıdır. Taşıma ${tlMi ? 'tutara' : 'Sm3\'e'} katılmaz.${tlNot}`,
            model: () => ({ ust, baslik: `Botaş ${tlMi ? 'tutarı' : 'alışı'} · şirketler · ${dAd}`, alt: `${ub}, ${olcuNot}`,
              bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: `${dn.ayAd} (${ub})` }, { ad: 'Pay %' }, { ad: `${dn.yilAd} (${ub})` }, { ad: 'Pay %' }],
                satirlar: sv.map(({ s, a, y }) => ({ tip: modelTip(s.tip), h: [modelAd(s), fm(a), pM(a, TA), fm(y), pM(y, TY)] })) }],
              not: kapsamNot + tlNot, dosya: `botas-sirketler-${tlMi ? 'tutar-' : ''}${yil || ay}` }),
          };
        }
        const kuP = alisKupu(P), kO = A ? alisKupu(A) : null, T0 = kupOzet(kuP, null, deg).top;
        const sv = satirlar.map((s) => ({ s, x: kupOzet(kuP, s.sl, deg), o: kO ? kupOzet(kO, s.sl, deg) : null }));
        const govde = sv.map(({ s, x, o }) => `<tr class="${satirSinif(s.tip)}"><th>${satirAd(s)}</th><td${tt(x.konut)}>${fm(x.konut)}</td><td${tt(x.serbest)}>${fm(x.serbest)}</td><td class="top"${tt(x.top)}>${o ? dgUst(x.top, o.top) : ''}${fm(x.top)}</td>${payTd(x.top, T0)}</tr>`).join('');
        return {
          gruplar, aciklama,
          icerik: kapsam + tabloHtml(`<th>Şirket</th><th>Konut<small>${ub}</small></th><th>Serbest<small>${ub}</small></th><th>${topAd}<small>${ub}</small></th><th>Pay %</th>`, govde, 'pn-kademe'),
          not: `Konut ve serbest tüketici (konut dışındaki bütün kullanım amaçları) ayrı; pay, toplam içindeki paydır. Taşıma ${tlMi ? 'tutara' : 'Sm3\'e'} katılmaz.${tlNot}`,
          model: () => ({
            ust, baslik: `Botaş ${tlMi ? 'tutarı' : 'alışı'} · şirketler · ${PAd}`, alt: `${olcuNot} ${tlMi ? 'TL' : 'Sm3'}${A ? ` · ▲▼ ${donemAdi(A)} ile` : ''}`,
            bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: `Konut (${ub})` }, { ad: `Serbest (${ub})` }, { ad: `${topAd} (${ub})` }, { ad: 'Pay %' }],
              satirlar: sv.map(({ s, x, o }) => ({ tip: modelTip(s.tip), h: [modelAd(s), fm(x.konut), fm(x.serbest), Object.assign({ y: fm(x.top) }, o ? GT.paylas.degisim(x.top, o.top) : {}), pM(x.top, T0)] })) }],
            not: kapsamNot + tlNot, dosya: `botas-sirketler-${tlMi ? 'tutar-' : ''}${yil || ay}`,
          }),
        };
      },
    });
  }

  // =====================================================================
  //  Bölüm 2 kutucukları
  // =====================================================================
  // ---- Trend (v24, kullanıcı istedi): iller (dağıtım şirketleri) ve ay / yıl olarak. v26 (kullanıcı istedi): Sm3 ve TL;
  //      ortalama fiyat yok ----
  /** Ay → il → { bSm3, bTL, bTLk, cSm3, cTL, cTLk }: Botaş dönem faturası (taşıma hariç; bTL KDV hariç matrah, bTLk KDV dahil)
      ve LNG/CNG dönem alışı (revize hariç; cTL KDV hariç, cTLk KDV dahil). İl = dağıtım şirketi; LNG/CNG lokasyonu bağlı olduğu
      ilde sayılır. Önbellek bir çizim / pencere boyunca geçerli (veri değişince yeniden kurulur) */
  function ilOnbellek() {
    const m = new Map();
    return (a) => {
      if (m.has(a)) return m.get(a);
      const H = GT.h, r = new Map();
      const al = (il) => { if (!r.has(il)) r.set(il, { bSm3: 0, bTL: 0, bTLk: 0, cSm3: 0, cTL: 0, cTLk: 0 }); return r.get(il); };
      for (const s of H.sirketler()) {
        const x = al(s.ad);
        for (const sa of H.botasDonem(a, s.ad).satirlar) { if (sa.tip === 'Taşıma') continue; x.bSm3 += sa.sm3; x.bTL += sa.matrah - (sa.indirim || 0); x.bTLk += sa.kdvli; }
      }
      for (const c of H.cngAy(a)) { if (c.revize) continue; const x = al(c.lok.sirket || '(il yok)'); x.cSm3 += c.T; x.cTL += c.U; x.cTLk += c.V; }
      m.set(a, r);
      return r;
    };
  }
  /** Kaynak: [Sm3, TL (KDV hariç), TL (KDV dahil)] */
  const TR_KAYNAK = {
    toplam: { ad: 'Botaş + LNG/CNG', k: (x) => [x.bSm3 + x.cSm3, x.bTL + x.cTL, x.bTLk + x.cTLk] },
    botas: { ad: 'Botaş', k: (x) => [x.bSm3, x.bTL, x.bTLk] },
    cng: { ad: 'LNG / CNG', k: (x) => [x.cSm3, x.cTL, x.cTLk] },
  };
  /** Seçili iller (null = hepsi) ve aylar için: 'sm3' alış miktarı, 'tl' alış tutarı (KDV dahil), 'fiyat' ortalama (KDV hariç ÷ Sm3) */
  function trendDeger(V, kaynak, olcu, iller, al) {
    let s = 0, t = 0, tk = 0;
    for (const a of al) for (const [il, x] of V(a)) { if (iller && !iller.includes(il)) continue; const [ks, kt, kk] = TR_KAYNAK[kaynak].k(x); s += ks; t += kt; tk += kk; }
    return olcu === 'sm3' ? s : olcu === 'tl' ? tk : s > 0 ? t / s : null;
  }
  const f4 = (v) => (ok(v) ? u.fmt(v, 4) : '–');
  function trendKutu(ay, yil, aylar) {
    const B = IKI, veri = veriAylari(), V = ilOnbellek();
    const l = aySerisi(ay, yil, aylar).slice(0, KUTU_SATIR);
    const S = (a) => trendDeger(V, 'toplam', 'sm3', null, [a]), T = (a) => trendDeger(V, 'toplam', 'tl', null, [a]);
    const govde = `<table class="ku-tablo"><thead><tr><th>Ay</th><th>Alış<small>${B.mb}</small></th><th>Tutar<small>${B.b}</small></th></tr></thead><tbody>${l.map((a) => {
      const p = u.ayKaydir(a, -1), pv = veri.includes(p);
      return `<tr class="${!yil && a === ay ? 'secili' : ''}"><th>${u.esc(ayKisa(a))}</th><td>${pv ? dgUst(S(a), S(p)) : ''}${B.m(S(a))}</td><td${tamT(T(a))}>${pv ? dgUst(T(a), T(p)) : ''}${B.f(T(a))}</td></tr>`;
    }).join('')}</tbody></table>`;
    return kutu({ sinif: 'k-trend', sk: 'trend', birim: rz('sm3', 'alış') + rz('tl', 'KDV dahil'), baslik: 'Trend', alt: 'Botaş + LNG/CNG · alış ve dönem faturası · ▲▼ önceki aya göre', govde, tam: true, ipucu: 'iller · aylar · yıllar · paylaş ›', ac: (t) => trendPencere(ay, yil, aylar, t) });
  }
  /** Trend penceresi: ölçü (alış Sm3 / tutar TL) × kaynak (Botaş + LNG/CNG, Botaş, LNG/CNG); satırlarda şirket grubu → il,
      sütunlarda aylar (en çok 12, en yeni solda; eski yıllar üstte kapalı) ya da yıllar yan yana */
  function trendPencere(ay, yil, aylar, tamAcik) {
    const son = aylar[aylar.length - 1], V = ilOnbellek(), yillar = yilListesi(son), veri = veriAylari();
    const yapi = sirketYapi(son);
    return pencere({
      id: 'trend2', baslik: 'Trend · alış (Sm3) ve tutar (TL), il bazında', vars: { olcu: 'sm3', kaynak: 'toplam', g: 'aylar', ayr: 'il' }, tamAcik,
      birim: (D, B) => (D.olcu === 'tl' ? rz('tl', 'KDV dahil', B) : rz('sm3', 'alış', B)),
      git: { yazi: 'Botaş Alışları →', f: () => GT.app.git('botas') },
      ciz(D, B) {
        // v26: ortalama fiyat kaldırıldı (kullanıcı istedi); eski "fiyat" seçimi alış miktarına döner
        if (!['sm3', 'tl'].includes(D.olcu)) D.olcu = 'sm3';
        if (!TR_KAYNAK[D.kaynak]) D.kaynak = 'toplam';
        if (!['aylar', 'yillar'].includes(D.g) || (D.g === 'yillar' && yillar.length < 2)) D.g = 'aylar';
        if (!['il', 'grup'].includes(D.ayr)) D.ayr = 'il';
        const tlMi = D.olcu === 'tl', K = TR_KAYNAK[D.kaynak];
        const f = tlMi ? B.f : B.m;
        const birim = tlMi ? `${B.b} · KDV dahil` : B.mb;
        const olcuAd = tlMi ? 'Alış tutarı' : 'Alış miktarı';
        const deg = (iller, al) => trendDeger(V, D.kaynak, D.olcu, iller, al);
        const satirlar = [];
        for (const g of yapi) {
          satirlar.push({ ad: g.ad, alt: `${g.sirketler.length} il`, tip: D.ayr === 'il' ? 'grup' : '', v: (al) => deg(g.sirketler, al) });
          if (D.ayr === 'il') for (const s of g.sirketler) satirlar.push({ ad: s, tip: 'alt', nokta: u.sirketRenk(s), v: (al) => deg([s], al) });
        }
        satirlar.push({ ad: 'Toplam', tip: 'genel', v: (al) => deg(null, al) });
        const gruplar = [
          { ad: 'Ölçü', anahtar: 'olcu', l: [{ v: 'sm3', y: 'Alış miktarı (Sm3)' }, { v: 'tl', y: 'Tutar (TL)', ipucu: 'Dönem faturası, KDV dahil (fiyat farkı / revize hariç)' }] },
          { ad: 'Kaynak', anahtar: 'kaynak', l: Object.entries(TR_KAYNAK).map(([v, x]) => ({ v, y: x.ad })) },
          { ad: 'Görünüm', anahtar: 'g', l: [{ v: 'aylar', y: yil ? 'Aylar' : 'Aylar (en çok 12)', ipucu: 'Aylar yan yana, en yeni solda; daha eski yıllar üstte kapalı' }, { v: 'yillar', y: 'Yıllar yan yana', kapali: yillar.length < 2, ipucu: yillar.length < 2 ? 'Önceki yıl verisi yok' : 'Her il için yıl toplamı' }] },
          { ad: 'Satırlar', anahtar: 'ayr', l: [{ v: 'il', y: 'İller' }, { v: 'grup', y: 'Şirket grupları' }] },
        ];
        // manşet: seçili dönemin alışı (Sm3) ve tutarı (TL), önceki aya göre
        const tp = (o, al) => trendDeger(V, D.kaynak, o, null, al);
        const p = u.ayKaydir(son, -1), pv = !yil && veri.includes(p);
        const manset = `<div class="pn-manset"><b>${u.esc(donemYazi(ay, yil))}</b> · ${u.esc(K.ad)}: alış <b>${B.m(tp('sm3', aylar))}</b> ${B.mb} ${pv ? degisim(tp('sm3', aylar), tp('sm3', [p])) : ''} · tutar <b>${B.f(tp('tl', aylar))}</b> ${B.b} <span class="soluk">KDV dahil</span> ${pv ? degisim(tp('tl', aylar), tp('tl', [p])) : ''}${pv ? ` <span class="soluk">(${u.esc(u.AYLAR[+p.slice(5) - 1])} ayına göre)</span>` : ''}</div>`;
        const not = 'Alış: Botaş (taşıma hariç) ve LNG/CNG dönem Sm3\'ü. Tutar: dönem faturası, KDV dahil (Botaş taşıma hariç; LNG/CNG hizmet bedeli dahil; fiyat farkı / revize hariç). İl = dağıtım şirketi; LNG/CNG lokasyonları bağlı oldukları ilde. Birim fiyatlar Hızlı bilgi\'de.';
        const altY = `${K.ad} · ${olcuAd.toLocaleLowerCase('tr')} · ${birim}`;
        if (D.g === 'aylar') {
          const r = matrisGorunum({ ay, yil, son, D, ilk: 'İl', satirlar, f, tutarMi: tlMi, birim: `${K.ad} · ${birim}`,
            baslik: `${olcuAd} · ${K.ad} · aylara göre`, alt: altY, dosya: `trend-${D.olcu}-${D.kaynak}-aylar-${yil || ay}` });
          return Object.assign({ gruplar, not }, r, { icerik: manset + r.icerik });
        }
        // yıllar yan yana: il × yıl (yıl toplamı); ▲▼ önceki yıla göre (yalnız ay sayısı aynıysa)
        const yAy = (y) => yilAylari(y, son);
        const onc = (i) => { const oy = yillar[i + 1]; return oy && yAy(oy).length === yAy(yillar[i]).length ? oy : null; };
        const govde = satirlar.map((s) => `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th>${yillar.map((y, i) => { const v = s.v(yAy(y)), oy = onc(i); return `<td class="${!yil && y === son.slice(0, 4) ? 'secili' : ''}"${tlMi ? tamT(v) : ''}>${oy ? dgUst(v, s.v(yAy(oy))) : ''}${f(v)}</td>`; }).join('')}</tr>`).join('');
        return {
          gruplar,
          aciklama: `<b>${u.esc(K.ad)}</b> · ${olcuAd.toLocaleLowerCase('tr')} · ${u.esc(birim)} · en yeni yıl solda · yıl toplamı`,
          icerik: manset + tabloHtml(`<th>İl</th>${yillar.map((y) => `<th>${y}<small>${yilAraligi(y, son)} · ${yAy(y).length} ay</small></th>`).join('')}`, govde, 'pn-yillar'),
          not: not + ' ▲▼ yalnız ay sayısı aynı olan yıllar arasında.',
          model: () => ({
            ust: GT.ozet.baslik(), baslik: `${olcuAd} · ${K.ad} · yıllar yan yana`, alt: `${altY} · yıl toplamı`,
            bolumler: [{ kolonlar: [{ ad: 'İl' }].concat(yillar.map((y) => ({ ad: `${y} (${yilAraligi(y, son)}) · ${tlMi ? B.b : B.mb}` }))),
              satirlar: satirlar.map((s) => ({ tip: modelTip(s.tip), h: [modelAd(s)].concat(yillar.map((y, i) => { const v = s.v(yAy(y)), oy = onc(i); return Object.assign({ y: f(v) }, oy ? GT.paylas.degisim(v, s.v(yAy(oy))) : {}); })) })) }],
            dosya: `trend-${D.olcu}-${D.kaynak}-yillar-${yil || ay}`,
          }),
        };
      },
    });
  }

  // ---- TÜFE (v24, kullanıcı istedi): güncel TÜFE (hangi ayın olduğu yazılır), altında cari aya etki eden TÜFE;
  //      pencere Hızlı bilgideki TÜFE ile aynı (GT.grafik.tufeDetay) ----
  function tufeKutu(ay, yil, aylar) {
    const H = GT.h, son = aylar[aylar.length - 1];
    const a0 = GT.S.ana.ayarlar || {}, gec = a0.tufeGecikme === undefined ? 2 : a0.tufeGecikme;
    const kaynak = H.tufeKaynakAy(son), uyg = H.tufeUygulanan(son), gn = GT.grafik.tufeGuncel(son);
    const l = (GT.S.ana.tufe || []).map((t) => t.ay).filter((a) => a <= son && ok(H.tufeDegisim(a))).sort().reverse().slice(0, 3);
    const govde = `<div class="ku-tufe2">
        <div class="kt-g"><span class="kt-et">Güncel TÜFE · ${gn ? u.esc(u.ayAd(gn.ay)) : '–'}</span><span class="ku-buyuk guncel">${gn ? u.fmtYuzde(gn.d, 2) : '–'}</span></div>
        <div class="kt-e"><span class="kt-et">Cari aya etki eden TÜFE · ${u.esc(u.ayAd(kaynak))}</span><span class="kt-d">${uyg === null ? 'girilmedi' : u.fmtYuzde(uyg, 2)}</span></div></div>
      <table class="ku-tablo"><thead><tr><th>TÜFE ayı</th><th>Aylık</th><th>Uygulandığı ay</th></tr></thead><tbody>${l.map((a) => `<tr class="${a === kaynak ? 'secili' : ''}"><th>${u.esc(ayKisa(a))}</th><td>${u.fmtYuzde(H.tufeDegisim(a), 2)}</td><td>${u.esc(ayKisa(u.ayKaydir(a, gec)))}</td></tr>`).join('')}</tbody></table>`;
    return kutu({ sinif: 'k-tufe', sk: 'tufe', birim: u.birimRozet('oran', 'aylık'), baslik: 'TÜFE', alt: `n-${gec}: ${u.esc(u.AYLAR[+son.slice(5) - 1])} hizmet bedeline ${u.esc(u.ayAd(kaynak))} TÜFE'si uygulanır`, govde, ipucu: 'yıllar · endeksler · paylaş ›', ac: () => GT.grafik.tufeDetay(son, yil) });
  }

  // ---- Tedarikçiler (v24: hizmet bedellerinin solunda; bütün tedarikçiler görünür) ----
  /** Tedarikçi listesi: lokasyonlar, alış geçmişi (ilk / son alış ayı, ay sayısı; seçili aya kadar), dönem alışı ve hizmet bedeli */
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
    // alış geçmişi: lokasyonun alış yaptığı aylar (seçili aya kadar bütün veri)
    const gecmis = new Map();
    for (const a of veriAylari().filter((x) => x <= son)) for (const r of H.cngAy(a)) {
      if (r.revize || !(r.T > 0)) continue;
      if (!gecmis.has(r.row.lok)) gecmis.set(r.row.lok, new Set());
      gecmis.get(r.row.lok).add(a);
    }
    const tv = new Map(tedarikciVerisi(aylar).map((x) => [x.ted, x]));
    const hz = (id) => { const x = H.hizmet(son, id); return x && x.h > 0 && !x.eksik ? x.h : null; };
    return adlar.map((ad) => {
      const t = H.tedarikci(ad);
      const lok = lokTum.filter((l) => l.ted === ad).map((l) => Object.assign({ l, aktif: l.aktif !== false, hz: hz(l.id), aylar: gecmis.get(l.id) || new Set() }, lokV.get(l.id) || { sm3: 0, tutar: 0 }))
        .sort((a, b) => (b.aktif - a.aktif) || u.karsilastir(a.l.sirket || '', b.l.sirket || '') || u.karsilastir(a.l.lokasyon, b.l.lokasyon));
      const aktif = t.aktif !== undefined ? t.aktif !== false : lok.some((x) => x.aktif);
      const v = tv.get(ad) || { sm3: 0, toplam: 0 };
      return { ad, gaz: t.gaz || (lok[0] && lok[0].l.gaz) || '', aktif, lok, odeme: v.toplam, sm3: v.sm3 };
    }).sort((a, b) => (b.aktif - a.aktif) || (b.lok.filter((x) => x.aktif).length - a.lok.filter((x) => x.aktif).length) || u.karsilastir(a.ad, b.ad));
  }
  const gazSinif = (g) => (/lng/i.test(g || '') ? 'lng' : /cng/i.test(g || '') ? 'cng' : 'diger');
  const GAZ_AD = { cng: 'CNG', lng: 'LNG', diger: 'Diğer' }, GAZ_SIRA = ['cng', 'lng', 'diger'];
  /** Tedarikçinin (seçili aya kadar) son alış ayı */
  const sonAlis = (x) => { let m = ''; x.lok.forEach((y) => y.aylar.forEach((a) => { if (a > m) m = a; })); return m; };
  /** v29 (kullanıcı istedi): kutucuk hizmet bedelleri kutusu gibi; aktif tedarikçiler CNG / LNG başlıkları altında ağaç dallarıyla.
      Bir tedarikçiye tıklanınca pencere o tedarikçi seçili açılır */
  function tedarikciKutu(ay, yil, aylar) {
    const l = tedarikciListesi(aylar), akt = l.filter((x) => x.aktif), pas = l.length - akt.length, son = aylar[aylar.length - 1];
    const nA = u.sum(l, (x) => x.lok.filter((y) => y.aktif).length), nP = u.sum(l, (x) => x.lok.filter((y) => !y.aktif).length);
    const laSay = (x) => x.lok.filter((y) => y.aktif).length;
    const satir = (x, sonDal) => {
      const la = x.lok.filter((y) => y.aktif), p = x.lok.length - la.length, sa = sonAlis(x);
      return `<tr class="ted dal${sonDal ? ' son' : ''}" data-ted="${u.esc(x.ad)}"><th title="${u.esc(`${x.ad} · ${la.length} aktif lokasyon${p ? ` · ${p} pasif` : ''}`)}">${u.esc(x.ad)}</th>`
        + `<td>${new Set(la.map((y) => y.l.sirket)).size}</td><td class="top">${la.length}${p ? `<small class="pasif-say"> +${p} pasif</small>` : ''}</td>`
        + `<td class="${!sa || sa < son ? 'soluk-td' : ''}"${sa ? ` title="${u.esc(u.ayAd(sa))}"` : ''}>${sa ? u.esc(ayKisa(sa)) : '–'}</td></tr>`;
    };
    const gr = GAZ_SIRA.map((g) => ({ g, l: akt.filter((x) => gazSinif(x.gaz) === g) })).filter((G) => G.l.length);
    const govde = l.length ? `<table class="ku-tablo ted-ku"><thead><tr><th>Tedarikçi</th><th>İl</th><th>Lokasyon</th><th>Son alış</th></tr></thead><tbody>`
      + gr.map((G) => `<tr class="gaz-bas"><th colspan="4"><span class="td-gaz ${G.g}">${GAZ_AD[G.g]}</span><small>${G.l.length} tedarikçi · ${u.sum(G.l, laSay)} lokasyon</small></th></tr>${G.l.map((x, i) => satir(x, i === G.l.length - 1)).join('')}`).join('')
      + `${pas ? `<tr class="diger"><th colspan="4">+${pas} pasif tedarikçi</th></tr>` : ''}</tbody></table>`
      : '<div class="ku-bos">Tanımlı tedarikçi yok</div>';
    let secilen = null;
    const k = kutu({ sinif: 'k-ted', sk: 'ted', birim: u.birimRozet('liste', 'il · lokasyon'), baslik: 'Tedarikçiler', alt: `LNG / CNG · ${akt.length} aktif${pas ? ` / ${pas} pasif` : ''} tedarikçi · ${nA} aktif${nP ? ` / ${nP} pasif` : ''} lokasyon`, govde, ipucu: 'hepsi · şirket → lokasyon · CNG / LNG · aktif / pasif ›',
      ac: () => {
        if (secilen) { const D = pnOku('ted'); D.yol = JSON.stringify([['ted', secilen]]); pnYaz('ted', D); } // v32: pencere o tedarikçi seçili açılır
        secilen = null;
        tedarikciPencere(ay, yil, aylar);
      } });
    k.addEventListener('click', (e) => { const r = e.target.closest && e.target.closest('tr[data-ted]'); secilen = r ? r.dataset.ted : null; }, true);
    return k;
  }
  /** Tedarikçiler penceresi. v32 (kullanıcı istedi: "karışık geliyor"): en üstte "Hepsi" (işaretliyken altındaki seçimler soluk,
      hiçbiri seçili görünmez). Altında Görünüm: Şirketler · Lokasyon · Tedarikçiler · CNG · LNG. Bir başlık seçilince altında
      o başlığın seçenekleri (şirketler, lokasyonlar, tedarikçiler) açılır; bir seçenek seçilince altında kalan başlıklar seçilebilir
      olur (ör. şirketten sonra Lokasyon · Tedarikçiler · CNG · LNG). Görünüm'ün altında başka başlık (kapsam, göster) yok.
      Liste dağıtım şirketine (il) göre, yalnız il → lokasyon ağacı; lokasyonun yanında tedarikçi, CNG / LNG ve aktif / pasif.
      Seçim D.yol'da (JSON): [[başlık, seçenek | null], …]; boş = Hepsi. Yarım adım (seçeneği seçilmemiş başlık) yalnız sonda */
  const TED_BAS = { sirket: 'Şirketler', lok: 'Lokasyon', ted: 'Tedarikçiler', cng: 'CNG', lng: 'LNG' };
  const TED_SEC_AD = { sirket: 'Şirket', lok: 'Lokasyon', ted: 'Tedarikçi' };
  const TED_BAS_IPUCU = { sirket: 'Dağıtım şirketleri (il)', lok: 'Lokasyonlar', ted: 'LNG / CNG tedarikçileri', cng: 'Yalnız CNG lokasyonları', lng: 'Yalnız LNG lokasyonları' };
  /** Seçilmiş adımlardan sonra seçilebilecek başlıklar: lokasyon seçilince başka yok; tedarikçi ya da gaz seçilince CNG / LNG yok */
  const tedKalan = (yol) => {
    const k = new Set(yol.map((a) => a[0]));
    if (k.has('lok')) return [];
    const gazSabit = k.has('cng') || k.has('lng') || k.has('ted');
    return Object.keys(TED_BAS).filter((s) => !k.has(s) && !(gazSabit && (s === 'cng' || s === 'lng')));
  };
  const gazBas = (s) => s === 'cng' || s === 'lng';
  function tedarikciPencere(ay, yil, aylar, tamAcik) {
    const tumL = tedarikciListesi(aylar), son = aylar[aylar.length - 1];
    const yapi = sirketYapi(son);
    const IL_YOK = '(il yok)';
    // tedarikçinin gaz sınıfı (CNG / LNG)
    const tedGs = new Map(tumL.map((x) => [x.ad, gazSinif(x.gaz || (x.lok[0] && x.lok[0].l.gaz))]));
    // bütün lokasyonlar tek listede: tedarikçi pasifse lokasyonu da pasif sayılır
    const lokTum = tumL.flatMap((x) => x.lok.map((y) => ({ id: String(y.l.id), ted: x.ad, gs: tedGs.get(x.ad), il: y.l.sirket || IL_YOK, ad: y.l.lokasyon || '', aktif: x.aktif && y.aktif })));
    const ilSira = (a, b) => { const ia = yapi.findIndex((g) => g.sirketler.includes(a)), ib = yapi.findIndex((g) => g.sirketler.includes(b)); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || u.karsilastir(a, b); };
    const ilRenk = (il) => (il === IL_YOK ? '#7C8AA0' : u.sirketRenk(il));
    const gazRozet = (g) => `<span class="td-gaz ${g}">${GAZ_AD[g]}</span>`;
    const durumRozet = (on) => `<span class="td-durum ${on ? 'aktif' : 'pasif'}">${on ? '● aktif' : '○ pasif'}</span>`;
    const uyar = (s, v) => (y) => (s === 'sirket' ? y.il === v : s === 'lok' ? y.id === v : s === 'ted' ? y.ted === v : y.gs === s);
    const ayni = (l, f) => Array.from(new Set(l.map(f)));
    const secAd = ([s, v]) => (gazBas(s) ? TED_BAS[s] : s === 'lok' ? (lokTum.find((y) => y.id === v) || {}).ad || v : v);
    const tamam = ([s, v]) => v !== null || gazBas(s);
    let secim = [];
    return pencere({
      id: 'ted', baslik: 'LNG / CNG tedarikçileri', vars: { yol: '' }, tamAcik, birimVar: false,
      birim: () => u.birimRozet('liste', 'il · lokasyon'),
      git: [{ yazi: 'Hizmet bedelleri →', f: () => {
        // seçili tedarikçi / şirket hizmet bedelleri penceresinde de seçili açılır
        const t = secim.find((a) => a[0] === 'ted'), i = secim.find((a) => a[0] === 'sirket');
        if (t || i) localStorage.setItem(HZ_SEC, JSON.stringify({ teds: t ? [t[1]] : [], iller: i ? [i[1]] : [] }));
        hizmetPencere(ay, yil);
      } }, { yazi: 'Tanımlar →', f: () => GT.app.git('tanimlar') }],
      ciz(D) {
        ['kapsam', 'g', 'd', 'ts', 'ti', 'ss', 'sg', 'st'].forEach((a) => delete D[a]); // v24-v31 seçimleri
        let ham = [];
        try { const p = JSON.parse(D.yol || '[]'); if (Array.isArray(p)) ham = p; } catch (e) { /* bozuk kayıt: Hepsi */ }
        // seçimi doğrula: her adım bir öncekinin süzdüğü lokasyonlarda geçerli olmalı
        const yol = [], adimLok = [lokTum]; // adimLok[i]: i. adımdan önceki lokasyonlar
        let lok = lokTum;
        for (const a of ham) {
          if (!Array.isArray(a) || !TED_BAS[a[0]] || !tedKalan(yol).includes(a[0])) break;
          const s = a[0], v = a[1] === null || a[1] === undefined || a[1] === '' ? null : String(a[1]);
          if (gazBas(s)) { const l2 = lok.filter(uyar(s)); if (!l2.length) break; yol.push([s, null]); lok = l2; adimLok.push(lok); continue; }
          const l2 = v === null ? [] : lok.filter(uyar(s, v));
          if (!l2.length) { yol.push([s, null]); break; }
          yol.push([s, v]); lok = l2; adimLok.push(lok);
        }
        const yeni = yol.length ? JSON.stringify(yol) : '';
        if (D.yol !== yeni) D.yol = yeni;
        pnYaz('ted', D);
        secim = yol.filter(tamam);
        const hepsi = !yol.length;
        // ---- seçim satırları: Hepsi, Görünüm ve seçtikçe aşağıya açılan satırlar ----
        const cip = (yolV, y, on, o = {}) => `<button type="button" class="kd-cip${o.cls ? ' ' + o.cls : ''}${on ? ' aktif' : ''}" data-g="yol" data-v="${u.esc(JSON.stringify(yolV))}" aria-pressed="${on}"${o.kapali ? ' disabled' : ''}${o.ipucu ? ` title="${u.esc(o.ipucu)}"` : ''}>${on ? '✓ ' : ''}${u.esc(y)}${o.n !== undefined ? ` <small>${o.n}</small>` : ''}</button>`;
        const grup = (ad, etAlt, cls, alt, ic) => `<div class="pn-grup${alt ? ` pn-alt pn-alt${Math.min(alt, 4)}` : ''} ${cls}" role="group" aria-label="${u.esc(ad)}"><span class="et">${u.esc(ad)}${etAlt ? `<small>${u.esc(etAlt)}</small>` : ''}</span>${ic}</div>`;
        const basSay = (s, l) => (gazBas(s) ? l.filter(uyar(s)).length : ayni(l, (y) => (s === 'sirket' ? y.il : s === 'lok' ? y.id : y.ted)).length);
        const basSatir = (onceki, l, secili) => tedKalan(onceki).map((s) => {
          const n = basSay(s, l);
          return cip(onceki.concat([[s, null]]), TED_BAS[s], secili === s, { n, kapali: !n, ipucu: n ? `${TED_BAS_IPUCU[s]} · ${n}${gazBas(s) ? ' lokasyon' : ''}` : 'Bu seçimde yok' });
        }).join('');
        const secenekler = (s, l) => {
          if (s === 'sirket') return ayni(l, (y) => y.il).sort(ilSira).map((il) => ({ v: il, y: il, n: l.filter((y) => y.il === il).length, ipucu: `${il} · lokasyon sayısı` }));
          if (s === 'ted') return ayni(l, (y) => y.ted).sort((a, b) => GAZ_SIRA.indexOf(tedGs.get(a)) - GAZ_SIRA.indexOf(tedGs.get(b)) || u.karsilastir(a, b))
            .map((t) => ({ v: t, y: `${t} · ${GAZ_AD[tedGs.get(t)]}`, n: l.filter((y) => y.ted === t).length, ipucu: `${t} · lokasyon sayısı` }));
          const adSay = new Map(); l.forEach((y) => adSay.set(y.ad, (adSay.get(y.ad) || 0) + 1));
          return l.slice().sort((a, b) => ilSira(a.il, b.il) || u.karsilastir(a.ad, b.ad))
            .map((y) => ({ v: y.id, y: adSay.get(y.ad) > 1 ? `${y.ad} · ${y.il}` : y.ad, ipucu: `${y.il} · ${y.ted} · ${GAZ_AD[y.gs]} · ${y.aktif ? 'aktif' : 'pasif'}`, cls: y.aktif ? '' : 'pasif-cip' }));
        };
        const ust = [`<div class="pn-grup ted-hepsi" role="group" aria-label="Hepsi"><button type="button" class="kd-cip hepsi-sec${hepsi ? ' aktif' : ''}" data-g="yol" data-v="" aria-pressed="${hepsi}" title="${hepsi ? 'Bütün şirketler, lokasyonlar ve tedarikçiler gösteriliyor' : 'Seçimi temizle, hepsini göster'}"><span class="isaret" aria-hidden="true">${hepsi ? '✓' : ''}</span>Hepsi</button><small>${hepsi ? 'bütün şirketler, lokasyonlar ve tedarikçiler · daraltmak için aşağıdan bir başlık seçin' : 'işaretleyince seçim temizlenir, hepsi gösterilir'}</small></div>`,
          grup('Görünüm', hepsi ? 'bir başlık seçin' : '', `ted-sec birincil${hepsi ? ' soluk' : ''}`, 0, basSatir([], lokTum, yol[0] && yol[0][0]))];
        yol.forEach(([s, v], i) => {
          if (!gazBas(s)) ust.push(grup(TED_SEC_AD[s], v === null ? 'birini seçin' : '', 'ted-sec', i + 1, secenekler(s, adimLok[i]).map((o) => cip(yol.slice(0, i).concat([[s, o.v]]), o.y, v === o.v, o)).join('')));
          if (!tamam(yol[i])) return;
          const sonraki = yol[i + 1], html = basSatir(yol.slice(0, i + 1), adimLok[i + 1], sonraki && sonraki[0]);
          if (html) ust.push(grup('Alt başlık', `${secAd(yol[i])} içinde`, 'ted-sec', i + 1, html));
        });
        // ---- liste: dağıtım şirketi (il) → lokasyon; tedarikçi, gaz, durum ----
        const ilM = new Map();
        lok.forEach((y) => { if (!ilM.has(y.il)) ilM.set(y.il, []); ilM.get(y.il).push(y); });
        const iller = Array.from(ilM.keys()).sort(ilSira);
        const sirala = (a, b) => (b.aktif - a.aktif) || GAZ_SIRA.indexOf(a.gs) - GAZ_SIRA.indexOf(b.gs) || u.karsilastir(a.ad, b.ad);
        const nA = lok.filter((y) => y.aktif).length, nP = lok.length - nA, tedSay = ayni(lok, (y) => y.ted).length;
        const durumOzet = (a, p) => [a ? `<span class="td-durum aktif">● ${a} aktif</span>` : '', p ? `<span class="td-durum pasif">○ ${p} pasif</span>` : ''].filter(Boolean).join(' ');
        const gruplar = iller.map((il) => {
          const l = ilM.get(il).slice().sort(sirala), a = l.filter((y) => y.aktif).length;
          return { il, l, a, p: l.length - a, tedler: ayni(l, (y) => y.ted), gazlar: GAZ_SIRA.filter((g) => l.some((y) => y.gs === g)) };
        });
        const govde = gruplar.map((G) => {
          const k = 'i:' + G.il;
          return `<tr class="agac-t grup-satir${G.a ? '' : ' pasif'}" data-k="${u.esc(k)}"><th><button type="button" class="agac-ac" aria-expanded="true" title="Kapat">−</button><span class="renk-nokta" style="--renk:${ilRenk(G.il)}"></span><span class="agac-ad">${u.esc(G.il)}</span><small>${G.l.length} lokasyon</small></th>`
            + `<td class="sol">${G.tedler.length === 1 ? u.esc(G.tedler[0]) : `${G.tedler.length} tedarikçi`}</td><td class="sol">${G.gazlar.map(gazRozet).join(' ')}</td><td class="sol">${durumOzet(G.a, G.p)}</td></tr>`
            + G.l.map((y, j) => `<tr class="agac-l${y.aktif ? '' : ' pasif'}" data-yol="${u.esc(k)}"><th><span class="dal">${j === G.l.length - 1 ? '└' : '├'}</span><span class="agac-ad">${u.esc(y.ad)}</span></th>`
              + `<td class="sol">${u.esc(y.ted)}</td><td class="sol">${gazRozet(y.gs)}</td><td class="sol">${durumRozet(y.aktif)}</td></tr>`).join('');
        }).join('');
        const bas = '<th>Dağıtım şirketi → lokasyon</th><th class="sol">Tedarikçi</th><th class="sol">Gaz</th><th class="sol">Durum</th>';
        const secimli = secim.length > 0, yolAd = secim.map(secAd).join(' › ');
        const baslikHtml = `<div class="hz-arac ted-arac"><div class="hz-baslik${secimli ? ' secimli' : ''}"><div class="hzb-sol"><span class="hzb-et">${secimli ? 'Seçim' : 'Hepsi'}</span><b class="hzb-ad${secimli ? ' pn-yol' : ''}">${u.esc(secimli ? yolAd : 'Bütün şirketler ve lokasyonlar')}</b></div>`
          + `<div class="hzb-ozet"><b>${iller.length} şirket · ${tedSay} tedarikçi · ${lok.length} lokasyon</b> · ${nA} aktif${nP ? ` / ${nP} pasif` : ''}</div></div>`
          + `${lok.length > iller.length ? '<button type="button" class="btn kucuk" data-ted-hepsi="kapat">Lokasyonları gizle</button>' : ''}</div>`;
        return {
          ustSecim: ust.join(''),
          gruplar: [],
          aciklama: u.esc(u.ayAd(son)),
          icerik: baslikHtml + (lok.length ? tabloHtml(bas, govde, 'agac-tablo ted-agac ted-liste') : '<div class="ku-bos">Bu seçimde lokasyon yok</div>'),
          not: 'Hepsi: bütün şirketler ve lokasyonlar. Daraltmak için Görünüm\'den bir başlık seçin; seçtikçe altında bir sonraki seçim satırı açılır (ör. bir şirket seçince o şirketin lokasyonları, tedarikçileri, CNG ve LNG). Liste dağıtım şirketine (il) göre gruplu; şirket satırları + / − ile açılıp kapanır. Alış miktarı (Sm3) ve tutar (TL) LNG / CNG ödemeleri penceresinde; durum ve lokasyonlar Tanımlar sayfasında.',
          model: () => ({
            ust: GT.ozet.baslik(), baslik: 'LNG / CNG tedarikçileri · lokasyonlar', alt: `${secimli ? yolAd : 'Hepsi'} · ${u.ayAd(son)}`,
            bolumler: [{ kolonlar: [{ ad: 'Dağıtım şirketi / lokasyon' }, { ad: 'Tedarikçi', sol: true }, { ad: 'Gaz', sol: true }, { ad: 'Durum', sol: true }],
              satirlar: gruplar.flatMap((G) => [{ tip: 'grup', h: [{ y: `${G.il} · ${G.l.length} lokasyon`, kalin: true }, G.tedler.length === 1 ? G.tedler[0] : `${G.tedler.length} tedarikçi`, G.gazlar.map((g) => GAZ_AD[g]).join(', '), [G.a ? `${G.a} aktif` : '', G.p ? `${G.p} pasif` : ''].filter(Boolean).join(' / ')] }]
                .concat(G.l.map((y) => ({ h: ['   ' + y.ad, y.ted, GAZ_AD[y.gs], y.aktif ? 'aktif' : 'pasif'] })))) }],
            dosya: `tedarikciler-${secimli ? 'secim' : 'hepsi'}-${yil || ay}`,
          }),
          sonra: (ic) => {
            const tb = ic.querySelector('table.ted-liste');
            if (!tb) return;
            const ilSat = () => Array.from(tb.querySelectorAll('tbody tr.agac-t'));
            const acikMi = (tr) => tr.querySelector('.agac-ac').getAttribute('aria-expanded') === 'true';
            const ayarla = (tr, ac) => {
              const k = tr.dataset.k, b = tr.querySelector('.agac-ac');
              tb.querySelectorAll('tbody tr.agac-l').forEach((r) => { if (r.dataset.yol === k) r.hidden = !ac; });
              b.setAttribute('aria-expanded', String(ac)); b.textContent = ac ? '−' : '+'; b.title = ac ? 'Kapat' : 'Aç';
            };
            const hb = ic.querySelector('[data-ted-hepsi]');
            const hbYaz = () => { if (!hb) return; const acik = ilSat().some(acikMi); hb.dataset.tedHepsi = acik ? 'kapat' : 'ac'; hb.textContent = acik ? 'Lokasyonları gizle' : 'Lokasyonları göster'; };
            if (hb) hb.addEventListener('click', () => { const ac = hb.dataset.tedHepsi === 'ac'; ilSat().forEach((r) => ayarla(r, ac)); hbYaz(); });
            tb.addEventListener('click', (e) => {
              const tr = e.target.closest('tr.agac-t');
              if (!tr) return;
              const b = tr.querySelector('.agac-ac');
              ayarla(tr, !acikMi(tr));
              if (e.target !== b) b.focus();
              hbYaz();
            });
          },
        };
      },
    });
  }

  // ---- LNG / CNG hizmet bedelleri (v24, kullanıcı istedi): bütün tedarikçiler; önceki yılın son bedeli, cari ay ve değişim
  //      oranı ayrı sütunlarda; penceresinde il → lokasyon tablosu, yıllar açılıp kapanır ----
  const HZ_SEC = 'gt.hizmetSec';
  /** Karşılaştırma ayı: önceki yılın verisi olan son ayı; yoksa bir önceki veri ayı */
  function hizmetRef(son) {
    const veri = veriAylari(), y = son.slice(0, 4);
    const onc = veri.filter((a) => a.slice(0, 4) < y);
    if (onc.length) return onc[onc.length - 1];
    const p = veri.filter((a) => a < son);
    return p.length ? p[p.length - 1] : null;
  }
  /** Tedarikçi başına ortalama hizmet bedeli (TL/Sm3): son ayda ve karşılaştırma ayında; değişim aynı lokasyonlar üzerinden */
  function hizmetOzet(son, ref) {
    const H = GT.h;
    const hz = (a, id) => { const x = H.hizmet(a, id); return x && x.h > 0 && !x.eksik ? x.h : null; };
    const m = new Map();
    for (const l of (GT.S.ana.lokasyonlar || []).filter((x) => x.aktif !== false && x.ted)) {
      const v = hz(son, l.id), r = ref ? hz(ref, l.id) : null;
      if (!ok(v) && !ok(r)) continue;
      const x = m.get(l.ted) || { ted: l.ted, n: 0, top: 0, nR: 0, topR: 0, cV: 0, cR: 0 };
      if (ok(v)) { x.n++; x.top += v; }
      if (ok(r)) { x.nR++; x.topR += r; }
      if (ok(v) && ok(r)) { x.cV += v; x.cR += r; }
      m.set(l.ted, x);
    }
    return Array.from(m.values()).map((x) => Object.assign(x, { ort: x.n ? x.top / x.n : null, ortR: x.nR ? x.topR / x.nR : null, deg: x.cR ? x.cV / x.cR - 1 : null }))
      .sort((a, b) => b.n - a.n || u.karsilastir(a.ted, b.ted));
  }
  function hizmetKutu(ay, yil, aylar) {
    const son = aylar[aylar.length - 1], ref = hizmetRef(son), l = hizmetOzet(son, ref), uyg = GT.h.tufeUygulanan(son);
    const dgH = (f) => { const yon = f === null || Math.abs(f) < 5e-5 ? '' : f > 0 ? 'artis' : 'azalis'; return `<td class="ku-dg ${yon}">${oranMetin(f)}</td>`; };
    const govde = l.length ? `<table class="ku-tablo"><thead><tr><th>Tedarikçi</th><th title="${u.esc(u.ayAd(son))}">${u.esc(ayKisa(son))}</th>${ref ? `<th title="${u.esc(u.ayAd(ref))}">${u.esc(ayKisa(ref))}</th><th title="${u.esc(`${u.ayAd(ref)} → ${u.ayAd(son)}`)}">Değişim</th>` : ''}</tr></thead><tbody>${l.map((x) => `<tr class="ted"><th title="${u.esc(`${x.ted} · ${x.n} lokasyon`)}">${u.esc(x.ted)}<small>${x.n} lok.</small></th><td class="top">${f4(x.ort)}</td>${ref ? `<td>${f4(x.ortR)}</td>${dgH(x.deg)}` : ''}</tr>`).join('')}</tbody></table>`
      : '<div class="ku-bos">Bu ay için hizmet bedeli yok</div>';
    return kutu({ sinif: 'k-hizmet', sk: 'hizmet', birim: u.birimRozet('fiyat', 'KDV hariç'), baslik: 'LNG / CNG hizmet bedelleri', alt: `ortalama bedel · TL/Sm3 · KDV hariç · uygulanan TÜFE ${uyg === null ? '–' : u.fmtYuzde(uyg, 2)}`, govde, ipucu: 'il ve lokasyon · yıllar ›', ac: () => hizmetPencere(ay, yil) });
  }
  function hizmetPencere(ay, yil) {
    const ic = u.el('<div class="pn pn-hizmet"></div>');
    ic.appendChild(GT.grafik.hizmetKart(ay, yil));
    return u.modal({ baslik: 'LNG / CNG hizmet bedelleri', birim: u.birimRozet('fiyat', 'hizmet bedeli · KDV hariç'), icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'Hizmet bedeli girişi →', deger: 'git', sayfa: true }] })
      .then((v) => { if (v === 'git') GT.app.git('fiyatlar', { sekme: 'hizmet', kwh: false }); });
  }

  function uyariKutusu(ay) {
    const uy = uyarilar(ay);
    if (!uy.length) return null;
    const ciddi = uy.some((x) => x.tip === 'kirmizi');
    const d = u.el(`<details class="uyari-ozet ${ciddi ? 'kirmizi' : ''}"><summary>⚠ ${uy.length} uyarı <span class="soluk">${u.esc(uy[0].m.slice(0, 70))}${uy[0].m.length > 70 ? '…' : ''}</span></summary><div class="uyarilar"></div></details>`);
    const k = d.querySelector('.uyarilar');
    uy.forEach((x) => { const e = u.el(`<div class="uyari-kutu ${x.tip}" style="cursor:pointer">${u.esc(x.m)} <u>Git →</u></div>`); e.onclick = () => GT.app.git(x.git); k.appendChild(e); });
    const tum = u.el('<button type="button" class="btn kucuk">🔎 Tüm kontroller</button>');
    tum.onclick = () => GT.kontrol.ac(ay);
    k.appendChild(tum);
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
      // v72 (kullanıcı istedi): ana sayfanın tepe adı "Enerya Grup Gaz Hacmi ve TL Rakamları" (Ayarlar › Genel ayarlar'da değişir)
      app.baslik(kap, GT.ozet.anaBaslik(), null, [
        yil ? null : { yazi: '📄 Rapor & Sunum', ipucu: 'Yönetici özeti, aylık / yıllık değişim, aylık rapor ve sunum (PDF)', tik: () => app.git('rapor') },
        yil ? null : { html: `${GT.ikon.yuzde(yz)}Kapanış %${yz}`, ipucu: `Kapanış takip listesi · ${kp.dolu}/${kp.toplam} adım`, tik: () => app.popupAc('takip') },
        { duzen: true, yazi: '＋ Yeni ay aç', tik: () => app.yeniAy() },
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
      // v25 (kullanıcı istedi): her bölümün kutularının yeri ⠿ tutamacından sürüklenerek değişir (sıra bu cihazda saklanır)
      // v26 (kullanıcı istedi): kutular sağ alt köşeden tutulup büyütülür / küçültülür; hızlı bilgi sağda yukarıdan aşağıya kendi alanı
      const kutular = (l, ad) => { const d = u.el(`<div class="kutular${l.length === 3 ? ' uc' : ''}"></div>`); l.forEach((f) => d.appendChild(f(ay, yil, aylar))); return boyutlanabilir(siralanabilir(d, ad)); };
      const duzen = u.el('<div class="ana-duzen"><div class="ana-sol"></div></div>'), sol = duzen.firstChild;
      // v72 (kullanıcı istedi): "Ödemeler ve birim fiyatlar" yazısı yok; bölüm 1'in başında yalnız ekran kilidi kalır
      const b1 = u.el('<section class="ana-bolum"><header class="bolum-bas yalniz-arac"></header></section>');
      b1.appendChild(ustBolum(ay, yil, aylar));
      // ortalama maliyet kutucuğu v23'te kaldırıldı (kullanıcı istedi)
      b1.appendChild(kutular([botasKutu, cngKutu, kademeKutu], 'b1'));
      sol.appendChild(b1);
      const b2 = bolum('2', 'Trend, TÜFE, tedarikçiler ve hizmet bedelleri', 'kutucuğa tıklayınca ayrıntı, karşılaştırma ve paylaş açılır');
      b2.appendChild(kutular([trendKutu, tufeKutu, tedarikciKutu, hizmetKutu], 'b2')); // v24: tedarikçiler hizmet bedellerinin solunda
      sol.appendChild(b2);
      duzen.appendChild(hizliBilgiRay(ay, yil, aylar, { ekran: true }));
      kap.appendChild(duzen);
      duzenKur(duzen);
      // v27 (kullanıcı istedi): bölüm 1 başlığında düzen kilidi: "Düzeni aç" → "Kaydet" / "Varsayılan düzen" (sorar)
      b1.querySelector('.bolum-bas').appendChild(duzenAraci(ANA_SAYFA));
      // "Kendi tablon" (bölüm 3) v23'te kaldırıldı (kullanıcı istedi)
    },
  };
  /** Ana sayfa düzeni (v26): geniş ekranda hızlı bilgi sağda kendi sütununda (yukarıdan aşağıya); dar ekranda ödeme çerçevelerinin
      hemen altına iner. Genişlik değişince kutuların boyutu yeniden uygulanır (en az genişlik sınırları ekrana göre) */
  let duzenRO = null;
  /** ust: dar ekranda hızlı bilginin hemen altına ineceği öğe (seçici); yoksa sol sütunun sonuna iner (Ödemeler, v29) */
  function duzenKur(d, { ust = '.ana-ust' } = {}) {
    if (duzenRO) duzenRO.disconnect();
    const sol = d.querySelector('.ana-sol');
    const yerles = () => {
      if (!d.isConnected) { if (duzenRO) duzenRO.disconnect(); return; }
      const ray = d.querySelector('.hizli-bilgi.ray');
      if (!ray) return;
      const yan = d.clientWidth >= 940;
      d.classList.toggle('ray-yan', yan);
      if (yan) { if (ray.parentElement !== d) d.appendChild(ray); } else { const ue = ust ? sol.querySelector(ust) : null; if (ue) { if (ray.previousElementSibling !== ue) ue.after(ray); } else if (sol.lastElementChild !== ray) sol.appendChild(ray); }
      const b = boyutOku();
      sol.querySelectorAll('.oc-sira > [data-sk], .kutular > [data-sk], .od-sira > [data-sk]').forEach((el) => { if (!el.classList.contains('boyutlaniyor')) boyutUygula(el, b); });
    };
    yerles();
    // içerik ölçeği yazı tipleri yüklenince ve ilk çizimden sonra bir kez daha ölçülür (satır yükseklikleri değişebilir)
    requestAnimationFrame(() => requestAnimationFrame(yerles));
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(yerles);
    // yalnız genişlik değişince (yükseklik değişimi — içerik, boyutlandırma — yeniden yerleştirmez)
    let gD = d.clientWidth, gS = sol.clientWidth;
    if (window.ResizeObserver) {
      duzenRO = new ResizeObserver(() => { if (d.clientWidth === gD && sol.clientWidth === gS) return; gD = d.clientWidth; gS = sol.clientWidth; yerles(); });
      duzenRO.observe(d); duzenRO.observe(sol);
    }
  }
  /** Kutuların yeri / boyutu bilinen kapta genişlik değişince boyutları (ve içerik ölçeğini) yeniden uygular (Ödemeler sayfası) */
  function boyutIzle(kok) {
    let g = kok.clientWidth;
    const uygula = () => { const b = boyutOku(); kok.querySelectorAll('[data-sira] > [data-sk]').forEach((el) => { if (!el.classList.contains('boyutlaniyor')) boyutUygula(el, b); }); };
    uygula();
    requestAnimationFrame(() => requestAnimationFrame(uygula));
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(uygula);
    if (!window.ResizeObserver) return;
    const ro = new ResizeObserver(() => { if (!kok.isConnected) { ro.disconnect(); return; } if (kok.clientWidth === g) return; g = kok.clientWidth; uygula(); });
    ro.observe(kok);
  }
  // Ödemeler sayfası da aynı kutu düzenini kullanır (v27, kullanıcı istedi)
  // v29: Ödemeler sayfası hızlı bilgiyi, ayrıntı penceresini ve sağdaki hızlı bilgi düzenini de kullanır
  GT.kutuDuzen = { hepsiniKilitle, kutu, tasiBtn, boyutBtn, siralanabilir, boyutlanabilir, boyutUygula, boyutIzle, duzenAraci, rz, IKI, tamBtn, tamCevir, hizliBilgiRay, duzenKur, pencere, tabloHtml, pnOku, pnYaz, ayKisa,
    // v31: Ödemeler kutuları tıklanınca ana sayfadaki pencereler açılır
    odemePencere, toplamPencere, trendPencere, kademePencere,
    // v76: yeni bölümlerden açılan karşılaştırma pencereleri
    tedarikciPencere, hizmetPencere, donemPencere, kapsamPencere };
  /** Ana sayfa bölümü: numaralı başlık şeridi + içerik */
  function bolum(no, baslik, alt) {
    return u.el(`<section class="ana-bolum"><header class="bolum-bas"><span class="no">${no}</span><h2>${u.esc(baslik)}</h2>${alt ? `<span class="alt">${u.esc(alt)}</span>` : ''}</header></section>`);
  }
})();
