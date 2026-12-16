/* Ödemeler: özetler (ödeme, Sm3, LNG/CNG, Botaş + LNG/CNG TL; v29'dan beri bordo), kısa trend;
   ayrıntı: Botaş (dönem faturası + fiyat farkı, %70 / %30 taksit) ve LNG/CNG tedarikçi ödemeleri; toplu ödendi işaretleme;
   v29: şirket / tedarikçi ayrıntı pencereleri, fiyat farkı ödemeleri kutusu, sağda hızlı bilgi, düzen kilidi */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;

  function durumYaz(ay, anahtar, odendi, tarih) {
    const d = GT.store.donem(ay, true);
    if (odendi) d.odeme[anahtar] = Object.assign({}, d.odeme[anahtar] || {}, { odendi: true, tarih: tarih || u.isoTarih(new Date()) });
    else delete d.odeme[anahtar];
  }
  function hucre(ay, anahtar, tutar, kilit) {
    const dr = GT.h.odemeDurum(ay, anahtar);
    const bos = Math.abs(tutar) < 0.005;
    return `<td class="sag ${dr && dr.odendi ? 'odendi' : ''}" data-v="${tutar}"><label class="odeme-isaret">
      <span>${u.tl(tutar)}${dr && dr.odendi ? `<span class="tarih">✔ ${u.tarih(dr.tarih)}</span>` : ''}</span>
      ${bos ? '<span style="width:17px"></span>' : `<input type="checkbox" data-k="${u.esc(anahtar)}" ${dr && dr.odendi ? 'checked' : ''} ${kilit ? 'disabled title="Kilitli ay"' : ''}>`}</label></td>`;
  }

  function botasTablo(ay, kilit) {
    const h = GT.h, ob = h.odemeBotas(ay), tk = ob.taksitler;
    const cokGrup = ob.gruplar.length > 1;
    let html = `<table class="grid ro"><thead><tr>
      <th class="sabit" rowspan="2">Dağıtım şirketi${u.tel() ? '<br><small class="mn-et">tutarlar mn TL</small>' : ''}</th><th colspan="${1 + tk.length}" class="orta">Dönem faturası</th>
      <th colspan="3" class="orta">Fiyat farkı (revize)</th><th colspan="${1 + tk.length}" class="orta vurgu-th">Ödenecek (dönem + fiyat farkı)</th></tr><tr>
      <th class="sag">Ödenecek toplam</th>${tk.map((t) => `<th class="sag">%${Math.round(t.oran * 100)} ödeme</th>`).join('')}
      <th class="sag">Botaş fiyat farkı (+)</th><th class="sag">Enerya fiyat farkı (−)</th><th class="sag">Net fiyat farkı</th>
      <th class="sag vurgu-th">Ödenecek toplam</th>${tk.map((t, i) => `<th class="sag vurgu-th">${u.esc(t.ad)} · %${Math.round(t.oran * 100)}<br>${u.tarih(t.tarih)} ${kilit ? '' : `<label title="Bu taksitte tümünü işaretle / kaldır" class="hepsi-et">☑<input type="checkbox" class="hepsi" data-i="${i}" hidden></label>`}</th>`).join('')}
      </tr></thead><tbody>`;
    const td = (v, sinif) => `<td class="sag ${sinif || ''} ${v < -0.0049 ? 'neg' : ''}" data-v="${v}">${u.tl(v)}</td>`;
    const satir = (s) => `<tr class="renk-satir" style="--renk:${u.sirketRenk(s.sirket)}"><td class="sabit tik" data-detay="botas" data-ad="${u.esc(s.sirket)}" tabindex="0" role="button" title="${u.esc(s.sirket)}: yalnız bu şirketin ayrıntısı">${u.esc(s.sirket)}</td>${td(s.B)}${s.Btk.map((v) => td(v)).join('')}
      ${td(s.E)}${td(s.F)}${td(s.G)}<td class="sag" data-v="${s.J}"><b>${u.tl(s.J)}</b></td>
      ${s.Jtk.map((v, i) => hucre(ay, h.odemeAnahtar('botas', s.sirket, i), v, kilit)).join('')}</tr>`;
    const top = (ad, t, sinif) => `<tr class="${sinif}"><td class="sabit">${u.esc(ad)}</td>${td(t.B)}${t.Btk.map((v) => td(v)).join('')}
      ${td(t.E)}${td(t.F)}${td(t.G)}${td(t.J)}${t.Jtk.map((v) => td(v)).join('')}</tr>`;
    for (const g of ob.gruplar) {
      html += g.satirlar.map(satir).join('');
      if (cokGrup) html += top(GT.ozet.grupAdi(g) + ' toplamı', g.toplam, 'ara-toplam');
    }
    html += '</tbody><tfoot>' + top('Genel toplam', ob.toplam, '') + '</tfoot></table>';
    return GT.grid.sar(html, 'uzun');
  }
  /** v31 (kullanıcı istedi): LNG / CNG'de fiyat farkı sütunu varsayılan değil; açıkken (özet kutusunun "⚙ Sütunlar"ı ya da bu
      tablonun "＋ Fiyat farkı" düğmesi, ikisi aynı ayar) görünür. Ödenecek tutar her durumda dönem + fiyat farkıdır */
  const cngFF = () => GT.ozet.secili('cng').includes('revize');
  function cngTablo(ay, kilit) {
    const h = GT.h, oc = h.odemeCng(ay), ff = cngFF();
    let html = `<table class="grid ro"><thead><tr><th class="sabit">LNG / CNG tedarikçisi${u.tel() ? '<br><small class="mn-et">tutarlar mn TL</small>' : ''}</th><th>Cari kod</th><th class="sag">Sm3</th><th class="sag">Dönem faturası (KDV dahil)</th>${ff ? '<th class="sag">Fiyat farkı (KDV dahil)</th>' : ''}<th class="sag vurgu-th">Ödenecek tutar</th></tr></thead><tbody>`;
    for (const s of oc.satirlar) html += `<tr><td class="sabit tik" data-detay="cng" data-ad="${u.esc(s.ted)}" tabindex="0" role="button" title="${u.esc(s.ted)}: yalnız bu tedarikçinin ayrıntısı">${u.esc(s.ted)}</td><td>${u.esc(s.cari)}</td><td class="sag" data-v="${s.sm3}">${u.fmt0(s.sm3)}</td><td class="sag" data-v="${s.donem}">${u.tl(s.donem)}</td>${ff ? `<td class="sag ${u.sinifSayi(s.revize)}" data-v="${s.revize}">${u.tl(s.revize)}</td>` : ''}${hucre(ay, h.odemeAnahtar('cng', s.ted, 0), s.toplam, kilit)}</tr>`;
    if (!oc.satirlar.length) html += `<tr><td colspan="${ff ? 6 : 5}" class="bos">Bu ay LNG/CNG alışı yok</td></tr>`;
    html += `</tbody><tfoot><tr><td class="sabit">Toplam</td><td></td><td class="sag">${u.fmt0(u.sum(oc.satirlar, (s) => s.sm3))}</td><td class="sag">${u.tl(oc.toplam.donem)}</td>${ff ? `<td class="sag">${u.tl(oc.toplam.revize)}</td>` : ''}<td class="sag">${u.tl(oc.toplam.toplam)}</td></tr></tfoot></table>`;
    return GT.grid.sar(html, 'uzun');
  }

  async function topluIsaretle(ay, yenile) {
    const h = GT.h, app = GT.app, ob = h.odemeBotas(ay), oc = h.odemeCng(ay);
    if (!app.kilitKontrol(ay, true)) return;
    const kalemler = ob.taksitler.map((t, i) => ({ id: 'b' + i, yazi: `Botaş ${t.ad} (%${Math.round(t.oran * 100)}) – vade ${u.tarih(t.tarih)} – ${u.fmt(ob.toplam.Jtk[i])} TL`, tarih: u.isoTarih(t.tarih) }));
    kalemler.push({ id: 'c', yazi: `LNG / CNG tedarikçileri – ${u.fmt(oc.toplam.toplam)} TL` });
    const revize = h.revizeTum().filter((x) => x.rec.mDonem === ay);
    const revAcik = revize.filter((x) => !app.durumKilitli(x.ay));
    if (revize.length) kalemler.push({ id: 'r', yazi: `Revize kayıtları (${revAcik.length} kayıt, ödeme durumu)${revAcik.length < revize.length ? ` · ${revize.length - revAcik.length} kayıt kilitli ayda olduğu için atlanır` : ''}` });
    const ic = u.el(`<div>
      <p>Seçtiğiniz kalemlerdeki <b>tüm şirket/tedarikçi satırları</b> tek seferde işaretlenir (toplu yatırma).</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin:10px 0">${kalemler.map((k) => `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="k" value="${k.id}"> ${u.esc(k.yazi)}</label>`).join('')}</div>
      <div class="form"><label>Ödeme tarihi<input type="date" name="tarih" value="${u.isoTarih(new Date())}"></label>
      <label>İşlem<select name="islem"><option value="1">Ödendi olarak işaretle</option><option value="0">İşareti kaldır (ödenmedi)</option></select></label></div></div>`);
    const r = await u.modal({ baslik: 'Toplu ödeme işaretleme', icerik: ic, butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Uygula', tip: 'ana', deger: (c) => ({ k: u.$$('[name=k]:checked', c).map((x) => x.value), tarih: c.querySelector('[name=tarih]').value, odendi: c.querySelector('[name=islem]').value === '1' }) }] });
    if (!r || !r.k.length) return;
    let say = 0;
    for (const k of r.k) {
      if (k[0] === 'b') { const i = +k.slice(1); for (const s of ob.satirlar) if (Math.abs(s.Jtk[i]) > 0.005) { durumYaz(ay, h.odemeAnahtar('botas', s.sirket, i), r.odendi, r.tarih); say++; } }
      else if (k === 'c') { for (const s of oc.satirlar) if (Math.abs(s.toplam) > 0.005) { durumYaz(ay, h.odemeAnahtar('cng', s.ted, 0), r.odendi, r.tarih); say++; } }
      else if (k === 'r') {
        const aylar = new Set();
        for (const x of revAcik) { x.rec.odeme = r.odendi ? 'Ödendi' : 'Ödenmedi'; aylar.add(x.ay); say++; }
        aylar.forEach((a) => { if (a !== ay) GT.store.donemDegisti(a); });
      }
    }
    GT.store.donemDegisti(ay);
    u.toast(`${say} satır ${r.odendi ? 'ödendi olarak işaretlendi' : 'ödenmedi yapıldı'}`, 'ok');
    yenile();
  }

  function excel(ay) {
    const h = GT.h, ob = h.odemeBotas(ay), oc = h.odemeCng(ay), tk = ob.taksitler;
    const dr = (k) => { const x = h.odemeDurum(ay, k); return x && x.odendi ? 'Ödendi ' + u.tarih(x.tarih) : ''; };
    const sut = [{ b: 'Dağıtım Şirketi', k: 'sirket', w: 18 }, { b: 'Dönem Ft Ödenecek', k: 'B', tip: 'num' }]
      .concat(tk.map((t, i) => ({ b: `Dönem %${Math.round(t.oran * 100)}`, f: (r) => r.Btk[i], tip: 'num' })))
      .concat([{ b: 'Botaş Fiyat Farkı', k: 'E', tip: 'num' }, { b: 'Enerya Fiyat Farkı', k: 'F', tip: 'num' }, { b: 'Net Fiyat Farkı', k: 'G', tip: 'num' }, { b: 'Ödenecek Toplam', k: 'J', tip: 'num' }])
      .concat(tk.flatMap((t, i) => [{ b: `${t.ad} ${u.tarih(t.tarih)}`, f: (r) => r.Jtk[i], tip: 'num' }, { b: `${t.ad} durum`, f: (r) => dr(h.odemeAnahtar('botas', r.sirket, i)), w: 18 }]));
    const s1 = GT.xlsx.tablo('Botaş Ödemeleri', sut, ob.satirlar, { toplam: true, ust: [[`Botaş ödemeleri – ${u.ayAd(ay)} alışları`]] });
    const s2 = GT.xlsx.tablo('LNG-CNG Ödemeleri', [
      { b: 'Tedarikçi', k: 'ted', w: 18 }, { b: 'Cari', k: 'cari' }, { b: 'Sm3', k: 'sm3', tip: 'num' }, { b: 'Dönem Ft', k: 'donem', tip: 'num' }, { b: 'Fiyat Farkı', k: 'revize', tip: 'num' }, { b: 'Ödenecek Tutar', k: 'toplam', tip: 'num' }, { b: 'Durum', f: (r) => dr(h.odemeAnahtar('cng', r.ted, 0)), w: 18 },
    ], oc.satirlar, { toplam: true, ust: [[`LNG / CNG ödemeleri – ${u.ayAd(ay)} alışları`]] });
    GT.xlsx.indir(`Odemeler_${ay}`, [s1, s2]);
  }

  /** Paylaş (v27): ana sayfadaki gibi Tablo / Resim / WhatsApp. Botaş: şirket bazında ödenecek ve taksitler, ödeme durumu */
  const ODEME_SAYFA = { ad: 'od', sira: (ad) => /^od/.test(ad), sk: (k) => /^od-/.test(k) };
  function botasModel(ay) {
    const h = GT.h, ob = h.odemeBotas(ay), tk = ob.taksitler;
    const durum = (s) => { const n = tk.filter((t, i) => Math.abs(s.Jtk[i]) < 0.005 || (h.odemeDurum(ay, h.odemeAnahtar('botas', s.sirket, i)) || {}).odendi).length; return n === tk.length ? '✔ Ödendi' : n ? `${n}/${tk.length} ödendi` : 'Bekliyor'; };
    const hucreler = (ad, x, nokta) => [nokta ? { y: ad, nokta } : ad, u.fmt(x.B), u.fmt(x.G), { y: u.fmt(x.J), kalin: true }].concat(x.Jtk.map((v) => u.fmt(v)));
    const satirlar = [];
    for (const g of ob.gruplar) {
      for (const s of g.satirlar) satirlar.push({ h: hucreler(s.sirket, s, u.sirketRenk(s.sirket)).concat([durum(s)]) });
      if (ob.gruplar.length > 1) satirlar.push({ tip: 'grup', h: hucreler(GT.ozet.grupAdi(g) + ' toplamı', g.toplam).concat(['']) });
    }
    satirlar.push({ tip: 'toplam', h: hucreler('Genel toplam', ob.toplam).concat(['']) });
    return { ust: GT.ozet.baslik(), baslik: 'Botaş ödemeleri', alt: `${u.ayAd(ay)} alışları · TL, KDV dahil`,
      bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: 'Dönem faturası' }, { ad: 'Net fiyat farkı' }, { ad: 'Ödenecek' }].concat(tk.map((t) => ({ ad: `${u.tarih(t.tarih)} · %${Math.round(t.oran * 100)}` })), [{ ad: 'Durum' }]), satirlar }],
      not: 'Ödenecek = dönem faturası + net fiyat farkı.', dosya: `botas-odemeleri-${ay}` };
  }
  function cngModel(ay) {
    const h = GT.h, oc = h.odemeCng(ay);
    const ff = cngFF(), f = (v) => (ff ? [u.fmt(v)] : []);
    const satirlar = oc.satirlar.map((s) => { const d = h.odemeDurum(ay, h.odemeAnahtar('cng', s.ted, 0)); return { h: [s.ted, u.fmt0(s.sm3), u.fmt(s.donem)].concat(f(s.revize), [{ y: u.fmt(s.toplam), kalin: true }, d && d.odendi ? `✔ ${u.tarih(d.tarih)}` : Math.abs(s.toplam) < 0.005 ? '' : 'Bekliyor']) }; });
    satirlar.push({ tip: 'toplam', h: ['Toplam', u.fmt0(u.sum(oc.satirlar, (s) => s.sm3)), u.fmt(oc.toplam.donem)].concat(f(oc.toplam.revize), [u.fmt(oc.toplam.toplam), '']) });
    return { ust: GT.ozet.baslik(), baslik: 'LNG / CNG ödemeleri', alt: `${u.ayAd(ay)} alışları · TL, KDV dahil${ff ? '' : ' · ödenecek = dönem faturası + fiyat farkı'}`,
      bolumler: [{ kolonlar: [{ ad: 'Tedarikçi' }, { ad: 'Sm3' }, { ad: 'Dönem faturası' }].concat(ff ? [{ ad: 'Fiyat farkı' }] : [], [{ ad: 'Ödenecek' }, { ad: 'Durum' }]), satirlar }], dosya: `lng-cng-odemeleri-${ay}` };
  }

  GT.odemeModel = { botas: botasModel, cng: cngModel };

  // =====================================================================
  //  v29 (kullanıcı istedi): Botaş ve LNG / CNG kutularında bir şirkete (ile) ya da tedarikçiye tıklanınca yalnız onun ayrıntı
  //  penceresi açılır: kutunun bilgisi o şirket / tedarikçi bazında (ödeme, taksitler, kırılım, son 12 ay); Paylaş ana sayfadaki gibi
  // =====================================================================
  const tl2 = (v) => (typeof v === 'number' && isFinite(v) ? u.fmt(v) : '–');
  const sm0 = (v) => (typeof v === 'number' && isFinite(v) ? u.fmt0(v) : '–');
  const f4 = (v) => (typeof v === 'number' && isFinite(v) ? u.fmt(v, 4) : '–');
  const neg = (v) => (typeof v === 'number' && v < -0.0049 ? ' class="neg"' : '');
  const yuzdeT = (t) => `%${Math.round(t.oran * 100)}`;
  /** Son 12 veri ayı (seçili ay dahil, en yeni başta) */
  const sonAylar = (ay, n = 12) => GT.store.veriAylari().filter((a) => a <= ay).slice(-n).reverse();
  const dgHucre = (v, o) => { if (!(typeof v === 'number') || !(typeof o === 'number') || !o) return '<td class="soluk">–</td>'; const f = v / o - 1; return `<td class="${f > 0 ? 'artis' : f < 0 ? 'azalis' : ''}">${f > 0 ? '▲' : f < 0 ? '▼' : ''} ${u.fmtYuzde(Math.abs(f), 1)}</td>`; };
  const dgModel = (v, o) => (typeof v === 'number' && typeof o === 'number' && o ? GT.paylas.degisim(v, o, 1) : {});
  const bolumBas = (b, alt) => `<h4 class="pn-olay">${u.esc(b)}${alt ? `<small>${alt}</small>` : ''}</h4>`;
  const durumYazi = (ay, anahtar, tutar) => { const d = GT.h.odemeDurum(ay, anahtar); return Math.abs(tutar) < 0.005 ? '—' : d && d.odendi ? `✔ ${u.tarih(d.tarih)}` : 'Bekliyor'; };

  /** Botaş · bir dağıtım şirketi (il): ödeme ve taksitler, dönem faturasının kademe kırılımı, fiyat farkı, son 12 ay */
  function botasSirketPencere(ay, sirket) {
    const KD = GT.kutuDuzen, h = GT.h;
    return KD.pencere({
      id: 'od-sirket', baslik: `${sirket} · Botaş ödemesi`, birimVar: false, vars: { b: 'hepsi' },
      birim: () => u.birimRozet('tl', 'KDV dahil', true),
      git: { yazi: 'Botaş alışları →', f: () => GT.app.git('botas') },
      ciz(D) {
        const ob = h.odemeBotas(ay), tk = ob.taksitler;
        const s = ob.satirlar.find((x) => x.sirket === sirket) || { B: 0, E: 0, F: 0, G: 0, J: 0, Btk: tk.map(() => 0), Jtk: tk.map(() => 0) };
        const dn = h.botasDonem(ay, sirket), rv = h.botasRevize(ay, sirket);
        if (!['hepsi', 'odeme', 'kademe', 'ff', 'aylar'].includes(D.b)) D.b = 'hepsi';
        if (D.b === 'ff' && !rv.satirlar.length) D.b = 'hepsi';
        const gor = (b) => D.b === 'hepsi' || D.b === b;
        const gruplar = [{ ad: 'Göster', anahtar: 'b', l: [{ v: 'hepsi', y: 'Hepsi' }, { v: 'odeme', y: 'Ödeme ve taksitler' }, { v: 'kademe', y: 'Dönem faturası (kullanım amacı)' }, { v: 'ff', y: 'Fiyat farkı', kapali: !rv.satirlar.length, ipucu: rv.satirlar.length ? 'Önceki ayın düzeltmesi (revize)' : 'Bu ay fiyat farkı yok' }, { v: 'aylar', y: 'Son 12 ay' }] }];
        let html = '';
        const bolumler = [];
        // 1) ödeme ve taksitler
        if (gor('odeme')) {
          const ffTk = tk.map((t, i) => s.Jtk[i] - s.Btk[i]);
          const R = [
            { ad: 'Dönem faturası', t: s.B, tk: s.Btk },
            { ad: 'Botaş fiyat farkı (+)', t: s.E, tk: null, alt: true },
            { ad: 'Enerya fiyat farkı (−)', t: s.F, tk: null, alt: true },
            { ad: 'Net fiyat farkı', t: s.G, tk: ffTk },
            { ad: 'Ödenecek', t: s.J, tk: s.Jtk, top: true },
          ];
          const durum = tk.map((t, i) => durumYazi(ay, h.odemeAnahtar('botas', sirket, i), s.Jtk[i]));
          const bas = `<th>Kalem</th><th>Toplam</th>${tk.map((t) => `<th>${u.esc(u.tarih(t.tarih))} · ${yuzdeT(t)}<small>${u.esc(t.ad)}</small></th>`).join('')}`;
          const govde = R.map((r) => `<tr class="${r.top ? 'genel' : r.alt ? 'alt-satir' : ''}"><th>${u.esc(r.ad)}</th><td${neg(r.t)}>${tl2(r.t)}</td>${tk.map((t, i) => (r.tk ? `<td${neg(r.tk[i])}>${tl2(r.tk[i])}</td>` : '<td></td>')).join('')}</tr>`).join('')
            + `<tr class="od-durum"><th>Ödeme durumu</th><td></td>${durum.map((x) => `<td class="${/^✔/.test(x) ? 'odendi' : ''}">${u.esc(x)}</td>`).join('')}</tr>`;
          html += bolumBas('Ödeme ve taksitler', `${u.ayAd(ay)} alışları · ödenecek = dönem faturası + net fiyat farkı`) + KD.tabloHtml(bas, govde, 'od-dt');
          bolumler.push({ baslik: 'Ödeme ve taksitler', kolonlar: [{ ad: 'Kalem' }, { ad: 'Toplam' }].concat(tk.map((t) => ({ ad: `${u.tarih(t.tarih)} ${yuzdeT(t)}` }))),
            satirlar: R.map((r) => ({ tip: r.top ? 'toplam' : r.alt ? 'alt' : '', h: [r.ad, tl2(r.t)].concat(tk.map((t, i) => (r.tk ? tl2(r.tk[i]) : ''))) })).concat([{ h: ['Ödeme durumu', ''].concat(durum) }]) });
        }
        // 2) dönem faturası: kademe kırılımı
        if (gor('kademe')) {
          const L = dn.satirlar.filter((x) => Math.abs(x.sm3) > 0.5 || Math.abs(x.matrah) > 0.005);
          const bas = '<th>Kullanım amacı</th><th class="sol">Tip</th><th>Sm3</th><th>Birim fiyat<small>TL/Sm3 · KDV hariç</small></th><th>Matrah<small>KDV hariç</small></th><th>Tutar<small>KDV dahil</small></th>';
          const govde = L.length ? L.map((x) => `<tr><th>${u.esc(u.amac(x.kat).ad)}</th><td class="sol">${u.esc(x.tip || '')}</td><td>${sm0(x.sm3)}</td><td>${x.sm3 ? f4(x.matrah / x.sm3) : '–'}</td><td${neg(x.matrah)}>${tl2(x.matrah)}</td><td${neg(x.kdvli)}>${tl2(x.kdvli)}</td></tr>`).join('') : '<tr><td colspan="6" class="bos">Bu ay dönem faturası yok</td></tr>';
          const ayak = `<tr class="genel"><th>Toplam</th><td></td><td>${sm0(dn.sm3)}</td><td>${dn.sm3 ? f4((dn.matrah - u.sum(dn.satirlar.filter((x) => x.tip === 'Taşıma'), (x) => x.matrah)) / dn.sm3) : '–'}</td><td>${tl2(dn.matrah)}</td><td>${tl2(dn.kdvli)}</td></tr>`;
          html += bolumBas('Dönem faturası · kullanım amacına göre', 'Sm3 toplamı ve ortalama fiyat taşıma hariç') + KD.tabloHtml(bas, govde, 'od-dt', ayak);
          bolumler.push({ baslik: 'Dönem faturası · kullanım amacına göre', kolonlar: [{ ad: 'Kullanım amacı' }, { ad: 'Tip', sol: true }, { ad: 'Sm3' }, { ad: 'Birim fiyat (TL/Sm3)' }, { ad: 'Matrah' }, { ad: 'KDV dahil' }],
            satirlar: L.map((x) => ({ h: [u.amac(x.kat).ad, x.tip || '', sm0(x.sm3), x.sm3 ? f4(x.matrah / x.sm3) : '–', tl2(x.matrah), tl2(x.kdvli)] })).concat([{ tip: 'toplam', h: ['Toplam', '', sm0(dn.sm3), '', tl2(dn.matrah), tl2(dn.kdvli)] }]) });
        }
        // 3) fiyat farkı (revize): önceki ayın fiyatıyla düzeltilen Sm3
        if (gor('ff') && rv.satirlar.length) {
          const bas = `<th>Kullanım amacı</th><th>Sm3 düzeltme</th><th>Fiyat<small>${u.esc(u.ayAd(rv.fiyatAy))} · TL/Sm3</small></th><th>Matrah</th><th>Tutar<small>KDV dahil</small></th>`;
          const govde = rv.satirlar.map((x) => `<tr><th>${u.esc(u.amac(x.kat).ad)}</th><td${neg(x.s)}>${sm0(x.s)}</td><td>${f4(x.fiyat)}</td><td${neg(x.matrah)}>${tl2(x.matrah)}</td><td${neg(x.kdvli)}>${tl2(x.kdvli)}</td></tr>`).join('');
          const ayak = `<tr class="alt-satir"><th>Botaş fiyat farkı (+)</th><td></td><td></td><td></td><td>${tl2(rv.pos)}</td></tr><tr class="alt-satir"><th>Enerya fiyat farkı (−)</th><td></td><td></td><td></td><td${neg(rv.neg)}>${tl2(rv.neg)}</td></tr><tr class="genel"><th>Net fiyat farkı</th><td>${sm0(rv.sm3)}</td><td></td><td>${tl2(rv.matrah)}</td><td${neg(rv.net)}>${tl2(rv.net)}</td></tr>`;
          html += bolumBas('Fiyat farkı (revize)', `önceki ay (${u.ayAd(rv.fiyatAy)}) fiyatıyla düzeltilen Sm3; artı Botaş'a, eksi Enerya'ya`) + KD.tabloHtml(bas, govde, 'od-dt', ayak);
          bolumler.push({ baslik: 'Fiyat farkı (revize)', kolonlar: [{ ad: 'Kullanım amacı' }, { ad: 'Sm3 düzeltme' }, { ad: 'Fiyat (TL/Sm3)' }, { ad: 'Matrah' }, { ad: 'KDV dahil' }],
            satirlar: rv.satirlar.map((x) => ({ h: [u.amac(x.kat).ad, sm0(x.s), f4(x.fiyat), tl2(x.matrah), tl2(x.kdvli)] })).concat([{ tip: 'alt', h: ['Botaş fiyat farkı (+)', '', '', '', tl2(rv.pos)] }, { tip: 'alt', h: ['Enerya fiyat farkı (−)', '', '', '', tl2(rv.neg)] }, { tip: 'toplam', h: ['Net fiyat farkı', sm0(rv.sm3), '', tl2(rv.matrah), tl2(rv.net)] }]) });
        }
        // 4) son 12 ay
        if (gor('aylar')) {
          const l = sonAylar(ay), v = (a) => h.odemeBotas(a).satirlar.find((x) => x.sirket === sirket) || null;
          const bas = '<th>Ay</th><th>Sm3</th><th>Dönem faturası</th><th>Net fiyat farkı</th><th>Ödenecek</th><th>Önceki aya göre</th>';
          const govde = l.map((a, i) => { const x = v(a), o = l[i + 1] ? v(l[i + 1]) : null; return `<tr class="${a === ay ? 'secili' : ''}"><th>${u.esc(u.ayAd(a))}</th><td>${sm0(h.botasDonem(a, sirket).sm3)}</td><td>${tl2(x && x.B)}</td><td${neg(x && x.G)}>${tl2(x && x.G)}</td><td><b>${tl2(x && x.J)}</b></td>${dgHucre(x && x.J, o && o.J)}</tr>`; }).join('');
          html += bolumBas('Son 12 ay', 'Botaş ödemesi · alış ayına göre') + KD.tabloHtml(bas, govde, 'od-dt');
          bolumler.push({ baslik: 'Son 12 ay', kolonlar: [{ ad: 'Ay' }, { ad: 'Sm3' }, { ad: 'Dönem faturası' }, { ad: 'Net fiyat farkı' }, { ad: 'Ödenecek' }],
            satirlar: l.map((a, i) => { const x = v(a), o = l[i + 1] ? v(l[i + 1]) : null; return { tip: a === ay ? 'vurgu' : '', h: [u.ayAd(a), sm0(h.botasDonem(a, sirket).sm3), tl2(x && x.B), tl2(x && x.G), Object.assign({ y: tl2(x && x.J) }, dgModel(x && x.J, o && o.J))] }; }) });
        }
        return {
          gruplar,
          aciklama: `<b>${u.esc(sirket)}</b> · ${u.esc(u.ayAd(ay))} alışları · ödenecek <b>${tl2(s.J)} TL</b> · ${tk.map((t, i) => `${u.esc(u.tarih(t.tarih))} ${yuzdeT(t)}: ${tl2(s.Jtk[i])}`).join(' · ')}`,
          icerik: `<div class="od-detay">${html}</div>`,
          not: 'Tutarlar TL, KDV dahil (birim fiyat ve matrah KDV hariç). Ödeme durumu Ödemeler sayfasındaki kutucuklardan işaretlenir.',
          model: () => ({ ust: GT.ozet.baslik(), baslik: `${sirket} · Botaş ödemesi`, alt: `${u.ayAd(ay)} alışları · TL, KDV dahil`, bolumler, dosya: `botas-${sirket}-${ay}` }),
        };
      },
    });
  }

  /** LNG / CNG · bir tedarikçi: ödeme, il → lokasyon kırılımı (Sm3, hizmet bedeli, dönem, fiyat farkı), son 12 ay */
  function cngLokasyonlar(ay, ted) {
    const m = new Map();
    for (const r of GT.h.cngAy(ay)) {
      if ((r.lok.ted || (r.row.lok || '').split('|')[1]) !== ted) continue;
      const id = r.row.lok;
      const x = m.get(id) || { il: r.lok.sirket || '(il yok)', ad: r.lok.lokasyon || id, sm3: 0, donem: 0, rev: 0, revSm3: 0, hz: null };
      if (r.revize) { x.rev += r.V; x.revSm3 += r.T; } else { x.sm3 += r.T; x.donem += r.V; x.hz = r.hizmet; }
      m.set(id, x);
    }
    return Array.from(m.values());
  }
  function cngTedPencere(ay, ted) {
    const KD = GT.kutuDuzen, h = GT.h;
    const yapi = h.odemeBotas(ay).satirlar.map((x) => x.sirket);
    const ilSira = (a, b) => { const ia = yapi.indexOf(a), ib = yapi.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || u.karsilastir(a, b); };
    return KD.pencere({
      id: 'od-ted', baslik: `${ted} · LNG / CNG ödemesi`, birimVar: false, vars: { b: 'hepsi' },
      birim: () => u.birimRozet('tl', 'KDV dahil', true),
      git: { yazi: 'LNG / CNG alışları →', f: () => GT.app.git('cng') },
      ciz(D) {
        const oc = h.odemeCng(ay), s = oc.satirlar.find((x) => x.ted === ted) || { donem: 0, revize: 0, toplam: 0, sm3: 0, hizmet: 0 };
        if (!['hepsi', 'lok', 'aylar'].includes(D.b)) D.b = 'hepsi';
        const gor = (b) => D.b === 'hepsi' || D.b === b;
        const gruplar = [{ ad: 'Göster', anahtar: 'b', l: [{ v: 'hepsi', y: 'Hepsi' }, { v: 'lok', y: 'İl → lokasyon' }, { v: 'aylar', y: 'Son 12 ay' }] }];
        const durum = durumYazi(ay, h.odemeAnahtar('cng', ted, 0), s.toplam);
        let html = `<div class="od-cipler"><span class="od-cip vurgu"><small>Ödenecek</small><b>${tl2(s.toplam)}</b></span><span class="od-cip"><small>Dönem faturası</small><b>${tl2(s.donem)}</b></span><span class="od-cip"><small>Fiyat farkı</small><b${neg(s.revize)}>${tl2(s.revize)}</b></span><span class="od-cip"><small>Alış · Sm3</small><b>${sm0(s.sm3)}</b></span><span class="od-cip"><small>Ödeme durumu</small><b>${u.esc(durum)}</b></span></div>`;
        const bolumler = [{ baslik: 'Özet', kolonlar: [{ ad: 'Kalem' }, { ad: 'Tutar' }], satirlar: [{ tip: 'toplam', h: ['Ödenecek', tl2(s.toplam)] }, { h: ['Dönem faturası', tl2(s.donem)] }, { h: ['Fiyat farkı', tl2(s.revize)] }, { h: ['Alış (Sm3)', sm0(s.sm3)] }, { h: ['Ödeme durumu', durum] }] }];
        if (gor('lok')) {
          const L = cngLokasyonlar(ay, ted);
          const iller = Array.from(new Set(L.map((x) => x.il))).sort(ilSira);
          const top = (l) => ({ sm3: u.sum(l, (x) => x.sm3), donem: u.sum(l, (x) => x.donem), rev: u.sum(l, (x) => x.rev) });
          const bas = '<th>İl → lokasyon</th><th>Sm3</th><th>Hizmet bedeli<small>TL/Sm3 · KDV hariç</small></th><th>Dönem faturası</th><th>Fiyat farkı</th><th>Ödenecek</th>';
          let govde = '';
          const ms = [];
          for (const il of iller) {
            const li = L.filter((x) => x.il === il).sort((a, b) => b.sm3 - a.sm3 || u.karsilastir(a.ad, b.ad)), t = top(li);
            govde += `<tr class="grup-satir"><th><i class="renk-nokta" style="--renk:${u.sirketRenk(il)}"></i>${u.esc(il)}<small>${li.length} lokasyon</small></th><td>${sm0(t.sm3)}</td><td></td><td>${tl2(t.donem)}</td><td${neg(t.rev)}>${tl2(t.rev)}</td><td>${tl2(t.donem + t.rev)}</td></tr>`;
            ms.push({ tip: 'grup', h: [{ y: il, nokta: u.sirketRenk(il) }, sm0(t.sm3), '', tl2(t.donem), tl2(t.rev), tl2(t.donem + t.rev)] });
            for (const x of li) {
              govde += `<tr class="alt-satir"><th>${u.esc(x.ad)}</th><td>${sm0(x.sm3)}</td><td>${f4(x.hz)}</td><td>${tl2(x.donem)}</td><td${neg(x.rev)}>${tl2(x.rev)}</td><td>${tl2(x.donem + x.rev)}</td></tr>`;
              ms.push({ tip: 'alt', h: [x.ad, sm0(x.sm3), f4(x.hz), tl2(x.donem), tl2(x.rev), tl2(x.donem + x.rev)] });
            }
          }
          const T = top(L);
          const ayak = `<tr class="genel"><th>Toplam</th><td>${sm0(T.sm3)}</td><td></td><td>${tl2(T.donem)}</td><td${neg(T.rev)}>${tl2(T.rev)}</td><td>${tl2(T.donem + T.rev)}</td></tr>`;
          html += bolumBas('İl → lokasyon', `${iller.length} il · ${L.length} lokasyon · tutarlar KDV dahil`) + (L.length ? KD.tabloHtml(bas, govde, 'od-dt', ayak) : '<div class="ku-bos">Bu ay alış yok</div>');
          ms.push({ tip: 'toplam', h: ['Toplam', sm0(T.sm3), '', tl2(T.donem), tl2(T.rev), tl2(T.donem + T.rev)] });
          bolumler.push({ baslik: 'İl → lokasyon', kolonlar: [{ ad: 'İl / lokasyon' }, { ad: 'Sm3' }, { ad: 'Hizmet bedeli' }, { ad: 'Dönem faturası' }, { ad: 'Fiyat farkı' }, { ad: 'Ödenecek' }], satirlar: ms });
        }
        if (gor('aylar')) {
          const l = sonAylar(ay), v = (a) => h.odemeCng(a).satirlar.find((x) => x.ted === ted) || null;
          const bas = '<th>Ay</th><th>Sm3</th><th>Dönem faturası</th><th>Fiyat farkı</th><th>Ödenecek</th><th>Önceki aya göre</th>';
          const govde = l.map((a, i) => { const x = v(a), o = l[i + 1] ? v(l[i + 1]) : null; return `<tr class="${a === ay ? 'secili' : ''}"><th>${u.esc(u.ayAd(a))}</th><td>${sm0(x && x.sm3)}</td><td>${tl2(x && x.donem)}</td><td${neg(x && x.revize)}>${tl2(x && x.revize)}</td><td><b>${tl2(x && x.toplam)}</b></td>${dgHucre(x && x.toplam, o && o.toplam)}</tr>`; }).join('');
          html += bolumBas('Son 12 ay', 'alış ayına göre') + KD.tabloHtml(bas, govde, 'od-dt');
          bolumler.push({ baslik: 'Son 12 ay', kolonlar: [{ ad: 'Ay' }, { ad: 'Sm3' }, { ad: 'Dönem faturası' }, { ad: 'Fiyat farkı' }, { ad: 'Ödenecek' }],
            satirlar: l.map((a, i) => { const x = v(a), o = l[i + 1] ? v(l[i + 1]) : null; return { tip: a === ay ? 'vurgu' : '', h: [u.ayAd(a), sm0(x && x.sm3), tl2(x && x.donem), tl2(x && x.revize), Object.assign({ y: tl2(x && x.toplam) }, dgModel(x && x.toplam, o && o.toplam))] }; }) });
        }
        return {
          gruplar,
          aciklama: `<b>${u.esc(ted)}</b> · ${u.esc(h.tedarikci(ted).gaz || 'LNG / CNG')} · ${u.esc(u.ayAd(ay))} alışları · ödenecek <b>${tl2(s.toplam)} TL</b>`,
          icerik: `<div class="od-detay">${html}</div>`,
          not: 'Tutarlar TL, KDV dahil; hizmet bedeli TL/Sm3, KDV hariç. Fiyat farkı: önceki ayın düzeltme (revize) satırları.',
          model: () => ({ ust: GT.ozet.baslik(), baslik: `${ted} · LNG / CNG ödemesi`, alt: `${u.ayAd(ay)} alışları · TL, KDV dahil`, bolumler, dosya: `lng-cng-${ted}-${ay}` }),
        };
      },
    });
  }
  /** Özet kutularından da açılır (ozet.js): tur 'odeme' | 'sm3' → şirket, 'cng' → tedarikçi */
  GT.odemeDetay = (tur, ay, ad) => (tur === 'cng' ? cngTedPencere(ay, ad) : botasSirketPencere(ay, ad));

  // =====================================================================
  //  v29 (kullanıcı istedi): Fiyat farkı ödemeleri kutusu — Botaş ve LNG / CNG fiyat farkı özeti; tıklanınca tedarikçi ve il
  //  bazında ayrıntı penceresi (Botaş: şirket → kademe; LNG / CNG: tedarikçi → il → lokasyon ya da il → tedarikçi → lokasyon)
  // =====================================================================
  /** LNG / CNG fiyat farkı satırları (revize): tedarikçi, il, lokasyon; Sm3 düzeltme, KDV hariç ve dahil tutar */
  function cngFfSatirlari(ay) {
    const m = new Map();
    for (const r of GT.h.cngAy(ay)) {
      if (!r.revize) continue;
      const ted = r.lok.ted || (r.row.lok || '').split('|')[1] || '', id = r.row.lok;
      const x = m.get(id) || { ted, il: r.lok.sirket || '(il yok)', ad: r.lok.lokasyon || id, sm3: 0, U: 0, V: 0, fiyatAy: r.fiyatAy };
      x.sm3 += r.T; x.U += r.U; x.V += r.V;
      m.set(id, x);
    }
    return Array.from(m.values()).filter((x) => Math.abs(x.V) > 0.005 || Math.abs(x.sm3) > 0.5);
  }
  function fiyatFarkiVerisi(ay) {
    const ob = GT.h.odemeBotas(ay), oc = GT.h.odemeCng(ay);
    const botas = ob.satirlar.filter((s) => Math.abs(s.E) > 0.005 || Math.abs(s.F) > 0.005);
    const cng = oc.satirlar.filter((s) => Math.abs(s.revize) > 0.005);
    const lok = cngFfSatirlari(ay);
    return { botas, cng, lok, bT: { E: ob.toplam.E, F: ob.toplam.F, G: ob.toplam.G }, cT: oc.toplam.revize };
  }
  function fiyatFarkiModel(ay) {
    const V = fiyatFarkiVerisi(ay);
    return {
      ust: GT.ozet.baslik(), baslik: 'Fiyat farkı ödemeleri', alt: `${u.ayAd(ay)} alışları · TL, KDV dahil · toplam ${tl2(V.bT.G + V.cT)}`,
      bolumler: [
        { baslik: 'Botaş fiyat farkı', kolonlar: [{ ad: 'Şirket' }, { ad: 'Botaş (+)' }, { ad: 'Enerya (−)' }, { ad: 'Net' }],
          satirlar: V.botas.map((s) => ({ h: [{ y: s.sirket, nokta: u.sirketRenk(s.sirket) }, tl2(s.E), tl2(s.F), { y: tl2(s.G), kalin: true }] })).concat([{ tip: 'toplam', h: ['Toplam', tl2(V.bT.E), tl2(V.bT.F), tl2(V.bT.G)] }]) },
        { baslik: 'LNG / CNG fiyat farkı', kolonlar: [{ ad: 'Tedarikçi' }, { ad: 'İl' }, { ad: 'Fiyat farkı' }],
          satirlar: V.cng.map((s) => ({ h: [s.ted, String(new Set(V.lok.filter((x) => x.ted === s.ted).map((x) => x.il)).size), { y: tl2(s.revize), kalin: true }] })).concat([{ tip: 'toplam', h: ['Toplam', '', tl2(V.cT)] }]) },
      ],
      not: 'Botaş: önceki ayın düzeltilen Sm3\'ü; artı Botaş\'a, eksi Enerya\'ya ödenir. LNG / CNG: tedarikçilerin düzeltme (revize) satırları.', dosya: `fiyat-farki-${ay}`,
    };
  }
  function fiyatFarkiKart(ay) {
    const V = fiyatFarkiVerisi(ay), rz = u.birimRozet('tl', 'KDV dahil', true);
    const ilSay = (ted) => new Set(V.lok.filter((x) => x.ted === ted).map((x) => x.il)).size;
    const bTablo = V.botas.length ? `<table class="ku-tablo"><thead><tr><th>Şirket</th><th>Botaş (+)</th><th>Enerya (−)</th><th>Net</th></tr></thead><tbody>${V.botas.map((s) => `<tr data-ff="botas" data-ad="${u.esc(s.sirket)}"><th><i class="renk-nokta" style="--renk:${u.sirketRenk(s.sirket)}"></i>${u.esc(s.sirket)}</th><td>${tl2(s.E)}</td><td${neg(s.F)}>${tl2(s.F)}</td><td class="top"${neg(s.G)}>${tl2(s.G)}</td></tr>`).join('')}<tr class="genel"><th>Toplam</th><td>${tl2(V.bT.E)}</td><td${neg(V.bT.F)}>${tl2(V.bT.F)}</td><td${neg(V.bT.G)}>${tl2(V.bT.G)}</td></tr></tbody></table>`
      : '<div class="ku-bos">Bu ay Botaş fiyat farkı yok</div>';
    const cTablo = V.cng.length ? `<table class="ku-tablo"><thead><tr><th>Tedarikçi</th><th>İl</th><th>Fiyat farkı</th></tr></thead><tbody>${V.cng.map((s) => `<tr class="ted" data-ff="cng" data-ad="${u.esc(s.ted)}"><th>${u.esc(s.ted)}<small>${u.esc(GT.h.tedarikci(s.ted).gaz || '')}</small></th><td>${ilSay(s.ted)}</td><td class="top"${neg(s.revize)}>${tl2(s.revize)}</td></tr>`).join('')}<tr class="genel"><th>Toplam</th><td></td><td${neg(V.cT)}>${tl2(V.cT)}</td></tr></tbody></table>`
      : '<div class="ku-bos">Bu ay LNG / CNG fiyat farkı yok</div>';
    const k = u.el(`<div class="kart od-ff" role="button" tabindex="0" aria-label="Fiyat farkı ödemeleri: ayrıntı"><h3>Fiyat farkı ödemeleri <span class="ku-birim">${rz}</span> <span class="soluk kucuk">Botaş ve LNG / CNG · ${u.esc(u.ayAd(ay))} alışları</span><span class="araclar"></span></h3>
      <div class="od-cipler"><span class="od-cip"><small>Botaş net</small><b${neg(V.bT.G)}>${tl2(V.bT.G)}</b></span><span class="od-cip"><small>LNG / CNG</small><b${neg(V.cT)}>${tl2(V.cT)}</b></span><span class="od-cip vurgu"><small>Toplam fiyat farkı</small><b>${tl2(V.bT.G + V.cT)}</b></span></div>
      <div class="ff-iki"><div class="ff-bolum"><h4>Botaş fiyat farkı</h4>${bTablo}</div><div class="ff-bolum"><h4>LNG / CNG fiyat farkı</h4>${cTablo}</div></div>
      <div class="ku-ipucu">tıklayınca ayrıntı: Botaş şirket → kullanım amacı · LNG / CNG tedarikçi → il → lokasyon ›</div></div>`);
    k.querySelector('.araclar').appendChild(GT.paylas.buton(() => fiyatFarkiModel(ay)));
    const ac = (e) => {
      if (e.target.closest('.paylas')) return;
      const r = e.target.closest('tr[data-ff]');
      fiyatFarkiPencere(ay, r ? { k: r.dataset.ff, ad: r.dataset.ad } : null);
    };
    k.addEventListener('click', ac);
    k.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === k) { e.preventDefault(); ac(e); } });
    return k;
  }
  /** Ağaç tablosu: + / − ile satırlar açılır kapanır (alt satırlar data-yol ile bağlı) */
  function agacBagla(tb) {
    if (!tb) return;
    const satirlar = () => Array.from(tb.querySelectorAll('tbody tr'));
    const dugme = (b, ac) => { b.setAttribute('aria-expanded', String(ac)); b.textContent = ac ? '−' : '+'; b.title = ac ? 'Kapat' : 'Aç'; };
    tb.addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-k]'), b = tr && tr.querySelector('.agac-ac');
      if (!b) return;
      const k = tr.dataset.k, acik = b.getAttribute('aria-expanded') === 'true';
      if (acik) satirlar().forEach((r) => { if (r.dataset.yol === k || (r.dataset.yol || '').startsWith(k + '/')) { r.hidden = true; const x = r.querySelector('.agac-ac'); if (x) dugme(x, false); } });
      else satirlar().forEach((r) => { if (r.dataset.yol === k) r.hidden = false; });
      dugme(b, !acik);
      if (e.target !== b) b.focus();
    });
  }
  function fiyatFarkiPencere(ay, odak) {
    const KD = GT.kutuDuzen, h = GT.h;
    // kutudaki bir satıra tıklandıysa o kaynak ve o satır açık gelir; kutunun kendisine tıklandıysa Botaş + LNG / CNG birlikte
    const D0 = KD.pnOku('od-ff');
    KD.pnYaz('od-ff', Object.assign(D0, odak ? { k: odak.k, g: odak.k === 'cng' ? 'ted' : D0.g } : { k: 'hepsi' }));
    const sec = odak ? odak.ad : '';
    return KD.pencere({
      id: 'od-ff', baslik: 'Fiyat farkı ödemeleri', birimVar: false, vars: { k: 'hepsi', g: 'ted', d: 'il' },
      birim: () => u.birimRozet('tl', 'KDV dahil', true),
      git: { yazi: 'Revize sayfası →', f: () => GT.app.git('revize') },
      ciz(D) {
        if (!['hepsi', 'botas', 'cng'].includes(D.k)) D.k = 'hepsi';
        if (!['ted', 'il'].includes(D.g)) D.g = 'ted';
        if (!['ust', 'il', 'lok'].includes(D.d)) D.d = 'il';
        const V = fiyatFarkiVerisi(ay);
        const gruplar = [{ ad: 'Kaynak', anahtar: 'k', l: [{ v: 'hepsi', y: 'Botaş + LNG / CNG' }, { v: 'botas', y: `Botaş (${V.botas.length} şirket)` }, { v: 'cng', y: `LNG / CNG (${V.cng.length} tedarikçi)` }] }];
        if (D.k !== 'botas') {
          gruplar.push({ ad: '↳ LNG / CNG', alt: 1, anahtar: 'g', l: [{ v: 'ted', y: 'Tedarikçiye göre', ipucu: 'Tedarikçi → il → lokasyon' }, { v: 'il', y: 'İle göre', ipucu: 'İl → tedarikçi → lokasyon' }] });
          gruplar.push({ ad: '↳ Göster', alt: 2, anahtar: 'd', l: [{ v: 'ust', y: D.g === 'ted' ? 'Tedarikçiler' : 'İller' }, { v: 'il', y: D.g === 'ted' ? '+ İller' : '+ Tedarikçiler' }, { v: 'lok', y: '+ Lokasyonlar' }] });
        }
        let html = '';
        const bolumler = [];
        const dug = (acik) => `<button type="button" class="agac-ac" aria-expanded="${acik}" title="${acik ? 'Kapat' : 'Aç'}">${acik ? '−' : '+'}</button>`;
        const bos = '<span class="agac-bos" aria-hidden="true"></span>';
        // Botaş: şirket → kademe (düzeltilen Sm3 ve önceki ayın fiyatı)
        if (D.k !== 'cng') {
          const bas = '<th>Şirket → kullanım amacı</th><th>Sm3 düzeltme</th><th>Fiyat<small>TL/Sm3</small></th><th>Botaş (+)</th><th>Enerya (−)</th><th>Net</th>';
          let govde = '';
          const ms = [];
          for (const s of V.botas) {
            const rv = h.botasRevize(ay, s.sirket), k = 'b:' + s.sirket, ac = sec === s.sirket;
            govde += `<tr class="agac-t grup-satir" data-k="${u.esc(k)}"><th>${rv.satirlar.length ? dug(ac) : bos}<i class="renk-nokta" style="--renk:${u.sirketRenk(s.sirket)}"></i><span class="agac-ad">${u.esc(s.sirket)}</span></th><td${neg(rv.sm3)}>${sm0(rv.sm3)}</td><td></td><td>${tl2(s.E)}</td><td${neg(s.F)}>${tl2(s.F)}</td><td${neg(s.G)}><b>${tl2(s.G)}</b></td></tr>`;
            ms.push({ tip: 'grup', h: [{ y: s.sirket, nokta: u.sirketRenk(s.sirket) }, sm0(rv.sm3), '', tl2(s.E), tl2(s.F), tl2(s.G)] });
            for (const x of rv.satirlar) {
              govde += `<tr class="agac-i" data-k="${u.esc(k + '/' + x.kat)}" data-yol="${u.esc(k)}"${ac ? '' : ' hidden'}><th>${bos}<span class="agac-ad">${u.esc(u.amac(x.kat).ad)}</span></th><td${neg(x.s)}>${sm0(x.s)}</td><td>${f4(x.fiyat)}</td><td>${x.kdvli > 0 ? tl2(x.kdvli) : ''}</td><td${neg(x.kdvli)}>${x.kdvli < 0 ? tl2(x.kdvli) : ''}</td><td${neg(x.kdvli)}>${tl2(x.kdvli)}</td></tr>`;
              if (ac) ms.push({ tip: 'alt', h: ['   ' + u.amac(x.kat).ad, sm0(x.s), f4(x.fiyat), x.kdvli > 0 ? tl2(x.kdvli) : '', x.kdvli < 0 ? tl2(x.kdvli) : '', tl2(x.kdvli)] });
            }
          }
          const ayak = `<tr class="genel"><th>Botaş toplamı</th><td></td><td></td><td>${tl2(V.bT.E)}</td><td${neg(V.bT.F)}>${tl2(V.bT.F)}</td><td${neg(V.bT.G)}>${tl2(V.bT.G)}</td></tr>`;
          const fa = V.botas.length ? h.botasRevize(ay, V.botas[0].sirket).fiyatAy : u.ayKaydir(ay, -1);
          html += bolumBas('Botaş fiyat farkı', `şirket → kullanım amacı · ${u.ayAd(fa)} fiyatıyla düzeltilen Sm3 · artı Botaş'a, eksi Enerya'ya`) + (V.botas.length ? KD.tabloHtml(bas, govde, 'agac-tablo od-dt od-ff-tablo', ayak) : '<div class="ku-bos">Bu ay Botaş fiyat farkı yok</div>');
          ms.push({ tip: 'toplam', h: ['Botaş toplamı', '', '', tl2(V.bT.E), tl2(V.bT.F), tl2(V.bT.G)] });
          bolumler.push({ baslik: 'Botaş fiyat farkı', kolonlar: [{ ad: 'Şirket / kullanım amacı' }, { ad: 'Sm3 düzeltme' }, { ad: 'Fiyat (TL/Sm3)' }, { ad: 'Botaş (+)' }, { ad: 'Enerya (−)' }, { ad: 'Net' }], satirlar: ms });
        }
        // LNG / CNG: tedarikçi → il → lokasyon (ya da il → tedarikçi → lokasyon)
        if (D.k !== 'botas') {
          const L = V.lok, tedMi = D.g === 'ted', derin = { ust: 0, il: 1, lok: 2 }[D.d];
          const ust = (x) => (tedMi ? x.ted : x.il), orta = (x) => (tedMi ? x.il : x.ted);
          const topla = (l) => ({ sm3: u.sum(l, (x) => x.sm3), U: u.sum(l, (x) => x.U), V: u.sum(l, (x) => x.V) });
          const ustler = Array.from(new Set(L.map(ust))).sort((a, b) => topla(L.filter((x) => ust(x) === b)).V - topla(L.filter((x) => ust(x) === a)).V || u.karsilastir(a, b));
          const bas = `<th>${tedMi ? 'Tedarikçi → il → lokasyon' : 'İl → tedarikçi → lokasyon'}</th><th>Sm3 düzeltme</th><th>Fiyat farkı<small>KDV hariç</small></th><th>Fiyat farkı<small>KDV dahil</small></th>`;
          let govde = '';
          const ms = [];
          const hucre = (t) => `<td${neg(t.sm3)}>${sm0(t.sm3)}</td><td${neg(t.U)}>${tl2(t.U)}</td><td${neg(t.V)}><b>${tl2(t.V)}</b></td>`;
          for (const a of ustler) {
            const la = L.filter((x) => ust(x) === a), ta = topla(la), ka = 'u:' + a, secA = sec === a;
            const ortalar = Array.from(new Set(la.map(orta))).sort(u.karsilastir);
            const d0 = Math.max(derin, secA ? 2 : 0);
            govde += `<tr class="agac-t grup-satir${tedMi ? ' ted' : ''}" data-k="${u.esc(ka)}"><th>${dug(d0 > 0)}${tedMi ? '' : `<i class="renk-nokta" style="--renk:${u.sirketRenk(a)}"></i>`}<span class="agac-ad">${u.esc(a)}</span><small>${ortalar.length} ${tedMi ? 'il' : 'tedarikçi'}</small></th>${hucre(ta)}</tr>`;
            ms.push({ tip: 'grup', h: [{ y: a, kalin: true }, sm0(ta.sm3), tl2(ta.U), tl2(ta.V)] });
            for (const b of ortalar) {
              const lb = la.filter((x) => orta(x) === b).sort((x, y) => Math.abs(y.V) - Math.abs(x.V) || u.karsilastir(x.ad, y.ad)), tb = topla(lb), kb = ka + '/o:' + b;
              govde += `<tr class="agac-i${tedMi ? '' : ' ted'}" data-k="${u.esc(kb)}" data-yol="${u.esc(ka)}"${d0 >= 1 ? '' : ' hidden'}><th>${dug(d0 > 1)}${tedMi ? `<i class="renk-nokta" style="--renk:${u.sirketRenk(b)}"></i>` : ''}<span class="agac-ad">${u.esc(b)}</span><small>${lb.length} lokasyon</small></th>${hucre(tb)}</tr>`;
              if (d0 >= 1) ms.push({ tip: 'alt', h: ['   ' + b, sm0(tb.sm3), tl2(tb.U), tl2(tb.V)] });
              for (const x of lb) {
                govde += `<tr class="agac-l" data-k="${u.esc(kb + '/l:' + x.ad)}" data-yol="${u.esc(kb)}"${d0 >= 2 ? '' : ' hidden'}><th>${bos}<span class="agac-ad">${u.esc(x.ad)}</span></th>${hucre(x)}</tr>`;
                if (d0 >= 2) ms.push({ h: ['      · ' + x.ad, sm0(x.sm3), tl2(x.U), tl2(x.V)] });
              }
            }
          }
          const T = topla(L);
          const ayak = `<tr class="genel"><th>LNG / CNG toplamı</th>${hucre(T)}</tr>`;
          html += bolumBas('LNG / CNG fiyat farkı', `${tedMi ? 'tedarikçi → il → lokasyon' : 'il → tedarikçi → lokasyon'} · düzeltme (revize) satırları, önceki ayın fiyatıyla`) + (L.length ? KD.tabloHtml(bas, govde, 'agac-tablo od-dt od-ff-tablo', ayak) : '<div class="ku-bos">Bu ay LNG / CNG fiyat farkı yok</div>');
          ms.push({ tip: 'toplam', h: ['LNG / CNG toplamı', sm0(T.sm3), tl2(T.U), tl2(T.V)] });
          bolumler.push({ baslik: 'LNG / CNG fiyat farkı', kolonlar: [{ ad: tedMi ? 'Tedarikçi / il / lokasyon' : 'İl / tedarikçi / lokasyon' }, { ad: 'Sm3 düzeltme' }, { ad: 'KDV hariç' }, { ad: 'KDV dahil' }], satirlar: ms });
        }
        const toplam = (D.k !== 'cng' ? V.bT.G : 0) + (D.k !== 'botas' ? V.cT : 0);
        return {
          gruplar,
          aciklama: `<b>${u.esc(u.ayAd(ay))} alışları</b> · ${D.k !== 'cng' ? `Botaş net <b>${tl2(V.bT.G)}</b> · ` : ''}${D.k !== 'botas' ? `LNG / CNG <b>${tl2(V.cT)}</b> · ` : ''}toplam <b>${tl2(toplam)} TL</b>`,
          icerik: `<div class="od-detay">${html}</div>`,
          not: 'Fiyat farkı: önceki ayın alışındaki düzeltmeler (revize), önceki ayın fiyatıyla. Botaş tarafında artı tutar Botaş\'a, eksi tutar Enerya\'ya ödenir (Enerya fiyat farkı). Satırlar + / − ile açılıp kapanır.',
          model: () => ({ ust: GT.ozet.baslik(), baslik: 'Fiyat farkı ödemeleri', alt: `${u.ayAd(ay)} alışları · TL, KDV dahil · toplam ${tl2(toplam)}`, bolumler, dosya: `fiyat-farki-${D.k}-${ay}` }),
          sonra: (ic) => ic.querySelectorAll('table.od-ff-tablo').forEach(agacBagla),
        };
      },
    });
  }

  /** Revize kayıtları paylaşımı: bu muhasebe dönemine ait kayıtlar */
  function revizeModel(ay, rv) {
    return { ust: GT.ozet.baslik(), baslik: 'Revize kayıtları', alt: `${u.ayAd(ay)} muhasebe dönemi · ${rv.length} kayıt`,
      bolumler: [{ kolonlar: [{ ad: 'Tedarikçi' }, { ad: 'Şirket' }, { ad: 'Fark Sm3' }, { ad: 'Tutar (KDV dahil)' }, { ad: 'Ödeme' }],
        satirlar: rv.map((x) => ({ h: [x.rec.ted || '', x.rec.sirket || '', sm0(x.h.fs), tl2(x.h.kdvli), x.rec.odeme || ''] })).concat([{ tip: 'toplam', h: ['Toplam', '', sm0(u.sum(rv, (x) => x.h.fs)), tl2(u.sum(rv, (x) => x.h.kdvli)), ''] }]) }],
      dosya: `revize-${ay}` };
  }

  /** v31 (kullanıcı istedi: Ödemeler'de her kutu tıklanınca pencere açılsın): revize kayıtları penceresi. Bir ayda yüzlerce kayıt
      olduğundan tek tek değil, tedarikçiye / şirkete / alış dönemine göre toplanır; ödeme durumuna göre süzülür */
  function revizePencere(ay) {
    const KD = GT.kutuDuzen;
    const odendiMi = (x) => u.trLower(x.rec.odeme || '') === 'ödendi';
    return KD.pencere({
      id: 'od-revize', baslik: 'Revize kayıtları', birimVar: false, vars: { g: 'ted', d: 'hepsi' },
      birim: () => u.birimRozet('tl', 'KDV dahil', true) + u.birimRozet('sm3', 'fark', true),
      git: { yazi: 'Revize sayfası →', f: () => { GT.app.durum.revize = Object.assign(GT.app.durum.revize || {}, { mDonem: ay }); GT.app.git('revize'); } },
      ciz(D) {
        const tum = GT.h.revizeTum().filter((x) => x.rec.mDonem === ay);
        const say = { hepsi: tum.length, odenmedi: tum.filter((x) => !odendiMi(x)).length };
        say.odendi = tum.length - say.odenmedi;
        if (!['ted', 'sirket', 'donem'].includes(D.g)) D.g = 'ted';
        if (!['hepsi', 'odenmedi', 'odendi'].includes(D.d)) D.d = 'hepsi';
        const l = tum.filter((x) => D.d === 'hepsi' || (D.d === 'odendi') === odendiMi(x));
        const anahtar = { ted: (x) => x.rec.ted || '–', sirket: (x) => x.rec.sirket || '–', donem: (x) => x.rec.donem || '–' }[D.g];
        const gr = new Map();
        for (const x of l) {
          const a = anahtar(x);
          if (!gr.has(a)) gr.set(a, { ad: a, n: 0, fs: 0, tl: 0, acik: 0, acikTl: 0, gaz: new Set() });
          const g = gr.get(a);
          g.n++; g.fs += x.h.fs || 0; g.tl += x.h.kdvli || 0; if (x.rec.gaz) g.gaz.add(x.rec.gaz);
          if (!odendiMi(x)) { g.acik++; g.acikTl += x.h.kdvli || 0; }
        }
        let satir = [...gr.values()];
        if (D.g === 'donem') satir.sort((a, b) => (a.ad < b.ad ? 1 : -1));
        else if (D.g === 'sirket') { const sira = GT.h.sirketler().map((s) => s.ad); satir.sort((a, b) => (sira.indexOf(a.ad) + 1 || 999) - (sira.indexOf(b.ad) + 1 || 999)); }
        else satir.sort((a, b) => Math.abs(b.tl) - Math.abs(a.tl));
        const T = { n: u.sum(satir, (g) => g.n), fs: u.sum(satir, (g) => g.fs), tl: u.sum(satir, (g) => g.tl), acik: u.sum(satir, (g) => g.acik), acikTl: u.sum(satir, (g) => g.acikTl) };
        const ilk = { ted: 'Tedarikçi', sirket: 'Dağıtım şirketi (il)', donem: 'Alış dönemi' }[D.g];
        const adYaz = (g) => (D.g === 'donem' && /^\d{4}-\d{2}$/.test(g.ad) ? u.ayAd(g.ad) : g.ad);
        const bas = `<th>${ilk}</th><th>Kayıt</th><th>Fark Sm3</th><th>Tutar<small>KDV dahil</small></th><th>Ödenmedi<small>adet</small></th><th>Ödenmedi<small>tutar</small></th>`;
        const govde = satir.map((g) => `<tr${D.g === 'sirket' ? ` class="renk-satir" style="--renk:${u.sirketRenk(g.ad)}"` : ''}><th>${u.esc(adYaz(g))}${D.g !== 'donem' && g.gaz.size ? `<small>${u.esc([...g.gaz].join(' / '))}</small>` : ''}</th><td>${g.n}</td><td${neg(g.fs)}>${sm0(g.fs)}</td><td${neg(g.tl)}>${tl2(g.tl)}</td><td>${g.acik || '–'}</td><td${neg(g.acikTl)}>${g.acik ? tl2(g.acikTl) : '–'}</td></tr>`).join('');
        const ayak = `<tr class="genel"><th>Toplam</th><td>${T.n}</td><td${neg(T.fs)}>${sm0(T.fs)}</td><td${neg(T.tl)}>${tl2(T.tl)}</td><td>${T.acik || '–'}</td><td${neg(T.acikTl)}>${T.acik ? tl2(T.acikTl) : '–'}</td></tr>`;
        const cip = `<div class="od-cipler"><span class="od-cip vurgu"><small>Kayıt</small><b>${T.n}</b></span><span class="od-cip"><small>Tutar · KDV dahil</small><b${neg(T.tl)}>${tl2(T.tl)}</b></span><span class="od-cip"><small>Ödenmedi</small><b>${T.acik} kayıt · ${tl2(T.acikTl)}</b></span></div>`;
        return {
          gruplar: [
            { ad: 'Görünüm', anahtar: 'g', l: [{ v: 'ted', y: 'Tedarikçiye göre' }, { v: 'sirket', y: 'Şirkete göre' }, { v: 'donem', y: 'Alış dönemine göre' }] },
            { ad: 'Ödeme', anahtar: 'd', l: [{ v: 'hepsi', y: 'Hepsi', n: say.hepsi }, { v: 'odenmedi', y: 'Ödenmedi', n: say.odenmedi, kapali: !say.odenmedi }, { v: 'odendi', y: 'Ödendi', n: say.odendi, kapali: !say.odendi }] },
          ],
          aciklama: `${u.esc(u.ayAd(ay))} muhasebe dönemi · ${tum.length} revize kaydı`,
          icerik: tum.length ? cip + KD.tabloHtml(bas, govde, 'od-dt', ayak) : '<div class="ku-bos">Bu muhasebe döneminde revize kaydı yok</div>',
          not: 'Revize: önceki aylardaki alışların düzeltmesi (fark Sm3 ve tutar; eksi tutar Enerya\'nın lehine). Kayıtları tek tek görmek ve ödemesini işaretlemek için Revize sayfası.',
          model: () => ({ ust: GT.ozet.baslik(), baslik: 'Revize kayıtları', alt: `${u.ayAd(ay)} muhasebe dönemi · ${ilk.toLocaleLowerCase('tr')} bazında · ${{ hepsi: 'tüm kayıtlar', odenmedi: 'ödenmeyenler', odendi: 'ödenenler' }[D.d]}`,
            bolumler: [{ kolonlar: [{ ad: ilk }, { ad: 'Kayıt' }, { ad: 'Fark Sm3' }, { ad: 'Tutar (KDV dahil)' }, { ad: 'Ödenmedi (adet)' }, { ad: 'Ödenmedi (tutar)' }],
              satirlar: satir.map((g) => ({ h: [D.g === 'sirket' ? { y: g.ad, nokta: u.sirketRenk(g.ad) } : adYaz(g), String(g.n), sm0(g.fs), tl2(g.tl), String(g.acik || '–'), g.acik ? tl2(g.acikTl) : '–'] }))
                .concat([{ tip: 'toplam', h: ['Toplam', String(T.n), sm0(T.fs), tl2(T.tl), String(T.acik || '–'), T.acik ? tl2(T.acikTl) : '–'] }]) }],
            dosya: `revize-${D.g}-${ay}` }),
        };
      },
    });
  }

  GT.sayfalar.odemeler = {    ayBagli: true,
    ciz(kap, ay) {
      const h = GT.h, app = GT.app;
      const tk = h.taksitler(ay);
      const yenile = () => app.ciz();
      const kilit = app.durumKilitli(ay);
      app.baslik(kap, 'Ödemeler', `${u.ayAd(ay)} alışları · ödeme ayı ${u.ayAd(u.ayKaydir(ay, (GT.S.ana.ayarlar.odemeAyKaydir ?? 1)))} · ${tk.map((t) => `${u.tarih(t.tarih)} %${Math.round(t.oran * 100)}`).join(', ')}`, [
        { duzen: true, yazi: '✔ Toplu ödendi işaretle', tip: 'ana', tik: () => topluIsaretle(ay, yenile) },
        { yazi: '📄 Rapor & Sunum', ipucu: 'Yönetici özeti, aylık / yıllık değişim, aylık rapor ve sunum (PDF)', tik: () => app.git('rapor') },
        { yazi: '⬇ Excel', tik: () => excel(ay) },
      ]);
      // v27 (kullanıcı istedi): sayfanın tamamı ana sayfadaki gibi kutular. Her kutu ⠿ ile taşınır, sağ alt köşeden
      // boyutlanır (içerik kutuyla küçülür / büyür; v29: en çok %90'a, sığmayan kısım kayar). Sıra / boyut ana sayfadakilerle
      // aynı yerde saklanır (adlar "od" ile başlar). v29 (kullanıcı istedi): düzen kilidi geri geldi (yalnız bu sayfada):
      // "Düzen kilitli · aç" → değişiklik → "Kilitle"; açıkken "Geri al". Sağda ana sayfadaki hızlı bilgi; kırmızılar bordo
      const KD = GT.kutuDuzen;
      // v30: yeni varsayılan dizilim bir kez görünsün: bu cihazda saklanan Ödemeler sırası ve üç özet kutusunun boyu silinir
      if (!localStorage.getItem('gt.od.v30')) {
        try {
          const s = JSON.parse(localStorage.getItem('gt.panelSira') || '{}') || {};
          if (s.od) { delete s.od; if (Object.keys(s).length) localStorage.setItem('gt.panelSira', JSON.stringify(s)); else localStorage.removeItem('gt.panelSira'); }
          const b = JSON.parse(localStorage.getItem('gt.panelBoyut') || '{}') || {};
          ['od-ozet', 'od-cng-ozet', 'od-toplam'].forEach((x) => delete b[x]);
          if (Object.keys(b).length) localStorage.setItem('gt.panelBoyut', JSON.stringify(b)); else localStorage.removeItem('gt.panelBoyut');
        } catch (e) { /* bozuk kayıt: dokunma */ }
        localStorage.setItem('gt.od.v30', '1');
      }
      const duzen = u.el('<div class="ana-duzen od-ana"><div class="ana-sol"></div></div>'), sol = duzen.firstChild;
      const kok = u.el('<div class="od-duzen"></div>');
      const bas = u.el(`<header class="bolum-bas od-bas"><h2>Ödeme kutuları</h2><span class="alt">${GT.app.salt ? '✔ = ödendi' : `kutucuk = ödendi${kilit ? ' · bu ay kilitli' : ''}`} · şirket / tedarikçi adına tıklayınca yalnız onun ayrıntısı</span></header>`);
      bas.appendChild(KD.duzenAraci(ODEME_SAYFA, { kilit: true, kok }));
      kok.appendChild(bas);
      const sira = u.el('<div class="od-sira"></div>');
      /** Kutu: içerik kendi başlığıyla kalır; ⠿ tutamacı sol üst köşede (düzen açıkken), boyut tutamacı sağ alt köşede.
          v31 (kullanıcı istedi): ac verilirse kutunun boş bir yerine tıklayınca (ya da kutu seçiliyken Enter) pencere açılır;
          düğmeler, kutucuklar, şirket / tedarikçi adları, sekmeler, trend çubukları ve tutamaçlar kendi işini yapar */
      const ETKIN = 'button, a, input, select, textarea, label, summary, [data-detay], [data-i], [data-tasi], [data-boyut], [data-ff], [data-ay], [data-cm], [data-g], [data-c], .paylas, [role="menu"], [role="menuitem"]';
      const odKutu = (sk, ad, ic, ac) => {
        const k = u.el(`<section class="od-kutu" data-sk="${sk}" aria-label="${u.esc(ad)}">${KD.tasiBtn(ad)}${KD.boyutBtn(ad)}</section>`);
        k.insertBefore(ic, k.querySelector('.boyut-btn'));
        if (ac) {
          k.classList.add('od-acilir'); k.tabIndex = 0; k.title = 'Tıklayınca büyük pencerede açılır';
          k.setAttribute('aria-label', `${ad}: ayrıntı penceresi için Enter`);
          let bas = null;
          k.addEventListener('pointerdown', (e) => { bas = e.target.closest('[data-tasi],[data-boyut]') ? null : { x: e.clientX, y: e.clientY }; });
          k.addEventListener('click', (e) => {
            if (e.defaultPrevented || e.target.closest(ETKIN)) return;
            // fareyle: sürükleme, boyutlama ya da yazı seçimi sonrası tıklama sayılmaz
            if (e.detail && (!bas || Math.abs(e.clientX - bas.x) > 6 || Math.abs(e.clientY - bas.y) > 6)) return;
            if (String(window.getSelection ? window.getSelection() : '').trim()) return;
            ac();
          });
          k.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === k) { e.preventDefault(); ac(); } });
        }
        sira.appendChild(k);
        return k;
      };
      // v31: kutuların pencereleri (ana sayfadaki pencereler; Ödemeler'de tutarlar tam TL açılır)
      const PN_TAM = true;
      const pBotas = () => KD.odemePencere('botas', ay, null, [ay], PN_TAM);
      const pCng = () => KD.odemePencere('cng', ay, null, [ay], PN_TAM);
      /** Aylara / yıllara göre kutularından: pencere aynı görünümle (Aylar ya da Yıllar yan yana) açılır */
      const pAylik = (tur, kutu) => () => {
        const b = kutu.querySelector('[data-cm].aktif, [data-cm][aria-pressed="true"]');
        const D = KD.pnOku('odeme-' + tur); D.g = b && /yil/.test(b.dataset.cm) ? 'yillar' : 'onceki'; KD.pnYaz('odeme-' + tur, D);
        return KD.odemePencere(tur, ay, null, [ay], PN_TAM);
      };
      // v30 (kullanıcı istedi): Botaş + LNG/CNG toplamı en üstte, altında bir çizgi, sonra Botaş ve LNG/CNG kutuları yan yana;
      // üç kutunun başlığı aynı yerde (sol üstte)
      odKutu('od-toplam', 'Botaş + LNG / CNG özeti', GT.ozet.kutu(ay, 'toplam', { sekmeler: [{ anahtar: 'toplam', yazi: 'Σ Botaş + LNG / CNG ödemeleri' }] }), () => KD.toplamPencere(ay, null, [ay], PN_TAM));
      const kOzet = odKutu('od-ozet', 'Ödeme özeti', GT.ozet.kutu(ay, 'odeme', { vurgu: true, sekmeler: [{ anahtar: 'odeme', yazi: '💳 Botaş ödemeleri' }, { anahtar: 'sm3', yazi: '🔥 Sm3 alışları' }] }),
        () => { const s = kOzet.querySelector('.oz-sekme button.aktif'); return s && s.dataset.a === 'sm3' ? KD.kademePencere(ay, null, [ay], PN_TAM) : pBotas(); });
      odKutu('od-cng-ozet', 'LNG / CNG özeti', GT.ozet.kutu(ay, 'cng', { sekmeler: [{ anahtar: 'cng', yazi: '🚚 LNG / CNG ödemeleri' }] }), pCng);
      odKutu('od-trend', 'Aylık ödeme trendi', GT.ozet.trend(ay, { baslik: '📈 Aylık ödeme trendi', olcu: 'odeme' }), () => KD.trendPencere(ay, null, [ay], PN_TAM));

      // ayrıntı ve işaretleme
      const rz = u.birimRozet('tl', 'KDV dahil', true);
      const k1 = u.el(`<div class="kart"><h3>🔥 Botaş ödemeleri <span class="ku-birim">${rz}</span> <span class="soluk kucuk">dönem faturası + net fiyat farkı · ${GT.app.salt ? '✔' : 'kutucuk'} = ödendi · şirkete tıklayınca ayrıntı</span><span class="araclar"></span></h3>${botasTablo(ay, kilit)}</div>`);
      const k2 = u.el(`<div class="kart"><h3>🚚 LNG / CNG ödemeleri <span class="ku-birim">${rz}</span> <span class="soluk kucuk">${GT.app.salt ? '✔' : 'kutucuk'} = ödendi · tedarikçiye tıklayınca ayrıntı</span><span class="araclar"></span></h3>${cngTablo(ay, kilit)}</div>`);
      k1.querySelector('.araclar').appendChild(GT.paylas.buton(() => botasModel(ay)));
      // v31: fiyat farkı sütunu isteğe bağlı (özet kutusundaki "⚙ Sütunlar" ile aynı ayar)
      const ffOn = cngFF();
      const ffB = u.el(`<button type="button" class="kd-cip od-ff-sec${ffOn ? ' aktif' : ''}" data-od-ffsec aria-pressed="${ffOn}" title="${ffOn ? 'Fiyat farkı sütununu kaldır' : 'Fiyat farkı sütununu ekle (ödenecek tutar her durumda fiyat farkı dahil)'}">${ffOn ? '✓' : '＋'} Fiyat farkı</button>`);
      ffB.onclick = () => { GT.ozet.sutunDegis('cng', 'revize'); yenile(); };
      k2.querySelector('.araclar').append(ffB, GT.paylas.buton(() => cngModel(ay)));
      const rv = h.revizeTum().filter((x) => x.rec.mDonem === ay);
      const odenmedi = rv.filter((x) => u.trLower(x.rec.odeme) !== 'ödendi');
      const k3 = u.el(`<div class="kart"><h3>✏️ Revize kayıtları <span class="araclar"><button class="btn kucuk" data-revize-git>Revize sayfasına git</button></span></h3>
        <p>${u.ayAd(ay)} muhasebe dönemine ait <b>${rv.length}</b> revize kaydı var; <b>${odenmedi.length}</b> kaydın ödemesi işaretlenmedi (${u.fmt(u.sum(odenmedi, (x) => x.h.kdvli))} TL, KDV dahil).</p></div>`);
      k3.querySelector('[data-revize-git]').onclick = () => { app.durum.revize = Object.assign(app.durum.revize || {}, { mDonem: ay, odeme: 'Ödenmedi' }); app.git('revize'); };
      k3.querySelector('.araclar').appendChild(GT.paylas.buton(() => revizeModel(ay, rv)));
      [k1, k2].forEach((k) => k.addEventListener('change', (e) => {
        const c = e.target;
        if (!c.matches('input[data-k], input.hepsi')) return;
        if (!app.kilitKontrol(ay, true)) { c.checked = !c.checked; return; }
        if (c.classList.contains('hepsi')) {
          const i = +c.dataset.i;
          const kutular = u.$$(`input[data-k^="botas|"]`, k1).filter((x) => x.dataset.k.endsWith('|' + i));
          const hepsiIsaretli = kutular.every((x) => x.checked);
          kutular.forEach((x) => durumYaz(ay, x.dataset.k, !hepsiIsaretli));
          GT.store.donemDegisti(ay); yenile(); return;
        }
        durumYaz(ay, c.dataset.k, c.checked);
        GT.store.donemDegisti(ay);
        yenile();
      }));
      // şirket (il) / tedarikçi adına tıklanınca yalnız onun ayrıntı penceresi (v29)
      [k1, k2].forEach((k) => {
        const ac = (e) => { const c = e.target.closest('[data-detay]'); if (!c) return false; if (c.dataset.detay === 'cng') cngTedPencere(ay, c.dataset.ad); else botasSirketPencere(ay, c.dataset.ad); return true; };
        k.addEventListener('click', ac);
        k.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-detay]')) { e.preventDefault(); ac(e); } });
      });
      odKutu('od-botas', 'Botaş ödemeleri', k1, pBotas);
      odKutu('od-lng', 'LNG / CNG ödemeleri', k2, pCng);
      odKutu('od-revize', 'Revize kayıtları', k3, () => revizePencere(ay));
      odKutu('od-ff', 'Fiyat farkı ödemeleri', fiyatFarkiKart(ay)); // kartın kendisi tıklanınca pencere açar (v29)
      // aylara / yıllara göre ödemeler (ana sayfadan buraya taşındı; kullanıcı istedi): şirket / tedarikçi seçimi, "Aylar" / "Yıllar yan yana"
      const kAb = GT.odemeAylik.botasKart(ay, null, [ay]), kAc = GT.odemeAylik.cngKart(ay, null, [ay]);
      odKutu('od-ayl-botas', 'Aylara / yıllara göre Botaş ödemeleri', kAb, pAylik('botas', kAb));
      odKutu('od-ayl-cng', 'Aylara / yıllara göre LNG / CNG ödemeleri', kAc, pAylik('cng', kAc));
      sira.addEventListener('ozet-sutun', (e) => { if (e.detail === 'cng') yenile(); }); // fiyat farkı: LNG / CNG tablosu da güncellensin
      kok.appendChild(sira);
      sol.appendChild(kok);
      duzen.appendChild(KD.hizliBilgiRay(ay, null, [ay]));
      kap.appendChild(duzen);
      KD.duzenKur(duzen, { ust: null });
      KD.siralanabilir(sira, 'od', { kompakt: 120 });
      KD.boyutlanabilir(sira);
      KD.boyutIzle(kok);
      // ana sayfadaki "Ayrıntı →" düğmesinden gelindiyse LNG/CNG tablosuna (fiyat farkı sütunu) in
      const od = app.durum.odemeler;
      if (od && od.odak === 'cng') { delete od.odak; setTimeout(() => k2.scrollIntoView({ block: 'start' }), 0); } // sayfa geçişindeki "en üste kaydır"dan sonra çalışsın
    },
  };
})();
