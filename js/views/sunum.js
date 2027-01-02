/* Sunum (v27, kullanıcı istedi): Rapor & Sunum sayfasında seçilen aylardan ya da trendden program renklerinde (kâğıt,
   mürekkep, kırmızı) sunum hazırlar.
   - "Sunum yap" → önizleme penceresi (slaytlar ‹ ›, küçük resimler); "Kaydet" ile "Kayıtlı sunumlar"a eklenir
     (GT.S.ana.sunumlar: ayarlar saklanır, açılınca güncel verilerle yeniden çizilir; telefonla da eşitlenir)
   - PDF: her slayt bir sayfa (16:9), gerçek PDF dosyası; telefonda paylaşım ekranı (WhatsApp, e-posta…), masaüstünde indirilir
   - Paylaş: ana sayfadaki gibi Tablo / Resim / WhatsApp (o slaytın tablosu)
   Slaytlar tuvalde (canvas) çizilir: önizleme, PDF ve yazdırma aynı resimlerdir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const R = {
    kagit: '#FFFFFF', kagitAcik: '#FFFFFF', murekkep: '#1B457F', murekkep2: '#2C5C9C', kirmizi: '#1763C2', yesil: '#1D7442',
    soluk: '#4B5C76', silik: '#8FA1B8', cizgi: '#C0CFE2', grup: '#E1EBF7', zebra: '#F3F7FC', toplam: '#CFDDF0', koyuYazi: '#F3F8FE', koyuSoluk: '#CFE3FA',
  };
  const FB = 'Montserrat, "Century Gothic", "Segoe UI", sans-serif', FD = '"Courier Prime", "Courier New", monospace';
  const W = 1600, H = 900, KX = 70, KY = 235, KW = W - 140, KH = 590;
  const f = (w, px, aile = FB) => `${w} ${Math.round(px)}px ${aile}`;
  const AYAR = 'gt.sunum.sec';
  const ay3 = (a) => u.AYLAR[+a.slice(5) - 1].slice(0, 3);
  const ayKisa = (a) => `${ay3(a)} ${a.slice(2, 4)}`;
  const buyuk = (t) => String(t || '').toLocaleUpperCase('tr');
  const oranF = (a, b) => (ok(a) && ok(b) && a ? b / a - 1 : null);
  const oranMetin = (x) => (x === null ? '–' : Math.abs(x) < 5e-5 ? '%0' : (x > 0 ? '▲ ' : '▼ ') + u.fmtYuzde(Math.abs(x), 1));
  const isaret = (v) => (v > 0 ? '+' : v < 0 ? '−' : '');
  const M = () => GT.tam.birimAl(false);
  const donemAdi = (l) => (!l.length ? '' : l.length === 1 ? u.ayAd(l[0]) : l[0].slice(0, 4) === l[l.length - 1].slice(0, 4) ? `${ay3(l[0])} – ${ay3(l[l.length - 1])} ${l[0].slice(0, 4)}` : `${ayKisa(l[0])} – ${ayKisa(l[l.length - 1])}`);
  /** HTML cümleden düz yazı (milyon / tam ikili rakamlarda milyon kalır) */
  const duzYazi = (html) => { const d = document.createElement('div'); d.innerHTML = html || ''; d.querySelectorAll('.p-tam').forEach((x) => x.remove()); return d.textContent.replace(/\s+/g, ' ').trim(); };

  const TRENDLER = {
    odeme: { ad: 'Ödenecek toplam', birim: 'mn TL', fn: (x) => x.toplam, tutar: true },
    botas: { ad: 'Botaş ödemesi', birim: 'mn TL', fn: (x) => x.botas, tutar: true },
    cng: { ad: 'LNG / CNG ödemesi', birim: 'mn TL', fn: (x) => x.cng, tutar: true },
    sm3: { ad: 'Alış miktarı', birim: 'mn Sm3', fn: (x) => x.sm3, tutar: true },
    maliyet: { ad: 'Ortalama maliyet', birim: 'TL/Sm3', fn: (x) => x.maliyet },
    fiyat: { ad: 'Botaş fiyatı · Konut', birim: 'TL/Sm3', fn: (x) => { const kd = GT.grafik.anaKademeler()[0]; if (!kd) return null; const p = GT.h.botasFiyat(x.ay, kd.id); return p.yok ? null : p.f1; } },
  };
  const tdeger = (t, v) => (!ok(v) ? '–' : TRENDLER[t].tutar ? M().f(v) : u.fmt(v, 4));
  const SLAYT = [
    { id: 'kapak', ad: 'Kapak' }, { id: 'ozet', ad: 'Ay özeti (her ay)' }, { id: 'aylik', ad: 'Aylık değişim' }, { id: 'kopru', ad: 'Neden değişti?' },
    { id: 'yillik', ad: 'Yıllık değişim' }, { id: 'aylar', ad: 'Ayların karşılaştırması' }, { id: 'sirket', ad: 'Şirket bazında Botaş' }, { id: 'cng', ad: 'LNG / CNG tedarikçileri' },
  ];
  const VARSAYILAN = ['kapak', 'ozet', 'aylik', 'kopru', 'yillik', 'aylar', 'sirket'];

  // ---------------- tuval yardımcıları ----------------
  function yaz(x, t, px, py, { font, renk = R.murekkep, hiza = 'left', taban = 'alphabetic', maxW } = {}) {
    x.font = font; x.fillStyle = renk; x.textAlign = hiza; x.textBaseline = taban;
    let s = String(t === null || t === undefined ? '' : t);
    if (maxW && x.measureText(s).width > maxW) { while (s.length > 1 && x.measureText(s + '…').width > maxW) s = s.slice(0, -1); s += '…'; }
    x.fillText(s, px, py);
    return x.measureText(s).width;
  }
  const olc = (x, t, font) => { x.font = font; return x.measureText(String(t)).width; };
  function satirla(x, metin, font, gen) {
    const l = []; let sat = '';
    for (const s of String(metin).split(' ')) { const dn = sat ? sat + ' ' + s : s; if (olc(x, dn, font) > gen && sat) { l.push(sat); sat = s; } else sat = dn; }
    if (sat) l.push(sat);
    return l;
  }
  const kutu = (x, renk, px, py, w, h) => { x.fillStyle = renk; x.fillRect(px, py, w, h); };
  /** Hücre (rapor paylaşım biçimi): string | { y, d, dTip, nokta, kalin } → { y, d, renk } */
  const hucre = (c) => (c && typeof c === 'object' ? c : { y: c === null || c === undefined ? '' : String(c) });
  const dRenk = (c) => (c.dTip === 'artis' ? R.kirmizi : c.dTip === 'azalis' ? R.yesil : R.soluk);
  /** Tablo: kolonlar [{ ad }], satirlar [{ tip, h }]; alanı doldurur, yazı büyüklüğü sığacak şekilde */
  function tablo(x, { px, py, w, h, kolonlar, satirlar, maxSH = 50 }) {
    const n = Math.max(1, satirlar.length);
    let basH = 50, sh = Math.max(22, Math.min(maxSH, (h - basH) / n)), fs = Math.min(23, sh * 0.47);
    const genislik = (fs0) => kolonlar.map((k, j) => {
      let m = olc(x, buyuk(k.ad), f(800, fs0 * 0.74));
      for (const s of satirlar) { const c = hucre(s.h[j]); const t = [c.y, c.d].filter(Boolean).join(' '); m = Math.max(m, olc(x, t, f(j === 0 || s.tip ? 700 : 500, fs0)) + (c.nokta ? 20 : 0) + (j === 0 && s.tip === 'alt' ? 22 : 0)); }
      return m + 30;
    });
    let gw = genislik(fs), top = gw.reduce((a, b) => a + b, 0);
    if (top > w) { fs = Math.max(12, fs * (w / top) * 0.98); gw = genislik(fs); top = gw.reduce((a, b) => a + b, 0); }
    if (top < w) { const fazla = w - top; gw[0] += fazla * 0.4; for (let j = 1; j < gw.length; j++) gw[j] += (fazla * 0.6) / Math.max(1, gw.length - 1); }
    const tw = gw.reduce((a, b) => a + b, 0);
    // başlık
    kutu(x, R.murekkep, px, py, tw, basH); kutu(x, R.kirmizi, px, py + basH, tw, 3);
    let cx = px;
    kolonlar.forEach((k, j) => { const sag = j > 0; yaz(x, buyuk(k.ad), sag ? cx + gw[j] - 14 : cx + 14, py + basH / 2 + 1, { font: f(800, fs * 0.74), renk: R.koyuYazi, hiza: sag ? 'right' : 'left', taban: 'middle', maxW: gw[j] - 20 }); cx += gw[j]; });
    let y = py + basH + 3, z = 0;
    for (const s of satirlar) {
      const t = s.tip || '';
      const zemin = t === 'grup' ? R.grup : t === 'toplam' ? R.toplam : z++ % 2 ? R.zebra : R.kagitAcik;
      kutu(x, zemin, px, y, tw, sh);
      if (t === 'toplam') kutu(x, R.murekkep, px, y, tw, 2);
      if (t === 'vurgu') kutu(x, R.kirmizi, px, y, 5, sh);
      kutu(x, R.cizgi, px, y + sh - 1, tw, 1);
      cx = px;
      kolonlar.forEach((k, j) => {
        const c = hucre(s.h[j]), kalin = t === 'grup' || t === 'toplam' || c.kalin || j === 0;
        const font = f(kalin ? (t === 'toplam' ? 800 : 700) : 500, fs), orta = y + sh / 2 + 1;
        const renk = j === 0 && t === 'alt' ? R.murekkep2 : R.murekkep;
        if (j === 0) {
          let tx = cx + 14 + (t === 'alt' ? 22 : 0);
          if (c.nokta) { x.fillStyle = c.nokta; x.beginPath(); x.arc(tx + 6, orta, 6, 0, Math.PI * 2); x.fill(); tx += 20; }
          yaz(x, c.y, tx, orta, { font, renk, taban: 'middle', maxW: gw[j] - (tx - cx) - 8 });
        } else {
          const sag = cx + gw[j] - 14;
          if (c.d && !c.y) yaz(x, c.d, sag, orta, { font: f(700, fs), renk: dRenk(c), hiza: 'right', taban: 'middle' });
          else {
            const ww = yaz(x, c.y, sag, orta, { font, renk: /^\+/.test(c.y) ? R.kirmizi : /^−/.test(c.y) ? R.yesil : renk, hiza: 'right', taban: 'middle' });
            if (c.d) yaz(x, c.d, sag - ww - 10, orta, { font: f(700, fs * 0.8), renk: dRenk(c), hiza: 'right', taban: 'middle' });
          }
        }
        cx += gw[j];
      });
      y += sh;
    }
    x.strokeStyle = R.cizgi; x.lineWidth = 1.5; x.strokeRect(px + 0.5, py + 0.5, tw - 1, y - py - 1);
    return { w: tw, h: y - py };
  }
  /** Sütun grafiği (tutarlar sıfırdan) ya da çizgi (fiyat; alt-üst aralığı). l: [{ et, v, vurgu }] */
  function grafik(x, { px, py, w, h, l, cizgi = false, fmt, ortalama = true, baslik }) {
    const v = l.map((a) => a.v).filter(ok);
    if (!v.length) { yaz(x, 'Veri yok', px + w / 2, py + h / 2, { font: f(700, 26), renk: R.soluk, hiza: 'center' }); return; }
    const altBos = 46, ustBos = baslik ? 66 : 46, gh = h - altBos - ustBos, n = l.length, adim = w / n;
    let mn = cizgi ? Math.min(...v) : 0, mx = Math.max(...v);
    if (cizgi) { const p = (mx - mn) * 0.25 || Math.abs(mx) * 0.05 || 1; mn -= p; mx += p; }
    if (mx === mn) mx = mn + 1;
    const yy = (a) => py + ustBos + gh - ((a - mn) / (mx - mn)) * gh;
    // taban çizgisi, başlık ve ortalama (etiketler üstüne yazılsın diye önce)
    kutu(x, R.murekkep, px, py + ustBos + gh, w, 2);
    if (baslik) yaz(x, baslik, px, py + 16, { font: f(700, 20, FD), renk: R.soluk });
    if (ortalama && v.length > 2 && Math.max(...v) !== Math.min(...v)) {
      const o = v.reduce((a, b) => a + b, 0) / v.length, oy = yy(o);
      x.save(); x.setLineDash([10, 8]); x.strokeStyle = R.silik; x.lineWidth = 2; x.beginPath(); x.moveTo(px, oy); x.lineTo(px + w, oy); x.stroke(); x.restore();
      yaz(x, `ort. ${fmt(o)}`, px + w, oy - 8, { font: f(700, 18, FD), renk: R.soluk, hiza: 'right' });
    }
    // değer etiketi: arkası kâğıt rengi (çizgilerin üstünde okunsun)
    const etiket = (t, cx, cy, renk) => { x.font = dF; const ww = x.measureText(t).width; kutu(x, R.kagit, cx - ww / 2 - 6, cy - 22, ww + 12, 28); yaz(x, t, cx, cy, { font: dF, renk, hiza: 'center' }); };
    const etF = f(700, Math.min(22, adim * 0.32), FD), dF = f(700, Math.min(22, adim * 0.3));
    const hepsi = n <= 12, enB = Math.max(...v), enK = Math.min(...v);
    const etiketli = (a, i) => hepsi || i === 0 || i === n - 1 || a.v === enB || a.v === enK;
    if (cizgi) {
      x.strokeStyle = R.murekkep; x.lineWidth = 4; x.beginPath();
      let ilk = true;
      l.forEach((a, i) => { if (!ok(a.v)) { ilk = true; return; } const cx = px + adim * (i + 0.5); if (ilk) x.moveTo(cx, yy(a.v)); else x.lineTo(cx, yy(a.v)); ilk = false; });
      x.stroke();
      l.forEach((a, i) => {
        if (!ok(a.v)) return;
        const cx = px + adim * (i + 0.5);
        x.fillStyle = a.vurgu ? R.kirmizi : R.murekkep; x.beginPath(); x.arc(cx, yy(a.v), a.vurgu ? 10 : 7, 0, Math.PI * 2); x.fill();
        x.strokeStyle = R.kagit; x.lineWidth = 3; x.stroke();
        if (etiketli(a, i)) etiket(fmt(a.v), cx, yy(a.v) - 18, a.vurgu ? R.kirmizi : R.murekkep);
      });
    } else {
      const bw = Math.min(110, adim * 0.62);
      l.forEach((a, i) => {
        if (!ok(a.v)) return;
        const cx = px + adim * (i + 0.5), y0 = yy(Math.max(0, a.v)), y1 = yy(0);
        x.fillStyle = a.vurgu ? R.kirmizi : R.murekkep;
        const r = Math.min(6, bw / 4);
        x.beginPath(); x.moveTo(cx - bw / 2, y1); x.lineTo(cx - bw / 2, y0 + r); x.quadraticCurveTo(cx - bw / 2, y0, cx - bw / 2 + r, y0); x.lineTo(cx + bw / 2 - r, y0); x.quadraticCurveTo(cx + bw / 2, y0, cx + bw / 2, y0 + r); x.lineTo(cx + bw / 2, y1); x.closePath(); x.fill();
        if (etiketli(a, i)) etiket(fmt(a.v), cx, y0 - 12, a.vurgu ? R.kirmizi : R.murekkep);
      });
    }
    l.forEach((a, i) => yaz(x, a.et, px + adim * (i + 0.5), py + ustBos + gh + 32, { font: etF, renk: a.vurgu ? R.kirmizi : R.soluk, hiza: 'center' }));
  }

  // ---------------- slaytlar ----------------
  const bolum = (v, id) => v.bolumler.find((b) => b.id === id);
  /** Rapor bölümünden slayt tablosu (kolon seçimiyle) */
  function bolumTablo(b, sec) {
    const B = M(), kk = b.kolonlar.map((k, i) => ({ k, i })).filter((q) => !q.k.cubuk && (!sec || sec(q.k, q.i)));
    // kolonlarda birim yoksa (aylık / yıllık değişim) birim satır adına eklenir: mn TL, mn Sm3, TL/Sm3
    const kolBirim = b.kolonlar.some((k) => k.b);
    const birimEk = (s) => { if (kolBirim || s.tip === 'alt') return ''; const c = s.h.slice(1).find((q) => q && typeof q === 'object' && ('t' in q || 'm' in q || 'f' in q)); return !c ? '' : 't' in c ? ' · mn TL' : 'm' in c ? ' · mn Sm3' : ' · TL/Sm3'; };
    return {
      kolonlar: kk.map((q) => ({ ad: q.k.ad + (q.k.b ? (q.k.b === 'm' ? ' · mn Sm3' : ' · mn TL') : '') })),
      satirlar: b.satirlar.map((s) => ({ tip: { grup: 'grup', alt: 'alt', toplam: 'toplam', vurgu: 'vurgu' }[s.tip] || '', h: kk.map((q, j) => { const c = GT.rapor.hucreModel(s.h[q.i], B); if (j || !birimEk(s)) return c; return typeof c === 'object' ? Object.assign({}, c, { y: c.y + birimEk(s) }) : c + birimEk(s); }) })),
    };
  }
  const modelYap = (s, t, not) => ({ ust: GT.ozet.baslik(), baslik: s.baslik, alt: s.alt, bolumler: [{ kolonlar: t.kolonlar, satirlar: t.satirlar }], not, dosya: `sunum-${s.id}` });

  function kapakSlayt(ayar, aylar, icindekiler) {
    const s = { id: 'kapak', baslik: 'Gaz alış ve ödeme sunumu', alt: donemAdi(aylar), kapak: true };
    s.ciz = (x) => {
      kutu(x, R.murekkep, 0, 0, 640, H); kutu(x, R.kirmizi, 640, 0, 14, H);
      yaz(x, 'GAZ TAKİP PROGRAMI', 80, 130, { font: f(700, 26, FD), renk: R.koyuSoluk });
      ['GAZ ALIŞ', 'VE ÖDEME', 'SUNUMU'].forEach((t, i) => yaz(x, t, 80, 320 + i * 86, { font: f(800, 76), renk: R.koyuYazi }));
      kutu(x, R.kirmizi, 80, 560, 96, 10);
      yaz(x, `hazırlanma ${u.tarih(new Date())}`, 80, 800, { font: f(400, 24, FD), renk: R.koyuSoluk });
      const kisi = GT.app.kullaniciAdi && GT.app.kullaniciAdi();
      if (kisi) yaz(x, kisi, 80, 836, { font: f(700, 24, FD), renk: R.koyuSoluk });
      const sx = 740;
      yaz(x, buyuk(GT.ozet.baslik()), sx, 150, { font: f(700, 26, FD), renk: R.soluk, maxW: W - sx - 70 });
      yaz(x, buyuk(donemAdi(aylar)), sx, 250, { font: f(800, 80), maxW: W - sx - 70 });
      yaz(x, `${aylar.length} ay · tutarlar milyon TL · KDV dahil${(ayar.trendler || []).length ? ' · trend: ' + ayar.trendler.map((t) => TRENDLER[t].ad).join(', ') : ''}`, sx, 300, { font: f(400, 24, FD), renk: R.soluk, maxW: W - sx - 70 });
      yaz(x, 'İÇİNDEKİLER', sx, 400, { font: f(800, 26), renk: R.kirmizi });
      kutu(x, R.murekkep, sx, 414, W - sx - 70, 2);
      icindekiler.slice(0, 11).forEach((t, i) => { yaz(x, String(i + 2).padStart(2, '0'), sx, 462 + i * 38, { font: f(700, 24, FD), renk: R.kirmizi }); yaz(x, t, sx + 56, 462 + i * 38, { font: f(600, 26), maxW: W - sx - 140 }); });
      if (icindekiler.length > 11) yaz(x, `… ve ${icindekiler.length - 11} slayt daha`, sx + 56, 462 + 11 * 38, { font: f(400, 22, FD), renk: R.soluk });
    };
    s.model = () => ({ ust: GT.ozet.baslik(), baslik: 'Gaz alış ve ödeme sunumu', alt: donemAdi(aylar), bolumler: [{ kolonlar: [{ ad: 'No' }, { ad: 'Slayt' }], satirlar: icindekiler.map((t, i) => ({ h: [String(i + 2), t] })) }], dosya: 'sunum' });
    return s;
  }

  function ozetSlayt(a) {
    const veriA = GT.store.veriAylari(), x1 = GT.rapor.ayTutar(a), pm = u.ayKaydir(a, -1), x0 = veriA.includes(pm) ? GT.rapor.ayTutar(pm) : null;
    const kay = GT.S.ana.ayarlar.odemeAyKaydir === undefined ? 1 : GT.S.ana.ayarlar.odemeAyKaydir;
    const tk = GT.h.taksitler(a), B = M();
    const s = { id: 'ozet', baslik: `${u.ayAd(a)} · özet`, alt: `${u.ayAd(a)} alışları · ödemesi ${u.ayAd(u.ayKaydir(a, kay))} · KDV dahil` };
    const fiyat = TRENDLER.fiyat.fn;
    const tf = (q) => { const t = GT.h.tufeUygulanan(q); return t === null ? null : t; };
    const sat = [
      ['Botaş ödemesi', (q) => q.botas, 't'], ['LNG / CNG ödemesi', (q) => q.cng, 't'], ['Alış miktarı · mn Sm3', (q) => q.sm3, 'm'],
      ['Ortalama maliyet · TL/Sm3', (q) => q.maliyet, 'f'], ['Botaş fiyatı Konut · TL/Sm3', fiyat, 'f'],
    ];
    const t = {
      kolonlar: [{ ad: 'Gösterge' }, { ad: ayKisa(a) }].concat(x0 ? [{ ad: ayKisa(pm) }, { ad: 'Değişim' }] : []),
      satirlar: sat.map(([ad, fn, tur]) => { const v1 = fn(x1), fm = (v) => (!ok(v) ? '–' : tur === 'f' ? u.fmt(v, 4) : B.f(v)); return { h: [ad, fm(v1)].concat(x0 ? [fm(fn(x0)), Object.assign({ y: '' }, GT.paylas.degisim(v1, fn(x0), 1))] : []) }; })
        .concat([{ h: ['Uygulanan TÜFE (n-2)', tf(a) === null ? 'girilmedi' : u.fmtYuzde(tf(a), 2)].concat(x0 ? [tf(pm) === null ? '–' : u.fmtYuzde(tf(pm), 2), ''] : []) }]),
    };
    s.ciz = (x) => {
      yaz(x, 'ÖDENECEK TOPLAM · KDV DAHİL', KX, KY + 30, { font: f(700, 24, FD), renk: R.soluk });
      const ww = yaz(x, B.f(x1.toplam), KX, KY + 140, { font: f(800, 110) });
      yaz(x, 'mn TL', KX + ww + 16, KY + 140, { font: f(700, 34) });
      if (x0) {
        const o = oranF(x0.toplam, x1.toplam), fark = x1.toplam - x0.toplam;
        const w1 = yaz(x, `${oranMetin(o)}  ${isaret(fark)}${B.f(Math.abs(fark))} mn TL`, KX, KY + 200, { font: f(800, 32), renk: fark > 0 ? R.kirmizi : R.yesil });
        yaz(x, `${u.ayAd(pm)} ayına göre`, KX + w1 + 16, KY + 200, { font: f(400, 24, FD), renk: R.soluk });
      }
      // ödeme planı
      const plan = tk.map((q, i) => ({ ad: `${q.tarih.getDate()} ${u.AYLAR[q.tarih.getMonth()].slice(0, 3)} · %${Math.round(q.oran * 100)}`, alt: 'Botaş', v: x1.tk[i] || 0 })).concat([{ ad: 'LNG / CNG', alt: 'tedarikçiler', v: x1.cng, lng: true }]);
      const bw = (720 - (plan.length - 1) * 18) / plan.length;
      plan.forEach((p, i) => {
        const bx = KX + i * (bw + 18), by = KY + 260;
        kutu(x, R.kagitAcik, bx, by, bw, 150); kutu(x, p.lng ? R.silik : R.murekkep, bx, by, 8, 150);
        yaz(x, p.ad, bx + 24, by + 40, { font: f(700, 24, FD), renk: R.soluk, maxW: bw - 32 });
        yaz(x, B.f(p.v), bx + 24, by + 98, { font: f(800, 44), maxW: bw - 32 });
        yaz(x, `mn TL · ${p.alt}`, bx + 24, by + 132, { font: f(400, 20, FD), renk: R.soluk, maxW: bw - 32 });
      });
      // cümle
      const v = GT.rapor.veri(a), b = bolum(v, 'aylik');
      if (b && b.cumle) satirla(x, duzYazi(b.cumle), f(500, 24), 720).slice(0, 4).forEach((l, i) => yaz(x, l, KX, KY + 470 + i * 34, { font: f(500, 24), renk: R.murekkep2 }));
      tablo(x, { px: 840, py: KY + 6, w: W - 840 - 70, h: 470, kolonlar: t.kolonlar, satirlar: t.satirlar, maxSH: 66 });
    };
    s.model = () => modelYap(s, t, `Ödenecek toplam ${B.f(x1.toplam)} mn TL`);
    return s;
  }

  function tabloSlayt(b, id, sec) {
    const t = bolumTablo(b, sec);
    const s = { id, baslik: b.baslik, alt: b.alt };
    s.ciz = (x) => {
      let y = KY;
      if (b.cumle) { const l = satirla(x, duzYazi(b.cumle), f(500, 26), KW).slice(0, 3); l.forEach((q, i) => yaz(x, q, KX, y + 26 + i * 36, { font: f(500, 26), renk: R.murekkep2 })); y += l.length * 36 + 26; }
      tablo(x, { px: KX, py: y, w: KW, h: KY + KH - y - (b.not ? 34 : 0), kolonlar: t.kolonlar, satirlar: t.satirlar, maxSH: 62 });
      if (b.not) yaz(x, b.not, KX, KY + KH - 4, { font: f(400, 20, FD), renk: R.soluk, maxW: KW });
    };
    s.model = () => modelYap(s, t, b.cumle ? duzYazi(b.cumle) : b.not);
    return s;
  }

  function kopruSlayt(v) {
    const kp = v.kopru, B = M();
    const s = { id: 'kopru', baslik: 'Neden değişti?', alt: `${u.ayAd(v.pm)} → ${u.ayAd(v.ay)} · ödenecek tutar, KDV dahil` };
    const et = kp.etkiler.filter((e) => !(e.id === 'diger' && Math.abs(e.toplam) < 1));
    s.ciz = (x) => {
      const o = oranF(kp.a0.toplam, kp.a1.toplam);
      let cx = KX;
      cx += yaz(x, `${u.ayAd(v.pm)}  `, cx, KY + 40, { font: f(700, 26, FD), renk: R.soluk });
      cx += yaz(x, `${B.f(kp.a0.toplam)}`, cx, KY + 40, { font: f(800, 40) });
      cx += yaz(x, '   →   ', cx, KY + 40, { font: f(800, 36), renk: R.soluk });
      cx += yaz(x, `${u.ayAd(v.ay)}  `, cx, KY + 40, { font: f(700, 26, FD), renk: R.soluk });
      cx += yaz(x, `${B.f(kp.a1.toplam)}`, cx, KY + 40, { font: f(800, 40) });
      cx += yaz(x, ' mn TL', cx, KY + 40, { font: f(700, 24) });
      yaz(x, `${isaret(kp.fark)}${B.f(Math.abs(kp.fark))} mn TL · ${oranMetin(o)}`, KX, KY + 88, { font: f(800, 30), renk: kp.fark > 0 ? R.kirmizi : R.yesil });
      const enb = Math.max(1, ...et.map((e) => Math.abs(e.toplam)));
      const y0 = KY + 140, sh = Math.min(84, (KH - 190) / Math.max(1, et.length)), eks = 980, yari = 380;
      kutu(x, R.murekkep, eks - 1, y0 - 10, 2, sh * et.length + 20);
      et.forEach((e, i) => {
        const y = y0 + i * sh, orta = y + sh / 2;
        yaz(x, e.ad, KX, orta - 4, { font: f(700, 28), maxW: 560 });
        yaz(x, e.id === 'hacim' && kp.sm3Oran !== null ? `Sm3 ${isaret(kp.sm3Oran)}${u.fmtYuzde(Math.abs(kp.sm3Oran), 1)} · önceki ortalama fiyatla` : e.alt, KX, orta + 26, { font: f(400, 19, FD), renk: R.soluk, maxW: 600 });
        const L = (Math.abs(e.toplam) / enb) * yari, art = e.toplam > 0;
        if (Math.abs(e.toplam) >= 0.5) {
          kutu(x, art ? R.kirmizi : R.yesil, art ? eks + 1 : eks - 1 - L, orta - sh * 0.22, Math.max(2, L), sh * 0.44);
          yaz(x, `${isaret(e.toplam)}${B.f(Math.abs(e.toplam))}`, art ? eks + L + 14 : eks - L - 14, orta + 1, { font: f(800, 26), renk: art ? R.kirmizi : R.yesil, hiza: art ? 'left' : 'right', taban: 'middle' });
        } else yaz(x, '≈ 0', eks + 14, orta + 1, { font: f(700, 24), renk: R.soluk, taban: 'middle' });
      });
      yaz(x, 'mn TL · kırmızı artış, yeşil azalış · etkilerin toplamı iki ayın farkına eşittir', KX, KY + KH - 4, { font: f(400, 20, FD), renk: R.soluk });
    };
    const t = { kolonlar: [{ ad: 'Etki' }, { ad: 'Botaş · mn TL' }, { ad: 'LNG / CNG · mn TL' }, { ad: 'Toplam · mn TL' }], satirlar: [{ tip: 'grup', h: [`${u.ayAd(v.pm)} ödenecek`, B.f(kp.a0.botas), B.f(kp.a0.cng), B.f(kp.a0.toplam)] }].concat(et.map((e) => ({ h: [e.ad, `${isaret(e.botas)}${B.f(Math.abs(e.botas))}`, `${isaret(e.cng)}${B.f(Math.abs(e.cng))}`, { y: `${isaret(e.toplam)}${B.f(Math.abs(e.toplam))}`, kalin: true }] })), [{ tip: 'toplam', h: [`${u.ayAd(v.ay)} ödenecek`, B.f(kp.a1.botas), B.f(kp.a1.cng), B.f(kp.a1.toplam)] }]) };
    s.model = () => modelYap(s, t, 'Etkilerin toplamı iki ayın farkına eşittir.');
    return s;
  }

  function aylarSlayt(aylar) {
    const B = M(), veriA = GT.store.veriAylari(), l = aylar.map((a) => GT.rapor.ayTutar(a));
    const s = { id: 'aylar', baslik: 'Ayların karşılaştırması', alt: `${donemAdi(aylar)} · ${aylar.length} ay · KDV dahil` };
    const top = { toplam: u.sum(l, (q) => q.toplam), botas: u.sum(l, (q) => q.botas), cng: u.sum(l, (q) => q.cng), sm3: u.sum(l, (q) => q.sm3) };
    const t = {
      kolonlar: [{ ad: 'Ay' }, { ad: 'Ödenecek · mn TL' }, { ad: 'Botaş' }, { ad: 'LNG / CNG' }, { ad: 'Alış · mn Sm3' }, { ad: 'Önceki aya göre' }],
      satirlar: l.slice().reverse().map((q) => { const p = u.ayKaydir(q.ay, -1); const o = veriA.includes(p) ? GT.rapor.ayTutar(p).toplam : null; return { h: [u.ayAd(q.ay), { y: B.f(q.toplam), kalin: true }, B.f(q.botas), B.f(q.cng), B.f(q.sm3), Object.assign({ y: '' }, GT.paylas.degisim(q.toplam, o, 1))] }; })
        .concat([{ tip: 'toplam', h: [`Toplam · ${aylar.length} ay`, B.f(top.toplam), B.f(top.botas), B.f(top.cng), B.f(top.sm3), ''] }]),
    };
    s.ciz = (x) => {
      const tw = aylar.length > 6 ? KW : 880;
      const r = tablo(x, { px: KX, py: KY, w: tw, h: aylar.length > 6 ? Math.min(KH, 50 + (l.length + 1) * 40) : KH - 40, kolonlar: t.kolonlar, satirlar: t.satirlar, maxSH: 56 });
      if (aylar.length <= 6) grafik(x, { px: KX + r.w + 50, py: KY, w: KW - r.w - 50, h: KH - 20, l: l.map((q, i) => ({ et: ay3(q.ay), v: q.toplam, vurgu: i === l.length - 1 })), fmt: (v) => B.f(v), ortalama: false, baslik: 'ÖDENECEK · mn TL' });
      yaz(x, `aylık ortalama ödenecek ${B.f(top.toplam / l.length)} mn TL · en yüksek ${u.ayAd(l.reduce((m, q) => (q.toplam > m.toplam ? q : m), l[0]).ay)}`, KX, KY + KH - 4, { font: f(400, 20, FD), renk: R.soluk, maxW: KW });
    };
    s.model = () => modelYap(s, t);
    return s;
  }

  function trendSlayt(id, aylar) {
    const T = TRENDLER[id], veriA = GT.store.veriAylari();
    const son = aylar[aylar.length - 1];
    const l = aylar.length > 1 ? aylar : veriA.filter((a) => a <= son).slice(-12);
    const d = l.map((a) => ({ a, v: T.fn(GT.rapor.ayTutar(a)) }));
    const v = d.filter((q) => ok(q.v));
    const s = { id: 'trend-' + id, baslik: `Trend · ${T.ad}`, alt: `${donemAdi(l)} · ${l.length} ay · ${T.birim}${T.tutar ? ' · KDV dahil' : ''}` };
    const fmt = (q) => tdeger(id, q);
    s.ciz = (x) => {
      if (v.length) {
        const ilk = v[0], sn = v[v.length - 1], o = oranF(ilk.v, sn.v);
        const enY = v.reduce((m, q) => (q.v > m.v ? q : m), v[0]), enD = v.reduce((m, q) => (q.v < m.v ? q : m), v[0]);
        const ort = v.reduce((m, q) => m + q.v, 0) / v.length;
        const kutular = [
          { ad: `${ayKisa(ilk.a)} → ${ayKisa(sn.a)}`, y: oranMetin(o), renk: o > 0 ? R.kirmizi : o < 0 ? R.yesil : R.murekkep },
          { ad: `Son · ${ayKisa(sn.a)}`, y: fmt(sn.v) }, { ad: `En yüksek · ${ayKisa(enY.a)}`, y: fmt(enY.v) }, { ad: `En düşük · ${ayKisa(enD.a)}`, y: fmt(enD.v) }, { ad: 'Ortalama', y: fmt(ort) },
        ];
        const bw = (KW - 4 * 18) / 5;
        kutular.forEach((k, i) => {
          const bx = KX + i * (bw + 18);
          kutu(x, R.kagitAcik, bx, KY, bw, 104); kutu(x, i === 0 ? R.kirmizi : R.murekkep, bx, KY, bw, 5);
          yaz(x, k.ad, bx + 18, KY + 40, { font: f(700, 21, FD), renk: R.soluk, maxW: bw - 30 });
          yaz(x, k.y, bx + 18, KY + 86, { font: f(800, 36), renk: k.renk || R.murekkep, maxW: bw - 30 });
        });
      }
      grafik(x, { px: KX, py: KY + 130, w: KW, h: KH - 150, l: d.map((q, i) => ({ et: ay3(q.a) + (l.length > 1 && (i === 0 || q.a.slice(0, 4) !== l[i - 1].slice(0, 4)) ? ` ${q.a.slice(2, 4)}` : ''), v: q.v, vurgu: q.a === son })), cizgi: !T.tutar, fmt, baslik: buyuk(T.ad) + ' · ' + T.birim });
    };
    const t = { kolonlar: [{ ad: 'Ay' }, { ad: `${T.ad} · ${T.birim}` }, { ad: 'Önceki aya göre' }], satirlar: d.map((q, i) => ({ tip: q.a === son ? 'vurgu' : '', h: [u.ayAd(q.a), fmt(q.v), i ? Object.assign({ y: '' }, GT.paylas.degisim(q.v, d[i - 1].v, 1)) : ''] })) };
    s.model = () => modelYap(s, t);
    return s;
  }

  /** Ayarlardan slaytlar: { aylar, trendler, slaytlar } */
  function slaytlar(ayar) {
    const veriA = GT.store.veriAylari();
    const aylar = Array.from(new Set((ayar.aylar || []).filter((a) => veriA.includes(a)))).sort();
    if (!aylar.length) return [];
    const son = aylar[aylar.length - 1], v = GT.rapor.veri(son), sec = new Set(ayar.slaytlar || VARSAYILAN), l = [];
    if (sec.has('ozet')) aylar.slice(-12).forEach((a) => l.push(ozetSlayt(a)));
    if (sec.has('aylik') && bolum(v, 'aylik')) l.push(tabloSlayt(bolum(v, 'aylik'), 'aylik'));
    if (sec.has('kopru') && v.kopru) l.push(kopruSlayt(v));
    if (sec.has('yillik') && bolum(v, 'yillik')) l.push(tabloSlayt(bolum(v, 'yillik'), 'yillik'));
    if (sec.has('aylar') && aylar.length > 1) l.push(aylarSlayt(aylar));
    (ayar.trendler || []).filter((t) => TRENDLER[t]).forEach((t) => l.push(trendSlayt(t, aylar)));
    if (sec.has('sirket') && bolum(v, 'sirket')) l.push(tabloSlayt(bolum(v, 'sirket'), 'sirket', (k, i) => i === 0 || /^(Alış|Ödenecek|Geçen aya göre)$/.test(k.ad) || /%/.test(k.ad)));
    if (sec.has('cng') && bolum(v, 'cng')) l.push(tabloSlayt(bolum(v, 'cng'), 'cng', (k, i) => i === 0 || /^(Alış|Ödenecek|Fiyat farkı|Geçen aya göre)$/.test(k.ad)));
    if (sec.has('kapak')) l.unshift(kapakSlayt(ayar, aylar, l.map((q) => q.baslik)));
    return l;
  }

  /** Slaytı 1600 × 900 tuvale çizer (çerçeve: üst şerit, başlık, alt bilgi, sayfa numarası) */
  function cizTuval(s, i, n, ayar) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    kutu(x, R.kagit, 0, 0, W, H);
    if (!s.kapak) {
      kutu(x, R.murekkep, 0, 0, W, 14); kutu(x, R.kirmizi, 0, 14, W, 4);
      yaz(x, buyuk(GT.ozet.baslik()), KX, 72, { font: f(700, 22, FD), renk: R.soluk, maxW: KW - 200 });
      yaz(x, buyuk(s.baslik), KX, 138, { font: f(800, 54), maxW: KW });
      kutu(x, R.kirmizi, KX, 156, 70, 7);
      yaz(x, s.alt || '', KX, 200, { font: f(400, 24, FD), renk: R.soluk, maxW: KW });
      kutu(x, R.murekkep, KX, H - 62, KW, 2);
      yaz(x, `Gaz Takip Programı · ${ayar.ad || donemAdi((ayar.aylar || []).slice().sort()) + ' sunumu'} · ${u.tarih(new Date())}`, KX, H - 28, { font: f(400, 19, FD), renk: R.soluk, maxW: KW - 200 });
      yaz(x, `${i + 1} / ${n}`, W - KX, H - 28, { font: f(700, 22, FD), renk: R.murekkep, hiza: 'right' });
    }
    try { s.ciz(x); } catch (e) { console.warn('sunum slaytı', s.id, e); yaz(x, 'Bu slayt çizilemedi', W / 2, H / 2, { font: f(700, 30), renk: R.kirmizi, hiza: 'center' }); }
    return c;
  }
  const jpeg = (c) => new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', 0.92));
  async function yaziTipleri() {
    if (!document.fonts || !document.fonts.load) return;
    try { await Promise.all(['800 40px Montserrat', '700 40px Montserrat', '500 40px Montserrat', '700 20px "Courier Prime"', '400 20px "Courier Prime"'].map((q) => document.fonts.load(q))); } catch (e) { /* yedek yazı tipi */ }
  }
  /** Ayarlardan resimler: [{ s, blob, url }] */
  async function uret(ayar) {
    await yaziTipleri();
    const l = slaytlar(ayar), sonuc = [];
    for (let i = 0; i < l.length; i++) { const c = cizTuval(l[i], i, l.length, ayar); const blob = await jpeg(c); sonuc.push({ s: l[i], blob, url: URL.createObjectURL(blob), w: c.width, h: c.height }); c.width = c.height = 0; }
    return sonuc;
  }

  // ---------------- PDF (kütüphanesiz: her sayfada bir JPEG) ----------------
  const pdfMetin = (s) => { let h = 'FEFF'; for (const ch of String(s)) { const k = ch.codePointAt(0); if (k <= 0xffff) h += k.toString(16).padStart(4, '0').toUpperCase(); } return `<${h}>`; };
  async function pdfYap(sayfalar, baslik) {
    const enc = new TextEncoder(), parca = [], ofs = [];
    let uz = 0;
    const ekle = (p) => { const b = typeof p === 'string' ? enc.encode(p) : p; parca.push(b); uz += b.length; };
    const nesne = (no, govde) => { ofs[no] = uz; ekle(`${no} 0 obj\n`); govde(); ekle('\nendobj\n'); };
    const PW = 960, PH = 540, n = sayfalar.length, sn = (i) => 4 + i * 3;
    ekle('%PDF-1.4\n'); ekle(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
    nesne(1, () => ekle('<< /Type /Catalog /Pages 2 0 R >>'));
    nesne(2, () => ekle(`<< /Type /Pages /Count ${n} /Kids [${sayfalar.map((_, i) => `${sn(i)} 0 R`).join(' ')}] >>`));
    const d = new Date(), iki = (q) => String(q).padStart(2, '0');
    nesne(3, () => ekle(`<< /Title ${pdfMetin(baslik)} /Producer (Gaz Takip Programi) /CreationDate (D:${d.getFullYear()}${iki(d.getMonth() + 1)}${iki(d.getDate())}${iki(d.getHours())}${iki(d.getMinutes())}${iki(d.getSeconds())}) >>`));
    for (let i = 0; i < n; i++) {
      const s = sayfalar[i], veri = new Uint8Array(await s.blob.arrayBuffer()), p = sn(i);
      nesne(p, () => ekle(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /S${i} ${p + 1} 0 R >> >> /Contents ${p + 2} 0 R >>`));
      nesne(p + 1, () => { ekle(`<< /Type /XObject /Subtype /Image /Width ${s.w} /Height ${s.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${veri.length} >>\nstream\n`); ekle(veri); ekle('\nendstream'); });
      const akis = `q ${PW} 0 0 ${PH} 0 0 cm /S${i} Do Q`;
      nesne(p + 2, () => ekle(`<< /Length ${akis.length} >>\nstream\n${akis}\nendstream`));
    }
    const say = 4 + n * 3, xref = uz;
    let t = `xref\n0 ${say}\n0000000000 65535 f \n`;
    for (let k = 1; k < say; k++) t += `${String(ofs[k]).padStart(10, '0')} 00000 n \n`;
    ekle(t);
    ekle(`trailer\n<< /Size ${say} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parca, { type: 'application/pdf' });
  }
  const mobil = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  const dosyaAdi = (t) => String(t || 'sunum').toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (h) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[h]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sunum';
  /** PDF'i telefonda paylaşım ekranıyla gönderir, masaüstünde indirir */
  async function pdfGonder(resimler, ad) {
    const blob = await pdfYap(resimler, ad), ismi = dosyaAdi(ad) + '.pdf';
    if (GT.sunum.indirme) { GT.sunum.sonPdf = blob; return blob; } // sınama: indirme / paylaşım yapılmaz
    const dosya = typeof File === 'function' ? new File([blob], ismi, { type: 'application/pdf' }) : null;
    if (mobil() && dosya && navigator.canShare && navigator.canShare({ files: [dosya] })) {
      try { await navigator.share({ files: [dosya], title: ad }); return blob; } catch (e) { if (e && e.name === 'AbortError') return blob; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ismi; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    u.toast(`PDF hazır: ${ismi} (indirilenler)`, 'ok');
    return blob;
  }

  // ---------------- önizleme penceresi ----------------
  const kayitlar = () => (Array.isArray(GT.S.ana.sunumlar) ? GT.S.ana.sunumlar : []);
  const ayarYazi = (a) => `${donemAdi((a.aylar || []).slice().sort())}${(a.trendler || []).length ? ' · trend: ' + a.trendler.map((t) => (TRENDLER[t] || { ad: t }).ad).join(', ') : ''}`;
  async function onizle(ayar, kayitli) {
    const yukle = u.el('<div class="sn-yukle">Sunum hazırlanıyor…</div>');
    const ic = u.el('<div class="sn-onizle"></div>');
    ic.appendChild(yukle);
    let resimler = [], i = 0, kayitId = kayitli ? kayitli.id : null;
    const ad = () => ayar.ad || `${donemAdi((ayar.aylar || []).slice().sort())} sunumu`;
    const ciz = () => {
      const r = resimler[i];
      ic.innerHTML = `<div class="sn-arac"><b class="sn-ad">${u.esc(ad())}</b><span class="sn-say">${resimler.length} slayt</span><span class="bosluk"></span>
          <button type="button" class="btn kucuk${kayitId ? '' : ' ana'}" data-sn="kaydet"${GT.app.telSalt || !GT.yetki.var('rapor', 'e') ? ' hidden' : ''}${kayitId ? ' disabled' : ''}>${kayitId ? '✓ Kayıtlı sunumlarda' : '💾 Kaydet'}</button>
          <button type="button" class="btn kucuk" data-sn="pdf" title="${mobil() ? 'PDF olarak paylaş (WhatsApp, e-posta…)' : 'PDF olarak indir (gönderime hazır)'}">${mobil() ? '📤 PDF paylaş' : '⬇ PDF'}</button><span class="sn-paylas"></span></div>
        <div class="sn-sahne"><button type="button" class="sn-ok" data-sn="geri" aria-label="Önceki slayt"${i ? '' : ' disabled'}>‹</button>
          <figure class="sn-slayt"><img src="${r.url}" alt="${u.esc(`${i + 1}. slayt: ${r.s.baslik}`)}"><figcaption>${i + 1} / ${resimler.length} · ${u.esc(r.s.baslik)}</figcaption></figure>
          <button type="button" class="sn-ok" data-sn="ileri" aria-label="Sonraki slayt"${i < resimler.length - 1 ? '' : ' disabled'}>›</button></div>
        <div class="sn-kucuk" role="list">${resimler.map((q, k) => `<button type="button" role="listitem" class="sn-k${k === i ? ' secili' : ''}" data-sn-git="${k}" aria-label="${k + 1}. slayt: ${u.esc(q.s.baslik)}"${k === i ? ' aria-current="true"' : ''}><img src="${q.url}" alt=""><span>${k + 1}</span></button>`).join('')}</div>`;
      ic.querySelector('.sn-paylas').appendChild(GT.paylas.buton(() => resimler[i].s.model()));
      const sk = ic.querySelector('.sn-k.secili'); if (sk && sk.scrollIntoView) sk.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    const git = (k) => { if (k < 0 || k >= resimler.length) return; i = k; ciz(); };
    ic.addEventListener('click', async (e) => {
      const g = e.target.closest('[data-sn-git]');
      if (g) { git(+g.dataset.snGit); const nb = ic.querySelector(`[data-sn-git="${i}"]`); if (nb) nb.focus(); return; }
      const b = e.target.closest('[data-sn]');
      if (!b || b.disabled) return;
      const ne = b.dataset.sn;
      if (ne === 'geri' || ne === 'ileri') { git(i + (ne === 'geri' ? -1 : 1)); const nb = ic.querySelector(`[data-sn="${ne}"]`); if (nb && !nb.disabled) nb.focus(); return; }
      if (ne === 'pdf') { b.disabled = true; b.textContent = 'PDF hazırlanıyor…'; try { await pdfGonder(resimler, ad()); } finally { ciz(); } return; }
      if (ne === 'kaydet') {
        const yeni = await adSor(ad());
        if (!yeni) return;
        ayar.ad = yeni;
        const kayit = { id: Date.now().toString(36), ad: yeni, aylar: (ayar.aylar || []).slice().sort(), trendler: (ayar.trendler || []).slice(), slaytlar: (ayar.slaytlar || VARSAYILAN).slice(), tarih: new Date().toISOString() };
        const kisi = GT.app.kullaniciAdi && GT.app.kullaniciAdi(); if (kisi) kayit.kisi = kisi;
        GT.S.ana.sunumlar = [kayit].concat(kayitlar());
        GT.store.anaDegisti();
        kayitId = kayit.id;
        u.toast(`"${yeni}" kayıtlı sunumlara eklendi`, 'ok');
        ciz();
        document.dispatchEvent(new CustomEvent('gt-sunum'));
      }
    });
    ic.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea, select, .paylas-menu')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); git(i - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); git(i + 1); }
    });
    const p = u.modal({ baslik: '🎞 Sunum önizleme', icerik: ic, genis: true, butonlar: [] });
    resimler = await uret(ayar);
    if (!resimler.length) { ic.innerHTML = '<p class="soluk">Seçilen aylarda veri yok.</p>'; } else ciz();
    GT.sunum.acik = { resimler, git, ic };
    return p.then(() => { resimler.forEach((r) => URL.revokeObjectURL(r.url)); GT.sunum.acik = null; });
  }
  function adSor(ilk) {
    const ic = u.el(`<div class="form"><label>Sunumun adı<input type="text" name="ad" value="${u.esc(ilk)}"></label><p class="soluk kucuk">Kayıtlı sunum açılınca güncel verilerle yeniden hazırlanır.</p></div>`);
    return u.modal({ baslik: '💾 Sunumu kaydet', icerik: ic, butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: '💾 Kaydet', tip: 'ana', deger: (c) => c.querySelector('[name=ad]').value.trim() }],
      acilinca: (c) => { const q = c.querySelector('input'); q.select(); q.addEventListener('keydown', (e) => { if (e.key === 'Enter') c.closest('.modal').querySelector('.modal-alt .btn.ana').click(); }); } });
  }

  // ---------------- Rapor & Sunum sayfasındaki kart: seçim ve kayıtlı sunumlar ----------------
  function secOku(ay) {
    let a = {};
    try { a = JSON.parse(localStorage.getItem(AYAR) || '{}') || {}; } catch (e) { a = {}; }
    const veriA = GT.store.veriAylari();
    let aylar = (Array.isArray(a.aylar) ? a.aylar : []).filter((q) => veriA.includes(q));
    if (!aylar.length) aylar = [ay];
    return { aylar, trendler: Array.isArray(a.trendler) ? a.trendler.filter((t) => TRENDLER[t]) : [], slaytlar: Array.isArray(a.slaytlar) ? a.slaytlar : VARSAYILAN.slice() };
  }
  const secYaz = (s) => localStorage.setItem(AYAR, JSON.stringify({ aylar: s.aylar, trendler: s.trendler, slaytlar: s.slaytlar }));
  function kart(ay) {
    const veriA = GT.store.veriAylari();
    const k = u.el('<section class="kart sn-kart" aria-label="Sunum hazırla"></section>');
    let sec = secOku(ay);
    const ciz = () => {
      const yillar = Array.from(new Set(veriA.map((a) => a.slice(0, 4)))).sort().reverse();
      const kl = kayitlar();
      const n = slaytlar(sec).length;
      k.innerHTML = `<h3>🎞 Sunum hazırla <span class="soluk kucuk">ayları ya da trendi seçin · program renklerinde · önizleme, kaydet, PDF</span></h3>
        <div class="sn-sec">
          <div class="pn-grup" role="group" aria-label="Hızlı seçim"><span class="et">Aylar</span><button type="button" class="kd-cip" data-hz="1">Bu ay</button><button type="button" class="kd-cip" data-hz="3">Son 3 ay</button><button type="button" class="kd-cip" data-hz="6">Son 6 ay</button><button type="button" class="kd-cip" data-hz="12">Son 12 ay</button><button type="button" class="kd-cip" data-hz="yil">${ay.slice(0, 4)} yılı</button></div>
          <div class="sn-aylar">${yillar.map((y) => `<div class="sn-yil"><b>${y}</b>${veriA.filter((a) => a.slice(0, 4) === y).map((a) => { const on = sec.aylar.includes(a); return `<button type="button" class="kd-cip${on ? ' aktif' : ''}${a === ay ? ' bu' : ''}" data-ay="${a}" aria-pressed="${on}" title="${u.esc(u.ayAd(a))}">${ay3(a)}</button>`; }).join('')}</div>`).join('')}</div>
          <div class="pn-grup" role="group" aria-label="Trend"><span class="et">Trend</span>${Object.keys(TRENDLER).map((t) => { const on = sec.trendler.includes(t); return `<button type="button" class="kd-cip${on ? ' aktif' : ''}" data-tr="${t}" aria-pressed="${on}">${on ? '✓ ' : ''}${u.esc(TRENDLER[t].ad)}</button>`; }).join('')}</div>
          <div class="pn-grup sn-slaytlar" role="group" aria-label="Slaytlar"><span class="et">Slaytlar</span>${SLAYT.map((q) => { const on = sec.slaytlar.includes(q.id); return `<button type="button" class="kd-cip${on ? ' aktif' : ''}" data-sl="${q.id}" aria-pressed="${on}">${on ? '✓' : '＋'} ${u.esc(q.ad)}</button>`; }).join('')}</div>
          <div class="sn-yap"><button type="button" class="btn ana" data-sn-yap${n ? '' : ' disabled'}>🎞 Sunum yap</button><span class="soluk kucuk">${u.esc(donemAdi(sec.aylar.slice().sort()))} · ${n} slayt${sec.aylar.length > 1 ? '' : ' · trend için son 12 ay'}</span></div>
        </div>
        <div class="sn-kayitli"><h4>Kayıtlı sunumlar <small>${kl.length}</small></h4>${kl.length ? `<ul>${kl.map((q) => `<li><div class="sn-k-ad"><b>${u.esc(q.ad)}</b><small>${u.esc(ayarYazi(q))} · ${u.tarih(new Date(q.tarih))}${q.kisi ? ' · ' + u.esc(q.kisi) : ''}</small></div><span class="sn-k-arac"><button type="button" class="btn kucuk" data-kk="ac" data-id="${q.id}">Aç</button><button type="button" class="btn kucuk" data-kk="pdf" data-id="${q.id}" title="PDF">PDF</button><button type="button" class="btn kucuk tehlike" data-kk="sil"${GT.app.telSalt || !GT.yetki.var('rapor', 's') ? ' hidden' : ''} data-id="${q.id}" title="Sil" aria-label="${u.esc(q.ad)}: sil">🗑</button></span></li>`).join('')}</ul>` : '<p class="soluk kucuk">Henüz kayıtlı sunum yok. Sunumu önizlemede "💾 Kaydet" ile buraya ekleyin.</p>'}</div>`;
    };
    k.addEventListener('click', async (e) => {
      const odak = (q) => { const nb = k.querySelector(q); if (nb) nb.focus(); };
      const a = e.target.closest('[data-ay]');
      if (a) { const l = sec.aylar.includes(a.dataset.ay) ? sec.aylar.filter((q) => q !== a.dataset.ay) : sec.aylar.concat([a.dataset.ay]); sec.aylar = l.length ? l : [a.dataset.ay]; secYaz(sec); ciz(); odak(`[data-ay="${a.dataset.ay}"]`); return; }
      const hz = e.target.closest('[data-hz]');
      if (hz) { const l = veriA.filter((q) => q <= ay); sec.aylar = hz.dataset.hz === 'yil' ? l.filter((q) => q.slice(0, 4) === ay.slice(0, 4)) : l.slice(-+hz.dataset.hz); secYaz(sec); ciz(); odak(`[data-hz="${hz.dataset.hz}"]`); return; }
      const tr = e.target.closest('[data-tr]');
      if (tr) { const t = tr.dataset.tr; sec.trendler = sec.trendler.includes(t) ? sec.trendler.filter((q) => q !== t) : sec.trendler.concat([t]); secYaz(sec); ciz(); odak(`[data-tr="${t}"]`); return; }
      const sl = e.target.closest('[data-sl]');
      if (sl) { const t = sl.dataset.sl; sec.slaytlar = sec.slaytlar.includes(t) ? sec.slaytlar.filter((q) => q !== t) : sec.slaytlar.concat([t]); secYaz(sec); ciz(); odak(`[data-sl="${t}"]`); return; }
      if (e.target.closest('[data-sn-yap]')) { onizle({ aylar: sec.aylar.slice(), trendler: sec.trendler.slice(), slaytlar: sec.slaytlar.slice() }); return; }
      const kk = e.target.closest('[data-kk]');
      if (kk) {
        const q = kayitlar().find((x) => x.id === kk.dataset.id);
        if (!q) return;
        if (kk.dataset.kk === 'ac') { onizle(Object.assign({}, q), q); return; }
        if (kk.dataset.kk === 'pdf') { kk.disabled = true; kk.textContent = '…'; try { const r = await uret(q); if (r.length) await pdfGonder(r, q.ad); r.forEach((x) => URL.revokeObjectURL(x.url)); } finally { ciz(); } return; }
        if (kk.dataset.kk === 'sil') {
          if (!(await u.onay(`"${q.ad}" kayıtlı sunumlardan silinsin mi?`, { evet: 'Sil', tehlike: true }))) return;
          GT.S.ana.sunumlar = kayitlar().filter((x) => x.id !== q.id);
          if (!GT.S.ana.sunumlar.length) delete GT.S.ana.sunumlar;
          GT.store.anaDegisti(); u.toast('Sunum silindi · geri almak için ↶', 'ok'); ciz();
        }
      }
    });
    const dinle = () => { if (!k.isConnected) { document.removeEventListener('gt-sunum', dinle); return; } ciz(); };
    document.addEventListener('gt-sunum', dinle);
    ciz();
    return k;
  }

  GT.sunum = { kart, onizle, slaytlar, uret, pdfYap, TRENDLER, SLAYT, indirme: false };
})();
