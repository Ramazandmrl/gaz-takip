/* Gaz Takip Programı - Ödemeler sayfasındaki "aylara / yıllara göre" ödeme kartları
   Ana sayfada yalnız seçili ayın şirket / tedarikçi bazında tabloları var; aylar ve yıllar ayrıntısı burada (kullanıcı istedi).
   - Botaş ödemeleri: dağıtım şirketi seçimi (Tümü, şirket grupları, il bazında şirketler); "Aylar" (aylar alt alta,
     gruplar / seçili şirketler + 18 / 25 ayrımı) ya da "Yıllar yan yana"
   - LNG/CNG ödemeleri: tedarikçi seçimi; "Aylar" (tedarikçiler sütunda, en çok ödenen solda) ya da "Yıllar yan yana"
   Rakama tıklamak sayfanın ayını değiştirmez. Seçimler localStorage'da (gt.panelBotasSec / Mod, gt.panelCngTed / Mod). */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;

  const tl = (v) => u.fmt(v, 0);
  const iki = (m) => String(m).padStart(2, '0');
  const ayYil = (a) => `${u.AYLAR[+a.slice(5) - 1].slice(0, 3)} ${a.slice(2, 4)}`;
  /** Rakamın üstündeki küçük ▲▼ (önceki değere göre); değişmediyse boş */
  const dgUst = (v, o) => {
    if (!o || typeof v !== 'number' || typeof o !== 'number') return '';
    const f = v / o - 1;
    if (Math.abs(f) < 5e-4) return '';
    return `<span class="dg ${f > 0 ? 'artis' : 'azalis'}">${f > 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(f), 1)}</span>`;
  };
  /** Taksit kolonu başlığı: "18 Ara · %70" (yıl görünümünde "%70 · 18'i") */
  const taksitBaslik = (x, yil) => (yil ? `%${Math.round(x.oran * 100)} · ${x.gun}'i` : `${x.tarih.getDate()} ${u.AYLAR[x.tarih.getMonth()].slice(0, 3)} · %${Math.round(x.oran * 100)}`);
  const listeOku = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.map(String) : []; } catch (e) { return []; } };
  const listeYaz = (k, l) => localStorage.setItem(k, JSON.stringify(l));
  /** Çoklu seçim düğmeleri: "Tümü" + öğeler (sec boşsa Tümü). ogeler: [{ id, ad }]; onEk: Tümü'nün hemen ardına eklenen düğmeler (ör. şirket grupları) */
  const cipSatiri = (et, ogeler, sec, onEk) => `<div class="kademe-sec ted-sec odeme-sec" role="group" aria-label="${u.esc(et)} seçimi"><span class="et">${u.esc(et)}</span>`
    + `<button type="button" class="kd-cip hepsi ${sec.length ? '' : 'aktif'}" data-c="" aria-pressed="${!sec.length}">Tümü</button>${onEk || ''}`
    + ogeler.map((o) => { const a = sec.includes(o.id); return `<button type="button" class="kd-cip ${a ? 'aktif' : ''}" data-c="${u.esc(o.id)}" aria-pressed="${a}">${u.esc(o.ad)}</button>`; }).join('') + '</div>';
  /** Düğmeye basınca yeni seçim: Tümü → boş; Tümü açıkken bir öğe → yalnız o; değilse aç / kapa (hepsi kapanırsa Tümü) */
  const secimDegis = (sec, id) => (!id ? [] : !sec.length ? [id] : sec.includes(id) ? sec.filter((x) => x !== id) : sec.concat(id));

  // ---- kartlar: üstte seçim düğmeleri ve "Aylar" / "Yıllar yan yana"; rakama tıklamak ayı değiştirmez ----
  const var0 = (v) => Math.abs(v) > 0.005;
  const tlv = (v) => (var0(v) ? tl(v) : '<span class="bos">–</span>');
  const modSec = '<span class="seg mod-sec" role="group" aria-label="Görünüm"><button type="button" data-cm="ay" title="Aylar alt alta, en yakın ay üstte">Aylar</button><button type="button" data-cm="yil" title="Aynı aylar, yıllar yan yana">Yıllar yan yana</button></span>';
  const modIsaretle = (k, mod) => u.$$('[data-cm]', k).forEach((b) => { b.classList.toggle('aktif', b.dataset.cm === mod); b.setAttribute('aria-pressed', b.dataset.cm === mod); });
  /** Yıllar yan yana: aylar satırda (Aralık üstte), yıllar sütunda (en yeni solda); f(ay) o ayın değeri */
  function yilMatrisi(gAylar, yillar, f) {
    const satir = [];
    for (let m = 12; m >= 1; m--) {
      const v = yillar.map((y) => { const a = `${y}-${iki(m)}`; return gAylar.includes(a) ? f(a) : null; });
      if (v.some((x) => x !== null)) satir.push({ m, v });
    }
    const top = yillar.map((y, i) => { const l = satir.map((s) => s.v[i]).filter((x) => x !== null); return l.length ? { v: u.sum(l), n: l.length } : null; });
    return { satir, top };
  }
  /** Yıllar yan yana tablosu; ▲▼ bir önceki yılın aynı ayına göre, seçili ay kırmızı */
  const matrisTablo = (et, yillar, mx, ay, yil) => {
    const govde = mx.satir.map((r) => `<tr><th>${u.AYLAR[r.m - 1]}</th>` + r.v.map((v, i) => {
      if (v === null) return '<td class="bos">–</td>';
      const sec = !yil && `${yillar[i]}-${iki(r.m)}` === ay;
      return `<td class="${sec ? 'kaynak' : ''}"${sec ? ' title="Seçili ay"' : ''}>${dgUst(v, r.v[i + 1])}${tl(v)}</td>`;
    }).join('') + '</tr>').join('');
    return `<div class="tablo-kap"><table class="tufe-tablo kademe-tablo odeme-tablo yil-matris ay-odeme" style="--n:${yillar.length}"><thead><tr><th>${et}</th>${yillar.map((y) => `<th>${y}</th>`).join('')}</tr></thead>
      <tbody>${govde}</tbody><tfoot><tr><th>Yıl toplamı</th>${mx.top.map((t) => (t ? `<td>${tl(t.v)}<small>${t.n} ay</small></td>` : '<td>–</td>')).join('')}</tr></tfoot></table></div>`;
  };
  /** Yıllar yan yana tablosunun paylaşım bölümü */
  const matrisBolum = (baslik, yillar, mx, ay, yil) => ({
    baslik,
    kolonlar: [{ ad: 'Ay' }].concat(yillar.map((y) => ({ ad: y }))),
    satirlar: mx.satir.map((r) => ({ h: [u.AYLAR[r.m - 1]].concat(r.v.map((v, i) => (v === null ? { y: '–', soluk: true } : Object.assign({ y: tl(v), vurgu: !yil && `${yillar[i]}-${iki(r.m)}` === ay }, GT.paylas.degisim(v, r.v[i + 1]))))) }))
      .concat([{ tip: 'toplam', h: ['Yıl toplamı'].concat(mx.top.map((t) => (t ? tl(t.v) : '–'))) }]),
  });
  const taksitAd = (x) => `${x.gun}'i · %${Math.round(x.oran * 100)}`;

  /** Botaş ödemeleri, LNG/CNG ödemeleri gibi. Üstte dağıtım şirketi seçimi (Tümü, şirket grupları, il bazında şirketler) ve "Aylar" / "Yıllar yan yana":
      - Aylar: aylar alt alta (en yakın ay üstte; yıl başlıkları, birden çok yılda yıl ara toplamları); sütunlarda Tümü'de şirket grupları,
        seçimde seçili şirketler; toplam ve 18 / 25 (%70 / %30) ayrımı
      - Yıllar yan yana: aylar × yıllar (seçili şirketlerin toplamı, en yeni yıl solda)
      Seçili ayda bütün seçili şirketlerin o taksiti ödendiyse ✔. Tutarlar KDV dahil (dönem faturası + fiyat farkı). */
  const BOTAS_MOD = 'gt.panelBotasMod', BOTAS_SEC = 'gt.panelBotasSec';
  function botasKart(ay, yil, aylar) {
    const h = GT.h;
    const veri = GT.store.veriAylari();
    let mod = localStorage.getItem(BOTAS_MOD) === 'yil' ? 'yil' : 'ay';
    const gAylar = (yil ? aylar : veri).slice().reverse(); // en yakın ay başta
    const ilk = gAylar[gAylar.length - 1], son = gAylar[0];
    const tk = son ? h.taksitler(son) : [];
    const gruplar = son ? h.odemeBotas(son).gruplar.map((g) => ({ ad: GT.ozet.grupAdi(g), sirketler: g.satirlar.map((s) => s.sirket) })) : [];
    const tumS = gruplar.flatMap((g) => g.sirketler);
    let secS = listeOku(BOTAS_SEC).filter((s) => tumS.includes(s));
    const yillar = Array.from(new Set(gAylar.map((a) => a.slice(0, 4))));
    const bellek = new Map();
    /** ayın şirket bazında ödemesi (J) ve taksitlere dağılımı */
    const AV = (a) => {
      if (!bellek.has(a)) {
        const m = new Map();
        for (const s of h.odemeBotas(a).satirlar) {
          const x = m.get(s.sirket) || { J: 0, t: tk.map(() => 0) };
          x.J += s.J;
          (s.Jtk || []).forEach((v, i) => { if (i < tk.length) x.t[i] += v; });
          m.set(s.sirket, x);
        }
        bellek.set(a, m);
      }
      return bellek.get(a);
    };
    const deger = (a, l) => { const m = AV(a); return u.sum(l, (s) => (m.get(s) ? m.get(s).J : 0)); };
    const taksit = (a, l, i) => { const m = AV(a); return u.sum(l, (s) => (m.get(s) ? m.get(s).t[i] : 0)); };
    const secili = () => (secS.length ? tumS.filter((s) => secS.includes(s)) : tumS);
    /** sütunlar: Tümü'de şirket grupları, seçimde seçili şirketler */
    const kolonlar = () => (secS.length ? secili().map((s) => ({ ad: s, l: [s] })) : gruplar.map((g) => ({ ad: g.ad, l: g.sirketler })));
    const grupSecili = (g) => secS.length === g.sirketler.length && g.sirketler.every((s) => secS.includes(s));
    /** seçili ayda, bu taksitte tutarı olan bütün seçili şirketler ödendi mi */
    const odendi = (l, i) => !yil && l.every((s) => { const x = AV(ay).get(s); return !x || !var0(x.t[i]) || !!(h.odemeDurum(ay, h.odemeAnahtar('botas', s, i)) || {}).odendi; });

    /** Aylar: satırlar (yıl başlığı, ay, yıl ara toplamı) ve genel toplam */
    function satirlar(kol, ss) {
      const bos = () => ({ k: kol.map(() => 0), top: 0, t: tk.map(() => 0) });
      const ekle = (x, v) => { v.k.forEach((z, i) => { x.k[i] += z; }); x.top += v.top; v.t.forEach((z, i) => { x.t[i] += z; }); };
      const l = [], genel = bos();
      for (const y of yillar) {
        const ya = gAylar.filter((a) => a.slice(0, 4) === y);
        const ara = bos();
        l.push({ tip: 'yil', y });
        for (const a of ya) {
          const v = { k: kol.map((c) => deger(a, c.l)), top: deger(a, ss), t: tk.map((_, i) => taksit(a, ss, i)) };
          const p = u.ayKaydir(a, -1);
          l.push({ tip: 'ay', a, v, onc: veri.includes(p) ? deger(p, ss) : null });
          ekle(ara, v); ekle(genel, v);
        }
        if (yillar.length > 1) l.push({ tip: 'ara', y, n: ya.length, v: ara });
      }
      return { l, genel };
    }

    const k = u.el(`<div class="kart kompakt botas-kart"><h3>Botaş ödemeleri <span class="soluk kucuk">dağıtım şirketi bazında · KDV dahil</span>
      <span class="araclar">${modSec}</span></h3>
      <div class="sec-kap"></div>
      <div class="kart-govde"></div>
      <div class="kucuk soluk tablo-not"></div></div>`);

    function ciz() {
      modIsaretle(k, mod);
      const grupCip = gruplar.length > 1 ? gruplar.map((g) => { const a = grupSecili(g); return `<button type="button" class="kd-cip grup-cip ${a ? 'aktif' : ''}" data-g="${u.esc(g.ad)}" aria-pressed="${a}" title="${u.esc(g.sirketler.join(', '))}">${u.esc(g.ad)} <small>${g.sirketler.length}</small></button>`; }).join('') + '<span class="cip-ayrac" aria-hidden="true"></span>' : '';
      k.querySelector('.sec-kap').innerHTML = tumS.length ? cipSatiri('Dağıtım şirketi', tumS.map((s) => ({ id: s, ad: s })), secS, grupCip) : '';
      const kap = k.querySelector('.kart-govde'), not = k.querySelector('.tablo-not');
      if (!gAylar.length || !tumS.length) { kap.innerHTML = '<div class="grafik-bos">Bu dönemde Botaş ödemesi yok</div>'; not.textContent = ''; return; }
      const ss = secili();
      if (mod === 'yil') {
        kap.innerHTML = matrisTablo('Botaş · TL', yillar, yilMatrisi(gAylar, yillar, (a) => deger(a, ss)), ay, yil);
        not.textContent = `${secS.length ? 'Seçili şirketlerin' : 'Bütün şirketlerin'} toplamı. Aynı aylar, en yeni yıl solda; ▲▼ bir önceki yılın aynı ayına göre.`;
        return;
      }
      const kol = kolonlar(), r = satirlar(kol, ss);
      const topVar = kol.length > 1;
      const nSut = kol.length + (topVar ? 1 : 0) + tk.length;
      const tkH = (l) => l.map((x) => `<td class="tk">${tlv(x)}</td>`).join('');
      let govde = '';
      for (const s of r.l) {
        if (s.tip === 'yil') govde += `<tr class="yil-satir"><th colspan="${nSut + 1}">${s.y}</th></tr>`;
        else if (s.tip === 'ara') govde += `<tr class="ara-toplam"><th>${s.y} toplamı<small>${s.n} ay</small></th>${s.v.k.map((x) => `<td>${tlv(x)}</td>`).join('')}${topVar ? `<td class="top">${tl(s.v.top)}</td>` : ''}${tkH(s.v.t)}</tr>`;
        else {
          const sec = !yil && s.a === ay;
          const dg = s.onc === null ? '' : dgUst(s.v.top, s.onc);
          govde += `<tr class="${sec ? 'secili' : ''}"${sec ? ' title="Seçili ay"' : ''}><th>${u.AYLAR[+s.a.slice(5) - 1]}</th>`
            + s.v.k.map((x) => `<td${topVar ? '' : ' class="top"'}>${topVar ? '' : dg}${tlv(x)}</td>`).join('')
            + (topVar ? `<td class="top">${dg}${tl(s.v.top)}</td>` : '')
            + s.v.t.map((x, i) => `<td class="tk">${sec && var0(x) && odendi(ss, i) ? '<span class="durum-ik yesil" title="Ödendi">✔</span>' : ''}${tlv(x)}</td>`).join('') + '</tr>';
        }
      }
      kap.innerHTML = `<div class="tablo-kap"><table class="tufe-tablo kademe-tablo odeme-tablo ay-odeme" style="--n:${nSut}"><thead><tr><th>TL · KDV dahil</th>${kol.map((c) => `<th>${u.esc(c.ad)}</th>`).join('')}${topVar ? '<th>Toplam</th>' : ''}${tk.map((x) => `<th class="tk" title="Ödeme ayının ${x.gun}'inde">${u.esc(taksitAd(x))}</th>`).join('')}</tr></thead>
        <tbody>${govde}</tbody><tfoot><tr><th>${yillar.length === 1 ? yillar[0] + ' toplamı' : 'Toplam'}<small>${gAylar.length} ay · ${ayYil(ilk)} → ${ayYil(son)}</small></th>${r.genel.k.map((x) => `<td>${tl(x)}</td>`).join('')}${topVar ? `<td>${tl(r.genel.top)}</td>` : ''}${r.genel.t.map((x) => `<td class="tk">${tl(x)}</td>`).join('')}</tr></tfoot></table></div>`;
      not.innerHTML = `En yakın ay üstte. ▲▼ toplamın önceki aya göre değişimi. Ödeme, alış ayından sonraki ayın 18'inde %70, 25'inde %30.${yil ? '' : ' <span class="durum-ik yesil">✔</span>seçili ayda ödendi.'} Dönem faturası + fiyat farkı; şirket şirket ödeme işaretleme yukarıdaki Botaş tablosunda.`;
    }

    // paylaş: seçili ayın şirket bazında ödemesi (18 / 25 ayrımıyla) + ekrandaki tablo
    const model = () => {
      const ust = GT.ozet.baslik();
      const dosya = `botas-odemeleri-${yil || ay}`;
      if (!gAylar.length || !tumS.length) return { ust, baslik: 'Botaş ödemeleri', alt: 'Bu dönemde Botaş ödemesi yok', bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: 'Ödenecek (TL)' }], satirlar: [] }], dosya };
      const ss = secili(), kol = kolonlar(), topVar = kol.length > 1;
      const bolumler = [];
      if (!yil && gAylar.includes(ay)) {
        const m = AV(ay), sat = [];
        for (const g of gruplar) {
          const l = g.sirketler.filter((s) => ss.includes(s));
          if (!l.length) continue;
          sat.push({ tip: 'grup', h: [g.ad, tl(deger(ay, l))].concat(tk.map((_, i) => tl(taksit(ay, l, i)))) });
          l.forEach((s) => { const x = m.get(s) || { J: 0, t: tk.map(() => 0) }; sat.push({ tip: 'alt', h: [{ y: s, nokta: u.sirketRenk(s) }, tl(x.J)].concat(x.t.map(tl)) }); });
        }
        sat.push({ tip: 'toplam', h: ['Toplam', tl(deger(ay, ss))].concat(tk.map((_, i) => tl(taksit(ay, ss, i)))) });
        bolumler.push({ baslik: `${u.ayAd(ay)} · şirket bazında`, kolonlar: [{ ad: 'Şirket' }, { ad: 'Ödenecek (TL)' }].concat(h.taksitler(ay).slice(0, tk.length).map((x) => ({ ad: taksitBaslik(x, false) }))), satirlar: sat });
      }
      if (mod === 'yil') bolumler.push(matrisBolum(`Yıllar yan yana · ${secS.length ? 'seçili şirketlerin' : 'bütün şirketlerin'} toplamı`, yillar, yilMatrisi(gAylar, yillar, (a) => deger(a, ss)), ay, yil));
      else {
        const r = satirlar(kol, ss), sat = [];
        for (const s of r.l) {
          if (s.tip === 'ara') sat.push({ tip: 'grup', h: [`${s.y} toplamı (${s.n} ay)`].concat(s.v.k.map(tl), topVar ? [tl(s.v.top)] : [], s.v.t.map(tl)) });
          else if (s.tip === 'ay') {
            const dg = s.onc === null ? {} : GT.paylas.degisim(s.v.top, s.onc);
            sat.push({ tip: !yil && s.a === ay ? 'vurgu' : '', h: [u.ayAd(s.a)].concat(s.v.k.map((x) => Object.assign({ y: tl(x) }, topVar ? {} : dg)), topVar ? [Object.assign({ y: tl(s.v.top) }, dg)] : [], s.v.t.map(tl)) });
          }
        }
        sat.push({ tip: 'toplam', h: [`Toplam (${gAylar.length} ay)`].concat(r.genel.k.map(tl), topVar ? [tl(r.genel.top)] : [], r.genel.t.map(tl)) });
        bolumler.push({ baslik: 'Aylara göre', kolonlar: [{ ad: 'Ay' }].concat(kol.map((c) => ({ ad: c.ad })), topVar ? [{ ad: 'Toplam' }] : [], tk.map((x) => ({ ad: taksitAd(x) }))), satirlar: sat });
      }
      return {
        ust,
        baslik: 'Botaş ödemeleri',
        alt: `${secS.length ? ss.join(', ') : 'bütün şirketler'} · ${yil ? yil + ' yılı' : `${u.ayAd(ilk)} – ${u.ayAd(son)}`} · KDV dahil · ▲▼ ${mod === 'yil' ? 'bir önceki yılın aynı ayına göre' : 'toplamın önceki aya göre değişimi'}`,
        bolumler,
        dosya,
      };
    };
    k.querySelector('.araclar').appendChild(GT.paylas.buton(model));
    k.addEventListener('click', (e) => {
      const m = e.target.closest('[data-cm]');
      if (m) { mod = m.dataset.cm; localStorage.setItem(BOTAS_MOD, mod); ciz(); return; }
      const g = e.target.closest('[data-g]');
      if (g) { const gr = gruplar.find((x) => x.ad === g.dataset.g); if (gr) { secS = grupSecili(gr) ? [] : gr.sirketler.slice(); listeYaz(BOTAS_SEC, secS); ciz(); } return; }
      const c = e.target.closest('.sec-kap [data-c]');
      if (c) { secS = secimDegis(secS, c.dataset.c); listeYaz(BOTAS_SEC, secS); ciz(); return; }
    });
    ciz();
    return k;
  }

  /** LNG/CNG ödemeleri, ana sayfadaki trend ödemeleri gibi. Üstte tedarikçi seçimi (Tümü ya da seçilenler) ve "Aylar" / "Yıllar yan yana":
      - Aylar: aylar alt alta (en yakın ay üstte; yıl başlıkları, birden çok yılda yıl ara toplamları), seçili tedarikçiler yan yana + toplam
      - Yıllar yan yana: aylar × yıllar (seçili tedarikçilerin toplamı, en yeni yıl solda)
      Seçili ayda ödenmiş tedarikçinin tutarında ✔. Tutarlar KDV dahil (dönem faturası + fiyat farkı). */
  const CNG_MOD = 'gt.panelCngMod', CNG_TED = 'gt.panelCngTed';
  function cngKart(ay, yil, aylar) {
    const h = GT.h;
    const veri = GT.store.veriAylari();
    let mod = localStorage.getItem(CNG_MOD) === 'yil' ? 'yil' : 'ay';
    const gAylar = (yil ? aylar : veri).slice().reverse(); // en yakın ay başta
    const ilk = gAylar[gAylar.length - 1], son = gAylar[0];
    const bellek = new Map();
    /** ayın tedarikçi bazında ödemesi */
    const AV = (a) => {
      if (!bellek.has(a)) {
        const m = new Map();
        for (const s of h.odemeCng(a).satirlar) m.set(s.ted, (m.get(s.ted) || 0) + s.toplam);
        bellek.set(a, m);
      }
      return bellek.get(a);
    };
    const tedTop = new Map();
    for (const a of gAylar) AV(a).forEach((v, t) => tedTop.set(t, (tedTop.get(t) || 0) + v));
    // en çok ödenen tedarikçi solda
    const tumT = Array.from(tedTop.keys()).filter((t) => var0(tedTop.get(t))).sort((a, b) => tedTop.get(b) - tedTop.get(a) || u.karsilastir(a, b));
    let secT = listeOku(CNG_TED).filter((t) => tumT.includes(t));
    const secili = () => (secT.length ? tumT.filter((t) => secT.includes(t)) : tumT);
    const topu = (a, l) => { const m = AV(a); return u.sum(l, (t) => m.get(t) || 0); };
    const odendi = (t) => !yil && !!(h.odemeDurum(ay, h.odemeAnahtar('cng', t, 0)) || {}).odendi;
    const yillar = Array.from(new Set(gAylar.map((a) => a.slice(0, 4))));

    /** Aylar: satırlar (yıl başlığı, ay, yıl ara toplamı) ve genel toplam */
    function satirlar(tedler) {
      const l = [], genel = { m: new Map(), top: 0 };
      for (const y of yillar) {
        const ya = gAylar.filter((a) => a.slice(0, 4) === y);
        const ara = { m: new Map(), top: 0 };
        l.push({ tip: 'yil', y });
        for (const a of ya) {
          const m = AV(a), top = topu(a, tedler), p = u.ayKaydir(a, -1);
          l.push({ tip: 'ay', a, m, top, onc: veri.includes(p) ? topu(p, tedler) : null });
          tedler.forEach((t) => { const x = m.get(t) || 0; ara.m.set(t, (ara.m.get(t) || 0) + x); genel.m.set(t, (genel.m.get(t) || 0) + x); });
          ara.top += top; genel.top += top;
        }
        if (yillar.length > 1) l.push({ tip: 'ara', y, n: ya.length, v: ara });
      }
      return { l, genel };
    }

    const k = u.el(`<div class="kart kompakt cng-kart"><h3>LNG / CNG ödemeleri <span class="soluk kucuk">tedarikçi bazında · KDV dahil</span>
      <span class="araclar">${modSec}</span></h3>
      <div class="sec-kap"></div>
      <div class="kart-govde"></div>
      <div class="kucuk soluk tablo-not"></div></div>`);

    function ciz() {
      modIsaretle(k, mod);
      k.querySelector('.sec-kap').innerHTML = tumT.length > 1 ? cipSatiri('Tedarikçi', tumT.map((t) => ({ id: t, ad: t })), secT) : '';
      const kap = k.querySelector('.kart-govde'), not = k.querySelector('.tablo-not');
      if (!gAylar.length || !tumT.length) { kap.innerHTML = '<div class="grafik-bos">Bu dönemde LNG/CNG alışı yok</div>'; not.textContent = ''; return; }
      const tedler = secili();
      if (mod === 'yil') {
        kap.innerHTML = matrisTablo('LNG / CNG · TL', yillar, yilMatrisi(gAylar, yillar, (a) => topu(a, tedler)), ay, yil);
        not.textContent = `${secT.length ? 'Seçili tedarikçilerin' : 'Tedarikçilerin'} toplamı. Aynı aylar, en yeni yıl solda; ▲▼ bir önceki yılın aynı ayına göre.`;
        return;
      }
      const r = satirlar(tedler);
      const topVar = tedler.length > 1;
      let govde = '';
      for (const s of r.l) {
        if (s.tip === 'yil') govde += `<tr class="yil-satir"><th colspan="${tedler.length + (topVar ? 2 : 1)}">${s.y}</th></tr>`;
        else if (s.tip === 'ara') govde += `<tr class="ara-toplam"><th>${s.y} toplamı<small>${s.n} ay</small></th>${tedler.map((t) => `<td>${tlv(s.v.m.get(t) || 0)}</td>`).join('')}${topVar ? `<td class="top">${tl(s.v.top)}</td>` : ''}</tr>`;
        else {
          const sec = !yil && s.a === ay;
          const dg = s.onc === null ? '' : dgUst(s.top, s.onc);
          govde += `<tr class="${sec ? 'secili' : ''}"${sec ? ' title="Seçili ay"' : ''}><th>${u.AYLAR[+s.a.slice(5) - 1]}</th>`
            + tedler.map((t) => { const v = s.m.get(t) || 0; return `<td${topVar ? '' : ' class="top"'}>${topVar ? '' : dg}${sec && var0(v) && odendi(t) ? '<span class="durum-ik yesil" title="Ödendi">✔</span>' : ''}${tlv(v)}</td>`; }).join('')
            + (topVar ? `<td class="top">${dg}${tl(s.top)}</td>` : '') + '</tr>';
        }
      }
      kap.innerHTML = `<div class="tablo-kap"><table class="tufe-tablo kademe-tablo odeme-tablo ay-odeme" style="--n:${tedler.length + (topVar ? 1 : 0)}"><thead><tr><th>TL · KDV dahil</th>${tedler.map((t) => `<th>${u.esc(t)}</th>`).join('')}${topVar ? '<th>Toplam</th>' : ''}</tr></thead>
        <tbody>${govde}</tbody><tfoot><tr><th>${yillar.length === 1 ? yillar[0] + ' toplamı' : 'Toplam'}<small>${gAylar.length} ay · ${ayYil(ilk)} → ${ayYil(son)}</small></th>${tedler.map((t) => `<td>${tl(r.genel.m.get(t) || 0)}</td>`).join('')}${topVar ? `<td>${tl(r.genel.top)}</td>` : ''}</tr></tfoot></table></div>`;
      not.innerHTML = `En yakın ay üstte. ▲▼ toplamın önceki aya göre değişimi.${yil ? '' : ' <span class="durum-ik yesil">✔</span>seçili ayda ödendi.'} Dönem faturası / fiyat farkı ayrımı yukarıdaki LNG/CNG tablosunda.`;
    }

    // paylaş: seçili ayın tedarikçi listesi (ödendi) + ekrandaki tablo
    const model = () => {
      const ust = GT.ozet.baslik();
      const dosya = `lng-cng-odemeleri-${yil || ay}`;
      if (!gAylar.length || !tumT.length) return { ust, baslik: 'LNG / CNG ödemeleri', alt: 'Bu dönemde LNG/CNG alışı yok', bolumler: [{ kolonlar: [{ ad: 'Tedarikçi' }, { ad: 'Ödenecek (TL)' }], satirlar: [] }], dosya };
      const tedler = secili(), topVar = tedler.length > 1;
      const bolumler = [];
      if (!yil && gAylar.includes(ay)) {
        const m = AV(ay);
        const l = tedler.filter((t) => var0(m.get(t) || 0));
        bolumler.push({
          baslik: `${u.ayAd(ay)} · tedarikçi bazında`,
          kolonlar: [{ ad: 'Tedarikçi' }, { ad: 'Ödenecek (TL)' }, { ad: 'Durum', sol: true }],
          satirlar: l.map((t) => ({ h: [t, tl(m.get(t)), odendi(t) ? '✔ ödendi' : ''] })).concat([{ tip: 'toplam', h: ['Toplam', tl(topu(ay, tedler)), ''] }]),
        });
      }
      if (mod === 'yil') bolumler.push(matrisBolum(`Yıllar yan yana · ${secT.length ? 'seçili tedarikçilerin' : 'tedarikçilerin'} toplamı`, yillar, yilMatrisi(gAylar, yillar, (a) => topu(a, tedler)), ay, yil));
      else {
        const r = satirlar(tedler), sat = [];
        for (const s of r.l) {
          if (s.tip === 'ara') sat.push({ tip: 'grup', h: [`${s.y} toplamı (${s.n} ay)`].concat(tedler.map((t) => tl(s.v.m.get(t) || 0)), topVar ? [tl(s.v.top)] : []) });
          else if (s.tip === 'ay') {
            const dg = s.onc === null ? {} : GT.paylas.degisim(s.top, s.onc);
            sat.push({ tip: !yil && s.a === ay ? 'vurgu' : '', h: [u.ayAd(s.a)].concat(tedler.map((t) => { const v = s.m.get(t) || 0; return var0(v) ? Object.assign({ y: tl(v) }, topVar ? {} : dg) : { y: '–', soluk: true }; }), topVar ? [Object.assign({ y: tl(s.top) }, dg)] : []) });
          }
        }
        sat.push({ tip: 'toplam', h: [`Toplam (${gAylar.length} ay)`].concat(tedler.map((t) => tl(r.genel.m.get(t) || 0)), topVar ? [tl(r.genel.top)] : []) });
        bolumler.push({ baslik: 'Aylara göre', kolonlar: [{ ad: 'Ay' }].concat(tedler.map((t) => ({ ad: t })), topVar ? [{ ad: 'Toplam' }] : []), satirlar: sat });
      }
      return {
        ust,
        baslik: 'LNG / CNG ödemeleri',
        alt: `${secT.length ? tedler.join(', ') : 'bütün tedarikçiler'} · ${yil ? yil + ' yılı' : `${u.ayAd(ilk)} – ${u.ayAd(son)}`} · KDV dahil · ▲▼ ${mod === 'yil' ? 'bir önceki yılın aynı ayına göre' : 'toplamın önceki aya göre değişimi'}`,
        bolumler,
        dosya,
      };
    };
    k.querySelector('.araclar').appendChild(GT.paylas.buton(model));
    k.addEventListener('click', (e) => {
      const m = e.target.closest('[data-cm]');
      if (m) { mod = m.dataset.cm; localStorage.setItem(CNG_MOD, mod); ciz(); return; }
      const c = e.target.closest('.sec-kap [data-c]');
      if (c) { secT = secimDegis(secT, c.dataset.c); listeYaz(CNG_TED, secT); ciz(); return; }
    });
    ciz();
    return k;
  }

  GT.odemeAylik = { botasKart, cngKart };
})();
