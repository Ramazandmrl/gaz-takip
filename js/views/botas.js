/* Botaş alışları: kademe kırılımına göre Sm3 girişi (Dönem Ft) ve önceki aya ait miktar düzeltmeleri (Revize) */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const anahtar = (x) => x.satir + '|' + x.kat;

  function durum() {
    const d = (GT.app.durum.botas = GT.app.durum.botas || {});
    const sir = GT.h.sirketler();
    if (!d.sirket || !sir.some((s) => s.ad === d.sirket)) d.sirket = sir.length ? sir[0].ad : '';
    if (!d.sekme) d.sekme = 'toplu';
    if (!d.alan) d.alan = 's1';
    return d;
  }

  function fiyatNotu(ay) {
    const k = (GT.S.ana.botasSatirlari || [])[0];
    if (!k) return '';
    const bf = GT.h.botasFiyat(ay, k.kat);
    const onceki = u.ayKaydir(ay, -1);
    return `Birim fiyatlar: ${bf.yok ? '<span class="rozet kirmizi">girilmemiş</span>' : bf.devralindi ? `<span class="rozet sari">${u.ayAd(bf.kaynak)} fiyatları devralındı</span>` : '<span class="rozet yesil">bu ay girildi</span>'} · Revize fiyatı: ${u.ayAd(onceki)} · <a href="#/fiyatlar">Fiyatları düzenle</a>`;
  }

  /** Şirket sütunları: şirket rengi + grup değişiminde kalın ayraç (Enerya | Yalova & Çorlu) */
  function sirketSutunlari(sirketler, ek) {
    return sirketler.map((s, i) => Object.assign({
      b: s.ad, sirket: s.ad, tip: 'num', d: 2, w: 110,
      renk: u.sirketRenk(s.ad), ayrac: i > 0 && (s.grup || '') !== (sirketler[i - 1].grup || ''),
      aciklama: s.grup ? `${s.ad} · ${s.grup} grubu` : s.ad,
    }, ek));
  }
  /** Renkli şirket şeridi (hızlı geçiş + renk anahtarı) */
  function sirketSeridi(secili, onSec) {
    const ss = GT.h.sirketler();
    let h = '<div class="sirket-seridi">', grup = null;
    ss.forEach((s) => {
      if ((s.grup || '') !== grup) { if (grup !== null) h += '<span class="ayrac-cizgi"></span>'; grup = s.grup || ''; h += `<span class="grup-ad">${u.esc(grup || 'Diğer')}</span>`; }
      h += `<button class="sirket-hap ${s.ad === secili ? 'secili' : ''}" data-s="${u.esc(s.ad)}" style="--renk:${u.sirketRenk(s.ad)}"><i></i>${u.esc(s.ad)}</button>`;
    });
    const el = u.el(h + '</div>');
    if (onSec) el.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) onSec(b.dataset.s); });
    return el;
  }
  GT.ozet.sirketSeridi = sirketSeridi;

  // ---------- toplu giriş: satırlar x şirketler ----------
  function topluDonem(kap, ay, dr) {
    const sirketler = GT.h.sirketler();
    const tanim = GT.S.ana.botasSatirlari || [];
    const satirlar = tanim.map((t) => ({ t, tur: 'satir' }));
    satirlar.push({ tur: 'top', ad: 'Toplam Sm3 (taşıma hariç)' }, { tur: 'matrah', ad: 'Matrah TL' }, { tur: 'kdvli', ad: 'KDV dahil TL' });
    const bul = (sirket, t) => GT.app.botasSatirlari(ay, sirket).find((x) => anahtar(x) === anahtar(t));
    const sut = [{ b: 'Satır / kademe', k: 'ad', tip: 'roText', w: 240 }].concat(sirketSutunlari(sirketler, {
      duzen: (r) => r.tur === 'satir',
      sinif: (r) => (r.tur === 'satir' ? '' : 'oto'),
    })).concat([{ b: 'Toplam', k: 'toplam', tip: 'ro', d: 2, ayrac: true }]);
    GT.grid.ciz(kap, {
      sutunlar: sut, satirlar,
      satirSinif: (r) => (r.tur !== 'satir' ? 'ara-toplam' : r.t.tip === 'Taşıma' ? 'pasif' : ''),
      al(r, s) {
        if (s.k === 'ad') return r.tur === 'satir' ? `${r.t.satir}${r.t.satir !== r.t.kat ? ' · ' + r.t.kat : ''}` : r.ad;
        const deger = (sirket) => {
          if (r.tur === 'satir') { const x = bul(sirket, r.t); return x && typeof x[dr.alan] === 'number' ? x[dr.alan] : null; }
          const b = GT.h.botasDonem(ay, sirket);
          return r.tur === 'top' ? b.sm3 : r.tur === 'matrah' ? b.matrah : b.kdvli;
        };
        if (s.k === 'toplam') return u.sum(sirketler, (x) => deger(x.ad));
        return deger(s.sirket);
      },
      yaz(r, s, v) {
        const x = bul(s.sirket, r.t);
        x[dr.alan] = v === null ? 0 : v;
        GT.app.botasYaz(ay, s.sirket, x, 'donem');
      },
      degisti: () => GT.store.donemDegisti(ay),
    });
  }
  function topluRevize(kap, ay) {
    const sirketler = GT.h.sirketler();
    const satirlar = (GT.S.ana.revizeKategorileri || []).map((k) => ({ k, tur: k === 'Konut' ? 'konut' : 'kat' }));
    satirlar.push({ tur: 'sm3', ad: 'Düzeltilen Sm3 (Konut hariç)' }, { tur: 'pos', ad: 'Botaş fiyat farkı (+) KDV dahil' }, { tur: 'neg', ad: 'Enerya fiyat farkı (−) KDV dahil' }, { tur: 'net', ad: 'Net fiyat farkı KDV dahil' });
    const bul = (sirket, k) => GT.app.botasRevizeSatirlari(ay, sirket).find((x) => x.kat === k);
    const sut = [{ b: 'Kategori', k: 'ad', tip: 'roText', w: 220 }].concat(sirketSutunlari(sirketler, {
      duzen: (r) => r.tur === 'kat',
      sinif: (r) => (r.tur === 'kat' ? '' : 'oto'),
    })).concat([{ b: 'Toplam', k: 'toplam', tip: 'ro', d: 2, ayrac: true }]);
    GT.grid.ciz(kap, {
      sutunlar: sut, satirlar,
      satirSinif: (r) => (r.tur === 'kat' ? '' : r.tur === 'konut' ? 'grup-bas' : 'ara-toplam'),
      al(r, s) {
        if (s.k === 'ad') return r.tur === 'kat' ? r.k : r.tur === 'konut' ? r.k + ' (otomatik: −diğerleri)' : r.ad;
        const deger = (sirket) => {
          const rv = GT.h.botasRevize(ay, sirket);
          if (r.tur === 'kat') { const x = bul(sirket, r.k); return x && typeof x.s === 'number' ? x.s : null; }
          if (r.tur === 'konut') { const b = GT.S.donem[ay] && GT.S.donem[ay].botas[sirket]; return b && (b.revize || []).length ? -rv.sm3 : null; }
          return r.tur === 'sm3' ? rv.sm3 : rv[r.tur];
        };
        if (s.k === 'toplam') return u.sum(sirketler, (x) => deger(x.ad));
        return deger(s.sirket);
      },
      yaz(r, s, v) {
        const x = bul(s.sirket, r.k);
        if (v === null) delete x.s; else x.s = v;
        GT.app.botasYaz(ay, s.sirket, x, 'revize');
        // Konut satırı da kayıtta bulunsun (otomatik hesap için)
        const konut = bul(s.sirket, 'Konut');
        if (konut && konut._yer) GT.app.botasYaz(ay, s.sirket, konut, 'revize');
      },
      degisti: () => GT.store.donemDegisti(ay),
    });
  }

  // ---------- şirket detayı ----------
  function sirketDetay(kap, ay, dr) {
    const h = GT.h, sirket = dr.sirket;
    const b = h.botasDonem(ay, sirket), rv = h.botasRevize(ay, sirket);
    const ozet = u.el(`<div class="kartlar">
      <div class="ozet-kart mavi"><div class="et">Dönem Sm3</div><div class="deger oz-sm3">${u.fmt0(b.sm3)}</div><div class="satir"><span>Konut</span><b class="oz-k">${u.fmt0(b.konutSm3)}</b></div><div class="satir"><span>Serbest</span><b class="oz-s">${u.fmt0(b.serbestSm3)}</b></div><div class="satir"><span>Taşıma</span><b class="oz-t">${u.fmt0(b.tasimaSm3)}</b></div></div>
      <div class="ozet-kart"><div class="et">Dönem faturası</div><div class="deger oz-kdv">${u.fmt(b.kdvli)}</div><div class="satir"><span>Matrah</span><b class="oz-m">${u.fmt(b.matrah)}</b></div></div>
      <div class="ozet-kart yesil"><div class="et">Net fiyat farkı (revize)</div><div class="deger oz-net">${u.fmt(rv.net)}</div><div class="satir"><span>Botaş (+)</span><b class="oz-p">${u.fmt(rv.pos)}</b></div><div class="satir"><span>Enerya (−)</span><b class="oz-n">${u.fmt(rv.neg)}</b></div></div>
      <div class="ozet-kart"><div class="et">Ödenecek toplam</div><div class="deger oz-j">${u.fmt(b.kdvli + rv.net)}</div></div></div>`);
    kap.appendChild(ozet);
    const ozetYenile = () => {
      const b2 = h.botasDonem(ay, sirket), r2 = h.botasRevize(ay, sirket);
      const yaz = (c, v, d) => { ozet.querySelector(c).textContent = u.fmt(v, d); };
      yaz('.oz-sm3', b2.sm3, 0); yaz('.oz-k', b2.konutSm3, 0); yaz('.oz-s', b2.serbestSm3, 0); yaz('.oz-t', b2.tasimaSm3, 0);
      yaz('.oz-kdv', b2.kdvli); yaz('.oz-m', b2.matrah); yaz('.oz-net', r2.net); yaz('.oz-p', r2.pos); yaz('.oz-n', r2.neg); yaz('.oz-j', b2.kdvli + r2.net);
    };

    const k1 = u.el('<div class="kart"><h3>Dönem faturası (Dönem Ft)</h3><div class="g"></div><p class="kucuk soluk">Matrah = 1. Sm3 × (Botaş fiyatı + ÖTV) + 2. Sm3 × (2. fiyat + 2. ÖTV). Taşıma satırı yalnızca miktar takibidir. "Elle matrah" doluysa hesaplanan yerine o kullanılır.</p></div>');
    kap.appendChild(k1);
    const satirlar = GT.app.botasSatirlari(ay, sirket);
    let g2;
    const g1 = GT.grid.ciz(k1.querySelector('.g'), {
      sutunlar: [
        { b: 'Satır', k: 'satir', tip: 'roText', w: 220 },
        { b: 'Kategori', k: 'kat', tip: 'roText' },
        { b: 'Tip', k: 'tip', tip: 'roText' },
        { b: '1. Sm3', k: 's1', tip: 'num', top: true },
        { b: '2. Sm3', k: 's2', tip: 'num', top: true },
        { b: '1. birim fiyat', k: 'p1', tip: 'ro', d: 6 },
        { b: '2. birim fiyat', k: 'p2', tip: 'ro', d: 6 },
        { b: 'Matrah', k: 'matrah_', tip: 'ro', top: true, sinif: (r) => (r.matrah !== undefined && typeof r.matrah === 'number' ? 'isaretli' : '') },
        { b: 'KDV dahil', k: 'kdvli', tip: 'ro', top: true },
        { b: 'Elle matrah', k: 'matrah', tip: 'num', aciklama: 'Boş bırakılırsa hesaplanan matrah kullanılır' },
        { b: 'İndirim (matrah)', k: 'indirim', tip: 'num', aciklama: 'KDV dahil tutardan düşülecek matrah tutarı (KDV dahil = (matrah − indirim) × 1,2)' },
      ],
      satirlar,
      altToplam: true,
      satirSinif: (r) => (r.tip === 'Taşıma' ? 'pasif' : ''),
      al(r, s) {
        if (['satir', 'kat', 'tip', 's1', 's2', 'matrah', 'indirim'].includes(s.k)) return r[s.k] === undefined ? null : r[s.k];
        const c = h.botasSatir(ay, r);
        return s.k === 'matrah_' ? c.matrah : c[s.k];
      },
      yaz(r, s, v) {
        if (s.k === 'matrah' || s.k === 'indirim') { if (v === null || (s.k === 'indirim' && v === 0)) delete r[s.k]; else r[s.k] = v; } else r[s.k] = v === null ? 0 : v;
        GT.app.botasYaz(ay, sirket, r, 'donem');
      },
      degisti: () => { GT.store.donemDegisti(ay); ozetYenile(); },
    });
    void g1;

    const k2 = u.el(`<div class="kart"><h3>Revize (önceki ay miktar düzeltmesi) <span class="soluk kucuk">${u.ayAd(u.ayKaydir(ay, -1))} fiyatıyla</span></h3><div class="g"></div><p class="kucuk soluk">Konut satırı otomatik hesaplanır: diğer kategorilerin toplam Sm3'ünün eksisi (Konut'tan serbest kategorilere aktarılan miktar). Pozitif tutarlar Botaş, negatif tutarlar Enerya lehine fiyat farkıdır.</p></div>`);
    kap.appendChild(k2);
    const rsat = GT.app.botasRevizeSatirlari(ay, sirket);
    g2 = GT.grid.ciz(k2.querySelector('.g'), {
      sutunlar: [
        { b: 'Kategori', k: 'kat', tip: 'roText', w: 220 },
        { b: 'Düzeltilen Sm3', k: 's', tip: 'num', duzen: (r) => r.kat !== 'Konut', sinif: (r) => (r.kat === 'Konut' ? 'oto' : '') },
        { b: 'Birim fiyat', k: 'fiyat', tip: 'ro', d: 6 },
        { b: 'Matrah', k: 'matrah_', tip: 'ro', top: true },
        { b: 'KDV dahil', k: 'kdvli', tip: 'ro', top: true },
        { b: 'Elle matrah', k: 'matrah', tip: 'num' },
      ],
      satirlar: rsat,
      altToplam: true,
      al(r, s) {
        const c = h.botasRevize(ay, sirket).satirlar.find((x) => x.kat === r.kat);
        if (s.k === 'kat') return r.kat;
        if (s.k === 'matrah') return typeof r.matrah === 'number' ? r.matrah : null;
        if (s.k === 's') return r.kat === 'Konut' ? (c ? c.s : null) : typeof r.s === 'number' ? r.s : null;
        if (!c) return r.kat === 'Konut' || r._yer ? null : 0;
        return s.k === 'matrah_' ? c.matrah : c[s.k];
      },
      yaz(r, s, v) {
        if (v === null) delete r[s.k]; else r[s.k] = v;
        GT.app.botasYaz(ay, sirket, r, 'revize');
        const konut = rsat.find((x) => x.kat === 'Konut');
        if (konut && konut._yer) GT.app.botasYaz(ay, sirket, konut, 'revize');
      },
      degisti: () => { GT.store.donemDegisti(ay); ozetYenile(); },
    });
    void g2;
  }

  function excel(ay) {
    const h = GT.h, sayfalar = [];
    const ozet = h.sirketler().map((s) => { const b = h.botasDonem(ay, s.ad), r = h.botasRevize(ay, s.ad); return { sirket: s.ad, sm3: b.sm3, konut: b.konutSm3, serbest: b.serbestSm3, tasima: b.tasimaSm3, matrah: b.matrah, kdvli: b.kdvli, pos: r.pos, neg: r.neg, net: r.net }; });
    sayfalar.push(GT.xlsx.tablo('Özet', [
      { b: 'Şirket', k: 'sirket', w: 16 }, { b: 'Sm3', k: 'sm3', tip: 'num' }, { b: 'Konut Sm3', k: 'konut', tip: 'num' }, { b: 'Serbest Sm3', k: 'serbest', tip: 'num' }, { b: 'Taşıma Sm3', k: 'tasima', tip: 'num' },
      { b: 'Matrah', k: 'matrah', tip: 'num' }, { b: 'KDV dahil', k: 'kdvli', tip: 'num' }, { b: 'Botaş FF (+)', k: 'pos', tip: 'num' }, { b: 'Enerya FF (−)', k: 'neg', tip: 'num' }, { b: 'Net FF', k: 'net', tip: 'num' },
    ], ozet, { toplam: true, ust: [[`Botaş alışları – ${u.ayAd(ay)}`]] }));
    const satirlar = [];
    for (const s of h.sirketler()) {
      for (const x of h.botasDonem(ay, s.ad).satirlar) satirlar.push(Object.assign({ sirket: s.ad, tur: 'Dönem Ft' }, x));
      for (const x of h.botasRevize(ay, s.ad).satirlar) satirlar.push({ sirket: s.ad, tur: 'Revize', satir: x.kat, kat: x.kat, s1: x.s, p1: x.fiyat, matrah: x.matrah, kdvli: x.kdvli });
    }
    sayfalar.push(GT.xlsx.tablo('Detay', [
      { b: 'Şirket', k: 'sirket' }, { b: 'Konu', k: 'tur' }, { b: 'Satır', k: 'satir', w: 36 }, { b: 'Kategori', k: 'kat', w: 24 }, { b: 'Tip', k: 'tip' },
      { b: '1. Sm3', k: 's1', tip: 'num' }, { b: '2. Sm3', k: 's2', tip: 'num' }, { b: '1. Fiyat', k: 'p1', tip: 'num4' }, { b: '2. Fiyat', k: 'p2', tip: 'num4' }, { b: 'Matrah', k: 'matrah', tip: 'num' }, { b: 'KDV dahil', k: 'kdvli', tip: 'num' },
    ], satirlar));
    GT.xlsx.indir(`Botas_${ay}`, sayfalar);
  }

  GT.sayfalar.botas = {
    ayBagli: true,
    ciz(kap, ay) {
      const app = GT.app, dr = durum();
      app.baslik(kap, 'Botaş alışları', `${u.ayAd(ay)} · ${fiyatNotu(ay)}`, [GT.kontrol.dugme(ay), { yazi: '⬇ Excel', tik: () => excel(ay) }]);
      kap.appendChild(sirketSeridi(dr.sekme === 'sirket' ? dr.sirket : null, (ad) => { dr.sirket = ad; dr.sekme = 'sirket'; app.ciz(); }));
      const sek = u.el(`<div class="sekmeler">
        <button data-s="toplu">Toplu giriş · Dönem Ft</button><button data-s="topluRev">Toplu giriş · Revize</button><button data-s="sirket">Şirket detayı</button></div>`);
      sek.querySelector(`[data-s="${dr.sekme}"]`).classList.add('aktif');
      sek.onclick = (e) => { const b = e.target.closest('button'); if (b) { dr.sekme = b.dataset.s; app.ciz(); } };
      kap.appendChild(sek);
      const ara = u.el('<div class="cizgi-ara"></div>');
      kap.appendChild(ara);
      const alan = u.el('<div></div>');
      kap.appendChild(alan);
      if (dr.sekme === 'toplu') {
        ara.innerHTML = `<label>Miktar alanı <select><option value="s1">1. Sm3 (ana kademe)</option><option value="s2">2. Sm3 (fiyat değişimi sonrası)</option></select></label>
          <span class="kucuk soluk">İpucu: Excel'den bir şirketin miktar sütununu kopyalayıp ilgili hücreye yapıştırın (Ctrl+V) – tüm satırlar tek seferde dolar. Birden çok sütun da yapıştırılabilir.</span>`;
        const sel = ara.querySelector('select'); sel.value = dr.alan; sel.onchange = () => { dr.alan = sel.value; app.ciz(); };
        topluDonem(alan, ay, dr);
      } else if (dr.sekme === 'topluRev') {
        ara.innerHTML = `<span class="kucuk soluk">Önceki ay (${u.ayAd(u.ayKaydir(ay, -1))}) için Konut'tan serbest kategorilere düzeltilen Sm3 miktarlarını girin. Konut satırı otomatik hesaplanır.</span>`;
        topluRevize(alan, ay);
      } else {
        ara.innerHTML = dr.sirket ? `<span class="sirket-baslik" style="--renk:${u.sirketRenk(dr.sirket)}"><i></i>${u.esc(dr.sirket)}</span><span class="kucuk soluk">Üstteki renkli şirket düğmeleriyle hızlı geçiş yapın.</span>` : '';
        if (dr.sirket) sirketDetay(alan, ay, dr); else alan.innerHTML = '<div class="uyari-kutu">Önce "Tanımlar" sayfasından şirket ekleyin.</div>';
      }
    },
  };
})();
