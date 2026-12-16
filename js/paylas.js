/* Gaz Takip Programı - tabloları renkli paylaşma
   Paylaş menüsünde üç seçenek var (kullanıcı istedi; başka seçenek yok):
   - Tablo kopyala: renkli HTML tablo (e-posta / Outlook, Excel, Word, Teams'e yapıştırınca renkleriyle gelir)
     + aynı kopyada WhatsApp biçimli düz metin (*kalın*)
   - Resim kopyala: programın kâğıt / siyah / kırmızı renkleriyle PNG, sade ve okunaklı boyutta
   - WhatsApp: masaüstünde resim panoya kopyalanır ve WhatsApp açılır (sohbeti seçip Ctrl+V);
     telefonda resim paylaşım ekranıyla WhatsApp'a gönderilir

   Model: { ust, baslik, alt, bolumler: [{ baslik, kolonlar: [{ ad, sol, alt }], satirlar: [{ tip, h: [hücre…] }] }], not, dosya,
            vurgu: 'neye bakıldığı' (kırmızı, başlığın altında), ozellik: [[ad, değer]] (sayfa paylaşımı: ekrandaki seçimler),
            oranAltta: küçük oranlar rakamın altında (yoksa solunda) }  (v42)
   grafikli bölüm (v42): { baslik, svg: () => ekrandaki grafik, lejant: [{ ad, renk }], yedek: bölüm (tablo ve yazı için) }
   hücre: metin ya da { y: 'gösterilen metin', d: '▲ %2,50' (küçük değişim), dTip: 'artis'|'azalis', vurgu, kalin, soluk, nokta: '#renk',
          oran: 'artis'|'azalis'|'ayni' (hücrenin kendisi orandır) }
   satır tipi: '' | 'grup' (koyu zemin) | 'alt' (girintili) | 'toplam' (üstte kalın çizgi) | 'vurgu' (kırmızı) | 'oran' (ortak değişim satırı); ust: üstüne koyu çizgi */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const P = (GT.paylas = {});
  /** Paylaşım renkleri: programın kâğıt / mürekkep / kırmızısı; ▲ artış kırmızı, ▼ azalış yeşil.
      v30 (kullanıcı istedi): Ödemeler sayfasından paylaşılan tablo ve resim sayfanın bordo renkleriyle (tema 'bordo') */
  const TEMA = {
    normal: {
      murekkep: '#1a1714', kirmizi: '#d7262e', vurguYazi: '#b3141c', artis: '#c0262d', azalis: '#2e7d4a',
      kagit: '#f4f0e7', govde: '#fbf9f4', zebra: '#f2ede2', grup: '#e8e1d1', toplam: '#e2d9c6', vurgu: '#fbe3e2',
      cizgi: '#e0d8c7', cerceve: '#d3c9b4', soluk: '#6e6556', silik: '#a39a88', pasif: '#8a806e', altYazi: '#3d362e', altZemin: '#f3ecdd', basCizgi: '#3b342d',
    },
    bordo: {
      // v33 (kullanıcı istedi): Ödemeler paylaşımı da koyu mavi (anahtar adı eski kayıtlar için 'bordo' kaldı)
      murekkep: '#0f2a4a', kirmizi: '#1f5fa6', vurguYazi: '#1f5fa6', artis: '#15467e', azalis: '#2e7d4a',
      kagit: '#f1f5fa', govde: '#f9fbfd', zebra: '#eef3f9', grup: '#dbe6f2', toplam: '#cddcee', vurgu: '#e2ecf7',
      cizgi: '#d6e1ee', cerceve: '#b9cbe0', soluk: '#5a6b80', silik: '#8d9bb0', pasif: '#75849a', altYazi: '#24384f', altZemin: '#e7eef7', basCizgi: '#1a3d66',
    },
  };
  let R = TEMA.normal;
  /** Modelin teması (m.tema) ya da paylaşımın yapıldığı sayfa: Ödemeler bordo, diğerleri programın renkleri */
  const temaSec = (m) => {
    const sayfa = (document.getElementById('icerik') || {}).dataset;
    R = TEMA[m && m.tema] || (sayfa && sayfa.sayfa === 'odemeler' ? TEMA.bordo : TEMA.normal);
    return R;
  };
  P.tema = temaSec;

  const hucre = (c) => (c && typeof c === 'object' ? c : { y: c === null || c === undefined ? '' : String(c) });
  const buyuk = (t) => String(t || '').toLocaleUpperCase('tr');
  const sola = (k, j) => (k && k.sol !== undefined ? k.sol : j === 0);
  const kalinSatir = (t) => t === 'grup' || t === 'toplam' || t === 'vurgu';
  function tarihYazi() {
    const d = new Date(), iki = (n) => String(n).padStart(2, '0');
    return `${iki(d.getDate())}.${iki(d.getMonth() + 1)}.${d.getFullYear()} ${iki(d.getHours())}:${iki(d.getMinutes())}`;
  }
  /** Bölümde değişim (d) taşıyan kolonlar: HTML'de ayrı hücreye yazılır, Excel'de rakam rakam kalsın */
  const dKolonlari = (b) => b.kolonlar.map((k, j) => b.satirlar.some((s) => hucre(s.h[j]).d));


  /** Grafiği olan bölüm (svg) resimde çizgisiyle, kopyalanan tabloda ve yazıda değişim tablosuyla (yedek) yer alır */
  const tablolar = (m) => m.bolumler.map((b) => (b.svg ? Object.assign({}, b.yedek, { baslik: b.baslik }) : b)).filter((b) => b.kolonlar);
  const oranRengi = (t) => (t === 'artis' ? R.artis : t === 'azalis' ? R.azalis : R.silik);

  // ---------------------------------------------------------------------
  //  HTML: e-posta / Excel / Word. Satır satır zemin (zebra), ince ızgara, koyu başlık + kırmızı alt çizgi,
  //  grup satırı koyu bej, toplam satırı kalın çizgiyle, seçili ay kırmızı.
  //  v42 (kullanıcı istedi: kopyalanan tablo da resme benzesin): koyu dış çerçeve; oran resimdeki yerinde: rakamın solunda ya da
  //  (oranAltta) altında, ayrı küçük hücrede. Rakam kendi hücresinde tek başınadır: Excel'de sayı olarak kalır
  // ---------------------------------------------------------------------
  P.html = function (m) {
    temaSec(m);
    const F = "font-family:'Segoe UI',Calibri,Arial,Helvetica,sans-serif;", altta = !!m.oranAltta;
    let h = `<div style="${F}color:${R.murekkep};font-size:13px">`;
    // ay / dönem ve ayrıntı satırları e-postada belirgin olsun (silik değil; kullanıcı istedi)
    if (m.ust) h += `<div style="${F}font-size:12px;font-weight:bold;color:${R.murekkep};letter-spacing:1px">${u.esc(buyuk(m.ust))}</div>`;
    h += `<div style="${F}font-size:18px;font-weight:bold;color:${R.murekkep};margin:2px 0 0;padding-bottom:4px;border-bottom:3px solid ${R.kirmizi};display:inline-block">${u.esc(buyuk(m.baslik))}</div>`;
    if (m.vurgu) h += `<div style="${F}font-size:16px;font-weight:bold;color:${R.vurguYazi};margin:7px 0 0">${u.esc(m.vurgu)}</div>`;
    if (m.alt) h += `<div style="${F}font-size:13px;font-weight:bold;color:${R.murekkep};margin:7px 0 10px;padding:4px 8px;background:${R.altZemin};border-left:4px solid ${R.kirmizi};display:inline-block">${u.esc(m.alt)}</div>`;
    if (m.ozellik) h += `<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:0 0 6px;${F}font-size:12px;background:${R.altZemin}">${m.ozellik.map(([a, d]) => `<tr><td style="${F}padding:3px 12px 3px 8px;border-left:4px solid ${R.kirmizi};font-weight:bold;color:${R.murekkep};white-space:nowrap;vertical-align:top">${u.esc(a)}</td><td style="${F}padding:3px 12px 3px 0;color:${R.altYazi}">${u.esc(d)}</td></tr>`).join('')}</table>`;
    for (const b of tablolar(m)) {
      const dk = altta ? b.kolonlar.map(() => false) : dKolonlari(b), solda = (j) => sola(b.kolonlar[j], j);
      if (b.baslik) h += `<div style="${F}font-size:12px;font-weight:bold;color:${R.kirmizi};margin:14px 0 5px;letter-spacing:.5px">${u.esc(b.duzBaslik ? b.baslik : buyuk(b.baslik))}</div>`;
      h += `<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;${F}font-size:13px;color:${R.murekkep};border:2px solid ${R.murekkep}"><thead><tr>`;
      b.kolonlar.forEach((k, j) => {
        h += `<th${dk[j] ? ' colspan="2"' : ''} style="${F}background:${R.murekkep};color:#ffffff;padding:7px 10px;text-align:${solda(j) ? 'left' : 'right'};vertical-align:bottom;font-weight:bold;font-size:12px;white-space:nowrap;border-bottom:3px solid ${R.kirmizi};border-right:1px solid ${R.basCizgi}">${u.esc(k.ad)}${k.alt ? `<br><span style="font-weight:normal;font-size:10.5px;color:#cfc5b2">${u.esc(k.alt)}</span>` : ''}</th>`;
      });
      h += '</tr></thead><tbody>';
      let z = 0;
      for (const s of b.satirlar) {
        const t = s.tip || '', hc = s.h.map(hucre), iki = altta && hc.some((c) => c.d);
        let zemin = R.govde, ek = '';
        if (t === 'grup') { zemin = R.grup; ek = 'font-weight:bold;'; z = 0; }
        else if (t === 'oran') { zemin = R.altZemin; ek = 'font-weight:bold;font-size:12px;'; z = 0; }
        else if (t === 'toplam') { zemin = R.toplam; ek = `font-weight:bold;border-top:2px solid ${R.murekkep};`; }
        else if (t === 'vurgu') { zemin = R.vurgu; ek = `color:${R.vurguYazi};font-weight:bold;`; z++; }
        else { zemin = z % 2 ? R.zebra : R.govde; z++; }
        if (s.ust) ek += `border-top:2px solid ${R.basCizgi};`;
        const taban = `${F}white-space:nowrap;background:${zemin};${ek}`, altCizgi = `border-bottom:1px solid ${R.cizgi};`, yan = `border-right:1px solid ${R.cizgi};`;
        h += '<tr>';
        hc.forEach((c, j) => {
          const sol = solda(j), hiza = `text-align:${sol ? 'left' : 'right'};`;
          let cs = `${taban}${hiza}padding:${iki ? '6px 10px 0' : '6px 10px'};${iki ? '' : altCizgi}`;
          if (j === 0 && t === 'alt') cs += `padding-left:24px;color:${R.altYazi};`;
          if (j === 0 && t === 'vurgu') cs += `border-left:4px solid ${R.kirmizi};`;
          if (c.vurgu) cs += `background:${R.vurgu};color:${R.vurguYazi};font-weight:bold;`;
          if (c.soluk) cs += `color:${R.pasif};`;
          if (c.oran) cs += `color:${oranRengi(c.oran)};font-weight:bold;font-size:12px;`;
          if (c.kalin) cs += 'font-weight:bold;';
          const nokta = c.nokta ? `<span style="color:${c.nokta}">&#9679;</span>&nbsp;` : '';
          const deger = (kenar) => `<td style="${cs}${kenar}">${nokta}${u.esc(c.y)}</td>`;
          if (!dk[j]) { h += deger(yan); return; }
          // oran, resimdeki gibi: sağa dayalı rakamın solunda, sola dayalı yazının sağında
          const oranH = (kenar, hz) => `<td style="${taban}${altCizgi}${c.vurgu ? `background:${R.vurgu};` : ''}padding:6px 4px 6px ${sol ? 2 : 10}px;text-align:${hz};font-size:11px;font-weight:bold;color:${c.d ? oranRengi(c.dTip) : R.silik};${kenar}">${u.esc(c.d || '')}</td>`;
          h += sol ? deger('padding-right:4px;') + oranH(yan, 'left') : oranH('', 'right') + deger('padding-left:4px;' + yan);
        });
        h += '</tr>';
        if (iki) h += `<tr>${hc.map((c, j) => `<td style="${taban}${s.ust ? 'border-top:0;' : ''}${altCizgi}${yan}${c.vurgu ? `background:${R.vurgu};` : ''}padding:0 10px 5px;text-align:${solda(j) ? 'left' : 'right'};font-size:10.5px;font-weight:bold;line-height:1.1;color:${oranRengi(c.dTip)}">${u.esc(c.d || '')}</td>`).join('')}</tr>`;
      }
      h += '</tbody></table>';
    }
    if (m.not) h += `<div style="${F}font-size:12px;color:${R.altYazi};margin-top:8px">${u.esc(m.not)}</div>`;
    h += `<div style="${F}font-size:10px;color:${R.silik};margin-top:4px">Gaz Takip Programı · ${tarihYazi()}</div></div>`;
    return h;
  };

  // ---------------------------------------------------------------------
  //  Düz metin: WhatsApp biçimi (*kalın*, _eğik_)
  // ---------------------------------------------------------------------
  P.metin = function (m) {
    const l = [];
    if (m.ust) l.push(m.ust);
    l.push(`*${buyuk(m.baslik)}*`);
    if (m.vurgu) l.push(`*${m.vurgu}*`);
    if (m.alt) l.push(`_${m.alt}_`);
    for (const [a, d] of m.ozellik || []) l.push(`${a}: ${d}`);
    const deger = (x) => (x.y || '–') + (x.d ? ` (${x.d})` : '');
    for (const b of tablolar(m)) {
      l.push('');
      if (b.baslik) l.push(`*${buyuk(b.baslik)}*`);
      // çok kolonlu tabloda kolon adları bir kez yazılır, her satır tek satır: "ad: d1 | d2 | d3"
      if (b.kolonlar.length > 2) l.push(`_${b.kolonlar.slice(1).map((k) => k.ad + (k.alt ? ` (${k.alt})` : '')).join(' | ')}_`);
      for (const s of b.satirlar) {
        const c = s.h.map(hucre);
        const kal = kalinSatir(s.tip);
        if (s.tip === 'toplam') l.push('──────────');
        const ad = kal ? `*${c[0].y}*` : (s.tip === 'alt' ? '   ' : '') + c[0].y;
        const degerler = (s.tip === 'toplam' ? c.slice(1).filter((x) => x.y) : c.slice(1)).map(deger).join(' | ');
        l.push(`${ad}: ${kal && b.kolonlar.length === 2 ? `*${degerler}*` : degerler}`);
      }
    }
    if (m.not) l.push('', `_${m.not}_`);
    return l.join('\n');
  };

  // ---------------------------------------------------------------------
  //  Grafik → resim: ekrandaki SVG'nin kopyası; renk ve kalınlıklar stil dosyasından okunup kopyaya yazılır. Yazılar SVG'de
  //  bırakılmaz (resme çevrilen SVG sayfanın yazı tiplerini göremez), tuvale programın yazı tipiyle ayrıca yazılır
  // ---------------------------------------------------------------------
  async function grafikHazirla(svg) {
    const k = svg.cloneNode(true), a = Array.from(svg.querySelectorAll('*')), b = Array.from(k.querySelectorAll('*')), yazilar = [];
    const W = svg.viewBox.baseVal.width || svg.clientWidth, H = svg.viewBox.baseVal.height || svg.clientHeight;
    a.forEach((e, i) => {
      const s = getComputedStyle(e);
      for (const z of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linejoin', 'opacity', 'display']) b[i].style.setProperty(z, s.getPropertyValue(z));
      if (e.tagName === 'text' && s.display !== 'none') {
        const parca = Array.from(e.childNodes).filter((n) => n.textContent).map((n) => { const st = n.nodeType === 1 ? getComputedStyle(n) : s; return { t: n.textContent, f: `${st.fontWeight} ${st.fontSize} "Segoe UI", system-ui, sans-serif`, renk: st.fill }; });
        yazilar.push({ x: +e.getAttribute('x') || 0, y: +e.getAttribute('y') || 0, hiza: s.textAnchor, parca, hale: s.stroke !== 'none' ? { renk: s.stroke, w: parseFloat(s.strokeWidth) || 0 } : null });
      }
    });
    for (const e of Array.from(k.querySelectorAll('text, .im'))) e.remove();
    k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', W * 2); k.setAttribute('height', H * 2);
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k));
    await im.decode();
    return { im, W, H, yazilar };
  }
  function grafikCiz(x, g, px, py, o) {
    x.drawImage(g.im, px, py, g.W * o, g.H * o);
    x.save();
    x.translate(px, py); x.scale(o, o); x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    for (const y of g.yazilar) {
      const gen = y.parca.map((p) => { x.font = p.f; return x.measureText(p.t).width; }), top = gen.reduce((a, b) => a + b, 0);
      let tx = y.hiza === 'end' ? y.x - top : y.hiza === 'middle' ? y.x - top / 2 : y.x;
      x.textAlign = 'left';
      y.parca.forEach((p, i) => { x.font = p.f; if (y.hale) { x.strokeStyle = y.hale.renk; x.lineWidth = y.hale.w; x.strokeText(p.t, tx, y.y); } x.fillStyle = p.renk; x.fillText(p.t, tx, y.y); tx += gen[i]; });
    }
    x.restore();
  }

  // ---------------------------------------------------------------------
  //  PNG resim (canvas): programın renkleri ve yazı tipleriyle.
  //  v42 (kullanıcı istedi: "resim daha net olsun"): ölçek 2; çok büyük sayfada tuval sınırına (16 milyon nokta, iPhone) göre düşer.
  //  Dar tablolar en az MIN genişliğe yayılır; uzun alt başlık ve not satırlara bölünür.
  // ---------------------------------------------------------------------
  const FB = 'Montserrat, "Century Gothic", "Segoe UI", sans-serif';
  const FD = '"Courier Prime", "Courier New", monospace';
  const YT = {
    ust: `700 10px ${FD}`, bas: `800 18px ${FB}`, vurgu: `800 14.5px ${FB}`, alt: `700 11px ${FD}`, bolum: `700 11px ${FD}`,
    kol: `700 9.5px ${FB}`, kolAlt: `500 9px ${FB}`, hucre: `500 12px ${FB}`, kalin: `700 12px ${FB}`, toplam: `800 12.5px ${FB}`, d: `700 9.5px ${FB}`, oran: `700 11px ${FB}`, ozet: `500 11px ${FB}`, ozetAd: `800 10.5px ${FB}`,
    not: `400 10px ${FD}`, imza: `400 9.5px ${FD}`,
  };
  P.resim = async function (m) {
    temaSec(m);
    const RR = R; // resim hazırlanırken başka sayfanın teması seçilirse renkler karışmasın
    try { await Promise.all([`800 18px Montserrat`, `500 12px Montserrat`, `700 12px Montserrat`, `400 11px "Courier Prime"`, `700 11px "Courier Prime"`].map((f) => document.fonts.load(f))); } catch (e) { /* yedek yazı tipi */ }
    const PAD = 20, HX = 9, MIN = 440, altta = !!m.oranAltta, SAT = 24, SAT2 = 33;
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const olc = (f, t) => { x.font = f; return x.measureText(String(t)).width; };
    const hf = (s, cc) => (cc.oran || s.tip === 'oran' ? YT.oran : s.tip === 'toplam' ? YT.toplam : kalinSatir(s.tip) || cc.kalin || cc.vurgu ? YT.kalin : YT.hucre);
    /** uzun kolon başlığını iki satıra böler (en dengeli boşluktan) */
    function bol(t, hedef) {
      if (olc(YT.kol, t) <= Math.max(hedef, 64)) return [t];
      const p = t.split(' ');
      let en = [t], enW = olc(YT.kol, t);
      for (let i = 1; i < p.length; i++) { const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '); const w = Math.max(olc(YT.kol, a), olc(YT.kol, b)); if (w < enW) { enW = w; en = [a, b]; } }
      return en;
    }
    /** metni verilen genişliğe sığacak satırlara böler */
    function satirla(metin, f, gen) {
      const l = [];
      let sat = '';
      for (const s of String(metin).split(' ')) { const dn = sat ? sat + ' ' + s : s; if (olc(f, dn) > gen && sat) { l.push(sat); sat = s; } else sat = dn; }
      if (sat) l.push(sat);
      return l;
    }
    // grafikler
    const G = new Map();
    for (const b of m.bolumler) { if (!b.svg) continue; try { const s = b.svg(); if (s) G.set(b, await grafikHazirla(s)); } catch (e) { /* grafik çizilemezse değişim tablosu */ } }
    R = RR;
    // ölçü
    const B = m.bolumler.map((b0) => {
      const g = G.get(b0);
      if (g) return { b: b0, g, gen: 0 };
      const b = b0.svg ? Object.assign({}, b0.yedek, { baslik: b0.baslik }) : b0;
      const kol = b.kolonlar.map((k, j) => {
        let w = 0;
        for (const s of b.satirlar) {
          const cc = hucre(s.h[j]);
          let ww = olc(hf(s, cc), cc.y);
          if (cc.d) ww = altta ? Math.max(ww, olc(YT.d, cc.d)) : ww + olc(YT.d, cc.d) + 6;
          if (cc.nokta) ww += 13;
          if (j === 0 && s.tip === 'alt') ww += 14;
          w = Math.max(w, ww);
        }
        const satirlar = k.alt ? [buyuk(k.ad)] : bol(buyuk(k.ad), w);
        w = Math.max(w, ...satirlar.map((t) => olc(YT.kol, t)), k.alt ? olc(YT.kolAlt, k.alt) : 0);
        return { w: Math.ceil(w) + HX * 2, satirlar, alt: k.alt, sol: sola(k, j) };
      });
      const basY = kol.some((k) => k.satirlar.length > 1 || k.alt) ? 34 : 24;
      const gen = kol.reduce((t, k) => t + k.w, 0);
      return { b, kol, basY, gen };
    });
    const tabloGen = Math.max(0, ...B.map((t) => t.gen)), grafikGen = Math.max(0, ...B.map((t) => (t.g ? Math.min(t.g.W, 1000) + 16 : 0)));
    const IW = Math.ceil(Math.max(tabloGen, grafikGen, olc(YT.bas, buyuk(m.baslik)), m.ust ? olc(YT.ust, buyuk(m.ust)) : 0, m.ozellik ? 560 : MIN));
    const W = IW + PAD * 2;
    // bütün tablolar aynı genişlikte (IW): fazlalık kolonlara orantılı dağıtılır
    for (const t of B) {
      if (!t.gen || t.gen >= IW) continue;
      const fazla = IW - t.gen;
      t.kol.forEach((k) => { k.w += Math.floor((fazla * k.w) / t.gen); });
      t.kol[0].w += IW - t.kol.reduce((s, k) => s + k.w, 0);
      t.gen = IW;
    }
    const vurguSatir = m.vurgu ? satirla(m.vurgu, YT.vurgu, IW) : [];
    const altSatir = m.alt ? satirla(m.alt, YT.alt, IW) : [];
    const notSatir = m.not ? satirla(m.not, YT.not, IW) : [];
    // ekrandaki seçimler yan yana dizilir; sığmayan alt satıra iner, çok uzun olan satırlara bölünür
    const OZ = []; let ozY = 0;
    {
      let ox = 0;
      for (const [a, d] of m.ozellik || []) {
        const aw = olc(YT.ozetAd, buyuk(a)) + 7, l = satirla(d, YT.ozet, IW - 26 - aw), w = aw + Math.max(...l.map((s) => olc(YT.ozet, s))) + 26;
        if (ox && ox + w > IW) { ox = 0; ozY += 18; }
        OZ.push({ a: buyuk(a), aw, l, x: ox, y: ozY });
        ox += w; if (l.length > 1) { ozY += (l.length - 1) * 15; ox = IW; }
      }
    }

    /** kuru: yalnız yükseklik hesabı (çizmez) */
    function ciz(kuru) {
      const kutu = (renk, px, py, w, hh) => { if (kuru) return; x.fillStyle = renk; x.fillRect(px, py, w, hh); };
      const yaz = (t, f, renk, px, py, hiza) => { if (kuru) return; x.font = f; x.fillStyle = renk; x.textAlign = hiza || 'left'; x.fillText(t, px, py); };
      const cerceve = (px, py, w, hh) => { if (kuru) return; x.strokeStyle = R.murekkep; x.lineWidth = 1.5; x.strokeRect(px + 0.75, py + 0.75, w - 1.5, hh - 1.5); };
      // üstte siyah şerit ve kırmızı çizgi
      kutu(R.murekkep, 0, 0, W, 5); kutu(R.kirmizi, 0, 5, W, 2);
      let y = 7 + PAD - 4;
      if (m.ust) { yaz(buyuk(m.ust), YT.ust, R.murekkep, PAD, y + 6); y += 15; }
      yaz(buyuk(m.baslik), YT.bas, R.murekkep, PAD, y + 11); y += 23;
      kutu(R.kirmizi, PAD, y + 1, 40, 3); y += 10;
      for (const s of vurguSatir) { yaz(s, YT.vurgu, R.vurguYazi, PAD, y + 9); y += 19; }
      for (const s of altSatir) { yaz(s, YT.alt, R.altYazi, PAD, y + 7); y += 15; }
      y += 8;
      // sayfa paylaşımı: ekrandaki seçimler
      if (OZ.length) {
        const hh = ozY + 28;
        kutu(R.altZemin, PAD, y, IW, hh); kutu(R.kirmizi, PAD, y, 3, hh);
        for (const o of OZ) { yaz(o.a, YT.ozetAd, R.murekkep, PAD + 13 + o.x, y + 14 + o.y); o.l.forEach((s, i) => yaz(s, YT.ozet, R.altYazi, PAD + 13 + o.x + o.aw, y + 14 + o.y + i * 15)); }
        y += hh + 14;
      }
      for (const t of B) {
        if (t.b.baslik) { yaz(buyuk(t.b.baslik), YT.bolum, R.kirmizi, PAD, y + 8); y += 19; }
        const tabloUst = y;
        if (t.g) {
          const o = Math.min(1, (IW - 16) / t.g.W), lj = t.b.lejant && t.b.lejant.length > 1 ? t.b.lejant : [], hh = t.g.H * o;
          // açıklama satırları
          const ls = [[]]; let lw = 0;
          for (const z of lj) { const w = olc(YT.ozet, z.ad) + 32; if (lw + w > IW - 24 && lw) { ls.push([]); lw = 0; } ls[ls.length - 1].push([z, lw]); lw += w; }
          const top = hh + 16 + (lj.length ? ls.length * 18 + 4 : 0);
          kutu(R.govde, PAD, y, IW, top);
          if (!kuru) grafikCiz(x, t.g, PAD + 8 + (IW - 16 - t.g.W * o) / 2, y + 8, o);
          ls.forEach((l, i) => l.forEach(([z, dx]) => { const ly = y + 14 + hh + i * 18 + 4; kutu(z.renk, PAD + 14 + dx, ly - 2, 14, 4); yaz(z.ad, YT.ozet, R.altYazi, PAD + 33 + dx, ly); }));
          y += top;
          cerceve(PAD, tabloUst, IW, y - tabloUst);
          y += 16;
          continue;
        }
        // başlık satırı: siyah zemin, altında kırmızı çizgi
        kutu(R.murekkep, PAD, y, t.gen, t.basY);
        let px = PAD;
        for (const k of t.kol) {
          const l = k.satirlar.map((s) => [s, YT.kol, R.kagit]).concat(k.alt ? [[k.alt, YT.kolAlt, '#cfc5b2']] : []), n = l.length;
          l.forEach(([s, f, renk], i) => yaz(s, f, renk, k.sol ? px + HX : px + k.w - HX, y + t.basY / 2 + (i - (n - 1) / 2) * 12, k.sol ? 'left' : 'right'));
          px += k.w;
        }
        y += t.basY;
        kutu(R.kirmizi, PAD, y, t.gen, 2); y += 2;
        const govdeUst = y;
        let z = 0;
        for (const s of t.b.satirlar) {
          const hc = s.h.map(hucre), iki = altta && hc.some((q) => q.d);
          const sh = s.tip === 'toplam' ? SAT + 4 : iki ? SAT2 : s.tip === 'oran' ? 21 : SAT;
          let zemin;
          if (s.tip === 'grup') { zemin = R.grup; z = 0; }
          else if (s.tip === 'oran') { zemin = R.altZemin; z = 0; }
          else if (s.tip === 'toplam') zemin = R.toplam;
          else if (s.tip === 'vurgu') { zemin = R.vurgu; z++; }
          else { zemin = z % 2 ? R.zebra : R.govde; z++; }
          kutu(zemin, PAD, y, t.gen, sh);
          if (s.tip === 'toplam') kutu(R.murekkep, PAD, y, t.gen, 1.5);
          else kutu(R.cizgi, PAD, y + sh - 1, t.gen, 1);
          px = PAD;
          const orta = y + (iki ? 12 : sh / 2) + (s.tip === 'toplam' ? 1 : 0);
          t.kol.forEach((k, j) => {
            const cc = hc[j];
            if (cc.vurgu) kutu(R.vurgu, px, y, k.w, sh - 1);
            const renk = cc.oran ? oranRengi(cc.oran) : cc.vurgu || s.tip === 'vurgu' ? R.vurguYazi : cc.soluk ? R.pasif : j === 0 && s.tip === 'alt' ? R.altYazi : R.murekkep;
            const f = hf(s, cc);
            const dRenk = oranRengi(cc.dTip);
            if (k.sol) {
              let tx = px + HX + (j === 0 && s.tip === 'alt' ? 14 : 0);
              if (cc.nokta && !kuru) { x.fillStyle = cc.nokta; x.beginPath(); x.arc(tx + 4, orta, 3.5, 0, Math.PI * 2); x.fill(); }
              if (cc.nokta) tx += 13;
              yaz(cc.y, f, renk, tx, orta);
              if (cc.d) yaz(cc.d, YT.d, dRenk, altta ? tx : tx + olc(f, cc.y) + 6, altta ? orta + 13 : orta);
            } else {
              const sag = px + k.w - HX;
              yaz(cc.y, f, renk, sag, orta, 'right');
              if (cc.d) yaz(cc.d, YT.d, dRenk, altta ? sag : sag - olc(f, cc.y) - 6, altta ? orta + 13 : orta, 'right');
            }
            px += k.w;
          });
          if (s.ust && y > govdeUst) kutu(R.basCizgi, PAD, y - 1, t.gen, 1.5);
          if (s.tip === 'vurgu') kutu(R.kirmizi, PAD, y, 3, sh - 1);
          y += sh;
        }
        // sütun çizgileri ve koyu dış çerçeve
        px = PAD;
        t.kol.slice(0, -1).forEach((k) => { px += k.w; kutu(R.cizgi, px - 1, govdeUst, 1, y - govdeUst); });
        cerceve(PAD, tabloUst, t.gen, y - tabloUst);
        y += 16;
      }
      for (const s of notSatir) { yaz(s, YT.not, R.soluk, PAD, y + 6); y += 14; }
      y += 2;
      yaz(`Gaz Takip Programı · ${tarihYazi()}`, YT.imza, R.silik, W - PAD, y + 7, 'right');
      return y + 14 + PAD - 8;
    }
    const H = Math.ceil(ciz(true));
    const O = Math.min(2, Math.sqrt(16e6 / (W * H)), 16000 / Math.max(W, H));
    c.width = Math.round(W * O); c.height = Math.round(H * O);
    x.scale(O, O);
    x.textBaseline = 'middle';
    x.fillStyle = R.kagit; x.fillRect(0, 0, W, H);
    ciz(false);
    return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
  };

  // ---------------------------------------------------------------------
  //  Paylaş menüsü: Tablo kopyala · Resim kopyala · WhatsApp
  // ---------------------------------------------------------------------
  const dosyaAdi = (m) => String(m.dosya || m.baslik || 'gaz-takip').toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (h) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[h]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  /** Resmi panoya yazar. Blob yerine söz (Promise) verilir: yazma tıklamanın hemen içinde başlar (Safari / iPhone bunu ister) */
  async function resimPanoya(soz) {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': soz })]); return true; } catch (e) { return false; }
  }
  /** Telefon / tablet: WhatsApp'a paylaşım ekranıyla gönderilir; masaüstünde panoya kopyalanıp uygulama açılır */
  const mobil = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  /** Bağlantıyı açar (uygulama adresi ya da wa.me); son adres sınama için saklanır */
  P.sonAdres = null;
  function adresAc(adres, yeniSekme) {
    P.sonAdres = adres;
    if (P.adresAcma) return; // sınama: gerçekten açma
    const a = document.createElement('a');
    a.href = adres;
    if (yeniSekme) { a.target = '_blank'; a.rel = 'noopener'; }
    document.body.appendChild(a); a.click(); a.remove();
  }
  const kisaYazi = (m) => `${m.baslik}${m.alt ? ' · ' + m.alt : ''}`;

  /** hazir: menü açılınca başlatılan resim { soz, blob } (yoksa burada üretilir) */
  P.islem = async function (tur, m, hazir) {
    if (tur === 'tablo') {
      const ok = await u.kopyala(P.html(m), P.metin(m));
      u.toast(ok ? 'Tablo kopyalandı. E-posta, Excel veya Word\'e Ctrl+V ile yapıştırın.' : 'Kopyalanamadı', ok ? 'ok' : 'hata');
      return;
    }
    const soz = hazir && hazir.soz ? hazir.soz : P.resim(m);
    if (tur === 'resim') {
      if (await resimPanoya(soz)) { u.toast('Resim kopyalandı. Göndermek istediğiniz yerde Ctrl+V ile yapıştırın.', 'ok'); return; }
      const blob = await soz;
      if (!blob) { u.toast('Resim oluşturulamadı', 'hata'); return; }
      u.indir(dosyaAdi(m) + '.png', blob);
      u.toast('Bu tarayıcı resmi panoya alamadı; resim indirildi.', 'uyari');
      return;
    }
    if (tur === 'whatsapp') {
      if (mobil()) {
        const blob = (hazir && hazir.blob) || await soz;
        const dosya = blob ? new File([blob], dosyaAdi(m) + '.png', { type: 'image/png' }) : null;
        let paylasir = false;
        try { paylasir = !!(dosya && navigator.share && navigator.canShare && navigator.canShare({ files: [dosya] })); } catch (e) { paylasir = false; }
        if (paylasir) {
          try { await navigator.share({ files: [dosya], text: kisaYazi(m) }); } catch (e) { if (e && e.name !== 'AbortError') u.toast('Paylaşılamadı: ' + e.message, 'hata'); }
          return;
        }
        // resim paylaşılamıyorsa tablo WhatsApp yazısı olarak gider
        adresAc('https://wa.me/?text=' + encodeURIComponent(P.metin(m)), true);
        return;
      }
      const ok = await resimPanoya(soz);
      if (!ok) {
        const blob = await soz;
        if (!blob) { u.toast('Resim oluşturulamadı', 'hata'); return; }
        u.indir(dosyaAdi(m) + '.png', blob);
      }
      adresAc('whatsapp://send?text=' + encodeURIComponent(kisaYazi(m)));
      u.toast(ok ? 'Resim kopyalandı, WhatsApp açılıyor: sohbeti seçip Ctrl+V ile yapıştırın.' : 'Resim panoya alınamadı, indirildi; WhatsApp\'ta ataç (📎) ile ekleyin.', ok ? 'ok' : 'uyari');
    }
  };

  let acikMenu = null;
  const kapat = () => { if (!acikMenu) return; acikMenu.querySelector('.paylas-menu').classList.add('gizli'); acikMenu.querySelector('.paylas-btn').setAttribute('aria-expanded', 'false'); acikMenu = null; };
  document.addEventListener('click', (e) => { if (acikMenu && !acikMenu.contains(e.target)) kapat(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') kapat(); });

  /** Paylaş düğmesi + menüsü. modelFn: tıklanınca o anki tabloyu verir. o.ikon (v30, küçük kutular için): yazısız paylaş
      ikonu; o.ad: ikonun okunan adı ("Denizli: paylaş") */
  const PAY_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  P.buton = function (modelFn, yazi, o = {}) {
    const ic = o.ikon ? PAY_SVG : `${u.esc(yazi || 'Paylaş')} ▾`;
    const d = u.el(`<span class="paylas${o.ikon ? ' ikonlu' : ''}"><button type="button" class="btn kucuk paylas-btn${o.ikon ? ' ikon' : ''}" aria-haspopup="menu" aria-expanded="false"${o.ikon ? ` aria-label="${u.esc((o.ad ? o.ad + ': ' : '') + 'paylaş (tablo, resim, WhatsApp)')}"` : ''} title="Tabloyu renkli kopyala, resim olarak kopyala ya da WhatsApp'a gönder">${ic}</button>
      <span class="paylas-menu gizli" role="menu">
        <button type="button" role="menuitem" data-p="tablo"><b>Tablo kopyala</b><span>renkli tablo · e-posta, Excel, Word</span></button>
        <button type="button" role="menuitem" data-p="resim"><b>Resim kopyala</b><span>renkli resim · Ctrl+V ile yapıştırılır</span></button>
        <button type="button" role="menuitem" data-p="whatsapp"><b><i class="wa-ik" aria-hidden="true"></i>WhatsApp</b><span>${mobil() ? 'resim WhatsApp\'a gönderilir' : 'resim kopyalanır, WhatsApp açılır'}</span></button>
      </span></span>`);
    const btn = d.querySelector('.paylas-btn'), menu = d.querySelector('.paylas-menu');
    let model = null, hazir = null;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (acikMenu === d) { kapat(); return; }
      kapat();
      // resim menü açılırken hazırlanır: seçince panoya / paylaşıma beklemeden gider
      try {
        model = modelFn();
        hazir = { soz: P.resim(model), blob: null };
        hazir.soz.then((b) => { if (hazir) hazir.blob = b; }, () => {});
      } catch (err) { model = null; hazir = null; }
      menu.classList.remove('gizli'); btn.setAttribute('aria-expanded', 'true'); acikMenu = d;
      // dar ekranda menü ekran dışına taşmasın
      menu.style.right = '0px';
      const r = menu.getBoundingClientRect(), bosluk = 8;
      if (r.left < bosluk) menu.style.right = `${r.left - bosluk}px`;
      else if (r.right > window.innerWidth - bosluk) menu.style.right = `${r.right - (window.innerWidth - bosluk)}px`;
      const ilk = menu.querySelector('button'); if (ilk) ilk.focus({ preventScroll: true });
    });
    menu.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      e.stopPropagation();
      kapat();
      const m = model || modelFn(), hz = model ? hazir : null;
      try { await P.islem(b.dataset.p, m, hz); } catch (err) { u.toast('Paylaşım hatası: ' + err.message, 'hata'); }
    });
    return d;
  };

  /** Değişim hücresi yardımcısı: önceki değere göre "▲ %x,x" */
  P.degisim = function (v, onc, basamak) {
    if (typeof v !== 'number' || typeof onc !== 'number' || !isFinite(v) || !isFinite(onc) || !onc) return {};
    const f = v / onc - 1;
    if (Math.abs(f) < 5e-5) return {};
    return { d: `${f > 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(f), basamak === undefined ? 1 : basamak)}`, dTip: f > 0 ? 'artis' : 'azalis' };
  };
})();
