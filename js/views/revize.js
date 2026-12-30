/* Revize kayıtları: geçmiş aylara ait miktar/tutar düzeltmeleri, fatura düzenleyecek taraf, durum ve ödeme takibi */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const SINIR = 600;
  const EXCEL_SIRASI = ['Şk', 'Şirket', 'Gaz türü', 'Tedarikçi', 'Maliyet Dönemi', 'Dönem', 'Giden SM3', 'Düzeltilen SM3', 'Fark sm3', 'Giden Toplam', 'Düzeltilen Toplam', 'Fark TL', 'Birim fiyat', 'Fatura Rakamı', 'Kdv Dahil', 'Fatura Düzenleyecek', 'Fatura Açıklaması', 'Not', 'Durum', 'Ödeme Durumu', 'Fatura Kod'];

  function durum(ay) {
    const d = (GT.app.durum.revize = GT.app.durum.revize || {});
    if (d.mDonem === undefined) d.mDonem = ay;
    if (d._ay !== ay) { if (d.mDonem && d.mDonem === d._ay) d.mDonem = ay; d._ay = ay; }
    for (const k of ['sirket', 'ted', 'fd', 'durum', 'odeme', 'ara']) if (d[k] === undefined) d[k] = '';
    return d;
  }
  const L = () => GT.S.ana.listeler || {};
  const tedAdlari = () => (GT.S.ana.tedarikciler || []).map((t) => t.ad);
  function tedBul(ad) {
    const k = u.trUpper(String(ad || '').trim());
    if (!k) return '';
    const t = tedAdlari().find((x) => u.trUpper(x) === k || u.trUpper(x).startsWith(k) || k.startsWith(u.trUpper(x)));
    return t || k;
  }
  function sirketBul(ad) {
    const k = u.trLower(String(ad || '').trim());
    return (GT.S.ana.sirketler || []).find((s) => u.trLower(s.ad) === k || String(s.sk) === k) || null;
  }
  function filtrele(dr) {
    const ara = u.trLower(dr.ara);
    return GT.h.revizeTum().filter((x) => {
      const r = x.rec;
      if (dr.mDonem && r.mDonem !== dr.mDonem) return false;
      if (dr.sirket && r.sirket !== dr.sirket) return false;
      if (dr.ted && u.trUpper(r.ted) !== u.trUpper(dr.ted)) return false;
      if (dr.fd && r.fd !== dr.fd) return false;
      if (dr.durum === '(boş)' ? r.durum : dr.durum && r.durum !== dr.durum) return false;
      if (dr.odeme === 'Ödenmedi' ? u.trLower(r.odeme) === 'ödendi' : dr.odeme && r.odeme !== dr.odeme) return false;
      if (ara && !u.trLower([r.sirket, r.ted, r.gaz, r.fd, r.kod, r.durum, r.donem].join(' ')).includes(ara)) return false;
      return true;
    });
  }
  function sonrakiSira(ay) { const d = GT.store.donem(ay); return d ? Math.max(0, ...d.revize.map((r) => r.sira || 0)) + 1 : 1; }
  function kayitEkle(ay, rec) {
    const d = GT.store.donem(ay, true);
    rec.id = rec.id || u.uid();
    rec.mDonem = ay;
    rec.sira = sonrakiSira(ay);
    d.revize.unshift(rec);
  }
  function tasi(x, yeniAy) {
    const eski = GT.store.donem(x.ay);
    if (eski) { const i = eski.revize.indexOf(x.rec); if (i >= 0) eski.revize.splice(i, 1); GT.store.donemDegisti(x.ay); }
    const d = GT.store.donem(yeniAy, true);
    x.rec.mDonem = yeniAy;
    d.revize.unshift(x.rec);
    x.ay = yeniAy;
  }

  // ---------- kayıt formu ----------
  const DURUM_ALANI = ['odeme', 'durum', 'kod'];
  async function kayitFormu(ay, mevcut) {
    if (!GT.app.anaKontrol()) return;
    if (mevcut && !GT.app.kilitKontrol(mevcut.ay)) return;
    const r = mevcut ? mevcut.rec : { mDonem: ay, donem: u.ayKaydir(ay, -2), gaz: 'CNG', durum: '', odeme: '' };
    const ic = u.el(`<div class="form">
      <label>Maliyet (muhasebe) dönemi<input type="month" name="mDonem" value="${u.esc(r.mDonem || ay)}"></label>
      <label>Gaz dönemi (düzeltilen ay)<input type="month" name="donem" value="${u.esc(r.donem || '')}"></label>
      <label>Şirket<select name="sirket">${u.secenekler((GT.S.ana.sirketler || []).map((s) => s.ad), r.sirket, 'Seçin')}</select></label>
      <label>Tedarikçi<select name="ted">${u.secenekler(tedAdlari(), tedBul(r.ted), 'Seçin')}</select></label>
      <label>Gaz türü<select name="gaz">${u.secenekler(L().gazTuru || [], r.gaz)}</select></label>
      <label>Fatura düzenleyecek<select name="fd">${u.secenekler(L().faturaDuzenleyecek || [], r.fd, '')}</select></label>
      <label>Giden (gönderilen) Sm3<input type="text" inputmode="decimal" name="gs" value="${u.fmt(r.gs, 2)}"></label>
      <label>Düzeltilen Sm3<input type="text" inputmode="decimal" name="ds" value="${u.fmt(r.ds, 2)}"></label>
      <label>Giden toplam TL<input type="text" inputmode="decimal" name="gt" value="${u.fmt(r.gt, 2)}"></label>
      <label>Düzeltilen toplam TL<input type="text" inputmode="decimal" name="dt" value="${u.fmt(r.dt, 2)}"></label>
      <label>Durum<select name="durum">${u.secenekler(L().durum || [], r.durum, '')}</select></label>
      <label>Ödeme durumu<select name="odeme">${u.secenekler(L().odemeDurumu || [], r.odeme, '')}</select></label>
      <label>Fatura kod<input type="text" name="kod" value="${u.esc(r.kod || '')}"></label>
      <label class="genis soluk hesapBilgi"></label></div>`);
    const bilgi = () => {
      const v = (n) => u.parseNum(ic.querySelector(`[name=${n}]`).value) || 0;
      const fs = v('ds') - v('gs'), ft = v('dt') - v('gt');
      ic.querySelector('.hesapBilgi').innerHTML = `Fark Sm3: <b>${u.fmt(fs)}</b> · Fark TL (fatura): <b>${u.fmt(ft)}</b> · KDV dahil: <b>${u.fmt(ft * (1 + GT.h.kdv()))}</b>`;
    };
    const sonuc = await u.modal({
      baslik: mevcut ? 'Revize kaydını düzenle' : 'Yeni revize kaydı', icerik: ic,
      acilinca: (c) => { bilgi(); c.addEventListener('input', bilgi); },
      butonlar: [{ yazi: 'Vazgeç', deger: null }, {
        yazi: '💾 Kaydet', tip: 'ana',
        dogrula: (c) => {
          const f = (n) => c.querySelector(`[name=${n}]`).value;
          if (!f('sirket') || !f('ted')) { u.toast('Şirket ve tedarikçi seçin', 'hata'); return false; }
          if (!/^\d{4}-\d{2}$/.test(f('mDonem'))) { u.toast('Maliyet dönemi seçin', 'hata'); return false; }
          for (const n of ['gs', 'ds', 'gt', 'dt']) if (Number.isNaN(u.parseNum(f(n)))) { u.toast('Sayı alanlarını kontrol edin', 'hata'); return false; }
          return true;
        },
        deger: (c) => { const o = {}; u.$$('[name]', c).forEach((e) => { o[e.name] = e.value; }); return o; },
      }],
    });
    if (!sonuc) return;
    if (!GT.app.kilitKontrol(sonuc.mDonem)) return;
    const s = sirketBul(sonuc.sirket);
    const yeni = {
      sk: s ? s.sk : r.sk, sirket: sonuc.sirket, gaz: sonuc.gaz, ted: sonuc.ted, donem: sonuc.donem,
      gs: u.parseNum(sonuc.gs) || 0, ds: u.parseNum(sonuc.ds) || 0, gt: u.parseNum(sonuc.gt) || 0, dt: u.parseNum(sonuc.dt) || 0,
      fd: sonuc.fd, durum: sonuc.durum, odeme: sonuc.odeme, kod: sonuc.kod,
    };
    if (mevcut) {
      // elle girilmiş fark/fatura değerleri, tutarlar değiştiyse geçersiz olur
      if (['gs', 'ds', 'gt', 'dt'].some((k) => yeni[k] !== mevcut.rec[k])) { delete mevcut.rec.fs; delete mevcut.rec.ft; delete mevcut.rec.fatura; }
      Object.assign(mevcut.rec, yeni);
      if (sonuc.mDonem !== mevcut.ay) tasi(mevcut, sonuc.mDonem);
      GT.store.donemDegisti(mevcut.ay);
    } else {
      kayitEkle(sonuc.mDonem, yeni);
      GT.store.donemDegisti(sonuc.mDonem);
    }
    u.toast('Revize kaydı kaydedildi', 'ok');
    GT.app.ciz();
  }

  // ---------- toplu yapıştır ----------
  async function topluYapistir(ay) {
    if (!GT.app.anaKontrol()) return;
    const ic = u.el(`<div>
      <p>Excel'deki <b>revize</b> sayfasından satırları kopyalayıp aşağıya yapıştırın. Sütun sırası Excel'deki gibidir:</p>
      <p class="kucuk soluk">${EXCEL_SIRASI.map(u.esc).join(' · ')}</p>
      <p class="kucuk soluk">Sağdaki sütunlar boş bırakılabilir; baştaki "Arama modu Kayıt" sütunu ve başlık satırı otomatik atlanır. Maliyet dönemi boşsa aşağıdaki ay kullanılır.</p>
      <div class="form" style="margin-bottom:10px"><label>Varsayılan maliyet dönemi<input type="month" name="ay" value="${ay}"></label></div>
      <textarea name="metin" placeholder="Excel'den kopyaladığınız satırları buraya yapıştırın (Ctrl+V)"></textarea>
      <div class="onizleme kucuk" style="margin-top:8px"></div></div>`);
    const coz = (c) => {
      const varsAy = c.querySelector('[name=ay]').value;
      const sonuc = [], hatalar = [];
      u.tsv(c.querySelector('[name=metin]').value).forEach((h, i) => {
        if (!h.some((x) => String(x).trim())) return;
        if (h.length > 1 && Number.isNaN(Number(String(h[0]).trim())) && /^\d{3,5}$/.test(String(h[1]).trim())) h = h.slice(1);
        if (u.trLower(h[0]).startsWith('şk') || u.trLower(h[1]).startsWith('şirket')) return;
        const g = (k) => h[EXCEL_SIRASI.indexOf(k)];
        const s = sirketBul(g('Şirket')) || sirketBul(g('Şk'));
        if (!s) { hatalar.push(`${i + 1}. satır: şirket bulunamadı (${g('Şirket') || g('Şk') || '-'})`); return; }
        const ted = tedBul(g('Tedarikçi'));
        if (!ted) { hatalar.push(`${i + 1}. satır: tedarikçi boş`); return; }
        const sayi = (k) => { const v = u.parseNum(g(k)); return typeof v === 'number' && !Number.isNaN(v) ? v : 0; };
        const rec = {
          sk: s.sk, sirket: s.ad, gaz: String(g('Gaz türü') || '').trim() || (GT.h.tedarikci(ted).gaz || ''), ted,
          mDonem: u.ayParse(g('Maliyet Dönemi')) || varsAy, donem: u.ayParse(g('Dönem')) || '',
          gs: sayi('Giden SM3'), ds: sayi('Düzeltilen SM3'), gt: sayi('Giden Toplam'), dt: sayi('Düzeltilen Toplam'),
          fd: String(g('Fatura Düzenleyecek') || '').trim(), durum: String(g('Durum') || '').trim(), odeme: String(g('Ödeme Durumu') || '').trim(), kod: String(g('Fatura Kod') || '').trim(),
        };
        const fat = u.parseNum(g('Fatura Rakamı'));
        if (typeof fat === 'number' && !Number.isNaN(fat) && Math.abs(fat - (rec.dt - rec.gt)) > 0.01) rec.fatura = fat;
        sonuc.push(rec);
      });
      return { sonuc, hatalar };
    };
    const onizle = (c) => {
      const { sonuc, hatalar } = coz(c);
      c.querySelector('.onizleme').innerHTML = `<b>${sonuc.length}</b> kayıt eklenecek · toplam fark TL: <b>${u.fmt(u.sum(sonuc, (r) => (typeof r.fatura === 'number' ? r.fatura : r.dt - r.gt)))}</b>`
        + (hatalar.length ? `<div class="uyari-kutu kirmizi" style="margin-top:6px">${hatalar.slice(0, 8).map(u.esc).join('<br>')}${hatalar.length > 8 ? '<br>…' : ''}</div>` : '');
    };
    const r = await u.modal({
      baslik: 'Toplu revize kaydı ekle (Excel\'den yapıştır)', icerik: ic, genis: true,
      acilinca: (c) => c.addEventListener('input', () => onizle(c)),
      butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Kayıtları ekle', tip: 'ana', dogrula: (c) => { if (!coz(c).sonuc.length) { u.toast('Eklenecek geçerli satır yok', 'hata'); return false; } return true; }, deger: (c) => coz(c).sonuc }],
    });
    if (!r) return;
    const aylar = new Set();
    const kilitli = r.filter((rec) => GT.app.kilitli(rec.mDonem));
    const eklenecek = r.filter((rec) => !GT.app.kilitli(rec.mDonem));
    // Excel'deki sıra korunsun: ters sırayla en üste ekle
    eklenecek.slice().reverse().forEach((rec) => { kayitEkle(rec.mDonem, rec); aylar.add(rec.mDonem); });
    aylar.forEach((a) => GT.store.donemDegisti(a));
    u.toast(`${eklenecek.length} revize kaydı eklendi` + (kilitli.length ? ` · ${kilitli.length} kayıt kilitli ayda olduğu için eklenmedi (${Array.from(new Set(kilitli.map((x) => u.ayAd(x.mDonem)))).join(', ')})` : ''), kilitli.length ? 'uyari' : 'ok');
    GT.app.ciz();
  }

  // ---------- toplu işlem (görünen kayıtlar) ----------
  async function topluIslem(liste) {
    if (!GT.app.anaKontrol()) return;
    if (!liste.length) { u.toast('Görünen kayıt yok'); return; }
    const ic = u.el(`<div><p>Filtrede görünen <b>${liste.length}</b> kayda uygulanacak.</p><div class="form">
      <label>Ödeme durumu<select name="odeme">${u.secenekler(L().odemeDurumu || [], '', '(değiştirme)')}</select></label>
      <label>Durum<select name="durum">${u.secenekler(L().durum || [], '', '(değiştirme)')}</select></label>
      <label>Fatura düzenleyecek<select name="fd">${u.secenekler(L().faturaDuzenleyecek || [], '', '(değiştirme)')}</select></label>
      <label>Fatura kod<input type="text" name="kod" placeholder="(değiştirme)"></label></div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:12px;color:var(--kirmizi)"><input type="checkbox" name="sil"> Bu kayıtları sil</label></div>`);
    const r = await u.modal({ baslik: 'Toplu işlem', icerik: ic, butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Uygula', tip: 'ana', deger: (c) => { const o = {}; u.$$('[name]', c).forEach((e) => { o[e.name] = e.type === 'checkbox' ? e.checked : e.value; }); return o; } }] });
    if (!r) return;
    // kilitli aylardaki kayıtlar atlanır (ödeme/durum/kod bir önceki ayda da açıktır)
    const tamKilit = r.sil || r.fd;
    const tum = liste;
    liste = tum.filter((x) => (tamKilit ? !GT.app.kilitli(x.ay) : !GT.app.durumKilitli(x.ay)));
    if (liste.length < tum.length) u.toast(`${tum.length - liste.length} kayıt kilitli ayda olduğu için atlandı`, 'uyari');
    if (!liste.length) return;
    const aylar = new Set(liste.map((x) => x.ay));
    if (r.sil) {
      if (!(await u.onay(`${liste.length} revize kaydı silinecek. Emin misiniz?\n(Silinen kayıtlar GitHub geçmişinden geri alınabilir.)`, { evet: 'Sil', tehlike: true }))) return;
      for (const x of liste) { const d = GT.store.donem(x.ay); const i = d.revize.indexOf(x.rec); if (i >= 0) d.revize.splice(i, 1); }
    } else {
      for (const x of liste) {
        if (r.odeme) x.rec.odeme = r.odeme;
        if (r.durum) x.rec.durum = r.durum;
        if (r.fd) x.rec.fd = r.fd;
        if (r.kod) x.rec.kod = r.kod;
      }
    }
    aylar.forEach((a) => GT.store.donemDegisti(a));
    u.toast(`${liste.length} kayıt güncellendi`, 'ok');
    GT.app.ciz();
  }

  // ---------- Enerya / Botaş ödeme tablosu ----------
  async function odemeTablosu(ay) {
    const tum = GT.h.revizeTum();
    const donemler = Array.from(new Set(tum.map((x) => x.rec.mDonem).filter(Boolean))).sort().reverse();
    const ic = u.el(`<div><p>Fatura düzenleyecek sütununda <b>Enerya</b> veya <b>Botaş</b> olan kayıtlardan, şirket ve maliyet dönemi bazında ödeme tablosu hazırlanır (KDV dahil).</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px 14px;max-height:200px;overflow:auto">${donemler.map((d) => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" value="${d}" ${d === ay ? 'checked' : ''}> ${u.ayAd(d)}</label>`).join('')}</div>
      <div class="tablo" style="margin-top:12px"></div></div>`);
    let satirlar = [], detay = [];
    const hesapla = (c) => {
      const sec = u.$$('input[type=checkbox]:checked', c).map((x) => x.value);
      detay = tum.filter((x) => sec.includes(x.rec.mDonem) && x.h.ftTur);
      const m = new Map();
      for (const x of detay) {
        const k = x.rec.sirket + '|' + x.rec.mDonem;
        if (!m.has(k)) m.set(k, { sirket: x.rec.sirket, mDonem: x.rec.mDonem, enerya: 0, botas: 0 });
        m.get(k)[x.h.ftTur === 'Enerya' ? 'enerya' : 'botas'] += x.h.kdvli;
      }
      satirlar = Array.from(m.values()).sort((a, b) => b.mDonem.localeCompare(a.mDonem) || u.karsilastir(a.sirket, b.sirket));
      satirlar.forEach((s) => { s.net = s.enerya + s.botas; });
      c.querySelector('.tablo').innerHTML = GT.grid.tabloHtml([
        { b: 'Şirket', k: 'sirket' }, { b: 'Maliyet dönemi', f: (r) => u.ayAd(r.mDonem) }, { b: 'Enerya kesilen FT (TL)', k: 'enerya', tip: 'num' }, { b: 'Botaş kesilen FT (TL)', k: 'botas', tip: 'num' }, { b: 'Net ödeme (TL)', k: 'net', tip: 'num' },
      ], satirlar, { toplam: 'Genel toplam', bos: 'Seçilen dönemlerde Enerya/Botaş kaydı yok' });
    };
    const r = await u.modal({
      baslik: 'Enerya – Botaş ödeme tablosu', icerik: ic, genis: true,
      acilinca: (c) => { hesapla(c); c.addEventListener('change', () => hesapla(c)); },
      butonlar: [{ yazi: '⬇ Excel olarak indir', tip: 'ana', deger: true }],
    });
    if (!r || !satirlar.length) return;
    const ds = (tur) => detay.filter((x) => x.h.ftTur === tur).map((x) => Object.assign({}, x.rec, x.h));
    const dsut = [{ b: 'Şirket', k: 'sirket' }, { b: 'Gaz türü', k: 'gaz' }, { b: 'Tedarikçi', k: 'ted' }, { b: 'Maliyet Dönemi', f: (r) => u.ayAd(r.mDonem) }, { b: 'Dönem', f: (r) => u.ayAd(r.donem) },
      { b: 'Fark Sm3', k: 'fs', tip: 'num' }, { b: 'Fatura Rakamı', k: 'fatura', tip: 'num' }, { b: 'Kdv Dahil', k: 'kdvli', tip: 'num' }, { b: 'Fatura Düzenleyecek', k: 'fd', w: 22 }, { b: 'Durum', k: 'durum' }, { b: 'Ödeme', k: 'odeme' }];
    GT.xlsx.indir(`Odeme_Tablosu_Enerya_Botas_${u.isoTarih(new Date())}`, [
      GT.xlsx.tablo('Ödeme Tablosu', [{ b: 'Şirket', k: 'sirket', w: 16 }, { b: 'Maliyet Dönemi', f: (r) => u.ayAd(r.mDonem), w: 16 }, { b: 'Enerya Kesilen FT. (TL)', k: 'enerya', tip: 'num', w: 20 }, { b: 'Botaş Kesilen FT. (TL)', k: 'botas', tip: 'num', w: 20 }, { b: 'Net Ödeme (TL)', k: 'net', tip: 'num', w: 20 }], satirlar, { toplam: true, ust: [['Enerya – Botaş Ödeme Tablosu'], ['Tutarlar KDV dahildir. Net Ödeme = Enerya + Botaş tutarlarının işaretleriyle toplamıdır.']] }),
      GT.xlsx.tablo('Detay Enerya', dsut, ds('Enerya'), { toplam: true }),
      GT.xlsx.tablo('Detay Botaş', dsut, ds('Botaş'), { toplam: true }),
    ]);
  }

  function excel(liste) {
    GT.xlsx.indir(`Revize_${u.isoTarih(new Date())}`, [GT.xlsx.tablo('revize', [
      { b: 'Şk', f: (x) => x.rec.sk }, { b: 'Şirket', f: (x) => x.rec.sirket }, { b: 'Gaz türü', f: (x) => x.rec.gaz }, { b: 'Tedarikçi', f: (x) => x.rec.ted },
      { b: 'Maliyet Dönemi', f: (x) => u.ayAd(x.rec.mDonem) }, { b: 'Dönem', f: (x) => u.ayAd(x.rec.donem) },
      { b: 'Giden SM3', f: (x) => x.rec.gs, tip: 'num' }, { b: 'Düzeltilen SM3', f: (x) => x.rec.ds, tip: 'num' }, { b: 'Fark sm3', f: (x) => x.h.fs, tip: 'num' },
      { b: 'Giden Toplam', f: (x) => x.rec.gt, tip: 'num' }, { b: 'Düzeltilen Toplam', f: (x) => x.rec.dt, tip: 'num' }, { b: 'Fark TL', f: (x) => x.h.ft, tip: 'num' },
      { b: 'Fatura Rakamı', f: (x) => x.h.fatura, tip: 'num' }, { b: 'Kdv Dahil', f: (x) => x.h.kdvli, tip: 'num' }, { b: 'Fatura Düzenleyecek', f: (x) => x.rec.fd, w: 22 },
      { b: 'Not', f: (x) => x.h.not, w: 18 }, { b: 'Durum', f: (x) => x.rec.durum }, { b: 'Ödeme Durumu', f: (x) => x.rec.odeme }, { b: 'Fatura Kod', f: (x) => x.rec.kod },
    ], liste, { toplam: true })]);
  }

  GT.sayfalar.revize = {
    ayBagli: true,
    // açılış görünümü (js/gorunum.js): maliyet dönemi çalışma ayıysa "çalışma ayı" diye saklanır, sonraki ay kendiliğinden ilerler
    gorunum: {
      durum: () => durum(GT.app.ay),
      al: (d) => ({ donem: d.mDonem === GT.app.ay ? 'cari' : d.mDonem || 'hepsi' }),
      ver(d, o) { d._ay = GT.app.ay; d.mDonem = o.donem === 'cari' ? GT.app.ay : o.donem === 'hepsi' ? '' : o.donem; },
    },
    ciz(kap, ay) {
      const app = GT.app, dr = durum(ay);
      const liste = filtrele(dr);
      app.baslik(kap, 'Revize kayıtları', 'Önceki dönemlere ait miktar ve tutar düzeltmeleri · fark = düzeltilen − giden', [
        { duzen: true, yazi: '＋ Kayıt ekle', tip: 'ana', tik: () => kayitFormu(ay) },
        { duzen: true, yazi: '📋 Excel\'den toplu ekle', tik: () => topluYapistir(dr.mDonem || ay) },
        { duzen: true, yazi: '⚙ Görünenlere toplu işlem', tik: () => topluIslem(filtrele(dr)) },
        { yazi: '🧾 Enerya–Botaş ödeme tablosu', tik: () => odemeTablosu(dr.mDonem || ay) },
        { yazi: '⬇ Excel', tik: () => excel(filtrele(dr)) },
      ]);
      const tum = GT.h.revizeTum();
      const donemler = Array.from(new Set(tum.map((x) => x.rec.mDonem).filter(Boolean))).sort().reverse();
      const ara = u.el(`<div class="cizgi-ara">
        <label>Maliyet dönemi <select name="mDonem">${u.secenekler(donemler.map((d) => ({ v: d, y: u.ayAd(d) })), dr.mDonem, 'Tümü')}</select></label>
        <label>Şirket <select name="sirket">${u.secenekler((GT.S.ana.sirketler || []).map((s) => s.ad), dr.sirket, 'Tümü')}</select></label>
        <label>Tedarikçi <select name="ted">${u.secenekler(tedAdlari(), dr.ted, 'Tümü')}</select></label>
        <label>Fatura düz. <select name="fd">${u.secenekler(L().faturaDuzenleyecek || [], dr.fd, 'Tümü')}</select></label>
        <label>Durum <select name="durum">${u.secenekler(['(boş)'].concat(L().durum || []), dr.durum, 'Tümü')}</select></label>
        <label>Ödeme <select name="odeme">${u.secenekler(L().odemeDurumu || [], dr.odeme, 'Tümü')}</select></label>
        <input type="text" name="ara" placeholder="Ara…" value="${u.esc(dr.ara)}" style="width:140px"></div>`);
      ara.addEventListener('change', (e) => { dr[e.target.name] = e.target.value; app.ciz(); });
      kap.appendChild(ara);
      const ft = u.sum(liste, (x) => x.h.fatura), kdv = u.sum(liste, (x) => x.h.kdvli);
      const odenmedi = liste.filter((x) => u.trLower(x.rec.odeme) !== 'ödendi');
      kap.appendChild(u.el(`<div class="kartlar">
        <div class="ozet-kart mavi"><div class="et">Kayıt</div><div class="deger">${liste.length}</div><div class="alt">${odenmedi.length} ödenmedi</div></div>
        <div class="ozet-kart"><div class="et">Fark Sm3</div><div class="deger">${u.fmt(u.sum(liste, (x) => x.h.fs), 0)}</div></div>
        <div class="ozet-kart"><div class="et">Fatura tutarı</div><div class="deger ${u.sinifSayi(ft)}">${u.fmt(ft)}</div><div class="alt">KDV dahil ${u.fmt(kdv)}</div></div>
        <div class="ozet-kart kirmizi"><div class="et">Ödenmemiş (KDV dahil)</div><div class="deger">${u.fmt(u.sum(odenmedi, (x) => x.h.kdvli))}</div></div></div>`));
      if (liste.length > SINIR) kap.appendChild(u.el(`<div class="uyari-kutu">${liste.length} kayıttan ilk ${SINIR} tanesi gösteriliyor. Filtreyi daraltın (toplamlar ve toplu işlemler tüm görünen kayıtlar içindir).</div>`));
      const goster = liste.slice(0, SINIR);
      const degisenAylar = new Set();
      const g = u.el('<div></div>');
      kap.appendChild(g);
      const hs = (x) => GT.h.revizeHesap(x.rec);
      // satır kilidi: kaydın bulunduğu ay kilitliyse alanlar kapalı; ödeme/durum/kod bir önceki ayda da açık
      const acik = (x, k) => (DURUM_ALANI.includes(k) ? !app.durumKilitli(x.ay) : !app.kilitli(x.ay));
      const sutunlar = [
          { b: 'Şirket', k: 'sirket', tip: 'sel', sec: (GT.S.ana.sirketler || []).map((s) => s.ad), w: 110 },
          { b: '', k: '_d', tip: 'btn', yazi: '✎', aciklama: 'Kaydı düzenle', tik: (x) => (app.anaKilitli() || app.duzeltAcik(x.ay) || app.yeniSatir(x.rec) ? kayitFormu(ay, x) : app.doluUyar()) },
          { b: 'Maliyet dön.', k: 'mDonem', tip: 'text', fmt: (v) => u.ayKisa(v), w: 80 },
          { b: 'Gaz türü', k: 'gaz', tip: 'sel', sec: L().gazTuru || [] },
          { b: 'Tedarikçi', k: 'ted', tip: 'sel', sec: () => tedAdlari() },
          { b: 'Gaz dönemi', k: 'donem', tip: 'text', fmt: (v) => u.ayKisa(v), w: 80 },
          { b: 'Giden Sm3', k: 'gs', tip: 'num', top: true },
          { b: 'Düzeltilen Sm3', k: 'ds', tip: 'num', top: true },
          { b: 'Fark Sm3', k: 'fs', tip: 'ro', top: true },
          { b: 'Giden TL', k: 'gt', tip: 'num', top: true },
          { b: 'Düzeltilen TL', k: 'dt', tip: 'num', top: true },
          { b: 'Fatura (fark TL)', k: 'fatura', tip: 'ro', top: true, isaret: (x) => typeof x.rec.fatura === 'number' || typeof x.rec.ft === 'number' },
          { b: 'KDV dahil', k: 'kdvli', tip: 'ro', top: true },
          { b: 'Fatura düzenleyecek', k: 'fd', tip: 'sel', sec: L().faturaDuzenleyecek || [] },
          { b: 'Not', k: 'not', tip: 'roText' },
          { b: 'Durum', k: 'durum', tip: 'sel', sec: L().durum || [] },
          { b: 'Ödeme', k: 'odeme', tip: 'sel', sec: L().odemeDurumu || [] },
          { b: 'Fatura kod', k: 'kod', tip: 'text' },
      ];
      for (const s of sutunlar) {
        if (!['num', 'text', 'sel'].includes(s.tip)) continue;
        s.duzen = (x) => acik(x, s.k); s.serbest = DURUM_ALANI.includes(s.k);
        if (['gs', 'ds', 'gt', 'dt'].includes(s.k)) s.dolu = () => true; // kayıtlı revizede 0 da girilmiş bir tutardır
        s.sinif = (x) => (acik(x, s.k) ? '' : 'kilitli');
      }
      GT.grid.ciz(g, {
        satirlar: goster, altToplam: true, bos: 'Filtreye uyan revize kaydı yok',
        kilitli: false, duzeltme: (x) => app.duzeltAcik(x.ay),
        satirSinif: (x) => (app.ayKilitli(x.ay) ? 'kilitli-satir' : ''),
        sutunlar,
        al(x, s) {
          if (['fs', 'ft', 'fatura', 'kdvli', 'not'].includes(s.k)) return hs(x)[s.k];
          if (s.k === 'ted') return tedBul(x.rec.ted);
          const v = x.rec[s.k];
          return v === undefined ? null : v;
        },
        yaz(x, s, v) {
          if (s.k === 'mDonem') {
            const a = u.ayParse(v);
            if (!a) { u.toast('Geçersiz dönem: ' + v, 'hata'); return; }
            if (a !== x.ay && !app.kilitKontrol(a)) return;
            if (a !== x.ay) { degisenAylar.add(x.ay); tasi(x, a); }
          } else if (s.k === 'donem') {
            const a = u.ayParse(v);
            if (v && !a) { u.toast('Geçersiz dönem: ' + v, 'hata'); return; }
            x.rec.donem = a;
          } else if (['gs', 'ds', 'gt', 'dt'].includes(s.k)) {
            x.rec[s.k] = v === null ? 0 : v;
            delete x.rec.fs; delete x.rec.ft; delete x.rec.fatura;
          } else if (s.k === 'sirket') {
            x.rec.sirket = v; const sr = sirketBul(v); if (sr) x.rec.sk = sr.sk;
          } else x.rec[s.k] = v === null ? '' : v;
          degisenAylar.add(x.ay);
        },
        degisti: () => { degisenAylar.forEach((a) => GT.store.donemDegisti(a)); degisenAylar.clear(); },
      });
    },
  };
})();
