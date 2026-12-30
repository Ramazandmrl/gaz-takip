/* TÜFE / Yİ-ÜFE sayfası. v45: bütün yıllar, iki baz yılı, denetim. v46: sade, iki ayrı alan + Güncelle (js/endeks-cek.js).
   v47 (kullanıcı istedi):
   - Üstte iki sekme: liste ve Karşılaştır (js/tufe-karsi.js). Liste 1994'ten bugüne ay ay aşağı uzar; yıl satırlarını ya da ayları
     kapatan düğmeler tablonun üstündedir, satırda aç / kapat yoktur.
   - Kilit iki kademelidir: en üstteki kilit açılınca her ayın yanında bir kilit belirir; o ayın kilidi açılınca yalnız o satır yazılır olur.
     Kapanmış (kilitli) bir ayın hesabını değiştirecek kayıtta ayrıca onay sorulur (E.islet). Resmî değer her zaman geri gelebilir.
   - "SKB" etiketi iki ay önceki TÜFE'de (SKB değerlemesi), "GB" etiketi cari ayın TÜFE'sinde (güvence bedeli değerlemesi).
   - Excel'den yükle ve Excel şablonu: js/tufe-excel.js.
   v48: SKB ve GB aynı renkte küçük simge; tablolar sıkılaştı.
   v54 (kullanıcı istedi):
   - Üst kısım tek sıra: başlık, sekmeler, Excel, paylaş ve sağ uçta iki küçük kilit (Sayfa / Program). Ne işe yaradıkları üzerlerine gelince yazar;
     geçmiş ayların uzun "kilitli" şeridi bu sayfada çizilmez (kilitSimge), yerini Program kilidi alır.
   - Listede önce yıl, sonra ay. Yılın adına tıklanınca yalnız o yıl açılır / kapanır (iki listede birden); sayfa yeniden çizilmez, bakılan yıl yerinde kalır.
   - Satırın üzerine gelince aynı ay iki listede de renklenir. Tıklayınca seçilir (Ctrl: ekle / çıkar, Shift: aralık, ok tuşları); Ctrl+C, Kopyala
     ya da sürükleme başlıklarıyla birlikte verir, rakamlar Excel'e sayı olarak gider.
   - "SKB için endeks / GB için endeks" sütunları kalktı. Aynı bilgi simgede ("Kas 26 SKB") ve sağdaki bölümde.
   v56 (kullanıcı istedi): yıl seçilince iki listede yalnız o yıl kalır, ✕ ya da "Bütün yıllar" hepsini geri getirir. Sağdaki bölümün
   kendi kaydırması yoktur; fare sayfanın neresinde olursa olsun sayfa kayar, uzun bölüm de onunla iner çıkar (yapistir). Karşılaştır yenilendi.
   v58 (kullanıcı istedi): birden fazla yıl seçilir (o.yl, boşsa bütün yıllar), listelerin üstünde "İkisini paylaş" vardır, sağdaki bölüm az yazılı
   dört kutudur (SKB, GB, LNG/CNG, ay ay) ve ayrıntısı kutuya tıklayınca pencerede açılır (yerKart).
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
  /** Listede hangi ayın TÜFE'sinin nerede kullanıldığı: "Kas 26 SKB" = Kasım 2026 SKB'si bu satırla hesaplanır */
  const CIP = {
    skb: (ay) => `<b class="te-cip skb" title="${u.esc(u.ayAd(ay))} SKB'si (sistem kullanım bedeli) bu ayın TÜFE'si ile hesaplanır. LNG/CNG hizmet bedeli de öyle."><i>${u.esc(u.ayKisa(ay))} </i>SKB</b>`,
    gb: (ay) => `<b class="te-cip gb" title="${u.esc(u.ayAd(ay))} GB'si (güvence bedeli) bu ayın TÜFE'si ile hesaplanır."><i>${u.esc(u.ayKisa(ay))} </i>GB</b>`,
  };
  /** Ay kilidi ve sağ üstteki iki kilit: kilitli kırmızı, açık yeşil (js/ikon.js) */
  const KILIT = (acik) => GT.ikon(acik ? 'kilit-acik' : 'kilit');
  const ASMA = (acik) => GT.ikon(acik ? 'kilit-acik' : 'kilit', 'te-asma');
  const O = () => { const d = (GT.app.durum.tufe = GT.app.durum.tufe || {}); for (const k of ['acik', 'taslak', 'kapali']) if (!d[k]) d[k] = {}; if (!d.sec) d.sec = { l: {}, son: null, uc: null }; if (!d.yl) d.yl = []; return d; };

  // ---------------------------------------------------------------------
  //  Seçilen satırları panoya / sürüklemeye verir (Ctrl+C sayfanın her yerinde çalışır)
  // ---------------------------------------------------------------------
  let secimVeri = null; // { kok, veri() } : ekrandaki listenin seçimi
  const kopyaYazi = (v) => `${v.ozet} başlıklarıyla kopyalandı. Excel'de bir hücreye tıklayıp Ctrl+V ile yapıştırın.`;
  document.addEventListener('copy', (e) => {
    if (!secimVeri || !secimVeri.kok.isConnected || GT.app.sayfa !== 'tufe' || document.querySelector('.modal')) return;
    const a = document.activeElement;
    if ((a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) || String(window.getSelection())) return; // yazı kopyalanıyor
    const v = secimVeri.veri(); if (!v || !e.clipboardData) return;
    e.clipboardData.setData('text/html', v.html); e.clipboardData.setData('text/plain', v.metin); e.preventDefault();
    u.toast(kopyaYazi(v), 'ok');
  });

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
      alt = salt ? 'Programa henüz işlenmedi (bilgisayardan güncellenir).' : `Programda henüz yok. ${GT.app.izleme() ? 'Önce “Ayarlar’dan gir” düğmesine, sonra ' : GT.app.anaKilitli() ? 'Önce sağ üstteki kilidi açın, sonra ' : ''}Güncelle'ye basın: rakam çekilir ve TÜFE'nin kullanıldığı her yere işlenir.`;
    } else { tip = 'tamam'; bas = `TÜFE güncel: ${s ? `${u.ayAd(s)} ${yz(sd)}` : '–'}`; alt = u.esc(sira); }
    const k = u.el(`<section class="te-serit ${tip}" aria-live="polite"><i class="te-ik" aria-hidden="true">${tip === 'tamam' ? '✓' : '!'}</i><div class="te-ser-y"><b>${u.esc(bas)}</b><span>${alt}</span></div>
      ${salt ? '' : `<button type="button" class="te-guncelle"${GT.app.girisOz()}>${IKON}<span>Güncelle</span></button>`}</section>`);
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
    if (o.suren || !app.anaKontrol()) return;
    o.suren = {}; o.sonuc = null; calisiyor(k);
    let r;
    try {
      r = await E.guncelle((id, d) => { o.suren[id] = d; const x = document.querySelector(`.te-ilerle [data-k="${id}"]`); if (x) x.className = d; });
      if (r.olagandisi && (await u.onay(`${u.ayAd(r.olagandisi.ay)} TÜFE değişimi ${yz(r.olagandisi.oran)} olarak okundu. Doğru mu?`, { baslik: 'Alışılmadık oran', evet: 'Evet, kaydet' }))) {
        E.yaz(r.olagandisi.ay, r.olagandisi.m); GT.store.anaDegisti();
        r.islenen.push({ ay: r.olagandisi.ay, ek: u.ayKaydir(r.olagandisi.ay, E.gecikme()), oran: r.olagandisi.oran, nereden: ['TCMB'] }); r.olagandisi = null;
      }
    } catch (e) { r = null; } finally { o.suren = null; }
    o.sonuc = r ? sonucYaz(r) : { tip: 'bekler', bas: 'Güncellenemedi', alt: 'Beklenmeyen bir sorun oldu; rakamı elle de yazabilirsiniz: sağ üstteki Sayfa kilidini, sonra ayın yanındaki kilidi açın.' };
    o.sonuc.son = E.sonGirilen();
    if (r && r.islenen.length) { for (const x of r.islenen) { delete o.acik['tufe|' + x.ay]; delete o.taslak['tufe|' + x.ay]; } u.toast(`✓ ${r.islenen.map((x) => `${u.ayAd(x.ay)} TÜFE ${yz(x.oran)}`).join(', ')} programa işlendi`, 'ok'); }
    if (app.sayfa === 'tufe') { app.ciz(); const d = document.querySelector('.te-guncelle'); if (d) d.focus({ preventScroll: true }); if (r && r.islenen.length) parlat(r); }
  }
  /** Güncellemeden sonra değişen satırlar kısa süre vurgulanır */
  function parlat(r) {
    const l = r.islenen.map((x) => `tr[data-satir="${x.ay}"], .te-ku[data-kay="${x.ay}"]`);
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
    if (r.cevrimdisi) return { tip: 'bekler', bas: 'İnternetten okunamadı', alt: `Bağlantıyı kontrol edip yeniden deneyin ya da sağ üstteki Sayfa kilidini, sonra ayın yanındaki kilidi açıp rakamı elle yazın. <a href="${KAYNAK.tcmb}" target="_blank" rel="noopener">TCMB ↗</a> <a href="${KAYNAK.tuik}" target="_blank" rel="noopener">TÜİK ↗</a>` };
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

  /** Yarım kalan satırı denetler ve kaydeder → kaydedildiyse (ya da değişiklik yoksa) true. Sayfa açık olmasa da çalışır (ana kilit, Çıkış) */
  async function satirKaydet(k) {
    const o = O(), [seri, a] = k.split('|'), T = seri === 'tufe', kutu = `input[data-seri="${seri}"][data-ay="${a}"]`, kapat = () => { delete o.acik[k]; delete o.taslak[k]; };
    const bk = T && (a > (E.sonGirilen() || '') || E.bekleyen(GT.h.tufeKaynakAy(GT.app.sonAy())).includes(a)), m = o.taslak[k] || (bk ? E.hazir(a) : null);
    if (document.querySelector(`#icerik ${kutu}.hatali`)) { u.toast('Kırmızı kutudaki değer sayı değil', 'hata'); return false; }
    if (!m && !bk) { kapat(); return true; }
    if (bk && a !== E.bekleyen()[0]) { u.toast(`Önce ${u.ayAd(E.bekleyen()[0])} girilmeli: aylık değişim bir önceki aya göre hesaplanır`, 'uyari'); return false; }
    const d = m ? E.oranOf(m, a, seri) : null;
    if (!m || !ok(m.e03) || (!ok(d) && E.onceki(a, seri) !== null)) { u.toast(`${u.ayAd(a)} için aylık oranı ya da endeksi yazın`, 'hata'); const x = document.querySelector('#icerik ' + kutu); if (x) x.focus(); return false; }
    if (ok(d) && Math.abs(d) > (a < '2003-01' ? 0.3 : 0.15) && !(await u.onay(`${u.ayAd(a)} ${AD[seri]} değişimi ${yz(d)} olarak kaydedilecek. Doğru mu?`, { baslik: 'Alışılmadık oran', evet: 'Evet, kaydet' }))) return false;
    if (!(await E.islet(() => E.duzelt(seri, a, m)))) return false;
    kapat(); o.sonuc = null;
    const ek = T ? E.etki(a) : null;
    u.toast(`🔒 ${u.ayAd(a)} ${AD[seri]} ${yz(E.aylik(seri, a))} kaydedildi${ek ? `; ${u.ayAd(ek)} hesabında kullanılır` : ''}`, 'ok');
    return true;
  }
  /** Kilidi açık ve değiştirilmiş ama kaydedilmemiş satırlar, eskiden yeniye ('tufe|2026-11') */
  const yarimSatirlar = () => { const o = O(); return Object.keys(o.taslak).filter((k) => o.acik[k]).sort((p, q) => p.split('|')[1].localeCompare(q.split('|')[1])); };
  GT.tufeTaslak = { // v60: js/kilit.js kullanır
    liste: () => yarimSatirlar().map((k) => {
      const [seri, a] = k.split('|');
      return {
        ad: `TÜFE sayfası · ${u.ayAd(a)} ${AD[seri]}`,
        kaydet: async () => { const r = await satirKaydet(k); if (!r && GT.app.sayfa !== 'tufe') GT.app.git('tufe', { sekme: 'liste' }); return r; },
        geriAl: () => { const o = O(); delete o.acik[k]; delete o.taslak[k]; return true; },
      };
    }),
    kilitle() { const o = O(); o.kilit = false; o.acik = {}; o.taslak = {}; },
  };

  function alanlar(ay) {
    const app = GT.app, H = GT.h, o = O(), salt = !!app.salt, duz = !salt && !!o.kilit && !app.anaKilitli();
    const ka = H.tufeKaynakAy(ay), bek = E.bekleyen(H.tufeKaynakAy(app.sonAy())), sonK = E.sonGirilen() || '';
    const bekler = (a) => a > sonK || bek.includes(a); // programa henüz girilmemiş TÜFE ayı
    const acikMi = (seri, a) => duz && !!o.acik[`${seri}|${a}`];
    const aylar = []; for (let a = [E.son, sonK, bek[bek.length - 1], ay].sort().pop(); a >= '1994-01'; a = u.ayKaydir(a, -1)) aylar.push(a);
    const yillar = Array.from(new Set(aylar.map((a) => a.slice(0, 4)))), gosterilen = () => (o.yl.length ? o.yl : yillar), ayYok = () => gosterilen().every((y) => o.kapali[y]);
    o.yl = yillar.filter((y) => o.yl.includes(y)); // seçili yıllar, en yeni önce; boşsa bütün yıllar
    if (o.yilGiz && yillar.some((y) => o.kapali[y])) o.yilGiz = false; // ayları kapalı yılın satırı hep görünür, yoksa yeniden açılamaz
    const disarda = (y) => o.yl.length > 0 && !o.yl.includes(y), ayGizli = (y) => disarda(y) || !!o.kapali[y], yilGizli = (y) => disarda(y) || (o.yl.length !== 1 && !!o.yilGiz);
    const kok = u.el('<div class="te-alanlar"></div>');
    const simdiki = (seri, a) => { const k = seri === 'tufe' ? H.tufeKayit(a) : null; return { e03: seri === 'tufe' && bekler(a) ? null : E.deger(seri, a), yz: k && ok(k.degisim) ? k.degisim : null }; };
    const girisi = (seri, a) => o.taslak[`${seri}|${a}`] || (seri === 'tufe' && bekler(a) && E.hazir(a)) || simdiki(seri, a);

    const kutu = (seri, a, alan, v, ad) => `<td class="gr"><input class="gi tf-gi" type="text" inputmode="decimal" autocomplete="off" data-seri="${seri}" data-ay="${a}" data-alan="${alan}" value="${ok(v) ? u.fmt(v, 2) : ''}" aria-label="${u.esc(`${u.ayAd(a)} ${AD[seri]} ${ad}`)}"></td>`;
    const hc = (v, f, s = '', c = '') => `<td class="${s}"${c ? ` data-c="${c}"` : ''}>${ok(v) ? f(v) : bos}</td>`;
    /** Satırın ilk iki hücresi: yıl, sonra ay (yanında kilit, "Kas 26 SKB" simgesi ve uyarı) */
    function ayBas(seri, a, ek = '') {
      const ac = acikMi(seri, a), ad = u.ayAd(a), r = E.elleMi(seri, a);
      const kl = duz ? `<button type="button" class="te-rk${ac ? ' acik' : ''}" data-kilit="${seri}|${a}" aria-pressed="${ac}" aria-label="${u.esc(`${ad} ${AD[seri]}: ${ac ? 'açık, kilitle' : 'kilitli, aç'}`)}" title="${ac ? 'Açık. Kaydedip kilitlemek için tıklayın' : `Kilitli. ${u.esc(ad)} ${AD[seri]} rakamını değiştirmek için açın`}">${KILIT(ac, 15)}</button>` : '';
      return `<th class="te-y" scope="row" data-ad="${u.esc(ad)}">${a.slice(0, 4)}</th><td class="te-m"><span class="te-ayh">${kl}<span>${u.AYLAR[+a.slice(5) - 1]}</span>${seri === 'tufe' ? (a === ka ? CIP.skb(ay) : '') + (a === ay ? CIP.gb(ay) : '') : ''}${r !== null ? `<i class="te-elle" title="Elle değiştirildi. TÜİK'in rakamı: ${en(r)}" aria-label="elle değiştirildi">✎</i>` : ''}${ek}</span></td>`;
    }
    /** Ekranda (ve kopyada) görünen rakamlar; programa girilmemiş ama açıklanmış ay hazır değeriyle */
    const gorunen = (seri, a) => bilgi(seri, a, seri === 'tufe' && bekler(a) ? E.hazir(a) || { e03: null, yz: null } : null);
    function satir(seri, a) {
      const T = seri === 'tufe', ac = acikMi(seri, a), bk = T ? bekler(a) : !ok(E.ufe(a)), yeni = bekler(a) || (a > E.son && bk);
      const b = ac ? bilgi(seri, a, girisi(seri, a)) : gorunen(seri, a), var1 = ok(b.e03);
      const s = [T && a === ka ? 'secili' : '', T && a === ay ? 'cari' : '', ac ? 'te-acik' : '', yeni ? 'te-yeni' : '', a.slice(5) === '12' ? 'te-yb' : ''].filter(Boolean).join(' ');
      const et = `${T ? 'data-satir' : 'data-usatir'}="${a}" data-y="${a.slice(0, 4)}" data-a="${a}"${var1 && !ac ? ` data-k="${seri}|${a}"${salt ? '' : ' draggable="true"'}` : ''}${ayGizli(a.slice(0, 4)) ? ' hidden' : ''}`;
      if (!ac && bk && !var1) {
        const g = E.aciklama(a), t = E.aciklandi(a) ? (salt ? 'açıklandı, girilmedi' : 'açıklandı; Güncelle\'ye basın') : `${g.getDate()} ${u.AYLAR[g.getMonth()]} ${u.gunAd(g)} açıklanacak`;
        return `<tr class="${s}" ${et}>${ayBas(seri, a)}<td class="te-bk" colspan="${T ? 4 : 3}">${t}</td></tr>`;
      }
      const ro = E.resmiOran(a), fark = T && !bk && !ac && ro !== null && H.tufeDegisim(a) !== null && u.yuvarla(b.d, 4) !== ro ? `<b class="te-fark" title="TCMB'de ${yz(ro)}">⚠ TCMB ${yz(ro)}</b>` : '';
      const ilk = E.onceki(a, seri) === null; // serinin ilk ayında aylık değişim yoktur
      return `<tr class="${s}" ${et}>${ayBas(seri, a, fark)}${ac && !ilk ? kutu(seri, a, 'yz', ok(b.d) ? b.d * 100 : null, 'aylık değişim, yüzde') : hc(b.d, yz, 'te-o')}${hc(b.yil, yz, '', 'yil')}${T ? (ac && a >= '2005-01' ? kutu(seri, a, 'e25', b.e25, 'endeksi, 2025=100') : hc(b.e25, en)) : ''}${ac ? kutu(seri, a, 'e03', b.e03, T && a >= '2003-01' ? 'endeksi, 2003=100' : 'endeksi') : hc(b.e03, en)}</tr>`;
    }
    /** Açık satırın altındaki satır: ne olacağı ve düğmeler. Öbür endekste boş durur, satırlar aynı hizada kalır */
    function altSatir(seri, a) {
      const kol = seri === 'tufe' ? 6 : 5, ac = acikMi(seri, a), y = `data-y="${a.slice(0, 4)}"${ayGizli(a.slice(0, 4)) ? ' hidden' : ''}`;
      if (!ac && !acikMi(seri === 'tufe' ? 'ufe' : 'tufe', a)) return '';
      if (!ac) return `<tr class="te-alt te-bosalt" ${y}><td colspan="${kol}"></td></tr>`;
      const k = `${seri}|${a}`, r = E.elleMi(seri, a);
      return `<tr class="te-alt te-acik" data-alt="${k}" ${y}><td colspan="${kol}"><div><span class="tf-mesaj">${mesaj(seri, a, o.taslak[k] || (seri === 'tufe' && bekler(a) ? E.hazir(a) : null))}</span><span class="te-dg"><button type="button" class="te-kaydet" data-kaydet="${k}">✓ Kaydet</button><button type="button" class="te-sil" data-vazgec="${k}">Vazgeç</button>${r !== null ? `<button type="button" class="te-sil" data-resmi="${k}" title="TÜİK'in rakamı: ${en(r)}">TÜİK'in rakamına dön</button>` : ''}${seri === 'tufe' && a === sonK ? `<button type="button" class="te-sil" data-sil="${a}">Bu ayı sil</button>` : ''}</span></div></td></tr>`;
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
    /** Yılın özeti: aralık (ya da yılın son) ayının endeksi ve yıllık oranı; süren yılda yılbaşından beri artış */
    function yilOzet(seri, y) {
      const T = seri === 'tufe', s = aylar.filter((a) => a.slice(0, 4) === y && ok(E.deger(seri, a)) && !(T && bekler(a) && !E.hazir(a)))[0];
      if (!s) return null;
      const n = u.ayFark(`${+y - 1}-12`, s);
      return { s, n, b: bilgi(seri, s), yari: s.slice(5) !== '12' ? E.degisim(seri, s, n) : null };
    }
    function yilSatiri(seri, y) {
      const T = seri === 'tufe', z = yilOzet(seri, y), ac = !o.kapali[y];
      const bas = `<th class="te-y" scope="row" colspan="2"><button type="button" class="te-yac" data-yilac="${y}" aria-expanded="${ac}" title="${y} yılının aylarını ${ac ? 'kapat' : 'aç'}"><i aria-hidden="true"></i>${y}</button>${z && z.yari !== null ? `<small>ilk ${z.n} ay</small>` : T && y < '2003' ? '<small>1994=100</small>' : ''}</th>`;
      const et = `class="yil" data-yil="${y}" data-y="${y}" data-a="${y}"${yilGizli(y) ? ' hidden' : ''}`;
      if (!z) return `<tr ${et}>${bas}<td colspan="${T ? 4 : 3}"></td></tr>`;
      return `<tr ${et} data-k="${seri}|${y}"${salt ? '' : ' draggable="true"'}>${bas}<td${z.yari !== null ? ` title="${y} yılının ilk ${z.n} ayındaki toplam artış"` : ''}>${z.yari !== null ? yz(z.yari) : ''}</td>${hc(z.b.yil, yz, 'te-o')}${T ? hc(z.b.e25, en) : ''}${hc(z.b.e03, en)}</tr>`;
    }
    const govde = (seri) => yillar.map((y) => yilSatiri(seri, y) + aylar.filter((a) => a.slice(0, 4) === y).map((a) => satir(seri, a) + altSatir(seri, a)).join('')).join('');
    const kart = (seri, alt, bas, not) => { const t = E.sonAy(seri); return u.el(`<section class="te-kart liste ${seri}" aria-label="${AD[seri]}"><header><div class="te-ad"><h3>${AD[seri]}</h3><span>${alt}</span></div>
        <dl><div><dt>${u.esc(u.ayKisa(t))} aylık</dt><dd>${yz(E.aylik(seri, t))}</dd></div><div><dt>yıllık</dt><dd>${yz(E.yillik(seri, t))}</dd></div></dl><span class="te-pay"></span></header>
        <div class="tablo-kap"${salt ? '' : ` tabindex="0" data-liste="${seri}" aria-label="${AD[seri]} listesi. Ok tuşlarıyla ay seçilir, Ctrl C ile kopyalanır."`}><table class="tufe-tablo te-tablo${duz ? ' duzen' : ''}"><thead><tr><th class="te-y">Yıl</th><th class="te-m">Ay</th>${bas}</tr></thead><tbody>${govde(seri)}</tbody></table></div><p class="te-not">${not}</p></section>`); };
    const kT = kart('tufe', 'Tüketici fiyatları', '<th>Aylık</th><th>Yıllık</th><th>Endeks<small><i>yeni, </i>2025=100</small></th><th>Endeks<small><i>ilk, </i>2003=100</small></th>',
      'Yıl satırı yılın son ayını gösterir. TÜİK, Ocak 2026\'da endeksi yeniden 100\'den başlattı: iki endeks de sürdürülür, aylık ve yıllık oran ikisinde aynıdır. 2002 ve öncesi 1994=100 endeksidir.');
    const kU = kart('ufe', 'Üretici fiyatları', '<th>Aylık</th><th>Yıllık</th><th>Endeks<small>2003=100</small></th>', 'Yurt içi üretici fiyat endeksi. Bilgi içindir, hesaba girmez. 2005 ve öncesi TÜİK\'in geriye doğru hesapladığı seridir.');

    // tabloların üstündeki tek satır: yıl seçimi, yılları / ayları aç-kapat, satır seçimi ve kopyalama (dar ekranda ayrıca TÜFE | Yİ-ÜFE seçimi)
    const g = o.seri === 'ufe' ? 'ufe' : 'tufe';
    const cubuk = u.el(`<div class="te-cubuk"><span class="te-sec" role="group" aria-label="Gösterilen endeks">${['tufe', 'ufe'].map((x) => `<button type="button" class="${x}" data-seri="${x}" aria-pressed="${x === g}">${AD[x]}</button>`).join('')}</span>
      <span class="te-yilsec"><button type="button" class="te-sc te-ya" data-yilpen aria-haspopup="dialog" aria-expanded="false" title="Gösterilecek yılları seçin"><span></span><i aria-hidden="true">▾</i></button><button type="button" class="te-kapa" data-yilhepsi title="Bütün yılları göster" aria-label="Bütün yılları göster">✕</button>
        <div class="te-yp" role="dialog" aria-label="Yıl seçimi" hidden><p><b>Yıl seçin</b> birden fazla olabilir</p><div class="te-yp-h">${[[0, 'Bütün yıllar'], [2, 'Son 2 yıl'], [3, 'Son 3 yıl'], [5, 'Son 5 yıl'], [10, 'Son 10 yıl']].map(([n, ad]) => `<button type="button" class="te-yc" data-yson="${n}">${ad}</button>`).join('')}</div><div class="te-yp-y">${yillar.map((y) => `<button type="button" class="te-yc" data-yy="${y}">${y}</button>`).join('')}</div></div></span>
      <button type="button" class="te-gz" data-gizle="yil"><i aria-hidden="true"></i><span></span></button><button type="button" class="te-gz" data-gizle="ay"><i aria-hidden="true"></i><span></span></button>
      ${salt ? '' : '<span class="te-secb" aria-live="polite"></span><span class="te-iki-pay"></span>'}</div>`);
    kok.dataset.seri = g; kok.append(cubuk, kT, kU);

    // --- yılları / ayları aç-kapat: satırlar yerinde gizlenir, sayfa yeniden çizilmez ---
    function cubukYaz() {
      for (const [k, kapali, ad] of [['yil', !!o.yilGiz, 'Yılları'], ['ay', ayYok(), 'Ayları']]) {
        const b = cubuk.querySelector(`[data-gizle="${k}"]`);
        b.setAttribute('aria-pressed', kapali); b.querySelector('i').textContent = kapali ? '+' : '−'; b.querySelector('span').textContent = `${ad} ${kapali ? 'aç' : 'kapat'}`;
        b.hidden = o.yl.length === 1; // tek yıl gösterilirken anlamı yok
        b.title = k === 'yil' ? (kapali ? 'Yıl özet satırlarını gösterir' : 'Yıl özet satırlarını gizler, yalnız aylar kalır') : kapali ? 'Bütün yılların aylarını açar' : 'Yalnız yıllar kalır. Tek bir yılı açmak için yılın adına tıklayın';
      }
      const s = cubuk.querySelector('.te-yilsec'), n = o.yl.length; s.classList.toggle('dolu', n > 0); s.querySelector('.te-ya span').textContent = yilYazi(); s.querySelector('.te-ya').dataset.yillar = o.yl.join(); s.querySelector('[data-yilhepsi]').hidden = !n;
      s.querySelectorAll('[data-yy]').forEach((b) => b.setAttribute('aria-pressed', o.yl.includes(b.dataset.yy)));
      s.querySelectorAll('[data-yson]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.yson === (n && o.yl.every((y, i) => y === yillar[i]) ? n : n ? -1 : 0)));
    }
    /** Yıl düğmesinin yazısı: "2026, 2025"; daha çoksa "2022–2026" ya da "5 yıl" */
    function yilYazi() {
      const l = o.yl, n = l.length; if (!n) return salt ? 'Her yıl' : 'Bütün yıllar';
      if (n <= (salt ? 1 : 3)) return l.join(', ');
      return !salt && +l[0] - +l[n - 1] === n - 1 ? `${l[n - 1]}–${l[0]}` : `${n} yıl`;
    }
    function uygula() {
      kok.querySelectorAll('tbody tr[data-y]').forEach((r) => { r.hidden = r.dataset.yil ? yilGizli(r.dataset.y) : ayGizli(r.dataset.y); });
      kok.querySelectorAll('.te-yac').forEach((b) => { const ac = !o.kapali[b.dataset.yilac]; b.setAttribute('aria-expanded', ac); b.title = `${b.dataset.yilac} yılının aylarını ${ac ? 'kapat' : 'aç'}`; });
      cubukYaz(); secGoster(); hizala(kok);
    }
    const gorunenKart = () => (kT.offsetParent ? kT : kU);
    /** degis() durumu değiştirir; bakılan yıl (ya da tıklanan yıl) ekranda aynı yerde kalır */
    function gorunum(degis, yil) {
      const t = gorunenKart(), l = [...t.querySelectorAll('tbody tr')], ust = t.querySelector('thead th').getBoundingClientRect().bottom;
      const bk = yil ? null : l.find((r) => !r.hidden && r.getBoundingClientRect().bottom > ust + 4), y = yil || (bk && bk.dataset.y);
      const yer = () => { const r = l.find((x) => !x.hidden && x.dataset.y === y); return r ? r.getBoundingClientRect().top : null; };
      const once = yer(); degis(); uygula();
      const sonra = yer(); if (once !== null && sonra !== null) window.scrollBy(0, sonra - Math.max(once, ust));
    }
    function gizle(ne) {
      gorunum(() => {
        if (ne === 'yil') { o.yilGiz = !o.yilGiz; if (o.yilGiz) o.kapali = {}; } else { const ac = ayYok(); for (const y of gosterilen()) { if (ac) delete o.kapali[y]; else o.kapali[y] = true; } if (!ac) o.yilGiz = false; }
      });
    }
    /** Yalnız bu yıllar; [] bütün yılları geri getirir (bakılan yıl ekranda yerinde kalır). Seçim sürerken ayların aç / kapa durumu ayrı tutulur:
        ayları kapalı bir yıl seçilince açılır, seçim bitince eski hâline döner */
    function yilSec(l) {
      const e = o.yl; l = yillar.filter((y) => l.includes(y)); if (l.length === yillar.length) l = [];
      if (l.join() === e.join()) return;
      if (!l.length) { gorunum(() => { o.yl = []; o.kapali = o.kapOnce || {}; o.kapOnce = null; if (Object.keys(o.kapali).length) o.yilGiz = false; }, e[0]); return; }
      const kapat1 = e.length > 1 && ayYok(); if (!e.length) { o.kapOnce = o.kapali; o.kapali = {}; }
      for (const y of Object.keys(o.kapali)) if (!l.includes(y)) delete o.kapali[y];
      if (kapat1) for (const y of l) if (!e.includes(y)) o.kapali[y] = true;
      o.yl = l; uygula();
      const f = kok.getBoundingClientRect().top - parseFloat(getComputedStyle(cubuk).top); if (f < 0) window.scrollBy(0, f);
    }
    /** Yıl penceresi: düğmenin altında açılır, yıllara tıkladıkça listeler değişir; dışına tıklayınca ya da Esc ile kapanır */
    const yp = cubuk.querySelector('.te-yp'), yd = cubuk.querySelector('[data-yilpen]');
    const disari = (e) => { if (!yp.isConnected) document.removeEventListener('pointerdown', disari, true); else if (!e.target.closest('.te-yilsec')) yilPen(false); };
    function yilPen(ac) {
      if (ac === !yp.hidden) return; yp.hidden = !ac; yd.setAttribute('aria-expanded', ac);
      document[ac ? 'addEventListener' : 'removeEventListener']('pointerdown', disari, true);
    }
    cubuk.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !yp.hidden) { e.stopPropagation(); yilPen(false); yd.focus({ preventScroll: true }); } });
    const yilAc = (y, ac) => gorunum(() => { if (ac === undefined ? o.kapali[y] : ac) delete o.kapali[y]; else o.kapali[y] = true; }, y);

    // --- satır seçme, kopyalama, sürükleme ---
    const S = o.sec, seriOf = (k) => k.split('|')[0], satirlari = (seri) => [...kok.querySelectorAll(`.te-kart.${seri} tr[data-k]`)].filter((x) => !x.hidden);
    function secGoster() {
      kok.querySelectorAll('tr.te-secim').forEach((x) => { x.classList.remove('te-secim'); x.removeAttribute('aria-selected'); });
      for (const k of Object.keys(S.l)) { const tr = kok.querySelector(`tr[data-k="${k}"]`); if (!tr || tr.hidden) delete S.l[k]; else { tr.classList.add('te-secim'); tr.setAttribute('aria-selected', 'true'); } }
      const b = cubuk.querySelector('.te-secb'); if (!b) return;
      const n = Object.keys(S.l).length;
      b.classList.toggle('dolu', n > 0);
      b.innerHTML = n ? `<b>${secOzet()} seçildi</b><button type="button" class="te-kop" data-kopyala>Kopyala</button><button type="button" class="te-kapa" data-secsil title="Seçimi kaldır (Esc)" aria-label="Seçimi kaldır">✕</button><span class="te-ipucu">Ctrl+C ya da Excel'e sürükleyin</span>`
        : `<span class="te-ipucu">${duz ? 'Değiştirmek istediğiniz ayın yanındaki kilidi açın' : 'Kopyalamak için aya tıklayın (Ctrl: birden fazla)'}</span>`;
    }
    function secOzet() {
      const l = Object.keys(S.l), p = ['tufe', 'ufe'].map((seri) => { const x = l.filter((k) => seriOf(k) === seri), y = x.filter((k) => k.length < 10).length, a = x.length - y; return x.length ? `${AD[seri]} ${[a ? `${a} ay` : '', y ? `${y} yıl` : ''].filter(Boolean).join(', ')}` : ''; });
      return p.filter(Boolean).join(' + ');
    }
    /** Excel'deki gibi: tık tek satır, Ctrl ekler / çıkarır, Shift aralık */
    function sec(k, ctrl, shift) {
      if (shift && S.son && seriOf(S.son) === seriOf(k)) {
        const l = satirlari(seriOf(k)).map((x) => x.dataset.k), i = l.indexOf(S.son), j = l.indexOf(k);
        if (!ctrl) S.l = {};
        if (i >= 0) for (const x of l.slice(Math.min(i, j), Math.max(i, j) + 1)) S.l[x] = true; else { S.l[k] = true; S.son = k; }
      } else if (ctrl) { if (S.l[k]) delete S.l[k]; else S.l[k] = true; S.son = k; } else { const tek = S.l[k] && Object.keys(S.l).length === 1; S.l = tek ? {} : { [k]: true }; S.son = k; }
      S.uc = k; secGoster();
    }
    /** Seçimin panoya giden hâli: başlık satırı + satırlar. İki listeden de seçildiyse aynı ay tek satırda birleşir → { html, metin, ozet } */
    function kopyaVeri() {
      const sr = ['tufe', 'ufe'].filter((s) => Object.keys(S.l).some((k) => seriOf(k) === s)); if (!sr.length) return null;
      const l = [...kT.querySelectorAll('tbody tr[data-a]')].map((x) => x.dataset.a).filter((a) => sr.some((s) => S.l[`${s}|${a}`]));
      const tl = l.filter((a) => S.l[`tufe|${a}`]), eski = tl.filter((a) => a.slice(0, 4) < '2003').length, taban = !eski ? '2003=100' : eski === tl.length ? '1994=100' : '2003=100, 2002 ve öncesi 1994=100';
      const OR = '0\\.00%', EN = '\\#\\,\\#\\#0\\.00', kol = [['Yıl', '#1B457F'], ['Ay', '#1B457F']];
      if (sr.includes('tufe')) kol.push(...['TÜFE aylık', 'TÜFE yıllık', 'TÜFE endeksi (2025=100)', `TÜFE endeksi (${taban})`].map((x) => [x, '#1763C2']));
      if (sr.includes('ufe')) kol.push(...['Yİ-ÜFE aylık', 'Yİ-ÜFE yıllık', 'Yİ-ÜFE endeksi (2003=100)'].map((x) => [x, '#0C7394']));
      const or = (v) => (ok(v) ? { t: yz(v).replace('−', '-'), v: u.yuvarla(v, 4), b: OR } : null), ed = (v) => (ok(v) ? { t: en(v), v: u.yuvarla(v, 2), b: EN } : null);
      const st = l.map((a) => {
        const yl = a.length === 4, z = yl ? yilOzet('tufe', a) || yilOzet('ufe', a) : null;
        const h = [{ t: a.slice(0, 4), v: +a.slice(0, 4), b: '0' }, { t: yl ? (z.yari !== null ? `İlk ${z.n} ay` : 'Yıl sonu') : u.AYLAR[+a.slice(5) - 1] }];
        for (const s of sr) {
          const q = !S.l[`${s}|${a}`] ? null : yl ? yilOzet(s, a) : { b: gorunen(s, a) }, b = q && q.b;
          h.push(b ? or(yl ? q.yari : b.d) : null, b ? or(b.yil) : null); if (s === 'tufe') h.push(b ? ed(b.e25) : null); h.push(b ? ed(b.e03) : null);
        }
        return h;
      });
      const F = "font-family:'Segoe UI',Calibri,Arial,sans-serif;font-size:11pt;";
      const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;${F}"><tr>${kol.map(([x, r], i) => `<th style="${F}background:${r};color:#ffffff;font-weight:700;text-align:${i < 2 ? 'left' : 'right'};border:.5pt solid #C0CFE2;">${u.esc(x)}</th>`).join('')}</tr>${st.map((h) => `<tr>${h.map((c, i) => `<td${c && c.v !== undefined ? ` x:num="${c.v}"` : ''} style="${F}text-align:${i < 2 ? 'left' : 'right'};border:.5pt solid #C0CFE2;${c && c.b ? `mso-number-format:'${c.b}';` : ''}">${c ? u.esc(c.t) : ''}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
      return { html, metin: [kol.map((x) => x[0])].concat(st.map((h) => h.map((c) => (c ? c.t : '')))).map((x) => x.join('\t')).join('\r\n'), ozet: secOzet(), kol: kol.map((x) => x[0]), st };
    }
    secimVeri = salt ? null : { kok, veri: kopyaVeri };
    if (!salt) {
      // üzerine gelinen ay iki listede birden renklenir
      let uz = null;
      const parla = (a) => { if (a === uz) return; kok.querySelectorAll('tr.te-uz').forEach((x) => x.classList.remove('te-uz')); uz = a; if (a) kok.querySelectorAll(`tr[data-a="${a}"]`).forEach((x) => x.classList.add('te-uz')); };
      kok.addEventListener('mouseover', (e) => { const tr = e.target.closest('tbody tr'); parla(tr ? tr.dataset.a || null : null); });
      kok.addEventListener('mouseleave', () => parla(null));
      kok.addEventListener('click', (e) => {
        if (e.target.closest('button, input, select, a')) return;
        const tr = e.target.closest('tr[data-k]'); if (!tr) return;
        sec(tr.dataset.k, e.ctrlKey || e.metaKey, e.shiftKey);
        tr.closest('[data-liste]').focus({ preventScroll: true });
      });
      kok.addEventListener('dragstart', (e) => {
        const tr = e.target.closest && e.target.closest('tr[data-k]'); if (!tr || !e.dataTransfer) return;
        if (!S.l[tr.dataset.k]) { S.l = { [tr.dataset.k]: true }; S.son = S.uc = tr.dataset.k; secGoster(); }
        const v = kopyaVeri(); e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/html', v.html); e.dataTransfer.setData('text/plain', v.metin);
        const c = u.el(`<span class="te-tasi">${u.esc(v.ozet)}</span>`); document.body.appendChild(c); e.dataTransfer.setDragImage(c, -8, 12); setTimeout(() => c.remove(), 0);
      });
      kok.addEventListener('keydown', (e) => {
        const kap = e.target.closest('[data-liste]'); if (!kap || e.target !== kap) return;
        const l = satirlari(kap.dataset.liste), ks = l.map((x) => x.dataset.k);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault(); const i = ks.indexOf(S.uc), j = i < 0 ? 0 : Math.min(ks.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)));
          if (e.shiftKey) sec(ks[j], false, true); else { S.l = {}; sec(ks[j], false, false); }
          l[j].scrollIntoView({ block: 'nearest' }); parla(l[j].dataset.a);
        } else if (e.key === 'Escape') { S.l = {}; secGoster(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); S.l = {}; for (const k of ks) S.l[k] = true; secGoster(); }
      });
    }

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
    const kaydet = async (k) => { if (await satirKaydet(k)) ciz(`[data-kilit="${k}"]`); };
    // v76: rakamı olan ay yalnız düzeltme açıkken açılır; açıklanıp programa girilmemiş ay doğrudan girilir
    const dolu = (k) => { const [seri, a] = ayir(k); return ok(E.deger(seri, a)) && !(seri === 'tufe' && E.bekleyen().includes(a)) && !GT.app.duzeltAcik('ana') && !GT.app.yeniSatir({ ay: a }); };
    async function kilit(k) { if (o.acik[k]) { await kaydet(k); return; } if (dolu(k)) { GT.app.doluUyar(); return; } o.acik[k] = true; ciz(ilkKutu(k)); }
    async function resmiyeDon(k) { const [seri, a] = ayir(k); if (await E.islet(() => E.duzelt(seri, a, null))) { kapat(k); u.toast(`${u.ayAd(a)} ${AD[seri]} TÜİK'in rakamına döndü: ${en(E.deger(seri, a))}`, 'ok'); ciz(`[data-kilit="${k}"]`); } }
    async function sil(a) {
      if (!(await u.onay(`${u.ayAd(a)} TÜFE kaydı silinsin mi? ${u.ayAd(u.ayKaydir(a, E.gecikme()))} hesabında TÜFE artışı kalmaz.`, { evet: 'Sil', tehlike: true }))) return;
      if (await E.islet(() => { GT.S.ana.tufe = GT.S.ana.tufe.filter((x) => x.ay !== a); })) { kapat('tufe|' + a); ciz(); }
    }
    /** En üstteki kilit: kapanırken yarım kalan giriş varsa sorulur */
    async function anaKilit() {
      if (!app.anaKontrol()) return;
      if (!o.kilit) { o.kilit = true; if (ayYok()) o.kapali = {}; ciz('.te-kld.sayfa'); return; }
      const yarim = yarimSatirlar();
      if (yarim.length) {
        const c = await u.modal({ baslik: 'Kaydedilmemiş değişiklik', icerik: `<p>${yarim.map((k) => { const [s, a] = ayir(k); return u.esc(`${u.ayAd(a)} ${AD[s]}`); }).join(', ')} değiştirildi ama kaydedilmedi.</p>`, butonlar: [{ yazi: 'Geri dön', deger: null }, { yazi: 'Kaydetme', deger: 'at' }, { yazi: 'Kaydet ve kilitle', tip: 'ana', deger: 'kaydet' }] });
        if (!c) return;
        if (c === 'kaydet') for (const k of yarim) if (!(await satirKaydet(k))) { ciz(ilkKutu(k)); return; }
      }
      o.kilit = false; o.acik = {}; o.taslak = {}; ciz('.te-kld.sayfa');
    }
    kok.addEventListener('input', (e) => { if (e.target.matches('.tf-gi')) canli(e.target); });
    kok.addEventListener('change', (e) => {
      const i = e.target;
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
      else if (d.seri) { o.seri = d.seri; kok.dataset.seri = o.seri; kok.querySelectorAll('.te-sec button').forEach((x) => x.setAttribute('aria-pressed', x === b)); } else if (d.gizle) gizle(d.gizle); else if (d.yilac) yilAc(d.yilac); else if ('yilhepsi' in d) { yilSec([]); yd.focus({ preventScroll: true }); } else if ('yilpen' in d) yilPen(yp.hidden); else if (d.yy) yilSec(o.yl.includes(d.yy) ? o.yl.filter((y) => y !== d.yy) : o.yl.concat(d.yy)); else if (d.yson) yilSec(yillar.slice(0, +d.yson));
      else if ('kopyala' in d) { const v = kopyaVeri(); if (v) u.kopyala(v.html, v.metin).then((x) => u.toast(x ? kopyaYazi(v) : 'Kopyalanamadı', x ? 'ok' : 'hata')); } else if ('secsil' in d) { S.l = {}; secGoster(); }
    });

    // --- paylaşım: son iki yılın ayları ve bütün yıllar (395 ay bir resme sığmaz); en çok beş yıl seçiliyse bütün ayları. Kapalı yıl / ay paylaşılmaz ---
    const PAY = () => (o.yl.length && o.yl.length <= 5 ? 60 : 24), payAy = (seri) => aylar.filter((a) => !ayGizli(a.slice(0, 4)) && ok(E.deger(seri, a)) && !(seri === 'tufe' && bekler(a) && !E.hazir(a)));
    const bolum = (seri) => {
      const T = seri === 'tufe', st = [], l = payAy(seri);
      const h = (b, yil, ad, d) => [yil, ad, ok(d) ? { y: yz(d), kalin: true } : '', yz(b.yil), ...(T ? [en(b.e25)] : []), en(b.e03)];
      for (const a of l.slice(0, PAY())) { const b = bilgi(seri, a); st.push({ tip: T && a === ka ? 'vurgu' : '', h: h(b, a.slice(0, 4), u.AYLAR[+a.slice(5) - 1] + (T && bekler(a) ? ' *' : '') + (T && a === ka ? ` · ${u.ayKisa(ay)} SKB` : '') + (T && a === ay ? ` · ${u.ayKisa(ay)} GB` : ''), b.d) }); }
      for (const y of yillar) { const z = yilGizli(y) ? null : yilOzet(seri, y); if (z) st.push({ tip: 'grup', h: h(z.b, y, z.yari !== null ? `ilk ${z.n} ay` : '', z.yari) }); }
      return { kolonlar: [{ ad: 'Yıl' }, { ad: 'Ay', sol: true }, { ad: 'Aylık' }, { ad: 'Yıllık' }].concat(T ? [{ ad: 'Endeks', alt: '2025=100' }, { ad: 'Endeks', alt: '2003=100' }] : [{ ad: 'Endeks', alt: '2003=100' }]), satirlar: st };
    };
    /** TÜFE ve Yİ-ÜFE tek tabloda, aynı ay aynı satırda ("İkisini paylaş") */
    const ikiBolum = () => {
      const st = [], uf = new Set(payAy('ufe')), l = payAy('tufe'), ay2 = aylar.filter((a) => l.includes(a) || uf.has(a)).slice(0, PAY());
      const h = (yil, ad, t, f, dt, df) => [yil, ad, ok(dt) ? { y: yz(dt), kalin: true } : '', t ? yz(t.yil) : '', t ? en(t.e25) : '', t ? en(t.e03) : '', ok(df) ? { y: yz(df), kalin: true } : '', f ? yz(f.yil) : '', f ? en(f.e03) : ''];
      for (const a of ay2) { const t = l.includes(a) ? bilgi('tufe', a) : null, f = uf.has(a) ? bilgi('ufe', a) : null; st.push({ tip: '', h: h(a.slice(0, 4), u.AYLAR[+a.slice(5) - 1] + (t && bekler(a) ? ' *' : ''), t, f, t && t.d, f && f.d) }); }
      for (const y of yillar) { const t = yilGizli(y) ? null : yilOzet('tufe', y), f = yilGizli(y) ? null : yilOzet('ufe', y), z = t || f; if (z) st.push({ tip: 'grup', h: h(y, z.yari !== null ? `ilk ${z.n} ay` : '', t && t.b, f && f.b, t && t.yari, f && f.yari) }); }
      return { kolonlar: [{ ad: 'Yıl' }, { ad: 'Ay', sol: true }, { ad: 'TÜFE', alt: 'aylık' }, { ad: 'TÜFE', alt: 'yıllık' }, { ad: 'TÜFE', alt: '2025=100' }, { ad: 'TÜFE', alt: '2003=100' }, { ad: 'Yİ-ÜFE', alt: 'aylık' }, { ad: 'Yİ-ÜFE', alt: 'yıllık' }, { ad: 'Yİ-ÜFE', alt: '2003=100' }], satirlar: st };
    };
    const ikiModel = () => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE ve Yİ-ÜFE', alt: `${o.yl.length ? `${o.yl.length > 6 ? `${o.yl.length} yıl` : o.yl.join(', ')} · ` : ''}TÜİK endeksleri`, bolumler: [ikiBolum()], not: not('ufe'), dosya: `tufe-ve-yi-ufe${o.yl.length ? `-${o.yl[o.yl.length - 1]}${o.yl.length > 1 ? `-${o.yl[0]}` : ''}` : ''}` });
    const not = (seri) => [o.yl.length && o.yl.length <= 5 ? `Yalnız ${o.yl.join(', ')} ${o.yl.length > 1 ? 'yılları' : 'yılı'}.` : ayYok() ? 'Yılın son ayı.' : `${o.yl.length || Object.keys(o.kapali).length ? `Açık yılların son ${PAY()} ayı` : `Son ${PAY()} ay`}${o.yilGiz ? '' : o.yl.length ? ' ve yılların son ayı' : ' ve bütün yıllar (yılın son ayı)'}.`, seri === 'tufe' ? `SKB ve LNG/CNG hizmet bedelinde ${E.gecikme()} ay önceki ayın, GB'de aynı ayın TÜFE'si kullanılır.${bek.some((a) => E.resmiMi(a)) ? ' * açıklandı, programa henüz işlenmedi.' : ''}` : '', 'Kaynak: TÜİK.'].filter(Boolean).join(' ');
    for (const [k, seri] of [[kT, 'tufe'], [kU, 'ufe']]) k.querySelector('.te-pay').appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: AD[seri], alt: seri === 'tufe' ? 'Tüketici fiyatları · TÜİK' : 'Yurt içi üretici fiyatları · TÜİK', bolumler: [bolum(seri)], not: not(seri), dosya: `${seri === 'tufe' ? 'tufe' : 'yi-ufe'}-${ay}` })));
    if (!salt) cubuk.querySelector('.te-iki-pay').appendChild(GT.paylas.buton(ikiModel, 'İkisini paylaş'));
    cubukYaz();
    return { k: kok, bolum, ikiModel, not, bek, anaKilit, hazirla: () => { secGoster(); hizala(kok); } };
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
  //  3) Hangi ayın TÜFE'si nerede kullanılır: SKB, GB, LNG/CNG hizmet bedeli
  // ---------------------------------------------------------------------
  function yerKart(ay, bek) {
    const H = GT.h, app = GT.app, g = E.gecikme(), t = H.tufeUygulanan(ay), ka = H.tufeKaynakAy(ay), he = E.hizmetEtki(ay), sk = E.skbEtki(ay), oa = u.ayKaydir(ay, -1);
    const cari = E.aylik('tufe', ay), cariVar = ok(cari) && (E.girildi(ay) || E.resmiMi(ay)), sonra = (n) => (n === 0 ? 'aynı ay' : `${n} ay önceki ay`);
    // örnek: SKB'nin bu aydaki gerçek değişimi (EPDK tarifesinden)
    const s = (((GT.S.tarife || {}).skb || {}).sirketler || []).find((x) => x.d.some((r) => r[0].slice(0, 7) === ay)), i = s ? s.d.findIndex((r) => r[0].slice(0, 7) === ay) : -1;
    const carB = (x) => `<span class="te-car">${car(x)}</span>`; // çarpan satır sonunda bölünmesin
    let ornek = '';
    if (i > 0) { const e0 = s.d[i - 1][2], e1 = s.d[i][2], tam = ok(t) && Math.abs(e0 * (1 + t) - e1) < 2e-4; ornek = `Örnek, ${u.esc(s.ad)} 1. kademe: ${u.fmt(e0, 4)} ${tam ? `${carB(t)} =` : '→'} <b>${u.fmt(e1, 4)}</b> TL/Sm3`; }
    const elle = (GT.S.ana.lokasyonlar || []).filter((l) => l.aktif !== false && H.hizmet(ay, l.id).manuel && H.hizmet(ay, l.id).h > 0).length;
    const link = (l) => `<div class="te-nl">${l.map((id) => `<button type="button" class="te-yer" data-yer="${id}" aria-haspopup="dialog">${u.esc(E.YERLER[id].ad)}</button>`).join('')}</div>`;
    /** Akış: hangi ayın TÜFE'si → hangi ayın bedeli */
    const akis = (a, d, n, ad) => `<div class="te-akis" data-n="${n}"><span class="te-ak t"><small>TÜFE</small><b>${u.esc(u.ayAd(a))}</b><strong>${ok(d) ? yz(d) : E.aciklandi(a) ? 'girilmedi' : 'açıklanmadı'}</strong></span><span class="te-ak-ok"><small>${n ? `${n} ay sonra` : 'aynı ay'}</small><svg viewBox="0 0 34 12" width="34" height="12" aria-hidden="true"><path d="M1 6h30M26 1.6 31 6l-5 4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="te-ak h"><small>${ad}</small><b>${u.esc(u.ayAd(ay))}</b><strong>${ok(d) ? car(d) : '× ?'}</strong></span></div>`;
    const blok = (id, kural, ak, ac, l) => `<section class="te-nb" data-nb="${id}"><p class="te-kural">${kural}</p>${ak}${ac.filter(Boolean).map((x) => `<p class="te-nac">${x}</p>`).join('')}${l.length ? link(l) : ''}</section>`;
    const hl = []; for (let a = u.ayKaydir(ay, -2); a <= u.ayKaydir([bek[bek.length - 1], E.sonGirilen() || ''].sort().pop(), g) && hl.length < 5; a = u.ayKaydir(a, 1)) { const k = u.ayKaydir(a, -g), d = H.tufeUygulanan(a); if (d !== null || E.aciklandi(k)) hl.unshift({ a, k, d, oz: d === null ? E.resmiOran(k) : d, gb: E.girildi(a) || E.resmiMi(a) ? E.aylik('tufe', a) : null }); }
    const AA = u.esc(u.ayAd(ay)), OA = u.esc(u.ayAd(oa));
    const sonraki = hl.find((x) => x.a === u.ayKaydir(ay, 1)) || hl[0];
    /** Kutuların ayrıntısı (pencerede açılır). kay: kutuda yazan TÜFE'nin ayı */
    const KUTU = {
      skb: { kod: 'SKB', ad: 'Sistem kullanım bedeli', kay: ka, d: t, alt: `${g} ay önceki ay`, ic: () => blok('skb', `<b>${g} ay önceki</b> ayın TÜFE'si kullanılır.`, akis(ka, t, g, 'SKB'), [`${AA} SKB'si = ${OA} SKB'si ${ok(t) ? carB(t) : '× (1 + TÜFE)'}${ornek ? `<br>${ornek}` : ''}`, sk.var && sk.farkli.length ? `<button type="button" class="te-fk" data-skb>${sk.farkli.length} şirket TÜFE'den farklı değişti, gör</button>` : ''], ['skb', 'il']) },
      gb: { kod: 'GB', ad: 'Güvence bedeli', kay: ay, d: cariVar ? cari : null, alt: 'aynı ay', ic: () => blok('gb', '<b>Aynı ayın</b> TÜFE\'si kullanılır, ay kaydırılmaz.', akis(ay, cariVar ? cari : null, 0, 'GB'), [`${AA} GB'si = ${OA} GB'si ${cariVar ? carB(cari) : '× (1 + TÜFE)'}`, 'Programda GB hesabı yok, rakam bilgi içindir. Daha eski bir aydan değerlemek için:'], ['kars']) },
      hizmet: { kod: 'LNG/CNG', ad: 'Hizmet bedeli', kay: ka, d: t, alt: `${g} ay önceki ay`, ic: () => blok('hizmet', `SKB gibi: <b>${g} ay önceki</b> ayın TÜFE'si kullanılır.`, akis(ka, t, g, 'Hizmet bedeli'), [elle ? `Bu ay ${elle} lokasyonun bedeli elle yazılı, TÜFE onlara uygulanmaz.` : '', he.var && he.farkli.length ? `<button type="button" class="te-fk" data-fark>${he.farkli.length} lokasyon TÜFE'den farklı değişti, gör</button>` : ''], ['hizmet', 'cng', 'odeme', 'kayit', 'rapor']) },
      ay: { kod: 'AY AY', ad: 'Hangi ay hangi TÜFE', kay: sonraki.k, d: sonraki.oz, alt: sonraki.a > ay ? 'sıradaki hesap ayı' : 'hesap ayı', hedef: sonraki.a, ic: () => `<section class="te-nb" data-nb="ay"><table class="tufe-tablo te-hesap"><thead><tr><th>Hesap ayı</th><th class="sol">SKB ve hizmette</th><th class="sol">GB'de</th></tr></thead><tbody>${hl.map((x) => `<tr class="${x.a === ay ? 'secili' : ''}${x.d === null ? ' yok' : ''}" data-hesap="${x.a}"><th>${u.esc(u.ayAd(x.a))}</th><td class="sol">${u.esc(u.ayKisa(x.k))} <b>${yz(x.oz)}</b>${x.d === null ? '<small>işlenmedi</small>' : ''}</td><td class="sol">${x.gb === null ? `<span class="te-yokay">${E.aciklandi(x.a) ? 'girilmedi' : 'açıklanmadı'}</span>` : `${u.esc(u.ayKisa(x.a))} <b>${yz(x.gb)}</b>`}</td></tr>`).join('')}</tbody></table>
        <p class="te-nac">Son açıklanan TÜFE ayrıca buralarda görünür:</p>${link(app.salt ? ['panel'] : ['panel', 'yeni'])}</section>` },
    };
    const kutu = (id, z) => `<button type="button" class="te-ku" data-ku="${id}" data-kay="${z.kay}" aria-haspopup="dialog"><span class="te-ku-b"><b class="te-cip">${z.kod}</b><i aria-hidden="true">›</i></span><span class="te-ku-a">${z.ad}</span><span class="te-ku-t"><span><small>${u.esc(u.ayKisa(z.kay))} TÜFE</small><strong>${ok(z.d) ? yz(z.d) : '–'}</strong></span><span><small>${z.hedef ? u.esc(u.ayKisa(z.hedef)) : 'çarpan'}</small><strong>${ok(z.d) ? car(z.d) : '× ?'}</strong></span></span><span class="te-ku-k">${z.alt}</span></button>`;
    const k = u.el(`<section class="te-kart yer" aria-label="Hangi ayın TÜFE'si nerede kullanılır"><header><div class="te-ad"><h3>Hangi ayın TÜFE'si</h3><span>${AA} hesabı</span></div><span class="te-pay"></span></header><div class="te-kutular">${Object.entries(KUTU).map(([id, z]) => kutu(id, z)).join('')}</div></section>`);
    k.addEventListener('click', (e) => { const b = e.target.closest('[data-ku]'); if (b) kutuAc(b.dataset.ku); });
    /** Kutunun penceresi. İçindeki bağlantılar sayfadan çıkmaz: bilgi bu pencerenin üstünde yeni pencerede açılır (v59, kullanıcı istedi; js/tufe-pencere.js) */
    function kutuAc(id) {
      const z = KUTU[id], ic = u.el(`<div class="tf-pencere te-kup">${z.ic()}</div>`);
      return u.modal({ baslik: id === 'ay' ? 'Hangi ay hangi TÜFE' : `${z.ad}${id === 'hizmet' ? ' (LNG / CNG)' : ` (${z.kod})`}`, icerik: ic, kal: true, butonlar: [], acilinca: (_, kapat) => ic.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if ('fark' in b.dataset) { ayrinti('hizmet', ay); return; }
        if ('skb' in b.dataset) { ayrinti('skb', ay); return; }
        if (b.dataset.yer) E.yerAc(b.dataset.yer, ay, kapat);
      }) });
    }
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
    return u.modal({ baslik: hz ? 'LNG / CNG hizmet bedelleri' : 'Sistem kullanım bedeli', icerik: ic, genis: true, sigdir: true, butonlar: [] });
  }

  /** Sayfanın sağ üstündeki küçük kilitler: Sayfa (TÜFE / Yİ-ÜFE rakamları); geçmiş bir ay seçiliyse yanında o ayın kilidi ("Ağu 26").
      Açıklama üzerine gelince çıkar. v60: "Program" adı üst çubuktaki ana kilide geçti; o kapalıyken ikisi de açılmaz */
  function kilitler(ay, sayfaKilit) {
    const app = GT.app, o = O(), A = u.esc(u.ayAd(ay)), gecmis = ay < app.sonAy(), ana = app.anaKilitli(), pAcik = !app.kilitli(ay), sAcik = !!o.kilit && !ana, oz = app.girisOz();
    const once = 'Önce sağ üstteki program kilidini açın; sonra ';
    const dg = (tur, ad, acik, bas, yazi, ek = '') => `<span class="te-kl"><button type="button" class="te-kld ${tur}${acik ? ' acik' : ''}" data-kl="${tur}" aria-pressed="${!acik}" aria-label="${ad} kilidi: ${acik ? 'açık' : 'kilitli'}" aria-describedby="te-kl-${tur}"${ek}>${ASMA(acik)}<span>${ad}</span></button><span class="te-balon" role="tooltip" id="te-kl-${tur}"><b>${bas}</b>${yazi}</span></span>`;
    const k = u.el(`<span class="te-kilitler">${dg('sayfa', 'Sayfa', sAcik, sAcik ? 'Bu sayfa açık' : 'Sadece bu sayfanın kilidini açar', sAcik ? 'Değiştirmek istediğiniz ayın yanındaki kilidi açın. İşiniz bitince buraya tıklayıp yeniden kilitleyin.' : `TÜFE ve Yİ-ÜFE rakamları yanlışlıkla değişmesin diye kapalıdır. ${ana ? once + 'buraya tıklayınca' : 'Tıklayınca'} her ayın yanında küçük bir kilit çıkar; hangisini açarsanız yalnız o ay değişir.`, oz)}${
      !gecmis ? ''
        : pAcik ? dg('ay', u.ayKisa(ay), true, `${A} açık`, 'Bütün sayfalarda bu ayın rakamları değiştirilebilir; kimin ne zaman değiştirdiği kaydedilir. İşiniz bitince tıklayıp yeniden kilitleyin.')
          : dg('ay', u.ayKisa(ay), false, `${A} kilitli`, `Bütün sayfalarda bu ayın fiyat ve alış rakamları kapalıdır. ${ana ? once + 'buraya tıklayınca' : 'Tıklayınca'} yalnız ${A} düzenlemeye açılır.`, oz)}</span>`);
    k.addEventListener('click', (e) => {
      const b = e.target.closest('[data-kl]'); if (!b) return;
      if (b.dataset.kl === 'sayfa') sayfaKilit(); else if (gecmis) { if (pAcik) app.kilitle(ay); else app.kilitAc(ay); }
    });
    // Esc balonu kapatır; fare düğmeden ayrılınca yeniden açılabilir
    k.addEventListener('keydown', (e) => { if (e.key === 'Escape') k.classList.add('sus'); });
    for (const ev of ['mouseleave', 'focusout']) k.addEventListener(ev, () => k.classList.remove('sus'));
    return k;
  }

  /** Sağdaki bölüm (k) ekrandan uzunsa: kendi içinde kaymaz, sayfayla birlikte iner ve çıkar. Aşağı kayarken sonu ekranın altına gelince, yukarı
      kayarken başı üst çubuğun altına gelince orada durur. Yön değişince bulunduğu yer üst boşluk olarak yazılır, böylece hiç sıçramaz */
  function yapistir(k, g, liste) {
    let ust = 0, boy = 0, uzun = false, yon = 0, eski = window.scrollY;
    const koy = (y, bosluk) => { yon = y; k.style.marginTop = bosluk + 'px'; k.style.top = y > 0 ? innerHeight - boy - 10 + 'px' : 'auto'; k.style.bottom = y > 0 ? 'auto' : innerHeight - ust - boy + 'px'; };
    const kur = () => {
      k.style.marginTop = k.style.top = k.style.bottom = ''; yon = 0; eski = window.scrollY;
      const c = getComputedStyle(k); uzun = false; if (c.position !== 'sticky') return;
      ust = parseFloat(c.top); boy = k.offsetHeight; uzun = boy > innerHeight - ust - 10;
      if (uzun) koy(-1, Math.min(Math.max(0, ust - g.getBoundingClientRect().top), Math.max(0, g.offsetHeight - boy)));
    };
    const kay = () => {
      if (!k.isConnected) { window.removeEventListener('scroll', kay); window.removeEventListener('resize', kur); goz.disconnect(); return; }
      const d = window.scrollY - eski; eski = window.scrollY; if (!uzun || !d || Math.sign(d) === yon) return;
      koy(Math.sign(d), Math.max(0, k.getBoundingClientRect().top - g.getBoundingClientRect().top));
    };
    const goz = new ResizeObserver(() => { if (k.isConnected) kur(); else goz.disconnect(); });
    goz.observe(liste); goz.observe(k);
    window.addEventListener('scroll', kay, { passive: true }); window.addEventListener('resize', kur);
    kur();
  }

  /** Seçili yılların saklanan hâli: 'son' en yeni yıl, 'son3' son üç yıl (yeni yıl gelince kayar), yoksa "2025,2019" */
  const yilAl = (l) => { const s = +E.sonAy('tufe').slice(0, 4); return l.length && l.every((y, i) => +y === s - i) ? (l.length > 1 ? `son${l.length}` : 'son') : l.join(); };
  const yilVer = (v) => { const m = /^son(\d*)$/.exec(v || ''), s = +E.sonAy('tufe').slice(0, 4); return m ? Array.from({ length: +m[1] || 1 }, (_, i) => String(s - i)) : v ? String(v).split(',') : []; };

  GT.sayfalar.tufe = {
    ayBagli: true,
    kilitSimge: true, // v54: uzun kilit şeridi yerine başlıktaki küçük kilitler (v60: geçmiş ayın kilidi ayın adını taşır)
    // açılış görünümü (js/gorunum.js): yalnız açık sekmenin seçimleri. Son yıl ve hazır karşılaştırmalar adıyla yazılır: yeni ay / yıl gelince kayar
    gorunum: {
      durum: O,
      al(o) {
        const s = o.sekme || 'liste'; if (s === 'yer') return { sekme: s };
        if (s === 'liste') return { sekme: s, tek: yilAl(o.yl), yilGiz: !!o.yilGiz, kapali: Object.keys(o.kapali).filter((y) => o.kapali[y]).sort(), seri: GT.app.salt ? o.seri || 'tufe' : '' };
        return Object.assign({ sekme: s }, E.karsiAl(o));
      },
      ver(o, v) { o.sekme = v.sekme; o.yl = yilVer(v.tek); o.kapOnce = null; o.yilGiz = !!v.yilGiz; o.kapali = Object.fromEntries((v.kapali || []).map((y) => [y, true])); if (v.seri) o.seri = v.seri; else delete o.seri; E.karsiVer(o, v); },
    },
    ciz(kap, ay) {
      const app = GT.app, o = O(), sekmeler = [['liste', 'Aylar ve yıllar'], ['kars', 'Karşılaştır'], ['yer', 'Nerede kullanılıyor']]; // üçüncüsü yalnız yan bölümün sığmadığı ekranda (telefon, dar pencere) görünür
      const sek0 = sekmeler.some((x) => x[0] === o.sekme) ? o.sekme : 'liste';
      const bas = app.baslik(kap, 'TÜFE ve Yİ-ÜFE', '', []), arac = bas.querySelector('.araclar');
      const sek = u.el(`<div class="sekmeler te-sekme">${sekmeler.map(([k, a]) => `<button type="button" data-s="${k}"${k === sek0 ? ' class="aktif" aria-current="true"' : ''}>${a}</button>`).join('')}</div>`);
      sek.onclick = (e) => { const b = e.target.closest('button'); if (b && b.dataset.s !== sek0) { o.sekme = b.dataset.s; window.scrollTo(0, 0); app.ciz(); } };
      if (app.salt) kap.appendChild(sek); else bas.insertBefore(sek, arac);
      secimVeri = null;
      if (sek0 === 'kars') { const k = E.karsilastir(ay); kap.append(...k.k); arac.appendChild(GT.paylas.buton(k.model, 'Sayfayı paylaş')); return; }

      const a = alanlar(ay), y = yerKart(ay, a.bek), g = u.el('<div class="te-govde"></div>');
      if (sek0 === 'yer') g.append(y.k); else g.append(a.k, ...(app.salt ? [] : [y.k]));
      g.classList.toggle('te-yalniz', sek0 === 'yer');
      kap.append(serit(), g);
      if (!app.salt) {
        const xl = u.el('<span class="te-xl-dg"><button type="button" class="btn te-xl-ana" data-xl="aktar" title="Bütün TÜFE ve Yİ-ÜFE rakamlarını (1994\'ten bugüne) Excel dosyası olarak indirir">' + GT.ikon.yazida('indir') + 'Excel\'e aktar</button><button type="button" class="btn" data-xl="yukle"' + app.girisOz() + ' title="Doldurulan Excel dosyasını okur; önce değişecek rakamları gösterir">' + GT.ikon.yazida('yukle') + 'Excel\'den yükle</button><button type="button" class="btn" data-xl="sablon" title="Doldurup geri yüklemek için bütün aylarla dolu Excel dosyasını indirir">' + GT.ikon.yazida('excel') + 'Excel şablonu</button></span>');
        xl.onclick = async (e) => { const b = e.target.closest('[data-xl]'); if (!b) return; if (b.dataset.xl === 'aktar') E.excel.aktar(); else if (b.dataset.xl === 'sablon') E.excel.indir(); else if (app.anaKontrol() && await E.excel.sec()) { o.acik = {}; o.taslak = {}; o.sonuc = null; if (app.sayfa === 'tufe') app.ciz(); } };
        arac.append(xl);
      }
      if (app.salt && sek0 === 'liste') arac.appendChild(GT.paylas.buton(a.ikiModel, 'İkisini paylaş'));
      arac.appendChild(GT.paylas.buton(() => ({ ust: GT.ozet.baslik(), baslik: 'TÜFE ve Yİ-ÜFE', vurgu: u.ayAd(ay), alt: 'TÜİK endeksleri', birimler: null,
        bolumler: [Object.assign(y.bolum(), { baslik: 'TÜFE nerede kullanılıyor' }), Object.assign(a.bolum('tufe'), { baslik: 'TÜFE · tüketici fiyatları' }), Object.assign(a.bolum('ufe'), { baslik: 'Yİ-ÜFE · yurt içi üretici fiyatları' })], not: a.not('tufe'), dosya: `tufe-ufe-${ay}` }), 'Sayfayı paylaş'));
      if (!app.salt) arac.append(kilitler(ay, a.anaKilit));
      if (sek0 === 'yer') return;
      a.hazirla(); if (!app.salt) yapistir(y.k, g, a.k);
      let gen = 0;
      const boyut = new ResizeObserver(() => { if (!a.k.isConnected) { boyut.disconnect(); return; } if (Math.abs(a.k.clientWidth - gen) > 1) { gen = a.k.clientWidth; hizala(a.k); } });
      boyut.observe(a.k);
    },
  };
})();
