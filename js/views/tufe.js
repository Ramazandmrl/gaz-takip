/* TÜFE / Yİ-ÜFE sayfası (v45, kullanıcı istedi): bütün yılların TÜFE ve Yİ-ÜFE'si, son satıra giriş + kilit, ayın 3'ü, iki baz yılı,
   programdaki verinin resmî veriyle denetimi ve TÜFE'nin etkilediği yerler. Hesap ve veri: js/endeks.js, js/endeks-veri.js.
   Sayfa düzeni: solda "Aylık giriş" ve altında "Bütün yıllar" tablosu; sağda etkisi, veri kontrolü ve yıllık oran grafiği.
   Geniş olmayan ekranda sağdakiler iki tablonun arasına yan yana girer. Telefonda yalnız görüntüleme. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, E = GT.endeks;
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const KAYIT = 'gt.tufeSayfa';
  const RENK = { tufe: '#c0262d', ufe: '#1f5fa6' };
  const AD = { tufe: 'TÜFE', ufe: 'Yİ-ÜFE' };
  const YENI = 'Yeni seri', ILK = 'İlk seri';
  const iki = (n) => String(n).padStart(2, '0');
  const yz = (v, d = 2) => (ok(v) ? (u.yuvarla(v, d + 2) < 0 ? '−' : '') + u.fmtYuzde(Math.abs(v), d) : '–');
  const en = (v) => (ok(v) ? u.fmt(v, 2) : '–');
  const KAYNAK = { tcmb: 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Enflasyon+Verileri/Tuketici+Fiyatlari', tuik: 'https://veriportali.tuik.gov.tr/' };
  const tarihUzun = (d) => `${d.getDate()} ${u.AYLAR[d.getMonth()]} ${d.getFullYear()} ${u.gunAd(d)}`;

  // ---------------- seçimler ----------------
  let secim = null;
  const D = () => {
    if (!secim) { secim = { seri: 'tufe', gos: 'aylik', baz: '03', don: 0, gdon: 10 }; try { Object.assign(secim, JSON.parse(localStorage.getItem(KAYIT) || '{}') || {}); } catch (e) { /* varsayılan */ } }
    return secim;
  };
  const sakla = (x) => { Object.assign(D(), x); try { localStorage.setItem(KAYIT, JSON.stringify(secim)); } catch (e) { /* dolu */ } };
  /** Bu oturumdaki açık satırlar, yarım kalan girişler ve açık yıllar */
  const O = () => { const d = (GT.app.durum.tufe = GT.app.durum.tufe || {}); for (const k of ['acik', 'taslak', 'yil', 'acan']) if (!d[k]) d[k] = {}; return d; };
  const cip = (ad, v, yazi, aktif, ipucu, pasif) => `<button type="button" class="kd-cip${aktif ? ' aktif' : ''}" data-${ad}="${u.esc(v)}" aria-pressed="${!!aktif}"${pasif ? ' disabled' : ''}${ipucu ? ` title="${u.esc(ipucu)}"` : ''}>${yazi}</button>`;

  // ---------------------------------------------------------------------
  //  1) Aylık giriş
  // ---------------------------------------------------------------------
  function satirBilgi(ay, m) {
    const H = GT.h, k = H.tufeKayit(ay), g = E.gecikme(), ek = u.ayKaydir(ay, g);
    const e03 = m ? m.e03 : k && ok(k.endeks) ? k.endeks : null;
    const d03 = m ? E.oranOf(m, ay) : (H.tufeDegisim(ay) !== null ? H.tufeDegisim(ay) : E.aylik('tufe', ay));
    // yeni seri oranı TÜİK'in yayımladığı endeksten; resmî verisi olmayan ayda girilen oran
    const d25 = !m && E.resmiMi(ay) ? E.degisim('tufe', ay, 1) : d03;
    const y = E.tufe03(u.ayKaydir(ay, -12));
    const yil = !m && E.resmiMi(ay) ? E.yillik('tufe', ay) : ok(e03) && y ? e03 / y - 1 : null;
    const yuv = (GT.S.ana.ayarlar || {}).tufeYuvarlama, car = ok(d03) ? 1 + (yuv === undefined || yuv >= 0 ? u.yuvarla(d03, yuv === undefined ? 4 : yuv) : d03) : null;
    return { ay, ek, e03, e25: ok(e03) ? u.yuvarla(e03 / E.K, 2) : null, d03, d25, yil, ufe: E.ufe(ay), uA: E.aylik('ufe', ay), uY: E.yillik('ufe', ay), car };
  }
  const KOLON = 12;
  const kilitDugme = (ay, acik, buyuk, ipucu) => buyuk
    ? `<button type="button" class="tf-kilit${acik ? ' acik' : ''}" role="switch" aria-checked="${acik}" data-kilit="${ay}" title="${u.esc(ipucu)}"><span class="tf-top" aria-hidden="true">${acik ? '🔓' : '🔒'}</span><span class="tf-kyazi">${acik ? 'Açık' : 'Kilitli'}</span></button>`
    : `<button type="button" class="tf-kmini${acik ? ' acik' : ''}" aria-pressed="${!acik}" data-kilit="${ay}" title="${u.esc(ipucu)}" aria-label="${u.esc(`${u.ayAd(ay)}: ${acik ? 'açık' : 'kilitli'}. ${ipucu}`)}"><span aria-hidden="true">${acik ? '🔓' : '🔒'}</span>${acik ? 'Açık' : 'Kilitli'}</button>`;

  function girisKart(ay) {
    const app = GT.app, H = GT.h, o = O(), salt = !!app.salt;
    const ka = H.tufeKaynakAy(ay), hedef = H.tufeKaynakAy(app.sonAy());
    const bek = E.bekleyen(hedef), bekSet = new Set(bek);
    const kay = (GT.S.ana.tufe || []).map((x) => x.ay).filter((a) => E.girildi(a) && !bekSet.has(a)).sort().reverse();
    const sonK = kay[0] || null;
    const acikMi = (a) => !salt && (bekSet.has(a) ? (o.acik[a] === undefined ? E.aciklandi(a) : o.acik[a]) : !!o.acik[a]) && !app.kilitli(u.ayKaydir(a, E.gecikme()));
    const k = u.el(`<section class="kart tf-kart tf-giris"><div class="tf-bas"><h3>${salt ? 'Aylar' : 'Aylık giriş'} <span class="soluk">en yeni ay üstte</span></h3><span class="tf-sag"></span></div><div class="tablo-kap"></div><div class="tf-not"></div></section>`);

    const kutu = (a, alan, v, ad, y = 2) => `<td class="gr"><input class="gi tf-gi" type="text" inputmode="decimal" autocomplete="off" data-ay="${a}" data-alan="${alan}" value="${ok(v) ? u.fmt(v, y) : ''}" aria-label="${u.esc(`${u.ayAd(a)} ${ad}`)}"></td>`;
    const bos = '<span class="bos">–</span>', hc = (v, f, s = '') => `<td class="${s}">${ok(v) ? f(v) : bos}</td>`;
    const kontrol = (a) => {
      const r = E.resmiOran(a), d = H.tufeDegisim(a);
      if (d === null || r === null) return `<td class="tf-k">${bos}</td>`;
      return u.yuvarla(d, 4) === r ? `<td class="tf-k ok" title="TÜİK / TCMB: ${yz(r)} · programdaki oran aynı">✓</td>` : `<td class="tf-k fark" title="TÜİK / TCMB: ${yz(r)} · programdaki oran ${yz(d)}">⚠ ${yz(r)}</td>`;
    };
    function satir(a, bekler) {
      const acik = acikMi(a), m = acik || bekler ? o.taslak[a] || (bekler ? E.hazir(a) : null) : null;
      const b = satirBilgi(a, bekler ? m || { e03: null, yz: null } : acik && m ? m : null), ekilit = app.kilitli(b.ek);
      const ufeV = o.taslak[a] && 'ufe' in o.taslak[a] ? o.taslak[a].ufe : b.ufe;
      const rebaz = a === '2026-01';
      const s = [a === ka ? 'secili' : '', acik ? 'tf-acik' : '', bekler ? 'tf-bekler' : '', rebaz ? 'tf-rebaz' : '', a === sonK && !bekler ? 'tf-son' : ''].filter(Boolean).join(' ');
      const ip = bekler ? (acik ? 'Giriş açık. Kapatmak için tıklayın' : 'Kilitli. Elle girmek için tıklayıp açın')
        : ekilit ? `${u.ayAd(b.ek)} kapanmış bir ay: açmak için tıklayın` : acik ? 'Düzenlemeye açık. Kilitlemek için tıklayın' : 'Kilitli. Düzeltmek için tıklayıp açın';
      let h = `<tr class="${s}" data-satir="${a}"><th>${u.esc(u.ayAd(a))}</th>`
        + (acik ? kutu(a, 'e25', b.e25, 'TÜFE endeksi, 2025=100') + kutu(a, 'yz', ok(b.d25) ? b.d25 * 100 : null, 'TÜFE aylık değişim, yüzde') : hc(b.e25, en, 'ayir') + hc(b.d25, yz, 'tf-o'))
        + (acik ? kutu(a, 'e03', b.e03, 'TÜFE endeksi, 2003=100') : hc(b.e03, en, 'ayir')) + `<td class="tf-o" data-c="d03">${ok(b.d03) ? yz(b.d03) : bos}</td>`
        + `<td class="ayir" data-c="yil">${ok(b.yil) ? yz(b.yil) : bos}</td>`
        + (acik && a > E.son ? kutu(a, 'ufe', ufeV, 'Yİ-ÜFE endeksi') : hc(b.ufe, en, 'ayir')) + `<td class="tf-u" data-c="uA">${ok(b.uA) ? yz(b.uA) : bos}</td><td class="tf-u" data-c="uY">${ok(b.uY) ? yz(b.uY) : bos}</td>`
        + `<td class="ayir sol">${u.esc(u.ayAd(b.ek))}</td><td class="tf-c" data-c="car">${ok(b.car) ? '× ' + u.fmt(b.car, 4) : bos}</td>` + (bekler ? `<td class="tf-k">${bos}</td>` : kontrol(a))
        + `<td class="tf-kt">${salt ? '' : kilitDugme(a, acik, bekler || a === sonK, ip)}</td></tr>`;
      if (bekler) {
        const ac = E.aciklandi(a), resmi = E.resmiMi(a), gun = Math.ceil((E.aciklama(a) - new Date()) / 864e5);
        const yazi = resmi ? `<b>TÜİK açıkladı</b> (${u.tarih(E.aciklama(a))}). Rakamlar hazır; <b>programa henüz işlenmedi</b>.`
          : ac ? `<b>${u.tarih(E.aciklama(a))}</b> tarihinde açıklandı. 2025=100 endeksini ya da aylık oranı yazın; diğerleri hesaplanır.`
            : `<b>${tarihUzun(E.aciklama(a))}</b> saat 10.00'da açıklanacak (${gun > 1 ? gun + ' gün' : 'yarın'}).${acik ? ' Tahminî değer de yazabilirsiniz.' : ''}`;
        h += `<tr class="tf-alt${acik ? ' tf-acik' : ''}${ac ? '' : ' tf-sonra'}" data-alt="${a}"><td colspan="${salt ? KOLON : KOLON + 1}"><div class="tf-altk"><span class="tf-mesaj">${yazi}</span>${ac && !salt ? `<span class="tf-kaynak"><a href="${KAYNAK.tuik}" target="_blank" rel="noopener">TÜİK ↗</a><a href="${KAYNAK.tcmb}" target="_blank" rel="noopener">TCMB ↗</a></span>` : ''}${acik ? `<button type="button" class="btn ana" data-kaydet="${a}">✓ Kaydet ve kilitle</button>` : ''}</div></td></tr>`;
      } else if (acik) {
        h += `<tr class="tf-alt tf-acik" data-alt="${a}"><td colspan="${KOLON + 1}"><div class="tf-altk"><span class="tf-mesaj">Düzenlemeye açık: yazdığınız değer hemen kaydedilir ve <b>${u.esc(u.ayAd(b.ek))}</b> hizmet bedeline işler. Geri almak için üstteki ↶.</span>${a === sonK ? `<button type="button" class="btn tehlike kucuk" data-sil="${a}">Bu ayı sil</button>` : ''}</div></td></tr>`;
      }
      return h;
    }
    const yillar = Array.from(new Set(kay.map((a) => a.slice(0, 4))));
    const yilAcik = (y) => (o.yil[y] === undefined ? y === yillar[0] || y === ka.slice(0, 4) : o.yil[y]);
    const yilSatir = (y) => {
      const l = kay.filter((a) => a.slice(0, 4) === y), s = l[0], ar = `${+y - 1}-12`, n = u.ayFark(ar, s), f = E.degisim('tufe', s, n), fu = E.degisim('ufe', s, n), ac = yilAcik(y), yi = `${n < 12 ? `${n} ay` : 'yıl sonu'}`;
      return `<tr class="yil"><th class="yl"><button type="button" class="agac-ac" data-yil="${y}" aria-expanded="${ac}" title="${y}: ayları ${ac ? 'kapat' : 'aç'}">${ac ? '−' : '+'}</button>${y}</th>
        <td class="ayir">${en(E.tufe25(s))}</td><td class="tf-o">${yz(f)}<small>${yi}</small></td><td class="ayir">${en(E.tufe03(s))}</td><td class="tf-o">${yz(f)}<small>${yi}</small></td><td class="ayir">${yz(E.yillik('tufe', s))}</td>
        <td class="ayir">${en(E.ufe(s))}</td><td class="tf-u">${yz(fu)}<small>${yi}</small></td><td class="tf-u">${yz(E.yillik('ufe', s))}</td><td class="ayir" colspan="${salt ? 3 : 4}"></td></tr>`;
    };
    const bas = `<tr><th rowspan="2">Ay</th><th class="ayir g" colspan="2">${YENI} <small>2025 = 100</small></th><th class="ayir g" colspan="2">${ILK}, devam <small>2003 = 100</small></th><th class="ayir" rowspan="2">TÜFE<br>yıllık</th><th class="ayir g u" colspan="3">Yİ-ÜFE <small>2003 = 100</small></th><th class="ayir g" colspan="2">Hizmet bedeline etkisi</th><th rowspan="2" title="Programdaki aylık oran, TÜİK / TCMB'nin yayımladığı oranla aynı mı?">TCMB</th>${salt ? '' : '<th rowspan="2">Kilit</th>'}</tr>
      <tr><th class="ayir">Endeks</th><th>Aylık</th><th class="ayir">Endeks</th><th>Aylık</th><th class="ayir">Endeks</th><th>Aylık</th><th>Yıllık</th><th class="ayir sol">Uygulandığı ay</th><th>Çarpan</th></tr>`;
    const tablo = `<table class="tufe-tablo tg-tablo tf-tablo"><thead>${bas}</thead><tbody>${bek.slice().reverse().map((a) => satir(a, true)).join('')}${yillar.map((y) => yilSatir(y) + (yilAcik(y) ? kay.filter((a) => a.slice(0, 4) === y).map((a) => satir(a, false)).join('') : '')).join('')}</tbody></table>`;
    k.querySelector('.tablo-kap').innerHTML = tablo;
    const a25 = E.tufe03('2025-12');
    k.querySelector('.tf-not').innerHTML = `<b>Baz yılı:</b> TÜİK, Ocak 2026'da TÜFE'yi yeniden 100'den başlattı (2025 ortalaması ${u.fmt(E.K * 100, 2)} = 100). Yeni seri × ${u.fmt(E.K, 5)} = ilk seri. Örnek Aralık 2025: ${u.fmt(E.tufe25('2025-12'), 2)} = ${u.fmt(a25, 2)}. İki seride de aylık ve yıllık oran aynıdır; program hesapta ilk seriyi kullanır.`;

    // --- işlemler ---
    const ciz = (odak) => { app.ciz(); if (odak) { const x = document.querySelector(`#icerik ${odak}`); if (x) { x.focus({ preventScroll: true }); if (x.select) x.select(); } } };
    const sayi = (t) => { const v = u.parseNum(t); return Number.isNaN(v) ? undefined : v; };
    function canli(inp) {
      const a = inp.dataset.ay, alan = inp.dataset.alan, v = sayi(inp.value), tr = inp.closest('tr');
      inp.classList.toggle('hatali', v === undefined);
      if (v === undefined) return null;
      const kyt = GT.h.tufeKayit(a), eski = o.taslak[a] || E.hazir(a) && bekSet.has(a) && E.hazir(a) || { e03: kyt && ok(kyt.endeks) ? kyt.endeks : null, yz: kyt && ok(kyt.degisim) ? kyt.degisim : null };
      let m;
      if (alan === 'ufe') m = Object.assign({}, eski, { ufe: v });
      else { m = E.isle(eski, alan, v, a); if ('ufe' in eski) m.ufe = eski.ufe; }
      o.taslak[a] = m;
      const b = satirBilgi(a, m), yaz = (q, h) => { const x = tr.querySelector(q); if (x) x.innerHTML = h; };
      const kt = (al, x) => { const i = tr.querySelector(`input[data-alan="${al}"]`); if (i && i !== inp) i.value = ok(x) ? u.fmt(x, 2) : ''; };
      if (alan !== 'ufe') {
        kt('e25', b.e25); kt('e03', b.e03); kt('yz', ok(b.d03) ? b.d03 * 100 : null);
        yaz('[data-c="d03"]', ok(b.d03) ? yz(b.d03) : bos); yaz('[data-c="yil"]', ok(b.yil) ? yz(b.yil) : bos); yaz('[data-c="car"]', ok(b.car) ? '× ' + u.fmt(b.car, 4) : bos);
        const ms = k.querySelector(`tr[data-alt="${a}"] .tf-mesaj`), ters = m.taban && ((alan === 'e25' && m.taban === '03') || (alan === 'e03' && m.taban === '25'));
        if (ms && bekSet.has(a) && ok(b.d03)) ms.innerHTML = Math.abs(b.d03) > 0.15 ? `<b class="tf-uyar">Aylık değişim ${yz(b.d03)} çıkıyor; rakamı kontrol edin.</b>` : `${ters ? `${u.fmt(v, 2)}, <b>${m.taban === '03' ? '2003' : '2025'}=100</b> endeksi olarak alındı. ` : ''}<b>${u.esc(u.ayAd(b.ek))}</b> hizmet bedeli × <b>${u.fmt(b.car, 4)}</b> olacak.`;
      } else { const p = E.ufe(u.ayKaydir(a, -1)), py = E.ufe(u.ayKaydir(a, -12)); yaz('[data-c="uA"]', ok(v) && p ? yz(v / p - 1) : bos); yaz('[data-c="uY"]', ok(v) && py ? yz(v / py - 1) : bos); }
      return m;
    }
    async function kaydet(a) {
      const i = bek.indexOf(a);
      if (i > 0) { u.toast(`Önce ${u.ayAd(bek[0])} girilmeli: aylık değişim bir önceki aya göre hesaplanır`, 'uyari'); return; }
      const m = o.taslak[a] || E.hazir(a), d = m ? E.oranOf(m, a) : null;
      if (!ok(d)) { u.toast('TÜFE endeksini ya da aylık oranı yazın', 'hata'); const x = k.querySelector(`input[data-ay="${a}"]`); if (x) x.focus(); return; }
      if (k.querySelector(`tr[data-satir="${a}"] input.hatali`)) { u.toast('Kırmızı kutudaki değer sayı değil', 'hata'); return; }
      if (Math.abs(d) > 0.15 && !(await u.onay(`${u.ayAd(a)} TÜFE değişimi ${yz(d)} olarak kaydedilecek. Doğru mu?`, { baslik: 'Alışılmadık oran', evet: 'Evet, kaydet' }))) return;
      E.yaz(a, m, 'ufe' in m ? m.ufe : undefined);
      delete o.taslak[a]; delete o.acik[a]; o.yil[a.slice(0, 4)] = true;
      GT.store.anaDegisti();
      const x = GT.h.tufeDegisim(a);
      if (x !== null) u.toast(`🔒 ${u.ayAd(a)} TÜFE ${yz(x)} kaydedildi; ${u.ayAd(u.ayKaydir(a, E.gecikme()))} hizmet bedeline uygulanır`, 'ok');
      ciz(`[data-kilit="${a}"]`);
    }
    async function kilit(a) {
      const ek = u.ayKaydir(a, E.gecikme()), su = acikMi(a);
      if (!su && app.kilitli(ek)) { // kapanmış ayı etkileyen kayıt: ay, programın kendi kilidiyle (ve yetkisiyle) açılır
        if (!(await app.kilitAc(ek))) return;
        o.acan[a] = ek;
      }
      o.acik[a] = !su; delete o.taslak[a];
      if (su && o.acan[a]) { const x = o.acan[a]; delete o.acan[a]; app.kilitle(x); }
      ciz(su ? `[data-kilit="${a}"]` : `input[data-ay="${a}"]`);
    }
    async function sil(a) {
      if (!(await u.onay(`${u.ayAd(a)} TÜFE kaydı silinsin mi? ${u.ayAd(u.ayKaydir(a, E.gecikme()))} hizmet bedeli artışsız hesaplanır.`, { evet: 'Sil', tehlike: true }))) return;
      GT.S.ana.tufe = GT.S.ana.tufe.filter((x) => x.ay !== a); E.ufeYaz(a, null);
      delete o.acik[a]; delete o.taslak[a];
      GT.store.anaDegisti(); ciz();
    }
    k.addEventListener('input', (e) => { if (e.target.matches('.tf-gi')) canli(e.target); });
    k.addEventListener('change', (e) => {
      const i = e.target; if (!i.matches('.tf-gi')) return;
      const a = i.dataset.ay, alan = i.dataset.alan;
      if (!canli(i)) { u.toast('Geçerli bir sayı yazın (örn. 142,33)', 'hata'); return; }
      if (bekSet.has(a)) { const b = satirBilgi(a, o.taslak[a]), x = { e25: b.e25, e03: b.e03, yz: ok(b.d03) ? b.d03 * 100 : null, ufe: o.taslak[a].ufe }[alan]; i.value = ok(x) ? u.fmt(x, 2) : ''; return; }
      const m = o.taslak[a], d = E.oranOf(m, a);
      if (alan === 'ufe') E.ufeYaz(a, m.ufe);
      else {
        if (ok(d) && Math.abs(d) > 0.3) { u.toast(`${u.ayAd(a)} değişimi ${yz(d)} çıkıyor; kaydedilmedi. Rakamı kontrol edin.`, 'hata'); delete o.taslak[a]; ciz(`input[data-ay="${a}"][data-alan="${alan}"]`); return; }
        E.yaz(a, m);
      }
      delete o.taslak[a];
      GT.store.anaDegisti();
      const sonraki = document.activeElement && document.activeElement.matches && document.activeElement.matches('.tf-gi') ? `input[data-ay="${document.activeElement.dataset.ay}"][data-alan="${document.activeElement.dataset.alan}"]` : `input[data-ay="${a}"][data-alan="${alan}"]`;
      ciz(sonraki);
    });
    k.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !e.target.matches('.tf-gi')) return;
      e.preventDefault();
      if (bekSet.has(e.target.dataset.ay)) kaydet(e.target.dataset.ay); else e.target.dispatchEvent(new Event('change', { bubbles: true }));
    });
    k.addEventListener('focusin', (e) => { if (e.target.matches('.tf-gi')) e.target.select(); });
    k.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.kilit) kilit(b.dataset.kilit);
      else if (b.dataset.kaydet) kaydet(b.dataset.kaydet);
      else if (b.dataset.sil) sil(b.dataset.sil);
      else if (b.dataset.yil) { o.yil[b.dataset.yil] = !yilAcik(b.dataset.yil); ciz(`[data-yil="${b.dataset.yil}"]`); }
    });

    // --- paylaşım: ekrandaki satırlar ---
    const bolum = () => {
      const hs = (a, b, tip, ad) => ({ tip, h: [ad, { y: en(b.e25) }, { y: yz(b.d25), kalin: true }, { y: en(b.e03) }, { y: yz(b.d03), kalin: true }, yz(b.yil), en(b.ufe), yz(b.uA), yz(b.uY), u.ayAd(b.ek), ok(b.car) ? '× ' + u.fmt(b.car, 4) : '–'] });
      const st = bek.slice().reverse().filter((a) => E.resmiMi(a)).map((a) => hs(a, satirBilgi(a, E.hazir(a)), '', u.ayAd(a) + ' *'));
      for (const y of yillar) if (yilAcik(y)) for (const a of kay.filter((z) => z.slice(0, 4) === y)) st.push(hs(a, satirBilgi(a), a === ka ? 'vurgu' : '', u.ayAd(a)));
      return { kolonlar: [{ ad: 'Ay' }, { ad: 'TÜFE', alt: '2025=100' }, { ad: 'Aylık', alt: 'yeni seri' }, { ad: 'TÜFE', alt: '2003=100' }, { ad: 'Aylık', alt: 'ilk seri' }, { ad: 'Yıllık', alt: 'TÜFE' }, { ad: 'Yİ-ÜFE', alt: '2003=100' }, { ad: 'Aylık', alt: 'Yİ-ÜFE' }, { ad: 'Yıllık', alt: 'Yİ-ÜFE' }, { ad: 'Uygulandığı ay', sol: true }, { ad: 'Çarpan' }], satirlar: st };
    };
    const not = () => `n-${E.gecikme()} kuralı: bir ayın TÜFE değişimi ${E.gecikme()} ay sonraki hizmet bedeline uygulanır.${bek.some((a) => E.resmiMi(a)) ? ' * açıklandı, programa henüz işlenmedi.' : ''}`;
    k.querySelector('.tf-sag').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE ve Yİ-ÜFE · aylar', vurgu: ok(GT.h.tufeUygulanan(ay)) ? `${u.ayAd(ay)} hizmet bedeline uygulanan: ${yz(GT.h.tufeUygulanan(ay))} (${u.ayAd(ka)})` : '', alt: 'TÜİK endeksleri · iki baz yılı', bolumler: [bolum()], not: not(), dosya: `tufe-ufe-${ay}` })));
    return { k, bolum, not, bek };
  }

  // ---------------------------------------------------------------------
  //  Üstteki özet şeridi
  // ---------------------------------------------------------------------
  function ozet(ay) {
    const H = GT.h, ka = H.tufeKaynakAy(ay), t = H.tufeUygulanan(ay), s = E.sonAy('tufe'), su = E.sonAy('ufe');
    const sira = u.ayKaydir(s, 1), ac = E.aciklama(sira), gec = new Date() >= ac;
    return u.el(`<div class="tf-ozet">
      <div class="tf-oz ana"><span class="tf-et">${u.esc(u.ayAd(ay))} hizmet bedeli</span><b>${t === null ? 'TÜFE girilmedi' : '× ' + u.fmt(1 + t, 4)}</b><small>${u.esc(u.ayAd(u.ayKaydir(ay, -1)))} bedeli × (1 + ${u.esc(u.ayAd(ka))} TÜFE ${t === null ? '?' : yz(t)}) · n-${E.gecikme()} kuralı</small></div>
      <div class="tf-oz"><span class="tf-et">Son açıklanan · ${u.esc(u.ayAd(s))}</span><span class="tf-ozs"><span class="tf-ts"><i style="background:${RENK.tufe}"></i>TÜFE <b>${yz(E.aylik('tufe', s))}</b> <small>yıllık ${yz(E.yillik('tufe', s))}</small></span><span class="tf-ts"><i style="background:${RENK.ufe}"></i>Yİ-ÜFE <b>${yz(E.aylik('ufe', su))}</b> <small>yıllık ${yz(E.yillik('ufe', su))}</small></span></span></div>
      <div class="tf-oz"><span class="tf-et">Sıradaki açıklama · ${u.esc(u.ayAd(sira))} TÜFE</span><b class="orta">${gec ? 'Açıklandı, girilebilir' : u.esc(tarihUzun(ac)) + ' 10.00'}</b><small>${u.esc(u.ayAd(u.ayKaydir(sira, E.gecikme())))} hizmet bedeline uygulanacak · her ayın 3'ü, hafta sonuysa pazartesi</small></div>
    </div>`);
  }

  // ---------------------------------------------------------------------
  //  2) Etkilediği yerler
  // ---------------------------------------------------------------------
  const YERLER = [
    ['LNG/CNG hizmet fiyatı', 'fiyatlar', { sekme: 'hizmet', kwh: false }, 'Lokasyon hizmet bedelleri: elle girilmeyen ay, önceki ay × (1 + TÜFE)'],
    ['SKB / hizmet bedelleri', 'fiyatlar', { sekme: 'bedel' }, 'Sistem kullanım bedelleri aynı kuralla değerlenir; TÜFE hesaplama defteri buradadır'],
    ['Şirket bazlı tüm fiyatlar', 'fiyatlar', { sekme: 'il' }, 'SKB üzerinden konut ve diğer satış fiyatları'],
    ['LNG / CNG alışları', 'cng', null, 'Birim fiyat = Botaş fiyatı + ÖTV + hizmet bedeli'],
    ['Ödemeler', 'odemeler', null, 'LNG / CNG ödeme tutarları'],
    ['Kayıt', 'kayit', null, 'LNG / CNG maliyet kayıtları'],
    ['Ana sayfa', 'panel', null, 'Hızlı bilgi ve TÜFE kutusu: güncel ve cari aya etki eden TÜFE'],
    ['Rapor', 'rapor', null, 'Hizmet bedeli değişim nedeni'],
  ];
  function etkiKart(ay, bek) {
    const H = GT.h, g = E.gecikme(), son = GT.app.sonAy();
    // seçili ayı etkileyen TÜFE, önceki iki ay ve girilmiş / bekleyen sonraki aylar
    const ilk = u.ayKaydir(ay, -2), aylar = [];
    for (let a = ilk; a <= u.ayKaydir(bek[bek.length - 1], g) && aylar.length < 8; a = u.ayKaydir(a, 1)) aylar.push(a);
    const k = u.el('<section class="kart tf-kart tf-etki"><div class="tf-bas"><h3>Nereye etki ediyor</h3><span class="tf-sag"></span></div><div class="tablo-kap"></div><div class="tf-yerler"></div></section>');
    const st = aylar.slice().reverse().slice(0, 5).map((a) => {
      const ka = u.ayKaydir(a, -g), d = H.tufeUygulanan(a), r = E.resmiOran(ka), h = E.hizmetEtki(a), s = E.skbEtki(a);
      return { a, ka, d, oz: d === null ? r : d, girildi: d !== null, h, s };
    });
    const hz = (x) => (!x.h.var ? `<span class="bos">${x.a > son ? 'ay açılınca' : '–'}</span>` : `${x.h.tufe ? `<span class="tf-ok">${x.h.tufe} ✓</span>` : ''}${x.h.farkli.length ? `<button type="button" class="tf-fk" data-fark="${x.a}" title="TÜFE'den farklı artan lokasyonlar">${x.h.farkli.length} farklı</button>` : ''}${!x.h.tufe && !x.h.farkli.length ? '<span class="bos">–</span>' : ''}`);
    const sk = (x) => (!x.s.var ? '<span class="bos">–</span>' : `${x.s.tufe ? `<span class="tf-ok">${x.s.tufe} ✓</span>` : ''}${x.s.farkli.length ? `<button type="button" class="tf-fk" data-skb="${x.a}" title="TÜFE'den farklı değişen şirketler">${x.s.farkli.length} farklı</button>` : ''}`);
    k.querySelector('.tablo-kap').innerHTML = `<table class="tufe-tablo tg-tablo tf-tablo"><thead><tr><th>Hizmet ayı</th><th class="sol">TÜFE ayı</th><th>Çarpan</th><th>LNG/CNG<small>lokasyon</small></th><th>SKB<small>şirket</small></th></tr></thead><tbody>${st.map((x) => `<tr class="${x.a === ay ? 'secili' : ''}${x.girildi ? '' : ' tf-yok'}"><th>${u.esc(u.ayAd(x.a))}</th><td class="sol">${u.esc(u.ayKisa(x.ka))} <b>${yz(x.oz)}</b></td><td>${ok(x.oz) ? '× ' + u.fmt(1 + x.oz, 4) : '–'}${x.girildi ? '' : '<small>işlenmedi</small>'}</td><td>${hz(x)}</td><td>${sk(x)}</td></tr>`).join('')}</tbody></table>`;
    k.querySelector('.tf-yerler').innerHTML = `<span class="tf-et">Kullanıldığı sayfalar</span>${YERLER.map(([ad, , , ip], i) => `<button type="button" data-yer="${i}" title="${u.esc(ip)}">${u.esc(ad)}</button>`).join('')}`;
    k.addEventListener('click', (e) => {
      const y = e.target.closest('[data-yer]'), f = e.target.closest('[data-fark]'), s = e.target.closest('[data-skb]');
      if (y) { const [, sayfa, filtre] = YERLER[+y.dataset.yer]; if (filtre) GT.app.durum[sayfa] = Object.assign(GT.app.durum[sayfa] || {}, filtre); GT.app.git(sayfa); } else if (f) denetimAc('hizmet', f.dataset.fark); else if (s) denetimAc('skb', s.dataset.skb);
    });
    const bolum = () => ({ kolonlar: [{ ad: 'Hizmet ayı' }, { ad: 'TÜFE ayı', sol: true }, { ad: 'TÜFE' }, { ad: 'Çarpan' }, { ad: 'LNG/CNG lokasyon', alt: 'TÜFE ile / farklı' }, { ad: 'SKB şirket', alt: 'TÜFE ile / farklı' }], satirlar: st.map((x) => ({ tip: x.a === ay ? 'vurgu' : '', h: [u.ayAd(x.a), u.ayAd(x.ka), yz(x.oz), ok(x.oz) ? '× ' + u.fmt(1 + x.oz, 4) : '–', x.h.var ? `${x.h.tufe} / ${x.h.farkli.length}` : '–', x.s.var ? `${x.s.tufe} / ${x.s.farkli.length}` : '–'] })) });
    k.querySelector('.tf-sag').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE nereye etki ediyor', alt: `n-${g} kuralı`, bolumler: [bolum()], not: 'Farklı: hizmet bedeli TÜFE dışında bir oranla değişen lokasyon / şirket (yeni sözleşme, yeni tarife).', dosya: `tufe-etki-${ay}` })));
    return { k, bolum };
  }

  // ---------------------------------------------------------------------
  //  3) Veri kontrolü
  // ---------------------------------------------------------------------
  function kontrolKart() {
    const r = E.denetim(), l = [];
    const ekle = (tip, m, sek) => l.push({ tip, m, sek });
    for (const a of r.eksik) ekle('uyari', `<b>${u.esc(u.ayAd(a))}</b> TÜFE'si açıklandı, programa işlenmedi (${E.resmiOran(a) === null ? 'oranı girin' : yz(E.resmiOran(a))}).`);
    for (const a of r.taban) ekle('hata', `<b>${u.esc(u.ayAd(a))}</b> değişimi olağan dışı: endeks yanlış baz yılıyla girilmiş olabilir.`, 'tufe');
    if (r.tufe.farkli.length) ekle('uyari', `Programdaki ${r.tufe.ay} ayın <b>${r.tufe.farkli.length}</b> tanesinde oran TCMB'den farklı: ${r.tufe.farkli.slice(0, 4).map((x) => `${u.ayKisa(x.ay)} ${yz(x.prog)} / ${yz(x.resmi)}`).join(', ')}.`, 'tufe');
    else if (r.tufe.ay) ekle('tamam', `<b>TÜFE oranları:</b> programdaki ${r.tufe.ay} ayın hepsi TCMB ile aynı${r.tufe.enFark > 0 ? `; endekste en çok ${u.fmt(r.tufe.enFark, 2)} yuvarlama farkı` : ''}.`, 'tufe');
    if (r.hizmet.length) {
      const f = r.hizmet.filter((x) => x.farkli.length), n = f.reduce((c, x) => c + x.farkli.length, 0);
      ekle(f.length ? 'bilgi' : 'tamam', `<b>LNG/CNG hizmet bedelleri:</b> ${r.hizmet.length} ayın ${r.hizmet.length - f.length} tanesinde hepsi TÜFE ile artmış${f.length ? `; ${f.map((x) => `${u.ayKisa(x.ay)} (${x.farkli.length})`).join(', ')} aylarında ${n} değişiklik TÜFE'den farklı` : ''}.`, 'hizmet');
    }
    if (r.skb && r.skb.n) ekle(r.skb.yeni.length ? 'bilgi' : 'tamam', `<b>SKB:</b> ${u.esc(u.ayAd(r.skb.ilk))}'den beri ${u.fmt(r.skb.n, 0)} artışın ${u.fmt(r.skb.tufe, 0)} tanesi ${E.gecikme()} ay önceki TÜFE ile aynı${r.skb.yeni.length ? `, ${r.skb.yeni.length} tanesi yeni tarife` : ''}. Daha önce Yİ-ÜFE kullanılıyordu.`, 'skb');
    const IK = { tamam: '✓', bilgi: 'i', uyari: '!', hata: '✕' }, AD2 = { tamam: 'Tamam', bilgi: 'Bilgi', uyari: 'Uyarı', hata: 'Hata' };
    const k = u.el(`<section class="kart tf-kart tf-denet"><div class="tf-bas"><h3>Veri kontrolü</h3><span class="tf-sag"></span></div><ul>${l.map((x) => `<li class="${x.tip}"><i aria-label="${AD2[x.tip]}">${IK[x.tip]}</i><span>${x.m}${x.sek ? ` <button type="button" data-dn="${x.sek}">ayrıntı</button>` : ''}</span></li>`).join('')}</ul></section>`);
    k.addEventListener('click', (e) => { const b = e.target.closest('[data-dn]'); if (b) denetimAc(b.dataset.dn); });
    return k;
  }
  /** Ayrıntı penceresi: TÜFE karşılaştırması · LNG/CNG hizmet bedelleri · SKB. ay verilirse o aya süzülür */
  function denetimAc(sek, ay) {
    const r = E.denetim(), H = GT.h;
    let s = sek, f = ay || '';
    const ic = u.el('<div class="tf-pencere"><div class="pn-secenek"></div><div class="pn-arac"><span class="pn-aciklama"></span><span class="pn-sag"></span></div><div class="pn-govde"></div></div>');
    const SEK = [['tufe', 'TÜFE oranları'], ['hizmet', 'LNG/CNG hizmet bedelleri'], ['skb', 'SKB']];
    const veri = () => {
      if (s === 'tufe') {
        const l = (GT.S.ana.tufe || []).filter((x) => ok(x.endeks) && E.resmiMi(x.ay)).slice().sort((a, b) => b.ay.localeCompare(a.ay));
        return { ac: `Programdaki kayıtlar × TÜİK / TCMB · ${l.length} ay`, kol: [{ ad: 'Ay' }, { ad: 'Program', alt: 'endeks 2003=100' }, { ad: 'Resmî', alt: 'endeks 2003=100' }, { ad: 'Fark', alt: 'endeks' }, { ad: 'Program', alt: 'aylık' }, { ad: 'TCMB', alt: 'aylık' }, { ad: 'Sonuç' }],
          sat: l.map((x) => { const d = H.tufeDegisim(x.ay), o = E.resmiOran(x.ay), rs = E.tufe03(x.ay), ay1 = d === null || u.yuvarla(d, 4) === o; return { h: [u.ayAd(x.ay), u.fmt(x.endeks, 2), u.fmt(rs, 2), u.fmt(u.yuvarla(x.endeks - rs, 2), 2), yz(d), yz(o), d === null ? 'ilk ay' : ay1 ? '✓ aynı' : '⚠ farklı'], uy: !ay1 }; }),
          not: '2026 endeksleri TÜİK\'in 2025=100 endeksinden çevrilir; 0,01 yuvarlama farkı orana yansımaz.' };
      }
      if (s === 'hizmet') {
        const l = r.hizmet.filter((x) => x.farkli.length && (!f || x.ay === f));
        return { ac: 'TÜFE\'den farklı değişen lokasyonlar', aylar: r.hizmet.filter((x) => x.farkli.length).map((x) => x.ay), kol: [{ ad: 'Lokasyon' }, { ad: 'Tedarikçi', sol: true }, { ad: 'Önceki ay' }, { ad: 'Bu ay' }, { ad: 'Değişim' }, { ad: 'TÜFE' }],
          sat: l.flatMap((x) => [{ grup: true, h: [`${u.ayAd(x.ay)} · ${x.farkli.length} farklı, ${x.tufe} TÜFE ile`, '', '', '', '', yz(x.t)] }].concat(x.farkli.map((z) => ({ alt: true, h: [z.l.lokasyon, z.l.ted || '', u.fmt(z.o, 4), u.fmt(z.v, 4), Math.abs(z.f) < 5e-5 ? 'değişmedi' : yz(z.f), ''] })))),
          not: 'Hizmet bedelleri elle girilmiş aylar Excel\'den gelir. Farklar çoğunlukla yeni sözleşme ya da tedarikçi değişikliğidir; beklemediğiniz bir satır varsa Fiyatlar › LNG/CNG hizmet fiyatı giriş sayfasından düzeltilir.' };
      }
      const y = r.skb ? r.skb.yeni.filter((x) => !f || x.ay === f).slice().sort((a, b) => b.ay.localeCompare(a.ay)) : [];
      return { ac: r.skb && r.skb.ilk ? `${u.ayAd(r.skb.ilk)} sonrası, TÜFE'den farklı değişen aylar` : 'Sistem kullanım bedeli verisi yok', aylar: r.skb ? Array.from(new Set(r.skb.yeni.map((x) => x.ay))).sort().reverse() : [], kol: [{ ad: 'Ay' }, { ad: 'Şirket', sol: true }, { ad: 'Kademelerin değişimi', alt: '1 ve 2 · 3 · 4 · 5 · 6', sol: true }, { ad: 'TÜFE' }],
        sat: y.map((x) => ({ h: [u.ayAd(x.ay), x.ad, x.f.map((v) => yz(v)).join(' · '), yz(E.degisim('tufe', u.ayKaydir(x.ay, -E.gecikme()), 1))] })),
        not: 'Bunlar EPDK\'nin yeni tarife dönemi ya da ara kararlarıdır; izleyen aylar yine TÜFE ile artar. Ekim 2017\'ye kadar bedeller Yİ-ÜFE ile değerleniyordu.' };
    };
    let son = null;
    const ciz = () => {
      son = veri();
      ic.querySelector('.pn-secenek').innerHTML = `<div class="pn-grup" role="group" aria-label="Neyin kontrolü"><span class="et">Kontrol</span>${SEK.map(([v, y]) => cip('s', v, y, v === s)).join('')}</div>${son.aylar && son.aylar.length > 1 ? `<div class="pn-grup" role="group" aria-label="Ay"><span class="et">Ay</span>${cip('f', '', 'Hepsi', !f)}${son.aylar.slice(0, 12).map((a) => cip('f', a, u.ayKisa(a), f === a)).join('')}</div>` : ''}`;
      ic.querySelector('.pn-aciklama').textContent = son.ac;
      ic.querySelector('.pn-govde').innerHTML = son.sat.length ? `<div class="tablo-kap"><table class="tufe-tablo tg-tablo tf-tablo"><thead><tr>${son.kol.map((x) => `<th class="${x.sol ? 'sol' : ''}">${u.esc(x.ad)}${x.alt ? `<small>${u.esc(x.alt)}</small>` : ''}</th>`).join('')}</tr></thead><tbody>${son.sat.map((x) => `<tr class="${x.grup ? 'yil' : x.uy ? 'tf-uy' : ''}">${x.h.map((v, j) => (j ? `<td class="${son.kol[j].sol ? 'sol' : ''}">${u.esc(v)}</td>` : `<th${x.alt ? ' class="ayad"' : ''}${x.grup ? ' colspan="1"' : ''}>${u.esc(v)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div><div class="pn-not">${u.esc(son.not)}</div>` : '<p class="soluk">Farklı kayıt yok.</p>';
    };
    ic.querySelector('.pn-secenek').addEventListener('click', (e) => { const b = e.target.closest('.kd-cip'); if (!b) return; if ('s' in b.dataset) { s = b.dataset.s; f = ''; } else f = b.dataset.f; ciz(); });
    ic.querySelector('.pn-sag').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE veri kontrolü', vurgu: SEK.find((x) => x[0] === s)[1], alt: son.ac, bolumler: [{ kolonlar: son.kol, satirlar: son.sat.map((x) => ({ tip: x.grup ? 'grup' : x.alt ? 'alt' : x.uy ? 'vurgu' : '', h: x.h })) }], not: son.not, dosya: 'tufe-kontrol' })));
    ciz();
    return u.modal({ baslik: 'TÜFE veri kontrolü', icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: null }] });
  }

  // ---------------------------------------------------------------------
  //  4) Bütün yıllar: yıl × ay
  // ---------------------------------------------------------------------
  const GOS = { aylik: 'Aylık %', yillik: 'Yıllık %', endeks: 'Endeks' }, BAZ = { '03': 'İlk seri 2003=100', 25: 'Yeni seri 2025=100', iki: 'İkisi alt alta' };
  const DON = [[0, 'Tüm yıllar'], [10, 'Son 10 yıl'], [5, 'Son 5 yıl']];
  /** Hücre değeri. yeni: 2025=100 serisi (TÜİK 2005'ten beri yayımlıyor) */
  function deger(seri, gos, yeni, a) {
    if (a > E.sonAy(seri)) return null;
    if (gos === 'endeks') return seri === 'ufe' ? E.ufe(a) : yeni ? E.tufe25(a) : a < '2003-01' ? E.tufe94(a) : E.tufe03(a);
    const n = gos === 'aylik' ? 1 : 12;
    if (yeni && u.ayKaydir(a, -n) < '2005-01') return null;
    return n === 1 ? E.aylik(seri, a) : E.yillik(seri, a);
  }
  /** Yılın son sütunu: aylık → yıl sonu (aralıktan aralığa), yıllık → 12 aylık ortalama, endeks → yılın ortalaması */
  function yilOzet(seri, gos, yeni, y) {
    const ay = []; for (let m = 1; m <= 12; m++) { const a = `${y}-${iki(m)}`; if (deger(seri, 'endeks', yeni, a) !== null) ay.push(a); }
    if (!ay.length) return { v: null, n: 0 };
    const s = ay[ay.length - 1];
    if (gos === 'endeks') return { v: ay.reduce((c, a) => c + deger(seri, 'endeks', yeni, a), 0) / ay.length, n: ay.length };
    if (gos === 'yillik') return { v: yeni && y < 2006 ? null : E.ortalama12(seri, s), n: ay.length };
    return { v: yeni && `${y - 1}-12` < '2005-01' ? null : E.degisim(seri, s, u.ayFark(`${y - 1}-12`, s)), n: ay.length };
  }
  function matris(ay) {
    const d = D(), gos = GOS[d.gos] ? d.gos : 'aylik', seri = ['tufe', 'ufe', 'iki'].includes(d.seri) ? d.seri : 'tufe', baz = seri === 'tufe' && BAZ[d.baz] ? d.baz : seri === 'iki' && d.baz === '25' ? '25' : '03';
    // katman: üstteki ve (varsa) altındaki rakam
    const K = seri === 'iki' ? [{ s: 'tufe', y: baz === '25', ad: 'TÜFE' }, { s: 'ufe', y: false, ad: 'Yİ-ÜFE' }] : seri === 'ufe' ? [{ s: 'ufe', y: false, ad: 'Yİ-ÜFE' }] : baz === 'iki' ? [{ s: 'tufe', y: false, ad: '2003=100' }, { s: 'tufe', y: true, ad: '2025=100' }] : [{ s: 'tufe', y: baz === '25', ad: 'TÜFE' }];
    const tek = K.length === 1, yaz = (v) => (gos === 'endeks' ? u.fmt(v, 2) : u.fmt(v * 100, 2));
    const sonY = +E.sonAy('tufe').slice(0, 4), ilkY = K[0].y && tek ? 2005 : 1994, basY = d.don ? Math.max(ilkY, sonY - d.don + 1) : ilkY;
    const ka = GT.h.tufeKaynakAy(ay), tufeVar = seri !== 'ufe', ref = gos === 'aylik' ? 0.07 : 0.9;
    const renk = (v) => (!tek || gos === 'endeks' || !ok(v) || Math.abs(v) < 0.0005 ? '' : ` style="background:rgba(${v > 0 ? '192,38,45' : '31,95,166'},${(Math.min(1, Math.sqrt(Math.abs(v) / ref)) * 0.24).toFixed(3)})"`);
    const ustYazi = { aylik: 'Yıl sonu', yillik: '12 ay ort.', endeks: 'Ortalama' }[gos], ustIp = { aylik: 'Aralıktan aralığa değişim; içinde bulunulan yılda son aya kadar', yillik: 'On iki aylık ortalamalara göre değişim (yılın son ayında)', endeks: 'Yılın ortalama endeksi' }[gos];
    const st = [];
    for (let y = sonY; y >= basY; y--) {
      const h = []; for (let m = 1; m <= 12; m++) { const a = `${y}-${iki(m)}`; h.push({ a, v: K.map((k) => deger(k.s, gos, k.y, a)) }); }
      const oz = K.map((k) => yilOzet(k.s, gos, k.y, y));
      const tag = !tufeVar || K.some((k) => k.y) ? '' : y >= 2026 ? 'devam' : y <= 2002 ? '1994=100' : '';
      st.push({ y, h, oz, tag });
    }
    const ic = (l, bosa = '–') => (tek ? (ok(l[0]) ? yaz(l[0]) : `<span class="bos">${bosa}</span>`) : `${ok(l[0]) ? yaz(l[0]) : '<span class="bos">–</span>'}<span class="tf-2">${ok(l[1]) ? yaz(l[1]) : '–'}</span>`);
    const html = `<table class="tufe-tablo tg-tablo tf-tablo tf-matris${tek ? '' : ' cift'}"><thead><tr><th>Yıl</th>${u.AYLAR.map((m) => `<th title="${m}">${m.slice(0, 3)}</th>`).join('')}<th class="ayir" title="${ustIp}">${ustYazi}</th></tr></thead><tbody>${st.map((r) => `<tr class="${tufeVar && (r.y === 2025 || r.y === 2002) ? 'tf-cizgi' : ''}"><th class="yl">${r.y}${r.tag ? `<small>${r.tag}</small>` : ''}</th>${r.h.map((c) => {
      const bos = c.v.every((v) => !ok(v)), islenmedi = tufeVar && !bos && c.a > (E.sonGirilen() || '9');
      return `<td class="${tufeVar && c.a === ka ? 'tf-sec' : ''}${islenmedi ? ' tf-yeni' : ''}"${renk(c.v[0])} title="${u.esc(u.ayAd(c.a))}${bos ? '' : ': ' + u.esc(K.map((k, i) => `${k.ad} ${ok(c.v[i]) ? (gos === 'endeks' ? '' : '%') + yaz(c.v[i]) : '–'}`).join(' · '))}${tufeVar && c.a === ka ? ` · ${u.esc(u.ayAd(ay))} hizmet bedeline uygulanan` : ''}${islenmedi ? ' · açıklandı, programa işlenmedi' : ''}">${ic(c.v, c.a > E.sonAy('tufe') ? '' : '–')}</td>`;
    }).join('')}<td class="ayir tf-oz1">${ic(r.oz.map((x) => x.v))}${r.oz[0].n && r.oz[0].n < 12 ? `<small>${r.oz[0].n} ay</small>` : ''}</td></tr>`).join('')}</tbody></table>`;
    const ad = seri === 'iki' ? 'TÜFE ve Yİ-ÜFE' : AD[seri], bazAd = seri === 'ufe' ? '2003=100' : seri === 'iki' ? (baz === '25' ? 'TÜFE 2025=100, Yİ-ÜFE 2003=100' : '2003=100') : baz === 'iki' ? '2003=100 ve 2025=100' : baz === '25' ? '2025=100' : '2003=100';
    const not = `${tufeVar && basY < 2003 && !(tek && K[0].y) ? `1994-2002 TÜFE, o yılların 1994=100 serisidir; çizgi serinin değiştiği yeri gösterir. ` : ''}${tufeVar && baz !== '03' ? 'TÜİK 2025=100 serisini 2005\'ten başlatır. ' : ''}${seri !== 'tufe' && basY < 2006 ? 'Yİ-ÜFE 2005 ve öncesi TÜİK\'in geriye doğru hesapladığı seridir; o gün açıklanan ÜFE oranlarından farklıdır. ' : ''}${tufeVar ? `Çerçeveli ay: ${u.ayAd(ay)} hizmet bedeline uygulanan TÜFE.` : ''}`;
    return { html, K, tek, ad, bazAd, gos, seri, baz, not,
      bolum: () => ({ kolonlar: [{ ad: 'Yıl' }].concat(u.AYLAR.map((m) => ({ ad: m.slice(0, 3) })), [{ ad: ustYazi }]), satirlar: st.map((r) => ({ tip: '', ust: tufeVar && (r.y === 2025 || r.y === 2002), h: [{ y: String(r.y), kalin: true }].concat(r.h.map((c) => ({ y: ok(c.v[0]) ? yaz(c.v[0]) : c.a > E.sonAy('tufe') ? '' : '–', y2: !tek && ok(c.v[1]) ? yaz(c.v[1]) : '', vurgu: tufeVar && c.a === ka })), [{ y: ok(r.oz[0].v) ? yaz(r.oz[0].v) : '–', y2: !tek && ok(r.oz[1].v) ? yaz(r.oz[1].v) : '', kalin: true }]) })) }) };
  }
  const matrisModel = (m) => ({ ust: GT.ozet.baslik(), baslik: `${m.ad} · bütün yıllar`, vurgu: `${GOS[m.gos]}${m.gos === 'endeks' ? '' : ' değişim'}`, alt: `TÜİK · ${m.bazAd}`, birimler: m.tek ? null : [m.K[0].ad, m.K[1].ad], bolumler: [m.bolum()], not: m.not, dosya: `${m.seri === 'ufe' ? 'yi-ufe' : 'tufe'}-yillar-${m.gos}` });
  function matrisKart(ay) {
    const k = u.el('<section class="kart tf-kart tf-yillar"><div class="tf-bas"><h3>Bütün yıllar</h3><span class="tf-sag"></span></div><div class="tf-secim"></div><div class="tablo-kap"></div><div class="tf-not"></div></section>');
    // yıl sonu oranları yan yana (geniş ekranda sağdaki boşlukta durur; dar ekranda aynı bilgi tablonun son sütunundadır)
    const ys = u.el('<section class="kart tf-kart tf-yilsonu"><div class="tf-bas"><h3>Yıl sonu <span class="soluk">TÜFE ve Yİ-ÜFE yan yana</span></h3><span class="tf-sag"></span></div><div class="tablo-kap"></div></section>');
    const ysSatir = () => {
      const l = [], sy = +E.sonAy('tufe').slice(0, 4), ilk = D().don ? sy - D().don + 1 : 1995;
      for (let y = sy; y >= ilk; y--) { const t = yilOzet('tufe', 'aylik', false, y), f = yilOzet('ufe', 'aylik', false, y); l.push({ y, n: t.n, t: t.v, f: f.v, o: yilOzet('tufe', 'yillik', false, y).v }); }
      return l;
    };
    let son = null;
    const ciz = () => {
      const d = D(); son = matris(ay);
      ys.querySelector('.tablo-kap').innerHTML = `<table class="tufe-tablo tg-tablo tf-tablo tf-ys"><thead><tr><th>Yıl</th><th title="Aralıktan aralığa değişim">TÜFE</th><th title="Aralıktan aralığa değişim">Yİ-ÜFE</th><th title="On iki aylık ortalamalara göre değişim">TÜFE 12 ay ort.</th></tr></thead><tbody>${ysSatir().map((r) => `<tr><th class="yl">${r.y}${r.n < 12 ? `<small>${r.n} ay</small>` : ''}</th><td class="tf-o">${yz(r.t)}</td><td class="tf-u">${yz(r.f)}</td><td>${yz(r.o)}</td></tr>`).join('')}</tbody></table>`;
      const gr = (ad, x) => `<span class="tf-grup" role="group" aria-label="${ad}"><span class="et">${ad}</span>${x}</span>`;
      k.querySelector('.tf-secim').innerHTML = gr('Endeks', [['tufe', 'TÜFE'], ['ufe', 'Yİ-ÜFE'], ['iki', 'İkisi alt alta']].map(([v, y]) => cip('seri', v, y, v === son.seri)).join(''))
        + gr('Gösterilen', Object.entries(GOS).map(([v, y]) => cip('gos', v, y, v === son.gos)).join(''))
        + gr('TÜFE baz yılı', [['03', BAZ['03']], ['25', BAZ[25]], ['iki', BAZ.iki]].map(([v, y]) => cip('baz', v, y, son.seri !== 'ufe' && v === son.baz, v === 'iki' ? 'Üstte 2003=100, altında 2025=100' : '', son.seri === 'ufe' || (son.seri === 'iki' && v === 'iki'))).join(''))
        + gr('Dönem', DON.map(([v, y]) => cip('don', v, y, v === (d.don || 0))).join(''));
      k.querySelector('.tablo-kap').innerHTML = son.html;
      k.querySelector('h3').innerHTML = `Bütün yıllar <span class="soluk">${u.esc(son.ad)} · ${u.esc(GOS[son.gos])} · ${u.esc(son.bazAd)}</span>${son.tek ? '' : `<span class="tf-acik2">üstteki <b>${u.esc(son.K[0].ad)}</b> · altındaki <b class="tf-2r">${u.esc(son.K[1].ad)}</b></span>`}`;
      k.querySelector('.tf-not').textContent = son.not;
    };
    k.querySelector('.tf-secim').addEventListener('click', (e) => {
      const b = e.target.closest('.kd-cip'); if (!b) return;
      const x = b.dataset, a = 'seri' in x ? 'seri' : 'gos' in x ? 'gos' : 'baz' in x ? 'baz' : 'don';
      sakla({ [a]: a === 'don' ? +x.don : x[a] }); ciz();
      const y = k.querySelector(`[data-${a}="${x[a]}"]`); if (y) y.focus({ preventScroll: true });
    });
    k.querySelector('.tf-sag').appendChild(GT.paylas.buton(() => matrisModel(son)));
    ys.querySelector('.tf-sag').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE ve Yİ-ÜFE · yıl sonu değişimi', alt: 'TÜİK · aralıktan aralığa', bolumler: [{ kolonlar: [{ ad: 'Yıl' }, { ad: 'TÜFE' }, { ad: 'Yİ-ÜFE' }, { ad: 'TÜFE', alt: '12 ay ort.' }], satirlar: ysSatir().map((r) => ({ tip: '', h: [`${r.y}${r.n < 12 ? ` (${r.n} ay)` : ''}`, { y: yz(r.t), kalin: true }, yz(r.f), yz(r.o)] })) }], not: '12 ay ort.: on iki aylık ortalamalara göre değişim.', dosya: 'tufe-ufe-yil-sonu' })));
    ciz();
    return { k, ys, son: () => son };
  }

  // ---------------------------------------------------------------------
  //  5) Grafik: yıllık değişim, TÜFE ve Yİ-ÜFE
  // ---------------------------------------------------------------------
  const ayNo = (a) => +a.slice(0, 4) * 12 + +a.slice(5, 7) - 1, noAy = (n) => `${Math.floor(n / 12)}-${iki((n % 12) + 1)}`;
  function grafikKart() {
    const k = u.el(`<section class="kart tf-kart tf-grafik-k"><div class="tf-bas"><h3>Yıllık değişim</h3><span class="tf-sag"></span></div><div class="tf-secim"></div><div class="tg-grafik tf-grafik"></div><div class="tf-lejant"><span><i style="background:${RENK.tufe}"></i>TÜFE</span><span><i style="background:${RENK.ufe}"></i>Yİ-ÜFE</span></div></section>`);
    const yer = k.querySelector('.tf-grafik'), GD = [[3, '3 yıl'], [10, '10 yıl'], [0, '1995\'ten beri']];
    const gd = () => (GD.some((x) => x[0] === D().gdon) ? D().gdon : 10);
    function ciz() {
      const W = Math.max(260, yer.clientWidth), Hh = 230, son = ayNo(E.sonAy('tufe')), ilk = gd() ? son - gd() * 12 + 1 : ayNo('1995-01');
      const N = ['tufe', 'ufe'].map((s) => { const p = []; for (let n = ilk; n <= son; n++) { const v = E.yillik(s, noAy(n)); if (ok(v)) p.push({ n, v: v * 100 }); } return { s, p }; });
      const tum = N.flatMap((x) => x.p.map((q) => q.v)), mx = Math.max(...tum), mn = Math.min(0, ...tum);
      const ham = (mx - mn) / 5, t = Math.pow(10, Math.floor(Math.log10(ham))), ad = [1, 2, 2.5, 5, 10].find((z) => z * t >= ham * 0.999) * t;
      const y0 = Math.floor(mn / ad) * ad, y1 = Math.ceil(mx / ad) * ad, so = 38, sa = 52, us = 10, al = 24;
      const X = (n) => so + ((n - ilk) / Math.max(1, son - ilk)) * (W - so - sa), Y = (v) => us + (1 - (v - y0) / (y1 - y0)) * (Hh - us - al);
      const cent = []; for (let v = y0; v <= y1 + 1e-9; v += ad) cent.push(v);
      const adim = Math.max(1, Math.ceil(((son - ilk) / 12) * 38 / (W - so - sa))), yl = []; for (let y = Math.ceil(ilk / 12); y * 12 <= son; y++) yl.push(y);
      const sonN = N.map((x) => ({ s: x.s, v: x.p[x.p.length - 1].v })).sort((a, b) => b.v - a.v), ys = sonN.map((z) => Y(z.v));
      if (ys[1] - ys[0] < 15) { const o = (ys[0] + ys[1]) / 2; ys[0] = o - 7.5; ys[1] = o + 7.5; }
      yer.innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" role="img" aria-label="${u.esc(`Yıllık değişim. ${sonN.map((z) => `${AD[z.s]} ${u.ayAd(noAy(son))} %${u.fmt(z.v, 2)}`).join(', ')}`)}">
        ${cent.map((v) => `<line class="iz${Math.abs(v) < 1e-9 ? ' taban' : ''}" x1="${so}" x2="${W - sa}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${so - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">%${u.fmt(v, 0)}</text>`).join('')}
        ${yl.map((y, i) => ((yl.length - 1 - i) % adim === 0 ? `<line class="yc" x1="${X(y * 12).toFixed(1)}" x2="${X(y * 12).toFixed(1)}" y1="${Hh - al}" y2="${Hh - al + 4}"/><text class="yy" x="${X(y * 12).toFixed(1)}" y="${Hh - 7}" text-anchor="middle">${y}</text>` : '')).join('')}
        ${N.slice().reverse().map((x) => `<path class="cz" d="${x.p.map((q, i) => `${i ? 'L' : 'M'}${X(q.n).toFixed(1)} ${Y(q.v).toFixed(1)}`).join('')}" stroke="${RENK[x.s]}"/>`).join('')}
        ${sonN.map((z, i) => `<circle cx="${X(son).toFixed(1)}" cy="${Y(z.v).toFixed(1)}" r="4" fill="${RENK[z.s]}" stroke="#f4f0e7" stroke-width="2"/><text class="tf-sn" x="${(X(son) + 8).toFixed(1)}" y="${(ys[i] + 4).toFixed(1)}">%${u.fmt(z.v, 1)}</text>`).join('')}
        <g class="im" style="display:none"><line y1="${us}" y2="${Hh - al}"/>${N.map((x) => `<circle r="4.5" fill="${RENK[x.s]}"/>`).join('')}</g></svg><div class="tg-ipucu" hidden></div>`;
      const svg = yer.querySelector('svg'), im = yer.querySelector('.im'), ip = yer.querySelector('.tg-ipucu'), cz = im.querySelector('line'), nk = im.querySelectorAll('circle');
      const gez = (e) => {
        const r = svg.getBoundingClientRect(), n = Math.max(ilk, Math.min(son, Math.round(ilk + ((((e.clientX - r.left) / r.width) * W - so) / (W - so - sa)) * (son - ilk)))), a = noAy(n);
        im.style.display = ''; cz.setAttribute('x1', X(n)); cz.setAttribute('x2', X(n));
        N.forEach((x, i) => { const q = x.p.find((z) => z.n === n); nk[i].style.display = q ? '' : 'none'; if (q) { nk[i].setAttribute('cx', X(n)); nk[i].setAttribute('cy', Y(q.v)); } });
        ip.innerHTML = `<strong>${u.esc(u.ayAd(a))}</strong><table><tr><td></td><td>yıllık</td><td>aylık</td></tr>${['tufe', 'ufe'].map((s) => `<tr><td><i style="background:${RENK[s]}"></i>${AD[s]}</td><td><b>${yz(E.yillik(s, a))}</b></td><td>${yz(E.aylik(s, a))}</td></tr>`).join('')}</table>`;
        ip.hidden = false; const g = ip.offsetWidth, sx = (X(n) / W) * r.width;
        ip.style.left = `${Math.max(0, Math.min(r.width - g, sx > r.width * 0.5 ? sx - g - 12 : sx + 12))}px`; ip.style.top = '6px';
      };
      svg.addEventListener('pointermove', gez); svg.addEventListener('pointerdown', gez); svg.addEventListener('pointerleave', () => { im.style.display = 'none'; ip.hidden = true; });
    }
    const secimYaz = () => { k.querySelector('.tf-secim').innerHTML = `<span class="tf-grup" role="group" aria-label="Dönem">${GD.map(([v, y]) => cip('gdon', v, y, v === gd())).join('')}</span>`; };
    k.querySelector('.tf-secim').addEventListener('click', (e) => { const b = e.target.closest('.kd-cip'); if (!b) return; sakla({ gdon: +b.dataset.gdon }); secimYaz(); ciz(); k.querySelector(`[data-gdon="${b.dataset.gdon}"]`).focus({ preventScroll: true }); });
    const yedek = () => { const l = []; for (let y = +E.sonAy('tufe').slice(0, 4); y >= (gd() ? +E.sonAy('tufe').slice(0, 4) - gd() : 1995); y--) { let a = `${y}-12`; if (a > E.sonAy('tufe')) a = E.sonAy('tufe'); l.push({ tip: '', h: [u.ayAd(a), yz(E.yillik('tufe', a)), yz(E.yillik('ufe', a))] }); } return { kolonlar: [{ ad: 'Ay' }, { ad: 'TÜFE yıllık' }, { ad: 'Yİ-ÜFE yıllık' }], satirlar: l }; };
    const bolum = () => ({ svg: () => yer.querySelector('svg'), lejant: [{ ad: 'TÜFE', renk: RENK.tufe }, { ad: 'Yİ-ÜFE', renk: RENK.ufe }], yedek: yedek() });
    k.querySelector('.tf-sag').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE ve Yİ-ÜFE · yıllık değişim', alt: (GD.find((x) => x[0] === gd()) || GD[1])[1], bolumler: [bolum()], not: 'Kaynak: TÜİK. Bir önceki yılın aynı ayına göre değişim.', dosya: 'tufe-ufe-grafik' })));
    secimYaz();
    let gen = 0;
    const boyut = new ResizeObserver(() => { if (!yer.isConnected) { boyut.disconnect(); return; } if (yer.clientWidth && Math.abs(yer.clientWidth - gen) > 1) { gen = yer.clientWidth; ciz(); } });
    boyut.observe(yer);
    return { k, bolum };
  }

  GT.sayfalar.tufe = {
    ayBagli: true,
    ciz(kap, ay) {
      const app = GT.app;
      const bas = app.baslik(kap, 'TÜFE ve Yİ-ÜFE', `${u.ayAd(ay)} · TÜİK endeksleri ve hizmet bedeline uygulanan değişim (n-${E.gecikme()} kuralı)`, [GT.kontrol.dugme(ay), { yazi: '📈 Fiyatlar →', tik: () => app.git('fiyatlar') }]);
      kap.appendChild(ozet(ay));
      const g = girisKart(ay), e = etkiKart(ay, g.bek), m = matrisKart(ay), gr = grafikKart();
      const ic = u.el('<div class="tf"><div class="tf-yan"></div></div>');
      ic.prepend(g.k); ic.querySelector('.tf-yan').append(e.k, kontrolKart(), gr.k, m.ys); ic.appendChild(m.k);
      kap.appendChild(ic);
      bas.querySelector('.araclar').appendChild(GT.paylas.buton(() => {
        const s = m.son();
        return { ust: GT.ozet.baslik(), baslik: 'TÜFE ve Yİ-ÜFE', vurgu: ok(GT.h.tufeUygulanan(ay)) ? `${u.ayAd(ay)} hizmet bedeline uygulanan: ${yz(GT.h.tufeUygulanan(ay))}` : u.ayAd(ay), alt: 'TÜİK endeksleri', birimler: null,
          bolumler: [Object.assign(g.bolum(), { baslik: 'Aylar' }), Object.assign(e.bolum(), { baslik: 'Nereye etki ediyor' }), Object.assign(s.bolum(), { baslik: `Bütün yıllar · ${s.ad} · ${GOS[s.gos]} · ${s.bazAd}${s.tek ? '' : ` (üstte ${s.K[0].ad}, altında ${s.K[1].ad})`}` })], not: `${g.not()} ${s.not}`, dosya: `tufe-ufe-sayfa-${ay}` };
      }, 'Sayfayı paylaş'));
    },
  };
})();
