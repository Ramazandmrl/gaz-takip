/* QR kod üretici (bağımlılıksız). Bayt kipinde metni QR matrisine çevirir; SVG olarak çizer.
   Telefona bağlanma bağlantısı için kullanılır (Ayarlar > Telefona bağla).
   Yapı ISO/IEC 18004'e göre: sürüm 1-40, hata düzeltme L/M/Q/H, Reed-Solomon, 8 maske. */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});

  // sürüm başına blok başı hata düzeltme kod sözcüğü ve blok sayısı (dizin 0 kullanılmaz)
  const EC_SOZ = {
    L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    Q: [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    H: [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  };
  const BLOK = {
    L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    Q: [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    H: [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
  };
  const FORMAT_SEVIYE = { L: 1, M: 0, Q: 3, H: 2 };

  const bit = (x, i) => ((x >>> i) & 1) !== 0;

  /** Sürümdeki veri+EC için kullanılabilir modül sayısı */
  function hamModul(s) {
    let r = (16 * s + 128) * s + 64;
    if (s >= 2) {
      const n = Math.floor(s / 7) + 2;
      r -= (25 * n - 10) * n - 55;
      if (s >= 7) r -= 36;
    }
    return r;
  }
  const veriSozSayisi = (s, ec) => Math.floor(hamModul(s) / 8) - EC_SOZ[ec][s] * BLOK[ec][s];

  // ---------- Reed-Solomon (GF(256), 0x11D) ----------
  function rsCarp(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
    return z & 0xff;
  }
  function rsBolen(derece) {
    const r = new Array(derece).fill(0);
    r[derece - 1] = 1;
    let kok = 1;
    for (let i = 0; i < derece; i++) {
      for (let j = 0; j < r.length; j++) { r[j] = rsCarp(r[j], kok); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      kok = rsCarp(kok, 0x02);
    }
    return r;
  }
  function rsKalan(veri, bolen) {
    const r = bolen.map(() => 0);
    for (const b of veri) {
      const k = b ^ r.shift();
      r.push(0);
      bolen.forEach((c, i) => { r[i] ^= rsCarp(c, k); });
    }
    return r;
  }

  function hizalamaKonumlari(s) {
    if (s === 1) return [];
    const n = Math.floor(s / 7) + 2;
    const adim = s === 32 ? 26 : Math.ceil((s * 4 + 4) / (n * 2 - 2)) * 2;
    const r = [6];
    for (let p = s * 4 + 10; r.length < n; p -= adim) r.splice(1, 0, p);
    return r;
  }

  /** Metni QR matrisine çevirir: { boyut, m: boolean[satır][sütun], surum, ec, maske } */
  function matris(metin, ec) {
    ec = ec || 'M';
    const bayt = Array.from(new TextEncoder().encode(String(metin)));
    // en küçük uygun sürüm
    let s = 1, bitSay = 0;
    for (; s <= 40; s++) {
      bitSay = 4 + (s <= 9 ? 8 : 16) + bayt.length * 8;
      if (bitSay <= veriSozSayisi(s, ec) * 8) break;
    }
    if (s > 40) throw new Error('Metin QR koda sığmıyor');
    // bit dizisi: kip (bayt=0100), uzunluk, veri, sonlandırıcı, dolgu
    const bitler = [];
    const ekle = (deger, uzunluk) => { for (let i = uzunluk - 1; i >= 0; i--) bitler.push((deger >>> i) & 1); };
    ekle(4, 4);
    ekle(bayt.length, s <= 9 ? 8 : 16);
    bayt.forEach((b) => ekle(b, 8));
    const kapasite = veriSozSayisi(s, ec) * 8;
    ekle(0, Math.min(4, kapasite - bitler.length));
    ekle(0, (8 - (bitler.length % 8)) % 8);
    for (let d = 0xec; bitler.length < kapasite; d ^= 0xec ^ 0x11) ekle(d, 8);
    const veri = [];
    for (let i = 0; i < bitler.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bitler[i + j]; veri.push(b); }

    // bloklara böl, EC ekle, iç içe diz
    const blokSay = BLOK[ec][s], ecUz = EC_SOZ[ec][s];
    const hamSoz = Math.floor(hamModul(s) / 8);
    const kisaBlok = blokSay - (hamSoz % blokSay), kisaUz = Math.floor(hamSoz / blokSay);
    const bolen = rsBolen(ecUz);
    const bloklar = [];
    for (let i = 0, k = 0; i < blokSay; i++) {
      const d = veri.slice(k, k + kisaUz - ecUz + (i < kisaBlok ? 0 : 1));
      k += d.length;
      const e = rsKalan(d, bolen);
      if (i < kisaBlok) d.push(0);
      bloklar.push(d.concat(e));
    }
    const sozler = [];
    for (let i = 0; i < bloklar[0].length; i++) {
      bloklar.forEach((b, j) => { if (i !== kisaUz - ecUz || j >= kisaBlok) sozler.push(b[i]); });
    }

    // matris ve sabit desenler
    const n = s * 4 + 17;
    const m = Array.from({ length: n }, () => new Array(n).fill(false));
    const sabit = Array.from({ length: n }, () => new Array(n).fill(false));
    const koy = (x, y, koyu) => { m[y][x] = koyu; sabit[y][x] = true; };
    for (let i = 0; i < n; i++) { koy(6, i, i % 2 === 0); koy(i, 6, i % 2 === 0); }
    const bulucu = (x, y) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const u = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy;
        if (xx >= 0 && xx < n && yy >= 0 && yy < n) koy(xx, yy, u !== 2 && u !== 4);
      }
    };
    bulucu(3, 3); bulucu(n - 4, 3); bulucu(3, n - 4);
    const hk = hizalamaKonumlari(s);
    hk.forEach((a, i) => hk.forEach((b, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === hk.length - 1) || (i === hk.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) koy(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const formatYaz = (maske) => {
      const d = (FORMAT_SEVIYE[ec] << 3) | maske;
      let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) koy(8, i, bit(b, i));
      koy(8, 7, bit(b, 6)); koy(8, 8, bit(b, 7)); koy(7, 8, bit(b, 8));
      for (let i = 9; i < 15; i++) koy(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) koy(n - 1 - i, 8, bit(b, i));
      for (let i = 8; i < 15; i++) koy(8, n - 15 + i, bit(b, i));
      koy(8, n - 8, true);
    };
    formatYaz(0);
    if (s >= 7) {
      let r = s;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (s << 12) | r;
      for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), c = Math.floor(i / 3); koy(a, c, bit(b, i)); koy(c, a, bit(b, i)); }
    }
    // veri modülleri (sağdan sola, iki sütunluk zikzak)
    let i = 0;
    for (let sag = n - 1; sag >= 1; sag -= 2) {
      if (sag === 6) sag = 5;
      for (let dikey = 0; dikey < n; dikey++) for (let j = 0; j < 2; j++) {
        const x = sag - j, yukari = ((sag + 1) & 2) === 0, y = yukari ? n - 1 - dikey : dikey;
        if (!sabit[y][x] && i < sozler.length * 8) { m[y][x] = bit(sozler[i >>> 3], 7 - (i & 7)); i++; }
      }
    }
    // maske: en düşük cezalıyı seç
    const maskeUygula = (k) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let t;
        switch (k) {
          case 0: t = (x + y) % 2 === 0; break;
          case 1: t = y % 2 === 0; break;
          case 2: t = x % 3 === 0; break;
          case 3: t = (x + y) % 3 === 0; break;
          case 4: t = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: t = ((x * y) % 2) + ((x * y) % 3) === 0; break;
          case 6: t = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
          default: t = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
        }
        if (t && !sabit[y][x]) m[y][x] = !m[y][x];
      }
    };
    const ceza = () => {
      let p = 0, koyu = 0;
      for (let a = 0; a < n; a++) {
        let sy = 1, sx = 1;
        for (let b = 1; b < n; b++) {
          if (m[a][b] === m[a][b - 1]) { sy++; if (sy === 5) p += 3; else if (sy > 5) p++; } else sy = 1;
          if (m[b][a] === m[b - 1][a]) { sx++; if (sx === 5) p += 3; else if (sx > 5) p++; } else sx = 1;
        }
      }
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
        const c = m[y][x];
        if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
      }
      // bulucuya benzeyen 1:1:3:1:1 desenleri
      const desen = (d) => d.join('') === '10111010000' || d.join('') === '00001011101';
      for (let a = 0; a < n; a++) for (let b = 0; b + 11 <= n; b++) {
        if (desen(m[a].slice(b, b + 11).map(Number))) p += 40;
        const sut = []; for (let k = 0; k < 11; k++) sut.push(+m[b + k][a]);
        if (desen(sut)) p += 40;
      }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) koyu++;
      p += Math.floor(Math.abs(koyu * 20 - n * n * 10) / (n * n)) * 10;
      return p;
    };
    let enIyi = 0, enAz = Infinity;
    for (let k = 0; k < 8; k++) {
      maskeUygula(k); formatYaz(k);
      const c = ceza();
      if (c < enAz) { enAz = c; enIyi = k; }
      maskeUygula(k);
    }
    maskeUygula(enIyi); formatYaz(enIyi);
    return { boyut: n, m, surum: s, ec, maske: enIyi };
  }

  /** QR kodu SVG olarak döndürür (4 modüllük sessiz kenar boşluğuyla) */
  function svg(metin, { ec = 'M', piksel = 280, renk = '#000', zemin = '#fff' } = {}) {
    const q = matris(metin, ec), kenar = 4, t = q.boyut + kenar * 2;
    let yol = '';
    for (let y = 0; y < q.boyut; y++) for (let x = 0; x < q.boyut; x++) if (q.m[y][x]) yol += `M${x + kenar} ${y + kenar}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" width="${piksel}" height="${piksel}" shape-rendering="crispEdges" role="img" aria-label="QR kod"><rect width="${t}" height="${t}" fill="${zemin}"/><path d="${yol}" fill="${renk}"/></svg>`;
  }

  GT.qr = { matris, svg };
})();
