/* Tanımlar & Giriş bölümünde iki ayrı sayfa (kullanıcı istedi):
   - Fiyatlar: Botaş birim fiyatları, lokasyon hizmet bedelleri, (v40) Botaş fiyat geçmişi (tarife.js), (v42) hizmet bedelleri:
     LNG/CNG hizmet ve sistem kullanım bedeli (tarife-hizmet.js), (v43, v44) dağıtım şirketi bazlı tüm fiyatlar ve konut kademe sınırı (tarife-il.js)
   - TÜFE: TÜFE endeksleri (n-2 kuralı) */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;

  function durum() {
    const d = (GT.app.durum.fiyatlar = GT.app.durum.fiyatlar || {});
    if (!d.sekme || d.sekme === 'tufe') d.sekme = 'botas';
    if (d.sirket === undefined) d.sirket = '';
    if (d.ted === undefined) d.ted = '';
    return d;
  }

  // ---------- TÜFE ----------
  function tufe(kap, ay) {
    const h = GT.h, a = GT.S.ana, ayr = a.ayarlar;
    const gec = ayr.tufeGecikme === undefined ? 2 : ayr.tufeGecikme;
    const ka = h.tufeKaynakAy(ay), t = h.tufeUygulanan(ay);
    kap.appendChild(u.el(`<div class="uyari-kutu mavi"><b>Kural (n-${gec}):</b> Bir ayın hizmet birim fiyatı, önceki ayın hizmet birim fiyatının ${gec} ay önceki TÜFE değişimi kadar artırılmasıyla bulunur.<br>
      Örnek: <span class="formul">${u.ayAd(ay)} hizmet = ${u.ayAd(u.ayKaydir(ay, -1))} hizmet × (1 + ${u.ayAd(ka)} TÜFE ${t === null ? '?' : u.fmtYuzde(t)})</span> = × ${t === null ? '?' : u.fmt(1 + t, 4)}<br>
      Aylık değişim = endeks ÷ önceki ay endeksi − 1 (${ayr.tufeYuvarlama ?? 4} ondalığa yuvarlanır). Değişimi doğrudan yüzde olarak da girebilirsiniz (örn. 1,84).</div>`));
    // sıradaki adım: girilen son TÜFE hangi aya uygulanıyor, sırada hangisi var (TÜİK ayın 3'ünde açıklar)
    const girilen = a.tufe.filter((x) => h.tufeDegisim(x.ay) !== null).map((x) => x.ay).sort();
    if (girilen.length) {
      const son = girilen[girilen.length - 1], sira = u.ayKaydir(son, 1);
      const aciklama = u.ayTarih(u.ayKaydir(sira, 1), 3), aciklandi = new Date() >= aciklama;
      kap.appendChild(u.el(`<div class="uyari-kutu ${aciklandi ? '' : 'mavi'}"><b>Sıradaki adım:</b> girilen son TÜFE <b>${u.ayAd(son)}</b> (${u.fmtYuzde(h.tufeDegisim(son))}); ${u.ayAd(u.ayKaydir(son, gec))} hizmet bedeline uygulanır.
        Sırada <b>${u.ayAd(sira)}</b> TÜFE'si var: ${aciklandi ? `${u.tarih(aciklama)} tarihinde açıklandı, girilebilir` : `TÜİK ${u.tarih(aciklama)} tarihinde açıklar`}; ${u.ayAd(u.ayKaydir(sira, gec))} hizmet bedeli için gerekir.</div>`));
    }
    const ara = u.el('<div class="cizgi-ara"></div>');
    const ekle = u.el('<button class="btn">＋ Sonraki ayı ekle</button>');
    ekle.onclick = () => {
      const son = a.tufe.length ? a.tufe[a.tufe.length - 1].ay : u.ayKaydir(ay, -gec - 1);
      a.tufe.push({ ay: u.ayKaydir(son, 1), endeks: null });
      GT.store.anaDegisti(); GT.app.ciz();
    };
    const sil = u.el('<button class="btn">Son satırı sil</button>');
    sil.onclick = async () => {
      const s = a.tufe[a.tufe.length - 1];
      if (s && !GT.app.kilitKontrol(u.ayKaydir(s.ay, gec))) return;
      if (!s || !(await u.onay(`${u.ayAd(s.ay)} TÜFE kaydı silinsin mi?`, { evet: 'Sil', tehlike: true }))) return;
      a.tufe.pop(); GT.store.anaDegisti(); GT.app.ciz();
    };
    ara.append(ekle, sil, u.el('<span class="kucuk soluk">En yeni ay üstte. Excel\'den sütun yapıştırırken sıra da böyle olmalı: en yeni ay en üstte.</span>'));
    kap.appendChild(ara);
    a.tufe.sort((x, y) => x.ay.localeCompare(y.ay));
    const g = u.el('<div></div>');
    kap.appendChild(g);
    // TÜFE satırı, etkilediği ay (ay + gecikme) kilitliyse kilitlidir
    const satirKilit = (r) => GT.app.kilitli(u.ayKaydir(r.ay, gec));
    GT.grid.ciz(g, {
      satirlar: a.tufe.slice().reverse(), // v43 (kullanıcı istedi): en yeni ay üstte; kayıttaki sıra değişmez
      kilitli: false,
      satirSinif: (r) => (r.ay === ka ? 'grup-bas' : '') + (satirKilit(r) ? ' kilitli-satir' : ''),
      sutunlar: [
        { b: 'Ay', k: 'ay', tip: 'roText', fmt: (v) => u.ayAd(v), w: 120, ipucu: (r) => (satirKilit(r) ? `🔒 ${u.ayAd(u.ayKaydir(r.ay, gec))} kilitli olduğu için bu TÜFE kaydı kilitli` : '') },
        { b: 'TÜFE endeksi', k: 'endeks', tip: 'num', d: 2, duzen: (r) => !satirKilit(r), sinif: (r) => (satirKilit(r) ? 'kilitli' : '') },
        { b: 'Aylık değişim', k: 'deg', tip: 'roText' },
        { b: 'Değişim % (elle)', k: 'degisim', tip: 'num', d: 2, duzen: (r) => !satirKilit(r), sinif: (r) => (satirKilit(r) ? 'kilitli' : ''), aciklama: 'Doluysa endeksten hesaplanan değişim yerine kullanılır. Yüzde olarak girin: 1,84' },
        { b: 'Uygulandığı ay', k: 'uyg', tip: 'roText' },
        { b: 'Hizmet çarpanı', k: 'carpan', tip: 'roText' },
      ],
      al(r, s) {
        if (s.k === 'ay') return r.ay;
        if (s.k === 'endeks') return typeof r.endeks === 'number' ? r.endeks : null;
        if (s.k === 'degisim') return typeof r.degisim === 'number' ? u.yuvarla(r.degisim * 100, 6) : null;
        const d = h.tufeDegisim(r.ay);
        if (s.k === 'deg') return d === null ? '' : u.fmtYuzde(d);
        const uy = u.ayKaydir(r.ay, gec);
        if (s.k === 'uyg') return u.ayAd(uy);
        if (s.k === 'carpan') { const x = h.tufeUygulanan(uy); return x === null ? '' : '× ' + u.fmt(1 + x, 4); }
        return '';
      },
      yaz(r, s, v) {
        if (s.k === 'endeks') r.endeks = v;
        else if (s.k === 'degisim') { if (v === null) delete r.degisim; else r.degisim = v / 100; }
      },
      degisti: () => GT.store.anaDegisti(),
    });
  }

  /** v44 (kullanıcı istedi): giriş tablolarına kWh sütunu eklenmez; üstteki ⇄ simgesi, tablodaki Sm3 rakamlarını yerinde kWh fiyatına çevirir.
      Giriş yalnız Sm3 fiyatıyladır: kWh gösterilirken hücreler yalnız okunur */
  function kwhTablo(o, kwh) {
    if (!kwh) return o;
    const sayi = (s) => s.tip === 'num' || s.tip === 'ro', al = o.al;
    return Object.assign({}, o, {
      sutunlar: o.sutunlar.map((s) => (sayi(s) ? Object.assign({}, s, { tip: 'ro', d: 6 }) : s)),
      al: (r, s) => { const v = al(r, s); return s.tip === 'ro' ? GT.birim.kwh(v) : v; },
    });
  }

  // ---------- Botaş birim fiyatları ----------
  function botasFiyat(kap, ay, dr) {
    const h = GT.h, a = GT.S.ana;
    const d = GT.store.donem(ay);
    const onceki = u.ayKaydir(ay, -1);
    const ara = u.el('<div class="cizgi-ara"></div>');
    const sabitle = u.el('<button class="btn">Devralınan fiyatları bu aya sabitle</button>');
    sabitle.onclick = () => {
      if (!GT.app.kilitKontrol(ay)) return;
      const dd = GT.store.donem(ay, true);
      for (const k of a.kategoriler) if (!dd.botasFiyat[k.ad]) { const f = h.botasFiyat(ay, k.ad); if (!f.yok) dd.botasFiyat[k.ad] = { f1: f.f1, o1: f.o1, f2: f.f2, o2: f.o2 }; }
      GT.store.donemDegisti(ay); GT.app.ciz();
    };
    const temizle = u.el('<button class="btn">Bu ayın fiyatlarını kaldır (önceki aydan devral)</button>');
    temizle.onclick = async () => {
      if (!d || !Object.keys(d.botasFiyat).length || !GT.app.kilitKontrol(ay)) return;
      if (!(await u.onay(`${u.ayAd(ay)} için girilen Botaş fiyatları kaldırılsın mı? Önceki ayın fiyatları kullanılacak.`, { evet: 'Kaldır', tehlike: true }))) return;
      d.botasFiyat = {}; GT.store.donemDegisti(ay); GT.app.ciz();
    };
    ara.append(sabitle, temizle, u.el('<span class="kucuk soluk">Girilmeyen fiyatlar önceki aydan devralınır (italik). 2. fiyat ay içinde fiyat değişirse kullanılır.</span>'));
    kap.appendChild(ara);
    const g = u.el('<div></div>');
    kap.appendChild(g);
    const kayit = (kat) => d && d.botasFiyat[kat];
    // v33 (kullanıcı istedi): bu fiyatın Botaş faturasındaki satır adı (v43'te başlığı "Fatura satırı")
    const kat2 = (kat) => Array.from(new Set((a.botasSatirlari || []).filter((t) => t.kat === kat).map((t) => t.satir))).join(' · ');
    GT.grid.ciz(g, kwhTablo({
      satirlar: a.kategoriler,
      sutunlar: [
        { b: 'Kullanım amacı', k: 'ad', tip: 'roText', w: 200, fmt: (v) => u.amac(v).ad },
        { b: 'Fatura satırı', k: 'kat2', tip: 'roText', w: 220, aciklama: 'Botaş faturasındaki satır adı (Botaş Alışları › Fatura satırı)' },
        { b: 'Tip', k: 'tip', tip: 'roText' },
        // v31: devralınan (italik) fiyata aynı değer yazılırsa da bu aya kaydedilir (hatırlatmadaki eksik sayısı azalır)
        { b: 'Botaş fiyatı', k: 'f1', tip: 'num', d: 6, sinif: (r) => (kayit(r.ad) ? '' : 'oto'), yazAyni: (r) => !kayit(r.ad) },
        { b: 'ÖTV', k: 'o1', tip: 'num', d: 6, sinif: (r) => (kayit(r.ad) ? '' : 'oto'), yazAyni: (r) => !kayit(r.ad) },
        { b: '2. fiyat', k: 'f2', tip: 'num', d: 6, sinif: (r) => (kayit(r.ad) ? '' : 'oto'), yazAyni: (r) => !kayit(r.ad) },
        { b: '2. ÖTV', k: 'o2', tip: 'num', d: 6, sinif: (r) => (kayit(r.ad) ? '' : 'oto'), yazAyni: (r) => !kayit(r.ad) },
        { b: 'Fiyat + ÖTV', k: 'top', tip: 'ro', d: 6 },
        { b: `Önceki ay (${u.ayKisa(onceki)})`, k: 'onc', tip: 'ro', d: 6 },
        { b: 'Değişim', k: 'deg', tip: 'roText' },
        { b: 'Kaynak', k: 'kaynak', tip: 'roText' },
      ],
      al(r, s) {
        if (s.k === 'ad' || s.k === 'tip') return r[s.k];
        if (s.k === 'kat2') return kat2(r.ad);
        const f = h.botasFiyat(ay, r.ad);
        if (['f1', 'o1', 'f2', 'o2'].includes(s.k)) return f.yok ? null : f[s.k];
        if (s.k === 'top') return f.f1 + f.o1;
        const o = h.botasFiyat(onceki, r.ad);
        if (s.k === 'onc') return o.yok ? null : o.f1;
        if (s.k === 'deg') return o.yok || !o.f1 ? '' : u.fmtYuzde(f.f1 / o.f1 - 1);
        if (s.k === 'kaynak') return kayit(r.ad) ? 'Bu ay' : f.yok ? 'Girilmedi' : u.ayAd(f.kaynak) + "'dan";
        return null;
      },
      yaz(r, s, v) {
        const dd = GT.store.donem(ay, true);
        if (!dd.botasFiyat[r.ad]) { const f = h.botasFiyat(ay, r.ad); dd.botasFiyat[r.ad] = f.yok ? { f1: 0, o1: 0, f2: null, o2: null } : { f1: f.f1, o1: f.o1, f2: f.f2, o2: f.o2 }; }
        dd.botasFiyat[r.ad][s.k] = v === null ? (s.k === 'f2' || s.k === 'o2' ? null : 0) : v;
      },
      degisti: () => GT.store.donemDegisti(ay),
    }, dr.kwh));
    const satir = (r) => { const f = h.botasFiyat(ay, r.ad), o = h.botasFiyat(onceki, r.ad), n = (v, x) => GT.tarife.ic.paySayi(GT.birim.al(v), 6, x); return f.yok ? null : { tip: '', h: [{ y: u.amac(r.ad).ad, kalin: true }, n(f.f1, Object.assign({ kalin: true }, GT.paylas.degisim(f.f1, o.yok ? null : o.f1, 2))), n(f.o1), n(f.f1 + f.o1, { kalin: true }), typeof f.f2 === 'number' && f.f2 ? n(f.f2) : '–', o.yok ? '–' : n(o.f1)] }; };
    return () => ({ ust: GT.ozet.baslik(), baslik: 'Botaş birim fiyatları', vurgu: u.ayAd(ay), alt: `${GT.birim.ad()} · KDV hariç`, oranAltta: true, dosya: 'botas-birim-fiyat-' + ay, birimler: null,
      bolumler: [{ kolonlar: ['Kullanım amacı', 'Botaş fiyatı', 'ÖTV', 'Fiyat + ÖTV', '2. fiyat', u.ayKisa(onceki)].map((x) => ({ ad: x })), satirlar: a.kategoriler.map(satir).filter(Boolean) }], not: '▲▼ önceki aya göre. 2. fiyat: ay içinde fiyat değiştiyse.' });
  }

  // ---------- Hizmet bedelleri ----------
  function hizmet(kap, ay, dr) {
    const h = GT.h, a = GT.S.ana;
    const onceki = u.ayKaydir(ay, -1);
    const t = h.tufeUygulanan(ay);
    const d = GT.store.donem(ay);
    const elle = d ? Object.keys(d.hizmet).length : 0;
    kap.appendChild(u.el(`<div class="uyari-kutu mavi">${u.ayAd(ay)} hizmet birim fiyatı = ${u.ayAd(onceki)} hizmet birim fiyatı × (1 + ${u.ayAd(h.tufeKaynakAy(ay))} TÜFE <b>${t === null ? 'girilmedi' : u.fmtYuzde(t)}</b>). "Elle" sütunu doluysa o değer kullanılır (sözleşme/indirim vb.). Bu ay ${elle} lokasyonda elle değer var.</div>`));
    const ara = u.el(`<div class="cizgi-ara">
      <label>Şirket <select name="sirket">${u.secenekler(Array.from(new Set(a.lokasyonlar.map((l) => l.sirket).filter(Boolean))), dr.sirket, 'Tümü')}</select></label>
      <label>Tedarikçi <select name="ted">${u.secenekler(Array.from(new Set(a.lokasyonlar.map((l) => l.ted).filter(Boolean))).sort(u.karsilastir), dr.ted, 'Tümü')}</select></label></div>`);
    ara.addEventListener('change', (e) => { if (e.target.name) { dr[e.target.name] = e.target.value; GT.app.ciz(); } });
    const tufeIle = u.el('<button class="btn">Elle değerleri kaldır → TÜFE ile hesapla</button>');
    tufeIle.onclick = async () => {
      if (!elle) { u.toast('Bu ay elle girilmiş hizmet bedeli yok'); return; }
      if (!GT.app.kilitKontrol(ay)) return;
      if (!(await u.onay(`${u.ayAd(ay)} için ${elle} lokasyondaki elle hizmet bedeli kaldırılacak ve TÜFE ile hesaplanacak. Devam?`, { evet: 'Kaldır', tehlike: true }))) return;
      d.hizmet = {}; GT.store.donemDegisti(ay); GT.app.ciz();
    };
    const sabitle = u.el('<button class="btn">Hesaplananları elle değer olarak sabitle</button>');
    sabitle.onclick = () => {
      if (!GT.app.kilitKontrol(ay)) return;
      const dd = GT.store.donem(ay, true);
      for (const l of a.lokasyonlar) if (l.aktif !== false && typeof dd.hizmet[l.id] !== 'number') dd.hizmet[l.id] = h.hizmet(ay, l.id).h;
      GT.store.donemDegisti(ay); GT.app.ciz();
    };
    ara.append(tufeIle, sabitle);
    kap.appendChild(ara);
    const satirlar = a.lokasyonlar.filter((l) => (l.aktif !== false || (d && typeof d.hizmet[l.id] === 'number')) && (!dr.sirket || l.sirket === dr.sirket) && (!dr.ted || l.ted === dr.ted));
    const g = u.el('<div></div>');
    kap.appendChild(g);
    GT.grid.ciz(g, kwhTablo({
      satirlar, bos: 'Lokasyon yok',
      sutunlar: [
        { b: 'Lokasyon', k: 'lokasyon', tip: 'roText', w: 150 },
        { b: 'Şirket', k: 'sirket', tip: 'roText' },
        { b: 'Tedarikçi', k: 'ted', tip: 'roText' },
        { b: 'Gaz', k: 'gaz', tip: 'roText' },
        { b: `Kullanılan (${u.ayKisa(ay)})`, k: 'kul', tip: 'ro', d: 4, isaret: (l) => d && typeof d.hizmet[l.id] === 'number' },
        { b: `Önceki ay (${u.ayKisa(onceki)})`, k: 'onc', tip: 'ro', d: 4 },
        { b: 'TÜFE ile hesaplanan', k: 'hes', tip: 'ro', d: 4 },
        { b: 'Elle', k: 'elle', tip: 'num', d: 4 },
        { b: 'Elle − hesaplanan', k: 'fark', tip: 'roText', aciklama: 'Elle girilen değerin TÜFE ile hesaplanandan farkı. "aynı": elle değer formülle aynı.' },
        { b: 'Kaynak', k: 'kay', tip: 'roText' },
      ],
      al(l, s) {
        if (['lokasyon', 'sirket', 'ted', 'gaz'].includes(s.k)) return l[s.k];
        const dd = GT.S.donem[ay];
        const o = h.hizmet(onceki, l.id);
        if (s.k === 'onc') return o.h;
        if (s.k === 'hes') return o.h * (1 + (t === null ? 0 : t));
        if (s.k === 'elle') return dd && typeof dd.hizmet[l.id] === 'number' ? dd.hizmet[l.id] : null;
        if (s.k === 'fark') {
          const e = dd && typeof dd.hizmet[l.id] === 'number' ? dd.hizmet[l.id] : null, hs = o.h * (1 + (t === null ? 0 : t));
          if (e === null || !(hs > 0)) return '';
          const f = e / hs - 1;
          return Math.abs(f) < 0.0005 ? 'aynı' : (f > 0 ? '+' : '−') + u.fmtYuzde(Math.abs(f), 2);
        }
        const c = h.hizmet(ay, l.id);
        if (s.k === 'kul') return c.h;
        if (s.k === 'kay') return c.manuel ? 'Elle' : c.eksik ? 'Başlangıç değeri yok' : c.tufeEksik ? 'TÜFE eksik' : 'TÜFE ile';
        return null;
      },
      yaz(l, s, v) {
        const dd = GT.store.donem(ay, true);
        if (v === null) delete dd.hizmet[l.id]; else dd.hizmet[l.id] = v;
      },
      degisti: () => GT.store.donemDegisti(ay),
    }, dr.kwh));
    return () => {
      const n = (v, x) => GT.tarife.ic.paySayi(GT.birim.al(v), GT.birim.bas(4), x), sir = Array.from(new Set(satirlar.map((l) => l.sirket)));
      return { ust: GT.ozet.baslik(), baslik: 'LNG / CNG hizmet birim fiyatları', vurgu: [dr.sirket, dr.ted].filter(Boolean).join(' · ') || 'Bütün lokasyonlar', alt: `${u.ayAd(ay)} · ${GT.birim.ad()} · KDV hariç`, oranAltta: true, dosya: 'hizmet-birim-fiyat-' + ay, birimler: null,
        bolumler: [{ kolonlar: [{ ad: 'Lokasyon' }, { ad: 'Tedarikçi', sol: true }, { ad: 'Gaz', sol: true }, { ad: u.ayKisa(ay) }, { ad: u.ayKisa(onceki) }, { ad: 'Kaynak', sol: true }],
          satirlar: sir.flatMap((s) => [{ tip: 'grup', h: [s, '', '', '', '', ''] }].concat(satirlar.filter((l) => l.sirket === s).map((l) => { const c = h.hizmet(ay, l.id), o = h.hizmet(onceki, l.id); return { tip: 'alt', h: [l.lokasyon, l.ted || '', l.gaz || '', c.h ? n(c.h, Object.assign({ kalin: true }, GT.paylas.degisim(c.h, o.h || null, 2))) : '–', o.h ? n(o.h) : '–', c.manuel ? 'Elle' : c.eksik ? '–' : 'TÜFE'] }; }))) }],
        not: `${u.ayAd(h.tufeKaynakAy(ay))} TÜFE ${t === null ? 'girilmedi' : u.fmtYuzde(t)}. ▲▼ önceki aya göre.` };
    };
  }

  GT.sayfalar.fiyatlar = {
    ayBagli: true,
    ciz(kap, ay) {
      const app = GT.app, dr = durum();
      const bas = app.baslik(kap, 'Fiyatlar', `${u.ayAd(ay)} · Botaş fiyatları, LNG/CNG hizmet ve sistem kullanım bedelleri · TÜFE ayrı sayfada`, [GT.kontrol.dugme(ay), { yazi: '📉 TÜFE →', tik: () => app.git('tufe') }]);
      const sek = u.el('<div class="sekmeler"><button data-s="botas">Botaş birim fiyatları giriş</button><button data-s="hizmet">LNG/CNG Hizmet fiyatı giriş</button><button data-s="gecmis">Botaş fiyat geçmişi</button><button data-s="bedel">SKB / Hizmet bedelleri</button><button data-s="il">Dağıtım Şirketi Bazlı tüm fiyatlar</button></div>');
      if (dr.sekme === 'skb') dr.sekme = 'bedel'; // v41'deki adı
      if (!sek.querySelector(`[data-s="${dr.sekme}"]`)) dr.sekme = 'botas';
      sek.querySelector(`[data-s="${dr.sekme}"]`).classList.add('aktif');
      sek.onclick = (e) => { const b = e.target.closest('button'); if (b) { dr.sekme = b.dataset.s; app.ciz(); } };
      kap.appendChild(sek);
      { const ak = sek.querySelector('.aktif'); if (ak.offsetLeft + ak.offsetWidth > sek.offsetLeft + sek.clientWidth) sek.scrollLeft = ak.offsetLeft - sek.offsetLeft - 12; } // dar ekranda seçili sekme görünsün
      const alan = u.el('<div></div>');
      kap.appendChild(alan);
      const giris = dr.sekme === 'botas' || dr.sekme === 'hizmet';
      if (giris) {
        // v44 (kullanıcı istedi): üstte yalnız çevirme simgesi; tablodaki Sm3 rakamları yerinde kWh olur, sütun eklenmez
        const bs = u.el(`<div class="tg-ust-birim">${dr.kwh ? `<span class="kucuk soluk">Sm3 fiyatı ÷ ${u.fmt(GT.birim.KATSAYI, 2)}${app.salt ? '' : ' · giriş Sm3 fiyatıyla yapılır'}</span>` : ''}${u.birimRozet(dr.kwh ? 'kwh' : 'fiyat')}<button type="button" class="cevir-btn" data-cevir title="${dr.kwh ? 'Rakamları yeniden Sm3 fiyatı olarak göster' : 'Tablodaki Sm3 fiyatlarını kWh fiyatına çevir (÷ 10,64)'}">${GT.birim.cevirSimge}${dr.kwh ? 'Sm3 göster' : 'kWh göster'}</button></div>`);
        bs.querySelector('[data-cevir]').onclick = () => { dr.kwh = !dr.kwh; app.ciz(); const b = document.querySelector('#icerik [data-cevir]'); if (b) b.focus({ preventScroll: true }); };
        alan.appendChild(bs);
      }
      const girisPaylas = (f) => () => GT.birim.ile(dr.kwh ? 'kwh' : 'sm3', f); // paylaşılan tablo ekrandaki birimdedir
      const paylas = dr.sekme === 'botas' ? girisPaylas(botasFiyat(alan, ay, dr)) : dr.sekme === 'gecmis' ? GT.tarife.fiyatSayfasi(alan, ay) : dr.sekme === 'bedel' ? GT.tarife.hizmetSayfasi(alan, ay) : dr.sekme === 'il' ? GT.tarife.ilSayfasi(alan, ay) : girisPaylas(hizmet(alan, ay, dr));
      // v42 (kullanıcı istedi): sağ üstte, ekranda görünenin tamamını paylaşan düğme
      if (paylas) bas.querySelector('.araclar').appendChild(GT.paylas.buton(paylas, 'Sayfayı paylaş'));
    },
  };

  GT.sayfalar.tufe = {
    ayBagli: true,
    ciz(kap, ay) {
      const app = GT.app;
      app.baslik(kap, 'TÜFE', `${u.ayAd(ay)} · TÜFE endeksleri ve hizmet bedeline uygulanan değişim (n-2 kuralı)`, [GT.kontrol.dugme(ay), { yazi: '📈 Fiyatlar →', tik: () => app.git('fiyatlar') }]);
      const alan = u.el('<div></div>');
      kap.appendChild(alan);
      tufe(alan, ay);
    },
  };
})();
