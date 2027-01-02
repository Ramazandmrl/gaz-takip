/* Gaz Takip Programı - Ayarlar › Satış veri grupları (kar merkezleri, tarife tipleri, hesap sınıfları, hesaplar, eşleştirme) ve Tüketim limitleri (v50, v83)
   - Kar merkezleri: SAP'deki kodlar ve adlar; değiştirilebilir (js/km.js). Gaz satışları kodların yanında bu adları gösterir.
   - Tüketim limitleri: konutta 1. kademenin il il, ay ay üst sınırı (js/limit-il.js, Güncelle: js/limit-cek.js); önce bizim şirketler, sonra 81 il */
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
  function kmCiz(kap) {
    if (!K.liste().length) {
      const b = u.el('<div class="yukleniyor">Kar merkezleri okunuyor…</div>'); kap.appendChild(b);
      K.getir().then((ok) => {
        if (!b.isConnected) return;
        if (ok) { GT.app.ciz(); return; }
        b.replaceWith(u.el('<div class="kart bs-bilgi"><h3>Kar merkezleri bu cihazda yok</h3><p>Liste bilgisayardaki programda durur. Orada bir satır değiştirilip kaydedilirse burada da görünür.</p></div>'));
      });
      return;
    }
    const d = D(), tum = K.liste(), kodlar = [...new Set(tum.map((x) => x.sirket))].sort((a, b) => (a || 'z').localeCompare(b || 'z'));
    if (!kodlar.includes(d.kmSirket)) d.kmSirket = null;
    const sAd = (k) => (k ? `${k} ${GT.satis.sirketAd(k)}` : 'Genel'), yz = (v) => String(v === null || v === undefined ? '' : v).trim();
    const uyar = (x) => { const q = kucuk(d.kmAra).trim(); return (d.kmSirket === null || d.kmSirket === undefined || x.sirket === d.kmSirket) && (!q || kucuk(`${x.kod} ${x.ad} ${x.il} ${x.sap}`).includes(q)); };
    const ust = u.el(`<div><div class="cizgi-ara km-ara"><input type="search" placeholder="Kod, ad, il ara" aria-label="Kar merkezi ara" value="${u.esc(d.kmAra || '')}">${K.kayitli() && !GT.app.telSalt && GT.yetki.var('satisgrup', 'd') && GT.yetki.var('satisgrup', 's') ? '<button type="button" class="btn" data-i="sap">SAP listesine dön</button>' : ''}<button type="button" class="btn" data-i="xl">⬇ Excel</button><span class="km-pay"></span></div>
      <div class="km-cip" role="group" aria-label="Şirket">${[[null, 'Tümü']].concat(kodlar.map((k) => [k, sAd(k)])).map(([k, a], i) => `<button type="button" class="kd-cip${(d.kmSirket ?? null) === k ? ' aktif' : ''}" data-n="${i}" aria-pressed="${(d.kmSirket ?? null) === k}">${u.esc(a)} <small>${k === null ? tum.length : tum.filter((x) => x.sirket === k).length}</small></button>`).join('')}</div></div>`);
    const say = new Map(); tum.forEach((x) => { const a = x.sirket + '|' + kucuk(x.ad); say.set(a, (say.get(a) || 0) + 1); });
    GT.tanimListe.ciz(kap, {
      id: 'kar-merkezleri', yk: 'satisgrup', ad: 'Kar merkezleri', tekil: 'kar merkezi', veri: () => K.liste(), anahtar: (r) => String(r.kod), sakla: (l) => K.sakla(l), ust, suz: uyar, yok: 'Bu aramaya uyan kar merkezi yok',
      sira: (a, b) => String(a.kod).localeCompare(String(b.kod), 'tr', { numeric: true }),
      sutunlar: () => [
        { b: 'Kod', k: 'kod', tip: 'text', w: 80, yer: 'Kod' }, { b: 'Kar merkezi', k: 'ad', tip: 'text', w: 190, yer: 'Ad' },
        { b: 'Şirket', k: 'sirket', tip: 'sel', w: 170, sec: () => kodlar.filter(Boolean).map((k) => ({ v: k, y: sAd(k) })), fmt: (v) => (v ? sAd(v) : '') },
        { b: 'İl', k: 'il', tip: 'text', w: 120, yer: 'İl' }, { b: "SAP'deki yazım", k: 'sap', tip: 'roText', w: 220, al: (r) => (r.sap || '') + (say.get(r.sirket + '|' + kucuk(r.ad)) > 1 ? ' · ad iki kodda var' : '') },
      ],
      bos: () => ({ kod: '', ad: '', sirket: d.kmSirket || '', il: '', sap: '' }),
      dogrula: (r, l) => (!yz(r.kod) || !yz(r.ad) ? 'Kod ve ad boş olamaz' : l.some((x) => yz(x.kod) === yz(r.kod)) ? `${r.kod} kodu listede var` : ''),
      topla: (r) => { for (const k of ['kod', 'ad', 'sirket', 'il']) r[k] = yz(r[k]); },
      not: `Kodlar ve adlar SAP'den okundu${K.okundu() ? ` (${K.okundu().split('-').reverse().join('.')})` : ''}${K.kayitli() ? '; liste burada değiştirilmiş' : ''}. Gaz satışları kar merkezi kodunun yanında buradaki adı gösterir.`,
    }, GT.app.ay);
    const inp = ust.querySelector('input');
    inp.oninput = u.debounce(() => { d.kmAra = inp.value; GT.tanimListe.yenile(); }, 200);
    ust.querySelector('.km-cip').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.n; d.kmSirket = n ? kodlar[n - 1] : null; GT.app.ciz(); };
    const satir = () => tum.filter(uyar).map((x) => [x.kod, x.ad, x.sirket ? sAd(x.sirket) : '', x.il, x.sap]);
    const kapsam = () => (d.kmSirket === null || d.kmSirket === undefined ? 'Bütün şirketler' : sAd(d.kmSirket));
    ust.querySelector('.km-ara').onclick = async (e) => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      if (b.dataset.i === 'sap') {
        if (!(await u.onay("Burada yapılan değişiklikler silinsin ve SAP'den okunan liste geri gelsin mi?", { evet: 'Listeyi geri getir', tehlike: true }))) return;
        await K.sapDon(); GT.app.ciz();
      } else {
        GT.xlsx.indir('Kar-Merkezleri', [{ ad: 'Kar merkezleri', satirlar: [kmKolon].concat(satir()), baslikSatiri: 0, genislik: [10, 26, 22, 18, 26] }]);
        u.toast('Excel dosyası indirildi', 'ok');
      }
    };
    ust.querySelector('.km-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'Kar merkezleri', vurgu: kapsam(), alt: "SAP'den okunan kodlar ve adlar", bolumler: [{ kolonlar: kmKolon.map((ad) => ({ ad, sol: true })), satirlar: satir().map((h) => ({ h })) }], dosya: 'kar-merkezleri' })));
  }

  // ---------------------------------------------------------------------
  //  Tüketim limitleri
  // ---------------------------------------------------------------------
  /** Yalova ve Çorlu'nun ilçeleri satış raporlarından; SAP'de ayrı kar merkezi kodları yok */
  const ILCE = { 7100: { Tekirdağ: ['Çorlu', 'Ergene', 'Marmaraereğlisi'] }, 7200: { Yalova: ['Yalova Merkez', 'Altınova', 'Armutlu', 'Çınarcık', 'Çiftlikköy', 'Termal'], Bursa: ['Orhangazi'], Kocaeli: ['Karamürsel'] } };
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
  const sayi = (v) => (v === null ? '–' : u.fmt(v, 2)), ayBas = (a) => `${AY3[+a.slice(5) - 1]} ${a.slice(0, 4)}`;
  /** Ayın altındaki küçük yazı: yeni listesi olan ayda 12 aylık listedeki eski değer */
  const eski = (il, a) => (L.yeniMi(a) ? L.taban[il][+a.slice(5) - 1] : null);
  function tabloHtml(ilk, satirlar) {
    const ay = L.aylar(), yn = L.yeniAy(), sn = (a) => [a === yn ? 'lim-bu' : '', L.yeniMi(a) ? 'lim-yeni' : ''].filter(Boolean).join(' ');
    return `<div class="bs-sar"><table class="bs-t lim-t"><thead><tr>${ilk.map((a) => `<th scope="col" class="sol">${a}</th>`).join('')}${ay.map((a) => `<th scope="col" class="o-sm3 ${sn(a)}">${ayBas(a)}${L.yeniMi(a) ? '<span class="kd">yeni liste</span>' : ''}</th>`).join('')}</tr></thead><tbody>${satirlar.map((s) => `<tr${s.sinif ? ` class="${s.sinif}"` : ''}>${s.sol.map((x, i) => `<${i ? 'td' : 'th scope="row"'} class="sol${i === 2 ? ' lim-ilce' : ''}">${x}</${i ? 'td' : 'th'}>`).join('')}${ay.map((a) => `<td class="${sn(a)}">${sayi(L.deger(s.il, a))}${L.yeniMi(a) ? `<span class="kd">${sayi(eski(s.il, a))}</span>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const kaynakYazi = () => `Botaş / EPDK listeleri, Sm3 / ay. 12 aylık liste 4 Nisan 2026'dan geçerli${Object.keys(L.guncel).length ? `; ${Object.keys(L.guncel).sort().map((a) => u.ayAd(a)).join(', ')} için yeni liste` : ''}.`;
  const model = (baslik, kol, satirlar, dosya) => ({ ust: GT.ozet.baslik(), baslik, vurgu: 'Konut 1. Kademe, Sm3 / ay', alt: kaynakYazi(), bolumler: [{ kolonlar: kol.map((ad) => ({ ad, sol: true })).concat(L.aylar().map((a) => ({ ad: ayBas(a), alt: L.yeniMi(a) ? 'yeni liste' : 'Sm3' }))), satirlar: satirlar.map((s) => ({ h: s.duz.concat(L.aylar().map((a) => sayi(L.deger(s.il, a)))) })) }], dosya });
  const xl = (baslik, kol, satirlar) => ({ ad: baslik.slice(0, 31), satirlar: [[{ v: baslik, s: 'kalin' }], [kaynakYazi()], [], kol.concat(L.aylar().map((a) => ayBas(a) + (L.yeniMi(a) ? ' (yeni)' : '')))].concat(satirlar.map((s) => s.duz.concat(L.aylar().map((a) => ({ v: L.deger(s.il, a), s: 'sayi' }))))), baslikSatiri: 3, genislik: kol.map((_, i) => (i === 2 ? 46 : 20)).concat(L.aylar().map(() => 13)) });

  /** İlk üç ilçe yazar, tamamı üzerine gelince ve Excel'de */
  const ilceKisa = (l) => (l.length > 4 ? `<span title="${u.esc(l.join(', '))}">${u.esc(l.slice(0, 3).join(', '))} <small>+${l.length - 3}</small></span>` : u.esc(l.join(', ')));

  /** Kurallar ve resmî belgeler (v83, kullanıcı istedi: "detayını linke bağla") */
  function limitAyrinti() {
    u.modal({ baslik: 'Tüketim limitleri: ayrıntı ve kaynak', icerik: `<div class="lim-kural"><p><b>Konutta 1. Kademe'nin aylık üst sınırı.</b></p>
      <ul><li>Limit <b>il ve ay</b> bazındadır. İlçe için ayrı limit yok; ilçe, bağlı olduğu ilin limitini kullanır.</li>
      <li>Ayın tüketimi limiti aşarsa o ayki tüketimin <b>tamamı</b> 2. Kademe fiyatından faturalanır.</li>
      <li>Merkezi sistemde toplam tüketim daire sayısına bölünür. Günlük limit = aylık limit ÷ ayın gün sayısı.</li>
      <li>Muaf olanlar: ibadethane, cemevi, Kur'an kursu, kendi sayacı olan şehit ve gazi aileleri.</li></ul>
      <p><b>Botaş'ın belgeleri</b></p><ul>${L.kaynak.map(([a, b]) => `<li><a href="${b}" target="_blank" rel="noopener">${u.esc(a)}</a></li>`).join('')}<li><a href="https://www.botas.gov.tr/Sayfa/tarifeler/9" target="_blank" rel="noopener">Botaş tarifeler sayfası</a></li></ul>
      <p><b>Güncelle düğmesi</b></p><p>Botaş'ın sitesi programla okunmaya izin vermediği için listeyi 81 il için yayımlayan <a href="${L.SAYFA.url}" target="_blank" rel="noopener">${L.SAYFA.ad}</a> okunur. 02.01.2027'de bu sayfa ile Botaş listeleri karşılaştırıldı, 972 rakamın tamamı aynıydı. Yeni rakamlar önce gösterilir, Kaydet'e basınca yazılır.</p></div>` });
  }
  function limitCiz(kap) {
    if (!K.liste().length) K.getir().then((ok) => { if (ok && kap.isConnected) GT.app.ciz(); });
    const B = bizim().map((s) => ({ ...s, sinif: s.baska ? 'lim-baska' : '', sol: [`<i class="bs-nk" style="background:${GT.satis.sirketRenk(s.kod)}"></i>${s.kod}<span class="kd">${u.esc(s.ad)}</span>`, u.esc(s.il) + (s.baska ? '<sup class="bs-dip">(1)</sup>' : ''), ilceKisa(s.ilce)], duz: [`${s.kod} ${s.ad}`, s.il, s.ilce.join(', ')] }));
    const d = D(), iller = Object.keys(L.taban), bizimIl = new Set(B.map((s) => s.il)), yn = L.yeniAy(), son = L.sonBakis(), I = GT.simge;
    const S = iller.map((il) => ({ il, sinif: bizimIl.has(il) ? 'lim-biz' : '', sol: [u.esc(il)], duz: [il] }));
    const baska = B.filter((s) => s.baska);
    const ust = u.el(`<div class="tn-ust lim-ust"><div class="lim-dur"><b>${u.ayAd(yn)}</b><span>${L.yeniMi(yn) ? 'yeni liste geçerli' : 'Botaş’ın 12 aylık listesi geçerli, bu ay için yeni liste yok'}</span></div><span class="tn-sag">${son ? `<small>Son bakış ${u.tarih(son)} ${u.saat(new Date(son))}</small>` : ''}<button type="button" class="y-dugme" data-l="ayr">${I('bag')}Ayrıntı ve Kaynak</button><button type="button" class="y-dugme" data-l="xl">${I('excel')}Excel</button>${GT.app.telSalt || !GT.yetki.var('limit', 'd') ? '' : `<button type="button" class="y-dugme dolu" data-l="gun">${I('yenile')}Güncelle</button>`}</span></div>`);
    ust.onclick = async (e) => {
      const b = e.target.closest('[data-l]'); if (!b || b.disabled) return;
      if (b.dataset.l === 'ayr') { limitAyrinti(); return; }
      if (b.dataset.l === 'xl') { GT.xlsx.indir('Tuketim-Limitleri', [xl('Bizim şirketlerimiz', ['Şirket', 'İl', 'Kar merkezi / ilçe'], B), xl('Bütün iller', ['İl'], S)]); u.toast('Excel dosyası indirildi: 2 sayfa', 'ok'); return; }
      b.disabled = true; b.innerHTML = `${I('yenile', 'don')}Okunuyor`;
      const r = await L.guncelle([...bizimIl]);
      if (r.durum === 'ayni') u.toast(`Yeni liste yok; ${u.ayAd(yn)} limitleri güncel`, 'ok');
      if (kap.isConnected) GT.app.ciz();
    };
    const bk = u.el(`<section class="kart bs-kart"><div class="bs-bas"><h3>Bizim şirketlerimiz</h3><span class="bs-pay"></span></div>${tabloHtml(['Şirket', 'İl', 'Kar merkezi / ilçe'], B)}<p class="lim-not">Sm3 / ay. Yeni listesi olan ayda alttaki küçük rakam 12 aylık listedeki eski değerdir.${baska.length ? ` <b>(1)</b> ${baska.map((s) => `${s.ilce.join(', ')} ${s.il} iline bağlı`).join('; ')}. Satış fiyatı Excel'inde ve Fiyatlar sayfasında ${u.esc(baska[0].ad)} şirketinin tamamı için ${u.esc(GT.tarife.konutIli(baska[0].ad))} limiti kullanılıyor; kurala göre bu ilçelerde kendi ilinin limiti geçerli. Hangisinin uygulandığı şirkete sorulmalı.` : ''}</p></section>`);
    const ik = u.el(`<section class="kart bs-kart"><div class="bs-bas"><h3>Bütün iller</h3><input type="search" class="lim-ara" placeholder="İl ara" aria-label="İl ara" value="${u.esc(d.limAra || '')}"><span class="bs-pay"></span></div><div class="lim-il"></div></section>`);
    const ilSec = () => S.filter((s) => kucuk(s.il).includes(kucuk(d.limAra).trim()));
    const ilCiz = () => { const l = ilSec(); ik.querySelector('.lim-il').innerHTML = l.length ? tabloHtml(['İl'], l) : '<p class="bs-bos">Bu aramaya uyan il yok.</p>'; };
    ilCiz();
    const inp = ik.querySelector('.lim-ara'); inp.oninput = u.debounce(() => { d.limAra = inp.value; ilCiz(); }, 150);
    bk.querySelector('.bs-pay').appendChild(GT.paylas.buton(() => model('Tüketim limitleri · bizim şirketlerimiz', ['Şirket', 'İl', 'Kar merkezi / ilçe'], B, 'tuketim-limitleri')));
    ik.querySelector('.bs-pay').appendChild(GT.paylas.buton(() => model('Tüketim limitleri · bütün iller', ['İl'], ilSec(), 'tuketim-limitleri-iller')));
    kap.append(ust, bk, ik);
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
      K.getir().then(() => { if (!b.isConnected) return; if (K.eslesme()) GT.app.ciz(); else b.replaceWith(u.el('<div class="kart bs-bilgi"><h3>Bu bilgi yalnız bilgisayardaki programda</h3><p>Botaş Satışları verisi telefona gönderilmiyor.</p></div>')); });
      return;
    }
    const T = eslesmeTablolari(e), ar = u.el('<div class="cizgi-ara"><button class="btn">⬇ Excel</button></div>');
    ar.append(u.el('<span class="kucuk soluk">Gaz satışlarında eski yılların ve boş alanların hangi koda, kademeye ve sınıfa yazıldığı.</span>'));
    ar.querySelector('button').onclick = () => { GT.xlsx.indir('Satis-Eslestirme', T.map((t) => ({ ad: t.ad.slice(0, 31), satirlar: [[{ v: t.ad, s: 'kalin' }], [t.not], [], t.kol].concat(t.sat), baslikSatiri: 3, genislik: t.kol.map((_, i) => Math.min(60, Math.max(14, ...t.sat.map((r) => String(r[i]).length + 2)))) }))); u.toast(`Excel dosyası indirildi: ${T.length} sayfa`, 'ok'); };
    kap.appendChild(ar);
    for (const t of T) {
      const sag = t.sag === undefined ? 99 : t.sag;
      const k = u.el(`<section class="kart bs-kart es-kart"><div class="bs-bas"><h3>${u.esc(t.ad)}</h3><span class="bs-pay"></span></div><div class="bs-sar"><table class="bs-t"><thead><tr>${t.kol.map((a, i) => `<th scope="col" class="${i < sag ? 'sol' : ''}">${u.esc(a)}</th>`).join('')}</tr></thead><tbody>${t.sat.map((r, n) => `<tr${t.grup && n && t.sat[n - 1][0] !== r[0] ? ' class="es-yeni"' : ''}>${r.map((x, i) => `<${i ? 'td' : 'th scope="row"'} class="${i < sag ? 'sol' : ''}${t.uzun === i ? ' es-uzun' : ''}">${t.grup && !i && n && t.sat[n - 1][0] === x ? '' : u.esc(x)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table></div><p class="lim-not">${u.esc(t.not)}</p></section>`);
      k.querySelector('.bs-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: t.ad, vurgu: 'Botaş Satışları eşleştirme', alt: t.not, bolumler: [{ kolonlar: t.kol.map((ad, i) => ({ ad, sol: i < sag })), satirlar: t.sat.map((h) => ({ h })) }], dosya: 'satis-eslestirme' })));
      kap.appendChild(k);
    }
  }

  // ---------------------------------------------------------------------
  //  Satış veri grupları (v83, kullanıcı istedi: "satış datalarında hesap sınıfları ve diğer veri gruplarını da Ayarlar'a getir, tek başlık altına")
  // ---------------------------------------------------------------------
  const GRUP = [['km', 'Kar Merkezleri'], ['tt', 'Tarife Tipleri'], ['hs', 'Hesap Sınıfları'], ['ah', 'Ana Hesaplar'], ['sah', 'SKB Hesapları'], ['esleme', 'Satış Eşleştirme']];
  const aySut = [{ b: 'İlk ay', k: 'ilk', tip: 'roText', w: 110, fmt: (v) => (v ? u.ayAd(v) : '') }, { b: 'Son ay', k: 'son', tip: 'roText', w: 110, fmt: (v) => (v ? u.ayAd(v) : '') }, { b: 'Ay sayısı', k: 'ay', tip: 'num', d: 0, w: 80, duzen: () => false }];
  /** Rapordan gelen gruplar: kod ve aylar okunur, yalnız programda görünen ad değişir */
  function grupListe(kap, alan, ad) {
    const X = GT.satis, hesap = alan === 'ah' || alan === 'sah', A = () => GT.S.ana;
    const oz = (k) => (alan === 'tt' ? X.tarifeOz(k) : hesap ? '' : k), simdi = (k) => (alan === 'tt' ? X.tarifeAd(k) : hesap ? GT.h.hesapAd(k) : X.sinifAd(k));
    const sira = alan === 'tt' ? (a, b) => X.TARIFE.indexOf(a.k) - X.TARIFE.indexOf(b.k) : hesap ? (a, b) => a.k.localeCompare(b.k) : (a, b) => u.karsilastir(a.k, b.k);
    GT.tanimListe.ciz(kap, {
      id: 'satis-' + alan, yk: 'satisgrup', ad, tekil: alan === 'hs' ? 'hesap sınıfı' : alan === 'tt' ? 'tarife tipi' : 'hesap', anahtar: (r) => r.k, sira, silme: false,
      veri: () => X.gruplarAlan(alan).map((x) => Object.assign({}, x, { ad: simdi(x.k) })),
      sutunlar: () => (hesap ? [
        { b: 'Hesap', k: 'k', tip: 'roText', w: 110 }, { b: 'Hesap adı', k: 'ad', tip: 'text', w: 300, yer: 'Hesap adı' },
        { b: 'Kademe', k: '_kd', tip: 'roText', w: 90, al: (r) => (X.hesapKademe(r.k) ? `${X.hesapKademe(r.k)}. Kademe` : '') }, { b: 'Tür', k: '_tr', tip: 'roText', w: 110, al: (r) => u.ilkB(X.hesapTur(r.k)) },
      ] : [{ b: 'Raporda yazan', k: 'k', tip: 'roText', w: 300 }, { b: 'Programda görünen ad', k: 'ad', tip: 'text', w: 300, yer: 'Görünen ad', html: (v) => u.esc(u.baslikYaz(v)) }]).concat(aySut),
      uygula({ duz }) {
        const hedef = hesap ? A().hesapAd : ((A().satisAd = A().satisAd || {})[alan] = A().satisAd[alan] || {});
        for (const s of duz) { const v = String(s.r.ad || '').trim(); if (!v || v === oz(s.r.k)) delete hedef[s.r.k]; else hedef[s.r.k] = v; }
        GT.store.anaDegisti();
      },
      not: `${hesap ? 'Hesap kodunun üçüncü bölümü kademedir: 600.01.03.020 → 3. Kademe, ticarethane.' : 'Ad boş bırakılırsa raporda yazan görünür.'} Liste tahakkuk raporlarından gelir; raporda yeni bir ${hesap ? 'hesap' : 'grup'} çıkınca buraya kendiliğinden eklenir.`,
    }, GT.app.ay);
  }
  const yokKart = (ne) => u.el(`<div class="kart bs-bilgi"><h3>Bu liste yalnız bilgisayardaki programda</h3><p>${ne}</p></div>`);
  function satisGrup(kap) {
    const d = D(); if (!GRUP.some(([k]) => k === d.satisGrup)) d.satisGrup = 'km';
    const sek = u.el(`<div class="sekmeler tn-sek" role="group" aria-label="Satış veri grupları">${GRUP.map(([k, a]) => `<button type="button" data-g="${k}" class="${k === d.satisGrup ? 'aktif' : ''}" aria-pressed="${k === d.satisGrup}">${a}</button>`).join('')}</div>`), alan = u.el('<div></div>');
    sek.onclick = (e) => { const b = e.target.closest('button'); if (b) { d.satisGrup = b.dataset.g; GT.app.ciz(); } };
    kap.append(sek, alan);
    const g = d.satisGrup;
    if (g === 'km') { kmCiz(alan); return; }
    if (g === 'esleme') { eslesmeCiz(alan); return; }
    if (GT.satis.var()) { grupListe(alan, g, GRUP.find(([k]) => k === g)[1]); return; }
    const b = u.el('<div class="yukleniyor">Satış verisi okunuyor…</div>'); alan.append(b);
    GT.satis.getir().then((ok) => { if (!b.isConnected) return; if (ok) GT.app.ciz(); else b.replaceWith(yokKart('Gaz satışları verisi telefona gönderilmiyor.')); });
  }

  GT.tanimEk = { limit: limitCiz, satisGrup };
})();
