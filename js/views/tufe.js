/* TÜFE / Yİ-ÜFE sayfası. v45: bütün yıllar, elle giriş + kilit, iki baz yılı, denetim. v46 (kullanıcı istedi: "karışık olmuş, daha sade"):
   - Üstte tek şerit: TÜFE güncel mi, sıradaki açıklama ne zaman ve "Güncelle" (çeker, programa işler: js/endeks-cek.js)
   - Altında iki ayrı alan, ikisi de aynı satırlarla aşağı doğru: solda TÜFE (Ruby Red skalası), sağında Yİ-ÜFE (Glacier Blue skalası).
     En yeni ay üstte; yıllar + / − ile açılır. Süzgeç, matris ve grafik yok.
   - "TÜFE nerede kullanılıyor": her yerin adı, ne işe yaradığı, orada şu an kullanılan TÜFE; tıklayınca ilgili sayfadaki TÜFE alanına gider.
   Hesap ve veri: js/endeks.js, js/endeks-veri.js. Telefonda yalnız görüntüleme; TÜFE ve Yİ-ÜFE iki düğmeyle değişir. */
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
  /** Bu oturumdaki açık satırlar, yarım kalan girişler, açık yıllar ve son güncellemenin sonucu */
  const O = () => { const d = (GT.app.durum.tufe = GT.app.durum.tufe || {}); for (const k of ['acik', 'taslak', 'yil', 'acan']) if (!d[k]) d[k] = {}; return d; };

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
    o.sonuc = r ? sonucYaz(r) : { tip: 'bekler', bas: 'Güncellenemedi', alt: 'Beklenmeyen bir sorun oldu; rakamı en üst satırın kilidini açıp elle yazabilirsiniz.' };
    o.sonuc.son = E.sonGirilen();
    if (r && r.islenen.length) { for (const x of r.islenen) { delete o.acik[x.ay]; delete o.taslak[x.ay]; o.yil[x.ay.slice(0, 4)] = true; } u.toast(`✓ ${r.islenen.map((x) => `${u.ayAd(x.ay)} TÜFE ${yz(x.oran)}`).join(', ')} programa işlendi`, 'ok'); }
    if (app.sayfa === 'tufe') { app.ciz(); const d = document.querySelector('.te-guncelle'); if (d) d.focus({ preventScroll: true }); if (r && r.islenen.length) parlat(r); }
  }
  /** Güncellemeden sonra değişen satırlar kısa süre vurgulanır */
  function parlat(r) {
    const l = r.islenen.map((x) => `tr[data-satir="${x.ay}"], tr[data-hesap="${x.ek}"]`).concat('[data-yer="panel"]');
    document.querySelectorAll(l.join(',')).forEach((x) => { x.classList.add('te-parla'); setTimeout(() => x.classList.remove('te-parla'), 2600); });
  }
  function sonucYaz(r) {
    const n2 = r.islenen.flatMap((x) => x.nereden), nereden = r.islenen.every((x) => x.nereden.length === 2) ? 'TCMB ve hakediş.org aynı rakamı veriyor' : n2.includes('TCMB') ? 'Kaynak: TCMB' : n2.includes('hakediş.org') ? 'Kaynak: hakediş.org' : 'İnternetten okunamadı; programın içindeki resmî liste kullanıldı';
    const fark = r.farkli.length ? ` <b class="te-uyar">Dikkat: ${r.farkli.map((x) => `${u.ayAd(x.ay)} programda ${yz(x.prog)}, TCMB'de ${yz(x.tcmb)}`).join('; ')}.</b>` : '';
    if (r.celiski) return { tip: 'bekler', bas: `${u.ayAd(r.celiski.ay)}: iki kaynak farklı`, alt: `TCMB ${yz(r.celiski.oran)}, hakediş.org endeksi ${yz(r.celiski.endeks)} veriyor. Kaydedilmedi; doğru rakamı en üst satırın kilidini açıp yazın.` };
    if (r.kilitli) return { tip: 'bekler', bas: `${u.ayAd(r.kilitli.ek)} kilitli`, alt: `${u.ayAd(r.kilitli.ay)} TÜFE'si bu ayın hizmet bedelini değiştirir. Önce o ayın kilidini açın, sonra yeniden Güncelle'ye basın.` };
    if (r.olagandisi) return { tip: 'bekler', bas: `${u.ayAd(r.olagandisi.ay)} kaydedilmedi`, alt: `Okunan oran ${yz(r.olagandisi.oran)}. Doğru rakamı en üst satırın kilidini açıp yazabilirsiniz.` };
    if (r.islenen.length) return { tip: 'tamam', bas: `${r.islenen.map((x) => `${u.ayAd(x.ay)} TÜFE ${yz(x.oran)}`).join(', ')} programa işlendi`, alt: `${r.islenen.map((x) => `${u.ayAd(x.ek)} hesabında <b>${car(x.oran)}</b> kullanılacak`).join(', ')}. ${nereden}.${fark}` };
    const a = E.bekleyen()[0];
    if (r.cevrimdisi) return { tip: 'bekler', bas: 'İnternetten okunamadı', alt: `Bağlantıyı kontrol edip yeniden deneyin ya da en üst satırın kilidini açıp rakamı elle yazın. <a href="${KAYNAK.tcmb}" target="_blank" rel="noopener">TCMB ↗</a> <a href="${KAYNAK.tuik}" target="_blank" rel="noopener">TÜİK ↗</a>` };
    if (E.aciklandi(a)) return { tip: 'bekler', bas: `${u.ayAd(a)} henüz yayımlanmamış`, alt: `TCMB'de ve hakediş.org'da son ay ${u.ayAd(r.son)}. Biraz sonra yeniden deneyin.${fark}` };
    const n = (GT.S.ana.tufe || []).filter((x) => GT.h.tufeDegisim(x.ay) !== null).length;
    return { tip: r.farkli.length ? 'bekler' : 'tamam', bas: `TÜFE güncel: ${u.ayAd(E.sonGirilen())} ${yz(GT.h.tufeDegisim(E.sonGirilen()))}`, alt: `Yeni açıklanan ay yok${r.farkli.length ? '.' : `; programdaki ${n} ayın hepsi TCMB ile aynı.`}${fark} Sıradaki: ${u.esc(u.ayAd(a))}, ${u.esc(tarihUzun(E.aciklama(a)))}.` };
  }

  // ---------------------------------------------------------------------
  //  2) TÜFE ve Yİ-ÜFE: yan yana iki alan, aynı satırlar
  // ---------------------------------------------------------------------
  function satirBilgi(ay, m) {
    const H = GT.h, k = H.tufeKayit(ay), resmi = !m && E.resmiMi(ay);
    const e03 = m ? m.e03 : ay < '2003-01' ? E.tufe94(ay) : k && ok(k.endeks) ? k.endeks : E.tufe03(ay);
    const d = m ? E.oranOf(m, ay) : H.tufeDegisim(ay) !== null ? H.tufeDegisim(ay) : E.aylik('tufe', ay);
    const y = E.tufe03(u.ayKaydir(ay, -12));
    return { ay, ek: u.ayKaydir(ay, E.gecikme()), e03, e25: ay < '2005-01' ? null : resmi ? E.tufe25(ay) : ok(e03) ? u.yuvarla(e03 / E.K, 2) : null, d, yil: resmi || ay < '2003-01' ? E.yillik('tufe', ay) : ok(e03) && y ? e03 / y - 1 : null, ufe: E.ufe(ay), uA: E.aylik('ufe', ay), uY: E.yillik('ufe', ay), r: E.resmiOran(ay) };
  }
  const kilitDugme = (ay, acik, ipucu) => `<button type="button" class="tf-kilit${acik ? ' acik' : ''}" role="switch" aria-checked="${acik}" data-kilit="${ay}" title="${u.esc(ipucu)}"><span class="tf-top" aria-hidden="true">${acik ? '🔓' : '🔒'}</span><span class="tf-kyazi">${acik ? 'Açık' : 'Kilitli'}</span></button>`;

  function alanlar(ay) {
    const app = GT.app, H = GT.h, o = O(), salt = !!app.salt;
    const ka = H.tufeKaynakAy(ay), bek = E.bekleyen(H.tufeKaynakAy(app.sonAy())), bekSet = new Set(bek), sonK = E.sonGirilen(), ilkKul = u.ayKaydir(H.ilkAy(), -E.gecikme());
    const acikMi = (a) => !salt && !!o.acik[a] && !app.kilitli(u.ayKaydir(a, E.gecikme()));
    // aylar: resmî liste + programa girilenler, en yeni üstte; bekleyenler ayrıca en üstte durur
    const son = [E.son, sonK || ''].sort().pop(), aylar = [];
    for (let a = son; a >= '1994-01'; a = u.ayKaydir(a, -1)) if (!bekSet.has(a)) aylar.push(a);
    const yillar = Array.from(new Set(aylar.map((a) => a.slice(0, 4))));
    const yilAcik = (y) => (o.yil[y] === undefined ? y === yillar[0] || y === ka.slice(0, 4) : o.yil[y]);
    const kok = u.el('<div class="te-alanlar"></div>');

    const kutu = (a, alan, v, ad) => `<td class="gr"><input class="gi tf-gi" type="text" inputmode="decimal" autocomplete="off" data-ay="${a}" data-alan="${alan}" value="${ok(v) ? u.fmt(v, 2) : ''}" aria-label="${u.esc(`${u.ayAd(a)} ${ad}`)}"></td>`;
    const hc = (v, f, s = '', c = '') => `<td class="${s}"${c ? ` data-c="${c}"` : ''}>${ok(v) ? f(v) : bos}</td>`;
    /** Bir ayın iki alandaki satırı: [TÜFE, Yİ-ÜFE] */
    function aySatiri(a) {
      const bekler = bekSet.has(a), acik = acikMi(a), hazir = bekler ? E.hazir(a) : null, m = acik || bekler ? o.taslak[a] || hazir : null;
      const b = satirBilgi(a, bekler ? m || { e03: null, yz: null } : acik && m ? m : null), yokMu = bekler && !acik && !hazir;
      const s = [a === ka ? 'secili' : '', acik ? 'te-acik' : '', bekler ? 'te-yeni' : ''].filter(Boolean).join(' '), kilitVar = !salt && (bekler || a === sonK);
      const kul = a >= ilkKul ? u.ayAd(b.ek) : '', fark = !bekler && !acik && H.tufeDegisim(a) !== null && b.r !== null && u.yuvarla(b.d, 4) !== b.r;
      const kl = salt ? '' : `<td class="te-kl">${kilitVar ? kilitDugme(a, acik, acik ? 'Giriş açık. Kilitlemek için tıklayın' : 'Kilitli. Elle yazmak için tıklayıp açın') : ''}</td>`;
      if (yokMu) {
        const g = E.aciklama(a), t = E.aciklandi(a) ? (salt ? 'açıklandı' : 'açıklandı; Güncelle\'ye basın') : `${g.getDate()} ${u.AYLAR[g.getMonth()]} ${u.gunAd(g)} açıklanacak`;
        return [`<tr class="${s}" data-satir="${a}"><th>${u.esc(u.ayAd(a))}</th><td class="te-bk" colspan="4">${t}</td><td class="te-kul">${u.esc(kul)}</td>${kl}</tr>`,
          `<tr class="${s}" data-usatir="${a}"><th>${u.esc(u.ayAd(a))}</th>${ok(b.ufe) ? hc(b.uA, yz, 'te-o') + hc(b.uY, yz) + hc(b.ufe, en) : `<td class="te-bk" colspan="3">${t}</td>`}</tr>`];
      }
      const uv = o.taslak[a] && 'ufe' in o.taslak[a] ? o.taslak[a].ufe : b.ufe;
      const T = `<tr class="${s}" data-satir="${a}"><th>${u.esc(u.ayAd(a))}</th>${acik ? kutu(a, 'yz', ok(b.d) ? b.d * 100 : null, 'TÜFE aylık değişim, yüzde') : hc(b.d, yz, 'te-o')}${hc(b.yil, yz, '', 'yil')}${acik ? kutu(a, 'e25', b.e25, 'TÜFE endeksi, 2025=100') + kutu(a, 'e03', b.e03, 'TÜFE endeksi, 2003=100') : hc(b.e25, en) + hc(b.e03, en)}<td class="te-kul">${u.esc(kul)}${fark ? `<b class="te-fark" title="TCMB'de ${yz(b.r)}">⚠ TCMB ${yz(b.r)}</b>` : ''}</td>${kl}</tr>`;
      const U = `<tr class="${s}" data-usatir="${a}"><th>${u.esc(u.ayAd(a))}</th>${hc(b.uA, yz, 'te-o', 'uA')}${hc(b.uY, yz, '', 'uY')}${acik && a > E.son ? kutu(a, 'ufe', uv, 'Yİ-ÜFE endeksi') : hc(b.ufe, en)}</tr>`;
      if (!acik) return [T, U];
      const mesaj = bekler ? `<b>${u.esc(u.ayAd(b.ek))}</b> hesabında kullanılacak. Aylık oranı ya da iki endeksten birini yazın; diğerleri hesaplanır.` : `Yazdığınız rakam hemen kaydedilir ve <b>${u.esc(u.ayAd(b.ek))}</b> hesabına işler.`;
      return [T + `<tr class="te-alt te-acik" data-alt="${a}"><td colspan="7"><div><span class="tf-mesaj">${mesaj}</span>${bekler ? `<button type="button" class="te-kaydet" data-kaydet="${a}">✓ Kaydet ve kilitle</button>` : `<button type="button" class="te-sil" data-sil="${a}">Bu ayı sil</button>`}</div></td></tr>`,
        U + `<tr class="te-alt te-acik"><td colspan="4"><div>${a > E.son ? 'Yİ-ÜFE\'yi de yazabilirsiniz; TÜFE ile birlikte kaydedilir.' : ''}</div></td></tr>`];
    }
    /** Yılın özet satırı: aralık (ya da yılın son) ayının endeksi ve yıllık oranı; süren yılda yılbaşından beri artış */
    function yilSatiri(y) {
      const l = aylar.filter((a) => a.slice(0, 4) === y), s = l[0], ar = `${+y - 1}-12`, n = u.ayFark(ar, s), ac = yilAcik(y), b = satirBilgi(s), ek = y < '2003' ? '1994=100' : '';
      const yari = (seri) => (n < 12 && s.slice(5) !== '12' ? `<small>${n} ayda</small> ${yz(E.degisim(seri, s, n))}` : '');
      const bas = (e) => `<th><button type="button" class="te-yil" data-yil="${y}" aria-expanded="${ac}" title="${y}: ayları ${ac ? 'kapat' : 'aç'}"><i aria-hidden="true">${ac ? '−' : '+'}</i>${y}</button>${e ? `<small>${e}</small>` : ''}</th>`;
      return [`<tr class="yil">${bas(ek)}<td>${yari('tufe')}</td>${hc(b.yil, yz, 'te-o')}${hc(b.e25, en)}${hc(b.e03, en)}<td class="te-kul"></td>${salt ? '' : '<td></td>'}</tr>`, `<tr class="yil">${bas('')}<td>${yari('ufe')}</td>${hc(b.uY, yz, 'te-o')}${hc(b.ufe, en)}</tr>`];
    }
    const SAT = bek.slice().reverse().map(aySatiri).concat(yillar.flatMap((y) => [yilSatiri(y)].concat(yilAcik(y) ? aylar.filter((a) => a.slice(0, 4) === y).map(aySatiri) : [])));
    const t = E.sonAy('tufe'), f = E.sonAy('ufe');
    const kart = (seri, alt, sonAy, bas, i, not) => u.el(`<section class="te-kart ${seri}" aria-label="${AD[seri]}"><header><div class="te-ad"><h3>${AD[seri]}</h3><span>${alt}</span></div>
        <dl><div><dt>${u.esc(u.ayKisa(sonAy))} aylık</dt><dd>${yz(E.aylik(seri, sonAy))}</dd></div><div><dt>yıllık</dt><dd>${yz(E.yillik(seri, sonAy))}</dd></div></dl><span class="te-pay"></span></header>
        <div class="tablo-kap"><table class="tufe-tablo te-tablo"><thead><tr>${bas}</tr></thead><tbody>${SAT.map((x) => x[i]).join('')}</tbody></table></div><p class="te-not">${not}</p></section>`);
    const kT = kart('tufe', 'Tüketici fiyatları', t, `<th>Ay</th><th>Aylık</th><th>Yıllık</th><th>Endeks<small>yeni, 2025=100</small></th><th>Endeks<small>ilk, 2003=100</small></th><th class="sol te-kul">Kullanıldığı ay</th>${salt ? '' : '<th></th>'}`, 0,
      'Yıl satırı yılın son ayını gösterir; ayları açmak için yıla tıklayın. TÜİK, Ocak 2026\'da endeksi yeniden 100\'den başlattı: iki endeks de sürdürülür, aylık ve yıllık oran ikisinde aynıdır. 2002 ve öncesi 1994=100 endeksidir.');
    const kU = kart('ufe', 'Üretici fiyatları', f, '<th>Ay</th><th>Aylık</th><th>Yıllık</th><th>Endeks<small>2003=100</small></th>', 1, 'Yurt içi üretici fiyat endeksi. Bilgi içindir, hesaba girmez. 2005 ve öncesi TÜİK\'in geriye doğru hesapladığı seridir.');
    { // telefonda ve dar pencerede iki alan yan yana sığmaz: düğmeyle biri gösterilir (geniş ekranda düğmeler görünmez)
      const g = o.seri === 'ufe' ? 'ufe' : 'tufe', sec = u.el(`<div class="te-sec" role="group" aria-label="Gösterilen endeks">${['tufe', 'ufe'].map((x) => `<button type="button" class="${x}" data-seri="${x}" aria-pressed="${x === g}">${AD[x]}</button>`).join('')}</div>`);
      kok.appendChild(sec); kok.dataset.seri = g;
    }
    kok.append(kT, kU);

    // --- işlemler ---
    const ciz = (odak) => { app.ciz(); if (odak) { const x = document.querySelector(`#icerik ${odak}`); if (x) { x.focus({ preventScroll: true }); if (x.select) x.select(); } } };
    const sayi = (x) => { const v = u.parseNum(x); return Number.isNaN(v) ? undefined : v; };
    function canli(inp) {
      const a = inp.dataset.ay, alan = inp.dataset.alan, v = sayi(inp.value), tr = kok.querySelector(`tr[data-satir="${a}"]`), ur = kok.querySelector(`tr[data-usatir="${a}"]`);
      inp.classList.toggle('hatali', v === undefined);
      if (v === undefined) return null;
      const kyt = H.tufeKayit(a), eski = o.taslak[a] || (bekSet.has(a) && E.hazir(a)) || { e03: kyt && ok(kyt.endeks) ? kyt.endeks : null, yz: kyt && ok(kyt.degisim) ? kyt.degisim : null };
      let m;
      if (alan === 'ufe') m = Object.assign({}, eski, { ufe: v });
      else { m = E.isle(eski, alan, v, a); if ('ufe' in eski) m.ufe = eski.ufe; }
      o.taslak[a] = m;
      const yaz = (k, q, h) => { const x = k.querySelector(q); if (x) x.innerHTML = h; };
      if (alan === 'ufe') { const p = E.ufe(u.ayKaydir(a, -1)), py = E.ufe(u.ayKaydir(a, -12)); yaz(ur, '[data-c="uA"]', ok(v) && p ? yz(v / p - 1) : bos); yaz(ur, '[data-c="uY"]', ok(v) && py ? yz(v / py - 1) : bos); return m; }
      const b = satirBilgi(a, m), kt = (al, x) => { const i = tr.querySelector(`input[data-alan="${al}"]`); if (i && i !== inp) i.value = ok(x) ? u.fmt(x, 2) : ''; };
      kt('e25', b.e25); kt('e03', b.e03); kt('yz', ok(b.d) ? b.d * 100 : null);
      yaz(tr, '[data-c="yil"]', ok(b.yil) ? yz(b.yil) : bos);
      const ms = kok.querySelector(`tr[data-alt="${a}"] .tf-mesaj`), ters = m.taban && ((alan === 'e25' && m.taban === '03') || (alan === 'e03' && m.taban === '25'));
      if (ms && bekSet.has(a) && ok(b.d)) ms.innerHTML = Math.abs(b.d) > 0.15 ? `<b class="te-uyar">Aylık değişim ${yz(b.d)} çıkıyor; rakamı kontrol edin.</b>` : `${ters ? `${u.fmt(v, 2)}, <b>${m.taban === '03' ? '2003' : '2025'}=100</b> endeksi olarak alındı. ` : ''}<b>${u.esc(u.ayAd(b.ek))}</b> hesabında <b>${car(b.d)}</b> kullanılacak.`;
      return m;
    }
    async function kaydet(a) {
      if (bek.indexOf(a) > 0) { u.toast(`Önce ${u.ayAd(bek[0])} girilmeli: aylık değişim bir önceki aya göre hesaplanır`, 'uyari'); return; }
      const m = o.taslak[a] || E.hazir(a), d = m ? E.oranOf(m, a) : null;
      if (!ok(d)) { u.toast('Aylık oranı ya da TÜFE endeksini yazın', 'hata'); const x = kok.querySelector(`input[data-ay="${a}"]`); if (x) x.focus(); return; }
      if (kok.querySelector(`input.hatali[data-ay="${a}"]`)) { u.toast('Kırmızı kutudaki değer sayı değil', 'hata'); return; }
      if (Math.abs(d) > 0.15 && !(await u.onay(`${u.ayAd(a)} TÜFE değişimi ${yz(d)} olarak kaydedilecek. Doğru mu?`, { baslik: 'Alışılmadık oran', evet: 'Evet, kaydet' }))) return;
      E.yaz(a, m, 'ufe' in m ? m.ufe : undefined);
      delete o.taslak[a]; delete o.acik[a]; o.yil[a.slice(0, 4)] = true; o.sonuc = null;
      GT.store.anaDegisti();
      const x = H.tufeDegisim(a);
      if (x !== null) u.toast(`🔒 ${u.ayAd(a)} TÜFE ${yz(x)} kaydedildi; ${u.ayAd(u.ayKaydir(a, E.gecikme()))} hesabında kullanılacak`, 'ok');
      ciz(`[data-kilit="${a}"]`);
    }
    async function kilit(a) {
      const ek = u.ayKaydir(a, E.gecikme()), su = acikMi(a);
      if (!su && app.kilitli(ek)) { if (!(await app.kilitAc(ek))) return; o.acan[a] = ek; } // kapanmış ayı etkileyen kayıt: ay, programın kendi kilidiyle açılır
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
    kok.addEventListener('input', (e) => { if (e.target.matches('.tf-gi')) canli(e.target); });
    kok.addEventListener('change', (e) => {
      const i = e.target; if (!i.matches('.tf-gi')) return;
      const a = i.dataset.ay, alan = i.dataset.alan;
      if (!canli(i)) { u.toast('Geçerli bir sayı yazın (örn. 1,11 ya da 142,33)', 'hata'); return; }
      const m = o.taslak[a], d = E.oranOf(m, a);
      if (bekSet.has(a)) { const b = satirBilgi(a, m), x = { e25: b.e25, e03: b.e03, yz: ok(b.d) ? b.d * 100 : null, ufe: m.ufe }[alan]; i.value = ok(x) ? u.fmt(x, 2) : ''; return; }
      if (alan === 'ufe') E.ufeYaz(a, m.ufe);
      else {
        if (ok(d) && Math.abs(d) > 0.3) { u.toast(`${u.ayAd(a)} değişimi ${yz(d)} çıkıyor; kaydedilmedi. Rakamı kontrol edin.`, 'hata'); delete o.taslak[a]; ciz(`input[data-ay="${a}"][data-alan="${alan}"]`); return; }
        E.yaz(a, m);
      }
      delete o.taslak[a];
      GT.store.anaDegisti();
      const y = document.activeElement && document.activeElement.matches && document.activeElement.matches('.tf-gi') ? document.activeElement.dataset : { ay: a, alan };
      ciz(`input[data-ay="${y.ay}"][data-alan="${y.alan}"]`);
    });
    kok.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !e.target.matches('.tf-gi')) return;
      e.preventDefault();
      if (bekSet.has(e.target.dataset.ay)) kaydet(e.target.dataset.ay); else e.target.dispatchEvent(new Event('change', { bubbles: true }));
    });
    kok.addEventListener('focusin', (e) => { if (e.target.matches('.tf-gi')) e.target.select(); });
    kok.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.kilit) kilit(b.dataset.kilit);
      else if (b.dataset.kaydet) kaydet(b.dataset.kaydet);
      else if (b.dataset.sil) sil(b.dataset.sil);
      else if (b.dataset.seri) { o.seri = b.dataset.seri; kok.dataset.seri = o.seri; kok.querySelectorAll('[data-seri]').forEach((x) => x.setAttribute('aria-pressed', x === b)); } else if (b.dataset.yil) { const s = b.closest('.te-kart').classList.contains('ufe') ? '.ufe' : '.tufe'; o.yil[b.dataset.yil] = !yilAcik(b.dataset.yil); ciz(`.te-kart${s} [data-yil="${b.dataset.yil}"]`); }
    });

    // --- paylaşım: ekrandaki satırlar ---
    const bolum = (seri) => {
      const st = [], T = seri === 'tufe';
      const sat = (a, ad, tip) => { const b = satirBilgi(a, bekSet.has(a) ? E.hazir(a) : null); st.push({ tip, h: T ? [ad, { y: yz(b.d), kalin: true }, yz(b.yil), en(b.e25), en(b.e03), a >= ilkKul ? u.ayAd(b.ek) : ''] : [ad, { y: yz(b.uA), kalin: true }, yz(b.uY), en(b.ufe)] }); };
      for (const a of bek.slice().reverse()) if (E.resmiMi(a)) sat(a, T ? u.ayAd(a) + ' *' : u.ayAd(a), '');
      for (const y of yillar) { const l = aylar.filter((a) => a.slice(0, 4) === y), b = satirBilgi(l[0]); st.push({ tip: 'grup', h: T ? [y, '', yz(b.yil), en(b.e25), en(b.e03), ''] : [y, '', yz(b.uY), en(b.ufe)] }); if (yilAcik(y)) for (const a of l) sat(a, u.ayAd(a), T && a === ka ? 'vurgu' : ''); }
      return { kolonlar: T ? [{ ad: 'Ay' }, { ad: 'Aylık' }, { ad: 'Yıllık' }, { ad: 'Endeks', alt: '2025=100' }, { ad: 'Endeks', alt: '2003=100' }, { ad: 'Kullanıldığı ay', sol: true }] : [{ ad: 'Ay' }, { ad: 'Aylık' }, { ad: 'Yıllık' }, { ad: 'Endeks', alt: '2003=100' }], satirlar: st };
    };
    const not = (seri) => (seri === 'tufe' ? `Yıl satırı: yılın son ayı. Bir ayın TÜFE'si ${E.gecikme()} ay sonraki hesapta kullanılır.${bek.some((a) => E.resmiMi(a)) ? ' * açıklandı, programa henüz işlenmedi.' : ''}` : 'Yıl satırı: yılın son ayı. Kaynak: TÜİK.');
    for (const [k, seri] of [[kT, 'tufe'], [kU, 'ufe']]) k.querySelector('.te-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: seri === 'tufe' ? 'TÜFE' : 'Yİ-ÜFE', alt: seri === 'tufe' ? 'Tüketici fiyatları · TÜİK' : 'Yurt içi üretici fiyatları · TÜİK', bolumler: [bolum(seri)], not: not(seri), dosya: `${seri === 'tufe' ? 'tufe' : 'yi-ufe'}-${ay}` })));
    return { k: kok, bolum, not, bek };
  }
  /** Yan yana dururken iki alanın satırları aynı hizada kalsın (giriş satırı açılınca yükseklik değişir) */
  function hizala(kok) {
    const t = [...kok.querySelectorAll('.te-kart.tufe tr')], f = [...kok.querySelectorAll('.te-kart.ufe tr')];
    for (const x of t.concat(f)) x.style.height = '';
    const a = kok.querySelector('.te-kart.tufe'), b = kok.querySelector('.te-kart.ufe');
    if (t.length !== f.length || !a.offsetParent || !b.offsetParent || Math.abs(a.offsetTop - b.offsetTop) > 2) return;
    const h = t.map((x, i) => Math.max(x.offsetHeight, f[i].offsetHeight));
    t.forEach((x, i) => { if (x.offsetHeight !== f[i].offsetHeight) { x.style.height = f[i].style.height = h[i] + 'px'; } });
  }

  // ---------------------------------------------------------------------
  //  3) TÜFE nerede kullanılıyor
  // ---------------------------------------------------------------------
  const YERLER = [
    { id: 'hizmet', ad: 'LNG / CNG hizmet fiyatı', ne: 'Yeni bedel = önceki ay × (1 + TÜFE)', sayfa: 'fiyatlar', filtre: { sekme: 'hizmet', kwh: false, sirket: '', ted: '' }, sec: '.tufe-serit' },
    { id: 'skb', ad: 'SKB, sistem kullanım bedeli', ne: 'Dağıtım şirketlerinin altı kademesi', sayfa: 'fiyatlar', filtre: { sekme: 'bedel' }, sec: '.tufe-serit', once: () => GT.tarife.ic.sakla({ hb: 'skb' }) },
    { id: 'il', ad: 'Dağıtım şirketi bazlı fiyatlar', ne: 'Satış fiyatının SKB kısmı', sayfa: 'fiyatlar', filtre: { sekme: 'il' }, sec: '.tufe-serit' },
    { id: 'cng', ad: 'LNG / CNG alışları', ne: 'Birim fiyatın hizmet bedeli kısmı', sayfa: 'cng', sec: '.tufe-serit' },
    { id: 'odeme', ad: 'Ödemeler', ne: 'LNG / CNG tedarikçi ödemeleri', sayfa: 'odemeler', sec: '[data-sk="od-lng"]' },
    { id: 'kayit', ad: 'Kayıt', ne: '740 hizmet bedeli maliyeti', sayfa: 'kayit', filtre: { sekme: 'fis', sirket: '' }, sec: '.kf-dagilim' },
    { id: 'rapor', ad: 'Rapor & Sunum', ne: 'Birim fiyatlar bölümündeki hesap notu', sayfa: 'rapor', sec: '[data-rp="fiyat"]' },
    { id: 'panel', ad: 'Ana sayfa', ne: 'Hızlı bilgi ve TÜFE kutusu', sayfa: 'panel', sec: '.hb-kutu.tufe, [data-sk="tufe"]', guncel: true },
    { id: 'yeni', ad: 'Yeni ay aç', ne: '', guncel: true },
  ];
  function yerKart(ay, bek) {
    const H = GT.h, app = GT.app, g = E.gecikme(), t = H.tufeUygulanan(ay), ka = H.tufeKaynakAy(ay), gn = GT.grafik.tufeGuncel(app.sonAy() > ay ? app.sonAy() : ay);
    const yeniAy = u.ayKaydir(app.sonAy(), 1), yt = H.tufeUygulanan(yeniAy), yk = H.tufeKaynakAy(yeniAy);
    // seçili ay ve sonrası: hangi ayın hesabında hangi TÜFE (en yeni üstte)
    const hl = []; for (let a = ay; a <= u.ayKaydir([bek[bek.length - 1], E.sonGirilen() || ''].sort().pop(), g) && hl.length < 6; a = u.ayKaydir(a, 1)) { const k = u.ayKaydir(a, -g), d = H.tufeUygulanan(a); if (d !== null || E.aciklandi(k)) hl.unshift({ a, k, d, oz: d === null ? E.resmiOran(k) : d }); }
    const he = E.hizmetEtki(ay), sk = E.skbEtki(ay);
    const deger = (y) => (y.id === 'panel' ? (gn ? { d: gn.d, k: gn.ay } : null) : y.id === 'yeni' ? { d: yt, k: yk } : { d: t, k: ka });
    const ne = (y) => (y.id === 'yeni' ? `${u.ayAd(yeniAy)} bu oranla açılır` : y.ne);
    const ek = (y) => (y.id === 'hizmet' && he.var && he.farkli.length ? `<button type="button" class="te-fk" data-fark>${he.farkli.length} lokasyon TÜFE'den farklı değişti, gör</button>` : y.id === 'skb' && sk.var && sk.farkli.length ? `<button type="button" class="te-fk" data-skb>${sk.farkli.length} şirket TÜFE'den farklı değişti, gör</button>` : '');
    const liste = YERLER.filter((y) => !(app.salt && y.id === 'yeni'));
    const oge = (y) => { const v = deger(y); return `<li><button type="button" class="te-yer" data-yer="${y.id}"><span><b>${u.esc(y.ad)}</b><small>${u.esc(ne(y))}</small></span><span class="te-yo">${v && ok(v.d) ? `<b>${yz(v.d)}</b><small>${u.esc(u.ayKisa(v.k))}</small>` : '<b>girilmedi</b>'}</span><i aria-hidden="true">›</i></button>${ek(y)}</li>`; };
    const k = u.el(`<section class="te-kart yer" aria-label="TÜFE nerede kullanılıyor"><header><div class="te-ad"><h3>TÜFE nerede kullanılıyor</h3><span>tıklayınca o sayfadaki yerine gider</span></div><span class="te-pay"></span></header>
      <div class="te-yer-ic"><table class="tufe-tablo te-hesap"><thead><tr><th>Hesap ayı</th><th class="sol">Kullanılan TÜFE</th><th>Çarpan</th></tr></thead><tbody>${hl.map((x) => `<tr class="${x.a === ay ? 'secili' : ''}${x.d === null ? ' yok' : ''}" data-hesap="${x.a}"><th>${u.esc(u.ayAd(x.a))}</th><td class="sol">${u.esc(u.ayAd(x.k))} <b>${yz(x.oz)}</b></td><td>${x.d === null ? '<small>işlenmedi</small>' : car(x.oz)}</td></tr>`).join('')}</tbody></table>
      <div class="te-yerler"><h4>${u.esc(u.ayAd(ay))} hesabında kullanılıyor</h4><ul>${liste.filter((y) => !y.guncel).map(oge).join('')}</ul><h4>Son açıklanan TÜFE'yi gösteriyor</h4><ul>${liste.filter((y) => y.guncel).map(oge).join('')}</ul></div></div></section>`);
    k.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if ('fark' in b.dataset) { ayrinti('hizmet', ay); return; }
      if ('skb' in b.dataset) { ayrinti('skb', ay); return; }
      const y = YERLER.find((x) => x.id === b.dataset.yer); if (!y) return;
      if (y.id === 'yeni') { app.yeniAy(); return; }
      if (y.once) y.once();
      if (y.filtre) app.durum[y.sayfa === 'kayit' ? 'icmal' : y.sayfa] = Object.assign(app.durum[y.sayfa === 'kayit' ? 'icmal' : y.sayfa] || {}, y.filtre);
      app.git(y.sayfa); E.goster(y.sayfa, y.sec);
    });
    const bolum = () => ({ kolonlar: [{ ad: 'Yer' }, { ad: 'Ne için', sol: true }, { ad: 'TÜFE ayı', sol: true }, { ad: 'Oran' }], satirlar: liste.map((y) => { const v = deger(y); return { tip: '', h: [{ y: y.ad, kalin: true }, ne(y), v ? u.ayAd(v.k) : '–', v ? yz(v.d) : '–'] }; }) });
    k.querySelector('.te-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE nerede kullanılıyor', vurgu: u.ayAd(ay), alt: `bir ayın TÜFE'si ${g} ay sonraki hesapta kullanılır`, bolumler: [bolum()], not: '', dosya: `tufe-yerler-${ay}` })));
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
      const app = GT.app, bas = app.baslik(kap, 'TÜFE ve Yİ-ÜFE', `Bir ayın TÜFE'si ${E.gecikme()} ay sonraki hesapta kullanılır: ${u.ayAd(ay)} için ${u.ayAd(GT.h.tufeKaynakAy(ay))}`, []);
      const a = alanlar(ay), y = yerKart(ay, a.bek), g = u.el('<div class="te-govde"></div>');
      g.append(a.k, y.k);
      kap.append(serit(), g);
      hizala(a.k);
      let gen = 0;
      const boyut = new ResizeObserver(() => { if (!a.k.isConnected) { boyut.disconnect(); return; } if (Math.abs(a.k.clientWidth - gen) > 1) { gen = a.k.clientWidth; hizala(a.k); } });
      boyut.observe(a.k);
      bas.querySelector('.araclar').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE ve Yİ-ÜFE', vurgu: u.ayAd(ay), alt: 'TÜİK endeksleri', birimler: null,
        bolumler: [Object.assign(a.bolum('tufe'), { baslik: 'TÜFE · tüketici fiyatları' }), Object.assign(a.bolum('ufe'), { baslik: 'Yİ-ÜFE · yurt içi üretici fiyatları' }), Object.assign(y.bolum(), { baslik: 'TÜFE nerede kullanılıyor' })], not: a.not('tufe'), dosya: `tufe-ufe-${ay}` }), 'Sayfayı paylaş'));
    },
  };
})();
