/* Gaz Takip Programı - hesaplama motoru
   Excel'deki formüllerin karşılığı:
   - TÜFE: aylık değişim = endeks / önceki endeks - 1 (yüzde 2 haneye yuvarlanır, örn. %1,84)
           n-2 kuralı: Kasım hizmet bedeli = Ekim hizmet bedeli x (1 + Eylül TÜFE)
   - Botaş Dönem Ft: matrah = 1.Sm3 x (Botaş fiyatı + ÖTV) + 2.Sm3 x (2.Botaş fiyatı + 2.ÖTV); KDV dahil = matrah x 1,2
   - Botaş Revize (önceki ay fiyatıyla): kategori matrahı = Sm3 x fiyat; Konut = -(diğer kategoriler toplam Sm3) x Konut fiyatı
   - CNG/LNG: birim fiyat = Botaş fiyatı + ÖTV + hizmet bedeli; tutar = Σ Sm3 x birim fiyat
   - Ödeme: dönem faturası + net fiyat farkı; %70 ayın 18'inde, %30 ayın 25'inde */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  const u = GT.u;
  const S = () => GT.S;
  let onbellek = new Map();
  const h = (GT.h = {});
  h.temizle = () => { onbellek = new Map(); };
  h.bellek = (k, fn) => bellek(k, fn); // v64: js/kontrol.js sonuçları da veri değişince yeniden hesaplanır
  function bellek(anahtar, fn) {
    if (onbellek.has(anahtar)) return onbellek.get(anahtar);
    const v = fn(); onbellek.set(anahtar, v); return v;
  }
  const n = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
  const ayarlar = () => (S().ana && S().ana.ayarlar) || {};
  h.kdv = () => { const k = ayarlar().kdv; return typeof k === 'number' ? k : 0.2; };
  h.ilkAy = () => bellek('ilkAy', () => GT.store.aylar()[0] || u.buAy());

  // ---------------- TÜFE ----------------
  h.tufeKayit = (ay) => (S().ana.tufe || []).find((t) => t.ay === ay);
  h.tufeDegisim = (ay) => bellek('tufeD|' + ay, () => {
    const t = h.tufeKayit(ay);
    if (!t) return null;
    if (typeof t.degisim === 'number') return t.degisim;
    const o = h.tufeKayit(u.ayKaydir(ay, -1));
    if (!o || !o.endeks || typeof t.endeks !== 'number') return null;
    return t.endeks / o.endeks - 1;
  });
  /** Bu ayın hizmet bedeline uygulanan TÜFE oranı (n-2 ayın değişimi, yuvarlanmış) */
  h.tufeUygulanan = (ay) => bellek('tufeU|' + ay, () => {
    const a = ayarlar();
    const kaynak = u.ayKaydir(ay, -(a.tufeGecikme === undefined ? 2 : a.tufeGecikme));
    const d = h.tufeDegisim(kaynak);
    if (d === null) return null;
    const y = a.tufeYuvarlama === undefined ? 4 : a.tufeYuvarlama;
    return y >= 0 ? u.yuvarla(d, y) : d;
  });
  h.tufeKaynakAy = (ay) => u.ayKaydir(ay, -(ayarlar().tufeGecikme === undefined ? 2 : ayarlar().tufeGecikme));

  // ---------------- fiyatlar ----------------
  /** Botaş birim fiyatı: ay için girilmemişse önceki aydan devralınır. v64: fiyatı silinip boş bırakılan (d.botasBos) devralınmaz: yok + bos */
  h.botasFiyat = (ay, kat) => bellek('bf|' + ay + '|' + kat, () => {
    let a = ay;
    const ilk = h.ilkAy();
    for (let i = 0; i < 36 && a >= ilk; i++) {
      const d = S().donem[a];
      const f = d && d.botasFiyat && d.botasFiyat[kat];
      if (f) return { f1: n(f.f1), o1: n(f.o1), f2: f.f2 === null || f.f2 === undefined ? n(f.f1) : n(f.f2), o2: f.o2 === null || f.o2 === undefined ? n(f.o1) : n(f.o2), kaynak: a, devralindi: a !== ay };
      if (d && d.botasBos && d.botasBos[kat]) return { f1: 0, o1: 0, f2: 0, o2: 0, kaynak: null, devralindi: false, yok: true, bos: true, bosAy: a };
      a = u.ayKaydir(a, -1);
    }
    return { f1: 0, o1: 0, f2: 0, o2: 0, kaynak: null, devralindi: false, yok: true };
  });
  /** Hizmet bedeli: elle girilmişse o, değilse önceki ay x (1 + TÜFE) */
  h.hizmet = (ay, lokId) => bellek('hz|' + ay + '|' + lokId, () => {
    const d = S().donem[ay];
    const v = d && d.hizmet ? d.hizmet[lokId] : undefined;
    if (typeof v === 'number') return { h: v, manuel: true };
    const ilk = h.ilkAy();
    if (ay <= ilk) return { h: 0, manuel: false, eksik: true };
    const onceki = h.hizmet(u.ayKaydir(ay, -1), lokId);
    const t = h.tufeUygulanan(ay);
    return { h: onceki.h * (1 + (t === null ? 0 : t)), manuel: false, tufe: t, tufeEksik: t === null, eksik: onceki.eksik };
  });
  /** CNG/LNG lokasyon birim fiyatı (Sm3 başına, ÖTV ve hizmet dahil) */
  h.cngFiyat = (ay, lokId, kat) => {
    const d = S().donem[ay];
    const oz = d && d.fiyatOzel && d.fiyatOzel[lokId] && d.fiyatOzel[lokId][kat];
    const bf = h.botasFiyat(ay, kat);
    const hz = h.hizmet(ay, lokId);
    if (typeof oz === 'number') return { fiyat: oz, botas: bf.f1, otv: bf.o1, hizmet: hz.h, ozel: true };
    return { fiyat: bf.f1 + bf.o1 + hz.h, botas: bf.f1, otv: bf.o1, hizmet: hz.h, ozel: false };
  };

  // ---------------- Botaş ----------------
  h.katTip = (kat) => { const k = (S().ana.kategoriler || []).find((x) => x.ad === kat); return k ? k.tip : ''; };
  h.botasSatir = (ay, ln) => {
    const bf = h.botasFiyat(ay, ln.kat);
    const hz = n(ln.h);
    const tasima = ln.tip === 'Taşıma';
    const f2 = typeof ln.f2 === 'number' ? ln.f2 : bf.f2, o2 = typeof ln.o2 === 'number' ? ln.o2 : bf.o2;
    const p1 = tasima ? 0 : bf.f1 + bf.o1 + hz, p2 = tasima ? 0 : f2 + o2 + hz;
    const s1 = n(ln.s1), s2 = n(ln.s2);
    const hesap = s1 * p1 + s2 * p2;
    const elle = typeof ln.matrah === 'number';
    const matrah = elle ? ln.matrah : hesap;
    // indirim: KDV dahil tutardan düşülen matrah (Excel'de "=N*1,2-(x*1,2)" şeklinde girilen düzeltmeler)
    const indirim = n(ln.indirim);
    return { satir: ln.satir, kat: ln.kat, tip: ln.tip, s1, s2, sm3: s1 + s2, f1: bf.f1, o1: bf.o1, f2, o2, p1, p2, matrah, indirim, kdvli: (matrah - indirim) * (1 + h.kdv()), elle, hesap };
  };
  h.botasDonem = (ay, sirket) => bellek('bd|' + ay + '|' + sirket, () => {
    const d = S().donem[ay];
    const b = d && d.botas && d.botas[sirket];
    const satirlar = (b && b.donem ? b.donem : []).map((ln) => h.botasSatir(ay, ln));
    const r = { satirlar, sm3: 0, matrah: 0, kdvli: 0, konutSm3: 0, serbestSm3: 0, tasimaSm3: 0, konutTL: 0, serbestTL: 0 };
    for (const s of satirlar) {
      r.matrah += s.matrah; r.kdvli += s.kdvli;
      if (s.tip === 'Taşıma') { r.tasimaSm3 += s.sm3; continue; }
      r.sm3 += s.sm3;
      if (s.tip === 'Konut') { r.konutSm3 += s.sm3; r.konutTL += s.matrah; } else { r.serbestSm3 += s.sm3; r.serbestTL += s.matrah; }
    }
    return r;
  });
  h.botasRevize = (ay, sirket) => bellek('br|' + ay + '|' + sirket, () => {
    const d = S().donem[ay];
    const b = d && d.botas && d.botas[sirket];
    const pm = u.ayKaydir(ay, -1);
    const liste = b && b.revize ? b.revize : [];
    const diger = u.sum(liste.filter((x) => x.kat !== 'Konut'), (x) => n(x.s));
    const satirlar = liste.map((x) => {
      const bf = h.botasFiyat(pm, x.kat);
      const konut = x.kat === 'Konut';
      const s = konut ? -diger : n(x.s);
      const hesap = s * bf.f1;
      const elle = typeof x.matrah === 'number';
      const matrah = elle ? x.matrah : hesap;
      return { kat: x.kat, s, fiyat: bf.f1, matrah, kdvli: matrah * (1 + h.kdv()), konut, elle, hesap };
    });
    const pos = u.sum(satirlar.filter((s) => s.kdvli > 0), (s) => s.kdvli);
    const neg = u.sum(satirlar.filter((s) => s.kdvli < 0), (s) => s.kdvli);
    return { satirlar, fiyatAy: pm, sm3: diger, pos, neg, net: pos + neg, matrah: u.sum(satirlar, (s) => s.matrah) };
  });

  // ---------------- CNG / LNG ----------------
  h.lokasyon = (id) => bellek('lok|' + id, () => (S().ana.lokasyonlar || []).find((l) => l.id === id) || { id, lokasyon: id.split('|')[2] || id, ted: id.split('|')[1] || '', sk: Number(id.split('|')[0]) || null, sirket: '', gaz: '' });
  h.cngSatir = (ay, row) => {
    const revize = row.konu === 'Revize';
    const pm = revize ? u.ayKaydir(ay, -1) : ay;
    const katlar = S().ana.cngKategorileri;
    const m = row.m || {};
    const diger = u.sum(katlar.filter((k) => k !== 'Konut'), (k) => n(m[k]));
    const miktar = {}, fiyat = {};
    let T = 0, Uh = 0, Y = 0, Z = 0;
    const hz = h.hizmet(pm, row.lok).h;
    for (const k of katlar) {
      const q = revize && k === 'Konut' && row.otoKonut !== false ? -diger : n(m[k]);
      const f = h.cngFiyat(pm, row.lok, k);
      miktar[k] = q; fiyat[k] = f.fiyat;
      Uh += q * f.fiyat;
      if (revize) { const fark = q * (f.fiyat - hz - f.otv); if (q > 0) Y += fark; else if (q < 0) Z += fark; }
    }
    T = revize ? diger : u.sum(katlar, (k) => miktar[k]);
    // hizmet bedeline esas Sm3 elle girilmişse (kategori toplamından farklı olabilir)
    if (!revize && typeof row.sm3 === 'number') T = row.sm3;
    const elle = typeof row.tutar === 'number';
    const U = elle ? row.tutar : Uh;
    const X = revize ? 0 : T * hz;
    return { row, lok: h.lokasyon(row.lok), revize, fiyatAy: pm, miktar, fiyat, hizmet: hz, T, U, V: U * (1 + h.kdv()), X, W: U - X, Y, Z, elle, hesap: Uh };
  };
  h.cngAy = (ay) => bellek('cng|' + ay, () => {
    const d = S().donem[ay];
    return (d && d.cng ? d.cng : []).map((r) => h.cngSatir(ay, r));
  });

  // ---------------- ödemeler ----------------
  h.taksitler = (ay) => {
    const a = ayarlar();
    const odemeAy = u.ayKaydir(ay, a.odemeAyKaydir === undefined ? 1 : a.odemeAyKaydir);
    return (a.taksitler || []).map((t, i) => ({ i, ad: t.ad || (i + 1) + '. Ödeme', oran: n(t.oran), gun: t.gun, tarih: u.ayTarih(odemeAy, t.gun || 1) }));
  };
  /** Tutarı taksitlere böler (son taksit = kalan, Excel'deki D = B - C gibi) */
  h.taksitBol = (tutar, taksitler) => {
    let kalan = tutar;
    return taksitler.map((t, i) => { const v = i === taksitler.length - 1 ? kalan : tutar * t.oran; kalan -= v; return v; });
  };
  /** Ayarlar'daki etkin şirketlerin tümü (giriş ekranlarının seçim listeleri) */
  h.tumSirketler = () => (S().ana.sirketler || []).filter((s) => s.aktif !== false).sort((a, b) => (a.sira || 0) - (b.sira || 0));
  const sayiVar = (o) => (typeof o === 'number' ? o !== 0 : !!o && typeof o === 'object' && Object.values(o).some(sayiVar));
  /** v83 (kullanıcı istedi): verisi (Botaş miktarı, LNG / CNG alışı ya da revize) olan şirketlerin adları */
  h.verili = () => bellek('verili', () => {
    const v = new Set();
    for (const d of Object.values(S().donem)) {
      if (!d) continue;
      for (const [ad, b] of Object.entries(d.botas || {})) if (!v.has(ad) && sayiVar(b)) v.add(ad);
      for (const r of d.cng || []) if (sayiVar(r.m) || r.sm3 || r.tutar) v.add(h.lokasyon(r.lok).sirket);
      for (const r of d.revize || []) if (r.sirket) v.add(r.sirket);
    }
    return v;
  });
  /** Raporların, kutuların ve denetimlerin şirketleri: verisi olmayan şirket (ör. yalnız tanımlanmış olan) hiçbirinde görünmez. Hiç veri yoksa hepsi */
  h.sirketler = () => bellek('sirketler', () => { const l = h.tumSirketler(), v = h.verili(), r = l.filter((s) => v.has(s.ad)); return r.length ? r : l; }).slice();
  h.odemeBotas = (ay) => bellek('ob|' + ay, () => {
    const tk = h.taksitler(ay);
    const satirlar = h.sirketler().map((s) => {
      const dn = h.botasDonem(ay, s.ad), rv = h.botasRevize(ay, s.ad);
      const B = dn.kdvli, E = rv.pos, F = rv.neg, G = E + F, J = B + G;
      return { sirket: s.ad, sk: s.sk, grup: s.grup || '', B, Btk: h.taksitBol(B, tk), E, F, G, J, Jtk: h.taksitBol(J, tk), varMi: !!(S().donem[ay] && S().donem[ay].botas && S().donem[ay].botas[s.ad]) };
    });
    const gruplar = [];
    for (const s of satirlar) { let g = gruplar.find((x) => x.ad === s.grup); if (!g) { g = { ad: s.grup, satirlar: [] }; gruplar.push(g); } g.satirlar.push(s); }
    const topla = (liste) => ({ B: u.sum(liste, (x) => x.B), E: u.sum(liste, (x) => x.E), F: u.sum(liste, (x) => x.F), G: u.sum(liste, (x) => x.G), J: u.sum(liste, (x) => x.J), Btk: tk.map((t, i) => u.sum(liste, (x) => x.Btk[i])), Jtk: tk.map((t, i) => u.sum(liste, (x) => x.Jtk[i])) });
    for (const g of gruplar) g.toplam = topla(g.satirlar);
    return { taksitler: tk, satirlar, gruplar, toplam: topla(satirlar) };
  });
  h.tedarikci = (ad) => (S().ana.tedarikciler || []).find((t) => t.ad === ad) || { ad };
  /** BOTAŞ'ın hesapları (Ayarlar › Tedarikçiler): k153 / s153 Konut ve Serbest alışı, k621 / s621 maliyeti, h740 */
  h.botasHesap = () => { const b = h.tedarikci('BOTAŞ'), a = ayarlar().hesaplar || {}; return { k153: b.hesap || a.botasKonut || '', s153: b.hesapB || a.botasSerbest || '', k621: b.hesap621 || '', s621: b.hesap621B || '', h740: b.hesap740 || '' }; };
  /** Hesap kodunun adı (ana.hesapAd); adı girilmemişse '' */
  h.hesapAd = (kod) => ((S().ana.hesapAd || {})[String(kod || '').trim()] || '');
  h.odemeCng = (ay) => bellek('oc|' + ay, () => {
    const harita = new Map();
    for (const r of h.cngAy(ay)) {
      const ted = r.lok.ted || (r.row.lok || '').split('|')[1];
      if (!harita.has(ted)) harita.set(ted, { ted, donem: 0, revize: 0, sm3: 0, hizmet: 0, satirSay: 0 });
      const t = harita.get(ted);
      if (r.revize) t.revize += r.V; else { t.donem += r.V; t.sm3 += r.T; t.hizmet += r.X; }
      t.satirSay++;
    }
    const tk = h.taksitler(ay);
    const satirlar = Array.from(harita.values()).sort((a, b) => u.karsilastir(a.ted, b.ted)).map((t) => Object.assign(t, { toplam: t.donem + t.revize, cari: h.tedarikci(t.ted).cari || '' }));
    return { satirlar, taksitler: tk, toplam: { donem: u.sum(satirlar, (x) => x.donem), revize: u.sum(satirlar, (x) => x.revize), toplam: u.sum(satirlar, (x) => x.toplam) } };
  });
  /** Ödeme durumu kaydı: d.odeme[anahtar] = { odendi, tarih, not } */
  h.odemeAnahtar = (tur, ad, i) => `${tur}|${ad}|${i}`;
  h.odemeDurum = (ay, anahtar) => { const d = S().donem[ay]; return (d && d.odeme && d.odeme[anahtar]) || null; };

  // ---------------- revize kayıtları ----------------
  h.revizeNot = (rec) => {
    const ted = u.trUpper(rec.ted || '');
    if (ted === 'BOTAŞ') return String(rec.fd || '').trim() === 'Botaş Fatura Kesecek' ? 'Botaş sm3 revize' : 'Enerya sm3 revize';
    return rec.ted || '';
  };
  h.revizeHesap = (rec) => {
    const fs = typeof rec.fs === 'number' ? rec.fs : n(rec.ds) - n(rec.gs);
    const ft = typeof rec.ft === 'number' ? rec.ft : n(rec.dt) - n(rec.gt);
    const fatura = typeof rec.fatura === 'number' ? rec.fatura : ft;
    const fd = u.trLower(rec.fd || '');
    const ftTur = fd.includes('enerya') ? 'Enerya' : fd.includes('botaş') || fd.includes('botas') ? 'Botaş' : '';
    return { fs, ft, fatura, kdvli: fatura * (1 + h.kdv()), not: h.revizeNot(rec), ftTur };
  };
  /** Tüm aylardaki revize kayıtları (ay dosyası bilgisiyle) */
  h.revizeTum = () => bellek('revTum', () => {
    const r = [];
    for (const ay of Object.keys(S().donem)) {
      const d = S().donem[ay];
      if (d && Array.isArray(d.revize)) for (const rec of d.revize) r.push({ ay, rec, h: h.revizeHesap(rec) });
    }
    r.sort((a, b) => (b.rec.mDonem || '').localeCompare(a.rec.mDonem || '') || (a.rec.sira || 0) - (b.rec.sira || 0));
    return r;
  });

  // ---------------- icmal (Kayıt sayfası) ----------------
  h.icmal = (ay, sirket) => bellek('ic|' + ay + '|' + sirket, () => {
    const dn = h.botasDonem(ay, sirket);
    const revler = h.revizeTum().filter((x) => x.rec.mDonem === ay && x.rec.sirket === sirket);
    const revTop = (ted, not, alan) => u.sum(revler.filter((x) => u.trUpper(x.rec.ted) === ted && (!not || x.h.not === not)), (x) => x.h[alan]);
    const botasSm3Rev = -revTop('BOTAŞ', 'Botaş sm3 revize', 'fs');
    const botas = {
      ted: 'BOTAŞ', gaz: 'Boru Gazı',
      konutSm3: dn.konutSm3, konutSm3Rev: botasSm3Rev, serbestSm3: dn.serbestSm3, serbestSm3Rev: -botasSm3Rev,
      konutTL: dn.konutTL, konutTLRev: revTop('BOTAŞ', 'Enerya sm3 revize', 'fatura'), serbestTL: dn.serbestTL, serbestTLRev: revTop('BOTAŞ', 'Botaş sm3 revize', 'fatura'),
    };
    const cngRows = h.cngAy(ay).filter((r) => !r.revize && r.lok.sirket === sirket);
    const tedler = Array.from(new Set((S().ana.tedarikciler || []).filter((t) => t.ad !== 'BOTAŞ').map((t) => t.ad).concat(cngRows.map((r) => r.lok.ted))));
    const cng = tedler.map((ted) => {
      const rows = cngRows.filter((r) => r.lok.ted === ted);
      return {
        ted, gaz: h.tedarikci(ted).gaz || (rows[0] && rows[0].row.gaz) || '', hesap: h.tedarikci(ted).hesap || '',
        sm3: u.sum(rows, (r) => r.T), sm3Rev: revTop(ted, null, 'fs'), tl: u.sum(rows, (r) => r.U), tlRev: revTop(ted, null, 'fatura'), hizmet: u.sum(rows, (r) => r.X),
      };
    }).filter((c) => c.sm3 || c.sm3Rev || c.tl || c.tlRev || (S().ana.tedarikciler || []).some((t) => t.ad === c.ted && t.aktif !== false));
    const alis = { konut: botas.konutSm3 + botas.konutSm3Rev, serbest: botas.serbestSm3 + botas.serbestSm3Rev, cng: u.sum(cng, (c) => c.sm3) };
    alis.toplam = alis.konut + alis.serbest + alis.cng;
    const maliyet = { konut: botas.konutTL + botas.konutTLRev, serbest: botas.serbestTL + botas.serbestTLRev, cng: u.sum(cng, (c) => c.tl + c.tlRev) };
    maliyet.toplam = maliyet.konut + maliyet.serbest + maliyet.cng;
    return { botas, cng, alis, maliyet };
  });

  // ---------------- genel ----------------
  /** Ay özeti (ana sayfa) */
  h.ozet = (ay) => bellek('oz|' + ay, () => {
    const ob = h.odemeBotas(ay), oc = h.odemeCng(ay);
    const revBekleyen = h.revizeTum().filter((x) => x.rec.mDonem === ay && u.trLower(x.rec.odeme) !== 'ödendi');
    return {
      botas: ob.toplam, cng: oc.toplam, taksitler: ob.taksitler,
      botasSm3: u.sum(h.sirketler(), (s) => h.botasDonem(ay, s.ad).sm3),
      cngSm3: u.sum(h.cngAy(ay).filter((r) => !r.revize), (r) => r.T),
      revizeSay: h.revizeTum().filter((x) => x.rec.mDonem === ay).length,
      revizeBekleyen: revBekleyen.length, revizeBekleyenTutar: u.sum(revBekleyen, (x) => x.h.kdvli),
      tufe: h.tufeUygulanan(ay), tufeKaynak: h.tufeKaynakAy(ay),
    };
  });
})();
