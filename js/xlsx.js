/* Gaz Takip Programı - bağımlılıksız basit .xlsx yazıcı (rapor/yedek dışa aktarımı için) */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  const enc = new TextEncoder();

  // ---- CRC32 + ZIP (sıkıştırmasız "store") ----
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  /** ham: Blob yerine bayt dizisi (v75: e-posta taslağı tıklamanın içinde, beklemeden hazırlansın) */
  function zip(dosyalar, ham) {
    const parcalar = [], merkez = []; let ofs = 0;
    const d = new Date();
    const dosTime = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;
    const dosDate = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
    for (const f of dosyalar) {
      const ad = enc.encode(f.ad), veri = typeof f.veri === 'string' ? enc.encode(f.veri) : f.veri, crc = crc32(veri);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, veri.length, true); lh.setUint32(22, veri.length, true); lh.setUint16(26, ad.length, true); lh.setUint16(28, 0, true);
      parcalar.push(new Uint8Array(lh.buffer), ad, veri);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, veri.length, true); ch.setUint32(24, veri.length, true); ch.setUint16(28, ad.length, true);
      ch.setUint32(42, ofs, true);
      merkez.push(new Uint8Array(ch.buffer), ad);
      ofs += 30 + ad.length + veri.length;
    }
    const mBoy = merkez.reduce((t, p) => t + p.length, 0);
    const son = new DataView(new ArrayBuffer(22));
    son.setUint32(0, 0x06054b50, true); son.setUint16(8, dosyalar.length, true); son.setUint16(10, dosyalar.length, true);
    son.setUint32(12, mBoy, true); son.setUint32(16, ofs, true);
    const hepsi = [...parcalar, ...merkez, new Uint8Array(son.buffer)];
    if (ham) { const t = new Uint8Array(hepsi.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of hepsi) { t.set(p, o); o += p.length; } return t; }
    return new Blob(hepsi, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  function kolon(n) { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

  // stil: 0 normal, 1 başlık, 2 sayı, 3 kalın sayı, 4 kalın metin, 5 sayı(4 ondalık), 6 yüzde, 7 sayı(6 ondalık, birim fiyat)
  const STIL = { normal: 0, baslik: 1, sayi: 2, kalinSayi: 3, kalin: 4, sayi4: 5, yuzde: 6, sayi6: 7 };
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="4"><numFmt numFmtId="164" formatCode="#,##0.00;[Red]\\-#,##0.00"/><numFmt numFmtId="165" formatCode="#,##0.0000"/><numFmt numFmtId="166" formatCode="0.00%"/><numFmt numFmtId="167" formatCode="#,##0.000000"/></numFmts>
<fonts count="3"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF12355B"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7EDF5"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD9D9D9"/></left><right style="thin"><color rgb="FFD9D9D9"/></right><top style="thin"><color rgb="FFD9D9D9"/></top><bottom style="thin"><color rgb="FFD9D9D9"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="164" fontId="2" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="167" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
</cellXfs></styleSheet>`;

  /**
   * Serbest stil (v50: Paylaş › Excel, tablo ekrandaki renkleriyle gitsin): hücre { v, st: { k: kalın, r: yazı rengi, z: zemin,
   * b: sayı biçimi, h: 'left'|'right'|'center', g: girinti, p: punto, c: çerçeve rengi, u: üst çizgi rengi, s: satırlara böl,
   * sl: soldaki kalın çizginin rengi (v75: Sm3 ve TL sütun grupları arasında ayırıcı) } }
   */
  function stilDefteri() {
    const xf = new Map(), font = [], dolgu = [], cerceve = [], bicim = [];
    const renk = (r) => 'FF' + String(r).replace('#', '').toUpperCase();
    const sira = (l, s, ilk) => { let i = l.indexOf(s); if (i < 0) i = l.push(s) - 1; return ilk + i; };
    return {
      no(st) {
        const f = sira(font, `<font>${st.k ? '<b/>' : ''}<sz val="${st.p || 10}"/><color rgb="${renk(st.r || '#000000')}"/><name val="Arial"/></font>`, 3);
        const d = st.z ? sira(dolgu, `<fill><patternFill patternType="solid"><fgColor rgb="${renk(st.z)}"/><bgColor indexed="64"/></patternFill></fill>`, 4) : 0;
        const kenar = (ad, r, kalin) => (r ? `<${ad} style="${kalin ? 'medium' : 'thin'}"><color rgb="${renk(r)}"/></${ad}>` : `<${ad}/>`);
        const c = st.c || st.u || st.sl ? sira(cerceve, `<border>${st.sl ? kenar('left', st.sl, true) : kenar('left', st.c)}${kenar('right', st.c)}${st.u ? kenar('top', st.u, true) : kenar('top', st.c)}${kenar('bottom', st.c)}<diagonal/></border>`, 2) : 0;
        const b = st.b ? sira(bicim, st.b, 168) : 0;
        const x1 = `<xf numFmtId="${b}" fontId="${f}" fillId="${d}" borderId="${c}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${st.h || 'left'}" vertical="center"${st.g ? ` indent="${st.g}"` : ''}${st.s ? ' wrapText="1"' : ''}/></xf>`;
        if (!xf.has(x1)) xf.set(x1, 8 + xf.size);
        return xf.get(x1);
      },
      xml() {
        if (!xf.size) return stylesXml;
        const ekle = (t, ad, n, ek) => t.replace(`<${ad} count="${n}">`, `<${ad} count="${n + ek.length}">`).replace(`</${ad}>`, () => ek.join('') + `</${ad}>`);
        let t = ekle(stylesXml, 'numFmts', 4, bicim.map((b, i) => `<numFmt numFmtId="${168 + i}" formatCode="${x(b)}"/>`));
        t = ekle(t, 'fonts', 3, font); t = ekle(t, 'fills', 4, dolgu); t = ekle(t, 'borders', 2, cerceve);
        return ekle(t, 'cellXfs', 8, Array.from(xf.keys()));
      },
    };
  }

  /**
   * sayfalar: [{ ad, satirlar: [[hücre...]], genislik: [n...], baslikSatiri: 0 }]
   * hücre: sayı | metin | null | { v, s: 'baslik'|'sayi'|'kalinSayi'|'kalin'|'sayi4'|'yuzde'|'sayi6', f: formül }
   *   v36: f verilirse hücre formüllüdür (İngilizce işlev adları, virgül ayırıcı, = olmadan: 'F5*H5'); v son hesaplanan değer.
   *   Formül varsa Excel dosyayı açınca hepsini yeniden hesaplar. sf.filtre === false: başlık satırına süzgeç konmaz.
   *   v50: sf.yukseklik { satır: punto }, sf.izgara === false (kılavuz çizgileri gizli), sf.sigdir (yazdırınca sayfa enine sığar).
   *   v75: sf.birlesik ['B9:D9', …] birleştirilmiş hücreler (sütun grubu başlığı); ham: Blob yerine bayt dizisi döner.
   */
  function olustur(sayfalar, ham) {
    const dosyalar = [];
    const adlar = [];
    let formulVar = false;
    const defter = stilDefteri();
    sayfalar.forEach((sf, i) => {
      let ad = String(sf.ad || 'Sayfa' + (i + 1)).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
      while (adlar.includes(ad)) ad = ad.slice(0, 28) + '_' + i;
      adlar.push(ad);
      let xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">';
      const bs = sf.baslikSatiri === undefined ? 0 : sf.baslikSatiri;
      if (sf.sigdir) xml += '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>';
      const izgara = sf.izgara === false ? ' showGridLines="0"' : '';
      if (izgara && !(bs !== null && bs >= 0 && sf.satirlar.length > bs + 1)) xml += `<sheetViews><sheetView${izgara} workbookViewId="0"/></sheetViews>`;
      if (bs !== null && bs >= 0 && sf.satirlar.length > bs + 1) xml += `<sheetViews><sheetView${izgara} workbookViewId="0"><pane ySplit="${bs + 1}" topLeftCell="A${bs + 2}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`;
      if (sf.genislik && sf.genislik.length) xml += '<cols>' + sf.genislik.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>';
      xml += '<sheetData>';
      sf.satirlar.forEach((satir, r) => {
        const yuk = sf.yukseklik && sf.yukseklik[r];
        xml += `<row r="${r + 1}"${yuk ? ` ht="${yuk}" customHeight="1"` : ''}>`;
        (satir || []).forEach((h, c) => {
          if (h === null || h === undefined || h === '') return;
          let v = h, s = null;
          if (typeof h === 'object' && !(h instanceof Date)) { v = h.v; s = h.st ? defter.no(h.st) : STIL[h.s] || 0; }
          const ref = kolon(c) + (r + 1);
          if (r === bs && s === null) s = STIL.baslik;
          if (typeof h === 'object' && h && h.f) {
            formulVar = true;
            xml += `<c r="${ref}" s="${s === null ? STIL.sayi : s}"><f>${x(String(h.f).replace(/^=/, ''))}</f>${typeof v === 'number' && isFinite(v) ? `<v>${v}</v>` : ''}</c>`;
          } else if (typeof v === 'number' && isFinite(v)) {
            if (s === null) s = Number.isInteger(v) && Math.abs(v) < 100000 && !sf.ondalikZorla ? 0 : STIL.sayi;
            xml += `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
          } else if (v !== null && v !== undefined && v !== '') {
            xml += `<c r="${ref}" s="${s || 0}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
          } else if (h.st) xml += `<c r="${ref}" s="${s}"/>`;
        });
        xml += '</row>';
      });
      xml += '</sheetData>';
      if (bs !== null && bs >= 0 && sf.filtre !== false && sf.satirlar.length > bs + 1 && sf.satirlar[bs]) xml += `<autoFilter ref="A${bs + 1}:${kolon(sf.satirlar[bs].length - 1)}${sf.satirlar.length}"/>`;
      if (sf.birlesik && sf.birlesik.length) xml += `<mergeCells count="${sf.birlesik.length}">${sf.birlesik.map((a) => `<mergeCell ref="${a}"/>`).join('')}</mergeCells>`;
      xml += '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
      dosyalar.push({ ad: `xl/worksheets/sheet${i + 1}.xml`, veri: xml });
    });
    const wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      adlar.map((a, i) => `<sheet name="${x(a)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets>' + (formulVar ? '<calcPr calcId="191029" fullCalcOnLoad="1"/>' : '') + '</workbook>';
    const wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      adlar.map((a, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${adlar.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
    const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      adlar.map((a, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>';
    const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    return zip([
      { ad: '[Content_Types].xml', veri: ct },
      { ad: '_rels/.rels', veri: rels },
      { ad: 'xl/workbook.xml', veri: wb },
      { ad: 'xl/_rels/workbook.xml.rels', veri: wbRels },
      { ad: 'xl/styles.xml', veri: defter.xml() },
      ...dosyalar,
    ], ham);
  }

  // ---------------- okuma (v47: TÜFE sayfası › Excel'den yükle) ----------------
  /** Zip içindeki dosyalar: ad → metin veren işlev. Boyutlar sondaki dizinden okunur (Excel ikisini de böyle yazar) */
  function zipAc(tampon) {
    const b = new Uint8Array(tampon), d = new DataView(tampon), o = new Map();
    let s = b.length - 22;
    while (s >= 0 && d.getUint32(s, true) !== 0x06054b50) s--;
    if (s < 0) throw new Error('Bu bir Excel (.xlsx) dosyası değil');
    let p = d.getUint32(s + 16, true);
    for (let i = d.getUint16(s + 10, true); i > 0 && d.getUint32(p, true) === 0x02014b50; i--) {
      const tur = d.getUint16(p + 10, true), boy = d.getUint32(p + 20, true), n = d.getUint16(p + 28, true), yer = d.getUint32(p + 42, true);
      o.set(new TextDecoder().decode(b.subarray(p + 46, p + 46 + n)), async () => {
        const bas = yer + 30 + d.getUint16(yer + 26, true) + d.getUint16(yer + 28, true), ic = b.subarray(bas, bas + boy);
        if (tur === 0) return new TextDecoder().decode(ic);
        return new Response(new Blob([ic]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      });
      p += 46 + n + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    }
    return o;
  }
  /** .xlsx / .xlsm okur → [{ ad, t1904, satirlar: [[{ v: sayı|metin|doğru/yanlış, f: formüllü mü } | undefined, …], …] }] (satir ve sütun sırası Excel'deki gibi) */
  async function oku(tampon) {
    const z = zipAc(tampon), xml = async (ad) => (z.has(ad) ? new DOMParser().parseFromString(await z.get(ad)(), 'application/xml') : null);
    const al = (e, ad) => [...e.getElementsByTagNameNS('*', ad)], rKimlik = (e) => [...e.attributes].find((x) => x.localName === 'id' && x.name !== 'id');
    const wb = await xml('xl/workbook.xml'), rel = await xml('xl/_rels/workbook.xml.rels');
    if (!wb || !rel) throw new Error('Excel dosyasının içi okunamadı');
    const metin = (e) => al(e, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');
    const ss = await xml('xl/sharedStrings.xml'), ortak = ss ? al(ss, 'si').map(metin) : [];
    const yol = new Map(al(rel, 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target')])), pr = al(wb, 'workbookPr')[0], t1904 = !!pr && /^(1|true)$/.test(pr.getAttribute('date1904') || '');
    const l = [];
    for (const sf of al(wb, 'sheet')) {
      const k = rKimlik(sf), h = k && yol.get(k.value); if (!h) continue;
      const x = await xml(h[0] === '/' ? h.slice(1) : 'xl/' + h.replace(/^\.\//, '')); if (!x) continue;
      const satirlar = [];
      for (const r of al(x, 'row')) {
        const s = (satirlar[(+r.getAttribute('r') || satirlar.length + 1) - 1] = []);
        for (const c of al(r, 'c')) {
          const ref = (c.getAttribute('r') || '').match(/^[A-Z]+/), j = ref ? [...ref[0]].reduce((t, q) => t * 26 + q.charCodeAt(0) - 64, 0) - 1 : s.length;
          const t = c.getAttribute('t'), ve = [...c.children].find((q) => q.localName === 'v'), ham = ve ? ve.textContent : null;
          const v = t === 'inlineStr' ? metin(c) : ham === null || t === 'e' ? null : t === 's' ? ortak[+ham] : t === 'str' ? ham : t === 'b' ? ham === '1' : Number(ham);
          if (v !== null && v !== undefined && v !== '') s[j] = { v, f: [...c.children].some((q) => q.localName === 'f') };
        }
      }
      l.push({ ad: sf.getAttribute('name'), t1904, satirlar });
    }
    return l;
  }

  GT.xlsx = {
    olustur,
    oku,
    indir(dosyaAdi, sayfalar) { GT.u.indir(dosyaAdi.endsWith('.xlsx') ? dosyaAdi : dosyaAdi + '.xlsx', olustur(sayfalar)); },
    /** Basit tablo tanımından sayfa üretir: sutunlar [{b, k|f, tip:'num'|'num4'|'text'}], satirlar, toplam */
    tablo(ad, sutunlar, satirlar, { toplam = false, ust = [] } = {}) {
      const rows = ust.map((r) => r.map((v) => (typeof v === 'string' ? { v, s: 'kalin' } : v)));
      const bs = rows.length;
      rows.push(sutunlar.map((s) => s.b));
      for (const r of satirlar) {
        rows.push(sutunlar.map((s) => {
          const v = s.f ? s.f(r) : r[s.k];
          if (s.tip === 'num4' && typeof v === 'number') return { v, s: 'sayi4' };
          if (s.tip === 'num' && typeof v === 'number') return { v, s: 'sayi' };
          if (s.tip === 'yuzde' && typeof v === 'number') return { v, s: 'yuzde' };
          return v;
        }));
      }
      if (toplam) {
        rows.push(sutunlar.map((s, i) => {
          if (i === 0) return { v: 'TOPLAM', s: 'kalin' };
          if (s.tip === 'num' && s.top !== false) return { v: GT.u.sum(satirlar, (r) => (s.f ? s.f(r) : r[s.k])), s: 'kalinSayi' };
          return { v: '', s: 'kalin' };
        }));
      }
      return { ad, satirlar: rows, baslikSatiri: bs, genislik: sutunlar.map((s) => s.w || (s.tip === 'num' || s.tip === 'num4' ? 16 : 14)) };
    },
  };
})();
