/* Gaz Takip Programı - Rapor sayfası (v81, kullanıcı istedi: "rapor bölümü tamamen trendler, görseller olsun"). Burada tablo yoktur:
   - Gaz hacmi ve tutarın gidişi (alış ve satış çizgileri), LNG / CNG payının gidişi, şirket payları, şirket şirket gidiş, satışın yıl
     karşılaştırması, bütün yıllar, kullanım amacı, Botaş birim fiyatı ve TÜFE. Rakam tabloları Gaz Alışları ve Gaz Satışları sayfalarındadır.
   - Her grafiğin kendi ayı ve A Y 3Y 5Y Tüm düğmeleri vardır: A son 12 ay, Y o yılın ayları, 3Y / 5Y ay ay, Tüm yıl yıl.
   - Üstüne gelince o ayın rakamı çıkar; seçili ayın rakamı grafiğin üstünde hep yazar. Tek dikey ölçek kullanılır, farklı birimler ayrı grafiktedir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, h = GT.h, app = GT.app, Y = GT.yv, K = GT.kabuk, D = K.d, N = GT.yeni, esc = u.esc, B = u.baslikYaz, C = u.ilkB;
  const { tpl, mn, brm, yz, deg, kdvAd, kdvDug, birimSec, satisYok, gecenYil, kutuYeri, ustBol, ciz, dg, altDug, sayfaDug, sirketModel, sayfa } = N.ortak;
  const kay = Y.kay, yil = Y.yil, ayAd = u.ayAd, L = () => K.donAylar();
  const RENK = { alis: 'var(--g-alis)', satis: 'var(--a-gsatis)' };

  // ---------------- zaman ekseni ----------------
  const kis = (x) => u.AYLAR[+x.slice(5) - 1].slice(0, 3), ayNok = (l) => l.map((x) => ({ k: x, kisa: kis(x), uzun: ayAd(x), l: [x] }));
  /** Grafiğin noktaları kutunun süresine göre → { alt, vurgu, et: [{ k, kisa, uzun, l: aylar }] }. aylar: seçilebilen bütün aylar */
  function eksen(aylar) {
    const a = K.ay(), d = K.don(), l = K.cokYil() ? aylar.filter((x) => (d === 'tum' ? true : yil(x) <= yil(a) && +yil(x) > yil(a) - (d === 'y3' ? 3 : 5))) : [];
    if (K.cokYil() && l.length > 72) { // yıl yıl: eksik yılın kaç ay olduğu yazılır
      const yl = [...new Set(l.map(yil))], az = yl.filter((y) => l.filter((x) => yil(x) === y).length < 12).slice(-2).map((y) => `${y}: ${l.filter((x) => yil(x) === y).length} ay`);
      return { alt: ['yıl yıl'].concat(az).join(' · '), vurgu: yil(a), et: yl.map((y) => ({ k: y, kisa: yl.length > 10 ? '’' + y.slice(2) : y, uzun: y, l: l.filter((x) => yil(x) === y) })) };
    }
    if (K.cokYil()) return { alt: 'ay ay', vurgu: a, et: ayNok(l) };
    if (d === 'yil') return { alt: `${yil(a)} ayları`, vurgu: a, et: ayNok(Y.yilAylari(yil(a))) };
    return d === 'don' && L().length > 1 ? { alt: 'ay ay', vurgu: a, et: ayNok(L()) } : { alt: 'son 12 ay', vurgu: a, et: ayNok(Array.from({ length: 12 }, (_, i) => kay(a, i - 11))) };
  }
  const aylarOf = (t) => (t === 'iki' ? [...new Set([...Y.aylar('alis'), ...Y.aylar('satis')])].sort() : Y.aylar(t));
  /** Eksen yazıları: 14 noktaya kadar hepsi, çoksa yılbaşları */
  const etiketler = (et, vurgu) => { const cok = et.length > 14 && et[0].k.length > 4, yb = cok && new Set(et.map((e) => yil(e.k))).size > 8; return `<div class="y-gr-e${cok ? ' cok' : et.length > 14 ? ' sik' : ''}">${et.map((e, i) => `<span${e.k === vurgu && !cok ? ' class="on"' : ''}>${!cok ? e.kisa : /-01$/.test(e.k) && (!yb || +yil(e.k) % 5 === 0) ? yil(e.k) : ''}</span>`).join('')}</div>`; };
  /** Dikey ölçek: 0'dan başlar, en çok beş çizgi → { ust, cz: HTML } */
  function olcek(enB, bic) {
    const us = Math.pow(10, Math.floor(Math.log10(enB))), ad = [0.2, 0.25, 0.5, 1, 2, 2.5].map((k) => k * us).find((k) => enB / k <= 5), ust = Math.ceil(enB / ad - 1e-9) * ad, kr = [0, 1, 2, 3].find((n) => Math.abs(ad * 10 ** n - Math.round(ad * 10 ** n)) < 1e-9) || 0; let cz = '';
    for (let i = ad; i <= ust + 1e-9; i += ad) cz += `<span class="cz" style="bottom:${(i / ust) * 100}%"><span>${bic ? bic(i, kr) : u.fmt(i, kr)}</span></span>`;
    return { ust, cz };
  }
  const bosGr = (bas) => `<div class="y-gr">${bas}<div class="y-bos"><b>Bu dönemde veri yok</b></div></div>`;
  const ipucu = (e, seri, i, yaz, n = 1) => `<span class="ip${n > 5 && i / n < 0.2 ? ' sl' : n > 5 && i / n >= 0.8 ? ' sg' : ''}"><b>${e.uzun}</b>${seri.map((s) => `<br><i style="background:${s.renk}"></i>${seri.length > 1 ? s.ad + ' ' : ''}${s.v[i] === null || s.v[i] === undefined ? '–' : yaz(s.v[i])}`).join('')}</span>`;
  /** Lejant: serinin rengi, adı ve seçili aydaki rakamı */
  const lejant = (seri, et, vurgu, yaz) => { const i = et.findIndex((e) => e.k === vurgu); return `<div class="y-lej">${seri.map((s) => `<span><i style="background:${s.renk}"></i>${s.ad}${i >= 0 && s.v[i] !== null && s.v[i] !== undefined ? ` <b>${yaz(s.v[i])}</b>` : ''}</span>`).join('')}${i >= 0 && et[i].uzun !== K.donAd() ? `<em>${et[i].uzun}</em>` : ''}</div>`; };
  const baslik = (o) => `<h3>${B(o.ad)}</h3>${o.serit || ''}<div class="galt">${C(o.alt)}${o.birim ? ` · ${o.birim}` : ''}</div>`;

  // ---------------- grafikler ----------------
  /** Çizgi grafik. seri: [{ ad, renk, v: [], alan: altı dolu, ince }], bol: rakamın bölüneceği sayı, yaz: rakamın yazısı, basamak: fiyat gibi basamaklı çizgi */
  function cizgi(o) {
    const { seri, et, vurgu, bol = 1, yaz } = o, n = et.length, enB = Math.max(0, ...seri.flatMap((s) => s.v.map((x) => x || 0))) / bol, bas = baslik(o); if (!enB) return bosGr(bas);
    const { ust, cz } = olcek(enB, o.bic), X = (i) => ((i + 0.5) / n) * 1000, YK = (v) => 100 - (v / bol / ust) * 100, dolu = (s, i) => s.v[i] !== null && s.v[i] !== undefined;
    const yol = (s) => { let d = '', once = false; s.v.forEach((v, i) => { if (!dolu(s, i)) { once = false; return; } const x = X(i).toFixed(1), y = YK(v).toFixed(2); d += once ? (o.basamak ? `H${x}V${y}` : `L${x} ${y}`) : `M${x} ${y}`; once = true; }); return d; };
    const alan = (s) => { const i = s.v.findIndex((_, k) => dolu(s, k)), j = s.v.length - 1 - s.v.slice().reverse().findIndex((v) => v !== null && v !== undefined); return i < 0 || s.v.slice(i, j + 1).some((v) => v === null || v === undefined) ? '' : `<path d="${yol(s)}L${X(j).toFixed(1)} 100L${X(i).toFixed(1)} 100Z" fill="${s.renk}" opacity=".11"/>`; };
    const nk = (s, i) => (dolu(s, i) ? `<span class="dn${et[i].k === vurgu || (!dolu(s, i - 1) && !dolu(s, i + 1)) ? ' on' : ''}" style="bottom:${100 - YK(s.v[i])}%;background:${s.renk}"></span>` : '');
    return `<div class="y-gr">${bas}${lejant(seri, et, vurgu, yaz)}<div class="y-gr-al">${cz}<svg class="sv" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${seri.map((s) => (s.alan ? alan(s) : '')).join('')}${seri.slice().reverse().map((s) => `<path d="${yol(s)}" fill="none" stroke="${s.renk}" stroke-width="${s.ince ? 1.6 : 2.6}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
      <div class="y-gr-s nk">${et.map((e, i) => `<div>${seri.slice().reverse().map((s) => nk(s, i)).join('')}${ipucu(e, seri, i, yaz, et.length)}</div>`).join('')}</div></div>${etiketler(et, vurgu)}</div>`;
  }
  /** Sütun grafik, tek seri */
  function sutun(o) {
    const { seri, et, vurgu, bol = 1, yaz } = o, enB = Math.max(0, ...seri[0].v.map((x) => x || 0)) / bol, bas = baslik(o); if (!enB) return bosGr(bas);
    const { ust, cz } = olcek(enB, o.bic);
    return `<div class="y-gr">${bas}${lejant(seri, et, vurgu, yaz)}<div class="y-gr-al">${cz}<div class="y-gr-s">${et.map((e, i) => `<div class="tek"><span class="c${e.k === vurgu ? '' : ' sol'}" style="height:${Math.max(0, ((seri[0].v[i] || 0) / bol / ust) * 100)}%;background:${seri[0].renk}"></span>${ipucu(e, seri, i, yaz, et.length)}</div>`).join('')}</div></div>${etiketler(et, vurgu)}</div>`;
  }
  /** Yatay çubuklar, büyükten küçüğe. sat: [{ ad, kod, gr, v, yazi, pay, git }]; ust: üstteki bölünmüş çubuk [{ ad, pay, gr }] */
  function yatay(o) {
    const bas = baslik(o), enB = Math.max(0, ...o.sat.map((x) => x.v || 0)); if (!enB) return bosGr(bas);
    return `<div class="y-gr">${bas}${o.ust && o.ust.length > 1 ? `<div class="y-bol2">${o.ust.map((x) => `<span data-gr="${x.gr}" style="flex-grow:${Math.max(0.5, x.pay)}" title="${esc(x.ad)} ${yz(x.pay)}"></span>`).join('')}</div><div class="y-bol2y">${o.ust.map((x) => `<span data-gr="${x.gr}"><i></i>${esc(x.ad)} <b>${yz(x.pay)}</b></span>`).join('')}</div>` : ''}
      <div class="y-yat${o.uzunAd ? ' uzunad' : ''}">${o.sat.map((x) => `<button type="button" data-ygit="${esc(x.git)}"${x.gr ? ` data-gr="${x.gr}"` : ''}><span class="ya">${x.kod ? `<span class="kod">${x.kod}</span>` : ''}${esc(x.ad)}</span><span class="yc"><i style="width:${Math.max(0.6, ((x.v || 0) / enB) * 100)}%"></i></span><span class="yv"><b>${x.pay}</b><small>${x.yazi}</small></span></button>`).join('')}</div></div>`;
  }
  /** Küçük gidiş çizgisi (eksensiz) */
  function mini(seri) {
    const enB = Math.max(1, ...seri.flatMap((s) => s.v.map((x) => x || 0))), n = seri[0].v.length, X = (i) => ((i + 0.5) / n) * 300, YK = (v) => 46 - (v / enB) * 42;
    return `<svg viewBox="0 0 300 48" preserveAspectRatio="none" aria-hidden="true">${seri.map((s, k) => { let d = '', o = false; s.v.forEach((v, i) => { if (v === null) { o = false; return; } d += `${o ? 'L' : 'M'}${X(i).toFixed(1)} ${YK(v).toFixed(1)}`; o = true; }); const ilk = s.v.findIndex((v) => v !== null), tamam = ilk >= 0 && !s.v.slice(ilk).includes(null); return `${k === 0 && tamam ? `<path d="${d}L${X(n - 1).toFixed(1)} 47L${X(ilk).toFixed(1)} 47Z" fill="${s.renk}" opacity=".12"/>` : ''}<path d="${d}" fill="none" stroke="${s.renk}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`; }).join('')}</svg>`;
  }

  // ---------------- Botaş fiyatı ve TÜFE ----------------
  /** Kullanım amacının ay ay fiyatı: varsa 2005'ten beri fiyat geçmişi, yoksa programdaki aylar → Map(ay → TL/Sm3) */
  const fiyatAy = (kat) => h.bellek('y|rf|' + kat + '|' + (GT.tarife && GT.tarife.var() ? 1 : 0), () => { const m = new Map(); if (GT.tarife && GT.tarife.var()) for (const x of GT.tarife.aylar(kat, 'f1')) if (x.v !== null && x.v !== undefined) m.set(x.ay, x.v); for (const a of GT.store.aylar()) { const f = Y.fiyat(a, kat); if (f) m.set(a, f.f); } return m; });
  function fiyatGr() {
    const l = Y.anaFiyat().map((x) => ({ ad: x.ad, m: fiyatAy(x.kat) })), ay = [...new Set(l.flatMap((x) => [...x.m.keys()]))].sort(), a = K.ay(), d = K.don(), tumu = ay.filter((x) => x <= Y.cari());
    const e = d === 'tum' ? { alt: 'ay ay', vurgu: a, et: ayNok(tumu) } : eksen(tumu), renk = ['var(--a-fiyatt)', 'var(--g-serbest)'];
    return cizgi({ serit: K.serit({ olcek: false }), ad: 'Botaş birim fiyatı', alt: e.alt + ' · ÖTV ve KDV hariç', birim: 'TL/Sm3', et: e.et, vurgu: e.vurgu, basamak: 1, yaz: (v) => u.fmt(v, 4), seri: l.map((x, i) => ({ ad: x.ad, renk: renk[i], v: e.et.map((k) => (x.m.has(k.k) ? x.m.get(k.k) : null)) })) });
  }
  function tufeGr() {
    const E = GT.endeks, s = Y.sonTufe(), son = s ? s.ay : Y.cari(), d = K.don(), ilk = '2005-01', tumu = []; for (let x = ilk; x <= son; x = kay(x, 1)) tumu.push(x);
    const o1 = (x) => { const v = h.tufeDegisim(x); if (v !== null && v !== undefined) return v * 100; const y = x <= son ? E.aylik('tufe', x) : null; return typeof y === 'number' ? y * 100 : null; }, oy = (x) => { const v = x <= son ? E.yillik('tufe', x) : null; return typeof v === 'number' ? v * 100 : null; };
    const uzun = K.cokYil(), e = d === 'tum' ? { alt: 'ay ay', vurgu: K.ay(), et: ayNok(tumu) } : eksen(tumu), yaz = (v) => yz(v, 2), bic = (v, k) => '%' + u.fmt(v, k), ort = { serit: K.serit({ olcek: false }), birim: '', et: e.et, vurgu: e.et.some((x) => x.k === e.vurgu && x.k <= son) ? e.vurgu : son, yaz, bic };
    return uzun ? cizgi({ ...ort, ad: 'TÜFE, yıllık', alt: e.alt + ' · 12 ay öncesine göre', seri: [{ ad: 'Yıllık TÜFE', renk: 'var(--a-fiyatt)', alan: 1, v: e.et.map((x) => oy(x.k)) }] }) : sutun({ ...ort, ad: 'TÜFE, aylık', alt: e.alt + ' · bir önceki aya göre', seri: [{ ad: 'Aylık TÜFE', renk: 'var(--a-fiyat)', v: e.et.map((x) => o1(x.k)) }] });
  }

  // ---------------- sayfa ----------------
  function raporlar(kap) {
    const brl = D.birim === 'iki' ? ['s', 't'] : [D.birim], ab = brl[0], rap = satisYok() ? 'alis' : D.rap, al = rap !== 'satis', sa = rap !== 'alis', turler = [al && 'alis', sa && 'satis'].filter(Boolean), AD = { alis: 'Alış', satis: 'Satış' }, bad = { s: 'mn Sm3', t: 'mn TL' };
    const alisIlk = Y.aylar('alis')[0] || '', yazB = (b) => (v) => `${mn(v)} ${brm(b === 's' ? 'Sm3' : 'TL')}`, seriOf = (t, e, b, sec = D.sec) => ({ ad: b === 't' && t === 'alis' ? 'Ödenecek' : AD[t], renk: RENK[t], v: e.et.map((x) => tpl(t, sec, x.l)[b]) }), ana = turler[0];
    const kdvYz = turler.length > 1 ? `ödenecek ${kdvAd()}, satış KDV hariç` : al ? kdvAd() : 'KDV hariç';
    const gidis = (b, k) => ({ id: 'gidis-' + b, k, min: 4, ad: 'Gidiş', sinif: k > 6 ? 'gr-ana' : '', html: () => { const e = eksen(aylarOf(turler.length > 1 ? 'iki' : ana)), seri = turler.map((t) => seriOf(t, e, b)); seri[0].alan = 1; return cizgi({ serit: K.serit(), ad: b === 's' ? (turler.length > 1 ? 'Gaz hacmi, alış ve satış' : `Gaz hacmi, ${AD[ana].toLocaleLowerCase('tr')}`) : turler.length > 1 ? 'Ödenecek ve satış tutarı' : al ? 'Ödenecek tutar' : 'Satış tutarı, Tutar + SKB', alt: e.alt + (al && e.et.length && e.et[0].l[0] < alisIlk && sa ? ` · alış ${u.ayKisa(alisIlk)}’den beri` : '') + (b === 't' ? ' · ' + kdvYz : ''), birim: bad[b], bol: 1e6, et: e.et, vurgu: e.vurgu, seri, yaz: yazB(b) }); } });
    const paylar = { id: 'paylar', k: 4, min: 3, ad: 'Şirket Payları', html: () => {
      const l = L(), sec = D.sec, kl = Y.kodlar(sec), T = tpl(ana, sec, l)[ab], p = (s) => { const v = tpl(ana, s, l)[ab]; return v && T ? (v / T) * 100 : 0; };
      return yatay({ serit: K.serit(), ad: `Şirket payları, ${ab === 't' && al ? 'ödenecek' : AD[ana].toLocaleLowerCase('tr')}`, alt: esc(Y.secAd(sec)), birim: brm(ab === 's' ? 'Sm3' : 'TL'), ust: sec === 'tum' ? Y.gruplar().map((g) => ({ ad: g.ad, pay: p(g.id), gr: Y.renk(g.id) })) : [], sat: kl.map((S) => { const v = tpl(ana, S.k, l)[ab]; return { ad: S.ad, kod: S.k, gr: Y.renk(S.k), v, yazi: v ? mn(v) : '–', pay: yz(p(S.k)), git: 'sirket:' + S.k }; }).sort((x, y) => (y.v || 0) - (x.v || 0)) });
    } };
    const lng = { id: 'lngpay', k: 6, min: 4, ad: 'LNG / CNG Payı', html: () => { const e = eksen(Y.aylar('alis')), v = e.et.map((x) => { const g = tpl('lng', D.sec, x.l)[ab], n = tpl('alis', D.sec, x.l)[ab]; return n ? ((g || 0) / n) * 100 : null; }); return cizgi({ serit: K.serit({ olcek: false }), ad: 'LNG / CNG payı', alt: `${e.alt} · ${ab === 's' ? 'toplam alış hacmi' : 'ödenecek tutar'} içindeki yüzdesi`, et: e.et, vurgu: e.vurgu, yaz: (x) => yz(x, 2), bic: (x, k) => '%' + u.fmt(x, k), seri: [{ ad: 'LNG / CNG payı', renk: 'var(--a-sm3)', alan: 1, v }] }); } };
    const sirket = { id: 'sirketler', k: 12, min: 6, ad: 'Şirket Şirket Gidiş', html: () => {
      const e = eksen(aylarOf(turler.length > 1 ? 'iki' : ana)), l = L(), kl = Y.kodlar(D.sec);
      return `<div class="y-gr">${baslik({ serit: K.serit(), ad: 'Şirket şirket gidiş', alt: `${e.alt} · her şirket kendi ölçeğinde`, birim: brm(ab === 's' ? 'Sm3' : 'TL') })}<div class="y-lej">${turler.map((t) => `<span><i style="background:${RENK[t]}"></i>${ab === 't' && t === 'alis' ? 'Ödenecek' : AD[t]}</span>`).join('')}</div>
        <div class="y-kucukler">${kl.map((S) => { const g = sa && !(l.length > 12) ? gecenYil('satis', S.k, l, ab) : null; return `<button type="button" data-ygit="sirket:${S.k}" data-gr="${Y.renk(S.k)}"><span class="kb"><span class="kod">${S.k}</span><b>${esc(S.ad)}</b>${g ? `<small title="Satış, geçen yılın aynı dönemine göre">${deg(g[0], g[1])}</small>` : ''}</span>${mini(turler.map((t) => seriOf(t, e, ab, S.k)))}<span class="kr">${turler.map((t) => { const v = tpl(t, S.k, l)[ab]; return `<span><i style="background:${RENK[t]}"></i>${v === null ? '–' : mn(v)}</span>`; }).join('')}</span></button>`; }).join('')}</div>${sa ? '<div class="y-not" style="padding:8px 0 0">▲ ▼ satışın geçen yılın aynı dönemine göre değişimi. Şirkete basınca ayrıntısı açılır.</div>' : '<div class="y-not" style="padding:8px 0 0">Şirkete basınca ayrıntısı açılır.</div>'}</div>`;
    } };
    const yilK = { id: 'yilk', k: 6, min: 4, ad: 'Yıl Karşılaştırma', html: () => { const a = K.ay(), y = +yil(a), et = Y.yilAylari(String(y)).map((x) => ({ k: x, kisa: kis(x), uzun: K.ayT(x) })), r = ['var(--a-gsatis)', 'var(--g-gri1)', 'var(--g-gri2)']; return cizgi({ serit: `<div class="yt-don">${K.ayHap({ b: 'satislar', tek: 1 })}<span class="yt-sag">${K.std()}${K.molc()}</span></div>`, ad: `Satış, ${y} ve önceki iki yıl`, alt: `ay ay${ab === 't' ? ' · Tutar + SKB, KDV hariç' : ''}`, birim: bad[ab], bol: 1e6, et, vurgu: a, yaz: yazB(ab), seri: [y, y - 1, y - 2].map((k, i) => ({ ad: String(k), renk: r[i], ince: i > 0, v: et.map((x) => tpl('satis', D.sec, `${k}${x.k.slice(4)}`)[ab]) })).filter((s) => s.v.some((v) => v !== null)) }); } };
    const yillar = { id: 'yillar', k: 6, min: 4, ad: 'Bütün Yıllar', html: () => { const yl = Y.yillar('satis').slice().reverse(), sonY = Y.aylar('satis').filter((x) => yil(x) === yl[yl.length - 1]).length, a = K.ay(); return sutun({ serit: `<div class="yt-don"><span class="yt-sag">${K.std()}${K.molc()}</span></div>`, ad: 'Satış, bütün yıllar', alt: (ab === 's' ? 'yıl toplamları' : 'Tutar + SKB, KDV hariç') + (sonY < 12 ? ` · ${yl[yl.length - 1]}: ${sonY} ay` : ''), birim: bad[ab], bol: 1e6, et: yl.map((k) => ({ k, kisa: '’' + k.slice(2), uzun: k })), vurgu: yil(a), yaz: yazB(ab), seri: [{ ad: 'Satış', renk: RENK.satis, v: yl.map((k) => Y.yilTop('satis', D.sec, k)[ab]) }] }); } };
    const amac = { id: 'amac', k: 4, min: 3, ad: 'Kullanım Amacı', html: () => { const am = Y.amaclar(D.sec, L()), T = u.sum(am, (x) => x.s), b = am.slice(0, 7), g = am.slice(7), gs = u.sum(g, (x) => x.s); return yatay({ serit: K.serit(), ad: 'Kullanım amacı', uzunAd: 1, alt: 'Botaş alışındaki payı', birim: brm('Sm3'), sat: b.map((x) => ({ ad: x.ad, v: x.s, yazi: mn(x.s), pay: yz((x.s / T) * 100), git: 'kullanim' })).concat(gs ? [{ ad: `Diğer ${g.length}`, v: gs, yazi: mn(gs), pay: yz((gs / T) * 100), git: 'kullanim' }] : []) }); } };
    const l = [gidis(ab, 8), paylar, brl.length > 1 && gidis('t', al ? 6 : 12), al && lng, sirket, sa && yilK, sa && yillar, al && amac, { id: 'fiyat', k: al ? 4 : 6, min: 3, ad: 'Botaş Birim Fiyatı', html: fiyatGr }, { id: 'tufe', k: al ? 4 : 6, min: 3, ad: 'TÜFE', html: tufeGr }];
    if (brl.length < 2 && al) lng.k = 12;
    ciz(kap, (satisYok() ? '' : K.seg('rap', [['iki', 'Alış ve Satış'], ['alis', 'Alış'], ['satis', 'Satış']], rap, 'Gösterilen')) + K.sirketSec() + kdvDug() + birimSec(), [
      ustBol(kutuYeri('gorsel', l.filter(Boolean))),
      N.bolum('Hazır raporlar', '', altDug([dg('Yönetici özeti, 1 sayfa', 'data-ygit="ozet"', 'belge'), sayfaDug('Rapor ve sunum', 'rapor', null, 'sunum'), dg('Trend penceresi', 'data-yeski="trend"', 'trend'), sayfaDug('Fiyat ve miktar etkisi', 'analiz', null, 'cubuk')]), '', 'hazir')], () => sirketModel(rap));
  }
  GT.sayfalar.raporlar = sayfa(raporlar);
})();
