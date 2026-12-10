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
    // v33: grup seçiliyse (Enerya: 'Enerya', Büyük Marmara: '') şirket toplam detayında grubun toplamı gösterilir
    // v34: '*' = All (bütün şirketler: Enerya + Büyük Marmara)
    if (typeof d.grup === 'string' && d.grup !== TUMU && !sir.some((s) => (s.grup || '') === d.grup)) d.grup = null;
    return d;
  }
  // v33 (kullanıcı istedi): grup başlıkları. Enerya = bütün illerin toplamı; grubu olmayan şirketler (Yalova, Çorlu) = Büyük Marmara
  // (Tanımlar'da grubu boş ya da "Diğer" olan şirketler Büyük Marmara'dır). v34: en başta "All" = Enerya + Büyük Marmara
  const TUMU = '*';
  const bmMi = (g) => !g || g === 'Diğer';
  const grupKisa = (g) => (g === TUMU ? 'All' : bmMi(g) ? 'Büyük Mar.' : g);
  const grupUzun = (g) => (g === TUMU ? 'All' : bmMi(g) ? 'Büyük Marmara' : g);
  const grupVar = (dr) => typeof dr.grup === 'string';
  const grupUyeleri = (g) => GT.h.sirketler().filter((s) => g === TUMU || (s.grup || '') === g);
  /** Grubun toplamı neyin toplamı: All → Enerya + Büyük Marmara, Enerya → bütün illerin, Büyük Mar. → Yalova + Çorlu */
  const grupAciklama = (g, uy) => (g === TUMU ? 'Enerya + Büyük Marmara' : bmMi(g) ? uy.map((s) => s.ad).join(' + ') : 'bütün illerin');
  /** Rakam sütunu genişliği (v33, kullanıcı istedi): Sm3 ve TL alanlarına 10 basamak + 2 ondalık sığar (−9.999.999.999,99) */
  const RAKAM_W = 128;
  // v35 (kullanıcı bildirdi): Botaş sayfasındaki revize rakamları tahmindir; gerçekleşen revize ayrı "Revize" sayfasındadır
  const REVIZE_TAHMIN = 'Revize Bilg. Tahm.: Botaş alışları sayfasındaki revize rakamları tahmini bilgilerle oluşur. Asıl gerçekleşen revize rakamları ayrı "Revize" sayfasındadır.';
  /** Üzerine gelince (ya da klavyeyle odaklanınca) hemen görünen açıklama balonu (v35). Sekme şeridi kaydırmalı olduğundan balon sayfaya sabitlenir. */
  const balonKapat = () => document.querySelectorAll('.ipucu-balon').forEach((x) => x.remove());
  function ipucuBagla(el, metin) {
    el.removeAttribute('title');
    el.setAttribute('aria-description', metin);
    const goster = () => {
      balonKapat();
      const b = document.createElement('div');
      b.className = 'ipucu-balon'; b.setAttribute('role', 'tooltip'); b.textContent = metin;
      document.body.appendChild(b);
      const r = el.getBoundingClientRect();
      b.style.left = Math.max(8, Math.min(r.left, innerWidth - b.offsetWidth - 8)) + 'px';
      b.style.top = (r.bottom + 6) + 'px';
    };
    el.addEventListener('mouseenter', goster);
    el.addEventListener('focus', goster);
    ['mouseleave', 'blur', 'click'].forEach((o) => el.addEventListener(o, balonKapat));
  }

  // ---------- şirket kilidi (v34, kullanıcı istedi) ----------
  // Verisi girilen şirketin dönem (ya da revize) miktarları değişmesin diye şirket kendi içinde kilitlenir. Ay verisinde tutulur
  // (d.botasKilit = { donem: {Denizli: true}, revize: {...} }): bütün cihazlarda geçerli, geri alınabilir.
  const KILIT_AD = { donem: 'dönem fatura bilgisi', revize: 'revize bilgisi' };
  function kilitler(ay, tur) {
    const d = GT.store.donem(ay);
    const k = d && d.botasKilit && d.botasKilit[tur];
    return k && typeof k === 'object' ? k : {};
  }
  const kilitliMi = (ay, tur, sirket) => !!kilitler(ay, tur)[sirket];
  function kilitDegis(ay, tur, sirket) {
    if (GT.app.kilit) { u.toast('🔒 Bu ay kilitli: önce üstteki "Düzenlemeye aç" ile ayı açın.', 'uyari'); return false; }
    const d = GT.store.donem(ay, true);
    if (!d.botasKilit || typeof d.botasKilit !== 'object' || Array.isArray(d.botasKilit)) d.botasKilit = {};
    const k = (d.botasKilit[tur] = d.botasKilit[tur] && typeof d.botasKilit[tur] === 'object' ? d.botasKilit[tur] : {});
    const kapat = !k[sirket];
    if (kapat) k[sirket] = true; else delete k[sirket];
    if (!Object.keys(k).length) delete d.botasKilit[tur];
    if (!Object.keys(d.botasKilit).length) delete d.botasKilit;
    GT.store.donemDegisti(ay);
    u.toast(kapat ? `🔒 ${sirket} · ${KILIT_AD[tur]} kilitlendi: değiştirilemez (açmak için 🔒 işaretine tıklayın)` : `✎ ${sirket} · ${KILIT_AD[tur]} açıldı: giriş yapılabilir`, 'ok');
    return true;
  }
  /** Tabloyu yeniden çizer; yan kaydırma yerinde kalır */
  function yerindeCiz(kap, fn) {
    const sar = kap.querySelector('.grid-sar'), x = sar ? sar.scrollLeft : 0;
    fn();
    const yeni = kap.querySelector('.grid-sar'); if (yeni) yeni.scrollLeft = x;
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
      b: s.ad, sirket: s.ad, tip: 'num', d: 2, w: RAKAM_W,
      renk: u.sirketRenk(s.ad), ayrac: i > 0 && (s.grup || '') !== (sirketler[i - 1].grup || ''),
      aciklama: s.grup ? `${s.ad} · ${s.grup} grubu` : s.ad,
    }, ek));
  }
  /** Renkli şirket şeridi (hızlı geçiş + renk anahtarı). onGrup verilirse grup başlıkları (ENERYA, BÜYÜK MAR.) düğmedir:
      tıklanınca grubun toplamı (v33, kullanıcı istedi); grupSecili: seçili grup ('' = Büyük Marmara, null = yok) */
  function sirketSeridi(secili, onSec, { grupSecili = null, onGrup = null, soluklastir = false } = {}) {
    const ss = GT.h.sirketler();
    // v34 (kullanıcı istedi): bir şirket ya da grup seçiliyken diğerleri soluk (ne seçildiği net görünsün); grubun şirketleri soluk değil
    const secimVar = soluklastir && (!!secili || grupSecili !== null);
    const uyeMi = (s) => grupSecili !== null && (grupSecili === TUMU || (s.grup || '') === grupSecili);
    let h = `<div class="sirket-seridi${secimVar ? ' secimli' : ''}">`, grup = null;
    // v34 (kullanıcı istedi): ENERYA'nın başında "All" = Enerya + Büyük Marmara toplamı
    if (onGrup) h += `<button type="button" class="grup-ad grup-btn tumu-btn${grupSecili === TUMU ? ' secili' : ''}" data-grup="${TUMU}" aria-pressed="${grupSecili === TUMU}" title="All: Enerya + Büyük Marmara (bütün şirketler) toplamı">All</button><span class="ayrac-cizgi"></span>`;
    ss.forEach((s) => {
      if ((s.grup || '') !== grup) {
        if (grup !== null) h += '<span class="ayrac-cizgi"></span>';
        grup = s.grup || '';
        const g = grup, uyeler = ss.filter((x) => (x.grup || '') === g);
        h += onGrup
          ? `<button type="button" class="grup-ad grup-btn${grupSecili === g ? ' secili' : ''}" data-grup="${u.esc(g)}" aria-pressed="${grupSecili === g}" title="${u.esc(grupUzun(g))}: ${u.esc(grupAciklama(g, uyeler))} toplamı">${u.esc(grupKisa(g))}</button>`
          : `<span class="grup-ad">${u.esc(grupKisa(g))}</span>`;
      }
      h += `<button class="sirket-hap ${s.ad === secili ? 'secili' : ''}${uyeMi(s) ? ' uye' : ''}" data-s="${u.esc(s.ad)}" style="--renk:${u.sirketRenk(s.ad)}"${s.ad === secili ? ' aria-pressed="true"' : ''}><i></i>${u.esc(s.ad)}</button>`;
    });
    const el = u.el(h + '</div>');
    if (onSec || onGrup) el.addEventListener('click', (e) => {
      const g = e.target.closest('[data-grup]');
      if (g && onGrup) { onGrup(g.dataset.grup); return; }
      const b = e.target.closest('[data-s]'); if (b && onSec) onSec(b.dataset.s);
    });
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
    // v34: şirket isminin yanındaki ✎ (yeşil) tıklanınca o şirketin sütunu kilitlenir (soluk, 🔒); tekrar tıklanınca açılır
    const kl = kilitler(ay, 'donem');
    const kapaliTik = (s) => { if (kilitDegis(ay, 'donem', s.sirket)) yerindeCiz(kap, () => topluDonem(kap, ay, dr)); };
    const sut = [{ b: 'Satır / kademe', k: 'ad', tip: 'roText', w: 240 }].concat(sirketSutunlari(sirketler, {
      duzen: (r) => r.tur === 'satir',
      sinif: (r) => (r.tur === 'satir' ? '' : 'oto'),
      kapaliTik,
    }).map((s) => Object.assign(s, { kapali: !!kl[s.sirket] }))).concat([{ b: 'Toplam', k: 'toplam', tip: 'ro', d: 2, ayrac: true, w: RAKAM_W }]);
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
    const kl = kilitler(ay, 'revize');
    const kapaliTik = (s) => { if (kilitDegis(ay, 'revize', s.sirket)) yerindeCiz(kap, () => topluRevize(kap, ay)); };
    const sut = [{ b: 'Kategori', k: 'ad', tip: 'roText', w: 220 }].concat(sirketSutunlari(sirketler, {
      duzen: (r) => r.tur === 'kat',
      sinif: (r) => (r.tur === 'kat' ? '' : 'oto'),
      kapaliTik,
    }).map((s) => Object.assign(s, { kapali: !!kl[s.sirket] }))).concat([{ b: 'Toplam', k: 'toplam', tip: 'ro', d: 2, ayrac: true, w: RAKAM_W }]);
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

  // ---------- birim fiyat ayrıntısı (v33, kullanıcı istedi) ----------
  // 1. / 2. birim fiyata tıklanınca hangi kalemlerden oluştuğu (Botaş fiyatı + ÖTV) açılır; "Fiyatlar'da düzenle" o kategorinin
  // satırına gidip ilgili kutuya (Botaş fiyatı ya da 2. fiyat) odaklanır
  function fiyatlaraGit(kat, no) {
    const app = GT.app;
    // v34: şirket penceresinden gelindiyse açık pencereler kapanır (Fiyatlar sayfası arkada kalmasın)
    document.querySelectorAll('.modal-arka .modal-bas .kapat').forEach((b) => b.click());
    app.durum.fiyatlar = Object.assign(app.durum.fiyatlar || {}, { sekme: 'botas' });
    if (app.sayfa === 'fiyatlar') app.ciz(); else app.git('fiyatlar');
    const bul = (n) => {
      const kap = document.querySelector('#icerik');
      const tr = kap && kap.dataset.sayfa === 'fiyatlar' ? [...kap.querySelectorAll('table.grid tbody tr')].find((r) => { const c = r.querySelector('td.sabit'); return c && c.textContent.trim() === kat; }) : null;
      if (!tr) { if (n < 25) setTimeout(() => bul(n + 1), 100); return; }
      tr.scrollIntoView({ block: 'center' });
      tr.classList.remove('ht-vurgu'); void tr.offsetWidth; tr.classList.add('ht-vurgu');
      setTimeout(() => tr.classList.remove('ht-vurgu'), 3000);
      const ths = [...tr.closest('table').querySelectorAll('thead th')];
      const ci = ths.findIndex((th) => th.textContent.replace(/[✎🔒]/gu, '').trim() === (no === 2 ? '2. fiyat' : 'Botaş fiyatı'));
      const i = tr.querySelector(`input.gi[data-c="${ci}"]`) || tr.querySelector('input.gi');
      if (i) { i.focus({ preventScroll: true }); try { i.select(); } catch (e) { /* bazı kutular seçilemez */ } }
    };
    setTimeout(() => bul(0), 80);
  }
  /** c: h.botasSatir sonucu (f1, o1, f2, o2, p1, p2, satir, kat, tip); no: 1 | 2; ozel2: 2. fiyat bu satıra özel girilmiş */
  async function fiyatPenceresi(ay, c, no, { ozel2 = false, kim = '' } = {}) {
    if (!c) return;
    const f = no === 2 ? c.f2 : c.f1, o = no === 2 ? c.o2 : c.o1, p = no === 2 ? c.p2 : c.p1, ek = p - f - o;
    const bf = GT.h.botasFiyat(ay, c.kat);
    const fm = (v) => u.fmt(v, 6);
    const kaynak = bf.yok ? '<span class="rozet kirmizi">fiyat girilmemiş</span>'
      : bf.devralindi ? `<span class="rozet sari">${u.esc(u.ayAd(bf.kaynak))} fiyatı devralındı</span>` : `<span class="rozet yesil">${u.esc(u.ayAd(ay))} fiyatı</span>`;
    const ic = u.el(`<div class="bf-detay">
      <p class="bf-bas"><b>${u.esc(c.satir)}</b>${c.satir !== c.kat ? ` · ${u.esc(c.kat)}` : ''}${kim ? ` <span class="soluk">· ${u.esc(kim)}</span>` : ''}<br>${kaynak}${no === 2 && ozel2 ? ' <span class="rozet">2. fiyat bu satıra özel</span>' : ''}</p>
      ${c.tip === 'Taşıma' ? '<p class="soluk">Taşıma satırı yalnız miktar takibidir: birim fiyatı yoktur.</p>' : `<table class="bf-tablo"><tbody>
        <tr><th>${no === 2 ? '2. fiyat (Botaş)' : 'Botaş fiyatı'}</th><td>${fm(f)}</td></tr>
        <tr><th>${no === 2 ? '2. ÖTV' : 'ÖTV'}</th><td>${fm(o)}</td></tr>
        ${Math.abs(ek) > 1e-9 ? `<tr><th>Satırdaki ek bedel</th><td>${fm(ek)}</td></tr>` : ''}
        <tr class="bf-toplam"><th>= ${no}. birim fiyat <small>TL/Sm3 · ÖTV dahil, KDV hariç</small></th><td>${fm(p)}</td></tr></tbody></table>`}
      <p class="kucuk soluk">Değiştirmek için: Fiyatlar › Botaş birim fiyatları › <b>${u.esc(c.kat)}</b> satırı, ${no === 2 ? '"2. fiyat" ve "2. ÖTV"' : '"Botaş fiyatı" ve "ÖTV"'} sütunları.</p></div>`);
    const r = await u.modal({ baslik: `${no}. birim fiyat · ${u.ayAd(ay)}`, icerik: ic, butonlar: [{ yazi: 'Kapat', deger: null }, { yazi: 'Fiyatlar\'da düzenle →', tip: 'ana', deger: 'git' }] });
    if (r === 'git') fiyatlaraGit(c.kat, no);
  }
  /** Tablodaki 1. / 2. birim fiyat hücrelerine tıklama: bul(ri) → satırın hesap sonucu */
  function fiyatTiklama(kart, sutunlar, bul, secenek) {
    const i1 = sutunlar.findIndex((s) => s.k === 'p1'), i2 = sutunlar.findIndex((s) => s.k === 'p2');
    kart.addEventListener('click', (e) => {
      const td = e.target.closest('tbody td');
      if (!td || (td.cellIndex !== i1 && td.cellIndex !== i2)) return;
      const tr = td.parentElement, ri = [...tr.parentElement.rows].indexOf(tr);
      const x = bul(ri);
      if (x) fiyatPenceresi(GT.app.ay, x.c, td.cellIndex === i2 ? 2 : 1, Object.assign({ ozel2: x.ozel2 }, secenek));
    });
  }
  const FIYAT_SUTUN = { sinif: 'fiyat-tik', ipucu: () => 'Tıklayın: Botaş fiyatı + ÖTV ayrıntısı · Fiyatlar\'da düzenle' };

  // ---------- şirket detayı ----------
  /** Özet kartları (şirket ya da grup toplamı) */
  function ozetHtml(b, rv) {
    return `<div class="kartlar">
      <div class="ozet-kart mavi"><div class="et">Dönem Sm3</div><div class="deger oz-sm3">${u.fmt0(b.sm3)}</div><div class="satir"><span>Konut</span><b class="oz-k">${u.fmt0(b.konutSm3)}</b></div><div class="satir"><span>Serbest</span><b class="oz-s">${u.fmt0(b.serbestSm3)}</b></div><div class="satir"><span>Taşıma</span><b class="oz-t">${u.fmt0(b.tasimaSm3)}</b></div></div>
      <div class="ozet-kart"><div class="et">Dönem faturası</div><div class="deger oz-kdv">${u.fmt(b.kdvli)}</div><div class="satir"><span>Matrah</span><b class="oz-m">${u.fmt(b.matrah)}</b></div></div>
      <div class="ozet-kart yesil"><div class="et">Net fiyat farkı (revize)</div><div class="deger oz-net">${u.fmt(rv.net)}</div><div class="satir"><span>Botaş (+)</span><b class="oz-p">${u.fmt(rv.pos)}</b></div><div class="satir"><span>Enerya (−)</span><b class="oz-n">${u.fmt(rv.neg)}</b></div></div>
      <div class="ozet-kart"><div class="et">Ödenecek toplam</div><div class="deger oz-j">${u.fmt(b.kdvli + rv.net)}</div></div></div>`;
  }
  // v35 (kullanıcı istedi): "Ayrıntılı hesap" bölümü açık mı (oturum boyunca hatırlanır)
  let ayrintiAcik = false;
  function sirketDetay(kap, ay, dr, { yeniden = () => GT.app.ciz() } = {}) {
    const h = GT.h, sirket = dr.sirket, pm = u.ayKaydir(ay, -1);
    const kapD = kilitliMi(ay, 'donem', sirket), kapR = kilitliMi(ay, 'revize', sirket);
    // v35 (kullanıcı istedi): üstte toplamlar (kısa kartlar)
    const ozet = u.el(ozetHtml(h.botasDonem(ay, sirket), h.botasRevize(ay, sirket)));
    ozet.classList.add('kucuk-kartlar');
    kap.appendChild(ozet);
    const ozetYenile = () => {
      const b2 = h.botasDonem(ay, sirket), r2 = h.botasRevize(ay, sirket);
      const yaz = (c, v, d) => { ozet.querySelector(c).textContent = u.fmt(v, d); };
      yaz('.oz-sm3', b2.sm3, 0); yaz('.oz-k', b2.konutSm3, 0); yaz('.oz-s', b2.serbestSm3, 0); yaz('.oz-t', b2.tasimaSm3, 0);
      yaz('.oz-kdv', b2.kdvli); yaz('.oz-m', b2.matrah); yaz('.oz-net', r2.net); yaz('.oz-p', r2.pos); yaz('.oz-n', r2.neg); yaz('.oz-j', b2.kdvli + r2.net);
    };
    // Aynı satır nesneleri bütün tablolarda kullanılır (yer tutucu satır iki kez eklenmesin)
    const dsat = GT.app.botasSatirlari(ay, sirket);
    const rsat = GT.app.botasRevizeSatirlari(ay, sirket);
    const revBul = (k) => rsat.find((x) => x.kat === k);
    const gridler = [];
    const hepsiniYenile = (haric) => { ozetYenile(); gridler.forEach((g) => { if (g !== haric) g.yenile(); }); };
    const kilitTik = (tur) => { if (kilitDegis(ay, tur, sirket)) yeniden(); };

    // ---- v35 (kullanıcı istedi): veri girişi gibi iki sütun — solda kademeler (Dönem Ft satırları), Dönem Ft ve Revize Ft (tahmin) ----
    // Revize kategorisi, kategorisi aynı olan Dönem Ft satırına yazılır (aynı kategoride birden çok satır varsa sonuncusu: CNG satırları önce gelir);
    // karşılığı olmayan revize kategorileri ayrı satır olarak altta.
    const vsat = dsat.map((x) => ({ tur: 'satir', x, rk: null }));
    const yalnizRev = [];
    for (const k of GT.S.ana.revizeKategorileri || []) {
      let j = -1;
      vsat.forEach((r, i) => { if (r.x.kat === k) j = i; });
      if (j >= 0 && !vsat[j].rk) vsat[j].rk = k; else yalnizRev.push({ tur: 'rev', rk: k });
    }
    vsat.push(...yalnizRev, { tur: 'top', ad: 'Toplam Sm3 (taşıma / Konut hariç)' }, { tur: 'matrah', ad: 'Matrah TL' }, { tur: 'kdvli', ad: 'KDV dahil TL (revize: net fiyat farkı)' });
    const renk = u.sirketRenk(sirket);
    const k0 = u.el(`<div class="kart veri-kart"><h3>Dönem Ft ve Revize Ft · ${u.esc(sirket)} <span class="soluk kucuk">${u.esc(u.ayAd(ay))} · miktar (Sm3)</span></h3><div class="g"></div><p class="kucuk soluk">Dönem Ft: bu ayın fatura miktarı (1. Sm3). Revize Ft (tahmin): ${u.esc(u.ayAd(pm))} miktar düzeltmesinin tahmini, satırın kategorisine yazılır; Konut otomatik hesaplanır (−diğerleri). Gerçekleşen revize rakamları <a href="#/revize">Revize sayfasında</a>. Sütun başlığındaki ✎ ile o sütun kilitlenir.</p></div>`);
    kap.appendChild(k0);
    const gV = GT.grid.ciz(k0.querySelector('.g'), {
      sinif: 'iki-sutun',
      sutunlar: [
        { b: 'Satır / kademe', k: 'ad', tip: 'roText', w: 300, ipucu: (r) => (r.tur === 'top' ? 'Dönem Ft: taşıma hariç · Revize Ft: Konut hariç' : r.rk ? `Revize kategorisi: ${r.rk}` : '') },
        { b: 'Dönem Ft · Sm3', k: 'd', tip: 'num', w: 160, renk, kapali: kapD, kapaliTik: () => kilitTik('donem'), aciklama: 'Dönem faturası miktarı (1. Sm3). 2. Sm3, birim fiyat ve matrah aşağıdaki "Ayrıntılı hesap" bölümünde.', duzen: (r) => r.tur === 'satir', sinif: (r) => (r.tur === 'satir' ? '' : 'oto') },
        { b: 'Revize Ft (tahmin) · Sm3', k: 'r', tip: 'num', w: 160, renk, ayrac: true, kapali: kapR, kapaliTik: () => kilitTik('revize'), aciklama: REVIZE_TAHMIN, duzen: (r) => !!r.rk && r.rk !== 'Konut', sinif: (r) => (r.rk && r.rk !== 'Konut' ? '' : 'oto') },
      ],
      satirlar: vsat,
      satirSinif: (r) => (r.tur === 'top' || r.tur === 'matrah' || r.tur === 'kdvli' ? 'ara-toplam' : r.tur === 'rev' ? 'yalniz-rev' : r.x.tip === 'Taşıma' ? 'pasif' : ''),
      al(r, s) {
        if (s.k === 'ad') return r.tur === 'satir' ? `${r.x.satir}${r.x.satir !== r.x.kat ? ' · ' + r.x.kat : ''}` : r.tur === 'rev' ? `${r.rk} (yalnız revize)` : r.ad;
        if (s.k === 'd') {
          if (r.tur === 'satir') return typeof r.x.s1 === 'number' ? r.x.s1 : null;
          if (r.tur === 'rev') return null;
          const b = h.botasDonem(ay, sirket);
          return r.tur === 'top' ? b.sm3 : r.tur === 'matrah' ? b.matrah : b.kdvli;
        }
        if (r.tur === 'top' || r.tur === 'matrah' || r.tur === 'kdvli') {
          const rv = h.botasRevize(ay, sirket);
          return r.tur === 'top' ? rv.sm3 : r.tur === 'matrah' ? u.sum(rv.satirlar, (y) => y.matrah) : rv.net;
        }
        if (!r.rk) return null;
        if (r.rk === 'Konut') { const bb = GT.S.donem[ay] && GT.S.donem[ay].botas[sirket]; return bb && (bb.revize || []).length ? -h.botasRevize(ay, sirket).sm3 : null; }
        const x = revBul(r.rk);
        return x && typeof x.s === 'number' ? x.s : null;
      },
      yaz(r, s, v) {
        if (s.k === 'd') { r.x.s1 = v === null ? 0 : v; GT.app.botasYaz(ay, sirket, r.x, 'donem'); return; }
        const x = revBul(r.rk);
        if (v === null) delete x.s; else x.s = v;
        GT.app.botasYaz(ay, sirket, x, 'revize');
        const konut = revBul('Konut');
        if (konut && konut._yer) GT.app.botasYaz(ay, sirket, konut, 'revize');
      },
      degisti: () => { GT.store.donemDegisti(ay); hepsiniYenile(gV); },
    });
    gridler.push(gV);

    // ---- ayrıntılı hesap (kapalı başlar): 1. / 2. Sm3, birim fiyat, matrah, elle matrah, indirim; revize birim fiyatı ve matrahı ----
    const ayr = u.el(`<details class="ayrinti-kart"${ayrintiAcik ? ' open' : ''}><summary>Ayrıntılı hesap <span class="soluk kucuk">2. Sm3 · birim fiyat · matrah · elle matrah · indirim · revize fiyatı</span></summary></details>`);
    ayr.addEventListener('toggle', () => { ayrintiAcik = ayr.open; });
    kap.appendChild(ayr);
    const k1 = u.el('<div class="kart"><h3>Dönem faturası (Dönem Ft)</h3><div class="g"></div><p class="kucuk soluk">Matrah = 1. Sm3 × (Botaş fiyatı + ÖTV) + 2. Sm3 × (2. fiyat + 2. ÖTV). Taşıma satırı yalnızca miktar takibidir. "Elle matrah" doluysa hesaplanan yerine o kullanılır.</p></div>');
    ayr.appendChild(k1);
    const sut1 = [
      { b: 'Satır', k: 'satir', tip: 'roText', w: 220 },
      { b: 'Kategori', k: 'kat', tip: 'roText' },
      { b: 'Tip', k: 'tip', tip: 'roText' },
      { b: '1. Sm3', k: 's1', tip: 'num', top: true, w: RAKAM_W, kapali: kapD },
      { b: '2. Sm3', k: 's2', tip: 'num', top: true, w: RAKAM_W, kapali: kapD },
      Object.assign({ b: '1. birim fiyat', k: 'p1', tip: 'ro', d: 6 }, FIYAT_SUTUN),
      Object.assign({ b: '2. birim fiyat', k: 'p2', tip: 'ro', d: 6 }, FIYAT_SUTUN),
      { b: 'Matrah', k: 'matrah_', tip: 'ro', top: true, w: RAKAM_W, sinif: (r) => (r.matrah !== undefined && typeof r.matrah === 'number' ? 'isaretli' : '') },
      { b: 'KDV dahil', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
      { b: 'Elle matrah', k: 'matrah', tip: 'num', w: RAKAM_W, kapali: kapD, aciklama: 'Boş bırakılırsa hesaplanan matrah kullanılır' },
      { b: 'İndirim (matrah)', k: 'indirim', tip: 'num', w: RAKAM_W, kapali: kapD, aciklama: 'KDV dahil tutardan düşülecek matrah tutarı (KDV dahil = (matrah − indirim) × 1,2)' },
    ];
    fiyatTiklama(k1, sut1, (ri) => (dsat[ri] ? { c: h.botasSatir(ay, dsat[ri]), ozel2: typeof dsat[ri].f2 === 'number' } : null), { kim: sirket });
    const g1 = GT.grid.ciz(k1.querySelector('.g'), {
      sutunlar: sut1,
      satirlar: dsat,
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
      degisti: () => { GT.store.donemDegisti(ay); hepsiniYenile(g1); },
    });
    gridler.push(g1);

    const k2 = u.el(`<div class="kart"><h3 title="${u.esc(REVIZE_TAHMIN)}">Revize Ft (tahmin) · önceki ay miktar düzeltmesi <span class="soluk kucuk">${u.ayAd(pm)} fiyatıyla</span></h3><div class="g"></div><p class="kucuk soluk">Konut satırı otomatik hesaplanır: diğer kategorilerin toplam Sm3'ünün eksisi (Konut'tan serbest kategorilere aktarılan miktar). Pozitif tutarlar Botaş, negatif tutarlar Enerya lehine fiyat farkıdır. Gerçekleşen revize rakamları Revize sayfasındadır.</p></div>`);
    ayr.appendChild(k2);
    const g2 = GT.grid.ciz(k2.querySelector('.g'), {
      sutunlar: [
        { b: 'Kategori', k: 'kat', tip: 'roText', w: 220 },
        { b: 'Düzeltilen Sm3', k: 's', tip: 'num', w: RAKAM_W, kapali: kapR, duzen: (r) => r.kat !== 'Konut', sinif: (r) => (r.kat === 'Konut' ? 'oto' : '') },
        { b: 'Birim fiyat', k: 'fiyat', tip: 'ro', d: 6 },
        { b: 'Matrah', k: 'matrah_', tip: 'ro', top: true, w: RAKAM_W },
        { b: 'KDV dahil', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
        { b: 'Elle matrah', k: 'matrah', tip: 'num', w: RAKAM_W, kapali: kapR },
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
        const konut = revBul('Konut');
        if (konut && konut._yer) GT.app.botasYaz(ay, sirket, konut, 'revize');
      },
      degisti: () => { GT.store.donemDegisti(ay); hepsiniYenile(g2); },
    });
    gridler.push(g2);
  }

  // ---------- grup toplamı (v33, kullanıcı istedi): ENERYA = bütün illerin toplamı, BÜYÜK MAR. = Yalova + Çorlu ----------
  // v34 (kullanıcı istedi): grup toplamında bir ile tıklanınca o şirketin ayrıntısı sayfayı değiştirmeden pencerede açılır;
  // "‹ Geri" (ya da Esc) ile grup toplamına dönülür. Penceredeki değişiklikler kapanınca grubun toplamına yansır.
  async function sirketPenceresi(ay, ad) {
    const ic = u.el('<div class="sirket-pencere"></div>');
    let kapat = null;
    const ciz = () => {
      ic.innerHTML = '';
      const ust = u.el(`<div class="sp-ust"><button type="button" class="btn kucuk sp-geri" title="Grup toplamına dön (Esc)">‹ Geri</button><span class="sirket-baslik" style="--renk:${u.sirketRenk(ad)}"><i></i>${u.esc(ad)}</span><span class="kucuk soluk">${u.esc(u.ayAd(ay))} · Botaş alışları</span></div>`);
      ust.querySelector('.sp-geri').onclick = () => { if (kapat) kapat('geri'); };
      ic.appendChild(ust);
      const alan = u.el('<div></div>');
      ic.appendChild(alan);
      sirketDetay(alan, ay, { sirket: ad }, { yeniden: ciz });
    };
    ciz();
    const r = await u.modal({
      baslik: `${ad} · Dönem Ft ve Revize Ft`, icerik: ic,
      butonlar: [{ yazi: '‹ Geri', deger: 'geri' }, { yazi: 'Şirket sayfasında aç →', tip: 'ana', deger: 'ac' }],
      // açılınca imleç bir miktar kutusuna değil "‹ Geri" düğmesine gelir (yanlışlıkla yazılmasın)
      acilinca: (_, k) => { kapat = k; ic.closest('.modal').classList.add('sirket-modal'); setTimeout(() => { const g = ic.querySelector('.sp-geri'); if (g) g.focus(); }, 60); },
    });
    const app = GT.app;
    if (app.sayfa !== 'botas' || !/^#\/botas\b/.test(location.hash)) return; // pencereden başka sayfaya gidildi (örn. Fiyatlar'da düzenle)
    if (r === 'ac') { const dr = app.durum.botas; dr.sirket = ad; dr.grup = null; dr.sekme = 'sirket'; }
    app.ciz();
  }
  function grupDetay(kap, ay, uy, g) {
    const h = GT.h, pm = u.ayKaydir(ay, -1);
    const l = uy.map((s) => ({ s, b: h.botasDonem(ay, s.ad), r: h.botasRevize(ay, s.ad) }));
    const T = (f) => u.sum(l, f);
    const b = { sm3: T((x) => x.b.sm3), konutSm3: T((x) => x.b.konutSm3), serbestSm3: T((x) => x.b.serbestSm3), tasimaSm3: T((x) => x.b.tasimaSm3), matrah: T((x) => x.b.matrah), kdvli: T((x) => x.b.kdvli) };
    const rv = { net: T((x) => x.r.net), pos: T((x) => x.r.pos), neg: T((x) => x.r.neg) };
    const oz = u.el(ozetHtml(b, rv)); oz.classList.add('kucuk-kartlar'); // v34: kısa kartlar, sayfa yukarıdan başlasın
    kap.appendChild(oz);
    // revize: kategori toplamları (bütün şirketler)
    const katlar = [];
    for (const k of GT.S.ana.revizeKategorileri || []) katlar.push(k);
    for (const x of l) for (const s of x.r.satirlar) if (!katlar.includes(s.kat)) katlar.push(s.kat);
    const rsat = katlar.map((kat) => {
      const ss = l.map((x) => x.r.satirlar.find((y) => y.kat === kat)).filter(Boolean);
      return { kat, s: ss.length ? u.sum(ss, (y) => y.s) : null, fiyat: h.botasFiyat(pm, kat).f1, matrah: u.sum(ss, (y) => y.matrah), kdvli: u.sum(ss, (y) => y.kdvli), var: ss.length > 0 };
    });
    const k2 = u.el(`<div class="kart"><h3 title="${u.esc(REVIZE_TAHMIN)}">Revize Ft (tahmin) · önceki ay miktar düzeltmesi · toplam <span class="soluk kucuk">${u.ayAd(pm)} fiyatıyla · ${uy.length} şirket</span></h3><div class="g"></div><p class="kucuk soluk">Şirketlerin revize satırlarının toplamı. Girmek ya da değiştirmek için şirket düğmesine tıklayın ya da "Revize Bilg. Tahm." sekmesini kullanın.</p></div>`);
    kap.appendChild(k2);
    GT.grid.ciz(k2.querySelector('.g'), {
      altToplam: true, satirlar: rsat,
      sutunlar: [
        { b: 'Kategori', k: 'kat', tip: 'roText', w: 220 },
        { b: 'Düzeltilen Sm3', k: 's', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { b: 'Birim fiyat', k: 'fiyat', tip: 'ro', d: 6 },
        { b: 'Matrah', k: 'matrah', tip: 'ro', top: true, w: RAKAM_W },
        { b: 'KDV dahil', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
      ],
      satirSinif: (r) => (r.var ? '' : 'pasif'),
      al: (r, s) => (s.k === 'kat' ? r.kat : !r.var && s.k !== 'fiyat' ? null : r[s.k]),
    });
    // iller (şirketler): her birinin toplamı
    const k3 = u.el(`<div class="kart iller-kart"><h3>İller · toplam <span class="soluk kucuk">ile tıklayınca o şirketin Dönem Ft ve Revize Ft bilgisi pencerede açılır</span></h3><div class="g"></div></div>`);
    kap.appendChild(k3);
    GT.grid.ciz(k3.querySelector('.g'), {
      altToplam: true, satirlar: l, sinif: 'iller-kisa',
      satirRenk: (x) => u.sirketRenk(x.s.ad),
      sutunlar: [
        { b: 'Şirket', k: 'ad', tip: 'roText', w: 150 },
        { b: 'Dönem Sm3', k: 'sm3', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { b: 'Konut Sm3', k: 'konutSm3', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { b: 'Serbest Sm3', k: 'serbestSm3', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { b: 'Taşıma Sm3', k: 'tasimaSm3', tip: 'ro', d: 2, top: true, w: RAKAM_W },
        { b: 'Matrah', k: 'matrah', tip: 'ro', top: true, w: RAKAM_W },
        { b: 'Dönem faturası (KDV dahil)', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
        { b: 'Net fiyat farkı', k: 'net', tip: 'ro', top: true, w: RAKAM_W },
        { b: 'Ödenecek', k: 'odenecek', tip: 'ro', top: true, w: RAKAM_W },
      ],
      al: (x, s) => (s.k === 'ad' ? x.s.ad : s.k === 'net' ? x.r.net : s.k === 'odenecek' ? x.b.kdvli + x.r.net : x.b[s.k]),
    });
    k3.querySelector('tbody').addEventListener('click', (e) => {
      const tr = e.target.closest('tr'); const ri = tr ? [...tr.parentElement.rows].indexOf(tr) : -1;
      if (!l[ri]) return;
      sirketPenceresi(ay, l[ri].s.ad);
    });
    k3.querySelector('tbody').title = 'Tıklayın: şirketin Dönem Ft ve Revize Ft bilgisi pencerede açılır';
    // dönem faturası: kademe toplamları
    const tanim = GT.S.ana.botasSatirlari || [];
    const dsat = tanim.map((t) => {
      const ss = l.map((x) => x.b.satirlar.find((y) => y.satir === t.satir && y.kat === t.kat)).filter(Boolean);
      const ilk = ss[0] || h.botasSatir(ay, { satir: t.satir, kat: t.kat, tip: t.tip });
      return { t, c: ilk, s1: u.sum(ss, (y) => y.s1), s2: u.sum(ss, (y) => y.s2), matrah: u.sum(ss, (y) => y.matrah), kdvli: u.sum(ss, (y) => y.kdvli), ozel2: false };
    });
    const k1 = u.el(`<div class="kart"><h3>Dönem faturası (Dönem Ft) · toplam <span class="soluk kucuk">${uy.length} şirket</span></h3><div class="g"></div><p class="kucuk soluk">Kademe başına bütün şirketlerin toplamı. Birim fiyata tıklayınca Botaş fiyatı + ÖTV ayrıntısı açılır.</p></div>`);
    kap.appendChild(k1);
    const sut1 = [
      { b: 'Satır', k: 'satir', tip: 'roText', w: 220 },
      { b: 'Kategori', k: 'kat', tip: 'roText' },
      { b: 'Tip', k: 'tip', tip: 'roText' },
      { b: '1. Sm3', k: 's1', tip: 'ro', d: 2, top: true, w: RAKAM_W },
      { b: '2. Sm3', k: 's2', tip: 'ro', d: 2, top: true, w: RAKAM_W },
      Object.assign({ b: '1. birim fiyat', k: 'p1', tip: 'ro', d: 6 }, FIYAT_SUTUN),
      Object.assign({ b: '2. birim fiyat', k: 'p2', tip: 'ro', d: 6 }, FIYAT_SUTUN),
      { b: 'Matrah', k: 'matrah', tip: 'ro', top: true, w: RAKAM_W },
      { b: 'KDV dahil', k: 'kdvli', tip: 'ro', top: true, w: RAKAM_W },
    ];
    fiyatTiklama(k1, sut1, (ri) => dsat[ri] || null, { kim: grupUzun(g) + ' toplamı' });
    GT.grid.ciz(k1.querySelector('.g'), {
      altToplam: true, satirlar: dsat,
      satirSinif: (r) => (r.t.tip === 'Taşıma' ? 'pasif' : ''),
      sutunlar: sut1,
      al: (r, s) => (s.k === 'satir' || s.k === 'kat' || s.k === 'tip' ? r.t[s.k] : s.k === 'p1' || s.k === 'p2' ? r.c[s.k] : r[s.k]),
    });
    // v35 (kullanıcı istedi): sıra İller toplamı (kısa) → Dönem Ft → Revize
    kap.append(k3, k1, k2);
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
      // v33 (kullanıcı istedi): ENERYA ve BÜYÜK MAR. başlıkları tıklanınca grubun toplamı (Şirket Toplam Detay sekmesinde)
      const sirketSekme = dr.sekme === 'sirket';
      kap.appendChild(sirketSeridi(sirketSekme && !grupVar(dr) ? dr.sirket : null, (ad) => { dr.sirket = ad; dr.grup = null; dr.sekme = 'sirket'; app.ciz(); },
        { grupSecili: sirketSekme && grupVar(dr) ? dr.grup : null, onGrup: (g) => { dr.grup = g; dr.sekme = 'sirket'; app.ciz(); }, soluklastir: true }));
      // v33 (kullanıcı istedi): "Toplu giriş" yazısı yok; sekmeler Dönem Fatura Bilg. · Revize Bilg. Tahm. · Şirket Toplam Detay
      const sek = u.el(`<div class="sekmeler">
        <button data-s="toplu" title="Dönem faturası bilgileri: bütün şirketlerin kademe miktarları">Dönem Fatura Bilg.</button><button data-s="topluRev" title="Revize bilgileri (tahmin): önceki ay miktar düzeltmeleri">Revize Bilg. Tahm.</button><button data-s="sirket" title="Seçili şirketin ya da grubun (Enerya, Büyük Marmara) toplamı ve ayrıntısı">Şirket Toplam Detay</button></div>`);
      sek.querySelector(`[data-s="${dr.sekme}"]`).classList.add('aktif');
      // v35 (kullanıcı istedi): "Revize Bilg. Tahm." üzerine gelince buradaki revizenin tahmin olduğu, gerçekleşenin Revize sayfasında olduğu görünür
      balonKapat();
      ipucuBagla(sek.querySelector('[data-s="topluRev"]'), REVIZE_TAHMIN);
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
        ara.innerHTML = `<span class="kucuk soluk">Önceki ay (${u.ayAd(u.ayKaydir(ay, -1))}) için Konut'tan serbest kategorilere düzeltilen Sm3 miktarlarını girin. Konut satırı otomatik hesaplanır. Buradaki rakamlar tahmindir; gerçekleşen revize <a href="#/revize">Revize sayfasında</a>.</span>`;
        topluRevize(alan, ay);
      } else if (grupVar(dr)) {
        const uy = grupUyeleri(dr.grup);
        // v34: kısa tek satır (sayfa yukarıdan başlasın); şirket adları başlığın üzerine gelince görünür
        ara.innerHTML = `<span class="sirket-baslik grup-baslik" title="${u.esc(uy.map((s) => s.ad).join(', '))}"><i></i>${u.esc(grupUzun(dr.grup))} · ${u.esc(grupAciklama(dr.grup, uy))} toplamı</span><span class="kucuk soluk">${uy.length} şirket · bir ile tıklayınca Dönem Ft ve Revize Ft bilgisi pencerede açılır</span>`;
        grupDetay(alan, ay, uy, dr.grup);
      } else {
        ara.innerHTML = dr.sirket ? `<span class="sirket-baslik" style="--renk:${u.sirketRenk(dr.sirket)}"><i></i>${u.esc(dr.sirket)}</span><span class="kucuk soluk">Üstte toplamlar, altta Dönem Ft ve Revize Ft girişi. Renkli şirket düğmeleriyle hızlı geçiş; ALL, ENERYA ya da BÜYÜK MAR. toplamı gösterir.</span>` : '';
        if (dr.sirket) sirketDetay(alan, ay, dr); else alan.innerHTML = '<div class="uyari-kutu">Önce "Tanımlar" sayfasından şirket ekleyin.</div>';
      }
    },
  };
})();
