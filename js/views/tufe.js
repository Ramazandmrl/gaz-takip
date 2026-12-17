/* TÜFE / Yİ-ÜFE sayfası. v45: bütün yıllar, iki baz yılı, denetim. v46: sade, iki ayrı alan + Güncelle (js/endeks-cek.js).
   v47 (kullanıcı istedi):
   - Üstte iki sekme: liste ve Karşılaştır (js/tufe-karsi.js). Liste 1994'ten bugüne ay ay aşağı uzar; yıl satırlarını ya da ayları
     kapatan düğmeler tablonun üstündedir, satırda aç / kapat yoktur.
   - Kilit iki kademelidir: en üstteki kilit açılınca her ayın yanında bir kilit belirir; o ayın kilidi açılınca yalnız o satır yazılır olur.
     Kapanmış (kilitli) bir ayın hesabını değiştirecek kayıtta ayrıca onay sorulur (E.islet). Resmî değer her zaman geri gelebilir.
   - "SKB" etiketi iki ay önceki TÜFE'de (SKB değerlemesi), "GB" etiketi cari ayın TÜFE'sinde (güvence bedeli değerlemesi).
   - Excel'den yükle ve Excel şablonu: js/tufe-excel.js.
   v48: SKB ve GB aynı renkte küçük simge; "kullanıldığı ay" iki sütun oldu (SKB için endeks, GB için endeks); tablolar sıkılaştı.
   Hesap ve veri: js/endeks.js, js/endeks-veri.js. Telefonda yalnız görüntüleme. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, E = GT.endeks;
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const yz = (v, d = 2) => (ok(v) ? (u.yuvarla(v, d + 2) < 0 ? '−' : '') + u.fmtYuzde(Math.abs(v), d) : '–');
  const en = (v) => (ok(v) ? u.fmt(v, 2) : '–');
  const car = (t) => (ok(t) ? '× ' + u.fmt(1 + t, 4) : '–');
  const bos = '<span class="bos">–</span>';
  const KAYNAK = { tcmb: 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Enflasyon+Verileri/Tuketici+Fiyatlari', tuik: 'https://veriportali.tuik.gov.tr/' };
  const tarihUzun = (d) => `${d.getDate()} ${u.AYLAR[d.getMonth()]} ${d.getFullYear()} ${u.gunAd(d)}`;
  const AD = { tufe: 'TÜFE', ufe: 'Yİ-ÜFE' };
  const CIP = { skb: '<b class="te-cip skb" title="SKB değerlemesinde kullanılan TÜFE: hesap ayından iki ay önceki ay">SKB</b>', gb: '<b class="te-cip gb" title="GB (güvence bedeli) değerlemesinde kullanılan TÜFE: cari ay">GB</b>' };
  const KILIT = (acik, b) => `<svg viewBox="0 0 20 20" width="${b}" height="${b}" aria-hidden="true"><path d="${acik ? 'M6.5 9.5V6.3a3.5 3.5 0 0 1 6.7-1.4' : 'M6.5 9.5V6.6a3.5 3.5 0 0 1 7 0v2.9'}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><rect x="3.8" y="9" width="12.4" height="8.8" rx="2.4" fill="currentColor"/></svg>`;
  /** Bu oturumdaki açık satırlar ("tufe|2026-10"), yarım kalan girişler ve son güncellemenin sonucu */
  const O = () => { const d = (GT.app.durum.tufe = GT.app.durum.tufe || {}); for (const k of ['acik', 'taslak']) if (!d[k]) d[k] = {}; return d; };

  // ---------------------------------------------------------------------
  //  1) Üst şerit: durum ve Güncelle
  // ---------------------------------------------------------------------
  const IKON = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M16.4 8.2A6.7 6.7 0 0 0 4.6 5.9L3 7.6M3 3.4v4.2h4.2M3.6 11.8a6.7 6.7 0 0 0 11.8 2.3l1.6-1.7M17 16.6v-4.2h-4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function serit() {
    const o = O(), salt = !!GT.app.salt, a = E.bekleyen()[0], acik = E.aciklandi(a), r = E.resmiOran(a), s = E.sonGirilen(), sd = s ? GT.h.tufeDegisim(s) : null;
    if (o.sonuc && o.sonuc.son !== s) o.sonuc = null; // geri alındıysa ya da elle değiştiyse eski sonuç yazmaz
    let tip, bas, alt;
    const sira = E.aciklandi(a) ? null : `Sıradaki: ${u.ayAd(a)}, ${tarihUzun(E.aciklama(a))} 10.00.`;
    if (o.sonuc) ({ tip, bas, alt } = o.sonuc);
    else if (acik) {
      tip = 'bekler';
      bas = `${u.ayAd(a)} TÜFE'si açıklandı${r === null ? '' : `: ${yz(r)}`}`;
      alt = salt ? 'Programa henüz işlenmedi (bilgisayardan güncellenir).' : `Programda henüz yok. Güncelle'ye basın: rakam çekilir ve TÜFE'nin kullanıldığı her yere işlenir.`;
    } else { tip = 'tamam'; bas = `TÜFE güncel: ${s ? `${u.ayAd(s)} ${yz(sd)}` : '–'}`; alt = u.esc(sira); }
    const k = u.el(`<section class="te-serit ${tip}" aria-live="polite"><i class="te-ik" aria-hidden="true">${tip === 'tamam' ? '✓' : '!'}</i><div class="te-ser-y"><b>${u.esc(bas)}</b><span>${alt}</span></div>
      ${salt ? '' : `<button type="button" class="te-guncelle">${IKON}<span>Güncelle</span></button>`}</section>`);
    const d = k.querySelector('.te-guncelle');
    if (d) { if (o.suren) calisiyor(k); d.onclick = () => guncelle(k); }
    return k;
  }
  function calisiyor(k) {
    k.className = 'te-serit calisiyor';
    k.querySelector('.te-ik').textContent = '';
    k.querySelector('.te-ser-y').innerHTML = `<b>TÜFE okunuyor…</b><span class="te-ilerle">${Object.entries(E.SAYFALAR).map(([id, s]) => `<i data-k="${id}" class="${(O().suren || {})[id] || ''}">${u.esc(s.ad)}</i>`).join('')}</span>`;
    k.querySelector('.te-guncelle').disabled = true;
  }
  async function guncelle(k) {
    const o = O(), app = GT.app;
    if (o.suren) return;
    o.suren = {}; o.sonuc = null; calisiyor(k);
    let r;
    try {
      r = await E.guncelle((id, d) => { o.suren[id] = d; const x = document.querySelector(`.te-ilerle [data-k="${id}"]`); if (x) x.className = d; });
      if (r.olagandisi && (await u.onay(`${u.ayAd(r.olagandisi.ay)} TÜFE değişimi ${yz(r.olagandisi.oran)} olarak okundu. Doğru mu?`, { baslik: 'Alışılmadık oran', evet: 'Evet, kaydet' }))) {
        E.yaz(r.olagandisi.ay, r.olagandisi.m); GT.store.anaDegisti();
        r.islenen.push({ ay: r.olagandisi.ay, ek: u.ayKaydir(r.olagandisi.ay, E.gecikme()), oran: r.olagandisi.oran, nereden: ['TCMB'] }); r.olagandisi = null;
      }
    } catch (e) { r = null; } finally { o.suren = null; }
    o.sonuc = r ? sonucYaz(r) : { tip: 'bekler', bas: 'Güncellenemedi', alt: 'Beklenmeyen bir sorun oldu; rakamı elle de yazabilirsiniz: üstteki kilidi, sonra ayın yanındaki kilidi açın.' };
    o.sonuc.son = E.sonGirilen();
    if (r && r.islenen.length) { for (const x of r.islenen) { delete o.acik['tufe|' + x.ay]; delete o.taslak['tufe|' + x.ay]; } u.toast(`✓ ${r.islenen.map((x) => `${u.ayAd(x.ay)} TÜFE ${yz(x.oran)}`).join(', ')} programa işlendi`, 'ok'); }
    if (app.sayfa === 'tufe') { app.ciz(); const d = document.querySelector('.te-guncelle'); if (d) d.focus({ preventScroll: true }); if (r && r.islenen.length) parlat(r); }
  }
  /** Güncellemeden sonra değişen satırlar kısa süre vurgulanır */
  function parlat(r) {
    const l = r.islenen.map((x) => `tr[data-satir="${x.ay}"], tr[data-hesap="${x.ek}"]`);
    document.querySelectorAll(l.join(',')).forEach((x) => { x.classList.add('te-parla'); setTimeout(() => x.classList.remove('te-parla'), 2600); });
  }
  function sonucYaz(r) {
    const n2 = r.islenen.flatMap((x) => x.nereden), nereden = r.islenen.every((x) => x.nereden.length === 2) ? 'TCMB ve hakediş.org aynı rakamı veriyor' : n2.includes('TCMB') ? 'Kaynak: TCMB' : n2.includes('hakediş.org') ? 'Kaynak: hakediş.org' : 'İnternetten okunamadı; programın içindeki resmî liste kullanıldı';
    const fark = r.farkli.length ? ` <b class="te-uyar">Dikkat: ${r.farkli.map((x) => `${u.ayAd(x.ay)} programda ${yz(x.prog)}, TCMB'de ${yz(x.tcmb)}`).join('; ')}.</b>` : '';
    if (r.celiski) return { tip: 'bekler', bas: `${u.ayAd(r.celiski.ay)}: iki kaynak farklı`, alt: `TCMB ${yz(r.celiski.oran)}, hakediş.org endeksi ${yz(r.celiski.endeks)} veriyor. Kaydedilmedi; doğru rakamı ayın yanındaki kilidi açıp yazın.` };
    if (r.kilitli) return { tip: 'bekler', bas: `${u.ayAd(r.kilitli.ek)} kilitli`, alt: `${u.ayAd(r.kilitli.ay)} TÜFE'si bu ayın hizmet bedelini değiştirir. Önce o ayın kilidini açın, sonra yeniden Güncelle'ye basın.` };
    if (r.olagandisi) return { tip: 'bekler', bas: `${u.ayAd(r.olagandisi.ay)} kaydedilmedi`, alt: `Okunan oran ${yz(r.olagandisi.oran)}. Doğru rakamı ayın yanındaki kilidi açıp yazabilirsiniz.` };
    if (r.islenen.length) return { tip: 'tamam', bas: `${r.islenen.map((x) => `${u.ayAd(x.ay)} TÜFE ${yz(x.oran)}`).join(', ')} programa işlendi`, alt: `${r.islenen.map((x) => `${u.ayAd(x.ek)} hesabında <b>${car(x.oran)}</b> kullanılacak`).join(', ')}. ${nereden}.${fark}` };
    const a = E.bekleyen()[0];
    if (r.cevrimdisi) return { tip: 'bekler', bas: 'İnternetten okunamadı', alt: `Bağlantıyı kontrol edip yeniden deneyin ya da üstteki kilidi, sonra ayın yanındaki kilidi açıp rakamı elle yazın. <a href="${KAYNAK.tcmb}" target="_blank" rel="noopener">TCMB ↗</a> <a href="${KAYNAK.tuik}" target="_blank" rel="noopener">TÜİK ↗</a>` };
    if (E.aciklandi(a)) return { tip: 'bekler', bas: `${u.ayAd(a)} henüz yayımlanmamış`, alt: `TCMB'de ve hakediş.org'da son ay ${u.ayAd(r.son)}. Biraz sonra yeniden deneyin.${fark}` };
    const n = (GT.S.ana.tufe || []).filter((x) => GT.h.tufeDegisim(x.ay) !== null).length;
    return { tip: r.farkli.length ? 'bekler' : 'tamam', bas: `TÜFE güncel: ${u.ayAd(E.sonGirilen())} ${yz(GT.h.tufeDegisim(E.sonGirilen()))}`, alt: `Yeni açıklanan ay yok${r.farkli.length ? '.' : `; programdaki ${n} ayın hepsi TCMB ile aynı.`}${fark} Sıradaki: ${u.esc(u.ayAd(a))}, ${u.esc(tarihUzun(E.aciklama(a)))}.` };
  }

  // ---------------------------------------------------------------------
  //  2) TÜFE ve Yİ-ÜFE: yan yana iki liste, aynı satırlar, en yeni ay üstte
  // ---------------------------------------------------------------------
  /** Satırın rakamları. m: yarım kalan giriş { e03, yz } (Yİ-ÜFE ve 2002 öncesinde e03 = satırın kendi endeksi) */
  function bilgi(seri, ay, m) {
    const e03 = m ? m.e03 : E.deger(seri, ay), d = m ? E.oranOf(m, ay, seri) : E.aylik(seri, ay), v0 = E.deger(seri, ay), y0 = E.yillik(seri, ay), o12 = E.deger(seri, u.ayKaydir(ay, -12));
    const yil = !m ? y0 : !ok(e03) ? null : ok(v0) && ok(y0) ? ((1 + y0) * e03) / v0 - 1 : ok(o12) ? e03 / o12 - 1 : null;
    const e25 = seri === 'ufe' || ay < '2005-01' ? null : !m ? E.tufe25(ay) : !ok(e03) ? null : e03 === E.resmi.tufe03(ay) ? E.resmi.tufe25(ay) : u.yuvarla(e03 / E.K, 2);
    return { e03, e25, d, yil };
  }

  function alanlar(ay) {
    const app = GT.app, H = GT.h, o = O(), salt = !!app.salt, duz = !salt && !!o.kilit;
    const ka = H.tufeKaynakAy(ay), bek = E.bekleyen(H.tufeKaynakAy(app.sonAy())), sonK = E.sonGirilen() || '', ilkKul = '2017-09'; // SKB Kasım 2017'den beri iki ay önceki TÜFE ile değerlenir (EPDK tarifeleriyle denetlendi); öncesinde ÜFE kullanılmış
    const bekler = (a) => a > sonK || bek.includes(a); // programa henüz girilmemiş TÜFE ayı
    const acikMi = (seri, a) => duz && !!o.acik[`${seri}|${a}`];
    const aylar = []; for (let a = [E.son, sonK, bek[bek.length - 1], ay].sort().pop(); a >= '1994-01'; a = u.ayKaydir(a, -1)) aylar.push(a);
    const yillar = Array.from(new Set(aylar.map((a) => a.slice(0, 4)))), yilVar = !o.yilGiz, ayVar = !o.ayGiz;
    const kok = u.el('<div class="te-alanlar"></div>');
    const simdiki = (seri, a) => { const k = seri === 'tufe' ? H.tufeKayit(a) : null; return { e03: seri === 'tufe' && bekler(a) ? null : E.deger(seri, a), yz: k && ok(k.degisim) ? k.degisim : null }; };
    const girisi = (seri, a) => o.taslak[`${seri}|${a}`] || (seri === 'tufe' && bekler(a) && E.hazir(a)) || simdiki(seri, a);

    const kutu = (seri, a, alan, v, ad) => `<td class="gr"><input class="gi tf-gi" type="text" inputmode="decimal" autocomplete="off" data-seri="${seri}" data-ay="${a}" data-alan="${alan}" value="${ok(v) ? u.fmt(v, 2) : ''}" aria-label="${u.esc(`${u.ayAd(a)} ${AD[seri]} ${ad}`)}"></td>`;
    const hc = (v, f, s = '', c = '') => `<td class="${s}"${c ? ` data-c="${c}"` : ''}>${ok(v) ? f(v) : bos}</td>`;
    function ayBas(seri, a) {
      const ac = acikMi(seri, a), ad = u.ayAd(a), r = E.elleMi(seri, a);
      const kl = duz ? `<button type="button" class="te-rk${ac ? ' acik' : ''}" data-kilit="${seri}|${a}" aria-pressed="${ac}" aria-label="${u.esc(`${ad} ${AD[seri]}: ${ac ? 'açık, kilitle' : 'kilitli, aç'}`)}" title="${ac ? 'Açık. Kaydedip kilitlemek için tıklayın' : `Kilitli. ${u.esc(ad)} ${AD[seri]} rakamını değiştirmek için açın`}">${KILIT(ac, 15)}</button>` : '';
      return `<th data-ad="${u.esc(ad)}"><span class="te-ayh">${kl}<span>${u.esc(ad)}</span>${seri === 'tufe' ? (a === ka ? CIP.skb : '') + (a === ay ? CIP.gb : '') : ''}${r !== null ? `<i class="te-elle" title="Elle değiştirildi. TÜİK'in rakamı: ${en(r)}" aria-label="elle değiştirildi">✎</i>` : ''}</span></th>`;
    }
    /** Bu ayın endeksi hangi ayda kullanılır: SKB'de iki ay sonra, GB'de aynı ay */
    const kulTd = (a, ek) => { const v = a >= ilkKul; return `<td class="te-kul${a === ka ? ' simdi' : ''}">${v ? u.esc(u.ayKisa(u.ayKaydir(a, E.gecikme()))) : ''}</td><td class="te-kul${a === ay ? ' simdi' : ''}">${v ? u.esc(u.ayKisa(a)) : ''}${ek}</td>`; };
    function satir(seri, a) {
      const T = seri === 'tufe', ac = acikMi(seri, a), bk = T ? bekler(a) : !ok(E.ufe(a)), yeni = bekler(a) || (a > E.son && bk), hazir = T && bk ? E.hazir(a) : null;
      const b = bilgi(seri, a, ac ? girisi(seri, a) : T && bk ? hazir || { e03: null, yz: null } : null);
      const s = [T && a === ka ? 'secili' : '', T && a === ay ? 'cari' : '', ac ? 'te-acik' : '', yeni ? 'te-yeni' : '', a.slice(5) === '12' ? 'te-yb' : ''].filter(Boolean).join(' ');
      const et = T ? 'data-satir' : 'data-usatir', kul = (x = '') => (T ? kulTd(a, x) : '');
      if (!ac && bk && !ok(b.e03)) {
        const g = E.aciklama(a), t = E.aciklandi(a) ? (salt ? 'açıklandı, girilmedi' : 'açıklandı; Güncelle\'ye basın') : `${g.getDate()} ${u.AYLAR[g.getMonth()]} ${u.gunAd(g)} açıklanacak`;
        return `<tr class="${s}" ${et}="${a}">${ayBas(seri, a)}<td class="te-bk" colspan="${T ? 4 : 3}">${t}</td>${kul()}</tr>`;
      }
      const ro = E.resmiOran(a), fark = T && !bk && !ac && ro !== null && H.tufeDegisim(a) !== null && u.yuvarla(b.d, 4) !== ro ? `<b class="te-fark" title="TCMB'de ${yz(ro)}">⚠ TCMB ${yz(ro)}</b>` : '';
      const ilk = E.onceki(a, seri) === null; // serinin ilk ayında aylık değişim yoktur
      return `<tr class="${s}" ${et}="${a}">${ayBas(seri, a)}${ac && !ilk ? kutu(seri, a, 'yz', ok(b.d) ? b.d * 100 : null, 'aylık değişim, yüzde') : hc(b.d, yz, 'te-o')}${hc(b.yil, yz, '', 'yil')}${T ? (ac && a >= '2005-01' ? kutu(seri, a, 'e25', b.e25, 'endeksi, 2025=100') : hc(b.e25, en)) : ''}${ac ? kutu(seri, a, 'e03', b.e03, T && a >= '2003-01' ? 'endeksi, 2003=100' : 'endeksi') : hc(b.e03, en)}${kul(fark)}</tr>`;
    }
    /** Açık satırın altındaki satır: ne olacağı ve düğmeler. Öbür endekste boş durur, satırlar aynı hizada kalır */
    function altSatir(seri, a) {
      const kol = seri === 'tufe' ? 7 : 4, ac = acikMi(seri, a);
      if (!ac && !acikMi(seri === 'tufe' ? 'ufe' : 'tufe', a)) return '';
      if (!ac) return `<tr class="te-alt te-bosalt"><td colspan="${kol}"></td></tr>`;
      const k = `${seri}|${a}`, r = E.elleMi(seri, a);
      return `<tr class="te-alt te-acik" data-alt="${k}"><td colspan="${kol}"><div><span class="tf-mesaj">${mesaj(seri, a, o.taslak[k] || (seri === 'tufe' && bekler(a) ? E.hazir(a) : null))}</span><span class="te-dg"><button type="button" class="te-kaydet" data-kaydet="${k}">✓ Kaydet</button><button type="button" class="te-sil" data-vazgec="${k}">Vazgeç</button>${r !== null ? `<button type="button" class="te-sil" data-resmi="${k}" title="TÜİK'in rakamı: ${en(r)}">TÜİK'in rakamına dön</button>` : ''}${seri === 'tufe' && a === sonK ? `<button type="button" class="te-sil" data-sil="${a}">Bu ayı sil</button>` : ''}</span></div></td></tr>`;
    }
    function mesaj(seri, a, m, not = '') {
      if (seri === 'ufe') return `${not}Oranı ya da endeksi yazın. Yİ-ÜFE bilgi içindir, hesaba girmez.`;
      const d = m ? E.oranOf(m, a, seri) : null;
      if (!ok(d)) return `${not}Aylık oranı ya da ${a >= '2005-01' ? 'iki endeksten birini' : 'endeksi'} yazın; diğerleri hesaplanır.`;
      if (Math.abs(d) > (a < '2003-01' ? 0.3 : 0.15)) return `<b class="te-uyar">Aylık değişim ${yz(d)} çıkıyor; rakamı kontrol edin.</b>`;
      const r = E.dene(() => E.duzelt('tufe', a, m)).degisen, ek = E.etki(a);
      if (r.length) return `${not}Hesabı değişir: ${r.map((x) => `<b>${u.esc(u.ayAd(x.ay))}</b> ${yz(x.o)} → <b>${yz(x.y)}</b>${x.kilitli ? ' 🔒' : ''}`).join(', ')}.`;
      if (bekler(a) && ek) return `${not}<b>${u.esc(u.ayAd(ek))}</b> hesabında <b>${car(d)}</b> kullanılacak.`;
      return `${not}Programdaki hiçbir ayın hesabını değiştirmez.`;
    }
    /** Yılın özet satırı: aralık (ya da yılın son) ayının endeksi ve yıllık oranı; süren yılda yılbaşından beri artış */
    function yilSatiri(seri, y) {
      const T = seri === 'tufe', l = aylar.filter((a) => a.slice(0, 4) === y && ok(E.deger(seri, a)) && !(T && bekler(a) && !E.hazir(a))), s = l[0];
      if (!s) return `<tr class="yil" data-yil="${y}"><th>${y}</th><td colspan="${T ? 6 : 3}"></td></tr>`;
      const n = u.ayFark(`${+y - 1}-12`, s), b = bilgi(seri, s), yari = s.slice(5) !== '12' ? yz(E.degisim(seri, s, n)) : '';
      return `<tr class="yil" data-yil="${y}"><th>${y}${T && y < '2003' ? '<small>1994=100</small>' : yari ? `<small>ilk ${n} ay</small>` : ''}</th><td${yari ? ` title="${y} yılının ilk ${n} ayındaki toplam artış"` : ''}>${yari}</td>${hc(b.yil, yz, 'te-o')}${T ? hc(b.e25, en) : ''}${hc(b.e03, en)}${T ? '<td class="te-kul"></td><td class="te-kul"></td>' : ''}</tr>`;
    }
    const govde = (seri) => yillar.map((y) => (yilVar ? yilSatiri(seri, y) : '') + (ayVar ? aylar.filter((a) => a.slice(0, 4) === y).map((a) => satir(seri, a) + altSatir(seri, a)).join('') : '')).join('');
    const kart = (seri, alt, bas, not) => { const t = E.sonAy(seri); return u.el(`<section class="te-kart liste ${seri}" aria-label="${AD[seri]}"><header><div class="te-ad"><h3>${AD[seri]}</h3><span>${alt}</span></div>
        <dl><div><dt>${u.esc(u.ayKisa(t))} aylık</dt><dd>${yz(E.aylik(seri, t))}</dd></div><div><dt>yıllık</dt><dd>${yz(E.yillik(seri, t))}</dd></div></dl><span class="te-pay"></span></header>
        <div class="tablo-kap"><table class="tufe-tablo te-tablo${duz ? ' duzen' : ''}"><thead><tr><th>${AD[seri]}</th>${bas}</tr></thead><tbody>${govde(seri)}</tbody></table></div><p class="te-not">${not}</p></section>`); };
    const kT = kart('tufe', 'Tüketici fiyatları', '<th>Aylık</th><th>Yıllık</th><th>Endeks<small><i>yeni, </i>2025=100</small></th><th>Endeks<small><i>ilk, </i>2003=100</small></th><th class="te-kul" title="LNG / CNG hizmet bedeli de aynı ayın endeksini kullanır">SKB için endeks<small>kullanılacağı ay</small></th><th class="te-kul">GB için endeks<small>kullanılacağı ay</small></th>',
      'Bir ayın endeksi SKB\'de ve LNG/CNG hizmet bedelinde iki ay sonra, GB\'de aynı ay kullanılır. Yıl satırı yılın son ayını gösterir. TÜİK, Ocak 2026\'da endeksi yeniden 100\'den başlattı: iki endeks de sürdürülür, aylık ve yıllık oran ikisinde aynıdır. 2002 ve öncesi 1994=100 endeksidir.');
    const kU = kart('ufe', 'Üretici fiyatları', '<th>Aylık</th><th>Yıllık</th><th>Endeks<small>2003=100</small></th>', 'Yurt içi üretici fiyat endeksi. Bilgi içindir, hesaba girmez. 2005 ve öncesi TÜİK\'in geriye doğru hesapladığı seridir.');

    // tabloların üstündeki tek satır: yılları / ayları kapat, yıla git (dar ekranda ayrıca TÜFE | Yİ-ÜFE seçimi)
    const g = o.seri === 'ufe' ? 'ufe' : 'tufe';
    const cubuk = u.el(`<div class="te-cubuk"><span class="te-sec" role="group" aria-label="Gösterilen endeks">${['tufe', 'ufe'].map((x) => `<button type="button" class="${x}" data-seri="${x}" aria-pressed="${x === g}">${AD[x]}</button>`).join('')}</span>
      <button type="button" class="te-gz" data-gizle="yil" aria-pressed="${!yilVar}"><i aria-hidden="true">${yilVar ? '−' : '+'}</i><span>Yılları ${yilVar ? 'kapat' : 'aç'}</span></button><button type="button" class="te-gz" data-gizle="ay" aria-pressed="${!ayVar}"><i aria-hidden="true">${ayVar ? '−' : '+'}</i><span>Ayları ${ayVar ? 'kapat' : 'aç'}</span></button>
      <select class="te-sc" data-yilagit aria-label="Yıla git"><option value="">${salt ? 'Yıl' : 'Yıla git'}</option>${yillar.map((y) => `<option>${y}</option>`).join('')}</select>
      ${duz ? '<span class="te-ipucu">Değiştirmek istediğiniz ayın yanındaki kilidi açın.</span>' : ''}</div>`);
    kok.dataset.seri = g; kok.append(cubuk, kT, kU);

    // --- işlemler ---
    const ciz = (odak) => { app.ciz(); if (odak) { const x = document.querySelector(`#icerik ${odak}`); if (x) { x.focus({ preventScroll: true }); if (x.select) x.select(); } } };
    const ayir = (k) => k.split('|');
    const ilkKutu = (k) => { const [seri, a] = ayir(k); return `input[data-seri="${seri}"][data-ay="${a}"]`; };
    function canli(inp) {
      const { seri, ay: a, alan } = inp.dataset, k = `${seri}|${a}`, v = u.parseNum(inp.value), yanlis = Number.isNaN(v) || (alan !== 'yz' && v !== null && v <= 0), tr = inp.closest('tr');
      inp.classList.toggle('hatali', yanlis);
      if (yanlis) return null;
      const m = E.isleSeri(seri, girisi(seri, a), alan, v, a), b = bilgi(seri, a, m);
      o.taslak[k] = m;
      const kt = (al, x) => { const i = tr.querySelector(`input[data-alan="${al}"]`); if (i && i !== inp) { i.value = ok(x) ? u.fmt(x, 2) : ''; i.classList.remove('hatali'); } };
      kt('e25', b.e25); kt('e03', b.e03); kt('yz', ok(b.d) ? b.d * 100 : null);
      const y = tr.querySelector('[data-c="yil"]'); if (y) y.innerHTML = ok(b.yil) ? yz(b.yil) : bos;
      const ters = m.taban && ((alan === 'e25' && m.taban === '03') || (alan === 'e03' && m.taban === '25')), ms = kok.querySelector(`tr[data-alt="${k}"] .tf-mesaj`);
      if (ms) ms.innerHTML = mesaj(seri, a, m, ters ? `${u.fmt(v, 2)}, <b>${m.taban === '03' ? '2003' : '2025'}=100</b> endeksi olarak alındı. ` : '');
      return m;
    }
    const kapat = (k) => { delete o.acik[k]; delete o.taslak[k]; };
    /** Satırı denetler ve kaydeder → kaydedildiyse (ya da değişiklik yoksa) true */
    async function yazKaydet(k) {
      const [seri, a] = ayir(k), T = seri === 'tufe', bk = T && bekler(a), m = o.taslak[k] || (bk ? E.hazir(a) : null);
      if (kok.querySelector(`input.hatali[data-seri="${seri}"][data-ay="${a}"]`)) { u.toast('Kırmızı kutudaki değer sayı değil', 'hata'); return false; }
      if (!m && !bk) { kapat(k); return true; }
      if (bk && a !== E.bekleyen()[0]) { u.toast(`Önce ${u.ayAd(E.bekleyen()[0])} girilmeli: aylık değişim bir önceki aya göre hesaplanır`, 'uyari'); return false; }
      const d = m ? E.oranOf(m, a, seri) : null;
      if (!m || !ok(m.e03) || (!ok(d) && E.onceki(a, seri) !== null)) { u.toast(`${u.ayAd(a)} için aylık oranı ya da endeksi yazın`, 'hata'); const x = kok.querySelector(ilkKutu(k)); if (x) x.focus(); return false; }
      if (ok(d) && Math.abs(d) > (a < '2003-01' ? 0.3 : 0.15) && !(await u.onay(`${u.ayAd(a)} ${AD[seri]} değişimi ${yz(d)} olarak kaydedilecek. Doğru mu?`, { baslik: 'Alışılmadık oran', evet: 'Evet, kaydet' }))) return false;
      if (!(await E.islet(() => E.duzelt(seri, a, m)))) return false;
      kapat(k); o.sonuc = null;
      const ek = T ? E.etki(a) : null;
      u.toast(`🔒 ${u.ayAd(a)} ${AD[seri]} ${yz(E.aylik(seri, a))} kaydedildi${ek ? `; ${u.ayAd(ek)} hesabında kullanılır` : ''}`, 'ok');
      return true;
    }
    const kaydet = async (k) => { if (await yazKaydet(k)) ciz(`[data-kilit="${k}"]`); };
    async function kilit(k) { if (o.acik[k]) { await kaydet(k); return; } o.acik[k] = true; ciz(ilkKutu(k)); }
    async function resmiyeDon(k) { const [seri, a] = ayir(k); if (await E.islet(() => E.duzelt(seri, a, null))) { kapat(k); u.toast(`${u.ayAd(a)} ${AD[seri]} TÜİK'in rakamına döndü: ${en(E.deger(seri, a))}`, 'ok'); ciz(`[data-kilit="${k}"]`); } }
    async function sil(a) {
      if (!(await u.onay(`${u.ayAd(a)} TÜFE kaydı silinsin mi? ${u.ayAd(u.ayKaydir(a, E.gecikme()))} hesabında TÜFE artışı kalmaz.`, { evet: 'Sil', tehlike: true }))) return;
      if (await E.islet(() => { GT.S.ana.tufe = GT.S.ana.tufe.filter((x) => x.ay !== a); })) { kapat('tufe|' + a); ciz(); }
    }
    /** En üstteki kilit: kapanırken yarım kalan giriş varsa sorulur */
    async function anaKilit() {
      if (!o.kilit) { o.kilit = true; o.ayGiz = false; ciz('.te-ana-kilit'); return; }
      const yarim = Object.keys(o.taslak).filter((k) => o.acik[k]);
      if (yarim.length) {
        const c = await u.modal({ baslik: 'Kaydedilmemiş değişiklik', icerik: `<p>${yarim.map((k) => { const [s, a] = ayir(k); return u.esc(`${u.ayAd(a)} ${AD[s]}`); }).join(', ')} değiştirildi ama kaydedilmedi.</p>`, butonlar: [{ yazi: 'Geri dön', deger: null }, { yazi: 'Kaydetme', deger: 'at' }, { yazi: 'Kaydet ve kilitle', tip: 'ana', deger: 'kaydet' }] });
        if (!c) return;
        if (c === 'kaydet') for (const k of yarim.sort((p, q) => ayir(p)[1].localeCompare(ayir(q)[1]))) if (!(await yazKaydet(k))) { ciz(ilkKutu(k)); return; }
      }
      o.kilit = false; o.acik = {}; o.taslak = {}; ciz('.te-ana-kilit');
    }
    kok.addEventListener('input', (e) => { if (e.target.matches('.tf-gi')) canli(e.target); });
    kok.addEventListener('change', (e) => {
      const i = e.target;
      if (i.matches('[data-yilagit]')) { const t = kok.querySelector(`.te-kart.${kok.querySelector('.te-kart.tufe').offsetParent ? 'tufe' : 'ufe'} :is(tr[data-yil="${i.value}"], tr[data-satir^="${i.value}"], tr[data-usatir^="${i.value}"])`); if (t) t.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); i.value = ''; return; }
      if (!i.matches('.tf-gi') || !o.acik[`${i.dataset.seri}|${i.dataset.ay}`]) return;
      const m = canli(i); if (!m) { u.toast('Geçerli bir sayı yazın (örn. 1,11 ya da 142,33)', 'hata'); return; }
      const b = bilgi(i.dataset.seri, i.dataset.ay, m), x = { e25: b.e25, e03: b.e03, yz: ok(b.d) ? b.d * 100 : null }[i.dataset.alan]; i.value = ok(x) ? u.fmt(x, 2) : '';
    });
    kok.addEventListener('keydown', (e) => {
      if (!e.target.matches('.tf-gi')) return; const k = `${e.target.dataset.seri}|${e.target.dataset.ay}`;
      if (e.key === 'Enter') { e.preventDefault(); kaydet(k); } else if (e.key === 'Escape') { e.preventDefault(); kapat(k); ciz(`[data-kilit="${k}"]`); }
    });
    kok.addEventListener('focusin', (e) => { if (e.target.matches('.tf-gi')) e.target.select(); });
    kok.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.kilit) kilit(d.kilit); else if (d.kaydet) kaydet(d.kaydet); else if (d.vazgec) { kapat(d.vazgec); ciz(`[data-kilit="${d.vazgec}"]`); } else if (d.resmi) resmiyeDon(d.resmi); else if (d.sil) sil(d.sil);
      else if (d.seri) { o.seri = d.seri; kok.dataset.seri = o.seri; kok.querySelectorAll('.te-sec button').forEach((x) => x.setAttribute('aria-pressed', x === b)); } else if (d.gizle) {
        const [bu, obur] = d.gizle === 'yil' ? ['yilGiz', 'ayGiz'] : ['ayGiz', 'yilGiz'];
        o[bu] = !o[bu]; if (o[bu]) o[obur] = false; // ikisi birden kapanmaz
        window.scrollTo(0, Math.min(window.scrollY, kok.getBoundingClientRect().top + window.scrollY)); ciz(`[data-gizle="${d.gizle}"]`);
      }
    });

    // --- paylaşım: son iki yılın ayları ve bütün yıllar (395 ay bir resme sığmaz) ---
    const PAY = 24;
    const bolum = (seri) => {
      const T = seri === 'tufe', st = [], l = aylar.filter((a) => ok(E.deger(seri, a)) && !(T && bekler(a) && !E.hazir(a)));
      const h = (a, ad, yil) => { const b = bilgi(seri, a); return T ? [ad, yil ? '' : { y: yz(b.d), kalin: true }, yz(b.yil), en(b.e25), en(b.e03), ...(!yil && a >= ilkKul ? [u.ayAd(u.ayKaydir(a, E.gecikme())), u.ayAd(a)] : ['', ''])] : [ad, yil ? '' : { y: yz(b.d), kalin: true }, yz(b.yil), en(b.e03)]; };
      if (ayVar) for (const a of l.slice(0, PAY)) st.push({ tip: T && a === ka ? 'vurgu' : '', h: h(a, u.ayAd(a) + (T && bekler(a) ? ' *' : '') + (T && a === ka ? ' · SKB' : '') + (T && a === ay ? ' · GB' : '')) });
      if (yilVar) for (const y of yillar) { const a = l.find((x) => x.slice(0, 4) === y); if (a) st.push({ tip: 'grup', h: h(a, y, true) }); }
      return { kolonlar: T ? [{ ad: 'Ay' }, { ad: 'Aylık' }, { ad: 'Yıllık' }, { ad: 'Endeks', alt: '2025=100' }, { ad: 'Endeks', alt: '2003=100' }, { ad: 'SKB için endeks', alt: 'kullanılacağı ay', sol: true }, { ad: 'GB için endeks', alt: 'kullanılacağı ay', sol: true }] : [{ ad: 'Ay' }, { ad: 'Aylık' }, { ad: 'Yıllık' }, { ad: 'Endeks', alt: '2003=100' }], satirlar: st };
    };
    const not = (seri) => [ayVar ? `Son ${PAY} ay${yilVar ? ' ve bütün yıllar (yılın son ayı)' : ''}.` : 'Yılın son ayı.', seri === 'tufe' ? `SKB ve LNG/CNG hizmet bedelinde ${E.gecikme()} ay önceki ayın, GB'de cari ayın TÜFE'si kullanılır.${bek.some((a) => E.resmiMi(a)) ? ' * açıklandı, programa henüz işlenmedi.' : ''}` : '', 'Kaynak: TÜİK.'].filter(Boolean).join(' ');
    for (const [k, seri] of [[kT, 'tufe'], [kU, 'ufe']]) k.querySelector('.te-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: AD[seri], alt: seri === 'tufe' ? 'Tüketici fiyatları · TÜİK' : 'Yurt içi üretici fiyatları · TÜİK', bolumler: [bolum(seri)], not: not(seri), dosya: `${seri === 'tufe' ? 'tufe' : 'yi-ufe'}-${ay}` })));
    return { k: kok, bolum, not, bek, anaKilit };
  }
  /** Yan yana dururken iki alanın satırları aynı hizada kalsın (giriş satırı açılınca yükseklik değişir) */
  function hizala(kok) {
    const a = kok.querySelector('.te-kart.tufe'), b = kok.querySelector('.te-kart.ufe'), t = [...a.querySelectorAll('tr')], f = [...b.querySelectorAll('tr')];
    for (const x of t.concat(f)) if (x.style.height) x.style.height = '';
    if (t.length !== f.length || !a.offsetParent || !b.offsetParent || Math.abs(a.offsetTop - b.offsetTop) > 2) return;
    const ht = t.map((x) => x.offsetHeight), hf = f.map((x) => x.offsetHeight);
    t.forEach((x, i) => { if (ht[i] !== hf[i]) x.style.height = f[i].style.height = Math.max(ht[i], hf[i]) + 'px'; });
  }

  // ---------------------------------------------------------------------
  //  3) TÜFE nerede kullanılıyor: SKB, LNG/CNG hizmet bedeli, GB
  // ---------------------------------------------------------------------
  const YERLER = {
    skb: { ad: 'SKB fiyatları', sayfa: 'fiyatlar', filtre: { sekme: 'bedel' }, sec: '.tufe-serit', once: () => GT.tarife.ic.sakla({ hb: 'skb' }) },
    il: { ad: 'Şirket bazlı fiyatlar', sayfa: 'fiyatlar', filtre: { sekme: 'il' }, sec: '.tufe-serit' },
    hizmet: { ad: 'Hizmet fiyatları', sayfa: 'fiyatlar', filtre: { sekme: 'hizmet', kwh: false, sirket: '', ted: '' }, sec: '.tufe-serit' },
    cng: { ad: 'Alışlar', sayfa: 'cng', sec: '.tufe-serit' },
    odeme: { ad: 'Ödemeler', sayfa: 'odemeler', sec: '[data-sk="od-lng"]' },
    kayit: { ad: 'Kayıt', sayfa: 'kayit', filtre: { sekme: 'fis', sirket: '' }, sec: '.kf-dagilim' },
    rapor: { ad: 'Rapor', sayfa: 'rapor', sec: '[data-rp="fiyat"]' },
    panel: { ad: 'Ana sayfa', sayfa: 'panel', sec: '.hb-kutu.tufe, [data-sk="tufe"]' },
    yeni: { ad: 'Yeni ay aç' }, kars: { ad: 'İki ay arasındaki çarpan' },
  };
  function yerKart(ay, bek) {
    const H = GT.h, app = GT.app, g = E.gecikme(), t = H.tufeUygulanan(ay), ka = H.tufeKaynakAy(ay), he = E.hizmetEtki(ay), sk = E.skbEtki(ay);
    const cari = E.aylik('tufe', ay), cariVar = ok(cari) && (E.girildi(ay) || E.resmiMi(ay)), sonra = (n) => (n === 0 ? 'cari ay' : `${n} ay önceki ay`);
    // örnek: SKB'nin bu aydaki gerçek değişimi (EPDK tarifesinden)
    const s = (((GT.S.tarife || {}).skb || {}).sirketler || []).find((x) => x.d.some((r) => r[0].slice(0, 7) === ay)), i = s ? s.d.findIndex((r) => r[0].slice(0, 7) === ay) : -1, ornek = i > 0 ? `${u.esc(s.ad)} 1. kademe: ${u.fmt(s.d[i - 1][2], 4)} → <b>${u.fmt(s.d[i][2], 4)}</b> TL/Sm3` : '';
    const elle = (GT.S.ana.lokasyonlar || []).filter((l) => l.aktif !== false && H.hizmet(ay, l.id).manuel && H.hizmet(ay, l.id).h > 0).length;
    const link = (l) => `<div class="te-nl">${l.map((id) => `<button type="button" class="te-yer" data-yer="${id}">${u.esc(YERLER[id].ad)}</button>`).join('')}</div>`;
    const oran = (a, d, alt) => `<p class="te-nor"><span>${u.esc(u.ayAd(a))} TÜFE'si<small>${alt}</small></span><b>${ok(d) ? yz(d) : E.aciklandi(a) ? 'girilmedi' : 'açıklanmadı'}</b><i>${ok(d) ? car(d) : ''}</i></p>`;
    const blok = (id, cip, ad, or, ac, l) => `<section class="te-nb" data-nb="${id}"><h4>${cip}${ad}</h4>${or}${ac.filter(Boolean).map((x) => `<p class="te-nac">${x}</p>`).join('')}${l.length ? link(l) : ''}</section>`;
    const hl = []; for (let a = ay; a <= u.ayKaydir([bek[bek.length - 1], E.sonGirilen() || ''].sort().pop(), g) && hl.length < 4; a = u.ayKaydir(a, 1)) { const k = u.ayKaydir(a, -g), d = H.tufeUygulanan(a); if (d !== null || E.aciklandi(k)) hl.unshift({ a, k, d, oz: d === null ? E.resmiOran(k) : d, gb: E.girildi(a) || E.resmiMi(a) ? E.aylik('tufe', a) : null }); }
    const k = u.el(`<section class="te-kart yer" aria-label="TÜFE nerede kullanılıyor"><header><div class="te-ad"><h3>TÜFE nerede kullanılıyor</h3><span>${u.esc(u.ayAd(ay))} hesabında</span></div><span class="te-pay"></span></header><div class="te-nerede">
      ${blok('skb', CIP.skb, 'Sistem kullanım bedeli', oran(ka, t, sonra(g)), [`Dağıtım şirketlerinin SKB'si her ay bu oranda artar.${ornek ? `<br>${ornek}` : ''}`, sk.var && sk.farkli.length ? `<button type="button" class="te-fk" data-skb>${sk.farkli.length} şirket TÜFE'den farklı değişti, gör</button>` : ''], ['skb', 'il'])}
      ${blok('hizmet', '', 'LNG / CNG hizmet bedeli', oran(ka, t, sonra(g)), [`Yeni bedel = önceki ay ${ok(t) ? car(t) : '× (1 + TÜFE)'}.${elle ? ` Bu ay ${elle} lokasyonun bedeli elle yazılı, TÜFE onlara uygulanmaz.` : ''}`, he.var && he.farkli.length ? `<button type="button" class="te-fk" data-fark>${he.farkli.length} lokasyon TÜFE'den farklı değişti, gör</button>` : ''], ['hizmet', 'cng', 'odeme', 'kayit', 'rapor'])}
      ${blok('gb', CIP.gb, 'Güvence bedeli', oran(ay, cariVar ? cari : null, sonra(0)), [`Cari ayın TÜFE'si ile değerlenir${cariVar ? ` (endeks ${en(E.tufe03(ay))})` : ''}. Programda GB hesabı yok, rakam bilgi içindir.`], ['kars'])}
      <section class="te-nb" data-nb="ay"><h4>Hangi ayda hangi TÜFE</h4><table class="tufe-tablo te-hesap"><thead><tr><th>Hesap ayı</th><th class="sol">SKB ve hizmet</th><th class="sol">GB</th></tr></thead><tbody>${hl.map((x) => `<tr class="${x.a === ay ? 'secili' : ''}${x.d === null ? ' yok' : ''}" data-hesap="${x.a}"><th>${u.esc(u.ayAd(x.a))}</th><td class="sol">${u.esc(u.ayKisa(x.k))} <b>${yz(x.oz)}</b>${x.d === null ? '<small>işlenmedi</small>' : ''}</td><td class="sol">${x.gb === null ? '<small>açıklanmadı</small>' : `${u.esc(u.ayKisa(x.a))} <b>${yz(x.gb)}</b>`}</td></tr>`).join('')}</tbody></table>
        <p class="te-nac">Son açıklanan TÜFE ayrıca buralarda görünür:</p>${link(app.salt ? ['panel'] : ['panel', 'yeni'])}</section></div></section>`);
    k.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if ('fark' in b.dataset) { ayrinti('hizmet', ay); return; }
      if ('skb' in b.dataset) { ayrinti('skb', ay); return; }
      const id = b.dataset.yer, y = YERLER[id]; if (!y) return;
      if (id === 'yeni') { app.yeniAy(); return; }
      if (id === 'kars') { const o = O(), s0 = E.sonAy('tufe'); o.sekme = 'kars'; o.k2 = [u.ayKaydir(ay, -12), ay].map((x) => (x > s0 ? s0 : x)); window.scrollTo(0, 0); app.ciz(); E.goster('tufe', '.te-iki'); return; }
      if (y.once) y.once();
      if (y.filtre) { const d = y.sayfa === 'kayit' ? 'icmal' : y.sayfa; app.durum[d] = Object.assign(app.durum[d] || {}, y.filtre); }
      app.git(y.sayfa); E.goster(y.sayfa, y.sec);
    });
    const bolum = () => ({ kolonlar: [{ ad: 'Yer' }, { ad: 'Hangi ayın TÜFE\'si', sol: true }, { ad: 'Oran' }, { ad: 'Çarpan' }], satirlar: [['SKB, sistem kullanım bedeli', ka, t, g], ['LNG / CNG hizmet bedeli', ka, t, g], ['GB, güvence bedeli', ay, cariVar ? cari : null, 0]].map((x) => ({ tip: '', h: [{ y: x[0], kalin: true }, `${u.ayAd(x[1])} (${sonra(x[3])})`, yz(x[2]), car(x[2])] })) });
    k.querySelector('.te-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE nerede kullanılıyor', vurgu: u.ayAd(ay), alt: '', bolumler: [bolum()], not: '', dosya: `tufe-yerler-${ay}` })));
    return { k, bolum };
  }
  /** TÜFE'den farklı değişen hizmet bedelleri / SKB: seçili ayın satırları, altında önceki aylar */
  function ayrinti(sek, ay) {
    const r = E.denetim(), H = GT.h, hz = sek === 'hizmet';
    const kol = hz ? [{ ad: 'Lokasyon' }, { ad: 'Tedarikçi', sol: true }, { ad: 'Önceki ay' }, { ad: 'Bu ay' }, { ad: 'Değişim' }, { ad: 'TÜFE' }] : [{ ad: 'Ay' }, { ad: 'Şirket', sol: true }, { ad: 'Kademelerin değişimi', alt: '1 ve 2 · 3 · 4 · 5 · 6', sol: true }, { ad: 'TÜFE' }];
    const sat = hz ? r.hizmet.filter((x) => x.farkli.length).sort((a, b) => (b.ay === ay) - (a.ay === ay) || b.ay.localeCompare(a.ay)).flatMap((x) => [{ grup: true, h: [`${u.ayAd(x.ay)} · ${x.farkli.length} farklı, ${x.tufe} TÜFE ile`, '', '', '', '', yz(x.t)] }].concat(x.farkli.map((z) => ({ alt: true, h: [z.l.lokasyon, z.l.ted || '', u.fmt(z.o, 4), u.fmt(z.v, 4), Math.abs(z.f) < 5e-5 ? 'değişmedi' : yz(z.f), ''] }))))
      : (r.skb ? r.skb.yeni : []).slice().sort((a, b) => b.ay.localeCompare(a.ay)).map((x) => ({ h: [u.ayAd(x.ay), x.ad, x.f.map((v) => yz(v)).join(' · '), yz(H.tufeDegisim(u.ayKaydir(x.ay, -E.gecikme())) === null ? E.degisim('tufe', u.ayKaydir(x.ay, -E.gecikme()), 1) : H.tufeDegisim(u.ayKaydir(x.ay, -E.gecikme())))] }));
    const ac = hz ? 'Hizmet bedeli TÜFE\'den farklı değişen lokasyonlar' : 'SKB\'si TÜFE\'den farklı değişen aylar (yeni tarife)', not = hz ? 'Bu bedeller Excel\'den elle girilmiş olarak gelir; çoğunlukla yeni sözleşme ya da tedarikçi değişikliğidir. Fiyatlar › LNG/CNG hizmet fiyatı giriş sayfasından düzeltilir.' : 'Bunlar EPDK\'nin yeni tarife dönemi ya da ara kararlarıdır; izleyen aylar yine TÜFE ile artar.';
    const ic = u.el(`<div class="tf-pencere"><div class="pn-arac"><span class="pn-aciklama">${ac}</span><span class="pn-sag"></span></div><div class="pn-govde"><div class="tablo-kap"><table class="tufe-tablo tg-tablo tf-tablo"><thead><tr>${kol.map((x) => `<th class="${x.sol ? 'sol' : ''}">${u.esc(x.ad)}${x.alt ? `<small>${u.esc(x.alt)}</small>` : ''}</th>`).join('')}</tr></thead><tbody>${sat.map((x) => `<tr class="${x.grup ? 'yil' : ''}">${x.h.map((v, j) => (j ? `<td class="${kol[j].sol ? 'sol' : ''}">${u.esc(v)}</td>` : `<th${x.alt ? ' class="ayad"' : ''}>${u.esc(v)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div><div class="trend-not soluk kucuk">${not}</div></div></div>`);
    ic.querySelector('.pn-sag').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: ac, alt: '', bolumler: [{ kolonlar: kol, satirlar: sat.map((x) => ({ tip: x.grup ? 'grup' : x.alt ? 'alt' : '', h: x.h })) }], not, dosya: hz ? 'hizmet-bedeli-tufeden-farkli' : 'skb-yeni-tarife' })));
    return u.modal({ baslik: hz ? 'LNG / CNG hizmet bedelleri' : 'Sistem kullanım bedeli', icerik: ic, genis: true, sigdir: true, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: null }] });
  }

  GT.sayfalar.tufe = {
    ayBagli: true,
    ciz(kap, ay) {
      const app = GT.app, o = O(), sekmeler = [['liste', 'Aylar ve yıllar'], ['kars', 'Karşılaştır']].concat(app.salt ? [['yer', 'Nerede kullanılıyor']] : []); // telefonda yan sütun olmadığı için kullanım yeri ayrı sekmede
      const sek0 = sekmeler.some((x) => x[0] === o.sekme) ? o.sekme : 'liste';
      const bas = app.baslik(kap, 'TÜFE ve Yİ-ÜFE', '1994\'ten bugüne, ay ay', []), arac = bas.querySelector('.araclar');
      const sek = u.el(`<div class="sekmeler te-sekme">${sekmeler.map(([k, a]) => `<button type="button" data-s="${k}"${k === sek0 ? ' class="aktif" aria-current="true"' : ''}>${a}</button>`).join('')}</div>`);
      sek.onclick = (e) => { const b = e.target.closest('button'); if (b && b.dataset.s !== sek0) { o.sekme = b.dataset.s; window.scrollTo(0, 0); app.ciz(); } };
      kap.appendChild(sek);
      if (sek0 === 'kars') { const k = E.karsilastir(ay); kap.append(...k.k); arac.appendChild(GT.paylas.buton(k.model, 'Sayfayı paylaş')); return; }

      const a = alanlar(ay), y = yerKart(ay, a.bek), g = u.el('<div class="te-govde"></div>');
      if (sek0 === 'yer') g.append(y.k); else g.append(a.k, ...(app.salt ? [] : [y.k]));
      kap.append(serit(), g);
      if (!app.salt) {
        const k = u.el(`<button type="button" class="te-ana-kilit${o.kilit ? ' acik' : ''}" role="switch" aria-checked="${!!o.kilit}" title="${o.kilit ? 'Rakamlar değişikliğe açık. Kilitlemek için tıklayın' : 'Rakamlar kilitli. Açınca her ayın yanında bir kilit belirir'}"><i aria-hidden="true">${KILIT(o.kilit, 22)}</i><span><b>${o.kilit ? 'Açık' : 'Kilitli'}</b><small>${o.kilit ? 'bitince kilitleyin' : 'değiştirmek için açın'}</small></span></button>`);
        const xl = u.el('<span class="te-xl-dg"><button type="button" class="btn" data-xl="yukle" title="Doldurulan Excel dosyasını okur; önce değişecek rakamları gösterir">Excel\'den yükle</button><button type="button" class="btn" data-xl="sablon" title="Bütün aylarla dolu Excel dosyasını indirir">Excel şablonu</button></span>');
        k.onclick = a.anaKilit;
        xl.onclick = async (e) => { const b = e.target.closest('[data-xl]'); if (!b) return; if (b.dataset.xl === 'sablon') E.excel.indir(); else if (await E.excel.sec()) { o.acik = {}; o.taslak = {}; o.sonuc = null; if (app.sayfa === 'tufe') app.ciz(); } };
        arac.append(k, xl);
      }
      arac.appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE ve Yİ-ÜFE', vurgu: u.ayAd(ay), alt: 'TÜİK endeksleri', birimler: null,
        bolumler: [Object.assign(y.bolum(), { baslik: 'TÜFE nerede kullanılıyor' }), Object.assign(a.bolum('tufe'), { baslik: 'TÜFE · tüketici fiyatları' }), Object.assign(a.bolum('ufe'), { baslik: 'Yİ-ÜFE · yurt içi üretici fiyatları' })], not: a.not('tufe'), dosya: `tufe-ufe-${ay}` }), 'Sayfayı paylaş'));
      if (sek0 === 'yer') return;
      hizala(a.k);
      let gen = 0;
      const boyut = new ResizeObserver(() => { if (!a.k.isConnected) { boyut.disconnect(); return; } if (Math.abs(a.k.clientWidth - gen) > 1) { gen = a.k.clientWidth; hizala(a.k); } });
      boyut.observe(a.k);
    },
  };
})();
