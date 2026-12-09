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
  /** Kutucuk: başlık, kısa tablo; tıklanınca ayrıntı penceresi (ac(tamAcik)). tam: tutar / miktar içeriyorsa "000" düğmesi.
      birim: başlıktaki birim rozeti (rz); sk: sıralama anahtarı (kutunun yeri sürüklenerek değişir, sıra saklanır) */
  function kutu({ sinif = '', sk = '', baslik, alt, govde, ac, tam: tamVar, birim = '', ipucu = 'karşılaştır · ayrıntı · paylaş ›' }) {
    const k = u.el(`<div class="kutu ${sinif}" role="button" tabindex="0" aria-label="${u.esc(baslik)}: ayrıntı"${sk ? ` data-sk="${sk}"` : ''}${tamVar ? ' data-tam-kap' : ''}>
      <div class="ku-bas">${sk ? tasiBtn(baslik) : ''}<h3>${u.esc(baslik)}</h3>${birim ? `<span class="ku-birim">${birim}</span>` : ''}${tamVar ? tamBtn() : ''}<span class="ku-ok" aria-hidden="true">›</span></div>
      ${alt ? `<div class="ku-alt">${alt}</div>` : ''}<div class="ku-govde">${govde}</div><div class="ku-ipucu">${ipucu}</div></div>`);
    const acil = () => ac(k.classList.contains('tam-acik'));
    k.addEventListener('click', (e) => { if (e.target.closest('[data-tasi]')) return; if (tamCevir(e)) return; acil(); });
    k.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === k) { e.preventDefault(); acil(); } });
    return k;
  }

  // ---- Kutuların yerini değiştirme (v25, kullanıcı istedi): tutamaçtan tutup sürükle (fare ve dokunmatik) ya da tutamaç
  //      seçiliyken ok tuşları; sıra bu cihazda saklanır (gt.panelSira: { kap adı: [anahtarlar] }), "Varsayılan sıra" ile döner ----
  const SIRA = 'gt.panelSira';
  const siraOku = () => { try { const v = JSON.parse(localStorage.getItem(SIRA) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const siraOgeleri = (kap) => Array.from(kap.children).filter((c) => c.dataset.sk);
  // sıra değişince "Varsayılan sıra" düğmesi görünür (tek dinleyici; sayfa her çizildiğinde yeniden eklenmez)
  document.addEventListener('gt-sira', () => { const yok = !Object.keys(siraOku()).length; document.querySelectorAll('.sira-sifirla').forEach((b) => { b.hidden = yok; }); });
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
  /** Kabın kutularını sürüklenebilir yapar. ad: saklama adı */
  function siralanabilir(kap, ad) {
    const varsayilan = siraOgeleri(kap).map((e) => e.dataset.sk);
    siraUygula(kap, ad);
    kap.dataset.sira = ad;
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
      siraKaydet(kap, ad, varsayilan);
      h.focus();
    });
    kap.addEventListener('pointerdown', (e) => {
      const h = e.target.closest('[data-tasi]');
      if (!h || (e.button !== undefined && e.button !== 0)) return;
      const el = h.closest('[data-sk]');
      if (!el || el.parentElement !== kap) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const yer = document.createElement('div');
      yer.className = 'tasi-yer'; yer.style.width = r.width + 'px'; yer.style.height = r.height + 'px';
      const ilk = siraOgeleri(kap).map((x) => x.dataset.sk).join('|');
      kap.insertBefore(yer, el);
      Object.assign(el.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 60, pointerEvents: 'none' });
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
        // imlecin üstünde olduğu kutunun önüne / arkasına; boşluktaysa en yakın kutuya göre
        const og = siraOgeleri(kap).filter((x) => x !== el);
        let hedef = null, once = true, enY = Infinity;
        for (const x of og) {
          const q = x.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2;
          const ic = sonX >= q.left && sonX <= q.right && sonY >= q.top && sonY <= q.bottom;
          const d = ic ? -1 : Math.hypot(sonX - cx, sonY - cy);
          if (d < enY) { enY = d; hedef = x; once = sonY < q.top ? true : sonY > q.bottom ? false : sonX < cx; }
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
        document.documentElement.classList.remove('tasima-var');
        if (siraOgeleri(kap).map((x) => x.dataset.sk).join('|') !== ilk) siraKaydet(kap, ad, varsayilan);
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
      ic.querySelector('.pn-secenek').innerHTML = (son.ustSecim || '') + (son.gruplar || []).filter(Boolean).map((g) => `<div class="pn-grup${g.ek ? ' pn-ek' : ''}" role="group" aria-label="${u.esc(g.ad)}"><span class="et">${u.esc(g.ad)}</span>${g.l.map((o) => {
        if (g.ek) {
          const on = D[o.anahtar] === '1';
          return `<button type="button" class="kd-cip ${on ? 'aktif' : ''}" data-g="${o.anahtar}" data-v="1" data-ek aria-pressed="${on}" title="${u.esc(o.ipucu || (on ? 'Sütunu kaldır' : 'Sütun ekle'))}">${on ? '✓' : '＋'} ${u.esc(o.y)}</button>`;
        }
        const on = String(D[g.anahtar]) === String(o.v);
        return `<button type="button" class="kd-cip ${on ? 'aktif' : ''}" data-g="${g.anahtar}" data-v="${u.esc(o.v)}" aria-pressed="${on}"${o.kapali ? ' disabled' : ''}${o.ipucu ? ` title="${u.esc(o.ipucu)}"` : ''}>${u.esc(o.y)}</button>`;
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
    const butonlar = (git ? [{ yazi: git.yazi, deger: 'git' }] : []).concat([{ yazi: 'Kapat', tip: 'ana', deger: null }]);
    return u.modal({ baslik, icerik: ic, genis: true, sigdir: true, butonlar, acilinca, birim: birimYaz() }).then((v) => { if (v === 'git' && git) git.f(); });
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
    const l = ilk.map((x) => ({ ad: x.ted, alt: tedGaz(x.ted), ted: true, v: (al) => cngOdeme(al, x.ted).toplam, sm3: (al) => cngOdeme(al, x.ted).sm3 }));
    if (kalan.length) {
      const adlar = kalan.map((x) => x.ted);
      l.push({ ad: `Diğer ${kalan.length} tedarikçi`, alt: adlar.join(', '), tip: 'diger', v: (al) => u.sum(adlar, (t) => cngOdeme(al, t).toplam), sm3: (al) => u.sum(adlar, (t) => cngOdeme(al, t).sm3) });
    }
    return l.concat([{ ad: 'Toplam', tip: 'genel', v: (al) => cngOdeme(al, null).toplam, sm3: (al) => cngOdeme(al, null).sm3 }]);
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
    return pencere({
      id: 'odeme-' + tur, baslik: T.baslik, vars: { g: 'bu', ayr: T.ayr[0][0], ys: 'Toplam', [EK.anahtar]: '0' }, git: T.git, tamAcik,
      birim: (D, B) => rz('tl', 'KDV dahil', B) + (tur === 'cng' && D.sm3 === '1' && (D.g === 'bu' || D.g === 'onceki') ? rz('sm3', 'alış', B) : ''),
      ciz(D, B) {
        if (D.g === 'aylar') D.g = 'onceki'; // v22'deki "Son 12 ay" görünümü "Önceki aylar"a katıldı
        if (!gorunumler.some((o) => o.v === D.g && !o.kapali)) D.g = 'bu';
        if (!T.ayr.some(([v]) => v === D.ayr)) D.ayr = T.ayr[0][0];
        const ek = D[EK.anahtar] === '1';
        const satirlar = odemeSatirlari(tur, D.ayr, son, aylar);
        const ust = GT.ozet.baslik(), donem = donemYazi(ay, yil);
        const alt = (x) => `${x} · ${B.b}, KDV dahil`;
        let r;
        if (D.g === 'bu') r = buGorunum();
        else if (D.g === 'onceki') r = oncekiGorunum();
        else if (D.g === 'gecen') r = karsGorunum(gecen);
        else r = yillarGorunum();
        return Object.assign({
          gruplar: [
            { ad: 'Görünüm', anahtar: 'g', l: gorunumler },
            D.g === 'yillar' ? null : { ad: 'Ayrıntı', anahtar: 'ayr', l: T.ayr.map(([v, y]) => ({ v, y })) },
            D.g === 'bu' || D.g === 'onceki' ? { ad: D.g === 'bu' ? 'Sütun ekle' : 'Satır ekle', ek: true, l: [EK] } : null,
          ],
          not: T.not,
        }, r);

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
            bas = `<th>${T.ilk}</th>${ek ? `<th class="ek">Alış<small>${B.mb}</small></th>` : ''}<th>Ödenecek<small>${B.b}</small></th><th>Pay</th>`;
            govde = satirlar.map((s) => { const v = s.v(aylar); return `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th>${ek ? `<td class="ek">${B.m(s.sm3(aylar))}</td>` : ''}<td class="top"${tamT(v)}>${B.f(v)}</td><td class="ku-pay">${top ? yuzde(v / top) + payBar(v / top) : '–'}</td></tr>`; }).join('');
            kolon = [{ ad: T.ilk }].concat(ek ? [{ ad: `Alış (${B.mb})` }] : []).concat([{ ad: `Ödenecek (${B.b})` }, { ad: 'Pay' }]);
            satir = (s) => [modelAdT(s)].concat(ek ? [B.m(s.sm3(aylar))] : []).concat([B.f(s.v(aylar)), top ? yuzde(s.v(aylar) / top) : '–']);
          }
          return {
            aciklama: `<b>${u.esc(donem)}</b> · ${B.b} · KDV dahil`,
            icerik: tabloHtml(bas, govde, 'pn-odeme'),
            model: () => ({ ust, baslik: `${T.baslik} · ${donem}`, alt: alt(yil ? `${aylar.length} ay` : `ödemesi ${u.ayAd(u.ayKaydir(ay, 1))}`), bolumler: [{ kolonlar: kolon, satirlar: satirlar.map((s) => ({ tip: modelTip(s.tip), h: satir(s) })) }], dosya: `${tur}-odemeleri-${yil || ay}` }),
          };
        }
        // geçen yılın aynı ayı (yıl görünümünde önceki yıl) ile: iki sütun ve değişim; fark sütunu yok (kullanıcı istedi)
        function karsGorunum(A) {
          const an = donemAdi(A), bn = yil ? `${yil}` : u.ayAd(ay);
          const g = satirlar.find((s) => s.tip === 'genel'), ga = g.v(A), gb = g.v(aylar);
          const govde = satirlar.map((s) => { const a = s.v(A), b = s.v(aylar); return `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th><td${tamT(a)}>${B.f(a)}</td><td class="top"${tamT(b)}>${B.f(b)}</td>${oranTd(a, b)}</tr>`; }).join('');
          return {
            aciklama: `<b>${u.esc(an)}</b> ile <b>${u.esc(bn)}</b> · ${B.b} · KDV dahil`,
            icerik: `<div class="pn-manset">${u.esc(T.baslik)}: <b>${u.esc(an)}</b> ${B.f(ga)} → <b>${u.esc(bn)}</b> ${B.f(gb)} ${B.b} · ${degisim(gb, ga) || '–'}</div>`
              + tabloHtml(`<th>${T.ilk}</th><th>${u.esc(an)}<small>${B.b}</small></th><th>${u.esc(bn)}<small>${B.b}</small></th><th>Değişim</th>`, govde, 'pn-kars'),
            model: () => ({
              ust, baslik: `${T.baslik} · ${an} ile ${bn}`, alt: alt('karşılaştırma'),
              bolumler: [{ kolonlar: [{ ad: T.ilk }, { ad: `${an} (${B.b})` }, { ad: `${bn} (${B.b})` }, { ad: 'Değişim' }],
                satirlar: satirlar.map((s) => { const a = s.v(A), b = s.v(aylar); return { tip: modelTip(s.tip), h: [modelAdT(s), B.f(a), B.f(b), oranM(a, b)] }; }) }],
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
  //  Üst bölüm: tek çerçevede ödenecek toplam ve altında 18 / 25 ödeme günleri + LNG/CNG; sağ üstte hızlı bilgi
  // =====================================================================
  /** Sağ üstte "Hızlı bilgi": güncel gaz birim fiyatı (Konut, serbest tüketici) ve cari ayın TÜFE'si; tıklanınca ayrıntı açılır.
      v23 (kullanıcı istedi): serbest tüketicinin altında "Kademe 1" yazmaz; TÜFE başlığının altında yalnız cari aya uygulanan oran
      (n-2 kuralıyla; ek bilgi yok, ayrıntı › ile TÜFE penceresinde) */
  /* v24 (kullanıcı istedi): cari dönemin ÖTV'si (tıklanınca aylara göre değişimi, Konut fiyatı gibi); "ÖTV dahil" işaretlenince
     gaz birim fiyatları ÖTV dahil yazılır (seçim saklanır). TÜFE: güncel TÜFE (hangi ayın olduğu yazılır), altında cari aya
     etki eden TÜFE; tıklanınca TÜFE penceresi */
  const OTV_DAHIL = 'gt.hbOtv';
  const otvDahil = () => localStorage.getItem(OTV_DAHIL) === '1';
  function hizliBilgi(ay, yil, aylar) {
    const H = GT.h, G = GT.grafik, son = yil ? aylar[aylar.length - 1] : ay;
    const kisa = (a) => `${ay3(a)} ${a.slice(0, 4)}`;
    const dahil = otvDahil();
    const notYaz = (f) => (f.v === null ? '' : f.hepAyni ? 'dönem boyunca değişmedi' : `son değişim ${kisa(f.beri)} ${f.onc === null ? '' : degisim(f.v, f.onc)}`);
    const ak = G.anaKademeler();
    const fiyatlar = ak.map((k) => {
      const f = G.fiyatOzet(k.id, son, dahil ? 'top' : 'f1');
      return `<button type="button" class="hb-oge" data-hb="fiyat" title="Bütün kademelerin aylara göre fiyatları${dahil ? ' (ÖTV dahil)' : ''}"><span class="hb-ad">${u.esc(k.ad)}</span><span class="hb-deger">${f.v === null ? '–' : u.fmt(f.v, 4)}</span><span class="hb-not">${notYaz(f)}</span><span class="hb-ok" aria-hidden="true">›</span></button>`;
    }).join('');
    // ÖTV (v25, kullanıcı istedi): "ÖTV" Konut gibi satır adı, altında hangi kademeler olduğu; bütün kademelerde aynıysa tek satır
    const kadTum = G.kademeSirasi().filter((id) => G.fiyatAl(id, son) !== null);
    const otvTek = kadTum.length && kadTum.every((id) => G.ayniFiyat(G.fiyatAl(id, son, 'o1'), G.fiyatAl(kadTum[0], son, 'o1')));
    const otvSatir = (otvTek ? [{ id: kadTum[0], ad: 'tüm kademeler' }] : ak).map((k) => {
      const f = G.fiyatOzet(k.id, son, 'o1');
      return `<button type="button" class="hb-oge otv" data-hb="otv" title="ÖTV'nin aylara göre değişimi"><span class="hb-ad">ÖTV<small>${u.esc(k.ad)}</small></span><span class="hb-deger">${f.v === null ? '–' : u.fmt(f.v, 4)}</span><span class="hb-not">${notYaz(f)}</span><span class="hb-ok" aria-hidden="true">›</span></button>`;
    }).join('');
    // TÜFE: güncel (seçili aya kadar girilmiş en son) ve cari aya etki eden (n-2)
    const uyg = H.tufeUygulanan(son), kaynak = H.tufeKaynakAy(son), gn = G.tufeGuncel(son);
    const a0 = GT.S.ana.ayarlar || {}, gec = a0.tufeGecikme === undefined ? 2 : a0.tufeGecikme;
    const ipucu = `Güncel TÜFE: ${gn ? `${u.ayAd(gn.ay)} ${u.fmtYuzde(gn.d, 2)}` : 'girilmedi'} · ${u.ayAd(son)} hizmet bedeline etki eden: ${u.ayAd(kaynak)} TÜFE (n-${gec}) · ayrıntı için tıklayın`;
    // v25 (kullanıcı istedi): "Fiyatları ÖTV dahil göster" hızlı bilginin üstünde, sağda; ÖTV fiyatların altında Konut gibi bir satır
    return `<aside class="hizli-bilgi" aria-label="Hızlı bilgi"><div class="hb-ic">
      <div class="hb-bas"><span class="hb-bas-ad">Hızlı bilgi <span class="hb-bas-ay">${u.esc(u.ayAd(son))}</span></span>
        <label class="hb-isaret${dahil ? ' dahil' : ''}" title="İşaretlenince gaz birim fiyatları ÖTV dahil gösterilir"><input type="checkbox" data-hb-otv${dahil ? ' checked' : ''}> Fiyatları ÖTV dahil göster</label></div>
      <div class="hb-kutu fiyat${dahil ? ' dahil' : ''}"><div class="hb-grup">Gaz birim fiyatı ${u.birimRozet('fiyat', dahil ? 'ÖTV dahil' : 'ÖTV hariç')}</div>${fiyatlar}${otvSatir}</div>
      <div class="hb-kutu tufe"><div class="hb-grup">TÜFE ${u.birimRozet('oran', 'aylık')}</div>
      <button type="button" class="hb-oge tufe" data-hb="tufe" title="${u.esc(ipucu)}" aria-label="Güncel TÜFE ${gn ? `${u.ayAd(gn.ay)} ${u.fmtYuzde(gn.d, 2)}` : 'girilmedi'}; cari aya etki eden ${u.ayAd(kaynak)} ${uyg === null ? 'girilmedi' : u.fmtYuzde(uyg, 2)}: ayrıntı"><span class="hb-ad">${gn ? u.esc(u.ayAd(gn.ay)) : '–'}<small>güncel TÜFE</small></span><span class="hb-deger">${gn ? u.fmtYuzde(gn.d, 2) : 'girilmedi'}</span><span class="hb-not hb-etki">cari aya etki eden TÜFE · ${u.esc(u.ayAd(kaynak))} <b>${uyg === null ? 'girilmedi' : u.fmtYuzde(uyg, 2)}</b></span><span class="hb-ok" aria-hidden="true">›</span></button></div>
      <div class="hb-ipucu">ayrıntı için tıklayın</div></div></aside>`;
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
    return u.modal({ baslik, icerik: ic, genis: true, sigdir: true, birim: rz('tl', 'KDV dahil', birimAl(tamMi())), butonlar: [{ yazi: 'Ödemeler sayfası →', deger: 'git' }, { yazi: 'Kapat', tip: 'ana', deger: null }] })
      .then((v) => { seritGecici = null; gozler.forEach((g) => g.disconnect()); if (v === 'git') GT.app.git('odemeler'); });
  }

  /** Yıl toplamı kutusu (v24, kullanıcı istedi): ödenecek çerçevesinin yanında; seçili yılın Botaş ve LNG / CNG ödemeleri
      (Ödemeler sayfasındaki "2026 toplamı" ile aynı), kırmızı yok. Tıklanınca yılın ayları alt alta */
  function yilKutusu(ay) {
    const B = IKI, y = ay.slice(0, 4), l = yilAylari(y, ay);
    if (!l.length) return '';
    const t = donemToplam(l);
    const aralik = l.length > 1 ? `${ay3(l[0])}–${ay3(l[l.length - 1])}` : ay3(l[0]);
    return `<div class="yil-cerceve" role="button" tabindex="0" aria-label="${y} yıl toplamı: aylara göre" data-tam-kap data-sk="yil">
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
    const sec = u.el(`<section class="ana-ust">
      <div class="oc-sira">${yil ? '' : yilKutusu(ay)}<div class="odeme-cerceve" role="button" tabindex="0" aria-label="Ödenecek toplam: önceki aylar ve yıllar" data-tam-kap data-sk="odeme">
        <div class="oc-bas"><span class="ust-et">${yil ? `Ödenecek toplam · ${aylar.length} ay` : 'Ödenecek toplam'} ${rz('tl', 'KDV dahil')}</span><span class="oc-arac">${yil ? '' : tasiBtn('Ödenecek toplam')}${tamBtn()}</span></div>
        <h1 class="hero-ay">${baslik}</h1>
        <div class="hero-tutar"${tamT(t.toplam)}>${B.f(t.toplam)} <small>${B.b}</small></div>
        <div class="hero-not">${not}</div>
        <div class="oc-taksit">${botasOs}${cngOs}</div>
        <div class="oc-ipucu">önceki aylar, yılın tamamı ve önceki yıllar · paylaş ›</div>
      </div></div>${hizliBilgi(ay, yil, aylar)}</section>`);
    if (!yil) siralanabilir(sec.querySelector('.oc-sira'), 'ust');
    const tikla = (el, f) => {
      if (!el) return;
      el.addEventListener('click', (e) => { if (e.target.closest('[data-tasi]')) return; if (tamCevir(e)) return; f(el.classList.contains('tam-acik')); });
      el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); f(el.classList.contains('tam-acik')); } });
    };
    tikla(sec.querySelector('.odeme-cerceve'), (tm) => toplamPencere(ay, yil, aylar, tm));
    tikla(sec.querySelector('.yil-cerceve'), (tm) => toplamPencere(ay, null, [ay], tm, 'yil'));
    // hızlı bilgi: gaz birim fiyatı → kademeler × bütün aylar (ÖTV dahil işaretliyse ÖTV dahil); ÖTV → ÖTV'nin değişimleri;
    // TÜFE → TÜFE kutucuğuyla aynı pencere. "ÖTV dahil" işareti saklanır ve hızlı bilgi yeniden yazılır
    sec.addEventListener('click', (e) => {
      const b = e.target.closest('.hizli-bilgi [data-hb]');
      if (!b) return;
      const son = yil ? aylar[aylar.length - 1] : ay;
      if (b.dataset.hb === 'tufe') GT.grafik.tufeDetay(son, yil);
      else if (b.dataset.hb === 'otv') GT.grafik.fiyatDetay(son, 'otv');
      else GT.grafik.fiyatDetay(son, otvDahil() ? 'dahil' : 'haric');
    });
    sec.addEventListener('change', (e) => {
      const c = e.target.closest('[data-hb-otv]');
      if (!c) return;
      localStorage.setItem(OTV_DAHIL, c.checked ? '1' : '0');
      const eski = sec.querySelector('.hizli-bilgi');
      const yeni = u.el(hizliBilgi(ay, yil, aylar));
      eski.replaceWith(yeni);
      const nc = yeni.querySelector('[data-hb-otv]'); if (nc) nc.focus();
    });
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
    const sm3 = u.sum(l, (x) => x.sm3);
    l.forEach((x) => { x.pay = sm3 ? x.sm3 / sm3 : 0; });
    return { l, sm3, matrah: u.sum(l, (x) => x.matrah), kdvli: u.sum(l, (x) => x.kdvli), tasima };
  }
  const kAd = (kat) => GT.grafik.kademeAd(kat);
  function kademeKutu(ay, yil, aylar) {
    const B = IKI, v = kademeVerisi(aylar, null), ilk = v.l.slice(0, KUTU_SATIR), kalan = v.l.slice(KUTU_SATIR);
    let govde = ilk.map((x) => `<tr><th>${u.esc(kAd(x.kat))}</th><td>${B.m(x.sm3)}</td><td class="ku-pay">${yuzde(x.pay)}${payBar(x.pay)}</td></tr>`).join('');
    if (kalan.length) { const s = u.sum(kalan, (x) => x.sm3); govde += `<tr class="diger"><th>Diğer ${kalan.length} kademe</th><td>${B.m(s)}</td><td class="ku-pay">${yuzde(v.sm3 ? s / v.sm3 : 0)}${payBar(v.sm3 ? s / v.sm3 : 0)}</td></tr>`; }
    govde = v.l.length ? `<table class="ku-tablo"><thead><tr><th>Kademe</th><th>Alış<small>${B.mb}</small></th><th>Pay</th></tr></thead><tbody>${govde}<tr class="genel"><th>Toplam</th><td>${B.m(v.sm3)}</td><td class="ku-pay">%100</td></tr></tbody></table>` : '<div class="ku-bos">Bu dönemde Botaş alışı yok</div>';
    return kutu({ sinif: 'k-kademe', sk: 'kademe', birim: rz('sm3', 'alış'), baslik: 'Kademelere göre alış', alt: `Botaş · ${h12(aylar)} şirket · ${donemYazi(ay, yil)}`, govde, tam: true, ac: (t) => kademePencere(ay, yil, aylar, t) });
  }
  const h12 = () => GT.h.sirketler().length;
  /** Kademe penceresi (v23, kullanıcı istedi): en üstte dağıtım şirketi seçimi; görünüm bu ay / önceki aylar (aylar yan yana, Botaş
      ödemeleriyle aynı düzen) / bölgeler; ortalama birim fiyat ve dönem faturası tutarı yok (yalnız Sm3 ve pay) */
  function kademePencere(ay, yil, aylar, tamAcik) {
    const son = aylar[aylar.length - 1], yapi = sirketYapi(son), gecen = aylar.map(oncekiYil);
    const oncesi = veriAylari().filter((a) => a <= son);
    return pencere({
      id: 'kademe', baslik: 'Kademelere göre Botaş alışı', vars: { g: 'kademe', sec: 'T', kars: 'yok' }, tamAcik,
      birim: (D, B) => rz('sm3', 'taşıma hariç', B),
      git: { yazi: 'Botaş Alışları →', f: () => GT.app.git('botas') },
      ciz(D, B) {
        const gorunumler = [
          { v: 'kademe', y: yil ? `${yil} (${aylar.length} ay)` : u.ayAd(ay) },
          { v: 'aylar', y: yil ? 'Aylar' : 'Önceki aylar', kapali: oncesi.length < 2, ipucu: oncesi.length < 2 ? 'Önceki ay verisi yok' : 'Aylar yan yana, en çok 12 ay (en yeni solda); daha eski yıllar üstte kapalı' },
          { v: 'bolge', y: 'Bölgeler (şirketler)' },
        ];
        if (!gorunumler.some((o) => o.v === D.g && !o.kapali)) D.g = 'kademe';
        if (!secGecerli(D.sec, yapi)) D.sec = 'T';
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
        const gruplar = [{ ad: 'Görünüm', anahtar: 'g', l: gorunumler }, D.g === 'aylar' ? null : { ad: 'Karşılaştır', anahtar: 'kars', l: karslar }];
        const katAlt = () => ''; // v24: "Kademe 1 · serbest tüketici" ifadesi yazılmaz (kullanıcı istedi)
        if (D.g === 'aylar') {
          // önceki aylar: kademeler × aylar (Sm3); sıra bütün dönemde en çok alınan üstte
          const kv = new Map();
          const kAy = (a) => { if (!kv.has(a)) kv.set(a, kademeVerisi([a], sl)); return kv.get(a); };
          const katSm3 = (al, kat) => u.sum(al, (a) => { const x = kAy(a).l.find((y) => y.kat === kat); return x ? x.sm3 : 0; });
          const satirlar = kademeVerisi(oncesi, sl).l.map((x) => ({ ad: kAd(x.kat), alt: katAlt(x.kat), v: (al) => katSm3(al, x.kat) }))
            .concat([{ ad: 'Toplam', tip: 'genel', v: (al) => u.sum(al, (a) => kAy(a).sm3) }]);
          const r = matrisGorunum({ ay, yil, son, D, ilk: 'Kademe', satirlar, f: B.m, tutarMi: false, birim: `${B.mb} · taşıma hariç`,
            baslik: `Kademelere göre Botaş alışı · ${secAd(D.sec)} · aylar`, alt: `${secAd(D.sec)} · ${nS} şirket · ${B.mb}, taşıma hariç`, dosya: `kademe-aylar-${yil || ay}` });
          return Object.assign({ ustSecim, gruplar, not: 'Botaş dönem faturasındaki kademeler (taşıma ayrı), en çok alınan üstte.' }, r, { icerik: kapsam + r.icerik });
        }
        if (D.g === 'kademe') {
          const v = kademeVerisi(aylar, sl), o = A ? kademeVerisi(A, sl) : null;
          const oSm3 = (kat) => { if (!o) return null; const x = o.l.find((y) => y.kat === kat); return x ? x.sm3 : 0; };
          const satir = (x, sinif, ad, tip, oS) => `<tr class="${sinif}"><th>${ad}</th><td class="sol">${tip}</td>${o ? `<td>${B.m(oS)}</td>` : ''}<td class="top">${B.m(x.sm3)}</td>${o ? oranTd(oS, x.sm3) : ''}<td class="ku-pay">${yuzde(x.pay)}${payBar(x.pay)}</td></tr>`;
          const govde = v.l.map((x) => satir(x, '', `${u.esc(kAd(x.kat))}${katAlt(x.kat) ? `<small>${katAlt(x.kat)}</small>` : ''}`, u.esc(x.tip || ''), oSm3(x.kat))).join('') + satir(Object.assign({ pay: 1 }, v), 'genel', 'Toplam', '', o ? o.sm3 : null);
          const an = A ? donemAdi(A) : '';
          return {
            ustSecim, gruplar,
            aciklama: `<b>${u.esc(donem)}</b> · ${u.esc(secAd(D.sec))} · ${B.mb} · taşıma hariç`,
            icerik: kapsam + (v.l.length ? tabloHtml(`<th>Kademe</th><th class="sol">Tip</th>${o ? `<th>${u.esc(an)}<small>${B.mb}</small></th>` : ''}<th>Alış<small>${B.mb}</small></th>${o ? '<th>Değişim</th>' : ''}<th>Pay</th>`, govde, 'pn-kademe dar') : '<div class="ku-bos">Bu seçimde Botaş alışı yok</div>'),
            not: 'Botaş dönem faturasındaki kademeler, en çok alınan üstte (taşıma ayrı).',
            model: () => ({
              ust, baslik: `Kademelere göre Botaş alışı · ${donem}`, alt: `${secAd(D.sec)} · ${nS} şirket · ${B.mb}, taşıma hariç`,
              bolumler: [{ kolonlar: [{ ad: 'Kademe' }, { ad: 'Tip', sol: true }].concat(o ? [{ ad: `${an} (${B.mb})` }] : []).concat([{ ad: `Alış (${B.mb})` }]).concat(o ? [{ ad: 'Değişim' }] : []).concat([{ ad: 'Pay' }]),
                satirlar: v.l.map((x) => ({ h: [kAd(x.kat), x.tip || ''].concat(o ? [B.m(oSm3(x.kat))] : []).concat([B.m(x.sm3)]).concat(o ? [oranM(oSm3(x.kat), x.sm3)] : []).concat([yuzde(x.pay)]) }))
                  .concat([{ tip: 'toplam', h: ['Toplam', ''].concat(o ? [B.m(o.sm3)] : []).concat([B.m(v.sm3)]).concat(o ? [oranM(o.sm3, v.sm3)] : []).concat(['%100']) }]) }],
              not: `Kapsam: ${kapsamGr.map((g) => `${g.ad} (${g.l.join(', ')})`).join('; ')}.`,
              dosya: `kademe-alis-${yil || ay}`,
            }),
          };
        }
        // bölgeler: şirket grubu → şirket; Konut / serbest Sm3 ve pay
        const bolge = (sirketler, al) => {
          let sm3 = 0, konut = 0, serbest = 0;
          for (const a of al) for (const s of sirketler) { const d = GT.h.botasDonem(a, s); sm3 += d.sm3; konut += d.konutSm3; serbest += d.serbestSm3; }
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
          return `<tr class="${satirSinif(s.tip)}"><th>${satirAd(s)}</th><td>${B.m(x.konut)}</td><td>${B.m(x.serbest)}</td><td class="top">${o ? dgUst(x.sm3, o.sm3) : ''}${B.m(x.sm3)}</td><td class="ku-pay">${yuzde(p)}${payBar(p)}</td></tr>`;
        }).join('');
        return {
          gruplar,
          aciklama: `<b>${u.esc(donem)}</b> · bütün bölgeler · ${B.mb}${A ? ` · ▲▼ ${u.esc(donemAdi(A))} ile` : ''}`,
          icerik: kapsam + tabloHtml(`<th>Şirket</th><th>Konut<small>${B.mb}</small></th><th>Serbest<small>${B.mb}</small></th><th>Toplam alış<small>${B.mb}</small></th><th>Pay</th>`, govde, 'pn-kademe'),
          not: 'Bölge = dağıtım şirketi (il). Konut ve serbest tüketici kademeleri ayrı; taşıma Sm3\'e katılmaz.',
          model: () => ({
            ust, baslik: `Botaş alışı · bölgeler · ${donem}`, alt: `taşıma hariç Sm3${A ? ` · ▲▼ ${donemAdi(A)} ile` : ''}`,
            bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: `Konut (${B.mb})` }, { ad: `Serbest (${B.mb})` }, { ad: `Toplam alış (${B.mb})` }, { ad: 'Pay' }],
              satirlar: satirlar.map((s) => { const x = bolge(s.sl, aylar), o = A ? bolge(s.sl, A) : null; return { tip: modelTip(s.tip), h: [modelAd(s), B.m(x.konut), B.m(x.serbest), Object.assign({ y: B.m(x.sm3) }, o ? GT.paylas.degisim(x.sm3, o.sm3) : {}), yuzde(T0.sm3 ? x.sm3 / T0.sm3 : 0)] }; }) }],
            dosya: `botas-bolgeler-${yil || ay}`,
          }),
        };
      },
    });
  }

  // =====================================================================
  //  Bölüm 2 kutucukları
  // =====================================================================
  // ---- Trend (v24, kullanıcı istedi): fiyat ve Sm3; iller (dağıtım şirketleri) ve ay / yıl olarak ----
  /** Ay → il → { bSm3, bTL, cSm3, cTL }: Botaş dönem faturası (taşıma hariç; KDV hariç matrah, ÖTV dahil) ve LNG/CNG dönem
      alışı (revize hariç; KDV hariç tutar). İl = dağıtım şirketi; LNG/CNG lokasyonu bağlı olduğu ilde sayılır.
      Önbellek bir çizim / pencere boyunca geçerli (veri değişince yeniden kurulur) */
  function ilOnbellek() {
    const m = new Map();
    return (a) => {
      if (m.has(a)) return m.get(a);
      const H = GT.h, r = new Map();
      const al = (il) => { if (!r.has(il)) r.set(il, { bSm3: 0, bTL: 0, cSm3: 0, cTL: 0 }); return r.get(il); };
      for (const s of H.sirketler()) {
        const x = al(s.ad);
        for (const sa of H.botasDonem(a, s.ad).satirlar) { if (sa.tip === 'Taşıma') continue; x.bSm3 += sa.sm3; x.bTL += sa.matrah - (sa.indirim || 0); }
      }
      for (const c of H.cngAy(a)) { if (c.revize) continue; const x = al(c.lok.sirket || '(il yok)'); x.cSm3 += c.T; x.cTL += c.U; }
      m.set(a, r);
      return r;
    };
  }
  const TR_KAYNAK = {
    toplam: { ad: 'Botaş + LNG/CNG', k: (x) => [x.bSm3 + x.cSm3, x.bTL + x.cTL] },
    botas: { ad: 'Botaş', k: (x) => [x.bSm3, x.bTL] },
    cng: { ad: 'LNG / CNG', k: (x) => [x.cSm3, x.cTL] },
  };
  /** Seçili iller (null = hepsi) ve aylar için alış (Sm3) ya da ortalama fiyat (tutar ÷ Sm3, ağırlıklı) */
  function trendDeger(V, kaynak, olcu, iller, al) {
    let s = 0, t = 0;
    for (const a of al) for (const [il, x] of V(a)) { if (iller && !iller.includes(il)) continue; const [ks, kt] = TR_KAYNAK[kaynak].k(x); s += ks; t += kt; }
    return olcu === 'sm3' ? s : s > 0 ? t / s : null;
  }
  const f4 = (v) => (ok(v) ? u.fmt(v, 4) : '–');
  function trendKutu(ay, yil, aylar) {
    const B = IKI, veri = veriAylari(), V = ilOnbellek();
    const l = aySerisi(ay, yil, aylar).slice(0, KUTU_SATIR);
    const S = (a) => trendDeger(V, 'toplam', 'sm3', null, [a]), F = (a) => trendDeger(V, 'toplam', 'fiyat', null, [a]);
    const govde = `<table class="ku-tablo"><thead><tr><th>Ay</th><th>Alış<small>${B.mb}</small></th><th>Ort. fiyat<small>TL/Sm3</small></th></tr></thead><tbody>${l.map((a) => {
      const p = u.ayKaydir(a, -1), pv = veri.includes(p);
      return `<tr class="${!yil && a === ay ? 'secili' : ''}"><th>${u.esc(ayKisa(a))}</th><td>${pv ? dgUst(S(a), S(p)) : ''}${B.m(S(a))}</td><td>${pv ? dgUst(F(a), F(p)) : ''}${f4(F(a))}</td></tr>`;
    }).join('')}</tbody></table>`;
    return kutu({ sinif: 'k-trend', sk: 'trend', birim: rz('sm3', 'alış') + u.birimRozet('fiyat', 'ort.'), baslik: 'Trend', alt: 'Botaş + LNG/CNG · ▲▼ önceki aya göre', govde, tam: true, ipucu: 'iller · aylar · yıllar · paylaş ›', ac: (t) => trendPencere(ay, yil, aylar, t) });
  }
  /** Trend penceresi: ölçü (ortalama fiyat / alış Sm3) × kaynak (Botaş + LNG/CNG, Botaş, LNG/CNG); satırlarda şirket grubu → il,
      sütunlarda aylar (en çok 12, en yeni solda; eski yıllar üstte kapalı) ya da yıllar yan yana */
  function trendPencere(ay, yil, aylar, tamAcik) {
    const son = aylar[aylar.length - 1], V = ilOnbellek(), yillar = yilListesi(son), veri = veriAylari();
    const yapi = sirketYapi(son);
    return pencere({
      id: 'trend2', baslik: 'Trend · fiyat ve alış, il bazında', vars: { olcu: 'fiyat', kaynak: 'toplam', g: 'aylar', ayr: 'il' }, tamAcik,
      birim: (D, B) => (D.olcu === 'sm3' ? rz('sm3', 'alış', B) : u.birimRozet('fiyat', 'ortalama · KDV hariç')),
      git: { yazi: 'Botaş Alışları →', f: () => GT.app.git('botas') },
      ciz(D, B) {
        if (!['fiyat', 'sm3'].includes(D.olcu)) D.olcu = 'fiyat';
        if (!TR_KAYNAK[D.kaynak]) D.kaynak = 'toplam';
        if (!['aylar', 'yillar'].includes(D.g) || (D.g === 'yillar' && yillar.length < 2)) D.g = 'aylar';
        if (!['il', 'grup'].includes(D.ayr)) D.ayr = 'il';
        const fiyatMi = D.olcu === 'fiyat', K = TR_KAYNAK[D.kaynak];
        const f = fiyatMi ? f4 : B.m;
        const birim = fiyatMi ? 'TL/Sm3 · KDV hariç' : B.mb;
        const olcuAd = fiyatMi ? 'Ortalama fiyat' : 'Alış miktarı';
        const deg = (iller, al) => trendDeger(V, D.kaynak, D.olcu, iller, al);
        const satirlar = [];
        for (const g of yapi) {
          satirlar.push({ ad: g.ad, alt: `${g.sirketler.length} il`, tip: D.ayr === 'il' ? 'grup' : '', v: (al) => deg(g.sirketler, al) });
          if (D.ayr === 'il') for (const s of g.sirketler) satirlar.push({ ad: s, tip: 'alt', nokta: u.sirketRenk(s), v: (al) => deg([s], al) });
        }
        satirlar.push({ ad: 'Toplam', tip: 'genel', v: (al) => deg(null, al) });
        const gruplar = [
          { ad: 'Ölçü', anahtar: 'olcu', l: [{ v: 'fiyat', y: 'Ortalama fiyat (TL/Sm3)', ipucu: 'Alış tutarı (KDV hariç, ÖTV ve hizmet dahil) ÷ Sm3' }, { v: 'sm3', y: 'Alış miktarı (Sm3)' }] },
          { ad: 'Kaynak', anahtar: 'kaynak', l: Object.entries(TR_KAYNAK).map(([v, x]) => ({ v, y: x.ad })) },
          { ad: 'Görünüm', anahtar: 'g', l: [{ v: 'aylar', y: yil ? 'Aylar' : 'Aylar (en çok 12)', ipucu: 'Aylar yan yana, en yeni solda; daha eski yıllar üstte kapalı' }, { v: 'yillar', y: 'Yıllar yan yana', kapali: yillar.length < 2, ipucu: yillar.length < 2 ? 'Önceki yıl verisi yok' : 'Her il için yıl toplamı / yıl ortalaması' }] },
          { ad: 'Satırlar', anahtar: 'ayr', l: [{ v: 'il', y: 'İller' }, { v: 'grup', y: 'Şirket grupları' }] },
        ];
        // manşet: seçili dönemin toplamı, önceki aya göre
        const tp = (o, al) => trendDeger(V, D.kaynak, o, null, al);
        const p = u.ayKaydir(son, -1), pv = !yil && veri.includes(p);
        const manset = `<div class="pn-manset"><b>${u.esc(donemYazi(ay, yil))}</b> · ${u.esc(K.ad)}: ortalama fiyat <b>${f4(tp('fiyat', aylar))}</b> TL/Sm3 ${pv ? degisim(tp('fiyat', aylar), tp('fiyat', [p])) : ''} · alış <b>${B.m(tp('sm3', aylar))}</b> ${B.mb} ${pv ? degisim(tp('sm3', aylar), tp('sm3', [p])) : ''}${pv ? ` <span class="soluk">(${u.esc(u.AYLAR[+p.slice(5) - 1])} ayına göre)</span>` : ''}</div>`;
        const not = `${fiyatMi ? 'Ortalama fiyat = alış tutarı ÷ Sm3 (KDV hariç; ÖTV, LNG/CNG\'de hizmet bedeli dahil; fiyat farkı / revize hariç). Grup ve toplam satırları ağırlıklı ortalama. ' : 'Alış: Botaş (taşıma hariç) ve LNG/CNG dönem Sm3\'ü. '}İl = dağıtım şirketi; LNG/CNG lokasyonları bağlı oldukları ilde. Kademelerin liste fiyatları Hızlı bilgi\'de.`;
        const altY = `${K.ad} · ${olcuAd.toLocaleLowerCase('tr')} · ${birim}`;
        if (D.g === 'aylar') {
          const r = matrisGorunum({ ay, yil, son, D, ilk: 'İl', satirlar, f, tutarMi: false, birim: `${K.ad} · ${birim}`, ortalama: fiyatMi,
            baslik: `${olcuAd} · ${K.ad} · aylara göre`, alt: altY, dosya: `trend-${D.olcu}-${D.kaynak}-aylar-${yil || ay}` });
          return Object.assign({ gruplar, not }, r, { icerik: manset + r.icerik });
        }
        // yıllar yan yana: il × yıl (yıl toplamı / yıl ortalaması); ▲▼ önceki yıla göre (Sm3'te ay sayısı aynıysa)
        const yAy = (y) => yilAylari(y, son);
        const onc = (i) => { const oy = yillar[i + 1]; return oy && (fiyatMi || yAy(oy).length === yAy(yillar[i]).length) ? oy : null; };
        const govde = satirlar.map((s) => `<tr class="${satirCls(s)}"><th>${satirAd(s)}</th>${yillar.map((y, i) => { const v = s.v(yAy(y)), oy = onc(i); return `<td class="${!yil && y === son.slice(0, 4) ? 'secili' : ''}">${oy ? dgUst(v, s.v(yAy(oy))) : ''}${f(v)}</td>`; }).join('')}</tr>`).join('');
        return {
          gruplar,
          aciklama: `<b>${u.esc(K.ad)}</b> · ${olcuAd.toLocaleLowerCase('tr')} · ${u.esc(birim)} · en yeni yıl solda · ${fiyatMi ? 'yıl ortalaması' : 'yıl toplamı'}`,
          icerik: manset + tabloHtml(`<th>İl</th>${yillar.map((y) => `<th>${y}<small>${yilAraligi(y, son)} · ${yAy(y).length} ay</small></th>`).join('')}`, govde, 'pn-yillar'),
          not: not + (fiyatMi ? ' ▲▼ önceki yıla göre.' : ' ▲▼ yalnız ay sayısı aynı olan yıllar arasında.'),
          model: () => ({
            ust: GT.ozet.baslik(), baslik: `${olcuAd} · ${K.ad} · yıllar yan yana`, alt: `${altY} · ${fiyatMi ? 'yıl ortalaması' : 'yıl toplamı'}`,
            bolumler: [{ kolonlar: [{ ad: 'İl' }].concat(yillar.map((y) => ({ ad: `${y} (${yilAraligi(y, son)})` }))),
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
  function tedarikciKutu(ay, yil, aylar) {
    const l = tedarikciListesi(aylar), akt = l.filter((x) => x.aktif), pas = l.length - akt.length;
    const nA = u.sum(l, (x) => x.lok.filter((y) => y.aktif).length), nP = u.sum(l, (x) => x.lok.filter((y) => !y.aktif).length);
    const govde = l.length ? `<table class="ku-tablo"><thead><tr><th>Tedarikçi</th><th>İl</th><th>Lokasyon</th></tr></thead><tbody>${akt.map((x) => { const la = x.lok.filter((y) => y.aktif), p = x.lok.length - la.length; return `<tr class="ted"><th>${u.esc(x.ad)}<small>${u.esc(x.gaz)}</small></th><td>${new Set(la.map((y) => y.l.sirket)).size}</td><td>${la.length}${p ? `<small class="pasif-say"> +${p} pasif</small>` : ''}</td></tr>`; }).join('')}${pas ? `<tr class="diger"><th>+${pas} pasif tedarikçi</th><td></td><td></td></tr>` : ''}</tbody></table>`
      : '<div class="ku-bos">Tanımlı tedarikçi yok</div>';
    return kutu({ sinif: 'k-ted', sk: 'ted', birim: u.birimRozet('liste', 'il · lokasyon'), baslik: 'Tedarikçiler', alt: `LNG / CNG · ${akt.length} aktif${pas ? ` / ${pas} pasif` : ''} tedarikçi · ${nA} aktif${nP ? ` / ${nP} pasif` : ''} lokasyon`, govde, ipucu: 'il · lokasyon · alış geçmişi ›', ac: () => tedarikciPencere(ay, yil, aylar) });
  }
  /** Tedarikçiler penceresi (v24, kullanıcı istedi): önce tedarikçi listesi; tedarikçi → il → lokasyon ağacı (+ / −), durum ve
      alış geçmişi (hangi ilde / lokasyonda ne zamandan beri). "Sütun ekle": alış miktarı (Sm3) ve tutar (TL) isteğe bağlı,
      alış geçmişinin hemen yanına gelir. Kapsam: güncel (aktif) ya da tümü (aktif + pasif). Paylaşım ekranda açık satırları alır */
  function tedarikciPencere(ay, yil, aylar, tamAcik) {
    const tumL = tedarikciListesi(aylar), donem = donemYazi(ay, yil), son = aylar[aylar.length - 1];
    const ort = (l) => { const x = l.filter((v) => ok(v) && v > 0); return x.length ? u.sum(x) / x.length : null; };
    const birlesik = (l) => { const s = new Set(); l.forEach((y) => y.aylar.forEach((a) => s.add(a))); return s; };
    const topla = (l) => ({ sm3: u.sum(l, (y) => y.sm3), tutar: u.sum(l, (y) => y.tutar), hz: ort(l.map((y) => y.hz)), aktif: l.some((y) => y.aktif), aylar: birlesik(l) });
    const gecmisYaz = (s) => { if (!s.size) return '<span class="soluk">alış yok</span>'; const l = Array.from(s).sort(); const a = l[0], b = l[l.length - 1]; return `${a === b ? ayKisa(a) : `${ayKisa(a)} – ${ayKisa(b)}`}<small>${l.length} ay${b < son ? ' · alış durdu' : ''}</small>`; };
    const gecmisMetin = (s) => { if (!s.size) return 'alış yok'; const l = Array.from(s).sort(); return `${l[0] === l[l.length - 1] ? ayKisa(l[0]) : `${ayKisa(l[0])} – ${ayKisa(l[l.length - 1])}`} (${l.length} ay)`; };
    let acik = null, seviye = null, kapat = null;
    return pencere({
      id: 'ted', baslik: 'LNG / CNG tedarikçileri', vars: { kapsam: 'guncel', g: 'ted', sm3: '0', tl: '0' }, tamAcik,
      birim: (D, B) => u.birimRozet('fiyat', 'hizmet bedeli') + (D.sm3 === '1' ? rz('sm3', 'alış', B) : '') + (D.tl === '1' ? rz('tl', 'KDV dahil', B) : ''),
      git: { yazi: 'Tanımlar →', f: () => GT.app.git('tanimlar') },
      ciz(D, B) {
        if (!['guncel', 'tumu'].includes(D.kapsam)) D.kapsam = 'guncel';
        if (!['ted', 'il', 'lok'].includes(D.g)) D.g = 'ted';
        const guncel = D.kapsam === 'guncel', eS = D.sm3 === '1', eT = D.tl === '1';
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
        const durum = (on) => `<span class="durum ${on ? 'aktif' : 'pasif'}">${on ? 'aktif' : 'pasif'}</span>`;
        const acBtn = (r, ad) => `<button type="button" class="agac-ac" data-ac="${u.esc(r.k)}" aria-expanded="${r.acik}" title="${r.acik ? 'Kapat' : 'Aç'}: ${u.esc(ad)}">${r.acik ? '−' : '+'}</button>`;
        const tedAlt = (x) => [x.gaz, `${x.iller.length} il`, `${x.lokG.length} lokasyon`].filter(Boolean).join(' · ');
        // isteğe bağlı sütunlar alış geçmişinin hemen yanında: alış (Sm3), dönem faturası ve ödenecek (TL)
        const ekHucre = (sm3, tutar, odeme) => (eS ? `<td class="ek">${B.m(sm3)}</td>` : '') + (eT ? `<td class="ek"${tamT(tutar)}>${B.f(tutar)}</td><td class="ek top"${odeme === null ? '' : tamT(odeme)}>${odeme === null ? '' : B.f(odeme)}</td>` : '');
        const satirHtml = (r) => {
          if (r.tur === 't') {
            const x = r.x, t = x.t;
            return `<tr class="grup-satir agac-t ted${x.aktif ? '' : ' pasif'}" data-k="${u.esc(r.k)}"><th>${acBtn(r, x.ad)}<span class="agac-ad">${u.esc(x.ad)}</span><small>${u.esc(tedAlt(x))}</small></th><td class="sol">${durum(x.aktif)}</td><td class="sol gecmis">${gecmisYaz(t.aylar)}</td>${ekHucre(t.sm3, t.tutar, x.odeme)}<td>${f4(t.hz)}</td><td class="sol">${x.lokG.some((y) => y.aktif) ? `<button type="button" class="btn kucuk" data-hz="${u.esc(x.ad)}" title="Bu tedarikçinin hizmet bedellerini aç">Hizmet bedelleri →</button>` : ''}</td></tr>`;
          }
          if (r.tur === 'i') {
            const il = r.il;
            return `<tr class="alt-satir agac-i${il.aktif ? '' : ' pasif'}" data-k="${u.esc(r.k)}"><th>${acBtn(r, il.ad)}<span class="agac-ad">${u.esc(il.ad)}</span><small>${il.lok.length} lokasyon</small></th><td class="sol">${durum(il.aktif)}</td><td class="sol gecmis">${gecmisYaz(il.aylar)}</td>${ekHucre(il.sm3, il.tutar, null)}<td>${f4(il.hz)}</td><td></td></tr>`;
          }
          const y = r.y;
          return `<tr class="agac-l${y.aktif ? '' : ' pasif'}"><th><span class="agac-ad">${u.esc(y.l.lokasyon)}</span>${y.l.gaz ? `<small>${u.esc(y.l.gaz)}</small>` : ''}</th><td class="sol">${durum(y.aktif)}</td><td class="sol gecmis">${gecmisYaz(y.aylar)}</td>${ekHucre(y.sm3, y.tutar, null)}<td>${f4(y.hz)}</td><td></td></tr>`;
        };
        const T0 = { sm3: u.sum(agac, (x) => x.t.sm3), tutar: u.sum(agac, (x) => x.t.tutar), odeme: u.sum(agac, (x) => x.odeme) };
        const nIl = new Set(agac.flatMap((x) => x.iller.map((il) => il.ad))).size, nLok = u.sum(agac, (x) => x.lokG.length);
        const govdeHtml = () => gorunur().map(satirHtml).join('')
          + `<tr class="genel"><th>Toplam<small>${agac.length} tedarikçi · ${nLok} lokasyon</small></th><td></td><td></td>${ekHucre(T0.sm3, T0.tutar, T0.odeme)}<td></td><td></td></tr>`;
        const nP = u.sum(tumL, (x) => x.lok.filter((y) => !y.aktif).length), tP = tumL.filter((x) => !x.aktif).length;
        const gruplar = [
          { ad: 'Kapsam', anahtar: 'kapsam', l: [{ v: 'guncel', y: 'Güncel (aktif)' }, { v: 'tumu', y: `Tümü · aktif + pasif${tP || nP ? ` (${tP ? tP + ' tedarikçi, ' : ''}${nP} lokasyon pasif)` : ''}` }] },
          { ad: 'Göster', anahtar: 'g', l: [{ v: 'ted', y: 'Tedarikçiler' }, { v: 'il', y: '+ İller' }, { v: 'lok', y: '+ Lokasyonlar' }] },
          { ad: 'Sütun ekle', ek: true, l: [{ anahtar: 'sm3', y: 'Alış miktarı (Sm3)', ipucu: `${donem} alışı` }, { anahtar: 'tl', y: 'Tutar (TL)', ipucu: `${donem} dönem faturası ve ödenecek, KDV dahil` }] },
        ];
        const bas = `<th>Tedarikçi → il → lokasyon<small>+ / − ile açın</small></th><th class="sol">Durum</th><th class="sol">Alış geçmişi<small>ilk – son alış ayı · ay sayısı</small></th>`
          + (eS ? `<th class="ek">Alış<small>${B.mb} · ${u.esc(donem)}</small></th>` : '')
          + (eT ? `<th class="ek">Dönem faturası<small>${B.b} · KDV dahil</small></th><th class="ek">Ödenecek<small>${B.b} · + fiyat farkı</small></th>` : '')
          + `<th>Hizmet bedeli<small>TL/Sm3 · ${u.esc(u.ayAd(son))}</small></th><th></th>`;
        const mKolon = [{ ad: 'Tedarikçi → il → lokasyon' }, { ad: 'Durum', sol: true }, { ad: 'Alış geçmişi', sol: true }].concat(eS ? [{ ad: `Alış (${B.mb})` }] : []).concat(eT ? [{ ad: `Dönem faturası (${B.b})` }, { ad: `Ödenecek (${B.b})` }] : []).concat([{ ad: 'Hizmet bedeli (TL/Sm3)' }]);
        const mEk = (sm3, tutar, odeme) => (eS ? [B.m(sm3)] : []).concat(eT ? [B.f(tutar), odeme === null ? '' : B.f(odeme)] : []);
        return {
          gruplar,
          aciklama: `${agac.length} tedarikçi · ${nIl} il · ${nLok} lokasyon${eS || eT ? ` · alış ve tutar <b>${u.esc(donem)}</b>` : ''}`,
          icerik: tabloHtml(bas, govdeHtml(), 'ted-tablo agac-tablo'),
          not: 'Tedarikçiye tıklayınca illeri, ile tıklayınca lokasyonları açılır. İl = lokasyonun bağlı olduğu dağıtım şirketi. Alış geçmişi: lokasyonun LNG/CNG alışı yaptığı ilk ve son ay (seçili aya kadar). Alış miktarı ve tutar "Sütun ekle" ile gelir; ödenecek tedarikçinin fiyat farkını (revize) da içerir. Hizmet bedeli illerde ve tedarikçide lokasyonların ortalaması. Durum ve lokasyonlar Tanımlar sayfasından.',
          model: () => ({
            ust: GT.ozet.baslik(), baslik: `LNG / CNG tedarikçileri · ${guncel ? 'güncel' : 'tümü'}`, alt: `${donem}${eS || eT ? ` · ${B.b}, KDV dahil` : ''} · hizmet bedeli TL/Sm3 ${u.ayAd(son)}`,
            bolumler: [{
              kolonlar: mKolon,
              satirlar: gorunur().map((r) => {
                if (r.tur === 't') return { tip: 'grup', h: [{ y: `${r.x.ad} · ${tedAlt(r.x)}`, kalin: true }, r.x.aktif ? 'aktif' : 'pasif', gecmisMetin(r.x.t.aylar)].concat(mEk(r.x.t.sm3, r.x.t.tutar, r.x.odeme)).concat([f4(r.x.t.hz)]) };
                if (r.tur === 'i') return { tip: 'alt', h: [`${r.il.ad} (${r.il.lok.length} lokasyon)`, r.il.aktif ? 'aktif' : 'pasif', gecmisMetin(r.il.aylar)].concat(mEk(r.il.sm3, r.il.tutar, null)).concat([f4(r.il.hz)]) };
                return { h: [`   · ${r.y.l.lokasyon}${r.y.l.gaz ? ' (' + r.y.l.gaz + ')' : ''}`, r.y.aktif ? 'aktif' : 'pasif', gecmisMetin(r.y.aylar)].concat(mEk(r.y.sm3, r.y.tutar, null)).concat([f4(r.y.hz)]) };
              }).concat(eS || eT ? [{ tip: 'toplam', h: ['Toplam', '', ''].concat(mEk(T0.sm3, T0.tutar, T0.odeme)).concat(['']) }] : []),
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
    const govde = l.length ? `<table class="ku-tablo"><thead><tr><th>Tedarikçi</th>${ref ? `<th title="${u.esc(u.ayAd(ref))}">${u.esc(ayKisa(ref))}</th>` : ''}<th title="${u.esc(u.ayAd(son))}">${u.esc(ayKisa(son))}</th>${ref ? `<th title="${u.esc(`${u.ayAd(ref)} → ${u.ayAd(son)}`)}">Değişim</th>` : ''}</tr></thead><tbody>${l.map((x) => `<tr class="ted"><th title="${u.esc(`${x.ted} · ${x.n} lokasyon`)}">${u.esc(x.ted)}<small>${x.n} lok.</small></th>${ref ? `<td>${f4(x.ortR)}</td>` : ''}<td class="top">${f4(x.ort)}</td>${ref ? dgH(x.deg) : ''}</tr>`).join('')}</tbody></table>`
      : '<div class="ku-bos">Bu ay için hizmet bedeli yok</div>';
    return kutu({ sinif: 'k-hizmet', sk: 'hizmet', birim: u.birimRozet('fiyat', 'KDV hariç'), baslik: 'LNG / CNG hizmet bedelleri', alt: `ortalama bedel · TL/Sm3 · KDV hariç · uygulanan TÜFE ${uyg === null ? '–' : u.fmtYuzde(uyg, 2)}`, govde, ipucu: 'il ve lokasyon · yıllar ›', ac: () => hizmetPencere(ay, yil) });
  }
  function hizmetPencere(ay, yil) {
    const ic = u.el('<div class="pn pn-hizmet"></div>');
    ic.appendChild(GT.grafik.hizmetKart(ay, yil));
    return u.modal({ baslik: 'LNG / CNG hizmet bedelleri', birim: u.birimRozet('fiyat', 'hizmet bedeli · KDV hariç'), icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'Hizmet bedeli girişi →', deger: 'git' }, { yazi: 'Kapat', tip: 'ana', deger: null }] })
      .then((v) => { if (v === 'git') { GT.app.durum.fiyatlar = Object.assign(GT.app.durum.fiyatlar || {}, { sekme: 'hizmet' }); GT.app.git('fiyatlar'); } });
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
        yil ? null : { yazi: '📄 Rapor', ipucu: 'Yönetici özeti ve aylık rapor: neden değişti, şirket ve tedarikçi tabloları, yazdır / PDF', tik: () => app.git('rapor') },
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
      // v25 (kullanıcı istedi): her bölümün kutularının yeri ⠿ tutamacından sürüklenerek değişir (sıra bu cihazda saklanır)
      const kutular = (l, ad) => { const d = u.el(`<div class="kutular${l.length === 3 ? ' uc' : ''}"></div>`); l.forEach((f) => d.appendChild(f(ay, yil, aylar))); return siralanabilir(d, ad); };
      const b1 = bolum('1', 'Ödemeler ve birim fiyatlar', `${donemYazi(ay, yil)} · tutarlar milyon TL · 000 ile tam rakam · KDV dahil`);
      b1.appendChild(ustBolum(ay, yil, aylar));
      // ortalama maliyet kutucuğu v23'te kaldırıldı (kullanıcı istedi)
      b1.appendChild(kutular([botasKutu, cngKutu, kademeKutu], 'b1'));
      kap.appendChild(b1);
      const b2 = bolum('2', 'Trend, TÜFE, tedarikçiler ve hizmet bedelleri', 'kutucuğa tıklayınca ayrıntı, karşılaştırma ve paylaş açılır');
      b2.appendChild(kutular([trendKutu, tufeKutu, tedarikciKutu, hizmetKutu], 'b2')); // v24: tedarikçiler hizmet bedellerinin solunda
      kap.appendChild(b2);
      // sıra değiştirildiyse bölüm 1 başlığında "Varsayılan sıra" düğmesi (kutuları ilk yerlerine döndürür)
      const sifirla = u.el('<button type="button" class="btn kucuk sira-sifirla" title="Kutuları ilk yerlerine döndürür">↺ Varsayılan sıra</button>');
      sifirla.onclick = () => { localStorage.removeItem(SIRA); app.ciz(); };
      sifirla.hidden = !Object.keys(siraOku()).length;
      b1.querySelector('.bolum-bas').appendChild(sifirla);
      // ipucu: kutuların yerinin değişebildiği (ilk kez görenler için, sıra hiç değişmediyse)
      b1.querySelector('.bolum-bas').insertAdjacentHTML('beforeend', '<span class="sira-ipucu" aria-hidden="true">⠿ tutup sürükleyerek kutuların yerini değiştirebilirsiniz</span>');
      // "Kendi tablon" (bölüm 3) v23'te kaldırıldı (kullanıcı istedi)
    },
  };
  /** Ana sayfa bölümü: numaralı başlık şeridi + içerik */
  function bolum(no, baslik, alt) {
    return u.el(`<section class="ana-bolum"><header class="bolum-bas"><span class="no">${no}</span><h2>${u.esc(baslik)}</h2>${alt ? `<span class="alt">${u.esc(alt)}</span>` : ''}</header></section>`);
  }
})();
