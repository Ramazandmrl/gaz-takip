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
      D: pencerenin saklanan seçimleri; B: tutar birimi (milyon TL; "000" ile tam TL, saklanmaz). tamAcik: kutucukta tam TL açıksa pencere de */
  function pencere({ id, baslik, vars = {}, ciz, git, birimVar = true, tamAcik = false, acilinca, birim }) {
    // birim(D, B): başlığın yanındaki birim rozeti (v25); seçim değişince yenilenir
    const birimYaz = () => (typeof birim === 'function' ? birim(D, birimAl(tam)) : birim || '');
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
      if (son.not) gv.insertAdjacentHTML('beforeend', `<div class="pn-not">${son.not}</div>`);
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
            icerik: tabloHtml(`<th>Tedarikçi → il → lokasyon</th><th>Alış<small>${B.mb}</small></th><th>Dönem faturası<small>${B.b} · KDV dahil</small></th><th>Ödenecek<small>${B.b} · + revize</small></th><th>Pay</th>`, govde, 'pn-odeme pn-lok'),
            not: 'Alış ve dönem faturası lokasyonların dönem alışından (revize hariç). Ödenecek = dönem faturası + fiyat farkı (revize), tedarikçi satırında. İl = lokasyonun bağlı olduğu dağıtım şirketi.',
            model: () => ({
              ust, baslik: `${T.baslik} · ${donem} · tedarikçi → il → lokasyon`, alt: `alış ${B.mb} · ${B.b}, KDV dahil`,
              bolumler: [{ kolonlar: [{ ad: 'Tedarikçi → il → lokasyon' }, { ad: `Alış (${B.mb})` }, { ad: `Dönem faturası (${B.b})` }, { ad: `Ödenecek (${B.b})` }, { ad: 'Pay' }],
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
            bas = `<th>${T.ilk}</th>${ek ? `<th class="ek">Alış<small>${B.mb}</small></th>` : ''}${ek2 ? `<th class="ek">Dönem faturası<small>${B.b} · KDV dahil</small></th>` : ''}<th>Ödenecek<small>${B.b}</small></th><th>Pay</th>`;
            govde = satirlar.map((s) => { const v = s.v(aylar), fa = ek2 ? s.fat(aylar) : 0; return `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th>${ek ? `<td class="ek">${B.m(s.sm3(aylar))}</td>` : ''}${ek2 ? `<td class="ek"${tamT(fa)}>${B.f(fa)}</td>` : ''}<td class="top"${tamT(v)}>${B.f(v)}</td><td class="ku-pay">${top ? yuzde(v / top) + payBar(v / top) : '–'}</td></tr>`; }).join('');
            kolon = [{ ad: T.ilk }].concat(ek ? [{ ad: `Alış (${B.mb})` }] : []).concat(ek2 ? [{ ad: `Dönem faturası (${B.b})` }] : []).concat([{ ad: `Ödenecek (${B.b})` }, { ad: 'Pay' }]);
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

  /** Yıl toplamı kutusu (v24, kullanıcı istedi): ödenecek çerçevesinin yanında; seçili yılın Botaş ve LNG / CNG ödemeleri
      (Ödemeler sayfasındaki "2026 toplamı" ile aynı), kırmızı yok. Tıklanınca yılın ayları alt alta */
  function yilKutusu(ay) {
    const B = IKI, y = ay.slice(0, 4), l = yilAylari(y, ay);
    if (!l.length) return '';
    const t = donemToplam(l);
    const aralik = l.length > 1 ? `${ay3(l[0])}–${ay3(l[l.length - 1])}` : ay3(l[0]);
    // v26 (kullanıcı istedi): yıl toplamı kutusu cari dönemden bir tık büyük (ızgarada 13 / 11 sütun), köşeden boyutlanır
    return `<div class="yil-cerceve" role="button" tabindex="0" aria-label="${y} yıl toplamı: aylara göre" data-tam-kap data-sk="yil">${boyutBtn('Yıl toplamı')}
        <div class="oc-bas"><span class="ust-et">Yıl toplamı ${rz('tl', 'KDV dahil')}</span><span class="oc-arac">${tasiBtn('Yıl toplamı')}${tamBtn()}</span></div>
        <h2 class="hero-ay">${y}</h2>
        <div class="hero-tutar"${tamT(t.toplam)}>${B.f(t.toplam)} <small>${B.b}</small></div>
        <div class="hero-not">${aralik} ${y} alışları · ${l.length} ay · KDV dahil</div>
        <div class="oc-taksit"><div class="os"><div class="os-tarih">Botaş · ${y}</div><div class="os-tutar"${tamT(t.botas)}>${B.f(t.botas)} <small>${B.b}</small></div></div>
          <div class="os lng"><div class="os-tarih">LNG / CNG · ${y}</div><div class="os-tutar"${tamT(t.cng)}>${B.f(t.cng)} <small>${B.b}</small></div></div></div>
        <div class="oc-ipucu">aylara göre · paylaş ›</div></div>`;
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
    // v23 (kullanıcı istedi): çizginin altında Botaş toplamı ve LNG / CNG toplamı; Botaş'ın altında aynı alanda daha küçük
    // 18 / 25 tutarları ("18 Aralık %70"; sıradaki ödeme kırmızı)
    const plan = odemePlani(ay, yil, tkTutar, t.cng);
    const tkPlan = plan.filter((p) => p.sinif !== 'lng');
    const botasOs = `<div class="os os-botas${tkPlan.some((p) => p.sinif === 'siradaki') ? ' yakin' : ''}"><div class="os-tarih">Botaş</div><div class="os-tutar"${tamT(t.botas)}>${B.f(t.botas)} <small>${B.b}</small></div>`
      + `<div class="os-tk">${tkPlan.map((p) => `<div class="os-tk-s ${p.sinif}"${p.sinif === 'siradaki' ? ' title="Sıradaki ödeme"' : ''}><span class="os-tk-ad">${u.esc(p.tarih)}${p.oran ? ` <span class="os-oran">${p.oran}</span>` : ''}</span><span class="os-tk-t"${tamT(p.tutar)}>${B.f(p.tutar)}</span></div>`).join('')}</div></div>`;
    const cngOs = `<div class="os lng"><div class="os-tarih">LNG / CNG</div><div class="os-tutar"${tamT(t.cng)}>${B.f(t.cng)} <small>${B.b}</small></div><div class="os-alt">tedarikçi ödemeleri</div></div>`;
    // v24 (kullanıcı istedi): ödenecek çerçevesi genişlemez (içeriği kadar yer kaplar); yanında yıl toplamı kutusu.
    // v25 (kullanıcı istedi): yıl toplamı solda, cari dönem (ödenecek) sağda; ikisinin yeri sürüklenerek değişir
    // v26 (kullanıcı istedi): hızlı bilgi artık sağda kendi sütununda (hizliBilgiRay); çerçeveler köşeden boyutlanır
    const sec = u.el(`<section class="ana-ust">
      <div class="oc-sira">${yil ? '' : yilKutusu(ay)}<div class="odeme-cerceve" role="button" tabindex="0" aria-label="Ödenecek toplam: önceki aylar ve yıllar" data-tam-kap data-sk="odeme">${yil ? '' : boyutBtn('Ödenecek toplam')}
        <div class="oc-bas"><span class="ust-et">${yil ? `Ödenecek toplam · ${aylar.length} ay` : 'Ödenecek toplam'} ${rz('tl', 'KDV dahil')}</span><span class="oc-arac">${yil ? '' : tasiBtn('Ödenecek toplam')}${tamBtn()}</span></div>
        <h1 class="hero-ay">${baslik}</h1>
        <div class="hero-tutar"${tamT(t.toplam)}>${B.f(t.toplam)} <small>${B.b}</small></div>
        <div class="hero-not">${not}</div>
        <div class="oc-taksit">${botasOs}${cngOs}</div>
        <div class="oc-ipucu">önceki aylar, yılın tamamı ve önceki yıllar · paylaş ›</div>
      </div></div></section>`);
    if (!yil) { siralanabilir(sec.querySelector('.oc-sira'), 'ust'); boyutlanabilir(sec.querySelector('.oc-sira')); }
    const tikla = (el, f) => {
      if (!el) return;
      el.addEventListener('click', (e) => { if (e.target.closest('[data-tasi],[data-boyut]')) return; if (tamCevir(e)) return; f(el.classList.contains('tam-acik')); });
      el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); f(el.classList.contains('tam-acik')); } });
    };
    tikla(sec.querySelector('.odeme-cerceve'), (tm) => toplamPencere(ay, yil, aylar, tm));
    tikla(sec.querySelector('.yil-cerceve'), (tm) => toplamPencere(ay, null, [ay], tm, 'yil'));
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
  function kademeKutu(ay, yil, aylar) {
    const olcu = kademeOlcu(pnOku('kademe')), tlMi = olcu === 'tl';
    const B = IKI, v = kademeVerisi(aylar, null), deg = (x) => (tlMi ? x.kdvli : x.sm3), top = tlMi ? v.kdvli : v.sm3, f = tlMi ? B.f : B.m;
    const pay = (x) => (top ? x / top : 0);
    const l = v.l.slice().sort((a, b) => deg(b) - deg(a)), ilk = l.slice(0, KUTU_SATIR), kalan = l.slice(KUTU_SATIR);
    let govde = ilk.map((x) => `<tr><th>${u.amacHtml(x.kat)}</th><td>${f(deg(x))}</td><td class="ku-pay">${yuzde(pay(deg(x)))}${payBar(pay(deg(x)))}</td></tr>`).join('');
    if (kalan.length) { const s = u.sum(kalan, deg); govde += `<tr class="diger"><th>Diğer ${kalan.length} satır</th><td>${f(s)}</td><td class="ku-pay">${yuzde(pay(s))}${payBar(pay(s))}</td></tr>`; }
    govde = l.length ? `<table class="ku-tablo"><thead><tr><th>Kullanım amacı</th><th>${tlMi ? 'Tutar' : 'Alış'}<small>${tlMi ? B.b : B.mb}</small></th><th>Pay</th></tr></thead><tbody>${govde}<tr class="genel"><th>Toplam</th><td>${f(top)}</td><td class="ku-pay">%100</td></tr></tbody></table>` : '<div class="ku-bos">Bu dönemde Botaş alışı yok</div>';
    const k = kutu({
      sinif: 'k-kademe', sk: 'kademe', birim: tlMi ? rz('tl', 'KDV dahil · taşıma hariç') : rz('sm3', 'alış'), arac: olcuSecici(olcu),
      baslik: 'Kullanım amacına göre alış', alt: `Botaş · ${h12(aylar)} şirket · ${donemYazi(ay, yil)}${tlMi ? ' · dönem faturası' : ''}`, govde, tam: true,
      ac: (t) => kademePencere(ay, yil, aylar, t).then((D) => { if (D && kademeOlcu(D) !== olcu) kutuYenile(k, () => kademeKutu(ay, yil, aylar)); }),
    });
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
  const h12 = () => GT.h.sirketler().length;
  /** Kademe penceresi (v23, kullanıcı istedi): en üstte dağıtım şirketi seçimi; görünüm bu ay / önceki aylar (aylar yan yana, Botaş
      ödemeleriyle aynı düzen) / bölgeler; ortalama birim fiyat ve dönem faturası tutarı yok (yalnız Sm3 ve pay) */
  function kademePencere(ay, yil, aylar, tamAcik) {
    const son = aylar[aylar.length - 1], yapi = sirketYapi(son), gecen = aylar.map(oncekiYil);
    const oncesi = veriAylari().filter((a) => a <= son);
    return pencere({
      id: 'kademe', baslik: 'Kullanım amacına göre Botaş alışı', vars: { g: 'kademe', sec: 'T', kars: 'yok', olcu: 'sm3' }, tamAcik,
      birim: (D, B) => (kademeOlcu(D) === 'tl' ? rz('tl', 'KDV dahil · taşıma hariç', B) : rz('sm3', 'taşıma hariç', B)),
      git: { yazi: 'Botaş Alışları →', f: () => GT.app.git('botas') },
      ciz(D, B) {
        const gorunumler = [
          { v: 'kademe', y: yil ? `${yil} (${aylar.length} ay)` : u.ayAd(ay) },
          { v: 'aylar', y: yil ? 'Aylar' : 'Önceki aylar', kapali: oncesi.length < 2, ipucu: oncesi.length < 2 ? 'Önceki ay verisi yok' : 'Aylar yan yana, en çok 12 ay (en yeni solda); daha eski yıllar üstte kapalı' },
          { v: 'bolge', y: 'Bölgeler (şirketler)' },
        ];
        if (!gorunumler.some((o) => o.v === D.g && !o.kapali)) D.g = 'kademe';
        if (!secGecerli(D.sec, yapi)) D.sec = 'T';
        // ölçü (v26, kullanıcı istedi): alış Sm3 ya da tutar TL (KDV dahil, taşıma hariç)
        D.olcu = kademeOlcu(D);
        const tlMi = D.olcu === 'tl', fm = tlMi ? B.f : B.m, ub = tlMi ? B.b : B.mb, olcuAd = tlMi ? 'Tutar' : 'Alış';
        const deg = (x) => (tlMi ? x.kdvli : x.sm3), payX = (x) => (tlMi ? x.payTL : x.pay);
        const olcuNot = tlMi ? 'KDV dahil, taşıma hariç' : 'taşıma hariç';
        const karslar = [{ v: 'yok', y: 'Yok' }, { v: 'gecen', y: yil ? 'Önceki yıl ile' : 'Geçen yılın aynı ayı', kapali: !veriVar(gecen), ipucu: veriVar(gecen) ? `${donemAdi(gecen)} ile karşılaştır` : `${donemAdi(gecen)} verisi yok` }];
        if (!karslar.some((k) => k.v === D.kars && !k.kapali)) D.kars = 'yok';
        const A = D.g !== 'aylar' && D.kars === 'gecen' ? gecen : null;
        const sl = D.g === 'bolge' ? null : secSirketler(D.sec, yapi);
        const ust = GT.ozet.baslik(), donem = donemYazi(ay, yil);
        // kapsam: hangi şirketler (tutar satırı yok; kullanıcı istedi)
        const kapsamGr = yapi.map((g) => ({ ad: g.ad, l: g.sirketler.filter((s) => !sl || sl.includes(s)) })).filter((g) => g.l.length);
        const nS = u.sum(kapsamGr, (g) => g.l.length);
        const kapsam = `<div class="pn-kapsam"><div><b>Kapsam:</b> ${nS} dağıtım şirketi — ${kapsamGr.map((g) => `<b>${u.esc(g.ad)}</b> (${g.l.length}): ${u.esc(g.l.join(', '))}`).join(' · ')}</div></div>`;
        const ustSecim = D.g === 'bolge' ? '' : sirketSecimi(D.sec, yapi);
        const olculer = [{ v: 'sm3', y: 'Alış (Sm3)', ipucu: 'Alış miktarı (Sm3)' }, { v: 'tl', y: 'Tutar (TL)', ipucu: 'Dönem faturası tutarı (TL, KDV dahil, taşıma hariç)' }];
        const gruplar = [{ ad: 'Ölçü', anahtar: 'olcu', l: olculer }, { ad: 'Görünüm', anahtar: 'g', l: gorunumler }, D.g === 'aylar' ? null : { ad: 'Karşılaştır', anahtar: 'kars', l: karslar }];
        const katAlt = () => '';
        if (D.g === 'aylar') {
          // önceki aylar: kademeler × aylar (Sm3 ya da TL); sıra bütün dönemde en çok alınan (en yüksek tutar) üstte
          const kv = new Map();
          const kAy = (a) => { if (!kv.has(a)) kv.set(a, kademeVerisi([a], sl)); return kv.get(a); };
          const katDeg = (al, kat) => u.sum(al, (a) => { const x = kAy(a).l.find((y) => y.kat === kat); return x ? deg(x) : 0; });
          const satirlar = kademeVerisi(oncesi, sl).l.slice().sort((a, b) => deg(b) - deg(a)).map((x) => ({ ad: kAd(x.kat), alt: katAlt(x.kat), v: (al) => katDeg(al, x.kat) }))
            .concat([{ ad: 'Toplam', tip: 'genel', v: (al) => u.sum(al, (a) => deg(kAy(a))) }]);
          const r = matrisGorunum({ ay, yil, son, D, ilk: 'Kullanım amacı', satirlar, f: fm, tutarMi: tlMi, birim: `${ub} · ${olcuNot}`,
            baslik: `Kullanım amacına göre Botaş ${tlMi ? 'tutarı' : 'alışı'} · ${secAd(D.sec)} · aylar`, alt: `${secAd(D.sec)} · ${nS} şirket · ${ub}, ${olcuNot}`, dosya: `kademe-aylar-${yil || ay}` });
          return Object.assign({ ustSecim, gruplar, not: `Botaş dönem faturasındaki kullanım amaçları ve kademeleri (taşıma ayrı), ${tlMi ? 'en yüksek tutar' : 'en çok alınan'} üstte.` }, r, { icerik: kapsam + r.icerik });
        }
        if (D.g === 'kademe') {
          const v = kademeVerisi(aylar, sl), o = A ? kademeVerisi(A, sl) : null;
          const oDeg = (kat) => { if (!o) return null; const x = o.l.find((y) => y.kat === kat); return x ? deg(x) : 0; };
          const satir = (x, sinif, ad, tip, oS) => `<tr class="${sinif}"><th>${ad}</th><td class="sol">${tip}</td><td class="top"${tlMi ? tamT(deg(x)) : ''}>${fm(deg(x))}</td>${o ? `<td${tlMi ? tamT(oS) : ''}>${fm(oS)}</td>` : ''}${o ? oranTd(oS, deg(x)) : ''}<td class="ku-pay">${yuzde(payX(x))}${payBar(payX(x))}</td></tr>`;
          const l = v.l.slice().sort((a, b) => deg(b) - deg(a));
          const govde = l.map((x) => satir(x, '', `${u.amacHtml(x.kat)}`, u.esc(x.tip || ''), oDeg(x.kat))).join('') + satir(Object.assign({}, v, { pay: 1, payTL: 1 }), 'genel', 'Toplam', '', o ? deg(o) : null);
          const an = A ? donemAdi(A) : '';
          // TL seçiliyken: taşıma bedeli ayrı yazılır; ödenecek tutar ayrıca önceki ayın fiyat farkını içerir
          const tlNot = tlMi ? ` Tutar dönem faturasıdır (KDV dahil); taşıma bedeli ${B.f(v.tasima)} ${B.b} ayrıca faturalanır. Ödenecek tutar önceki ayın fiyat farkını da içerir.` : '';
          return {
            ustSecim, gruplar,
            aciklama: `<b>${u.esc(donem)}</b> · ${u.esc(secAd(D.sec))} · ${ub} · ${olcuNot}`,
            icerik: kapsam + (v.l.length ? tabloHtml(`<th>Kullanım amacı</th><th class="sol">Tip</th><th>${olcuAd}<small>${ub}</small></th>${o ? `<th>${u.esc(an)}<small>${ub}</small></th><th>Değişim</th>` : ''}<th>Pay</th>`, govde, 'pn-kademe dar') : '<div class="ku-bos">Bu seçimde Botaş alışı yok</div>'),
            not: `Botaş dönem faturasındaki kullanım amaçları ve kademeleri, ${tlMi ? 'en yüksek tutar' : 'en çok alınan'} üstte (taşıma ayrı).${tlNot}`,
            model: () => ({
              ust, baslik: `Kullanım amacına göre Botaş ${tlMi ? 'tutarı' : 'alışı'} · ${donem}`, alt: `${secAd(D.sec)} · ${nS} şirket · ${ub}, ${olcuNot}`,
              bolumler: [{ kolonlar: [{ ad: 'Kullanım amacı' }, { ad: 'Tip', sol: true }, { ad: `${olcuAd} (${ub})` }].concat(o ? [{ ad: `${an} (${ub})` }, { ad: 'Değişim' }] : []).concat([{ ad: 'Pay' }]),
                satirlar: l.map((x) => ({ h: [kAd(x.kat), x.tip || '', fm(deg(x))].concat(o ? [fm(oDeg(x.kat)), oranM(oDeg(x.kat), deg(x))] : []).concat([yuzde(payX(x))]) }))
                  .concat([{ tip: 'toplam', h: ['Toplam', '', fm(deg(v))].concat(o ? [fm(deg(o)), oranM(deg(o), deg(v))] : []).concat(['%100']) }]) }],
              not: `Kapsam: ${kapsamGr.map((g) => `${g.ad} (${g.l.join(', ')})`).join('; ')}.${tlNot}`,
              dosya: `kademe-${tlMi ? 'tutar' : 'alis'}-${yil || ay}`,
            }),
          };
        }
        // bölgeler: şirket grubu → şirket; Konut / serbest (Sm3 ya da TL: KDV dahil, taşıma hariç) ve pay
        const bolge = (sirketler, al) => {
          let sm3 = 0, konut = 0, serbest = 0;
          for (const a of al) for (const s of sirketler) {
            const d = GT.h.botasDonem(a, s);
            if (!tlMi) { sm3 += d.sm3; konut += d.konutSm3; serbest += d.serbestSm3; continue; }
            for (const r of d.satirlar) { if (r.tip === 'Taşıma') continue; sm3 += r.kdvli; if (r.tip === 'Konut') konut += r.kdvli; else serbest += r.kdvli; }
          }
          return { sm3, konut, serbest };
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
          return `<tr class="${satirSinif(s.tip)}"><th>${satirAd(s)}</th><td>${fm(x.konut)}</td><td>${fm(x.serbest)}</td><td class="top"${tlMi ? tamT(x.sm3) : ''}>${o ? dgUst(x.sm3, o.sm3) : ''}${fm(x.sm3)}</td><td class="ku-pay">${yuzde(p)}${payBar(p)}</td></tr>`;
        }).join('');
        const topAd = tlMi ? 'Toplam tutar' : 'Toplam alış';
        return {
          gruplar,
          aciklama: `<b>${u.esc(donem)}</b> · bütün bölgeler · ${ub}${tlMi ? ' · KDV dahil' : ''}${A ? ` · ▲▼ ${u.esc(donemAdi(A))} ile` : ''}`,
          icerik: kapsam + tabloHtml(`<th>Şirket</th><th>Konut<small>${ub}</small></th><th>Serbest<small>${ub}</small></th><th>${topAd}<small>${ub}</small></th><th>Pay</th>`, govde, 'pn-kademe'),
          not: `Bölge = dağıtım şirketi (il). Konut ve serbest tüketici (konut dışındaki bütün kullanım amaçları) ayrı; taşıma ${tlMi ? 'tutara' : 'Sm3\'e'} katılmaz.`,
          model: () => ({
            ust, baslik: `Botaş ${tlMi ? 'tutarı' : 'alışı'} · bölgeler · ${donem}`, alt: `${olcuNot} ${tlMi ? 'TL' : 'Sm3'}${A ? ` · ▲▼ ${donemAdi(A)} ile` : ''}`,
            bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: `Konut (${ub})` }, { ad: `Serbest (${ub})` }, { ad: `${topAd} (${ub})` }, { ad: 'Pay' }],
              satirlar: satirlar.map((s) => { const x = bolge(s.sl, aylar), o = A ? bolge(s.sl, A) : null; return { tip: modelTip(s.tip), h: [modelAd(s), fm(x.konut), fm(x.serbest), Object.assign({ y: fm(x.sm3) }, o ? GT.paylas.degisim(x.sm3, o.sm3) : {}), yuzde(T0.sm3 ? x.sm3 / T0.sm3 : 0)] }; }) }],
            dosya: `botas-bolgeler-${tlMi ? 'tutar-' : ''}${yil || ay}`,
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
      app.baslik(kap, GT.ozet.baslik(), null, [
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
      const b1 = bolum('1', 'Ödemeler ve birim fiyatlar', `${donemYazi(ay, yil)} · tutarlar milyon TL · 000 ile tam rakam · KDV dahil`);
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
    odemePencere, toplamPencere, trendPencere, kademePencere };
  /** Ana sayfa bölümü: numaralı başlık şeridi + içerik */
  function bolum(no, baslik, alt) {
    return u.el(`<section class="ana-bolum"><header class="bolum-bas"><span class="no">${no}</span><h2>${u.esc(baslik)}</h2>${alt ? `<span class="alt">${u.esc(alt)}</span>` : ''}</header></section>`);
  }
})();
