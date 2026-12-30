/* Gaz Takip Programı - Tanımlar › Kar merkezleri, Tüketim limitleri ve Satış eşleştirme (v50, kullanıcı istedi)
   - Kar merkezleri: SAP'deki kodlar ve adlar; değiştirilebilir (js/km.js). Botaş Satışları kodların yanında bu adları gösterir.
   - Tüketim limitleri: konutta 1. kademenin il il, ay ay üst sınırı (js/limit-il.js); önce bizim şirketler, sonra 81 il */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, K = GT.km, L = GT.limitIl;
  const D = () => (GT.app.durum.tanimlar = GT.app.durum.tanimlar || {});
  const kucuk = (s) => String(s || '').toLocaleLowerCase('tr');
  const AY3 = u.AYLAR.map((a) => a.slice(0, 3));

  // ---------------------------------------------------------------------
  //  Kar merkezleri
  // ---------------------------------------------------------------------
  const kmKolon = ['Kod', 'Kar merkezi', 'Şirket', 'İl', "SAP'deki yazım"];
  function kmCiz(kap, { form }) {
    if (!K.liste().length) {
      const b = u.el('<div class="yukleniyor">Kar merkezleri okunuyor…</div>'); kap.appendChild(b);
      K.getir().then((ok) => {
        if (GT.app.sayfa !== 'tanimlar' || !b.isConnected) return;
        if (ok) { GT.app.ciz(); return; }
        b.replaceWith(u.el('<div class="kart bs-bilgi"><h3>Kar merkezleri bu cihazda yok</h3><p>Liste bilgisayardaki programda durur. Orada bir satır değiştirilip kaydedilirse burada da görünür.</p></div>'));
      });
      return;
    }
    const d = D(), tum = K.liste(), kodlar = [...new Set(tum.map((x) => x.sirket))].sort((a, b) => (a || 'z').localeCompare(b || 'z'));
    if (!kodlar.includes(d.kmSirket)) d.kmSirket = null;
    const sAd = (k) => (k ? `${k} ${GT.satis.sirketAd(k)}` : 'Genel');
    const sec = () => { const q = kucuk(d.kmAra).trim(); return tum.filter((x) => (d.kmSirket === null || d.kmSirket === undefined || x.sirket === d.kmSirket) && (!q || kucuk(`${x.kod} ${x.ad} ${x.il} ${x.sap}`).includes(q))); };
    kap.appendChild(u.el(`<div class="uyari-kutu mavi">Kodlar ve adlar SAP'den okundu${K.okundu() ? ` (${K.okundu().split('-').reverse().join('.')})` : ''}. Botaş Satışları sayfası kar merkezi kodunun yanında buradaki adı gösterir.${K.kayitli() ? ' <b>Liste burada değiştirilmiş.</b>' : ''}</div>`));
    const ara = u.el(`<div class="cizgi-ara km-ara"><button class="btn ana" data-i="ekle"${GT.app.girisOz()}>＋ Ekle</button><input type="search" placeholder="Kod, ad, il ara" aria-label="Kar merkezi ara" value="${u.esc(d.kmAra || '')}">${K.kayitli() ? `<button class="btn" data-i="sap"${GT.app.girisOz()}>SAP listesine dön</button>` : ''}<button class="btn" data-i="xl">⬇ Excel</button><span class="km-pay"></span></div>`);
    const cipler = u.el(`<div class="km-cip" role="group" aria-label="Şirket">${[[null, 'Tümü']].concat(kodlar.map((k) => [k, sAd(k)])).map(([k, a], i) => `<button type="button" class="kd-cip${(d.kmSirket ?? null) === k ? ' aktif' : ''}" data-n="${i}" aria-pressed="${(d.kmSirket ?? null) === k}">${u.esc(a)} <small>${k === null ? tum.length : tum.filter((x) => x.sirket === k).length}</small></button>`).join('')}</div>`);
    const g = u.el('<div class="km-grid"></div>');
    kap.append(ara, cipler, g);
    const tablo = () => {
      g.innerHTML = '';
      const ayni = new Map(); tum.forEach((x) => { const a = x.sirket + '|' + kucuk(x.ad); ayni.set(a, (ayni.get(a) || 0) + 1); });
      GT.grid.ciz(g, {
        tanim: true, satirlar: sec(), kilitli: false, bos: 'Bu aramaya uyan kar merkezi yok',
        sutunlar: [
          { b: 'Kod', k: 'kod', tip: 'text', w: 80 }, { b: 'Kar merkezi', k: 'ad', tip: 'text', w: 190 },
          { b: 'Şirket', k: 'sirket', tip: 'sel', sec: kodlar.filter(Boolean), bos: true, w: 90 }, { b: 'Şirket adı', k: '_s', tip: 'roText', w: 130 },
          { b: 'İl', k: 'il', tip: 'text', w: 120 }, { b: "SAP'deki yazım", k: 'sap', tip: 'roText', w: 200 }, { b: '', k: '_sil', tip: 'btn', yazi: '🗑', aciklama: 'Sil', tik: async (r) => {
            if (!GT.app.anaKilitli() && !GT.app.duzeltAcik('ana') && !GT.app.yeniSatir(r)) { GT.app.doluUyar(); return; }
            if (!(await u.onay(`"${r.kod} ${r.ad}" listeden silinsin mi?`, { evet: 'Sil', tehlike: true }))) return;
            tum.splice(tum.indexOf(r), 1); K.sakla(tum); GT.app.ciz();
          } },
        ],
        al: (r, s) => (s.k === '_s' ? (r.sirket ? GT.satis.sirketAd(r.sirket) : '') : s.k === 'sap' ? (r.sap || '') + (ayni.get(r.sirket + '|' + kucuk(r.ad)) > 1 ? ' · ad iki kodda var' : '') : r[s.k] === undefined ? null : r[s.k]),
        yaz: (r, s, v) => { r[s.k] = v === null || v === undefined ? '' : String(v).trim(); },
        degisti: () => K.sakla(tum),
      });
    };
    tablo();
    const inp = ara.querySelector('input');
    inp.oninput = u.debounce(() => { d.kmAra = inp.value; tablo(); }, 200);
    cipler.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.n; d.kmSirket = n ? kodlar[n - 1] : null; GT.app.ciz(); };
    const satir = () => sec().map((x) => [x.kod, x.ad, x.sirket ? sAd(x.sirket) : '', x.il, x.sap]);
    const kapsam = () => (d.kmSirket === null || d.kmSirket === undefined ? 'Bütün şirketler' : sAd(d.kmSirket));
    ara.onclick = async (e) => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      if (b.dataset.i === 'ekle') {
        const r = await form('Yeni kar merkezi', [{ b: 'Kod', k: 'kod', zorunlu: true }, { b: 'Ad', k: 'ad', zorunlu: true }, { b: 'Şirket', k: 'sirket', sec: kodlar.filter(Boolean), v: d.kmSirket || '', bos: true }, { b: 'İl', k: 'il' }]);
        if (!r) return;
        if (tum.some((x) => String(x.kod) === r.kod)) { u.bilgi(`${r.kod} kodu listede var.`); return; }
        tum.push({ kod: r.kod, ad: r.ad, sirket: r.sirket || '', il: r.il || '', sap: '' }); tum.sort((x, y) => String(x.kod).localeCompare(String(y.kod), 'tr', { numeric: true }));
        K.sakla(tum); GT.app.ciz();
      } else if (b.dataset.i === 'sap') {
        if (!(await u.onay("Burada yapılan değişiklikler silinsin ve SAP'den okunan liste geri gelsin mi?", { evet: 'Listeyi geri getir', tehlike: true }))) return;
        await K.sapDon(); GT.app.ciz();
      } else if (b.dataset.i === 'xl') {
        GT.xlsx.indir('Kar-Merkezleri', [{ ad: 'Kar merkezleri', satirlar: [kmKolon].concat(satir()), baslikSatiri: 0, genislik: [10, 26, 22, 18, 26] }]);
        u.toast('Excel dosyası indirildi', 'ok');
      }
    };
    ara.querySelector('.km-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'Kar merkezleri', vurgu: kapsam(), alt: "SAP'den okunan kodlar ve adlar", bolumler: [{ kolonlar: kmKolon.map((ad) => ({ ad, sol: true })), satirlar: satir().map((h) => ({ h })) }], dosya: 'kar-merkezleri' })));
  }

  // ---------------------------------------------------------------------
  //  Tüketim limitleri
  // ---------------------------------------------------------------------
  /** Yalova ve Çorlu'nun ilçeleri satış raporlarından; SAP'de ayrı kar merkezi kodları yok */
  const ILCE = { 7100: { Tekirdağ: ['Çorlu', 'Ergene', 'Marmaraereğlisi'] }, 7200: { Yalova: ['Yalova Merkez', 'Altınova', 'Armutlu', 'Çınarcık', 'Çiftlikköy', 'Termal'], Bursa: ['Orhangazi'], Kocaeli: ['Karamürsel'] } };
  const gAy = Object.keys(L.guncel).sort(), yil = gAy[gAy.length - 1].slice(0, 4), N12 = AY3.map((_, i) => 12 - i);
  const ayKod = (m) => `${yil}-${String(m).padStart(2, '0')}`, yeni = (m) => !!L.guncel[ayKod(m)];
  const deger = (il, m) => (yeni(m) ? L.guncel[ayKod(m)][il] : L.taban[il][m - 1]);
  const ilSirasi = (l) => l.filter((x, i) => l.indexOf(x) === i);
  /** Şirket → il satırları: [{ kod, ad, il, ilce: [ad…], baska: şirketin asıl ili değil }] */
  function bizim() {
    const r = [];
    for (const s of GT.h.sirketler()) {
      const kod = String(s.sk), asil = GT.tarife.konutIli(s.ad), ozel = ILCE[kod];
      for (const il of ozel ? Object.keys(ozel) : [asil]) if (L.taban[il]) r.push({ kod, ad: s.ad, il, ilce: ozel ? ozel[il] : ilSirasi(K.sirketin(kod, il).filter((x) => kucuk(x) !== kucuk(il) || il === s.ad)), baska: il !== asil });
    }
    return r;
  }
  const sayi = (v) => u.fmt(v, 2);
  const basliklar = () => N12.map((m) => ({ m, ad: AY3[m - 1], alt: yeni(m) ? `${yil} yeni` : '' }));
  function tabloHtml(ilk, satirlar) {
    return `<div class="bs-sar"><table class="bs-t lim-t"><thead><tr>${ilk.map((a) => `<th scope="col" class="sol">${a}</th>`).join('')}${basliklar().map((b) => `<th scope="col" class="o-sm3${yeni(b.m) ? ' lim-yeni' : ''}">${b.ad}${b.alt ? `<span class="kd">${b.alt}</span>` : ''}</th>`).join('')}</tr></thead><tbody>${satirlar.map((s) => `<tr${s.sinif ? ` class="${s.sinif}"` : ''}>${s.sol.map((x, i) => `<${i ? 'td' : 'th scope="row"'} class="sol${i === 2 ? ' lim-ilce' : ''}">${x}</${i ? 'td' : 'th'}>`).join('')}${N12.map((m) => `<td class="${yeni(m) ? 'lim-yeni' : ''}">${sayi(deger(s.il, m))}${yeni(m) ? `<span class="kd">${sayi(L.taban[s.il][m - 1])}</span>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const kaynakYazi = `Botaş / EPDK listeleri, Sm3 / ay. ${gAy.map((a) => u.ayAd(a)).join(' ve ')} için 26.10.2026 listesi, öteki aylar 4 Nisan 2026 listesi.`;
  const model = (baslik, kol, satirlar, dosya) => ({ ust: GT.ozet.baslik(), baslik, vurgu: 'Konut 1. Kademe, Sm3 / ay', alt: kaynakYazi, bolumler: [{ kolonlar: kol.map((ad) => ({ ad, sol: true })).concat(basliklar().map((b) => ({ ad: b.ad, alt: b.alt || 'Sm3' }))), satirlar: satirlar.map((s) => ({ h: s.duz.concat(N12.map((m) => sayi(deger(s.il, m)))) })) }], dosya });
  const xl = (baslik, kol, satirlar) => ({ ad: baslik.slice(0, 31), satirlar: [[{ v: baslik, s: 'kalin' }], [kaynakYazi], [], kol.concat(basliklar().map((b) => `${b.ad}${b.alt ? ' ' + b.alt : ''}`), gAy.slice().reverse().map((a) => `${AY3[+a.slice(5) - 1]} nisan listesi`))].concat(satirlar.map((s) => s.duz.concat(N12.map((m) => ({ v: deger(s.il, m), s: 'sayi' })), gAy.slice().reverse().map((a) => ({ v: L.taban[s.il][+a.slice(5) - 1], s: 'sayi' }))))), baslikSatiri: 3, genislik: kol.map((_, i) => (i === 2 ? 46 : 20)).concat(N12.map(() => 12), gAy.map(() => 16)) });

  function limitCiz(kap) {
    if (!K.liste().length) K.getir().then((ok) => { if (ok && GT.app.sayfa === 'tanimlar' && D().sekme === 'limit') GT.app.ciz(); });
    const d = D(), B = bizim().map((s) => ({ ...s, sinif: s.baska ? 'lim-baska' : '', sol: [`<i class="bs-nk" style="background:${GT.satis.sirketRenk(s.kod)}"></i>${s.kod}<span class="kd">${u.esc(s.ad)}</span>`, u.esc(s.il) + (s.baska ? '<sup class="bs-dip">(1)</sup>' : ''), u.esc(s.ilce.join(', '))], duz: [`${s.kod} ${s.ad}`, s.il, s.ilce.join(', ')] }));
    const iller = Object.keys(L.taban), bizimIl = new Set(B.map((s) => s.il));
    const I = iller.map((il) => ({ il, sinif: bizimIl.has(il) ? 'lim-biz' : '', sol: [u.esc(il)], duz: [il] }));
    const baska = B.filter((s) => s.baska);
    kap.appendChild(u.el(`<div class="uyari-kutu mavi lim-kural"><b>Konutta 1. Kademe'nin aylık üst sınırı.</b>
      <ul><li>Limit <b>il ve ay</b> bazındadır. İlçe için ayrı limit yok; ilçe, bağlı olduğu ilin limitini kullanır.</li>
      <li>Ayın tüketimi limiti aşarsa o ayki tüketimin <b>tamamı</b> 2. Kademe fiyatından faturalanır.</li>
      <li>Merkezi sistemde toplam tüketim daire sayısına bölünür. Günlük limit = aylık limit ÷ ayın gün sayısı.</li>
      <li>Muaf olanlar: ibadethane, cemevi, Kur'an kursu, kendi sayacı olan şehit ve gazi aileleri.</li></ul>
      <p>Kaynak: ${L.kaynak.map(([a, b]) => `<a href="${b}" target="_blank" rel="noopener">${u.esc(a)}</a>`).join(' · ')}. Satış fiyatı Excel'lerindeki 12 aylık tablolarla karşılaştırıldı (17.12.2026): fark yok.</p></div>`));
    const bk = u.el(`<section class="kart bs-kart"><div class="bs-bas"><h3>Bizim şirketlerimiz</h3><span class="bs-pay"></span></div>${tabloHtml(['Şirket', 'İl', 'Kar merkezi / ilçe'], B)}<p class="lim-not">Yeni listenin aylarında alttaki küçük rakam nisan listesindeki eski değerdir.${baska.length ? ` <b>(1)</b> ${baska.map((s) => `${s.ilce.join(', ')} ${s.il} iline bağlı`).join('; ')}. Satış fiyatı Excel'inde ve Fiyatlar sayfasında ${u.esc(baska[0].ad)} şirketinin tamamı için ${u.esc(GT.tarife.konutIli(baska[0].ad))} limiti kullanılıyor; kurala göre bu ilçelerde kendi ilinin limiti geçerli. Hangisinin uygulandığı şirkete sorulmalı.` : ''}</p></section>`);
    const ik = u.el(`<section class="kart bs-kart"><div class="bs-bas"><h3>Bütün iller</h3><input type="search" class="lim-ara" placeholder="İl ara" aria-label="İl ara" value="${u.esc(d.limAra || '')}"><span class="bs-pay"></span></div><div class="lim-il"></div></section>`);
    const ilSec = () => I.filter((s) => kucuk(s.il).includes(kucuk(d.limAra).trim()));
    const ilCiz = () => { const l = ilSec(); ik.querySelector('.lim-il').innerHTML = l.length ? tabloHtml(['İl'], l) : '<p class="bs-bos">Bu aramaya uyan il yok.</p>'; };
    ilCiz();
    const inp = ik.querySelector('.lim-ara'); inp.oninput = u.debounce(() => { d.limAra = inp.value; ilCiz(); }, 150);
    bk.querySelector('.bs-pay').appendChild(GT.paylas.buton(() => model('Tüketim limitleri · bizim şirketlerimiz', ['Şirket', 'İl', 'Kar merkezi / ilçe'], B, 'tuketim-limitleri')));
    ik.querySelector('.bs-pay').appendChild(GT.paylas.buton(() => model('Tüketim limitleri · bütün iller', ['İl'], ilSec(), 'tuketim-limitleri-iller')));
    const ar = u.el('<div class="cizgi-ara"><button class="btn">⬇ Excel</button></div>');
    ar.querySelector('button').onclick = () => { GT.xlsx.indir('Tuketim-Limitleri', [xl('Bizim şirketlerimiz', ['Şirket', 'İl', 'Kar merkezi / ilçe'], B), xl('Bütün iller', ['İl'], I)]); u.toast('Excel dosyası indirildi: 2 sayfa', 'ok'); };
    kap.append(ar, bk, ik);
  }

  // ---------------------------------------------------------------------
  //  Satış eşleştirme: Botaş Satışları'nda eski yılların ve boş alanların nereye yazıldığı
  // ---------------------------------------------------------------------
  const ESKI_SUTUN = [
    ['Abone, ön ödemeli satış, düzeltme', 'Konut', 'Konut', "2017'de iki kaynakta da olan aylarda Konut + 1. Kademe toplamı (fark %0,01). İcmal ayırmadığı için ticari satış da Konut'ta."],
    ['Önceki yılın Aralık tahakkuku', 'Konut', 'Konut', "2015'e kadar icmal bunu Ocak satışından düşüyor; faturalanan miktar için geri eklendi."],
    ['Sanayi', '2. Kademe', 'Sanayi Diğer', "2014'e kadar olan sütun; Serbest tüketici ile birlikte 2. Kademe'de."],
    ['Serbest tüketici', '2. Kademe', 'Konut', "2017'de iki kaynakta da olan aylarda 2. Kademe (fark %0,05). Hesap sınıfı boş olduğu için Konut."],
    ['Taşıma', 'Taşıma', 'Boru hattı taşımacılığı', "2017'de iki kaynakta da olan aylarda Taşıma ile aynı."],
  ];
  const KURAL_AD = [
    ['tt', 'Tarife tipi boş', 'Konut'], ['ah', 'Ana hesap boş', '1. kademe, 6000101010'], ['sah', 'SKB ana hesabı boş, SKB tutarı var', '1. kademe, 6000201010'], ['hs', 'Hesap sınıfı boş', 'Konut'],
    ['hs-no', 'Hesap sınıfı yerine sözleşme numarası yazılmış', 'Konut'], ['hs-yazim', 'Hesap sınıfı "KONUT" yazılmış', 'Konut'], ['tt-ad', 'Tarife tipi "EKMEK ÜRETİCİLERİ" ya da "İBADETHANE" yazılmış', '1. Kademe'],
  ];
  const KAPSAM = { ab: 'abone', sa: 'sanayi', se: 'serbest tüketici', ta: 'taşıma', oo: 'ön ödemeli' };
  const TUR_SIRA = ['konut', 'ticarethane', 'sanayi', 'OSB', 'elektrik'];
  function eslesmeTablolari(e) {
    const X = GT.satis, rk = (v) => (Math.abs(v) < 0.005 ? '–' : u.fmt(v, 2)), km = (k) => (e.merkez[k] ? `${e.merkez[k]} ${K.ad(e.merkez[k])}` : '');
    const sir = Object.keys(e.ilk).map((k) => {
      const a = e.eskiAd[k], birim = { 2100: ['Aydın', 'Nazilli', 'Söke'], 3200: ['Niğde', 'Nevşehir'] }[k];
      return [k, X.sirketAd(k), a ? a[1] : 'eski adı yok', a ? `${u.ayAd(e.ilk[k])} – ${a[0]}` : `${u.ayAd(e.ilk[k])}'den beri`, birim ? birim.map(km).join(', ') : km(k)];
    });
    const hes = [];
    for (let n = 1; n <= 6; n++) {
      const bul = (l, tur) => l.filter((h) => X.hesapKademe(h) === n && X.hesapTur(h) === tur);
      TUR_SIRA.forEach((tur) => { const a = bul(e.hesap[0], tur), b = bul(e.hesap[1], tur); if (a.length || b.length) hes.push([`${n}. Kademe`, tur, a.join(', '), b.join(', ')]); });
      const ts = bul(e.hesap[0], 'taşıma'); if (ts.length) hes.push([`${n}. Kademe`, 'taşıma', ts.join(', '), 'yok']);
    }
    return [
      { ad: 'Eski şirket adları', not: 'Eski icmallerde şirket adıyla duran satışlar bu kodlara yazıldı. İcmalde ilçe ayrımı yok; miktar şirketin merkez kar merkezinde.', kol: ['Kod', 'Şirket', 'Eski ad', 'Dönem', 'Yazıldığı kar merkezi'], sat: sir },
      { ad: 'Eski icmal sütunları', not: 'Nisan 2017 ve öncesi (Ereğli için Aralık 2017 de) yeni yılların tarife tiplerine çevrildi.', kol: ['İcmaldeki sütun', 'Tarife tipi', 'Hesap sınıfı', 'Dayanak'], sat: ESKI_SUTUN, uzun: 3 },
      { ad: 'Boş ve bozuk alanlar', not: "Hesap sınıfı boş satırların çoğu Yalova ve Çorlu'nun yalnız Sm3 veren aylarından.", kol: ['Raporda', 'Yazıldığı yer', 'Miktar (Sm3)', 'Tutar (TL)', 'SKB (TL)'], sag: 2, sat: KURAL_AD.filter(([k]) => e.kural[k]).map(([k, a, b]) => [a, b, ...e.kural[k].slice(1).map(rk)]) },
      ...(e.eskiTl && e.eskiTl.length ? [{ ad: 'Eski aylarda tutar (TL)', not: "Yıl sonu gaz icmallerinde tutar yok. Tutar o ayın fatura listelerinden alındı: listedeki toplam Sm3 icmaldeki satışla %5'ten az farkla tuttuğunda yazıldı. KDV hariç gaz bedeli; 2017'den önceki listelerde SKB ayrı değil, tutarın içinde. Kapsam: fatura listesinin içerdiği icmal sütunları (parantezde ay sayısı); kapsam dışında kalan satışın tutarı yoktur.", kol: ['Şirket', 'Yıl', 'Tutarı bulunan ay', 'Faturanın kapsadığı satış', 'Tutar (TL)', 'SKB (TL)'], sag: 4, grup: true, uzun: 3,
        sat: e.eskiTl.slice().sort((a, b) => a[0].localeCompare(b[0]) || b[1].localeCompare(a[1])).map(([k, y, n, top, kp, tl, skb]) => [`${k} ${X.sirketAd(k)}`, y, `${n} / ${top}`, Object.entries(kp).sort((a, b) => b[1] - a[1]).map(([a, s]) => `${a.split('+').map((q) => KAPSAM[q] || q).join(' + ')} (${s})`).join(', ') || '–', rk(tl), rk(skb)]) }] : []),
      { ad: 'Ana hesap ve SKB hesapları', not: 'Kademe, hesap kodunun üçüncü bölümüdür: 600.01.03.020 → 3. Kademe, ticarethane. 600.01 satış, 600.02 SKB, 600.03 taşıma. Tarife tipindeki 1. ve 2. Kademe (MALHIZMET1, MALHIZMET2) bundan ayrıdır.', kol: ['Kademe', 'Tür', 'Ana hesap', 'SKB ana hesabı'], sat: hes, grup: true },
    ];
  }
  function eslesmeCiz(kap) {
    const e = K.eslesme();
    if (!e) {
      const b = u.el('<div class="yukleniyor">Eşleştirme okunuyor…</div>'); kap.appendChild(b);
      if (K.liste().length && K.eslesme() === null && !GT.tarife.yerel()) { b.replaceWith(u.el('<div class="kart bs-bilgi"><h3>Bu bilgi yalnız bilgisayardaki programda</h3><p>Botaş Satışları verisi telefona gönderilmiyor.</p></div>')); return; }
      K.getir().then(() => { if (GT.app.sayfa !== 'tanimlar' || !b.isConnected) return; if (K.eslesme()) GT.app.ciz(); else b.replaceWith(u.el('<div class="kart bs-bilgi"><h3>Bu bilgi yalnız bilgisayardaki programda</h3><p>Botaş Satışları verisi telefona gönderilmiyor.</p></div>')); });
      return;
    }
    const T = eslesmeTablolari(e), ar = u.el('<div class="cizgi-ara"><button class="btn">⬇ Excel</button></div>');
    kap.appendChild(u.el('<div class="uyari-kutu mavi">Botaş Satışları sayfasında eski yılların ve boş alanların hangi koda, kademeye ve sınıfa yazıldığı. Sayfada ayrı bir sınıf açılmaz.</div>'));
    ar.querySelector('button').onclick = () => { GT.xlsx.indir('Satis-Eslestirme', T.map((t) => ({ ad: t.ad.slice(0, 31), satirlar: [[{ v: t.ad, s: 'kalin' }], [t.not], [], t.kol].concat(t.sat), baslikSatiri: 3, genislik: t.kol.map((_, i) => Math.min(60, Math.max(14, ...t.sat.map((r) => String(r[i]).length + 2)))) }))); u.toast(`Excel dosyası indirildi: ${T.length} sayfa`, 'ok'); };
    kap.appendChild(ar);
    for (const t of T) {
      const sag = t.sag === undefined ? 99 : t.sag;
      const k = u.el(`<section class="kart bs-kart es-kart"><div class="bs-bas"><h3>${u.esc(t.ad)}</h3><span class="bs-pay"></span></div><div class="bs-sar"><table class="bs-t"><thead><tr>${t.kol.map((a, i) => `<th scope="col" class="${i < sag ? 'sol' : ''}">${u.esc(a)}</th>`).join('')}</tr></thead><tbody>${t.sat.map((r, n) => `<tr${t.grup && n && t.sat[n - 1][0] !== r[0] ? ' class="es-yeni"' : ''}>${r.map((x, i) => `<${i ? 'td' : 'th scope="row"'} class="${i < sag ? 'sol' : ''}${t.uzun === i ? ' es-uzun' : ''}">${t.grup && !i && n && t.sat[n - 1][0] === x ? '' : u.esc(x)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table></div><p class="lim-not">${u.esc(t.not)}</p></section>`);
      k.querySelector('.bs-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: t.ad, vurgu: 'Botaş Satışları eşleştirme', alt: t.not, bolumler: [{ kolonlar: t.kol.map((ad, i) => ({ ad, sol: i < sag })), satirlar: t.sat.map((h) => ({ h })) }], dosya: 'satis-eslestirme' })));
      kap.appendChild(k);
    }
  }

  GT.tanimEk = { km: kmCiz, limit: limitCiz, esleme: eslesmeCiz };
})();
