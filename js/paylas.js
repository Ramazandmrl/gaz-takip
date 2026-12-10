/* Gaz Takip Programı - tabloları renkli paylaşma
   Paylaş menüsünde üç seçenek var (kullanıcı istedi; başka seçenek yok):
   - Tablo kopyala: renkli HTML tablo (e-posta / Outlook, Excel, Word, Teams'e yapıştırınca renkleriyle gelir)
     + aynı kopyada WhatsApp biçimli düz metin (*kalın*)
   - Resim kopyala: programın kâğıt / siyah / kırmızı renkleriyle PNG, sade ve okunaklı boyutta
   - WhatsApp: masaüstünde resim panoya kopyalanır ve WhatsApp açılır (sohbeti seçip Ctrl+V);
     telefonda resim paylaşım ekranıyla WhatsApp'a gönderilir

   Model: { ust, baslik, alt, bolumler: [{ baslik, kolonlar: [{ ad, sol }], satirlar: [{ tip, h: [hücre…] }] }], not, dosya }
   hücre: metin ya da { y: 'gösterilen metin', d: '▲ %2,50' (küçük değişim), dTip: 'artis'|'azalis', vurgu, kalin, soluk, nokta: '#renk' }
   satır tipi: '' | 'grup' (koyu zemin) | 'alt' (girintili) | 'toplam' (üstte kalın çizgi) | 'vurgu' (kırmızı) */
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
      cizgi: '#e0d8c7', cerceve: '#d3c9b4', soluk: '#6e6556', silik: '#a39a88', altYazi: '#3d362e', altZemin: '#f3ecdd', basCizgi: '#3b342d',
    },
    bordo: {
      // v33 (kullanıcı istedi): Ödemeler paylaşımı da koyu mavi (anahtar adı eski kayıtlar için 'bordo' kaldı)
      murekkep: '#0f2a4a', kirmizi: '#1f5fa6', vurguYazi: '#1f5fa6', artis: '#15467e', azalis: '#2e7d4a',
      kagit: '#f1f5fa', govde: '#f9fbfd', zebra: '#eef3f9', grup: '#dbe6f2', toplam: '#cddcee', vurgu: '#e2ecf7',
      cizgi: '#d6e1ee', cerceve: '#b9cbe0', soluk: '#5a6b80', silik: '#8d9bb0', altYazi: '#24384f', altZemin: '#e7eef7', basCizgi: '#1a3d66',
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

  // ---------------------------------------------------------------------
  //  HTML: e-posta / Excel / Word. Satır satır zemin (zebra), ince ızgara, koyu başlık + kırmızı alt çizgi,
  //  grup satırı koyu bej, toplam satırı kalın çizgiyle, seçili ay kırmızı
  // ---------------------------------------------------------------------
  P.html = function (m) {
    temaSec(m);
    const F = "font-family:'Segoe UI',Calibri,Arial,Helvetica,sans-serif;";
    let h = `<div style="${F}color:${R.murekkep};font-size:13px">`;
    // ay / dönem ve ayrıntı satırları e-postada belirgin olsun (silik değil; kullanıcı istedi)
    if (m.ust) h += `<div style="${F}font-size:12px;font-weight:bold;color:${R.murekkep};letter-spacing:1px">${u.esc(buyuk(m.ust))}</div>`;
    h += `<div style="${F}font-size:18px;font-weight:bold;color:${R.murekkep};margin:2px 0 0;padding-bottom:4px;border-bottom:3px solid ${R.kirmizi};display:inline-block">${u.esc(buyuk(m.baslik))}</div>`;
    if (m.alt) h += `<div style="${F}font-size:13px;font-weight:bold;color:${R.murekkep};margin:7px 0 10px;padding:4px 8px;background:${R.altZemin};border-left:4px solid ${R.kirmizi};display:inline-block">${u.esc(m.alt)}</div>`;
    for (const b of m.bolumler) {
      const dk = dKolonlari(b);
      if (b.baslik) h += `<div style="${F}font-size:12px;font-weight:bold;color:${R.kirmizi};margin:14px 0 5px;letter-spacing:.5px">${u.esc(buyuk(b.baslik))}</div>`;
      h += `<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;${F}font-size:13px;color:${R.murekkep};border:1px solid ${R.cerceve}"><thead><tr>`;
      b.kolonlar.forEach((k, j) => {
        h += `<th${dk[j] ? ' colspan="2"' : ''} style="${F}background:${R.murekkep};color:#ffffff;padding:7px 12px;text-align:${sola(k, j) ? 'left' : 'right'};font-weight:bold;font-size:12px;white-space:nowrap;border-bottom:3px solid ${R.kirmizi};border-right:1px solid ${R.basCizgi}">${u.esc(k.ad)}</th>`;
      });
      h += '</tr></thead><tbody>';
      let z = 0;
      for (const s of b.satirlar) {
        const t = s.tip || '';
        let zemin = R.govde, ek = '';
        if (t === 'grup') { zemin = R.grup; ek = 'font-weight:bold;'; z = 0; }
        else if (t === 'toplam') { zemin = R.toplam; ek = `font-weight:bold;border-top:2px solid ${R.murekkep};`; }
        else if (t === 'vurgu') { zemin = R.vurgu; ek = `color:${R.vurguYazi};font-weight:bold;`; z++; }
        else { zemin = z % 2 ? R.zebra : R.govde; z++; }
        const st = `${F}padding:6px 12px;border-bottom:1px solid ${R.cizgi};white-space:nowrap;background:${zemin};${ek}`;
        h += '<tr>';
        s.h.forEach((c0, j) => {
          const c = hucre(c0);
          let cs = st + `text-align:${sola(b.kolonlar[j], j) ? 'left' : 'right'};`;
          cs += dk[j] ? 'padding-right:4px;' : `border-right:1px solid ${R.cizgi};`;
          if (j === 0 && t === 'alt') cs += `padding-left:28px;color:${R.altYazi};`;
          if (j === 0 && t === 'vurgu') cs += `border-left:4px solid ${R.kirmizi};`;
          if (c.vurgu) cs += `background:${R.vurgu};color:${R.vurguYazi};font-weight:bold;`;
          if (c.soluk) cs += `color:${R.silik};`;
          if (c.kalin) cs += 'font-weight:bold;';
          const nokta = c.nokta ? `<span style="color:${c.nokta}">&#9679;</span>&nbsp;` : '';
          h += `<td style="${cs}">${nokta}${u.esc(c.y)}</td>`;
          if (dk[j]) {
            const renk = c.dTip === 'artis' ? R.artis : R.azalis;
            h += `<td style="${st}${c.vurgu ? `background:${R.vurgu};` : ''}padding-left:2px;text-align:left;font-size:11px;font-weight:bold;border-right:1px solid ${R.cizgi};color:${c.d ? renk : R.silik}">${u.esc(c.d || '')}</td>`;
          }
        });
        h += '</tr>';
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
    if (m.alt) l.push(`_${m.alt}_`);
    const deger = (x) => (x.y || '–') + (x.d ? ` (${x.d})` : '');
    for (const b of m.bolumler) {
      l.push('');
      if (b.baslik) l.push(`*${buyuk(b.baslik)}*`);
      // çok kolonlu tabloda kolon adları bir kez yazılır, her satır tek satır: "ad: d1 | d2 | d3"
      if (b.kolonlar.length > 2) l.push(`_${b.kolonlar.slice(1).map((k) => k.ad).join(' | ')}_`);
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
  //  PNG resim (canvas): programın renkleri ve yazı tipleriyle.
  //  Ölçek 1,3 ve normal metin boyutu (12px): WhatsApp'ta / ekranda yazılar iri görünmez (kullanıcı istedi).
  //  Dar tablolar en az MIN genişliğe yayılır; uzun alt başlık ve not satırlara bölünür.
  // ---------------------------------------------------------------------
  const FB = 'Montserrat, "Century Gothic", "Segoe UI", sans-serif';
  const FD = '"Courier Prime", "Courier New", monospace';
  const YT = {
    ust: `700 10px ${FD}`, bas: `800 18px ${FB}`, alt: `700 11px ${FD}`, bolum: `700 11px ${FD}`,
    kol: `700 9.5px ${FB}`, hucre: `500 12px ${FB}`, kalin: `700 12px ${FB}`, toplam: `800 12.5px ${FB}`, d: `700 9.5px ${FB}`,
    not: `400 10px ${FD}`, imza: `400 9.5px ${FD}`,
  };
  P.resim = async function (m) {
    temaSec(m);
    try { await Promise.all([`800 18px Montserrat`, `500 12px Montserrat`, `700 12px Montserrat`, `400 11px "Courier Prime"`, `700 11px "Courier Prime"`].map((f) => document.fonts.load(f))); } catch (e) { /* yedek yazı tipi */ }
    const O = 1.3, PAD = 20, HX = 10, SAT = 24, MIN = 440;
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const olc = (f, t) => { x.font = f; return x.measureText(String(t)).width; };
    const hf = (s, cc) => (s.tip === 'toplam' ? YT.toplam : kalinSatir(s.tip) || cc.kalin || cc.vurgu ? YT.kalin : YT.hucre);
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
    // ölçü
    const B = m.bolumler.map((b) => {
      const kol = b.kolonlar.map((k, j) => {
        let w = 0;
        for (const s of b.satirlar) {
          const cc = hucre(s.h[j]);
          let ww = olc(hf(s, cc), cc.y);
          if (cc.d) ww += olc(YT.d, cc.d) + 6;
          if (cc.nokta) ww += 13;
          if (j === 0 && s.tip === 'alt') ww += 14;
          w = Math.max(w, ww);
        }
        const satirlar = bol(buyuk(k.ad), w);
        w = Math.max(w, ...satirlar.map((t) => olc(YT.kol, t)));
        return { w: Math.ceil(w) + HX * 2, satirlar, sol: sola(k, j) };
      });
      const basY = kol.some((k) => k.satirlar.length > 1) ? 34 : 24;
      const gen = kol.reduce((t, k) => t + k.w, 0);
      return { b, kol, basY, gen };
    });
    const tabloGen = Math.max(0, ...B.map((t) => t.gen));
    const IW = Math.ceil(Math.max(tabloGen, olc(YT.bas, buyuk(m.baslik)), m.ust ? olc(YT.ust, buyuk(m.ust)) : 0, MIN));
    const W = IW + PAD * 2;
    // bütün tablolar aynı genişlikte (IW): fazlalık kolonlara orantılı dağıtılır
    for (const t of B) {
      if (!t.gen || t.gen >= IW) continue;
      const fazla = IW - t.gen;
      t.kol.forEach((k) => { k.w += Math.floor((fazla * k.w) / t.gen); });
      t.kol[0].w += IW - t.kol.reduce((s, k) => s + k.w, 0);
      t.gen = IW;
    }
    const altSatir = m.alt ? satirla(m.alt, YT.alt, IW) : [];
    const notSatir = m.not ? satirla(m.not, YT.not, IW) : [];

    /** kuru: yalnız yükseklik hesabı (çizmez) */
    function ciz(kuru) {
      const kutu = (renk, px, py, w, hh) => { if (kuru) return; x.fillStyle = renk; x.fillRect(px, py, w, hh); };
      const yaz = (t, f, renk, px, py, hiza) => { if (kuru) return; x.font = f; x.fillStyle = renk; x.textAlign = hiza || 'left'; x.fillText(t, px, py); };
      // üstte siyah şerit ve kırmızı çizgi
      kutu(R.murekkep, 0, 0, W, 5); kutu(R.kirmizi, 0, 5, W, 2);
      let y = 7 + PAD - 4;
      if (m.ust) { yaz(buyuk(m.ust), YT.ust, R.murekkep, PAD, y + 6); y += 15; }
      yaz(buyuk(m.baslik), YT.bas, R.murekkep, PAD, y + 11); y += 23;
      kutu(R.kirmizi, PAD, y + 1, 40, 3); y += 10;
      for (const s of altSatir) { yaz(s, YT.alt, R.altYazi, PAD, y + 7); y += 15; }
      y += 8;
      for (const t of B) {
        if (t.b.baslik) { yaz(buyuk(t.b.baslik), YT.bolum, R.kirmizi, PAD, y + 8); y += 19; }
        // başlık satırı: siyah zemin, altında kırmızı çizgi
        const tabloUst = y;
        kutu(R.murekkep, PAD, y, t.gen, t.basY);
        let px = PAD;
        for (const k of t.kol) {
          const n = k.satirlar.length;
          k.satirlar.forEach((s, i) => yaz(s, YT.kol, R.kagit, k.sol ? px + HX : px + k.w - HX, y + t.basY / 2 + (i - (n - 1) / 2) * 11, k.sol ? 'left' : 'right'));
          px += k.w;
        }
        y += t.basY;
        kutu(R.kirmizi, PAD, y, t.gen, 2); y += 2;
        let z = 0;
        for (const s of t.b.satirlar) {
          const sh = s.tip === 'toplam' ? SAT + 4 : SAT;
          let zemin;
          if (s.tip === 'grup') { zemin = R.grup; z = 0; }
          else if (s.tip === 'toplam') zemin = R.toplam;
          else if (s.tip === 'vurgu') { zemin = R.vurgu; z++; }
          else { zemin = z % 2 ? R.zebra : R.govde; z++; }
          kutu(zemin, PAD, y, t.gen, sh);
          if (s.tip === 'toplam') kutu(R.murekkep, PAD, y, t.gen, 1.5);
          else kutu(R.cizgi, PAD, y + sh - 1, t.gen, 1);
          if (s.tip === 'vurgu') kutu(R.kirmizi, PAD, y, 3, sh - 1);
          px = PAD;
          const orta = y + sh / 2 + (s.tip === 'toplam' ? 1 : 0);
          t.kol.forEach((k, j) => {
            const cc = hucre(s.h[j]);
            if (cc.vurgu) kutu(R.vurgu, px, y, k.w, sh - 1);
            const renk = cc.vurgu || s.tip === 'vurgu' ? R.vurguYazi : cc.soluk ? R.silik : j === 0 && s.tip === 'alt' ? R.altYazi : R.murekkep;
            const f = hf(s, cc);
            const dRenk = cc.dTip === 'artis' ? R.artis : R.azalis;
            if (k.sol) {
              let tx = px + HX + (j === 0 && s.tip === 'alt' ? 14 : 0);
              if (cc.nokta && !kuru) { x.fillStyle = cc.nokta; x.beginPath(); x.arc(tx + 4, orta, 3.5, 0, Math.PI * 2); x.fill(); }
              if (cc.nokta) tx += 13;
              yaz(cc.y, f, renk, tx, orta);
              if (cc.d) yaz(cc.d, YT.d, dRenk, tx + olc(f, cc.y) + 6, orta);
            } else {
              const sag = px + k.w - HX;
              yaz(cc.y, f, renk, sag, orta, 'right');
              if (cc.d) yaz(cc.d, YT.d, dRenk, sag - olc(f, cc.y) - 6, orta, 'right');
            }
            px += k.w;
          });
          y += sh;
        }
        // tablo çerçevesi
        if (!kuru) { x.strokeStyle = R.cerceve; x.lineWidth = 1; x.strokeRect(PAD + 0.5, tabloUst + 0.5, t.gen - 1, y - tabloUst - 1); }
        y += 14;
      }
      for (const s of notSatir) { yaz(s, YT.not, R.soluk, PAD, y + 6); y += 14; }
      y += 2;
      yaz(`Gaz Takip Programı · ${tarihYazi()}`, YT.imza, R.silik, W - PAD, y + 7, 'right');
      return y + 14 + PAD - 8;
    }
    const H = Math.ceil(ciz(true));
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
