/* Gaz Takip Programı - tabloları renkli paylaşma
   Paylaş menüsü (v50, kullanıcı istedi: "önceki versiyona geri gel, her yerde"; Excel'e basınca WhatsApp ve e-posta seçeneği):
   - Tablo kopyala: renkli HTML tablo (e-posta / Outlook, Excel, Word, Teams'e yapıştırınca renkleriyle gelir)
     + aynı kopyada WhatsApp biçimli düz metin (*kalın*)
   - Resim kopyala: programın kâğıt / siyah / kırmızı renkleriyle PNG, sade ve okunaklı boyutta
   - WhatsApp: masaüstünde resim panoya kopyalanır ve WhatsApp açılır (sohbeti seçip Ctrl+V);
     telefonda resim paylaşım ekranıyla WhatsApp'a gönderilir
   - E-posta: tablo panoya kopyalanır, yeni e-posta açılır (Ctrl+V)
   - Excel: ikinci adımda WhatsApp / E-posta / Kaydet. Telefonda dosya paylaşım ekranıyla gider. Masaüstünde Edge, Excel dosyasını
     Windows paylaşım penceresine vermez (denendi: NotAllowedError, yalnız resim / PDF geçer); o yüzden e-postada Excel ekli
     ileti taslağı (.eml) iner, WhatsApp'ta Excel iner ve uygulama açılır
   - Resmi indir, Paylaş… (Windows / telefon paylaşım penceresi, resim)
   v74 (kullanıcı istedi: "paylaş kısmını sadeleştir, mail, WhatsApp olsun; WhatsApp: Excel, görüntü; mail: resim, Excel"): menüde yalnız
   WhatsApp › (Resim / Excel) ve E-posta › (Resim / Excel). Resim, programın renkli tablo resmidir ve önce panoya kopyalanır
   (Ctrl+V ile yapıştırılır); telefonda paylaşım ekranıyla gider. Tablo kopyala / Resmi indir işlemleri P.islem'de kaldı

   Model: { ust, baslik, alt, bolumler: [{ baslik, kolonlar: [{ ad, sol, alt }], satirlar: [{ tip, h: [hücre…] }] }], not, dosya,
            vurgu: 'neye bakıldığı' (kırmızı, başlığın altında), ozellik: [[ad, değer]] (sayfa paylaşımı: ekrandaki seçimler),
            oranAltta: küçük oranlar rakamın altında (yoksa solunda) }  (v42)
   grafikli bölüm (v42): { baslik, svg: () => ekrandaki grafik, lejant: [{ ad, renk }], yedek: bölüm (tablo ve yazı için) }
   birimler (v43): ['TL/Sm3', 'TL/kWh'] → hücrelerde ikinci rakam (y2) var, başlıkta hangi rakamın hangi birim olduğu yazar
   hücre: metin ya da { y: 'gösterilen metin', y2: 'altındaki ikinci rakam (kWh)', d: '▲ %2,50' (küçük değişim), dTip: 'artis'|'azalis', vurgu, kalin, soluk, nokta: '#renk',
          oran: 'artis'|'azalis'|'ayni' (hücrenin kendisi orandır) }
   satır tipi: '' | 'grup' (koyu zemin) | 'alt' (girintili) | 'toplam' (üstte kalın çizgi) | 'vurgu' (kırmızı) | 'oran' (ortak değişim satırı); ust: üstüne koyu çizgi */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const P = (GT.paylas = {});
  /** Paylaşım renkleri (v58): beyaz kâğıt, mavi başlık ve vurgu; gece modunda da değişmez. ▲ artış kırmızı, ▼ azalış yeşil */
  const MAVI = {
    murekkep: '#1B457F', kirmizi: '#1763C2', vurguYazi: '#1A56A8', artis: '#C0262D', azalis: '#1D7442',
    kagit: '#F3F8FE', govde: '#FFFFFF', zebra: '#F3F7FC', grup: '#E1EBF7', toplam: '#CFDDF0', vurgu: '#D3E6FB',
    cizgi: '#DCE5F1', cerceve: '#C0CFE2', soluk: '#4B5C76', silik: '#8FA1B8', pasif: '#5E6E87', altYazi: '#2C5C9C', altZemin: '#E9F1FA', basCizgi: '#2C5C9C', kwh: '#0C7394',
    // v75 (kullanıcı istedi: "sütun ayrımları ve farkındalığı olsun"): Sm3 / TL sütun gruplarının başlık bantları, belirgin sütun çizgisi
    grupS: '#0B6A87', grupT: '#232349', grupN: '#2C5C9C', dikey: '#C3D1E4',
  };
  const TEMA = { normal: MAVI, bordo: Object.assign({}, MAVI, { artis: '#2C5C9C' }) }; // Ödemeler'de artış da koyu yazılır ('bordo' adı eski kayıtlar için kaldı)
  let R = TEMA.normal;
  /** Satırın grup rengi (v78; satir.gr: 'en' Enerya, 'bm' Büyük Marmara), ekrandaki tablolarla aynı: grup satırı dolu renk + beyaz yazı, şirketleri aynı rengin açığı (z2 zebra) */
  const GRUP = { en: { c: '#232349', z: '#F6F7FC', z2: '#ECEFF8' }, bm: { c: '#00736F', z: '#F1FAF8', z2: '#E3F4F1' } };
  const satirRenk = (s, z) => { const g = GRUP[s.gr], t = s.tip || ''; return !g || (t && t !== 'grup' && t !== 'alt') ? null : t === 'grup' ? { zemin: g.c, renk: '#FFFFFF' } : { zemin: z % 2 ? g.z2 : g.z, renk: null }; };
  /** Modelin teması (m.tema) ya da paylaşımın yapıldığı sayfa: Ödemeler kendi temasıyla, diğerleri programın renkleriyle */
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


  /** v75: sütun grupları. kolon.grup (ör. "Gaz hacmi · milyon Sm3") ve kolon.grupTur ('sm3' | 'tl'): ardışık aynı gruptaki
      sütunlar tek başlık bandının altında durur, gruplar arasında kalın ayırıcı çizgi vardır. Grubu olmayan sütun kendi başınadır */
  const grupAl = (kolonlar) => {
    if (!kolonlar || !kolonlar.some((k) => k.grup)) return null;
    const l = [];
    kolonlar.forEach((k, j) => { const ad = k.grup || '', son = l[l.length - 1]; if (son && ad && son.ad === ad) son.son = j; else l.push({ ad, tur: k.grupTur || '', bas: j, son: j }); });
    return l;
  };
  const grupRenk = (g) => (g.tur === 'sm3' ? R.grupS : g.tur === 'tl' ? R.grupT : R.grupN);
  /** j. sütunun solunda grup ayırıcısı var mı (bir grup başlıyor ya da bitiyor) */
  const grupBasi = (G, j) => { if (!G || j <= 0) return false; const g = G.find((x) => x.bas === j), o = G.find((x) => x.son === j - 1); return !!(g && o && (g.ad || o.ad)); };
  const grupOf = (G, j) => (G ? G.find((g) => j >= g.bas && j <= g.son) : null);

  /** Grafiği olan bölüm (svg) resimde çizgisiyle, kopyalanan tabloda ve yazıda değişim tablosuyla (yedek) yer alır */
  const tablolar = (m) => m.bolumler.map((b) => (b.svg ? Object.assign({}, b.yedek, { baslik: b.baslik }) : b)).filter((b) => b.kolonlar);
  const oranRengi = (t) => (t === 'artis' ? R.artis : t === 'azalis' ? R.azalis : R.silik);

  // ---------------------------------------------------------------------
  //  HTML: e-posta / Word / Excel.
  //  v43 (kullanıcı istedi: "şekil olarak çok düzgün, renk ve formatta, resme yakın olsun"): kopyalanan şey baştan sona tek biçimli
  //  tablodur; başlık, seçim, sütun başlığı, satırlar ve not aynı genişlikte, aynı koyu çerçevededir. Sütun genişlikleri yazıya göre
  //  ölçülüp yazılır, uzun yazılar satırlara burada bölünür (Word ve Excel kendisi bölünce şekil bozuluyordu). Rakamlar kendi
  //  hücresinde ve sayı biçimiyledir (10,6250 Excel'de de 10,6250 kalır); kWh ve oran, rakamın altındaki küçük satırdadır
  // ---------------------------------------------------------------------
  const olcCtx = document.createElement('canvas').getContext('2d');
  const FS = "font-family:'Segoe UI',Calibri,Arial,sans-serif;", FC = "font-family:'Courier New',Courier,monospace;";
  const olcS = (t, px, kalin) => { olcCtx.font = `${kalin ? 700 : 400} ${px}px "Segoe UI", Calibri, Arial, sans-serif`; return olcCtx.measureText(String(t === undefined || t === null ? '' : t)).width; };
  const olcC = (t, px) => { olcCtx.font = `700 ${px}px "Courier New", Courier, monospace`; return olcCtx.measureText(String(t)).width; };
  function bolSatir(metin, gen, olc) {
    const l = []; let s = '';
    for (const k of String(metin).split(' ')) { const d = s ? s + ' ' + k : k; if (s && olc(d) > gen) { l.push(s); s = k; } else s = d; }
    if (s) l.push(s);
    return l;
  }
  /** Excel hücre biçimi: rakam aynı basamakla sayı, başka her şey metin (tarih ve "1. Kademe" çevrilmesin) */
  const excelBicim = (y) => {
    const m = String(y).match(/^([+-]?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?$/);
    if (!m) return "mso-number-format:'\\@';";
    const t = (m[2].includes('.') ? '\\#\\,\\#\\#0' : '0') + (m[3] ? '\\.' + '0'.repeat(m[3].length) : '');
    return `mso-number-format:'${m[1] === '+' ? '\\+' + t : t}';`;
  };
  P.html = function (m) {
    temaSec(m);
    const altta = !!m.oranAltta, PY = 10, sinir = `2px solid ${R.murekkep}`;
    // 1) sütunlar ve genişlikleri
    const T = tablolar(m).map((b0) => {
      // yalnız oran taşıyan sütun ("Değişim"): oran hücrenin kendisidir, ayrı küçük sütun açılmaz
      const yalnizD = b0.kolonlar.map((k, j) => b0.satirlar.some((s) => hucre(s.h[j]).d) && b0.satirlar.every((s) => !hucre(s.h[j]).y));
      const b = yalnizD.some(Boolean) ? Object.assign({}, b0, { satirlar: b0.satirlar.map((s) => Object.assign({}, s, { h: s.h.map((x, j) => { const c = hucre(x); return yalnizD[j] && c.d ? Object.assign({}, c, { y: c.d, d: '', oran: c.dTip }) : x; }) })) }) : b0;
      const dk = altta ? b.kolonlar.map(() => false) : dKolonlari(b), kol = [];
      b.kolonlar.forEach((k, j) => {
        const sol = sola(k, j); let w = 0, wd = 0;
        for (const s of b.satirlar) {
          const c = hucre(s.h[j]), kal = kalinSatir(s.tip) || c.kalin || c.vurgu || c.oran;
          w = Math.max(w, olcS(c.y, 13, kal) + (c.nokta ? 13 : 0) + (j === 0 && s.tip === 'alt' ? 14 : 0), c.y2 ? olcS(c.y2, 11.5, true) : 0, altta && c.d ? olcS(c.d, 11, true) : 0);
          if (dk[j] && c.d) wd = Math.max(wd, olcS(c.d, 11, true));
        }
        // uzun sütun adı iki satıra bölünür (resimdeki gibi); alt yazısı olan tek satırda kalır
        const ad = buyuk(k.ad); let bsl = [ad];
        if (!k.alt && olcS(ad, 11.5, true) > Math.max(w + wd, 70)) {
          const p = ad.match(/\([^)]*\)|\S+/g); let en = olcS(ad, 11.5, true);
          for (let i = 1; i < p.length; i++) { const l = [p.slice(0, i).join(' '), p.slice(i).join(' ')], g = Math.max(olcS(l[0], 11.5, true), olcS(l[1], 11.5, true)); if (g < en) { en = g; bsl = l; } }
        }
        const bas = Math.max(...bsl.map((x) => olcS(x, 11.5, true)), k.alt ? olcS(k.alt, 10.5) : 0);
        w = Math.ceil(w * 1.03) + PY * 2 + 2; wd = wd ? Math.ceil(wd * 1.03) + 16 : 0;
        if (dk[j]) w -= 6;
        const eksik = Math.ceil(bas * 1.03) + PY * 2 + 2 - w - wd; if (eksik > 0) w += eksik;
        kol.push({ k, j, sol, dk: dk[j], w, wd, bsl: bsl.map((t) => ({ t })).concat(k.alt ? [{ t: k.alt, alt: true }] : []) });
      });
      // v75: grup başlığı sütunlarına sığsın; grubun ilk sütununun solunda kalın ayırıcı
      const G = grupAl(b.kolonlar);
      for (const g of G || []) {
        if (!g.ad) continue;
        const ks = kol.slice(g.bas, g.son + 1), var0 = ks.reduce((t, k) => t + k.w + k.wd, 0), gerek = Math.ceil(olcS(g.ad, 12, true) * 1.04) + PY * 2 + 6;
        if (var0 < gerek) ks[ks.length - 1].w += gerek - var0;
      }
      kol.forEach((k) => { k.gb = grupBasi(G, k.j); });
      return { b, kol, G, gen: kol.reduce((t, k) => t + k.w + k.wd, 0), n: kol.reduce((t, k) => t + (k.dk ? 2 : 1), 0) };
    });
    const IW = Math.ceil(Math.max(440, ...T.map((t) => t.gen), olcS(buyuk(m.baslik), 19, true) + PY * 2 + 8));
    for (const t of T) {
      const fazla = IW - t.gen, g = t.gen; if (fazla <= 0) continue;
      t.kol.forEach((k) => { k.w += Math.floor((fazla * (k.w + k.wd)) / g); });
      t.kol[0].w += IW - t.kol.reduce((s, k) => s + k.w + k.wd, 0);
    }
    // 2) tam genişlikte tek hücreli satırlar (başlık, seçim, not)
    const bant = (n, renk, hh, ek = '') => `<tr height="${hh}" style="height:${hh}px"><td colspan="${n}" height="${hh}" bgcolor="${renk}" style="height:${hh}px;padding:0;background:${renk};font-size:1px;line-height:${hh}px;mso-line-height-rule:exactly;${ek}">&nbsp;</td></tr>`;
    const serit = (n, ic, stil, zemin = R.kagit) => `<tr><td colspan="${n}" align="left" bgcolor="${zemin}" style="background:${zemin};padding:1px ${PY}px;text-align:left;white-space:nowrap;vertical-align:middle;mso-number-format:'\\@';${stil}">${ic}</td></tr>`;
    const yaz = (t) => u.esc(t), kw = R.kwh;
    function basliklar(n) {
      const ic = IW - PY * 2 - 6;
      let h = bant(n, R.murekkep, 5) + bant(n, R.kirmizi, 2) + bant(n, R.kagit, 8);
      if (m.ust) h += serit(n, yaz(buyuk(m.ust)), `${FC}font-size:12px;font-weight:bold;color:${R.murekkep};`);
      h += serit(n, yaz(buyuk(m.baslik)), `${FS}font-size:19px;font-weight:bold;color:${R.murekkep};`);
      for (const s of m.vurgu ? bolSatir(m.vurgu, ic, (t) => olcS(t, 15, true)) : []) h += serit(n, yaz(s), `${FS}font-size:15px;font-weight:bold;color:${R.vurguYazi};`);
      for (const s of m.alt ? bolSatir(m.alt, ic, (t) => olcC(t, 12)) : []) h += serit(n, yaz(s), `${FC}font-size:12px;font-weight:bold;color:${R.altYazi};`);
      if (m.birimler) h += serit(n, `üstteki rakam <b>${yaz(m.birimler[0])}</b> &nbsp;·&nbsp; altındaki <b style="color:${kw}">${yaz(m.birimler[1])}</b>`, `${FS}font-size:12px;color:${R.altYazi};`);
      if (m.ozellik) {
        // ekrandaki seçimler: yan yana, sığmayan alt satıra
        h += bant(n, R.kagit, 5);
        const st = [[]]; let gen = 0;
        for (const [a, d] of m.ozellik) {
          const aw = olcS(buyuk(a), 11.5, true) + 8, l = bolSatir(d, ic - aw - 10, (t) => olcS(t, 12)), w = aw + olcS(l[0], 12) + 26;
          if (gen && (gen + w > ic || l.length > 1)) { st.push([]); gen = 0; }
          st[st.length - 1].push([a, l[0]]); gen += w;
          l.slice(1).forEach((x) => { st.push([['', x]]); gen = ic; });
        }
        for (const l of st) h += serit(n, l.map(([a, d]) => `${a ? `<b style="color:${R.murekkep};font-size:11.5px">${yaz(buyuk(a))}</b>&nbsp; ` : ''}${yaz(d)}`).join(' &nbsp;&nbsp;&nbsp;&nbsp; '), `${FS}font-size:12px;color:${R.altYazi};border-left:4px solid ${R.kirmizi};`, R.altZemin);
      }
      return h + bant(n, R.kagit, 8);
    }
    function dipler(n) {
      let h = bant(n, R.kagit, 7);
      for (const s of m.not ? bolSatir(m.not, IW - PY * 2 - 6, (t) => olcC(t, 11.5)) : []) h += serit(n, yaz(s), `${FC}font-size:11.5px;color:${R.soluk};`);
      return h + `<tr><td colspan="${n}" align="right" bgcolor="${R.kagit}" style="background:${R.kagit};${FC}font-size:11px;color:${R.silik};padding:2px ${PY}px 6px;text-align:right;white-space:nowrap;mso-number-format:'\\@'">Gaz Takip Programı · ${tarihYazi()}</td></tr>`;
    }
    // 3) tablolar
    let h = `<div style="${FS}font-size:13px;color:${R.murekkep}">`;
    T.forEach((t, ti) => {
      const { b, kol, n } = t, sonK = kol.length - 1;
      if (ti) h += '<p style="margin:0;font-size:6px;line-height:8px;mso-line-height-rule:exactly">&nbsp;</p>';
      h += `<table cellspacing="0" cellpadding="0" border="0" width="${IW}" style="border-collapse:collapse;width:${IW}px;${FS}font-size:13px;color:${R.murekkep};background:${R.kagit}"><colgroup>${kol.map((k) => (k.dk ? (k.sol ? `<col width="${k.w}" style="width:${k.w}px"><col width="${k.wd}" style="width:${k.wd}px">` : `<col width="${k.wd}" style="width:${k.wd}px"><col width="${k.w}" style="width:${k.w}px">`) : `<col width="${k.w}" style="width:${k.w}px">`)).join('')}</colgroup>`;
      h += ti ? bant(n, R.kagit, 6) : basliklar(n);
      if (b.baslik) { for (const s of bolSatir(buyuk(b.baslik), IW - PY * 2 - 6, (x) => olcC(x, 12))) h += serit(n, yaz(s), `${FC}font-size:12px;font-weight:bold;color:${R.kirmizi};`); h += bant(n, R.kagit, 4); }
      // sütun başlıkları: koyu zemin, altında kırmızı çizgi
      const bn = Math.max(...kol.map((k) => k.bsl.length)), G = t.G;
      const basHucre = (k, x, dik, ek) => `${FS}width:${k.w + k.wd}px;background:${R.murekkep};padding:0 ${PY}px;text-align:${k.sol ? 'left' : 'right'};vertical-align:${dik};white-space:nowrap;${x.alt ? 'color:#d9c2a5;font-weight:normal;font-size:10.5px;' : `color:${R.kagit};font-weight:bold;font-size:11.5px;`}${k.j === 0 ? `border-left:${sinir};` : k.gb ? `border-left:2px solid ${R.kagit};` : ''}${k.j === sonK ? `border-right:${sinir};` : ''}${ek}mso-number-format:'\\@'`;
      if (G) {
        // v75: grup bandı (Gaz hacmi · Sm3 / Tutar · TL); grubu olmayan sütunun adı iki satırı kaplar
        h += '<tr height="22" style="height:22px">' + G.map((g) => {
          const ks = kol.slice(g.bas, g.son + 1), n2 = ks.reduce((a, k) => a + (k.dk ? 2 : 1), 0), w = ks.reduce((a, k) => a + k.w + k.wd, 0), k0 = ks[0];
          if (!g.ad) return ks.map((k) => `<td${k.dk ? ' colspan="2"' : ''} rowspan="${bn + 1}" align="${k.sol ? 'left' : 'right'}" valign="middle" width="${k.w + k.wd}" bgcolor="${R.murekkep}" style="${basHucre(k, {}, 'middle', `border-bottom:3px solid ${R.kirmizi};`)}">${k.bsl.map((x) => (x.alt ? `<span style="color:#d9c2a5;font-weight:normal;font-size:10.5px">${yaz(x.t)}</span>` : yaz(x.t))).join('<br>')}</td>`).join('');
          const z = grupRenk(g), sol = k0.j === 0 ? `border-left:${sinir};` : `border-left:2px solid ${R.kagit};`, sag = ks[ks.length - 1].j === sonK ? `border-right:${sinir};` : '';
          return `<td colspan="${n2}" align="center" valign="middle" width="${w}" bgcolor="${z}" style="${FS}width:${w}px;background:${z};color:#ffffff;font-weight:bold;font-size:12px;text-align:center;vertical-align:middle;white-space:nowrap;padding:0 ${PY}px;${sol}${sag}border-bottom:1px solid ${R.kagit};mso-number-format:'\\@'">${yaz(g.ad)}</td>`;
        }).join('') + '</tr>';
      }
      const tekG = (k) => G && !(grupOf(G, k.j) || {}).ad;
      for (let i = 0; i < bn; i++) {
        const yuk = bn === 1 ? 27 : i === 0 ? 20 : 19, dik = bn === 1 ? 'middle' : i === 0 ? 'bottom' : 'top';
        h += `<tr height="${yuk}" style="height:${yuk}px">` + kol.map((k) => {
          if (tekG(k)) return '';
          const x = k.bsl[i - (bn - k.bsl.length)] || { t: '' };
          return `<td${k.dk ? ' colspan="2"' : ''} align="${k.sol ? 'left' : 'right'}" valign="${dik}" width="${k.w + k.wd}" bgcolor="${R.murekkep}" style="${basHucre(k, x, dik, i === bn - 1 ? `border-bottom:3px solid ${R.kirmizi};` : '')}">${yaz(x.t)}</td>`;
        }).join('') + '</tr>';
      }
      let z = 0;
      b.satirlar.forEach((s, si) => {
        const tip = s.tip || '', hc = s.h.map(hucre), son = si === b.satirlar.length - 1;
        let zemin = R.govde, renk = R.murekkep, kalin = false, boy = 13;
        if (tip === 'grup') { zemin = R.grup; kalin = true; z = 0; } else if (tip === 'oran') { zemin = R.altZemin; kalin = true; boy = 12; z = 0; } else if (tip === 'toplam') { zemin = R.toplam; kalin = true; } else if (tip === 'vurgu') { zemin = R.vurgu; renk = R.vurguYazi; kalin = true; z++; } else { zemin = z % 2 ? R.zebra : R.govde; z++; }
        const gk = satirRenk(s, z); if (gk) { zemin = gk.zemin; renk = gk.renk || renk; }
        // alt alta satırlar: rakam · kWh · oran
        const kat = ['y']; if (hc.some((c) => c.y2)) kat.push('y2'); if (altta && hc.some((c) => c.d)) kat.push('d');
        kat.forEach((ne, ki) => {
          const ilk = ki === 0, dip = ki === kat.length - 1;
          const ustC = ilk && tip === 'toplam' ? `border-top:${sinir};` : ilk && s.ust ? `border-top:2px solid ${R.basCizgi};` : '';
          const altC = dip ? (son ? `border-bottom:${sinir};` : `border-bottom:1px solid ${R.cizgi};`) : '';
          // yükseklik satıra yazılır, hücreye üst / alt boşluk verilmez: Word ikisini toplar, Excel boşluğu görmez
          const yuk = kat.length === 1 ? 25 : ilk || dip ? 21 : 16, dik = kat.length === 1 ? 'middle' : ilk ? 'bottom' : 'top';
          h += `<tr height="${yuk}" style="height:${yuk}px">`;
          kol.forEach((k) => {
            const c = hc[k.j] || hucre(''), zm = c.vurgu ? R.vurgu : zemin;
            const sc = k.j === 0 ? `border-left:${tip === 'vurgu' ? `4px solid ${R.kirmizi}` : sinir};` : k.gb ? `border-left:2px solid ${R.murekkep};` : '', gc = k.j === sonK ? `border-right:${sinir};` : `border-right:1px solid ${R.dikey};`;
            const hiza = k.sol ? 'left' : 'right', dolgu = `padding:0 ${PY}px 0 ${PY + (k.j === 0 && tip === 'alt' ? 14 : 0)}px;`;
            const ort = `background:${zm};white-space:nowrap;text-align:${hiza};vertical-align:${dik};${ustC}${altC}`;
            const td = (g, ic, st) => `<td align="${hiza}" valign="${dik}" width="${g}" bgcolor="${zm}" style="${FS}width:${g}px;${ort}${st}">${ic}</td>`;
            if (ne !== 'y') {
              const y = c[ne] || '', rk = ne === 'y2' ? kw : oranRengi(c.dTip), st = `font-size:${ne === 'y2' ? 11.5 : 11}px;font-weight:bold;color:${rk};${y ? excelBicim(y) : ''}`;
              if (k.dk) { h += k.sol ? td(k.w, y ? yaz(y) : '', dolgu + sc + st) + td(k.wd, '', gc) : td(k.wd, '', sc) + td(k.w, y ? yaz(y) : '', dolgu + gc + st); return; }
              h += td(k.w, y ? yaz(y) : '', dolgu + sc + gc + st);
              return;
            }
            const rk = c.oran ? oranRengi(c.oran) : c.vurgu ? R.vurguYazi : c.soluk ? R.pasif : k.j === 0 && tip === 'alt' ? R.altYazi : renk;
            const st = `font-size:${c.oran ? 12 : boy}px;font-weight:${kalin || c.kalin || c.vurgu || c.oran ? 'bold' : 'normal'};color:${rk};${c.y ? excelBicim(c.y) : ''}`;
            const ic = (c.nokta ? `<span style="color:${c.nokta}">&#9679;</span>&nbsp;` : '') + yaz(c.y);
            if (!k.dk) { h += td(k.w, ic, dolgu + sc + gc + st); return; }
            // oran, resimdeki gibi: sağa dayalı rakamın solunda, sola dayalı yazının sağında
            const ds = `padding:0 4px 0 ${k.sol ? 2 : 8}px;font-size:11px;font-weight:bold;color:${c.d ? oranRengi(c.dTip) : R.silik};mso-number-format:'\\@';`;
            h += k.sol ? td(k.w, ic, dolgu + sc + st) + td(k.wd, yaz(c.d || ''), ds + gc) : td(k.wd, yaz(c.d || ''), ds + sc) + td(k.w, ic, dolgu + gc + st);
          });
          h += '</tr>';
        });
      });
      if (ti === T.length - 1) h += dipler(n);
      h += '</table>';
    });
    return h + '</div>';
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
    if (m.birimler) l.push(`_${m.birimler.join(' / ')}_`);
    for (const [a, d] of m.ozellik || []) l.push(`${a}: ${d}`);
    const deger = (x) => (x.y || '–') + (x.y2 ? ` / ${x.y2}` : '') + (x.d ? ` (${x.d})` : '');
    for (const b of tablolar(m)) {
      l.push('');
      if (b.baslik) l.push(`*${buyuk(b.baslik)}*`);
      // çok kolonlu tabloda kolon adları bir kez yazılır, her satır tek satır: "ad: d1 | d2 | d3"
      const G = grupAl(b.kolonlar), parca = (dizi, f) => (G ? G.filter((g) => g.son > 0).map((g) => (f ? f(g) : '') + dizi.slice(Math.max(1, g.bas), g.son + 1).join(' | ')).join('  ‖  ') : dizi.slice(1).join(' | '));
      const kAd = b.kolonlar.map((k) => k.ad + (k.alt ? ` (${k.alt})` : ''));
      if (b.kolonlar.length > 2) l.push(`_${parca(kAd, (g) => (g.ad ? g.ad + ': ' : ''))}_`);
      for (const s of b.satirlar) {
        const c = s.h.map(hucre);
        const kal = kalinSatir(s.tip);
        if (s.tip === 'toplam') l.push('──────────');
        const ad = kal ? `*${c[0].y}*` : (s.tip === 'alt' ? '   ' : '') + c[0].y;
        const degerler = G ? parca(c.map(deger)) : (s.tip === 'toplam' ? c.slice(1).filter((x) => x.y) : c.slice(1)).map(deger).join(' | ');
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
    // resim beyaz kâğıttır: stiller okunurken gece renkleri ve geçişler kapalı durur
    const kok = document.documentElement, gece = kok.classList.contains('gece');
    kok.classList.add('gecissiz'); if (gece) kok.classList.remove('gece');
    a.forEach((e, i) => {
      const s = getComputedStyle(e);
      for (const z of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linejoin', 'opacity', 'display']) b[i].style.setProperty(z, s.getPropertyValue(z));
      if (e.tagName === 'text' && s.display !== 'none') {
        const parca = Array.from(e.childNodes).filter((n) => n.textContent).map((n) => { const st = n.nodeType === 1 ? getComputedStyle(n) : s; return { t: n.textContent, f: `${st.fontWeight} ${st.fontSize} "Segoe UI", system-ui, sans-serif`, renk: st.fill }; });
        yazilar.push({ x: +e.getAttribute('x') || 0, y: +e.getAttribute('y') || 0, hiza: s.textAnchor, parca, hale: s.stroke !== 'none' ? { renk: s.stroke, w: parseFloat(s.strokeWidth) || 0 } : null });
      }
    });
    if (gece) kok.classList.add('gece');
    getComputedStyle(kok).color; kok.classList.remove('gecissiz');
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
    y2: `600 10px ${FB}`, birim: `500 11px ${FB}`, birimK: `700 11px ${FB}`,
    kol: `700 9.5px ${FB}`, grup: `800 10.5px ${FB}`, kolAlt: `500 9px ${FB}`, hucre: `500 12px ${FB}`, kalin: `700 12px ${FB}`, toplam: `800 12.5px ${FB}`, d: `700 9.5px ${FB}`, oran: `700 11px ${FB}`, ozet: `500 11px ${FB}`, ozetAd: `800 10.5px ${FB}`,
    not: `400 10px ${FD}`, imza: `400 9.5px ${FD}`,
  };
  P.resim = async function (m) {
    temaSec(m);
    const RR = R; // resim hazırlanırken başka sayfanın teması seçilirse renkler karışmasın
    try { await Promise.all([`800 18px Montserrat`, `500 12px Montserrat`, `700 12px Montserrat`, `400 11px "Courier Prime"`, `700 11px "Courier Prime"`].map((f) => document.fonts.load(f))); } catch (e) { /* yedek yazı tipi */ }
    const PAD = 20, HX = 9, MIN = 440, altta = !!m.oranAltta, SAT = 24, SAT2 = 33, SAT3 = 44;
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const olc = (f, t) => { x.font = f; return x.measureText(String(t)).width; };
    const hf = (s, cc) => (cc.oran || s.tip === 'oran' ? YT.oran : s.tip === 'toplam' ? YT.toplam : kalinSatir(s.tip) || cc.kalin || cc.vurgu ? YT.kalin : YT.hucre);
    /** uzun kolon başlığını iki satıra böler (en dengeli boşluktan) */
    function bol(t, hedef) {
      if (olc(YT.kol, t) <= Math.max(hedef, 64)) return [t];
      const p = t.match(/\([^)]*\)|\S+/g); // parantez içi ("(MN TL)") bölünmez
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
          if (cc.y2) ww = Math.max(ww, olc(YT.y2, cc.y2));
          if (cc.nokta) ww += 13;
          if (j === 0 && s.tip === 'alt') ww += 14;
          w = Math.max(w, ww);
        }
        const satirlar = k.alt ? [buyuk(k.ad)] : bol(buyuk(k.ad), w);
        w = Math.max(w, ...satirlar.map((t) => olc(YT.kol, t)), k.alt ? olc(YT.kolAlt, k.alt) : 0);
        return { w: Math.ceil(w) + HX * 2, satirlar, alt: k.alt, sol: sola(k, j) };
      });
      const basY = kol.some((k) => k.satirlar.length > 1 || k.alt) ? 34 : 24;
      // v75: sütun grupları: başlık bandı sığsın, grup başlarında kalın ayırıcı
      const GR = grupAl(b.kolonlar);
      for (const g of GR || []) {
        if (!g.ad) continue;
        const ks = kol.slice(g.bas, g.son + 1), var0 = ks.reduce((t, k) => t + k.w, 0), gerek = Math.ceil(olc(YT.grup, g.ad)) + HX * 2 + 4;
        if (var0 < gerek) ks[ks.length - 1].w += gerek - var0;
      }
      kol.forEach((k, j) => { k.gb = grupBasi(GR, j); k.tek = !!GR && !(grupOf(GR, j) || {}).ad; });
      const gen = kol.reduce((t, k) => t + k.w, 0);
      return { b, kol, basY, gen, G: GR, grY: GR ? 21 : 0 };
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
      if (m.birimler) {
        let bx = PAD; const by = y + 8;
        for (const [t, f, renk] of [['üstteki rakam ', YT.birim, R.altYazi], [m.birimler[0], YT.birimK, R.murekkep], ['  ·  altındaki ', YT.birim, R.altYazi], [m.birimler[1], YT.birimK, R.kwh]]) { yaz(t, f, renk, bx, by); bx += olc(f, t); }
        y += 17;
      }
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
        const grY = t.grY, basTop = grY + t.basY;
        kutu(R.murekkep, PAD, y, t.gen, basTop);
        let px = PAD;
        // v75: grup bandı (Gaz hacmi · Sm3 / Tutar · TL)
        for (const g of t.G || []) {
          const ks = t.kol.slice(g.bas, g.son + 1), gx = PAD + t.kol.slice(0, g.bas).reduce((a, k) => a + k.w, 0), gw = ks.reduce((a, k) => a + k.w, 0);
          if (!g.ad) continue;
          kutu(grupRenk(g), gx, y, gw, grY - 1);
          yaz(g.ad, YT.grup, '#FFFFFF', gx + gw / 2, y + grY / 2, 'center');
        }
        for (const k of t.kol) {
          const l = k.satirlar.map((s) => [s, YT.kol, R.kagit]).concat(k.alt ? [[k.alt, YT.kolAlt, '#CFE3FA']] : []), n = l.length;
          const orta = k.tek ? y + basTop / 2 : y + grY + t.basY / 2;
          l.forEach(([s, f, renk], i) => yaz(s, f, renk, k.sol ? px + HX : px + k.w - HX, orta + (i - (n - 1) / 2) * 12, k.sol ? 'left' : 'right'));
          if (k.gb) kutu(R.kagit, px - 1, y, 2, basTop);
          px += k.w;
        }
        y += basTop;
        kutu(R.kirmizi, PAD, y, t.gen, 2); y += 2;
        const govdeUst = y;
        let z = 0;
        for (const s of t.b.satirlar) {
          const hc = s.h.map(hucre), y2 = hc.some((q) => q.y2), dAlt = altta && hc.some((q) => q.d), iki = y2 || dAlt;
          const sh = y2 && dAlt ? SAT3 : iki ? SAT2 + (s.tip === 'toplam' ? 2 : 0) : s.tip === 'toplam' ? SAT + 4 : s.tip === 'oran' ? 21 : SAT, dY = y2 ? 24 : 13;
          let zemin;
          if (s.tip === 'grup') { zemin = R.grup; z = 0; }
          else if (s.tip === 'oran') { zemin = R.altZemin; z = 0; }
          else if (s.tip === 'toplam') zemin = R.toplam;
          else if (s.tip === 'vurgu') { zemin = R.vurgu; z++; }
          else { zemin = z % 2 ? R.zebra : R.govde; z++; }
          const gk = satirRenk(s, z); if (gk) zemin = gk.zemin;
          kutu(zemin, PAD, y, t.gen, sh);
          if (s.tip === 'toplam') kutu(R.murekkep, PAD, y, t.gen, 1.5);
          else kutu(R.cizgi, PAD, y + sh - 1, t.gen, 1);
          px = PAD;
          const orta = y + (iki ? 12 : sh / 2) + (s.tip === 'toplam' ? 1 : 0);
          t.kol.forEach((k, j) => {
            const cc = hc[j];
            if (cc.vurgu) kutu(R.vurgu, px, y, k.w, sh - 1);
            const renk = cc.oran ? oranRengi(cc.oran) : cc.vurgu || s.tip === 'vurgu' ? R.vurguYazi : cc.soluk ? R.pasif : j === 0 && s.tip === 'alt' ? R.altYazi : (gk && gk.renk) || R.murekkep;
            const f = hf(s, cc);
            const dRenk = oranRengi(cc.dTip);
            if (k.sol) {
              let tx = px + HX + (j === 0 && s.tip === 'alt' ? 14 : 0);
              if (cc.nokta && !kuru) { x.fillStyle = cc.nokta; x.beginPath(); x.arc(tx + 4, orta, 3.5, 0, Math.PI * 2); x.fill(); }
              if (cc.nokta) tx += 13;
              yaz(cc.y, f, renk, tx, orta);
              if (cc.d) yaz(cc.d, YT.d, dRenk, altta ? tx : tx + olc(f, cc.y) + 6, altta ? orta + dY : orta);
              if (cc.y2) yaz(cc.y2, YT.y2, R.kwh, tx, orta + 13);
            } else {
              const sag = px + k.w - HX;
              yaz(cc.y, f, renk, sag, orta, 'right');
              if (cc.d) yaz(cc.d, YT.d, dRenk, altta ? sag : sag - olc(f, cc.y) - 6, altta ? orta + dY : orta, 'right');
              if (cc.y2) yaz(cc.y2, YT.y2, R.kwh, sag, orta + 13, 'right');
            }
            px += k.w;
          });
          if (s.ust && y > govdeUst) kutu(R.basCizgi, PAD, y - 1, t.gen, 1.5);
          if (s.tip === 'vurgu') kutu(R.kirmizi, PAD, y, 3, sh - 1);
          y += sh;
        }
        // sütun çizgileri ve koyu dış çerçeve
        px = PAD;
        t.kol.slice(0, -1).forEach((k, i) => { px += k.w; if (t.kol[i + 1].gb) kutu(R.murekkep, px - 1, govdeUst, 2, y - govdeUst); else kutu(R.dikey, px - 1, govdeUst, 1, y - govdeUst); });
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
  //  Excel dosyası (v50): paylaşılan tablonun aynısı; aynı başlık, renkler ve satır türleri, rakamlar gerçek sayı.
  //  Hücredeki ikinci rakam (kWh) ve değişim oranı yanında kendi sütununda yer alır
  // ---------------------------------------------------------------------
  const BIRIM = /^(mn|milyon|bin|mlr|milyar)?\s*(TL\/Sm3|TL\/kWh|TL|Sm3|kWh|adet)?$/i;
  /** Gösterilen rakamı ("1.234,56", "%2,50", "▲ %1,2", "12,50 mn TL") sayıya ve aynı görünen Excel biçimine çevirir; rakam değilse null */
  function sayiCoz(y) {
    const p = String(y === null || y === undefined ? '' : y).trim().match(/^([▲▼])?\s*([+\-−])?\s*(%)?\s*([+\-−])?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?\s*(%)?(?:\s+(\S.{0,11}))?$/);
    if (!p) return null;
    const [, ok, is1, y1, is2, tam, kus, y2, birim] = p, rakam = tam.replace(/\./g, '');
    if ((rakam.length > 1 && rakam[0] === '0') || rakam.length + (kus || '').length > 15 || (birim && !BIRIM.test(birim))) return null;
    const yuzde = !!(y1 || y2), isaret = is1 || is2;
    let v = Number(rakam + (kus ? '.' + kus : ''));
    if (yuzde) v = Number((v / 100).toFixed((kus || '').length + 2));
    if ((isaret && isaret !== '+') || (ok === '▼' && !isaret)) v = -v;
    const g = (yuzde ? '%' : '') + (tam.includes('.') || rakam.length < 4 ? '#,##0' : '0') + (kus ? '.' + '0'.repeat(kus.length) : '') + (birim ? ` "${birim}"` : '');
    return { v, b: ok ? `"▲ "${g};"▼ "${g};${g}` : isaret === '+' ? `+${g};-${g};${g}` : `${g};-${g}` };
  }
  P.sayiCoz = sayiCoz;
  /** Paylaşım modelinden Excel sayfası (GT.xlsx.olustur girdisi) */
  /** Excel sütun harfi (0 → A) */
  const harf = (n) => { let t = ''; n++; while (n > 0) { const k = (n - 1) % 26; t = String.fromCharCode(65 + k) + t; n = Math.floor((n - 1) / 26); } return t; };
  P.excel = function (m) {
    temaSec(m);
    const satirlar = [], yukseklik = {}, gen = [], T = tablolar(m), birlesik = [];
    const yazi = (t, st, boy) => { if (boy) yukseklik[satirlar.length] = boy; satirlar.push(t ? [{ v: t, st: Object.assign({ r: R.murekkep }, st) }] : []); };
    if (m.ust) yazi(buyuk(m.ust), { k: 1, r: R.soluk, p: 9 });
    yazi(buyuk(m.baslik), { k: 1, p: 14 }, 22);
    if (m.vurgu) yazi(m.vurgu, { k: 1, p: 11, r: R.vurguYazi }, 18);
    if (m.alt) yazi(m.alt, { r: R.altYazi });
    for (const [a, d] of m.ozellik || []) yazi(`${a}: ${d}`, { r: R.altYazi });
    let basSatir = null;
    for (const b of T) {
      yazi('');
      if (b.baslik) yazi(buyuk(b.baslik), { k: 1, r: R.vurguYazi });
      // sütunlar: rakam · ikinci rakam (kWh) · değişim
      const kol = [];
      b.kolonlar.forEach((k, j) => {
        const c = b.satirlar.map((s) => hucre(s.h[j])), sol = sola(k, j), ad = k.ad + (k.alt ? ` (${k.alt})` : '');
        const iki = c.some((x) => x.y2), d = c.some((x) => x.d), y = !d || c.some((x) => x.y);
        if (y) kol.push({ j, ne: 'y', sol, ad: ad + (iki && m.birimler ? ` (${m.birimler[0]})` : '') });
        if (iki) kol.push({ j, ne: 'y2', sol, ad: `${ad} (${m.birimler ? m.birimler[1] : 'kWh'})` });
        if (d) kol.push({ j, ne: 'd', sol: sol && !y, ad: y ? `${ad} · değişim` : ad });
      });
      // v75: sütun grupları (Gaz hacmi · Sm3 / Tutar · TL): üstte birleştirilmiş renkli bant, gruplar arasında kalın çizgi
      const G = grupAl(b.kolonlar), tekSutun = new Set();
      kol.forEach((k, i) => { k.gb = (i === 0 || kol[i - 1].j !== k.j) && grupBasi(G, k.j); });
      if (G) {
        const r1 = satirlar.length + 1;
        yukseklik[satirlar.length] = 19;
        for (const g of G) {
          const ix = kol.map((k, i) => (k.j >= g.bas && k.j <= g.son ? i : -1)).filter((i) => i >= 0);
          if (g.ad && ix.length > 1) birlesik.push(`${harf(ix[0])}${r1}:${harf(ix[ix.length - 1])}${r1}`);
          if (!g.ad && ix.length === 1) { tekSutun.add(ix[0]); birlesik.push(`${harf(ix[0])}${r1}:${harf(ix[0])}${r1 + 1}`); }
        }
        satirlar.push(kol.map((k, i) => {
          const g = grupOf(G, k.j), ad = !!(g && g.ad), ilk = ad && (i === 0 || grupOf(G, kol[i - 1].j) !== g);
          const st = { k: 1, r: '#ffffff', z: ad ? grupRenk(g) : R.murekkep, h: ad ? 'center' : k.sol ? 'left' : 'right', c: R.basCizgi, s: tekSutun.has(i) ? 1 : 0 };
          if (k.gb) st.sl = R.kagit;
          return { v: ilk ? g.ad : tekSutun.has(i) ? buyuk(k.ad) : '', st };
        }));
      }
      basSatir = satirlar.length;
      const satirSay = kol.map((k) => {
        // v75: kısa başlık ("LNG / CNG", en çok 12 harf) tek satırda kalsın; uzunsa en uzun sözcük
        const en = String(k.ad).length <= 12 ? String(k.ad).length : Math.max(...String(k.ad).split(/\s+/).map((x) => x.length), 0);
        return { en, boy: String(k.ad).length };
      });
      satirlar.push(kol.map((k, i) => ({ v: tekSutun.has(i) ? '' : buyuk(k.ad), st: Object.assign({ k: 1, r: '#ffffff', z: R.murekkep, h: k.sol ? 'left' : 'right', c: R.basCizgi, s: 1 }, k.gb ? { sl: R.kagit } : {}) })));
      let z = 0;
      const enler = kol.map((k, i) => Math.max(7, satirSay[i].en * 1.25));
      for (const s of b.satirlar) {
        const tip = s.tip || '';
        let zemin = R.govde, renk = R.murekkep, kalin = false;
        if (tip === 'grup') { zemin = R.grup; kalin = true; z = 0; } else if (tip === 'oran') { zemin = R.altZemin; kalin = true; z = 0; } else if (tip === 'toplam') { zemin = R.toplam; kalin = true; } else if (tip === 'vurgu') { zemin = R.vurgu; renk = R.vurguYazi; kalin = true; z++; } else { zemin = z % 2 ? R.zebra : R.govde; z++; }
        const gk = satirRenk(s, z); if (gk) { zemin = gk.zemin; renk = gk.renk || renk; }
        satirlar.push(kol.map((k, i) => {
          const c = hucre(s.h[k.j]), ham = c[k.ne], sayi = sayiCoz(ham), oran = k.ne === 'd' ? c.dTip : c.oran;
          const st = { z: c.vurgu ? R.vurgu : zemin, c: R.dikey, h: k.sol ? 'left' : 'right', r: oran ? oranRengi(oran) : k.ne === 'y2' ? R.kwh : c.vurgu ? R.vurguYazi : c.soluk ? R.pasif : renk };
          if (kalin || c.kalin || c.vurgu || oran) st.k = 1;
          if (tip === 'alt' && k.j === 0 && k.ne === 'y') st.g = 1;
          if (tip === 'toplam') st.u = R.murekkep; else if (s.ust) st.u = R.basCizgi;
          if (sayi) st.b = sayi.b;
          if (k.gb) st.sl = R.murekkep;
          enler[i] = Math.max(enler[i], String(ham || '').length * (st.k ? 1.12 : 1) + (st.g ? 3 : 1.5));
          return { v: sayi ? sayi.v : ham || '', st };
        }));
      }
      enler.forEach((e, i) => { gen[i] = Math.max(gen[i] || 0, Math.min(60, Math.ceil(e + 1))); });
      for (const g of G || []) {
        if (!g.ad) continue;
        const ix = kol.map((k, i) => (k.j >= g.bas && k.j <= g.son ? i : -1)).filter((i) => i >= 0), var0 = ix.reduce((t, i) => t + gen[i], 0), gerek = Math.ceil(g.ad.length * 1.12) + 3;
        if (ix.length && var0 < gerek) gen[ix[ix.length - 1]] += gerek - var0;
      }
      // başlık satırı: ad sütuna sığmıyorsa satırlara bölünür, yüksekliği ona göre
      kol.forEach((k, i) => { k.kat = bolSatir(buyuk(k.ad), gen[i] * 0.82, (t) => t.length).length; });
      yukseklik[basSatir] = 8 + 13 * Math.max(...kol.map((k) => k.kat));
    }
    yazi('');
    if (m.not) for (const s of bolSatir(m.not, 110, (t) => t.length)) yazi(s, { r: R.soluk, p: 9 });
    yazi(`Gaz Takip Programı · ${tarihYazi()}`, { r: R.silik, p: 9 });
    return { ad: m.baslik, satirlar, yukseklik, genislik: gen, birlesik, baslikSatiri: T.length === 1 && T[0].satirlar.length > 20 ? basSatir : null, filtre: false, izgara: false, sigdir: true };
  };

  // ---------------------------------------------------------------------
  //  Paylaş menüsü: Tablo · Resim · WhatsApp · E-posta · Excel (WhatsApp / E-posta / Kaydet) · Resmi indir · Paylaş…
  // ---------------------------------------------------------------------
  const dosyaAdi = (m) => String(m.dosya || m.baslik || 'gaz-takip').toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (h) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[h]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const XLSX_TUR = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  /** Resmi panoya yazar. Blob yerine söz (Promise) verilir: yazma tıklamanın hemen içinde başlar (Safari / iPhone bunu ister) */
  async function resimPanoya(soz) {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': soz })]); return true; } catch (e) { return false; }
  }
  /** Telefon / tablet: WhatsApp'a paylaşım ekranıyla gönderilir; masaüstünde panoya kopyalanıp uygulama açılır */
  const mobil = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  /** Bağlantıyı açar (uygulama adresi, mailto ya da wa.me); son adres sınama için saklanır */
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
  const paylasir = (dosya) => { try { return !!(dosya && navigator.share && navigator.canShare && navigator.canShare({ files: [dosya] })); } catch (e) { return false; } };
  /** Paylaşım penceresi. 'oldu' | 'vazgecti' | 'olmadi' (cihaz bu dosya türünü paylaştırmıyor) */
  async function pencere(veri) {
    try { await navigator.share(veri); return 'oldu'; } catch (e) { return e && e.name === 'AbortError' ? 'vazgecti' : 'olmadi'; }
  }
  const resimPaylasimi = () => paylasir(new File([new Blob(['x'], { type: 'image/png' })], 'a.png', { type: 'image/png' }));

  /** E-posta taslağı (.eml): açılınca gönderilmemiş ileti olarak gelir (X-Unsent), Excel ektedir, tablo iletinin içindedir */
  function iletiTaslagi(m, xlsx, ad) {
    const b64 = (bayt) => { let s = ''; for (let i = 0; i < bayt.length; i += 0x8000) s += String.fromCharCode.apply(null, bayt.subarray(i, i + 0x8000)); return btoa(s); };
    const kod = (t) => b64(new TextEncoder().encode(t)), satir = (s) => s.replace(/.{76}(?=.)/g, '$&\r\n');
    // konu: her parçası en çok 75 karakterlik kodlu sözcükler (harf ortadan bölünmez)
    const konu = []; let p = '';
    for (const h of kisaYazi(m)) { if (new TextEncoder().encode(p + h).length > 42) { konu.push(p); p = ''; } p += h; }
    konu.push(p);
    const say = tablolar(m).reduce((t, b) => t + b.satirlar.length, 0);
    const govde = `<html><body style="font-family:'Segoe UI',Calibri,Arial,sans-serif;font-size:14px"><p>Merhaba,</p><p>${u.esc(kisaYazi(m))} tablosu ektedir.</p>${say <= 80 ? P.html(m) : ''}<p>&nbsp;</p></body></html>`;
    const sinir = '=_gaz_takip_' + Date.now().toString(36);
    return new Blob([[
      `Subject: ${konu.map((k) => `=?UTF-8?B?${kod(k)}?=`).join('\r\n ')}`, 'X-Unsent: 1', 'MIME-Version: 1.0', `Content-Type: multipart/mixed; boundary="${sinir}"`, '',
      `--${sinir}`, 'Content-Type: text/html; charset="utf-8"', 'Content-Transfer-Encoding: base64', '', satir(kod(govde)),
      `--${sinir}`, `Content-Type: ${XLSX_TUR}; name="${ad}.xlsx"`, 'Content-Transfer-Encoding: base64', `Content-Disposition: attachment; filename="${ad}.xlsx"`, '', satir(b64(xlsx)),
      `--${sinir}--`, '',
    ].join('\r\n')], { type: 'message/rfc822' });
  }

  /** Excel dosyasını gönderir ya da kaydeder: yol = 'whatsapp' | 'eposta' | 'kaydet'.
      v75: bilgisayardaki tarayıcı (Windows'ta Edge / Chrome) Excel dosyasını paylaşım ekranına vermiyor ("Permission denied");
      bu yüzden bilgisayarda e-posta Outlook taslağı (.eml, Excel ekli), WhatsApp indirme + uygulama ile gider. Taslak tıklamanın içinde,
      beklemeden hazırlanır (tarayıcı indirmeyi tıklamaya bağlı sayar) */
  async function excelIslem(yol, m) {
    const ad = dosyaAdi(m), sf = P.excel(m);
    if (yol === 'eposta' && !mobil()) {
      u.indir(ad + '.eml', iletiTaslagi(m, GT.xlsx.olustur([sf], true), ad));
      u.toast('E-posta taslağı indi. Tarayıcının İndirilenler balonunda dosyayı açın: Outlook\'ta Excel ekli yeni ileti açılır, alıcıyı yazıp gönderin. İpucu: dosyanın ⋯ menüsünden bir kez "Bu tür dosyaları her zaman aç"ı seçerseniz taslak her seferinde kendiliğinden açılır.', 'ok', 16000);
      return;
    }
    const blob = GT.xlsx.olustur([sf]);
    if (yol === 'kaydet') { u.indir(ad + '.xlsx', blob); u.toast(mobil() ? 'Excel dosyası kaydedildi.' : 'Excel dosyası indi: tarayıcının İndirilenler balonundan açın.', 'ok', 8000); return; }
    if (mobil()) {
      // telefonda dosyanın kendisi paylaşım ekranına gider: WhatsApp / Mail orada seçilir
      const dosya = new File([blob], ad + '.xlsx', { type: XLSX_TUR });
      if (paylasir(dosya) && await pencere({ files: [dosya], title: kisaYazi(m) }) !== 'olmadi') return;
      u.indir(ad + '.xlsx', blob);
      u.toast(`Bu telefon Excel'i doğrudan göndermiyor; dosya indirildi. ${yol === 'whatsapp' ? 'WhatsApp' : 'E-posta'} içinde ataçla ekleyin.`, 'uyari', 9000);
      return;
    }
    u.indir(ad + '.xlsx', blob);
    adresAc('whatsapp://send?text=' + encodeURIComponent(kisaYazi(m)));
    u.toast('Excel indi, WhatsApp açılıyor. Sohbeti seçin, sonra tarayıcının İndirilenler balonundaki Excel dosyasını sohbete sürükleyin (ya da ataç › Belge). Bilgisayardaki tarayıcı dosyayı WhatsApp\'a kendisi ekleyemiyor; telefonda doğrudan gider.', 'ok', 16000);
  }

  /** hazir: menü açılınca başlatılan resim { soz, blob } (yoksa burada üretilir) */
  P.islem = async function (tur, m, hazir) {
    if (tur === 'tablo') {
      const ok = await u.kopyala(P.html(m), P.metin(m));
      u.toast(ok ? 'Tablo kopyalandı. E-posta, Excel veya Word\'e Ctrl+V ile yapıştırın.' : 'Kopyalanamadı', ok ? 'ok' : 'hata');
      return;
    }
    if (tur === 'eposta') {
      const ok = await u.kopyala(P.html(m), P.metin(m));
      adresAc('mailto:?subject=' + encodeURIComponent(kisaYazi(m)));
      u.toast(ok ? (mobil() ? 'Tablo kopyalandı. Açılan e-postaya yapıştırın.' : 'Tablo kopyalandı. Açılan e-postanın içine Ctrl+V ile yapıştırın.') : 'Tablo kopyalanamadı', ok ? 'ok' : 'hata', 7000);
      return;
    }
    if (/^excel-/.test(tur)) { await excelIslem(tur.slice(6), m); return; }
    const soz = hazir && hazir.soz ? hazir.soz : P.resim(m);
    if (tur === 'eposta-resim') {
      // v74: renkli resim e-postaya. Telefonda paylaşım ekranı; masaüstünde resim panoya, e-posta açılır (Ctrl+V)
      if (mobil()) {
        const blob = (hazir && hazir.blob) || await soz;
        if (!blob) { u.toast('Resim oluşturulamadı', 'hata'); return; }
        const dosya = new File([blob], dosyaAdi(m) + '.png', { type: 'image/png' });
        if (paylasir(dosya) && await pencere({ files: [dosya], title: kisaYazi(m) }) !== 'olmadi') return;
      }
      const ok = await resimPanoya(soz);
      if (!ok) {
        const blob = await soz;
        if (!blob) { u.toast('Resim oluşturulamadı', 'hata'); return; }
        u.indir(dosyaAdi(m) + '.png', blob);
      }
      adresAc('mailto:?subject=' + encodeURIComponent(kisaYazi(m)));
      u.toast(ok ? 'Resim kopyalandı, e-posta açılıyor: iletinin içine Ctrl+V ile yapıştırın.' : 'Resim panoya alınamadı, indirildi; e-postaya ataçla ekleyin.', ok ? 'ok' : 'uyari', 8000);
      return;
    }
    if (tur === 'resim') {
      if (await resimPanoya(soz)) { u.toast('Resim kopyalandı. Göndermek istediğiniz yerde Ctrl+V ile yapıştırın.', 'ok'); return; }
      const blob = await soz;
      if (!blob) { u.toast('Resim oluşturulamadı', 'hata'); return; }
      u.indir(dosyaAdi(m) + '.png', blob);
      u.toast('Bu tarayıcı resmi panoya alamadı; resim indirildi.', 'uyari');
      return;
    }
    if (tur === 'indir' || tur === 'paylas' || (tur === 'whatsapp' && mobil())) {
      const blob = (hazir && hazir.blob) || await soz;
      if (!blob) { u.toast('Resim oluşturulamadı', 'hata'); return; }
      if (tur === 'indir') { u.indir(dosyaAdi(m) + '.png', blob); u.toast('Resim kaydedildi (İndirilenler).', 'ok'); return; }
      const dosya = new File([blob], dosyaAdi(m) + '.png', { type: 'image/png' });
      if (paylasir(dosya) && await pencere({ files: [dosya], text: kisaYazi(m) }) !== 'olmadi') return;
      // resim paylaşılamıyorsa: tablo WhatsApp yazısı olarak gider / resim indirilir
      if (tur === 'whatsapp') adresAc('https://wa.me/?text=' + encodeURIComponent(P.metin(m)), true);
      else { u.indir(dosyaAdi(m) + '.png', blob); u.toast('Paylaşım penceresi açılamadı; resim indirildi.', 'uyari'); }
      return;
    }
    if (tur === 'whatsapp') {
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
  const kapat = () => {
    if (!acikMenu) return;
    const m = acikMenu.querySelector('.paylas-menu'); m.classList.add('gizli'); if (USTTE && m.matches(':popover-open')) m.hidePopover();
    acikMenu.querySelector('.paylas-btn').setAttribute('aria-expanded', 'false'); acikMenu = null;
  };
  document.addEventListener('click', (e) => { if (acikMenu && !acikMenu.contains(e.target)) kapat(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') kapat(); });

  /** Menü tarayıcının en üst katmanında açılır (popover): içinde bulunduğu kutu ya da pencere menüyü kesmez (v50).
      Desteklemeyen eski tarayıcıda kutunun içinde açılır */
  const USTTE = 'popover' in HTMLElement.prototype;
  /** Menü ekranın dışına taşmaz: altta yer yoksa yukarı açılır, o da yetmezse kendi içinde kayar */
  function yerlestir(d, menu) {
    if (USTTE && !menu.matches(':popover-open')) menu.showPopover(); // ekran ölçüsünden önce: kutunun içindeyken telefonda sayfayı genişletip ölçüyü bozuyordu
    const kok = document.documentElement, bosluk = 8, W = kok.clientWidth, H = Math.min(window.innerHeight, kok.clientHeight);
    menu.style.right = '0px'; menu.classList.remove('yukari'); menu.style.removeProperty('--pm-boy');
    if (USTTE) {
      menu.style.right = 'auto'; menu.style.left = '0px'; menu.style.top = '0px';
      const z = menu.currentCSSZoom || 1; // büyütülen ana sayfa kutularında (.olcekli) menü de büyür, konum ölçekle yazılır
      const r = menu.getBoundingClientRect(), b = d.getBoundingClientRect(), asagi = H - b.bottom - 4 - bosluk, yukari = b.top - 4 - bosluk;
      const ac = r.height > asagi && yukari > asagi, yer = Math.max(170, Math.floor(ac ? yukari : asagi)), boy = Math.min(r.height, yer);
      if (r.height > yer) menu.style.setProperty('--pm-boy', `${yer / z}px`);
      menu.style.left = `${Math.max(bosluk, Math.min(b.right, W - bosluk) - r.width) / z}px`;
      menu.style.top = `${Math.max(bosluk, Math.min(ac ? b.top - 4 - boy : b.bottom + 4, H - bosluk - boy)) / z}px`;
      return;
    }
    const r = menu.getBoundingClientRect();
    if (r.left < bosluk) menu.style.right = `${r.left - bosluk}px`;
    else if (r.right > W - bosluk) menu.style.right = `${r.right - (W - bosluk)}px`;
    let ust = 0, alt = H;
    for (let e = d.parentElement; e && e !== document.body; e = e.parentElement) {
      if (getComputedStyle(e).overflowY === 'visible') continue;
      const k = e.getBoundingClientRect(); ust = Math.max(ust, k.top); alt = Math.min(alt, k.bottom);
    }
    const b = d.getBoundingClientRect(), asagi = alt - b.bottom - 4 - bosluk, yukari = b.top - ust - 4 - bosluk;
    if (r.height <= asagi) return;
    if (yukari > asagi) menu.classList.add('yukari');
    const yer = Math.max(asagi, yukari);
    if (r.height > yer) menu.style.setProperty('--pm-boy', `${Math.max(170, Math.floor(yer))}px`);
  }
  /** Sayfa kayınca menü düğmesiyle birlikte gider; düğme ekrandan çıkınca kapanır */
  const izle = (e) => {
    if (!acikMenu || !USTTE) return;
    const m = acikMenu.querySelector('.paylas-menu'); if (e.target && e.target.nodeType === 1 && m.contains(e.target)) return;
    const b = acikMenu.getBoundingClientRect();
    if (!acikMenu.isConnected || b.bottom < 0 || b.top > window.innerHeight) kapat(); else { const y = m.scrollTop; yerlestir(acikMenu, m); m.scrollTop = y; }
  };
  document.addEventListener('scroll', izle, { capture: true, passive: true });
  window.addEventListener('resize', izle);

  /** Paylaş düğmesi + menüsü. modelFn: tıklanınca o anki tabloyu verir. o.ikon (v30, küçük kutular için): yazısız paylaş
      ikonu; o.ad: ikonun okunan adı ("Denizli: paylaş") */
  const PAY_SVG = GT.ikon('gonder');
  /** Başlıkların yazımı (v78): tablo, bölüm, sütun ve sütun grubu adlarında her kelime büyük harfle başlar (u.baslikYaz) */
  P.yazim = function (m) {
    if (!m) return m; const b = (s) => (typeof s === 'string' ? u.baslikYaz(s) : s);
    return Object.assign({}, m, { baslik: b(m.baslik), bolumler: (m.bolumler || []).map((x) => Object.assign({}, x, { baslik: b(x.baslik) }, x.kolonlar ? { kolonlar: x.kolonlar.map((k) => (typeof k === 'string' ? b(k) : Object.assign({}, k, { ad: b(k.ad) }, k.grup ? { grup: b(k.grup) } : {}))) } : {})) });
  };
  P.buton = function (modelFn0, yazi, o = {}) {
    const modelFn = () => P.yazim(modelFn0());
    const ic = o.ikon ? PAY_SVG : `${PAY_SVG}${u.esc(yazi || 'Paylaş')} ▾`, tel = mobil();
    const sec = (p, ad, alt, ik) => `<button type="button" role="menuitem" data-p="${p}">${GT.ikon(ik)}<b>${ad}</b><span>${alt}</span></button>`;
    const grup = (a, ad, alt, ik) => `<button type="button" role="menuitem" class="pm-excel" data-adim-ac="${a}" aria-haspopup="menu">${GT.ikon(ik)}<b>${ad}</b><span>${alt}</span><i class="pm-ok" aria-hidden="true">›</i></button>`;
    const geri = (ad) => `<button type="button" role="menuitem" class="pm-geri" data-adim-ac="ana" aria-label="Geri: paylaşma seçenekleri"><i aria-hidden="true">‹</i><b>${ad}</b></button>`;
    const d = u.el(`<span class="paylas${o.ikon ? ' ikonlu' : ''}"><button type="button" class="btn kucuk paylas-btn${o.ikon ? ' ikon' : ''}" aria-haspopup="menu" aria-expanded="false"${o.ikon ? ` aria-label="${u.esc((o.ad ? o.ad + ': ' : '') + 'paylaş (WhatsApp ya da e-posta: resim, Excel; Excel\'e al)')}"` : ''} title="WhatsApp ya da e-posta ile paylaş: renkli resim ya da Excel · Excel'e al">${ic}</button>
      <span class="paylas-menu gizli" role="menu" popover="manual">
        <span class="pm-adim" data-adim="ana">
          ${grup('whatsapp', 'WhatsApp', 'resim ya da Excel', 'mesaj')}
          ${grup('eposta', 'E-posta', 'resim ya da Excel', 'posta')}
          ${sec('excel-kaydet', "Excel'e al", tel ? 'Excel dosyası kaydedilir' : 'Excel dosyası iner, oradan açılır', 'excel')}
        </span>
        <span class="pm-adim gizli" data-adim="whatsapp">
          ${geri('WhatsApp')}
          ${sec('whatsapp', 'Resim', tel ? 'renkli tablo resmi WhatsApp\'a gönderilir' : 'renkli resim kopyalanır, WhatsApp açılır · Ctrl+V', 'resim')}
          ${sec('excel-whatsapp', 'Excel', tel ? 'Excel dosyası gönderilir' : 'Excel iner, WhatsApp açılır · dosyayı sohbete sürükleyin', 'excel')}
        </span>
        <span class="pm-adim gizli" data-adim="eposta">
          ${geri('E-posta')}
          ${sec('eposta-resim', 'Resim', tel ? 'renkli tablo resmi e-postayla gönderilir' : 'renkli resim kopyalanır, e-posta açılır · Ctrl+V', 'resim')}
          ${sec('excel-eposta', 'Excel', tel ? 'Excel dosyası gönderilir' : "Outlook'ta Excel ekli taslak açılır", 'excel')}
        </span>
      </span></span>`);
    const btn = d.querySelector('.paylas-btn'), menu = d.querySelector('.paylas-menu');
    let model = null, hazir = null;
    const adim = (ad) => {
      for (const a of menu.querySelectorAll('.pm-adim')) a.classList.toggle('gizli', a.dataset.adim !== ad);
      yerlestir(d, menu);
      const ilk = menu.querySelector(ad === 'ana' ? '.pm-adim:not(.gizli) button' : '.pm-adim:not(.gizli) [data-p]'); if (ilk) ilk.focus({ preventScroll: true });
    };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (acikMenu === d) { kapat(); return; }
      kapat();
      // resim menü açılırken hazırlanır: seçince panoya / paylaşıma beklemeden gider
      try {
        model = modelFn();
        hazir = { soz: P.resim(model), blob: null };
        const h = hazir; h.soz.then((b) => { h.blob = b; }, () => {});
      } catch (err) { model = null; hazir = null; }
      menu.classList.remove('gizli'); btn.setAttribute('aria-expanded', 'true'); acikMenu = d;
      adim('ana');
    });
    menu.addEventListener('click', async (e) => {
      const gec = e.target.closest('[data-adim-ac]');
      if (gec) { e.stopPropagation(); adim(gec.dataset.adimAc); return; }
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
