/* LNG / CNG alışları
   Üst yarı: ay şeridi (yan yana aylar) + seçili ayın özeti: toplam Sm3 / tutar / ödeme, kademe x şirket tablosu, tedarikçi ödeme özeti (kırmızı)
   Alt yarı: tüm şirketler alt alta (renkli bant + ara toplam) lokasyon x kategori Sm3 girişi; ayrıca tüm aylar listesi
   Birim fiyat = Botaş fiyatı + ÖTV + hizmet bedeli (TÜFE ile güncellenir) */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;

  function durum() {
    const d = (GT.app.durum.cng = GT.app.durum.cng || {});
    if (!d.konu) d.konu = 'Dönem Ft';
    if (d.sirket === undefined) d.sirket = '';
    if (d.ted === undefined) d.ted = '';
    if (d.dolu === undefined) d.dolu = false;
    if (d.ara === undefined) d.ara = true;
    return d;
  }
  const katlar = () => GT.S.ana.cngKategorileri || [];
  /** Şirket sırası: Tanımlar'daki sıra, tanımsızlar sonda */
  function sirketSira() {
    const m = new Map();
    GT.h.sirketler().forEach((s, i) => m.set(s.ad, i));
    return (ad) => (m.has(ad) ? m.get(ad) : 999);
  }
  const lokSirketleri = () => { const sira = sirketSira(); return Array.from(new Set((GT.S.ana.lokasyonlar || []).map((l) => l.sirket).filter(Boolean))).sort((a, b) => sira(a) - sira(b) || u.karsilastir(a, b)); };

  function satirlar(ay, dr) {
    const sira = sirketSira();
    const liste = GT.app.cngSatirlari(ay, dr.konu).filter((r) => {
      const l = GT.h.lokasyon(r.lok);
      if (dr.sirket && l.sirket !== dr.sirket) return false;
      if (dr.ted && l.ted !== dr.ted) return false;
      if (dr.dolu && (r._yer || !katlar().some((k) => r.m && r.m[k]))) return false;
      return true;
    });
    // şirket sırasına göre (sabit sıralama: aynı şirket içinde tanım sırası korunur)
    const idx = new Map(liste.map((r, i) => [r, i]));
    liste.sort((a, b) => { const la = GT.h.lokasyon(a.lok), lb = GT.h.lokasyon(b.lok); return sira(la.sirket) - sira(lb.sirket) || u.karsilastir(la.sirket, lb.sirket) || idx.get(a) - idx.get(b); });
    if (!dr.ara || dr.sirket) return liste;
    // şirket ara toplam satırları
    const sonuc = [];
    let onceki = null, grup = [];
    const kapat = () => { if (onceki !== null && grup.length) sonuc.push({ _ara: true, sirket: onceki, satirlar: grup }); };
    for (const r of liste) {
      const s = GT.h.lokasyon(r.lok).sirket || '';
      if (s !== onceki) { kapat(); onceki = s; grup = []; }
      grup.push(r); sonuc.push(r);
    }
    kapat();
    return sonuc;
  }

  function excel(ay) {
    const h = GT.h, rows = h.cngAy(ay).filter((r) => r.T || r.U);
    const sut = [
      { b: 'Şirket', f: (r) => r.lok.sirket }, { b: 'Tedarikçi', f: (r) => r.lok.ted }, { b: 'Lokasyon', f: (r) => r.lok.lokasyon, w: 18 }, { b: 'Gaz', f: (r) => r.row.gaz || r.lok.gaz }, { b: 'Konu', f: (r) => r.row.konu },
    ].concat(katlar().map((k) => ({ b: u.amac(k).ad, f: (r) => r.miktar[k], tip: 'num' })))
      .concat([{ b: 'Toplam Sm3', k: 'T', tip: 'num' }, { b: 'Hizmet b.f.', k: 'hizmet', tip: 'num4' }, { b: 'Tutar', k: 'U', tip: 'num' }, { b: 'KDV dahil', k: 'V', tip: 'num' }, { b: 'Hizmet bedeli', k: 'X', tip: 'num' }, { b: 'Gaz bedeli', k: 'W', tip: 'num' }, { b: 'Fiyat farkı (+)', k: 'Y', tip: 'num' }, { b: 'Fiyat farkı (−)', k: 'Z', tip: 'num' }]);
    GT.xlsx.indir(`LNG-CNG_${ay}`, [GT.xlsx.tablo('LNG-CNG', sut, rows, { toplam: true, ust: [[`LNG / CNG alışları – ${u.ayAd(ay)}`]] })]);
  }

  // =============== ÜST: özet ===============
  function ozetBolumu(kap, ay) {
    const h = GT.h, app = GT.app;
    const ayToplam = (a) => h.odemeCng(a).toplam.toplam;
    kap.appendChild(GT.ozet.aySeridi(GT.store.aylar(), ay, (a) => app.ayDegistir(a), (a) => { const t = ayToplam(a); return { yazi: t ? u.fmtKisa(t) : '–', ipucu: t ? u.fmt(t, 0) + ' TL ödenecek' : 'LNG/CNG alışı yok' }; }));

    ozetGovde(kap, ay);
  }
  /** Ayın özeti: toplamlar, tedarikçi ödemeleri, kullanım amacı × şirket (TÜFE sayfasındaki pencerede de açılır; js/tufe-pencere.js) */
  function ozetGovde(kap, ay) {
    const h = GT.h, rows = h.cngAy(ay);
    const donem = rows.filter((r) => !r.revize), rev = rows.filter((r) => r.revize);
    const oc = h.odemeCng(ay);
    const sm3 = u.sum(donem, (r) => r.T);
    const onc = h.odemeCng(u.ayKaydir(ay, -1)).toplam.toplam;
    const degisim = onc ? oc.toplam.toplam / onc - 1 : null;
    const tl0 = (v) => (u.tel() ? u.fmtMn(v) : u.fmt(v, 0)); // v37: telefonda milyon TL
    kap.appendChild(u.el(`<div class="kartlar cng-kpi">
      <div class="ozet-kart vurgu-kirmizi"><div class="et">Toplam ödeme ${u.tlEk()} (KDV dahil)</div><div class="deger">${tl0(oc.toplam.toplam)}</div>
        <div class="alt">${degisim === null ? '' : `${degisim >= 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(degisim), 1)} önceki aya göre`}</div></div>
      <div class="ozet-kart"><div class="et">Dönem tutarı ${u.tlEk()} (KDV dahil)</div><div class="deger">${tl0(oc.toplam.donem)}</div><div class="satir"><span>KDV hariç</span><b>${tl0(u.sum(donem, (r) => r.U))}</b></div></div>
      <div class="ozet-kart"><div class="et">Fiyat farkı ${u.tlEk()} (revize, KDV dahil)</div><div class="deger ${u.sinifSayi(oc.toplam.revize)}">${tl0(oc.toplam.revize)}</div><div class="satir"><span>Revize satırı</span><b>${rev.filter((r) => r.U).length}</b></div></div>
      <div class="ozet-kart mavi"><div class="et">Toplam alış</div><div class="deger">${u.fmt(sm3, 0)} <small>Sm3</small></div><div class="satir"><span>Ort. birim (KDV hariç)</span><b>${sm3 ? u.fmt(u.sum(donem, (r) => r.U) / sm3, 4) : '—'}</b></div></div>
    </div>`));

    // kademe x şirket
    const sirketler = Array.from(new Set(rows.map((r) => r.lok.sirket || ''))).sort((a, b) => sirketSira()(a) - sirketSira()(b) || u.karsilastir(a, b));
    const grupOf = (ad) => (GT.h.sirketler().find((s) => s.ad === ad) || {}).grup || '';
    const deger = (s, k) => u.sum(donem.filter((r) => (r.lok.sirket || '') === s), (r) => r.miktar[k]);
    const kats = katlar().filter((k) => donem.some((r) => r.miktar[k]));
    const satir = (ad, f, sinif, d, tl) => {
      const yaz = (v) => (tl && u.tel() ? u.fmtMn(v) : u.fmt(v, d)); // v37: TL satırları telefonda milyon
      const vals = sirketler.map(f);
      return `<tr class="${sinif || ''}"><td class="sabit">${u.esc(ad)}</td>${vals.map((v, i) => `<td class="sag renkli ${i > 0 && grupOf(sirketler[i]) !== grupOf(sirketler[i - 1]) ? 'ayrac' : ''} ${v < -0.0049 ? 'neg' : ''}" style="--renk:${u.sirketRenk(sirketler[i])}" data-v="${v}">${v ? yaz(v) : ''}</td>`).join('')}<td class="sag ayrac" data-v="${u.sum(vals)}"><b>${yaz(u.sum(vals))}</b></td></tr>`;
    };
    let t = `<table class="grid ro kademe-tablo"><thead><tr><th class="sabit">Kullanım amacı (Sm3)</th>${sirketler.map((s, i) => `<th class="sag renkli ${i > 0 && grupOf(s) !== grupOf(sirketler[i - 1]) ? 'ayrac' : ''}" style="--renk:${u.sirketRenk(s)}">${u.esc(s || '—')}</th>`).join('')}<th class="sag ayrac">Toplam</th></tr></thead><tbody>`;
    t += kats.map((k) => satir(u.amac(k).ad, (s) => deger(s, k), '', 0)).join('');
    if (!kats.length) t += `<tr><td colspan="${sirketler.length + 2}" class="bos">Bu ay LNG/CNG alışı yok</td></tr>`;
    t += '</tbody><tfoot>';
    t += satir('Toplam Sm3', (s) => u.sum(donem.filter((r) => (r.lok.sirket || '') === s), (r) => r.T), '', 0);
    t += satir(u.tlBaslik('Dönem tutarı (KDV dahil)'), (s) => u.sum(donem.filter((r) => (r.lok.sirket || '') === s), (r) => r.V), '', 0, true);
    t += satir(u.tlBaslik('Fiyat farkı (KDV dahil)'), (s) => u.sum(rev.filter((r) => (r.lok.sirket || '') === s), (r) => r.V), '', 0, true);
    t += satir(u.tlBaslik('Ödenecek toplam'), (s) => u.sum(rows.filter((r) => (r.lok.sirket || '') === s), (r) => r.V), 'ara-toplam', 0, true);
    t += '</tfoot></table>';
    // önce tedarikçi bazında kırmızı ödeme özeti, altında kademe × şirket (ikisi de geniş tablo: alt alta)
    kap.appendChild(GT.ozet.kutu(ay, 'cng', { vurgu: true }));
    kap.appendChild(u.el(`<div class="kart"><h3>🏢 Kullanım amacı × şirket <span class="soluk kucuk">${u.ayAd(ay)} dönem alışları · Sm3</span></h3>${GT.grid.sar(t)}</div>`));
  }

  // =============== ALT: tüm veri ===============
  function tumAylar(kap, dr) {
    const h = GT.h;
    const aylar = GT.store.veriAylari().slice().reverse();
    const sira = sirketSira();
    const satir = [];
    for (const a of aylar) {
      const m = new Map();
      for (const r of h.cngAy(a)) {
        if (dr.sirket && r.lok.sirket !== dr.sirket) continue;
        if (dr.ted && r.lok.ted !== dr.ted) continue;
        const k = (r.lok.sirket || '') + '|' + (r.lok.ted || '');
        if (!m.has(k)) m.set(k, { ay: a, sirket: r.lok.sirket || '', ted: r.lok.ted || '', sm3: 0, donem: 0, revize: 0 });
        const x = m.get(k);
        if (r.revize) x.revize += r.V; else { x.sm3 += r.T; x.donem += r.V; }
      }
      Array.from(m.values()).sort((x, y) => sira(x.sirket) - sira(y.sirket) || u.karsilastir(x.sirket, y.sirket) || u.karsilastir(x.ted, y.ted)).forEach((x) => { x.toplam = x.donem + x.revize; if (x.sm3 || x.toplam) satir.push(x); });
    }
    kap.appendChild(u.el(`<div class="kart"><h3>🗓 Tüm aylar · şirket × tedarikçi <span class="soluk kucuk">salt okunur · ${aylar.length} ay</span></h3>${GT.grid.tabloHtml([
      { b: 'Ay', f: (r) => u.ayAd(r.ay) }, { b: 'Şirket', k: 'sirket', html: (r) => `<span class="renk-nokta" style="--renk:${u.sirketRenk(r.sirket)}"></span>${u.esc(r.sirket)}` }, { b: 'Tedarikçi', k: 'ted' },
      { b: 'Sm3', k: 'sm3', tip: 'num', d: 0 }, { b: 'Dönem (KDV dahil)', k: 'donem', tip: 'num', tl: true }, { b: 'Fiyat farkı', k: 'revize', tip: 'num', tl: true }, { b: 'Ödenecek toplam', k: 'toplam', tip: 'num', tl: true },
    ], satir, { satirSinif: (r) => (aylar.indexOf(r.ay) % 2 ? 'cizgili' : ''), bos: 'Kayıt yok' }).replace('class="grid-sar"', 'class="grid-sar uzun"')}</div>`));
  }

  function veriBolumu(kap, ay, dr) {
    const app = GT.app, h = GT.h;
    const revize = dr.konu === 'Revize';
    kap.appendChild(u.el(`<h3 class="bolum-bas">📋 Tüm şirketler · lokasyon verisi <span class="soluk kucuk">${u.ayAd(ay)}</span></h3>`));
    const sek = u.el('<div class="sekmeler"><button data-s="Dönem Ft">Dönem faturası</button><button data-s="Revize">Revize (önceki ay düzeltmesi)</button><button data-s="tum">Tüm aylar</button></div>');
    sek.querySelector(`[data-s="${dr.konu}"]`).classList.add('aktif');
    sek.onclick = (e) => { const b = e.target.closest('button'); if (b) { dr.konu = b.dataset.s; app.ciz(); } };
    kap.appendChild(sek);
    // şirket şeridi (renk anahtarı + filtre)
    const serit = GT.ozet.sirketSeridi(dr.sirket, (ad) => { dr.sirket = dr.sirket === ad ? '' : ad; app.ciz(); });
    const lokS = new Set(lokSirketleri());
    u.$$('.sirket-hap', serit).forEach((b) => { if (!lokS.has(b.dataset.s)) b.classList.add('soluk-hap'); });
    serit.insertBefore(u.el(`<button class="sirket-hap tumu ${dr.sirket ? '' : 'secili'}" data-s="">Tümü</button>`), serit.firstChild);
    serit.querySelector('.tumu').onclick = (e) => { e.stopPropagation(); dr.sirket = ''; app.ciz(); };
    kap.appendChild(serit);
    const tedler = Array.from(new Set((GT.S.ana.lokasyonlar || []).map((l) => l.ted).filter(Boolean))).sort(u.karsilastir);
    const ara = u.el(`<div class="cizgi-ara">
      <label>Tedarikçi <select name="ted">${u.secenekler(tedler, dr.ted, 'Tümü')}</select></label>
      ${dr.konu === 'tum' ? '' : `<label><input type="checkbox" name="dolu" ${dr.dolu ? 'checked' : ''}> Yalnız dolu satırlar</label>
      <label title="Excel'den çok satırlı blok yapıştırırken kapatın"><input type="checkbox" name="ara" ${dr.ara ? 'checked' : ''}> Şirket ara toplamları</label>
      <span class="kucuk soluk giris-ipucu">Excel'den lokasyon × kullanım amacı bloğu ilk hücreye yapıştırılabilir (yapıştırırken ara toplamları kapatın).</span>`}</div>`);
    ara.addEventListener('change', (e) => { const t = e.target; dr[t.name] = t.type === 'checkbox' ? t.checked : t.value; app.ciz(); });
    kap.appendChild(ara);
    if (dr.konu === 'tum') { tumAylar(kap, dr); return; }
    if (revize) kap.appendChild(u.el(`<div class="uyari-kutu mavi">Revize satırları ${u.ayAd(u.ayKaydir(ay, -1))} fiyatlarıyla hesaplanır. Konut 1. Kademe miktarı otomatik olarak diğer sütunların toplamının eksisi alınır. Fiyat farkı hizmet bedeli ve ÖTV hariç gaz bedeli farkıdır.</div>`));

    const sat = satirlar(ay, dr);
    const sut = [
      { b: 'Lokasyon', k: 'lokasyon', tip: 'roText', w: 150 },
      { b: 'Şirket', k: 'sirket', tip: 'roText' },
      { b: 'Tedarikçi', k: 'ted', tip: 'roText' },
    ].concat(katlar().map((k, i) => ({
      b: u.amac(k).ad, k: 'm:' + k, kat: k, tip: 'num', top: true, w: 100, ayrac: i === 0,
      duzen: (r) => !r._ara && !(revize && k === 'Konut' && r.otoKonut !== false),
      sinif: (r) => (revize && k === 'Konut' && r.otoKonut !== false && !r._ara ? 'oto' : ''),
    }))).concat([
      { b: 'Toplam Sm3', k: 'T', tip: 'ro', top: true, ayrac: true },
      { b: 'Hizmet b.f.', k: 'hizmet', tip: 'ro', d: 4 },
      { b: 'Tutar (KDV hariç)', k: 'U', tip: 'ro', top: true, tl: true, ipucu: (r) => { if (r._ara) return ''; const c = h.cngSatir(ay, r); return katlar().map((k) => `${u.amac(k).ad}: ${u.fmt(c.fiyat[k], 4)}`).join('\n'); }, isaret: (r) => typeof r.tutar === 'number' },
      { b: 'KDV dahil', k: 'V', tip: 'ro', top: true, tl: true },
    ]).concat(revize ? [{ b: 'Fiyat farkı (+)', k: 'Y', tip: 'ro', top: true, tl: true }, { b: 'Fiyat farkı (−)', k: 'Z', tip: 'ro', top: true, tl: true }] : [{ b: 'Hizmet bedeli', k: 'X', tip: 'ro', top: true, tl: true }, { b: 'Gaz bedeli', k: 'W', tip: 'ro', top: true, tl: true }])
      .concat([{ b: 'Elle tutar', k: 'tutar', tip: 'num', tl: true, aciklama: 'Doluysa hesaplanan tutarın yerine kullanılır', ayrac: true, duzen: (r) => !r._ara }])
      .concat(revize ? [] : [{ b: 'Elle Sm3 (hizmet)', k: 'sm3', tip: 'num', aciklama: 'Hizmet bedeline esas Sm3, sütunların toplamından farklıysa girin', duzen: (r) => !r._ara }]);
    const tekDeger = (r, s) => {
      const l = h.lokasyon(r.lok);
      if (s.k === 'lokasyon') return l.lokasyon;
      if (s.k === 'sirket') return l.sirket;
      if (s.k === 'ted') return l.ted;
      if (s.k === 'tutar') return typeof r.tutar === 'number' ? r.tutar : null;
      if (s.k === 'sm3') return typeof r.sm3 === 'number' ? r.sm3 : null;
      if (s.kat) {
        if (revize && s.kat === 'Konut' && r.otoKonut !== false) return r._yer ? null : h.cngSatir(ay, r).miktar.Konut;
        return r.m && typeof r.m[s.kat] === 'number' ? r.m[s.kat] : null;
      }
      if (r._yer) return null;
      return h.cngSatir(ay, r)[s.k];
    };
    const g = u.el('<div></div>');
    kap.appendChild(g);
    GT.grid.ciz(g, {
      sutunlar: sut, satirlar: sat, altToplam: true, bos: 'Bu filtrede lokasyon yok',
      toplamaDahil: (r) => !r._ara,
      satirSinif: (r) => (r._ara ? 'ara-toplam' : ''),
      satirRenk: (r) => u.sirketRenk(r._ara ? r.sirket : h.lokasyon(r.lok).sirket),
      al(r, s) {
        if (r._ara) {
          if (s.k === 'lokasyon') return `${r.sirket || '—'} toplamı`;
          if (s.k === 'sirket' || s.k === 'ted') return '';
          if (s.k === 'hizmet') return null;
          if (s.tip === 'num' || s.tip === 'ro') { const v = u.sum(r.satirlar, (x) => tekDeger(x, s)); return v || null; }
          return '';
        }
        return tekDeger(r, s);
      },
      yaz(r, s, v) {
        GT.app.cngYaz(ay, r);
        if (s.k === 'tutar' || s.k === 'sm3') { if (v === null) delete r[s.k]; else r[s.k] = v; return; }
        if (v === null) delete r.m[s.kat]; else r.m[s.kat] = v;
      },
      degisti: () => GT.store.donemDegisti(ay),
    });
  }

  GT.cngOzet = ozetGovde;
  GT.sayfalar.cng = {
    ayBagli: true,
    ciz(kap, ay) {
      const app = GT.app, h = GT.h, dr = durum();
      app.baslik(kap, 'LNG / CNG alışları', `${u.ayAd(ay)} · birim fiyat = Botaş fiyatı + ÖTV + hizmet bedeli`, [
        GT.kontrol.dugme(ay),
        { duzen: true, yk: GT.yetki.gor('lokasyonlar') ? 'lokasyonlar.e' : 'ayar.e', yazi: '＋ Lokasyon', tik: () => GT.kabuk.ayarAc('lokasyonlar') },
        { yazi: '⬇ Excel', tik: () => excel(ay) },
      ]);
      kap.appendChild(GT.endeks.serit(ay)); // v46: hizmet bedeline uygulanan TÜFE
      const ust = u.el('<section class="yari ust-yari"></section>'), alt = u.el('<section class="yari alt-yari"></section>');
      kap.append(...(GT.kabuk.bolum() === 'veri' ? [alt, ust] : [ust, alt])); // v76: Veri sekmesinden açılınca miktar tablosu üstte
      ozetBolumu(ust, ay);
      veriBolumu(alt, ay, dr);
    },
  };
})();
