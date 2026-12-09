/* Ödemeler: kırmızı özetler (ödeme, Sm3, LNG/CNG, Botaş + LNG/CNG TL), kısa trend;
   ayrıntı: Botaş (dönem faturası + fiyat farkı, %70 / %30 taksit) ve LNG/CNG tedarikçi ödemeleri; toplu ödendi işaretleme */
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
      <span>${u.fmt(tutar)}${dr && dr.odendi ? `<span class="tarih">✔ ${u.tarih(dr.tarih)}</span>` : ''}</span>
      ${bos ? '<span style="width:17px"></span>' : `<input type="checkbox" data-k="${u.esc(anahtar)}" ${dr && dr.odendi ? 'checked' : ''} ${kilit ? 'disabled title="Kilitli ay"' : ''}>`}</label></td>`;
  }

  function botasTablo(ay, kilit) {
    const h = GT.h, ob = h.odemeBotas(ay), tk = ob.taksitler;
    const cokGrup = ob.gruplar.length > 1;
    let html = `<table class="grid ro"><thead><tr>
      <th class="sabit" rowspan="2">Dağıtım şirketi</th><th colspan="${1 + tk.length}" class="orta">Dönem faturası</th>
      <th colspan="3" class="orta">Fiyat farkı (revize)</th><th colspan="${1 + tk.length}" class="orta vurgu-th">Ödenecek (dönem + fiyat farkı)</th></tr><tr>
      <th class="sag">Ödenecek toplam</th>${tk.map((t) => `<th class="sag">%${Math.round(t.oran * 100)} ödeme</th>`).join('')}
      <th class="sag">Botaş fiyat farkı (+)</th><th class="sag">Enerya fiyat farkı (−)</th><th class="sag">Net fiyat farkı</th>
      <th class="sag vurgu-th">Ödenecek toplam</th>${tk.map((t, i) => `<th class="sag vurgu-th">${u.esc(t.ad)} · %${Math.round(t.oran * 100)}<br>${u.tarih(t.tarih)} ${kilit ? '' : `<label title="Bu taksitte tümünü işaretle / kaldır" class="hepsi-et">☑<input type="checkbox" class="hepsi" data-i="${i}" hidden></label>`}</th>`).join('')}
      </tr></thead><tbody>`;
    const td = (v, sinif) => `<td class="sag ${sinif || ''} ${v < -0.0049 ? 'neg' : ''}" data-v="${v}">${u.fmt(v)}</td>`;
    const satir = (s) => `<tr class="renk-satir" style="--renk:${u.sirketRenk(s.sirket)}"><td class="sabit">${u.esc(s.sirket)}</td>${td(s.B)}${s.Btk.map((v) => td(v)).join('')}
      ${td(s.E)}${td(s.F)}${td(s.G)}<td class="sag" data-v="${s.J}"><b>${u.fmt(s.J)}</b></td>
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
  function cngTablo(ay, kilit) {
    const h = GT.h, oc = h.odemeCng(ay);
    let html = `<table class="grid ro"><thead><tr><th class="sabit">LNG / CNG tedarikçisi</th><th>Cari kod</th><th class="sag">Sm3</th><th class="sag">Dönem faturası (KDV dahil)</th><th class="sag">Fiyat farkı (KDV dahil)</th><th class="sag vurgu-th">Ödenecek tutar</th></tr></thead><tbody>`;
    for (const s of oc.satirlar) html += `<tr><td class="sabit">${u.esc(s.ted)}</td><td>${u.esc(s.cari)}</td><td class="sag" data-v="${s.sm3}">${u.fmt0(s.sm3)}</td><td class="sag" data-v="${s.donem}">${u.fmt(s.donem)}</td><td class="sag ${u.sinifSayi(s.revize)}" data-v="${s.revize}">${u.fmt(s.revize)}</td>${hucre(ay, h.odemeAnahtar('cng', s.ted, 0), s.toplam, kilit)}</tr>`;
    if (!oc.satirlar.length) html += '<tr><td colspan="6" class="bos">Bu ay LNG/CNG alışı yok</td></tr>';
    html += `</tbody><tfoot><tr><td class="sabit">Toplam</td><td></td><td class="sag">${u.fmt0(u.sum(oc.satirlar, (s) => s.sm3))}</td><td class="sag">${u.fmt(oc.toplam.donem)}</td><td class="sag">${u.fmt(oc.toplam.revize)}</td><td class="sag">${u.fmt(oc.toplam.toplam)}</td></tr></tfoot></table>`;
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
  const ODEME_SAYFA = { sira: (ad) => /^od/.test(ad), sk: (k) => /^od-/.test(k) };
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
    const satirlar = oc.satirlar.map((s) => { const d = h.odemeDurum(ay, h.odemeAnahtar('cng', s.ted, 0)); return { h: [s.ted, u.fmt0(s.sm3), u.fmt(s.donem), u.fmt(s.revize), { y: u.fmt(s.toplam), kalin: true }, d && d.odendi ? `✔ ${u.tarih(d.tarih)}` : Math.abs(s.toplam) < 0.005 ? '' : 'Bekliyor'] }; });
    satirlar.push({ tip: 'toplam', h: ['Toplam', u.fmt0(u.sum(oc.satirlar, (s) => s.sm3)), u.fmt(oc.toplam.donem), u.fmt(oc.toplam.revize), u.fmt(oc.toplam.toplam), ''] });
    return { ust: GT.ozet.baslik(), baslik: 'LNG / CNG ödemeleri', alt: `${u.ayAd(ay)} alışları · TL, KDV dahil`,
      bolumler: [{ kolonlar: [{ ad: 'Tedarikçi' }, { ad: 'Sm3' }, { ad: 'Dönem faturası' }, { ad: 'Fiyat farkı' }, { ad: 'Ödenecek' }, { ad: 'Durum' }], satirlar }], dosya: `lng-cng-odemeleri-${ay}` };
  }

  GT.odemeModel = { botas: botasModel, cng: cngModel };
  GT.sayfalar.odemeler = {    ayBagli: true,
    ciz(kap, ay) {
      const h = GT.h, app = GT.app;
      const tk = h.taksitler(ay);
      const yenile = () => app.ciz();
      const kilit = app.durumKilitli(ay);
      app.baslik(kap, 'Ödemeler', `${u.ayAd(ay)} alışları · ödeme ayı ${u.ayAd(u.ayKaydir(ay, (GT.S.ana.ayarlar.odemeAyKaydir ?? 1)))} · ${tk.map((t) => `${u.tarih(t.tarih)} %${Math.round(t.oran * 100)}`).join(', ')}`, [
        { yazi: '✔ Toplu ödendi işaretle', tip: 'ana', tik: () => topluIsaretle(ay, yenile) },
        { yazi: '📄 Rapor & Sunum', ipucu: 'Yönetici özeti, aylık / yıllık değişim, aylık rapor ve sunum (PDF)', tik: () => app.git('rapor') },
        { yazi: '⬇ Excel', tik: () => excel(ay) },
      ]);
      // v27 (kullanıcı istedi): sayfanın tamamı ana sayfadaki gibi kutular. Her kutu ⠿ ile taşınır, sağ alt köşeden
      // boyutlanır (içerik kutuyla küçülür / büyür); düzen "Düzeni aç" denince değişir. Sıra / boyut ana sayfadakilerle aynı
      // yerde saklanır (adlar "od" ile başlar); "Varsayılan düzen" yalnız bu sayfanınkileri siler
      const KD = GT.kutuDuzen;
      const kok = u.el('<div class="od-duzen"></div>');
      const bas = u.el(`<header class="bolum-bas od-bas"><h2>Ödeme kutuları</h2><span class="alt">kutucuk = ödendi${kilit ? ' · bu ay kilitli' : ''} · kutuları düzenlemek için "Düzeni aç"</span></header>`);
      bas.appendChild(KD.duzenAraci(ODEME_SAYFA));
      kok.appendChild(bas);
      const sira = u.el('<div class="od-sira"></div>');
      /** Kutu: içerik kendi başlığıyla kalır; ⠿ tutamacı sol üst köşede (düzen açıkken), boyut tutamacı sağ alt köşede */
      const odKutu = (sk, ad, ic) => {
        const k = u.el(`<section class="od-kutu" data-sk="${sk}" aria-label="${u.esc(ad)}">${KD.tasiBtn(ad)}${KD.boyutBtn(ad)}</section>`);
        k.insertBefore(ic, k.querySelector('.boyut-btn'));
        sira.appendChild(k);
        return k;
      };
      odKutu('od-ozet', 'Ödeme özeti', GT.ozet.kutu(ay, 'odeme', { vurgu: true, sekmeler: [{ anahtar: 'odeme', yazi: '💳 Botaş ödemeleri' }, { anahtar: 'sm3', yazi: '🔥 Sm3 alışları' }] }));
      odKutu('od-cng-ozet', 'LNG / CNG özeti', GT.ozet.kutu(ay, 'cng'));
      odKutu('od-toplam', 'Botaş + LNG / CNG özeti', GT.ozet.kutu(ay, 'toplam'));
      odKutu('od-trend', 'Aylık ödeme trendi', GT.ozet.trend(ay, { baslik: '📈 Aylık ödeme trendi', olcu: 'odeme' }));

      // ayrıntı ve işaretleme
      const rz = u.birimRozet('tl', 'KDV dahil', true);
      const k1 = u.el(`<div class="kart"><h3>🔥 Botaş ödemeleri <span class="ku-birim">${rz}</span> <span class="soluk kucuk">dönem faturası + net fiyat farkı · kutucuk = ödendi</span><span class="araclar"></span></h3>${botasTablo(ay, kilit)}</div>`);
      const k2 = u.el(`<div class="kart"><h3>🚚 LNG / CNG ödemeleri <span class="ku-birim">${rz}</span> <span class="soluk kucuk">kutucuk = ödendi</span><span class="araclar"></span></h3>${cngTablo(ay, kilit)}</div>`);
      k1.querySelector('.araclar').appendChild(GT.paylas.buton(() => botasModel(ay)));
      k2.querySelector('.araclar').appendChild(GT.paylas.buton(() => cngModel(ay)));
      const rv = h.revizeTum().filter((x) => x.rec.mDonem === ay);
      const odenmedi = rv.filter((x) => u.trLower(x.rec.odeme) !== 'ödendi');
      const k3 = u.el(`<div class="kart"><h3>✏️ Revize kayıtları <span class="araclar"><button class="btn kucuk">Revize sayfasına git</button></span></h3>
        <p>${u.ayAd(ay)} muhasebe dönemine ait <b>${rv.length}</b> revize kaydı var; <b>${odenmedi.length}</b> kaydın ödemesi işaretlenmedi (${u.fmt(u.sum(odenmedi, (x) => x.h.kdvli))} TL, KDV dahil).</p></div>`);
      k3.querySelector('button').onclick = () => { app.durum.revize = Object.assign(app.durum.revize || {}, { mDonem: ay, odeme: 'Ödenmedi' }); app.git('revize'); };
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
      odKutu('od-botas', 'Botaş ödemeleri', k1);
      odKutu('od-lng', 'LNG / CNG ödemeleri', k2);
      odKutu('od-revize', 'Revize kayıtları', k3);
      // aylara / yıllara göre ödemeler (ana sayfadan buraya taşındı; kullanıcı istedi): şirket / tedarikçi seçimi, "Aylar" / "Yıllar yan yana"
      odKutu('od-ayl-botas', 'Aylara / yıllara göre Botaş ödemeleri', GT.odemeAylik.botasKart(ay, null, [ay]));
      odKutu('od-ayl-cng', 'Aylara / yıllara göre LNG / CNG ödemeleri', GT.odemeAylik.cngKart(ay, null, [ay]));
      kok.appendChild(sira);
      kap.appendChild(kok);
      KD.siralanabilir(sira, 'od');
      KD.boyutlanabilir(sira);
      KD.boyutIzle(kok);
      // ana sayfadaki "Ayrıntı →" düğmesinden gelindiyse LNG/CNG tablosuna (fiyat farkı sütunu) in
      const od = app.durum.odemeler;
      if (od && od.odak === 'cng') { delete od.odak; setTimeout(() => k2.scrollIntoView({ block: 'start' }), 0); } // sayfa geçişindeki "en üste kaydır"dan sonra çalışsın
    },
  };
})();
