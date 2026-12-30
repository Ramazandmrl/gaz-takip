/* Gaz Takip Programı - Fiyatlar › "Tüm SKB · Excel" sekmesi (v51, kullanıcı istedi: "fiyatlar en sağda tüm şirketler uzun liste
   excele aktarılacak şekilde hazır tut, all SKB excel").
   Bütün şirketlerin 2005'ten bugüne sistem kullanım bedelleri tek uzun listede: her ay × her şirket × her kademe bir satır.
   Ay içinde bedel değiştiyse (ör. 16 Ekim 2017'de bugünkü kademelere geçiş) o ayın her parçası geçerlilik günleriyle ayrı satırdır.
   Ekranda yıllar kapalı gelir (en yeni yıl açık), Excel'e hepsi gider. Bedeller tarife-hizmet.js'teki kayıtlardan gelir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, T = GT.tarife, BR = GT.birim;
  const { ok, iki, veri, D, sakla, cip, grupHtml, cokCip, degistir, tablo, oran, oranTd, payOran, yokKutu, sayfaModeli } = T.ic;
  const TUR = { bugun: 'Bugünkü 6 kademe (EPDK)', kademe: 'Eski kademeli tarife', tek: 'Eski tek bedel (dolar cent\'i × kur)', sifir: 'Bedelsiz (dosyalarda 0 cent)' };
  const TURK = { bugun: 'Bugünkü kademeler', kademe: 'Eski kademeli', tek: 'Tek bedel', sifir: 'Bedelsiz' };
  const SUZ = [['bugun', 'Bugünkü 6 kademe', 'Ekim – Kasım 2017\'den beri (EPDK)'], ['kademe', 'Eski kademeli', '2012 – 2017, aralıklar şirkete göre'], ['tek', 'Tek bedel', '2005 – 2015, dolar cent\'i × kur; bedelsiz aylar dahil']];
  const gunSonu = (ay) => `${ay}-${iki(new Date(+ay.slice(0, 4), +ay.slice(5, 7), 0).getDate())}`;
  const gunOnce = (t) => u.isoTarih(new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10) - 1));
  const trTarih = (t) => `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}`;
  const turSuz = (t) => (t === 'sifir' ? 'tek' : t);

  /** Bir şirketin bütün dönemleri, eskiden yeniye: { t: başlangıç günü, tur, ar: aralıklar, v: bedeller, hesap, cent, kur } */
  function donemler(s) {
    const l = T.skbKayitlar(s).map((r) => ({ t: r.t, tur: r.ai === 0 ? 'bugun' : 'kademe', ar: r.ar, v: r.v, hesap: !!r.hesap }));
    const e = T.skbEski(s).map((x) => ({ t: x.ay + '-01', tur: 'tek', ar: ['Tek bedel'], v: [x.v], cent: x.cent, kur: x.kur }));
    const z = !e.length && s.eski && s.eski.sifir && l.length ? [{ t: s.eski.sifir + '-01', tur: 'sifir', ar: ['Tek bedel'], v: [0], cent: 0 }] : [];
    return z.concat(e, l).sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  }

  /** Uzun liste, en yeni ay üstte: { kod, sirket, dagitim, grup, ay, bas, bit, tur, kademe (tek bedelde null), aralik, v, onceki, degisim, cent, kur, hesap } */
  T.skbUzun = function () {
    if (!T.skbVar()) return [];
    const out = [];
    veri().skb.sirketler.forEach((s, sira) => {
      const d = donemler(s);
      if (!d.length) return;
      const onc = new Map(), sonAy = d[d.length - 1].t.slice(0, 7), grup = T.skbGrup(s), dagitim = (s.sirketler || []).join(', ');
      let i = 0;
      for (let ay = d[0].t.slice(0, 7); ay <= sonAy; ay = u.ayKaydir(ay, 1)) {
        const bas = ay + '-01', bit = gunSonu(ay);
        while (i + 1 < d.length && d[i + 1].t <= bas) i++;
        for (let k = i; k < d.length && d[k].t <= bit; k++) {
          const x = d[k], b = x.t > bas ? x.t : bas, e = k + 1 < d.length && d[k + 1].t <= bit ? gunOnce(d[k + 1].t) : bit;
          if (b > e) continue;
          x.v.forEach((v, j) => {
            if (!ok(v)) return;
            const aralik = x.tur === 'tek' || x.tur === 'sifir' ? 'Tek bedel' : T.aralikYazi(x.ar[j]), an = `${turSuz(x.tur)}|${j}|${aralik}`, o = onc.has(an) ? onc.get(an) : null;
            out.push({ sira, kod: s.kod, sirket: s.ad, dagitim, grup, ay, bas: b, bit: e, tur: x.tur, kademe: x.tur === 'tek' || x.tur === 'sifir' ? null : j + 1, aralik, v, onceki: o, degisim: oran(o, v), cent: ok(x.cent) ? x.cent : null, kur: ok(x.kur) ? x.kur : null, hesap: x.hesap });
            onc.set(an, v);
          });
        }
      }
    });
    // en yeni ay üstte (v43 kuralı); ay içinde şirket sırası, sonra dönemin başlangıcı ve kademe
    return out.sort((a, b) => (a.ay !== b.ay ? (a.ay < b.ay ? 1 : -1) : a.sira - b.sira || (a.bas < b.bas ? -1 : a.bas > b.bas ? 1 : 0) || (a.kademe || 0) - (b.kademe || 0)));
  };

  // ---------------------------------------------------------------------
  //  Excel: "All SKB" uzun liste + "Açıklama" (şirketlerin dönemleri ve kurallar)
  // ---------------------------------------------------------------------
  const kaynakYazi = (r) => (r.hesap ? 'TÜFE ile hesaplandı (n-2)' : r.tur === 'sifir' ? 'Fiyat dosyası (0 cent)' : 'Fiyat dosyası');
  function excelSayfalari(l, baslik) {
    const B = (b) => ({ h: 'right', b, c: '#d9d9d9' }), n6 = B('#,##0.000000'), n5 = B('#,##0.00000'), n4 = B('#,##0.0000'), yz = B('0.00%;[Red]-0.00%');
    const sut = ['Şirket kodu', 'Şirket', 'Dağıtım bölgesi', 'Grup', 'Yıl', 'Ay', 'Dönem', 'Başlangıç', 'Bitiş', 'Tarife', 'Kademe', 'Aralık (yıllık Sm3)', 'Bedel (TL/Sm3)', 'Bedel (TL/kWh)', 'Önceki bedel (TL/Sm3)', 'Değişim', "Dolar cent'i (cent/Sm3)", 'Dolar kuru', 'Kaynak'];
    const sayi = (v, st) => (ok(v) ? { v, st } : '');
    const satirlar = [[{ v: baslik, st: { k: true, p: 12 } }], [`TL/Sm3 · KDV ve ÖTV hariç · TL/kWh = TL/Sm3 ÷ ${u.fmt(BR.KATSAYI, 2)} · ${u.fmt(l.length, 0)} satır · ${new Date().toLocaleDateString('tr-TR')}`], sut]
      .concat(l.map((r) => [r.kod, r.sirket, r.dagitim, r.grup, +r.ay.slice(0, 4), +r.ay.slice(5, 7), r.ay, trTarih(r.bas), trTarih(r.bit), TUR[r.tur], r.kademe === null ? 'Tek bedel' : `${r.kademe}. Kademe`, r.aralik,
        sayi(r.v, n6), sayi(BR.kwh(r.v), n6), sayi(r.onceki, n6), sayi(r.degisim, yz), sayi(r.cent, n5), sayi(r.kur, n4), kaynakYazi(r)]));
    const all = { ad: 'All SKB', satirlar, baslikSatiri: 2, genislik: [11, 13, 18, 15, 7, 6, 9, 12, 12, 30, 11, 24, 15, 15, 15, 10, 14, 11, 26] };
    // şirketlerin dönemleri
    const sir = new Map();
    for (const r of l) {
      const z = sir.get(r.kod) || sir.set(r.kod, { r, t: new Map() }).get(r.kod), a = z.t.get(r.tur) || { ilk: r.ay, son: r.ay };
      if (r.ay < a.ilk) a.ilk = r.ay;
      if (r.ay > a.son) a.son = r.ay;
      z.t.set(r.tur, a);
    }
    const ac = [[{ v: 'Sistem kullanım bedelleri (SKB) · açıklama', st: { k: true, p: 12 } }], [], ['Şirket kodu', 'Şirket', 'Dağıtım bölgesi', 'Grup'].concat(['tek', 'sifir', 'kademe', 'bugun'].map((t) => TUR[t]))]
      .concat(Array.from(sir.values()).sort((a, b) => a.r.sira - b.r.sira).map(({ r, t }) => [r.kod, r.sirket, r.dagitim, r.grup].concat(['tek', 'sifir', 'kademe', 'bugun'].map((k) => (t.has(k) ? `${u.ayAd(t.get(k).ilk)} – ${u.ayAd(t.get(k).son)}` : '–')))))
      .concat([[], [{ v: 'Kurallar', st: { k: true } }],
        ['Bugünkü 6 kademe: EPDK kademeleri. Botaş dosyalarındaki ilk kademe (0 – 100.000 Sm3) 1. Kademe 0 – 10.000 ve 2. Kademe 10.001 – 100.000 olarak ayrılır, bedelleri aynıdır.'],
        ['Eski kademeli tarife: 2012 – 2017 arası şirkete göre 2 – 4 kademe; aralıklar şirketten şirkete farklıdır (Aralık sütunu).'],
        ["Eski tek bedel: dolar cent'i (cent/Sm3) × ayın dolar kuru. Denizli, Antalya ve Aydın'da dosyalarda bu dönem 0 cent."],
        ['Ay içinde bedel değiştiyse o ayın her parçası ayrı satırdır (Başlangıç – Bitiş).'],
        ['Fiyat dosyalarının son ayından sonra programda açılan aylar TÜFE ile hesaplanır: önceki ay × (1 + 2 ay önceki TÜFE), 6 hane (Kaynak sütunu).'],
        ['Kaynak: N:\\MUHASEBE\\MUHASEBE_GAZ\\GAZ\\AYLIK GAZ FİYATLARI (2005 – bugün). Daha eskisi ve Çorlu / Yalova için Ekim 2022 öncesi dosyalarda yok.']]);
    return [all, { ad: 'Açıklama', satirlar: ac, baslikSatiri: 2, filtre: false, genislik: [11, 13, 18, 15, 30, 30, 30, 30] }];
  }
  const excel = (l, ek) => {
    if (!l.length) { u.toast('Aktarılacak satır yok.', 'uyari'); return; }
    const ilk = l[l.length - 1].ay, son = l[0].ay, ad = `All_SKB_${ilk}_${son}${ek ? '_' + ek : ''}`;
    GT.xlsx.indir(ad, excelSayfalari(l, `Sistem kullanım bedelleri · ${ek ? 'seçilenler' : 'bütün şirketler'} · ${u.ayAd(ilk)} – ${u.ayAd(son)}`));
    u.toast(`📄 ${ad}.xlsx indirildi · ${u.fmt(l.length, 0)} satır`, 'ok');
  };

  // ---------------------------------------------------------------------
  //  Ekran
  // ---------------------------------------------------------------------
  const PAY_EN_COK = 600; // resim / tablo paylaşımında en çok satır; hepsi için Excel
  T.skbTumSayfasi = function (kap) {
    if (!T.skbVar()) { kap.appendChild(yokKutu()); return null; }
    const tum = T.skbUzun(), S = veri().skb.sirketler, idS = S.map((s) => s.id), adId = new Map(S.map((s) => [s.ad, s.id]));
    const yillar = Array.from(new Set(tum.map((r) => r.ay.slice(0, 4)))), ilk = tum.length ? tum[tum.length - 1].ay : '', son = tum.length ? tum[0].ay : '';
    const kart = u.el(`<div class="kart tg-kart tg skt"><div class="skt-bas"><div class="tg-bas-ad"><span class="tg-tur">Sistem kullanım bedelleri (SKB) · bütün şirketler</span><h3>Uzun liste · ${u.esc(u.ayAd(ilk))} – ${u.esc(u.ayAd(son))}</h3><span class="daktilo kucuk">KDV ve ÖTV hariç · her ay, her şirket, her kademe bir satır · en yeni ay üstte</span></div>
      <div class="skt-xl"><button type="button" class="btn ana" data-skx="hepsi" title="Bütün şirketler, 2005'ten bugüne bütün aylar; seçimlerden bağımsız">⬇ Excel'e aktar · All SKB</button><small>${S.length} şirket · ${u.fmt(tum.length, 0)} satır · hepsi</small></div></div>
      <div class="pn-secenek"></div><div class="skt-arac"></div><div class="tg-govde"></div>
      <div class="trend-not kucuk">Ay içinde bedel değiştiyse (ör. 16 Ekim 2017'de bugünkü kademelere geçiş) o ayın her parçası günleriyle ayrı satırdır. Eski kademeli tarifenin aralıkları şirkete göre farklıdır. Tek bedel: dolar cent'i × ayın dolar kuru. TÜFE ile hesaplanan aylar "TÜFE ile" diye yazar. Excel'de hepsi bir sayfada, süzgeçli.</div></div>`);
    kap.appendChild(kart);
    const acikMi = (y) => { const a = D().sktAcik || {}; return y in a ? a[y] : y === yillar[0]; };
    const sirket = () => { const l = (D().sktS || []).filter((x) => idS.includes(x)); return l.length ? l : idS; };
    const tur = () => { const l = (D().sktT || []).filter((x) => SUZ.some((z) => z[0] === x)); return l.length ? l : SUZ.map((z) => z[0]); };
    const suzulmus = () => { const s = sirket(), t = tur(); return tum.filter((r) => s.includes(adId.get(r.sirket)) && t.includes(turSuz(r.tur))); };
    let gorunen = [];
    const ciz = () => {
      const sl = sirket(), tl = tur(), hepsiS = sl.length === idS.length, hepsiT = tl.length === SUZ.length, l = suzulmus(), bas = BR.bas(6);
      kart.querySelector('.pn-secenek').innerHTML = grupHtml('Şirket', cip('skth', '*', 'Hepsi', hepsiS) + '<span class="tg-ara" aria-hidden="true"></span>' + S.map((s) => cokCip('skts', s.id, s.ad, sl.includes(s.id), hepsiS, `${s.kod}${(s.sirketler || []).length > 1 ? ' · ' + s.sirketler.join(', ') : ''}`)).join(''))
        + grupHtml('Tarife', cip('sktth', '*', 'Hepsi', hepsiT) + '<span class="tg-ara" aria-hidden="true"></span>' + SUZ.map(([k, y, ip]) => cokCip('sktt', k, y, tl.includes(k), hepsiT, ip)).join(''))
        + `<div class="pn-grup"><span class="et">Birim</span>${BR.dugme()}</div>`;
      const yl = yillar.filter((y) => l.some((r) => r.ay.startsWith(y))), acik = yl.filter(acikMi);
      gorunen = l.filter((r) => acik.includes(r.ay.slice(0, 4)));
      kart.querySelector('.skt-arac').innerHTML = `<span class="tg-agac-arac"><button type="button" data-sktac="1">＋ Bütün yılları aç</button><button type="button" data-sktac="">− Kapat</button></span><span class="skt-say">${u.fmt(l.length, 0)} satır${hepsiS && hepsiT ? '' : ' seçili'} · ${u.fmt(gorunen.length, 0)} satır açık</span>${hepsiS && hepsiT ? '' : `<button type="button" class="btn" data-skx="secili" title="Yalnız seçili şirketler ve tarifeler">⬇ Yalnız seçilenleri Excel'e</button>`}`;
      // tablo: yıl satırı (+ / −), açık yılda ay ve şirket hücreleri birleşik (rowspan)
      const govde = [];
      for (const y of yl) {
        const ys = l.filter((r) => r.ay.startsWith(y)), ac = acik.includes(y);
        govde.push(`<tr class="yil"><th colspan="6"><button type="button" class="agac-ac" data-sktyil="${y}" aria-expanded="${ac}" title="${y}: ${ac ? 'kapat' : 'aç'}">${ac ? '−' : '+'}</button>${y}<small>${u.fmt(ys.length, 0)} satır · ${Array.from(new Set(ys.map((r) => TURK[r.tur]))).join(', ')}</small></th></tr>`);
        if (!ac) continue;
        const aylar = Array.from(new Set(ys.map((r) => r.ay)));
        for (const a of aylar) {
          const as = ys.filter((r) => r.ay === a), gr = [];
          for (const r of as) { const k = r.sirket + '|' + r.bas, z = gr[gr.length - 1]; if (z && z.k === k) z.l.push(r); else gr.push({ k, l: [r] }); }
          gr.forEach((g, gi) => g.l.forEach((r, ri) => {
            const tam = r.bas.slice(8) === '01' && r.bit === gunSonu(r.ay), alt = `${r.kod} · ${TURK[r.tur]}${tam ? '' : ` · ${trTarih(r.bas).slice(0, 5)} – ${trTarih(r.bit).slice(0, 5)}`}${r.hesap ? ' · TÜFE ile' : ''}`;
            const v = BR.al(r.v), o = r.onceki === null ? null : BR.al(r.onceki), dg = r.degisim !== null && Math.abs(r.degisim) >= 5e-7;
            govde.push(`<tr class="${!gi && !ri ? 'ay1' : !ri ? 'sir1' : ''}">${!gi && !ri ? `<th class="ayad" rowspan="${as.length}">${u.esc(u.ayAd(a))}</th>` : ''}${!ri ? `<th class="sr" rowspan="${g.l.length}">${u.esc(r.sirket)}<small>${u.esc(alt)}</small></th>` : ''}<td class="kd">${r.kademe === null ? '<span class="bos">tek bedel</span>' : r.kademe + '.'}</td><td class="sol ar">${u.esc(r.aralik)}</td><td class="${dg || o === null ? 'dgs' : 'ayn'}">${u.fmt(v, bas)}${BR.altHtml(r.v)}</td>${dg ? oranTd(r.degisim) : `<td class="or"><span class="bos">${o === null ? 'ilk' : '='}</span></td>`}</tr>`);
          }));
        }
      }
      kart.querySelector('.tg-govde').innerHTML = l.length ? tablo('skt-tablo', `<tr><th>Dönem</th><th>Şirket</th><th>Kademe</th><th class="sol">Aralık<small class="duz">yıllık tüketim, Sm3</small></th><th>Bedel<small>${u.esc(BR.ad())}</small></th><th>Değişim<small>önceki aya göre</small></th></tr>`, govde.join('')) : '<div class="grafik-bos">Seçime uyan satır yok.</div>';
    };
    kart.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset;
      if (v.skx !== undefined) { excel(v.skx === 'hepsi' ? tum : suzulmus(), v.skx === 'hepsi' ? '' : 'secilen'); return; }
      if (v.birim !== undefined) BR.sec(v.birim);
      else if (v.sktyil !== undefined) sakla({ sktAcik: Object.assign({}, D().sktAcik, { [v.sktyil]: !acikMi(v.sktyil) }) });
      else if (v.sktac !== undefined) sakla({ sktAcik: Object.fromEntries(yillar.map((y) => [y, !!v.sktac])) });
      else if (v.skth !== undefined) sakla({ sktS: [] });
      else if (v.skts !== undefined) { const l = degistir(sirket(), v.skts, idS); sakla({ sktS: l.length === idS.length ? [] : l }); }
      else if (v.sktth !== undefined) sakla({ sktT: [] });
      else if (v.sktt !== undefined) { const all = SUZ.map((z) => z[0]), l = degistir(tur(), v.sktt, all); sakla({ sktT: l.length === all.length ? [] : l }); }
      else return;
      const sec = Object.keys(v).map((k) => `[data-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${CSS.escape(v[k])}"]`)[0];
      ciz();
      const z = sec && kart.querySelector(sec);
      if (z) z.focus({ preventScroll: true });
    });
    kart.addEventListener('dblclick', (e) => { const b = e.target.closest('[data-skts]'); if (b) { sakla({ sktS: [b.dataset.skts] }); ciz(); } });
    ciz();
    // Sayfayı paylaş: açık yıllar (en çok PAY_EN_COK satır); hepsi için Excel
    return () => {
      const l = gorunen.slice(0, PAY_EN_COK), bas = BR.bas(6);
      const t = { ad: 'Sistem kullanım bedelleri', gor: 'Uzun liste', donem: l.length ? `${u.ayAd(l[l.length - 1].ay)} – ${u.ayAd(l[0].ay)}` : '', payNot: gorunen.length > PAY_EN_COK ? `İlk ${PAY_EN_COK} satır; hepsi için "Excel'e aktar · All SKB".` : '',
        bolumler: [{ kolonlar: [{ ad: 'Dönem' }, { ad: 'Şirket', sol: true }, { ad: 'Tarife', sol: true }, { ad: 'Kademe' }, { ad: 'Aralık', alt: 'yıllık Sm3', sol: true }, { ad: 'Bedel', alt: BR.tek() }, { ad: 'Değişim' }],
          satirlar: l.map((r) => ({ tip: '', h: [u.ayAd(r.ay), { y: r.sirket, kalin: true }, TURK[r.tur], r.kademe === null ? 'Tek' : `${r.kademe}.`, r.aralik, { y: u.fmt(BR.al(r.v), bas), y2: BR.altYazi(r.v) }, payOran(r.degisim)] })) }] };
      return sayfaModeli({ tur: 'Sistem kullanım bedeli (SKB)', secim: 'Bütün şirketler · uzun liste', alt: `${BR.ad()} · KDV ve ÖTV hariç`, ozellik: [['Satır', u.fmt(l.length, 0)]], dosya: 'sistem-kullanim-bedelleri-uzun-liste' }, [t]);
    };
  };
})();
