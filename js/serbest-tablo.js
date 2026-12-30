/* Kendi tablon (v21, kullanıcı istedi): ana sayfada boş bir kutu; her türlü bilgi seçilerek tablo kurulur (Excel'deki özet tablo gibi).
   - Alanlar (yıl, ay, kaynak, şirket grubu, şehir, kademe, tedarikçi, lokasyon) "← sola" ile satırlara, "↑ yukarı" ile sütunlara
     taşınır; ‹ › sırayı değiştirir (ilk alan dış gruptur), × çıkarır.
   - Değerler: ödenecek, dönem faturası, fiyat farkı, 18 / 25 taksitleri, alış (Sm3), ortalama maliyet, ortalama birim fiyat,
     Botaş liste fiyatı, hizmet bedeli. Dönem, şehir ve kaynak süzülür. Tablo üstte, seçim parametreleri altta.
   - Kayıtlar: Botaş dönem faturası satırları (şehir × kademe), Botaş fiyat farkı (revize) satırları, LNG/CNG satırları
     (lokasyon), hizmet bedelleri (lokasyon × ay). Oranlar (TL/Sm3) toplamlardan hesaplanır, toplam satırı da öyle.
   - Tutarlar milyon TL; "000" tam TL (ana sayfanın diğer kutularıyla aynı). Seçimler bu cihazda saklanır (gt.serbestTablo). */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const ANAHTAR = 'gt.serbestTablo';
  const ALANLAR = [['yil', 'Yıl'], ['ay', 'Ay'], ['kaynak', 'Kaynak'], ['grup', 'Şirket grubu'], ['sehir', 'Şehir'], ['kademe', 'Kullanım amacı'], ['ted', 'Tedarikçi'], ['lok', 'Lokasyon']];
  const ALAN_AD = Object.fromEntries(ALANLAR);
  const ZAMAN = ['yil', 'ay'];
  const KAYNAKLAR = ['Botaş', 'LNG', 'CNG'];
  const MAX_SATIR = 400, MAX_SUTUN = 72;
  const SEP = '\u0001';
  const veriAylari = () => GT.store.veriAylari();
  const ay3 = (a) => u.AYLAR[+a.slice(5) - 1].slice(0, 3);

  // ---------------------------------------------------------------------
  //  Değerler (sütunlarda gösterilen ölçüler)
  // ---------------------------------------------------------------------
  function degerListesi(son) {
    const tk = GT.h.taksitler(son);
    const l = [
      { id: 'odenecek', ad: 'Ödenecek', grup: 'Ödeme', tur: 'tl', ipucu: 'KDV dahil · dönem faturası + fiyat farkı', v: (t) => t.fat + t.ff },
      { id: 'fatura', ad: 'Dönem faturası', grup: 'Ödeme', tur: 'tl', ipucu: 'KDV dahil', v: (t) => t.fat },
      { id: 'ff', ad: 'Fiyat farkı', grup: 'Ödeme', tur: 'tl', ipucu: 'önceki ayın revizesi, KDV dahil', v: (t) => t.ff },
    ];
    tk.forEach((x, i) => l.push({ id: 'tk' + i, ad: `${x.gun}'i · %${Math.round(x.oran * 100)}`, grup: 'Ödeme', tur: 'tl', ipucu: `Botaş taksiti (ödenecek × %${Math.round(x.oran * 100)})`, v: (t) => t.tk[i] || 0 }));
    l.push(
      { id: 'sm3', ad: 'Alış', grup: 'Miktar', tur: 'sm3', ipucu: 'Sm3 · Botaş taşıma hariç', v: (t) => t.sm3 },
      { id: 'maliyet', ad: 'Ortalama maliyet', grup: 'Fiyat', tur: 'f2', ipucu: 'TL/Sm3 · KDV dahil · dönem faturası ÷ Sm3', v: (t) => (t.sm3 > 0 ? t.fat / t.sm3 : null) },
      { id: 'birim', ad: 'Ort. birim fiyat', grup: 'Fiyat', tur: 'f4', ipucu: 'TL/Sm3 · KDV hariç · matrah ÷ Sm3 (ÖTV ve hizmet dahil)', v: (t) => (t.sm3m > 0 ? t.mat / t.sm3m : null) },
      { id: 'liste', ad: 'Botaş liste fiyatı', grup: 'Fiyat', tur: 'f4', ipucu: 'TL/Sm3 · ÖTV hariç 1. fiyat · ortalama', v: (t) => (t.lfN ? t.lfT / t.lfN : null) },
      { id: 'hizmet', ad: 'Hizmet bedeli', grup: 'Fiyat', tur: 'f4', ipucu: 'TL/Sm3 · LNG/CNG lokasyonları · ortalama', v: (t) => (t.hzN ? t.hzT / t.hzN : null) },
    );
    return l;
  }
  const birimYazi = (d, B) => (d.tur === 'tl' ? B.b : d.tur === 'sm3' ? B.mb : 'TL/Sm3');
  const bicim = (d, B, v) => (!ok(v) ? '–' : d.tur === 'tl' ? B.f(v) : d.tur === 'sm3' ? B.m(v) : u.fmt(v, d.tur === 'f2' ? 2 : 4));

  // ---------------------------------------------------------------------
  //  Kayıtlar (olgular) ve toplama
  // ---------------------------------------------------------------------
  const bos = () => ({ sm3: 0, mat: 0, sm3m: 0, fat: 0, ff: 0, tk: [], lfT: 0, lfN: 0, hzT: 0, hzN: 0 });
  function ekle(t, r) {
    t.sm3 += r.sm3 || 0; t.mat += r.mat || 0; t.sm3m += r.sm3m || 0; t.fat += r.fat || 0; t.ff += r.ff || 0;
    if (r.tk) r.tk.forEach((v, i) => { t.tk[i] = (t.tk[i] || 0) + v; });
    t.lfT += r.lfT || 0; t.lfN += r.lfN || 0; t.hzT += r.hzT || 0; t.hzN += r.hzN || 0;
  }
  function olgular(aylar) {
    const H = GT.h, A = GT.S.ana, l = [];
    const veri = veriAylari(), son = veri[veri.length - 1];
    const grupH = new Map();
    if (son) for (const g of H.odemeBotas(son).gruplar) for (const s of g.satirlar) grupH.set(s.sirket, GT.ozet.grupAdi(g));
    const grupOf = (s) => grupH.get(s) || '—';
    for (const a of aylar) {
      const tk = H.taksitler(a), n = tk.length;
      // Botaş ödenecek taksitlere Excel'deki gibi bölünür: son taksit kalan
      const pay = (v) => { let k = v; return tk.map((x, i) => { const p = i === n - 1 ? k : v * x.oran; k -= p; return p; }); };
      for (const s of H.sirketler()) {
        const o = { ay: a, kaynak: 'Botaş', grup: grupOf(s.ad), sehir: s.ad, ted: 'BOTAŞ', lok: `Botaş · ${s.ad}` };
        for (const r of H.botasDonem(a, s.ad).satirlar) {
          const tas = r.tip === 'Taşıma', lf = !tas && ok(r.f1) && r.f1 > 0;
          if (!r.sm3 && !r.kdvli && !lf) continue;
          l.push(Object.assign({}, o, { kademe: r.kat, sm3: tas ? 0 : r.sm3, mat: tas ? 0 : r.matrah, sm3m: tas ? 0 : r.sm3, fat: r.kdvli, tk: pay(r.kdvli), lfT: lf ? r.f1 : 0, lfN: lf ? 1 : 0 }));
        }
        for (const r of H.botasRevize(a, s.ad).satirlar) if (r.kdvli) l.push(Object.assign({}, o, { kademe: r.kat, ff: r.kdvli, tk: pay(r.kdvli) }));
      }
      for (const r of H.cngAy(a)) {
        const ted = r.lok.ted || (r.row.lok || '').split('|')[1] || '';
        const sehir = r.lok.sirket || '(il yok)';
        const o = { ay: a, kaynak: r.lok.gaz || H.tedarikci(ted).gaz || 'LNG/CNG', grup: grupOf(sehir), sehir, ted, lok: r.lok.lokasyon || r.row.lok, kademe: 'LNG / CNG' };
        l.push(Object.assign(o, r.revize ? { ff: r.V } : { sm3: r.T, mat: r.U, sm3m: r.T, fat: r.V }));
      }
      for (const lk of (A.lokasyonlar || []).filter((x) => x.aktif !== false && x.ted)) {
        const x = H.hizmet(a, lk.id);
        if (!x || !(x.h > 0) || x.eksik) continue;
        const sehir = lk.sirket || '(il yok)';
        l.push({ ay: a, kaynak: lk.gaz || H.tedarikci(lk.ted).gaz || 'LNG/CNG', grup: grupOf(sehir), sehir, ted: lk.ted, lok: lk.lokasyon, kademe: 'LNG / CNG', hzT: x.h, hzN: 1 });
      }
    }
    return l;
  }

  // ---------------------------------------------------------------------
  //  Seçimler
  // ---------------------------------------------------------------------
  const VARSAYILAN = () => ({ satir: [], sutun: ['yil'], deg: [], donem: 'hepsi', yillar: [], aylarNo: [], sehirler: [], kaynaklar: [], sira: 'yeni', buyuk: false, acik: true });
  const HAZIR = [
    { id: 'odeme-yil', ad: 'Aylara göre ödeme · yıllar yukarıda', K: { satir: ['ay'], sutun: ['yil'], deg: ['odenecek'], donem: 'hepsi' } },
    { id: 'sehir-fiyat', ad: 'Şehirlere göre Sm3 ve fiyat', K: { satir: ['sehir'], sutun: [], deg: ['sm3', 'birim', 'maliyet'], donem: 'ay' } },
    { id: 'sehir-odeme', ad: 'Şehirlere göre Botaş ödemesi · 18 / 25', K: { satir: ['grup', 'sehir'], sutun: [], deg: ['odenecek', 'tk0', 'tk1'], donem: 'ay', kaynaklar: ['Botaş'] } },
    { id: 'kademe-ay', ad: 'Kullanım amacına göre Sm3 · aylar yukarıda', K: { satir: ['kademe'], sutun: ['ay'], deg: ['sm3'], donem: 'son12', kaynaklar: ['Botaş'] } },
    { id: 'lok', ad: 'Tedarikçi ve lokasyonlara göre LNG / CNG', K: { satir: ['ted', 'lok'], sutun: [], deg: ['sm3', 'fatura', 'hizmet'], donem: 'ay', kaynaklar: ['LNG', 'CNG'] } },
  ];
  function oku() {
    const K = VARSAYILAN();
    try { Object.assign(K, JSON.parse(localStorage.getItem(ANAHTAR) || '{}') || {}); } catch (e) { /* bozuk kayıt: varsayılan */ }
    const dizi = (x) => (Array.isArray(x) ? x : []);
    const alan = (x) => dizi(x).filter((a, i, l) => ALAN_AD[a] && l.indexOf(a) === i);
    K.satir = alan(K.satir); K.sutun = alan(K.sutun).filter((a) => !K.satir.includes(a));
    K.deg = dizi(K.deg).map(String); K.yillar = dizi(K.yillar).map(String); K.aylarNo = dizi(K.aylarNo).map(Number).filter((m) => m >= 1 && m <= 12);
    K.sehirler = dizi(K.sehirler).map(String); K.kaynaklar = dizi(K.kaynaklar).filter((k) => KAYNAKLAR.includes(k));
    if (!['ay', 'yilbasi', 'son12', 'hepsi', 'elle'].includes(K.donem)) K.donem = 'hepsi';
    if (!['yeni', 'eski'].includes(K.sira)) K.sira = 'yeni';
    K.buyuk = !!K.buyuk; K.acik = K.acik !== false;
    return K;
  }
  const yaz = (K) => localStorage.setItem(ANAHTAR, JSON.stringify(K));

  function donemAylari(K, ay, yil, aylarSayfa) {
    const veri = veriAylari(), sonA = yil ? aylarSayfa[aylarSayfa.length - 1] : ay;
    if (K.donem === 'ay') return yil ? aylarSayfa.slice() : [ay];
    if (K.donem === 'yilbasi') return veri.filter((a) => a.slice(0, 4) === sonA.slice(0, 4) && a <= sonA);
    if (K.donem === 'son12') return veri.filter((a) => a <= sonA).slice(-12);
    if (K.donem === 'elle') return veri.filter((a) => (!K.yillar.length || K.yillar.includes(a.slice(0, 4))) && (!K.aylarNo.length || K.aylarNo.includes(+a.slice(5))));
    return veri.slice();
  }
  const donemAdi = (l) => (!l.length ? 'veri yok' : l.length === 1 ? u.ayAd(l[0])
    : l[0].slice(0, 4) === l[l.length - 1].slice(0, 4) ? `${l[0].slice(0, 4)} · ${ay3(l[0])}–${ay3(l[l.length - 1])} (${l.length} ay)` : `${ay3(l[0])} ${l[0].slice(2, 4)} – ${ay3(l[l.length - 1])} ${l[l.length - 1].slice(2, 4)} (${l.length} ay)`);

  // ---------------------------------------------------------------------
  //  Özet tablo hesabı
  // ---------------------------------------------------------------------
  function anahtarcilar(K) {
    const ayAyri = K.satir.includes('yil') || K.sutun.includes('yil');
    const kSira = GT.grafik.kademeSirasi(), sSira = GT.h.sirketler().map((s) => s.ad);
    const pad = (n) => String(n).padStart(4, '0');
    const sirali = (liste, ad, son = 9000) => { const i = liste.indexOf(ad); return pad(i < 0 ? son : i) + ad; };
    return {
      yil: (r) => ({ k: r.ay.slice(0, 4), y: r.ay.slice(0, 4) }),
      ay: (r) => (ayAyri ? { k: r.ay.slice(5), y: u.AYLAR[+r.ay.slice(5) - 1] } : { k: r.ay, y: u.ayAd(r.ay) }),
      kaynak: (r) => ({ k: sirali(KAYNAKLAR, r.kaynak), y: r.kaynak }),
      grup: (r) => ({ k: (r.grup === '—' ? 'z' : 'a') + r.grup, y: r.grup }),
      sehir: (r) => ({ k: sirali(sSira, r.sehir), y: r.sehir }),
      kademe: (r) => ({ k: r.kademe === 'LNG / CNG' ? '9999' : r.kademe === 'Taşıma' ? '9998' : sirali(kSira, r.kademe, 9000), y: r.kademe === 'LNG / CNG' || r.kademe === 'Taşıma' ? r.kademe : GT.grafik.kademeAd(r.kademe) }),
      ted: (r) => ({ k: (r.ted === 'BOTAŞ' ? '0' : '1') + r.ted, y: r.ted }),
      lok: (r) => ({ k: r.kaynak === 'Botaş' ? '0' + sirali(sSira, r.sehir) : '1' + r.lok, y: r.lok }),
    };
  }
  const kars = (a, b) => (a === b ? 0 : u.karsilastir(a, b));
  function hesapla(K, olg, D) {
    const kf = anahtarcilar(K);
    const parca = (r, alanlar) => alanlar.map((a) => kf[a](r));
    const satirM = new Map(), sutunM = new Map(), grupM = new Map(), genel = bos();
    const iki = K.satir.length >= 2;
    for (const r of olg) {
      const sp = parca(r, K.satir), cp = parca(r, K.sutun);
      const sk = sp.map((x) => x.k).join(SEP), ck = cp.map((x) => x.k).join(SEP);
      let s = satirM.get(sk); if (!s) { s = { k: sk, p: sp, h: new Map(), top: bos() }; satirM.set(sk, s); }
      let c = sutunM.get(ck); if (!c) { c = { k: ck, p: cp, top: bos() }; sutunM.set(ck, c); }
      let h = s.h.get(ck); if (!h) { h = bos(); s.h.set(ck, h); }
      ekle(h, r); ekle(s.top, r); ekle(c.top, r); ekle(genel, r);
      if (iki) {
        const gk = sp[0].k;
        let g = grupM.get(gk); if (!g) { g = { k: gk, p: sp[0], h: new Map(), top: bos(), satirlar: [] }; grupM.set(gk, g); }
        let gh = g.h.get(ck); if (!gh) { gh = bos(); g.h.set(ck, gh); }
        ekle(gh, r); ekle(g.top, r);
      }
    }
    const dolu = (t) => !!t && D.some((d) => { const v = d.v(t); return ok(v) && Math.abs(v) > 1e-9; });
    // boş satır ve sütunlar gösterilmez (seçili değerlerin hepsi sıfır ya da yok)
    let sutunlar = Array.from(sutunM.values()).filter((c) => Array.from(satirM.values()).some((s) => dolu(s.h.get(c.k))));
    let satirlar = Array.from(satirM.values()).filter((s) => sutunlar.some((c) => dolu(s.h.get(c.k))));
    const cmpAlan = (a, x, y) => (ZAMAN.includes(a) ? (K.sira === 'eski' ? kars(x.k, y.k) : kars(y.k, x.k)) : kars(x.k, y.k));
    const cmpParca = (alanlar, p, q, bas = 0) => { for (let i = bas; i < alanlar.length; i++) { const c = cmpAlan(alanlar[i], p[i], q[i]); if (c) return c; } return 0; };
    sutunlar.sort((x, y) => cmpParca(K.sutun, x.p, y.p));
    const deg0 = (t) => { const v = D[0].v(t); return ok(v) ? v : -Infinity; };
    const buyuk0 = K.buyuk && K.satir.length && !ZAMAN.includes(K.satir[0]);
    const buyukIc = K.buyuk && K.satir.slice(1).some((a) => !ZAMAN.includes(a));
    satirlar.sort((x, y) => {
      if (iki) {
        const gx = grupM.get(x.p[0].k), gy = grupM.get(y.p[0].k);
        const c0 = buyuk0 ? deg0(gy.top) - deg0(gx.top) || cmpAlan(K.satir[0], x.p[0], y.p[0]) : cmpAlan(K.satir[0], x.p[0], y.p[0]);
        if (c0) return c0;
        return buyukIc ? deg0(y.top) - deg0(x.top) || cmpParca(K.satir, x.p, y.p, 1) : cmpParca(K.satir, x.p, y.p, 1);
      }
      return buyuk0 ? deg0(y.top) - deg0(x.top) || cmpParca(K.satir, x.p, y.p) : cmpParca(K.satir, x.p, y.p);
    });
    const kesikSatir = satirlar.length > MAX_SATIR, enCokSutun = Math.max(1, Math.floor(MAX_SUTUN / D.length));
    const kesikSutun = sutunlar.length > enCokSutun;
    if (kesikSatir) satirlar = satirlar.slice(0, MAX_SATIR);
    if (kesikSutun) sutunlar = sutunlar.slice(0, enCokSutun);
    const gruplar = [];
    if (iki) for (const s of satirlar) { const g = grupM.get(s.p[0].k); if (!gruplar.includes(g)) { g.satirlar = []; gruplar.push(g); } g.satirlar.push(s); }
    return { satirlar, sutunlar, gruplar, genel, kesikSatir, kesikSutun, toplamSatir: satirM.size, toplamSutun: sutunM.size };
  }

  // ---------------------------------------------------------------------
  //  Çizim
  // ---------------------------------------------------------------------
  function tabloCiz(K, R, D, B, kapali) {
    const ust = K.sutun.length, coklu = D.length > 1, iki = K.satir.length >= 2;
    const satirAdlari = K.satir.map((a) => ALAN_AD[a]).join(' → ');
    const kose = `${u.esc(satirAdlari)}${!coklu ? `<small>${u.esc(D[0].ad)} · ${birimYazi(D[0], B)}</small>` : ''}`;
    const deger = (t, d) => (t ? bicim(d, B, d.v(t)) : '–');
    const hucreler = (h, top, sinif = '') => R.sutunlar.map((c) => D.map((d) => `<td class="${h.get(c.k) ? '' : 'bos'}">${deger(h.get(c.k), d)}</td>`).join('')).join('')
      + (ust ? D.map((d) => `<td class="top${sinif}">${deger(top, d)}</td>`).join('') : '');
    // başlık: her başlık satırının ilk hücresi köşe (yapışkan ilk sütun bozulmasın)
    let bas = '';
    const satirSay = ust + (coklu || !ust ? 1 : 0);
    for (let i = 0; i < ust; i++) {
      let hc = '', j = 0;
      while (j < R.sutunlar.length) {
        let n = 1;
        const onek = (c) => c.p.slice(0, i + 1).map((x) => x.k).join(SEP);
        while (j + n < R.sutunlar.length && onek(R.sutunlar[j + n]) === onek(R.sutunlar[j])) n++;
        const p = R.sutunlar[j].p[i];
        hc += `<th colspan="${n * D.length}" class="sb-sut${j ? ' sb-ara' : ''}" scope="colgroup">${u.esc(p.y)}</th>`;
        j += n;
      }
      const sonSatir = i === satirSay - 1;
      bas += `<tr><th class="sb-kose">${sonSatir ? kose : i === 0 ? `<small>${u.esc(K.sutun.map((a) => ALAN_AD[a]).join(' → '))} →</small>` : ''}</th>${hc}${i === 0 ? `<th colspan="${D.length}" rowspan="${ust}" class="sb-sut sb-top">Toplam${!coklu ? '' : ''}</th>` : ''}</tr>`;
    }
    if (coklu || !ust) {
      const dBas = (d) => `<th title="${u.esc(d.ipucu)}">${u.esc(d.ad)}<small>${birimYazi(d, B)}</small></th>`;
      bas += `<tr><th class="sb-kose">${kose}</th>${R.sutunlar.map(() => D.map(dBas).join('')).join('')}${ust ? D.map(dBas).join('') : ''}</tr>`;
    }
    // gövde
    let govde = '';
    const satirTh = (s, bas0) => s.p.slice(bas0).map((x) => u.esc(x.y)).join(' · ') || 'Toplam';
    if (!K.satir.length) govde = `<tr class="genel"><th>Toplam</th>${hucreler(R.satirlar[0] ? R.satirlar[0].h : new Map(), R.genel)}</tr>`;
    else if (iki) {
      for (const g of R.gruplar) {
        const kap = kapali.has(g.k);
        govde += `<tr class="grup-satir sb-g" data-sg="${u.esc(g.k)}"><th><button type="button" class="agac-ac" aria-expanded="${!kap}" title="${kap ? 'Aç' : 'Kapat'}">${kap ? '+' : '−'}</button>${u.esc(g.p.y)}<small>${g.satirlar.length} satır</small></th>${hucreler(g.h, g.top)}</tr>`;
        if (!kap) for (const s of g.satirlar) govde += `<tr class="alt-satir"><th>${satirTh(s, 1)}</th>${hucreler(s.h, s.top)}</tr>`;
      }
    } else govde = R.satirlar.map((s) => `<tr><th>${satirTh(s, 0)}</th>${hucreler(s.h, s.top)}</tr>`).join('');
    const ayak = K.satir.length ? `<tr class="genel"><th>Toplam<small>${R.satirlar.length} satır</small></th>${R.sutunlar.map((c) => D.map((d) => `<td>${deger(c.top, d)}</td>`).join('')).join('')}${ust ? D.map((d) => `<td class="top">${deger(R.genel, d)}</td>`).join('') : ''}</tr>` : '';
    const n = (R.sutunlar.length + (ust ? 1 : 0)) * D.length;
    return `<div class="tablo-kap sb-kap"><table class="pn-tablo sb-tablo${ust ? ' sb-ustlu' : ''}" style="--n:${n}"><thead>${bas}</thead><tbody>${govde}</tbody>${ayak ? `<tfoot>${ayak}</tfoot>` : ''}</table></div>`;
  }
  function modelKur(K, R, D, P, kapali, baslikEk) {
    const ust = K.sutun.length, coklu = D.length > 1, iki = K.satir.length >= 2;
    const deger = (t, d) => (t ? bicim(d, P, d.v(t)) : '–');
    const kolonlar = [{ ad: K.satir.map((a) => ALAN_AD[a]).join(' → ') || '' }]
      .concat(R.sutunlar.flatMap((c) => D.map((d) => ({ ad: `${c.p.map((x) => x.y).join(' · ')}${coklu ? (c.p.length ? ' · ' : '') + d.ad : ''} (${birimYazi(d, P)})` }))))
      .concat(ust ? D.map((d) => ({ ad: `Toplam${coklu ? ' · ' + d.ad : ''} (${birimYazi(d, P)})` })) : []);
    const h = (ad, m, top) => [ad].concat(R.sutunlar.flatMap((c) => D.map((d) => deger(m.get(c.k), d)))).concat(ust ? D.map((d) => deger(top, d)) : []);
    let satirlar = [];
    if (!K.satir.length) satirlar = [{ tip: 'toplam', h: h('Toplam', R.satirlar[0] ? R.satirlar[0].h : new Map(), R.genel) }];
    else {
      if (iki) {
        for (const g of R.gruplar) {
          satirlar.push({ tip: 'grup', h: h(g.p.y, g.h, g.top) });
          if (!kapali.has(g.k)) for (const s of g.satirlar) satirlar.push({ tip: 'alt', h: h(s.p.slice(1).map((x) => x.y).join(' · '), s.h, s.top) });
        }
      } else satirlar = R.satirlar.map((s) => ({ h: h(s.p.map((x) => x.y).join(' · '), s.h, s.top) }));
      satirlar.push({ tip: 'toplam', h: ['Toplam'].concat(R.sutunlar.flatMap((c) => D.map((d) => deger(c.top, d)))).concat(ust ? D.map((d) => deger(R.genel, d)) : []) });
    }
    return {
      ust: GT.ozet.baslik(), baslik: `Kendi tablon · ${D.map((d) => d.ad).join(', ')}`, alt: baslikEk,
      bolumler: [{ kolonlar, satirlar }],
      not: 'Tutarlar KDV dahil; TL/Sm3 oranları toplamlardan hesaplanır.',
      dosya: 'kendi-tablon',
    };
  }

  // ---------------------------------------------------------------------
  //  Kutu (ana sayfa bölüm 3)
  // ---------------------------------------------------------------------
  function kutu(ay, yil, aylarSayfa) {
    const T = GT.tam, son = veriAylari().slice(-1)[0] || ay;
    const DL = degerListesi(son), DM = new Map(DL.map((d) => [d.id, d]));
    const kap = u.el('<div class="serbest" data-tam-kap></div>');
    const kapali = new Set();
    const onbellek = new Map();
    const olgAl = (al) => { const k = al.join(','); if (!onbellek.has(k)) onbellek.set(k, olgular(al)); return onbellek.get(k); };
    let K = oku(), son0 = null;
    const tamMi = () => kap.classList.contains('tam-acik');
    const yillar = Array.from(new Set(veriAylari().map((a) => a.slice(0, 4)))).sort().reverse();
    const yapi = GT.h.odemeBotas(son).gruplar.map((g) => ({ ad: GT.ozet.grupAdi(g), sirketler: g.satirlar.map((s) => s.sirket) }));
    const tumSehir = yapi.flatMap((g) => g.sirketler);

    function ozetYazi(al, D) {
      const p = [];
      p.push(D.length ? D.map((d) => d.ad).join(', ') : 'değer seçilmedi');
      if (K.satir.length) p.push(`satırlar: ${K.satir.map((a) => ALAN_AD[a]).join(' → ')}`);
      if (K.sutun.length) p.push(`sütunlar: ${K.sutun.map((a) => ALAN_AD[a]).join(' → ')}`);
      p.push(donemAdi(al));
      if (K.sehirler.length) p.push(K.sehirler.length <= 3 ? K.sehirler.join(', ') : `${K.sehirler.length} şehir`);
      if (K.kaynaklar.length) p.push(K.kaynaklar.join(' + '));
      return p.join(' · ');
    }
    const cip = (on, attr, y, ipucu = '', ek = '') => `<button type="button" class="kd-cip${on ? ' aktif' : ''}${ek}" ${attr} aria-pressed="${on}"${ipucu ? ` title="${u.esc(ipucu)}"` : ''}>${y}</button>`;
    function alanCip(a, yer, i, n) {
      const ad = `<span class="ad">${u.esc(ALAN_AD[a])}</span>`;
      const b = (is, y, ipucu, kapali0) => `<button type="button" class="sb-is" data-is="${is}" data-a="${a}" title="${ipucu}"${kapali0 ? ' disabled' : ''}>${y}</button>`;
      if (yer === 'kalan') return `<span class="sb-alan bos">${ad}${b('sol', '← sola', 'Sola taşı: satırlarda göster')}${b('ust', '↑ yukarı', 'Yukarı taşı: sütunlarda göster')}</span>`;
      return `<span class="sb-alan">${b('once', '‹', 'Öne al', i === 0)}${ad}${b('sonra', '›', 'Arkaya al', i === n - 1)}${yer === 'sutun' ? b('sol', '←', 'Sola taşı: satırlara') : b('ust', '↑', 'Yukarı taşı: sütunlara')}${b('cikar', '×', 'Tablodan çıkar')}</span>`;
    }
    function paramHtml(al) {
      const kalan = ALANLAR.map(([a]) => a).filter((a) => !K.satir.includes(a) && !K.sutun.includes(a));
      const bolge = (yer, et, l) => `<div class="sb-bolge ${yer}"><span class="et">${et}</span><div class="sb-alanlar">${l.length ? l.map((a, i) => alanCip(a, yer, i, l.length)).join('') : `<span class="sb-yok">${yer === 'kalan' ? 'bütün alanlar tabloda' : 'alan yok'}</span>`}</div></div>`;
      const gruplar = ['Ödeme', 'Miktar', 'Fiyat'].map((g) => `<span class="sb-dgrup"><small>${g}</small>${DL.filter((d) => d.grup === g).map((d) => cip(K.deg.includes(d.id), `data-deg="${d.id}"`, u.esc(d.ad), d.ipucu)).join('')}</span>`).join('');
      const donemler = [['ay', yil ? `Seçili yıl (${yil})` : `Seçili ay (${u.ayAd(ay)})`], ['yilbasi', 'Yıl başından beri'], ['son12', 'Son 12 ay'], ['hepsi', `Tüm aylar (${veriAylari().length})`], ['elle', 'Elle seç']];
      const elle = K.donem === 'elle'
        ? `<div class="sb-satir alt"><span class="et">Yıllar</span>${cip(!K.yillar.length, 'data-yf="*"', 'Hepsi')}${yillar.map((y) => cip(K.yillar.includes(y), `data-yf="${y}"`, y)).join('')}
           <span class="et">Aylar</span>${cip(!K.aylarNo.length, 'data-af="*"', 'Hepsi')}${u.AYLAR.map((m, i) => cip(K.aylarNo.includes(i + 1), `data-af="${i + 1}"`, m.slice(0, 3))).join('')}</div>` : '';
      const sehirTam = (l) => K.sehirler.length === l.length && l.every((s) => K.sehirler.includes(s));
      const sehir = cip(!K.sehirler.length, 'data-sh="*"', 'Tümü', '', ' hepsi')
        + yapi.map((g) => cip(sehirTam(g.sirketler), `data-sh="G:${u.esc(g.ad)}"`, `${u.esc(g.ad)} <small>${g.sirketler.length}</small>`, `Yalnız ${g.ad} şehirleri`)).join('')
        + '<span class="sb-ayrac"></span>' + tumSehir.map((s) => cip(K.sehirler.includes(s), `data-sh="${u.esc(s)}"`, u.esc(s))).join('');
      return `<div class="sb-param"${K.acik ? '' : ' hidden'}>
        <div class="sb-yerlesim">${bolge('sutun', '<span class="ok">↑</span> Yukarı · sütunlar', K.sutun)}${bolge('satir', '<span class="ok">←</span> Sol · satırlar', K.satir)}${bolge('kalan', 'Alanlar', kalan)}</div>
        <div class="sb-satir"><span class="et">Değerler</span>${gruplar}</div>
        <div class="sb-satir"><span class="et">Dönem</span>${donemler.map(([v, y]) => cip(K.donem === v, `data-don="${v}"`, u.esc(y))).join('')}<span class="sb-not">${u.esc(donemAdi(al))}</span></div>${elle}
        <div class="sb-satir"><span class="et">Şehir</span>${sehir}</div>
        <div class="sb-satir"><span class="et">Kaynak</span>${cip(!K.kaynaklar.length, 'data-ky="*"', 'Tümü', '', ' hepsi')}${KAYNAKLAR.map((k) => cip(K.kaynaklar.includes(k), `data-ky="${k}"`, k)).join('')}</div>
        <div class="sb-satir"><span class="et">Sıra</span>${cip(K.sira === 'yeni', 'data-sr="yeni"', 'Yeni → eski')}${cip(K.sira === 'eski', 'data-sr="eski"', 'Eski → yeni')}<span class="sb-ayrac"></span>${cip(!K.buyuk, 'data-bk="0"', 'Ada göre')}${cip(K.buyuk, 'data-bk="1"', 'Büyükten küçüğe', 'İlk değere göre, yıl ve ay hariç')}</div>
        <div class="sb-satir"><span class="et">Hazır</span>${HAZIR.map((x) => `<button type="button" class="btn kucuk" data-hz="${x.id}">${u.esc(x.ad)}</button>`).join('')}<button type="button" class="btn kucuk" data-i="temizle" title="Bütün seçimleri sil, boş kutuya dön">Temizle</button></div>
      </div>`;
    }
    function ciz() {
      const al = donemAylari(K, ay, yil, aylarSayfa);
      const D = K.deg.map((id) => DM.get(id)).filter(Boolean);
      const B = T.IKI;
      let tablo, R = null;
      if (!D.length) {
        tablo = `<div class="sb-bosluk"><b>Tablo boş.</b> Aşağıdan <b>değer</b> seçin (ödenecek, Sm3, fiyat…), alanları <b>← sola</b> (satır) ya da <b>↑ yukarı</b> (sütun) taşıyın. Ya da hazır bir tabloyla başlayın:
          <div class="sb-hazir">${HAZIR.map((x) => `<button type="button" class="btn kucuk" data-hz="${x.id}">${u.esc(x.ad)}</button>`).join('')}</div></div>`;
      } else {
        const olg = olgAl(al).filter((r) => (!K.sehirler.length || K.sehirler.includes(r.sehir)) && (!K.kaynaklar.length || K.kaynaklar.includes(r.kaynak)));
        R = hesapla(K, olg, D);
        if (!R.satirlar.length && K.satir.length) tablo = '<div class="sb-bosluk">Bu seçimde veri yok. Dönemi, şehri ya da kaynağı değiştirin.</div>';
        else tablo = tabloCiz(K, R, D, B, kapali)
          + (R.kesikSatir || R.kesikSutun ? `<div class="pn-not">Tablo çok büyük: ${R.kesikSatir ? `ilk ${MAX_SATIR} / ${R.toplamSatir} satır` : ''}${R.kesikSatir && R.kesikSutun ? ', ' : ''}${R.kesikSutun ? `ilk ${R.sutunlar.length} / ${R.toplamSutun} sütun` : ''} gösteriliyor; süzgeç ekleyin.</div>` : '');
      }
      const ozet = ozetYazi(al, D);
      son0 = { R, D, al, ozet };
      kap.innerHTML = `<div class="sb-ust"><div class="sb-baslik"><span class="sb-ozet">${u.esc(ozet)}</span></div><span class="sb-sag">${T.tamBtn(tamMi())}</span></div>
        <div class="sb-tablo-kap">${tablo}</div>
        <div class="sb-param-bas"><button type="button" class="sb-param-ac" data-i="param" aria-expanded="${K.acik}">${K.acik ? '▾' : '▸'} Seçim parametreleri</button><span class="sb-not">alanlar · değerler · dönem · şehir · kaynak · sıra</span></div>
        ${paramHtml(al)}`;
      const P = kap.querySelector('.sb-sag');
      if (R && D.length) P.appendChild(GT.paylas.buton(() => modelKur(K, son0.R, son0.D, T.birimAl(tamMi()), kapali, `${son0.ozet} · ${tamMi() ? 'TL' : 'mn TL'}, KDV dahil`)));
    }
    const degis = (f) => { f(); yaz(K); ciz(); };
    kap.addEventListener('click', (e) => {
      if (T.tamCevir(e)) return;
      const t = e.target.closest('button, tr[data-sg]');
      if (!t || t.disabled || !kap.contains(t)) return;
      const d = t.dataset;
      // odak yeniden çizimden sonra aynı düğmeye döner (klavye ile kullanım)
      const odak = t.tagName === 'BUTTON' ? Object.keys(d).map((k) => `[data-${k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}="${CSS.escape(d[k])}"]`).join('') : '';
      if (d.sg !== undefined || t.closest('tr[data-sg]')) {
        const tr = t.closest('tr[data-sg]'), k = tr.dataset.sg;
        if (kapali.has(k)) kapali.delete(k); else kapali.add(k);
        ciz();
      } else if (d.is) {
        const a = d.a;
        degis(() => {
          const yer = K.satir.includes(a) ? K.satir : K.sutun.includes(a) ? K.sutun : null;
          const cikar = () => { K.satir = K.satir.filter((x) => x !== a); K.sutun = K.sutun.filter((x) => x !== a); };
          if (d.is === 'sol') { cikar(); K.satir.push(a); } else if (d.is === 'ust') { cikar(); K.sutun.push(a); } else if (d.is === 'cikar') cikar();
          else if (yer) { const i = yer.indexOf(a), j = d.is === 'once' ? i - 1 : i + 1; if (j >= 0 && j < yer.length) { yer[i] = yer[j]; yer[j] = a; } }
          kapali.clear();
        });
      } else if (d.deg) degis(() => { K.deg = K.deg.includes(d.deg) ? K.deg.filter((x) => x !== d.deg) : K.deg.concat(d.deg); });
      else if (d.don) degis(() => { K.donem = d.don; });
      else if (d.yf) degis(() => { K.yillar = d.yf === '*' ? [] : K.yillar.includes(d.yf) ? K.yillar.filter((x) => x !== d.yf) : K.yillar.concat(d.yf); });
      else if (d.af) degis(() => { const m = +d.af; K.aylarNo = d.af === '*' ? [] : K.aylarNo.includes(m) ? K.aylarNo.filter((x) => x !== m) : K.aylarNo.concat(m).sort((x, y) => x - y); });
      else if (d.sh) degis(() => {
        if (d.sh === '*') K.sehirler = [];
        else if (d.sh.startsWith('G:')) { const g = yapi.find((x) => x.ad === d.sh.slice(2)); const l = g ? g.sirketler : []; K.sehirler = K.sehirler.length === l.length && l.every((s) => K.sehirler.includes(s)) ? [] : l.slice(); }
        else K.sehirler = K.sehirler.includes(d.sh) ? K.sehirler.filter((x) => x !== d.sh) : K.sehirler.concat(d.sh);
      });
      else if (d.ky) degis(() => { K.kaynaklar = d.ky === '*' ? [] : K.kaynaklar.includes(d.ky) ? K.kaynaklar.filter((x) => x !== d.ky) : K.kaynaklar.concat(d.ky); });
      else if (d.sr) degis(() => { K.sira = d.sr; });
      else if (d.bk) degis(() => { K.buyuk = d.bk === '1'; });
      else if (d.hz) degis(() => { const x = HAZIR.find((y) => y.id === d.hz); if (x) K = Object.assign(VARSAYILAN(), JSON.parse(JSON.stringify(x.K)), { acik: K.acik }); kapali.clear(); });
      else if (d.i === 'temizle') degis(() => { K = Object.assign(VARSAYILAN(), { acik: true }); kapali.clear(); });
      else if (d.i === 'param') degis(() => { K.acik = !K.acik; });
      else return;
      if (odak) { const b = kap.querySelector(odak); if (b) b.focus({ preventScroll: true }); }
    });
    ciz();
    return kap;
  }

  GT.serbestTablo = { kutu, olgular, hesapla, degerListesi };
})();
