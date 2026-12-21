/* Gaz Takip Programı - veri kontrolü ve mutabakat (kayıt giren uzman için)
   Seçili ayın girişlerini tarar ve üç seviyede bulgu üretir:
   - hata  : sonucu yanlış yapar (eksik TÜFE, fiyatı olmayan miktar, Kayıt'a girmeyen satır, mutabakat farkı)
   - uyari : büyük olasılıkla eksik / hatalı giriş (miktarı girilmemiş şirket, geçen ay alışı olup bu ay boş lokasyon,
             diğer şirketlerden çok farklı Sm3 değişimi, devralınan Botaş fiyatı)
   - bilgi : bilinmesi iyi olan (elle girilen tutar / hizmet bedeli, sıradaki TÜFE, kapanış adımları)
   Mutabakat: Kayıt (muhasebe) dönem faturaları Ödemeler sayfasıyla kuruşu kuruşuna tutmalıdır.
   Ana sayfadaki uyarı kutusu yalnız eksikleri gösterir; tam liste "Veri Kontrolü" penceresindedir.
   v64 (kullanıcı istedi): "eksik" = hata + açık aydaki uyarı. Eksik varsa sayfalardaki Kontrol düğmesi ve menüdeki Veri Kontrolü
   bariz kırmızı yanıp söner; hepsi giderilince yeşile döner. Pencerenin başında giderilmesi gerekenler tek liste hâlinde, her birinde
   "Düzelt →". Doğal olabilen uyarılar (miktar sapması, alışı olmayan şirket / lokasyon) "Doğru, eksik değil" ile o ay için kapatılır
   (d.kontrolOnay; uyarının yazısı değişirse yeniden eksik sayılır). Sonuç veri değişene kadar önbellekte tutulur (GT.h.bellek). */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const K = (GT.kontrol = {});
  const TOL = 0.5; // TL: mutabakat toleransı (yuvarlama)
  /** Bir şirketin Sm3 değişimi diğerlerinin kaç katı / kaçta biri olursa uyarılır. Geçmiş 12 ayda şirketler arası
      doğal fark en çok 1,5 kat; 2 kat ve üstü giriş hatasına (eksik / fazla hane) işaret eder */
  const SAPMA = 2;
  const G = { fiyat: 'TÜFE ve birim fiyatlar', botas: 'Botaş alışları', cng: 'LNG / CNG alışları', revize: 'Revize', kayit: 'Kayıt mutabakatı', kapanis: 'Kapanış' };
  const GRUP_GIT = { fiyat: 'fiyatlar', botas: 'botas', cng: 'cng', revize: 'revize', kayit: 'kayit', kapanis: 'takip' };
  const liste = (a, n = 6) => a.slice(0, n).join(', ') + (a.length > n ? ` ve ${a.length - n} diğer` : '');
  const dy = (r) => (r >= 1 ? '+' : '−') + u.fmtYuzde(Math.abs(r - 1), 0);
  const tl = (v) => u.fmt(v, 2) + ' TL';

  /** Kaydedilmiş veriden bulgular (önbelleğe alınır) */
  function hesapla(ay) {
    const h = GT.h, S = GT.S, l = [];
    // kabul: doğal olabilen uyarı, kullanıcı "Doğru, eksik değil" diyebilir. anahtar: onayın bağlandığı yazı
    const ekle = (sev, grup, m, git, ayrinti, kabul) => l.push({ sev, grup, m, git: git || GRUP_GIT[grup], ayrinti: ayrinti || '', kabul: !!kabul, anahtar: grup + '|' + m });
    const veri = GT.store.veriAylari();
    const d = S.donem[ay];
    const pm = u.ayKaydir(ay, -1), pmVar = veri.includes(pm);
    const cari = veri.length ? veri[veri.length - 1] : ay;
    const k = 1 + h.kdv();
    const ss = h.sirketler();
    const gec = S.ana.ayarlar.tufeGecikme === undefined ? 2 : S.ana.ayarlar.tufeGecikme;

    // ---------- TÜFE ve birim fiyatlar ----------
    const ka = h.tufeKaynakAy(ay);
    if (h.tufeUygulanan(ay) === null) ekle('hata', 'fiyat', `${u.ayAd(ka)} TÜFE endeksi girilmemiş; ${u.ayAd(ay)} hizmet bedelleri artışsız hesaplanıyor.`, 'tufe', 'TÜFE sayfasında Güncelle\'ye basın ya da değeri girin.');
    if (ay === cari) {
      const aciklandi = GT.endeks.aciklandi; // TÜİK ayın 3'ünde (hafta sonuysa pazartesi) açıklar
      const sonraki = u.ayKaydir(ay, 1), ks = h.tufeKaynakAy(sonraki);
      if (h.tufeDegisim(ks) === null && aciklandi(ks)) ekle('uyari', 'fiyat', `${u.ayAd(sonraki)} açılmadan önce ${u.ayAd(ks)} TÜFE endeksi girilmeli; hizmet bedelleri bu oranla artacak.`, 'tufe');
      let sa = u.ayKaydir(u.buAy(), -1);
      if (!aciklandi(sa)) sa = u.ayKaydir(sa, -1);
      if (sa > ks && h.tufeDegisim(sa) === null) ekle('bilgi', 'fiyat', `${u.ayAd(sa)} TÜFE'si açıklandı, henüz girilmedi; ${u.ayAd(u.ayKaydir(sa, gec))} hizmet bedeli için gerekecek.`, 'tufe');
    }
    // v45: uygulanan TÜFE, TÜİK'in açıkladığı oranla aynı mı? (yanlış baz yılıyla girilen endeks de burada yakalanır)
    const tk = h.tufeDegisim(ka), tr = GT.endeks.resmiOran(ka);
    if (tk !== null && Math.abs(tk) > 0.3) ekle('hata', 'fiyat', `${u.ayAd(ka)} TÜFE değişimi ${u.fmtYuzde(tk)} çıkıyor; endeks yanlış baz yılıyla girilmiş olabilir.`, 'tufe');
    else if (tk !== null && tr !== null && u.yuvarla(tk, 4) !== tr) ekle('uyari', 'fiyat', `${u.ayAd(ka)} TÜFE değişimi programda ${u.fmtYuzde(tk)}, TÜİK'te ${u.fmtYuzde(tr)}.`, 'tufe');
    // Botaş birim fiyatları. v64: silinip boş bırakılan kullanım amacı hata; bu ay hiç kaydedilmeyip önceki aydan gelen uyarı
    const katlar = (S.ana.kategoriler || []).map((x) => x.ad);
    const bosK = katlar.filter((kk) => h.botasFiyat(ay, kk).bos);
    if (bosK.length) ekle('hata', 'fiyat', `Botaş birim fiyatı boş: ${liste(bosK.map((kk) => u.amac(kk).ad))}. Bu kullanım amaçları fiyatsız hesaplanıyor.`, 'fiyatlar', 'Fiyatlar › Botaş birim fiyatları: fiyatı yazın ya da önceki ayın fiyatlarını getirip 💾 Kaydet\'e basın.');
    if (!(d && d.botasFiyat && Object.keys(d.botasFiyat).length) && bosK.length < katlar.length) {
      const k0 = katlar.find((kk) => !h.botasFiyat(ay, kk).yok);
      const kaynak = k0 ? h.botasFiyat(ay, k0).kaynak : null;
      ekle('uyari', 'fiyat', kaynak ? `Bu ay için Botaş birim fiyatı kaydedilmedi; ${u.ayAd(kaynak)} fiyatları kullanılıyor.` : 'Bu ay için Botaş birim fiyatı girilmedi.', 'fiyatlar', 'Fiyatlar sayfasında önceki ayın fiyatları gelir; değişeni düzeltip 💾 Kaydet\'e basın.');
    }
    const elleHizmet = d && d.hizmet ? Object.keys(d.hizmet).filter((id) => typeof d.hizmet[id] === 'number') : [];
    if (elleHizmet.length && pmVar) {
      const t = h.tufeUygulanan(ay) || 0;
      const farkli = elleHizmet.filter((id) => { const o = h.hizmet(pm, id).h; return o > 0 && Math.abs(d.hizmet[id] / (o * (1 + t)) - 1) > 0.001; });
      ekle('bilgi', 'fiyat', `${elleHizmet.length} lokasyonda hizmet bedeli elle girilmiş${farkli.length ? `; ${farkli.length} tanesi TÜFE formülünden farklı` : ' (TÜFE formülüyle aynı)'}.`, 'fiyatlar',
        farkli.length ? liste(farkli.map((id) => h.lokasyon(id).lokasyon), 8) : '');
    }

    // ---------- Botaş alışları ----------
    const fiyatsiz = new Set();
    let elleB = 0, elleBFark = 0, indirim = 0, tasima = 0;
    for (const s of ss) {
      for (const x of h.botasDonem(ay, s.ad).satirlar) {
        if (x.tip === 'Taşıma') { tasima += x.matrah; continue; }
        if (!x.elle && ((x.s1 > 0 && !(x.p1 > 0)) || (x.s2 > 0 && !(x.p2 > 0)))) fiyatsiz.add(x.kat);
        if (x.elle) { elleB++; elleBFark += x.matrah - x.hesap; }
        if (x.indirim) indirim += x.indirim;
      }
    }
    if (fiyatsiz.size) ekle('hata', 'botas', `Birim fiyatı olmayan kullanım amacında miktar var: ${liste(Array.from(fiyatsiz).map((k) => u.amac(k).ad))}. Bu satırların tutarı sıfır hesaplanıyor.`, 'fiyatlar');
    const eksik = ss.filter((s) => !(d && d.botas && d.botas[s.ad] && (d.botas[s.ad].donem || []).some((x) => x.s1 || x.s2)));
    if (eksik.length) ekle('uyari', 'botas', `Botaş miktarı girilmemiş şirketler: ${eksik.map((s) => s.ad).join(', ')}`, 'botas', 'Şirket bu ay gerçekten Botaş\'tan almadıysa "Doğru, eksik değil" deyin.', true);
    if (pmVar) {
      const q = ss.map((s) => ({ ad: s.ad, q1: h.botasDonem(ay, s.ad).sm3, q0: h.botasDonem(pm, s.ad).sm3 })).filter((x) => x.q0 > 0 && x.q1 > 0);
      if (q.length >= 3) {
        const rt = u.sum(q, (x) => x.q1) / u.sum(q, (x) => x.q0);
        for (const x of q) {
          const r = x.q1 / x.q0;
          if (r / rt >= SAPMA || r / rt <= 1 / SAPMA) ekle('uyari', 'botas', `${x.ad}: Botaş alışı geçen aya göre ${dy(r)}, tüm şirketlerde ${dy(rt)}. Miktarı kontrol edin.`, 'botas', `${u.ayAd(pm)} ${u.fmt(x.q0, 0)} Sm3 → ${u.ayAd(ay)} ${u.fmt(x.q1, 0)} Sm3`, true);
        }
      }
    }
    if (elleB || indirim) ekle('bilgi', 'botas', `${elleB ? `${elleB} Botaş satırında tutar elle girilmiş (formülden fark ${tl(elleBFark)})` : ''}${elleB && indirim ? '; ' : ''}${indirim ? `indirim toplamı ${tl(indirim)}` : ''}.`, 'botas');

    // ---------- LNG / CNG alışları ----------
    const cng = h.cngAy(ay), donemR = cng.filter((r) => !r.revize);
    const lokAd = (id) => h.lokasyon(id).lokasyon || String(id).split('|')[2] || id;
    const tek = (a) => Array.from(new Set(a));
    const fiyatsizL = donemR.filter((r) => !r.elle && r.T > 0 && (!(r.hizmet > 0) || Object.keys(r.miktar).some((kk) => r.miktar[kk] > 0 && !(r.fiyat[kk] > 0))));
    if (fiyatsizL.length) ekle('hata', 'cng', `Hizmet bedeli ya da birim fiyatı olmayan lokasyonda alış var: ${liste(tek(fiyatsizL.map((r) => lokAd(r.row.lok))))}.`, 'fiyatlar');
    const sirketsiz = cng.filter((r) => !r.lok.sirket && (r.T || r.U));
    if (sirketsiz.length) ekle('hata', 'cng', `Şirketi tanımlı olmayan lokasyonda alış var; bu satırlar Kayıt'a girmez: ${liste(tek(sirketsiz.map((r) => lokAd(r.row.lok))))}.`, 'tanimlar');
    if (pmVar) {
      const simdi = new Set(donemR.filter((r) => r.T > 0).map((r) => r.row.lok));
      const bos = tek(h.cngAy(pm).filter((r) => !r.revize && r.T > 0 && !simdi.has(r.row.lok)).map((r) => r.row.lok));
      // aynı adlı lokasyon iki tedarikçide olabilir (ör. Bozkır: LNG ve CNG): tedarikçi yanına yazılır
      const adlar = bos.map(lokAd);
      const acik = bos.map((id, i) => (adlar.indexOf(adlar[i]) !== adlar.lastIndexOf(adlar[i]) ? `${adlar[i]} (${h.lokasyon(id).ted || String(id).split('|')[1] || ''})` : adlar[i]));
      if (bos.length) ekle('uyari', 'cng', `Geçen ay alışı olan ${bos.length} lokasyonda bu ay miktar yok: ${liste(acik, 8)}.`, 'cng', 'Alış gerçekten yoksa "Doğru, eksik değil" deyin.', true);
    }
    const elleC = donemR.filter((r) => r.elle);
    if (elleC.length) ekle('bilgi', 'cng', `${elleC.length} LNG/CNG satırında tutar elle girilmiş (formülden fark ${tl(u.sum(elleC, (r) => r.U - r.hesap))}).`, 'cng', liste(tek(elleC.map((r) => lokAd(r.row.lok))), 8));

    // ---------- Revize ----------
    const rev = h.revizeTum().filter((x) => x.rec.mDonem === ay);
    const adlar = new Set(ss.map((s) => s.ad));
    const revYok = rev.filter((x) => !adlar.has(x.rec.sirket));
    if (revYok.length) ekle('hata', 'revize', `${revYok.length} revize kaydının şirketi tanımlı değil; bu kayıtlar Kayıt'a girmez.`, 'revize', liste(tek(revYok.map((x) => x.rec.sirket || '(boş)'))));

    // ---------- Kayıt mutabakatı ----------
    const ic = ss.map((s) => h.icmal(ay, s.ad));
    const ob = h.odemeBotas(ay), oc = h.odemeCng(ay);
    const kB = u.sum(ic, (x) => x.botas.konutTL + x.botas.serbestTL) * k;
    const kC = u.sum(ic, (x) => u.sum(x.cng, (c) => c.tl)) * k;
    // Kayıt'ta taşıma satırları ve indirim yer almaz: fark bunlarla açıklanıyorsa hata değildir
    const acikB = (tasima - indirim) * k;
    const farkB = ob.toplam.B - kB, farkC = oc.toplam.donem - kC;
    const mutabakat = [
      { ad: 'Botaş dönem faturası', kayit: kB, odeme: ob.toplam.B, fark: farkB, tamam: Math.abs(farkB - acikB) < TOL, aciklama: Math.abs(acikB) >= TOL ? `Fark taşıma / indirim satırlarından (${tl(acikB)}); bunlar muhasebe fişinde yer almaz.` : '' },
      { ad: 'LNG / CNG dönem faturası', kayit: kC, odeme: oc.toplam.donem, fark: farkC, tamam: Math.abs(farkC) < TOL, aciklama: '' },
    ];
    if (!mutabakat[0].tamam) ekle('hata', 'kayit', `Kayıt ile Ödemeler arasında Botaş dönem faturası farkı var: ${tl(farkB - acikB)}.`, 'kayit');
    if (!mutabakat[1].tamam) ekle('hata', 'kayit', `Kayıt ile Ödemeler arasında LNG/CNG dönem faturası farkı var: ${tl(farkC)}.`, 'kayit', 'Çoğunlukla şirketi tanımlı olmayan bir lokasyondan kaynaklanır.');
    // bilgi: bu muhasebe dönemine giren Botaş revize faturaları, önceki ayın ödemesindeki fiyat farkıyla yakın olmalı
    let revizeKars = null;
    if (pmVar) {
      const revB = u.sum(rev.filter((x) => u.trUpper(x.rec.ted) === 'BOTAŞ'), (x) => x.h.kdvli);
      const odG = h.odemeBotas(pm).toplam.G;
      if (revB || odG) revizeKars = { ay, pm, revize: revB, odeme: odG, fark: revB - odG, oran: odG ? revB / odG - 1 : null, sayi: rev.filter((x) => u.trUpper(x.rec.ted) === 'BOTAŞ').length };
    }

    // ---------- Kapanış ----------
    if (GT.takip) {
      // v27: konular şirketlere ve "Tümü"ne göre; yalnız tamamlananlar sayılır (devam edenler ayrıca yazılır)
      const p = GT.takip.ilerleme(ay);
      if (p.toplam && p.dolu < p.toplam) ekle('bilgi', 'kapanis', `Kapanış konuları: ${p.dolu} / ${p.toplam} tamamlandı (%${Math.round(p.oran * 100)})${p.devam ? `, ${p.devam} devam ediyor` : ''}.`, 'takip');
    }
    return { bulgular: l, mutabakat, revizeKars };
  }

  /** Ayın kontrolü: { bulgular: [{ sev, grup, m, git, ayrinti, kabul, anahtar, onay, eksik }], sayim: { hata, uyari, bilgi, onay, eksik }, … } */
  K.calistir = function (ay) {
    const app = GT.app;
    const t = GT.h.bellek ? GT.h.bellek('kontrol|' + ay, () => hesapla(ay)) : hesapla(ay);
    const kilitli = !!(app && app.ayKilitli && app.ayKilitli(ay));
    const d = GT.S.donem[ay], onay = (d && d.kontrolOnay) || {};
    const l = t.bulgular.slice();
    // v64: Fiyatlar'da kaydedilmemiş Botaş fiyatı (bellekteki taslak; kayıtlı veri değişmediği için önbelleğe girmez)
    const tb = GT.fiyatTaslak ? GT.fiyatTaslak.bekleyen(ay).length : 0;
    if (tb) l.unshift({ sev: 'uyari', grup: 'fiyat', m: `Fiyatlar sayfasında ${tb} kullanım amacının Botaş fiyatı değiştirildi ama kaydedilmedi.`, git: 'fiyatlar', ayrinti: 'Fiyatlar › Botaş birim fiyatları: kontrol edip 💾 Kaydet\'e basın.', kabul: false, anahtar: 'fiyat|taslak' });
    // eksik: hata her zaman; uyarı yalnız kilitlenmemiş ayda ve "doğru" diye işaretlenmediyse
    const bulgular = l.map((b) => {
      const ok = b.kabul && !!onay[b.anahtar];
      return Object.assign({}, b, { onay: ok, eksik: !ok && (b.sev === 'hata' || (b.sev === 'uyari' && !kilitli)) });
    });
    const say = (f) => bulgular.filter(f).length;
    return {
      ay, bulgular, mutabakat: t.mutabakat, revizeKars: t.revizeKars, kilitli,
      sayim: { hata: say((b) => b.sev === 'hata'), uyari: say((b) => b.sev === 'uyari' && !b.onay), bilgi: say((b) => b.sev === 'bilgi'), onay: say((b) => b.onay), eksik: say((b) => b.eksik) },
    };
  };

  /** Ana sayfa uyarı kutusu için: giderilmesi gereken bulgular (hatalar her zaman; uyarılar yalnız açık ayda) */
  K.onemli = function (ay) {
    return K.calistir(ay).bulgular.filter((b) => b.eksik);
  };

  /** Sayfa başlığına konan durum düğmesi (app.baslik araç tanımı). v64: eksik yoksa yeşil, varsa kırmızı ve yanıp söner */
  K.dugme = function (ay) {
    const s = K.calistir(ay).sayim;
    return {
      html: s.eksik ? `<span class="kn-nokta hata"></span>Kontrol · ${s.eksik} eksik` : '<span class="kn-nokta tamam"></span>Kontrol ✓',
      tip: 'kn-btn ' + (s.eksik ? 'eksik' : 'tamam'),
      ipucu: s.eksik ? `Veri kontrolü: ${s.eksik} eksik var (${s.hata} hata, ${s.uyari} uyarı). Tıklayınca liste açılır.` : `Veri kontrolü: eksik yok${s.bilgi ? ` (${s.bilgi} bilgi)` : ''}`,
      tik: () => K.ac(ay),
    };
  };

  const SEV = { hata: { ad: 'hata', ik: '●' }, uyari: { ad: 'uyarı', ik: '▲' }, bilgi: { ad: 'bilgi', ik: 'i' } };
  K.mutabakatHtml = function (r) {
    let h = `<div class="tablo-kap"><table class="pn-tablo kn-mut"><thead><tr><th>Kontrol <small>KDV dahil TL</small></th><th>Kayıt (muhasebe)</th><th>Ödemeler</th><th>Fark</th><th>Durum</th></tr></thead><tbody>`;
    for (const m of r.mutabakat) {
      h += `<tr><th>${u.esc(m.ad)}${m.aciklama ? `<small>${u.esc(m.aciklama)}</small>` : ''}</th><td>${u.fmt(m.kayit, 2)}</td><td>${u.fmt(m.odeme, 2)}</td><td>${Math.abs(m.fark) < 0.005 ? '0,00' : u.fmt(m.fark, 2)}</td><td class="${m.tamam ? 'kn-tamam' : 'kn-hata'}">${m.tamam ? '✓ tutuyor' : '✗ fark var'}</td></tr>`;
    }
    h += '</tbody></table></div>';
    if (r.revizeKars) {
      const x = r.revizeKars;
      h += `<p class="pn-not kn-not"><b>Karşılaştırma (bilgi):</b> ${u.ayAd(x.ay)} muhasebe dönemine girilen ${x.sayi} Botaş revize faturası <b>${u.fmt(x.revize, 2)} TL</b>; ${u.ayAd(x.pm)} ödemesindeki Botaş fiyat farkı <b>${u.fmt(x.odeme, 2)} TL</b>. Fark ${u.fmt(x.fark, 2)} TL${x.oran === null ? '' : ` (${u.fmtYuzde(x.oran, 1)})`}. Bu iki tutarın birbirine yakın olması beklenir; kaynakları ayrıdır (Revize sayfası · Botaş sayfası), birebir tutması gerekmez.</p>`;
    }
    return h;
  };

  /** "Veri Kontrolü" penceresi. v64: başta durum (kırmızı / yeşil), sonra giderilmesi gerekenler tek liste, en altta bölümler */
  K.ac = function (ay) {
    const r = K.calistir(ay), s = r.sayim, salt = GT.app && GT.app.salt;
    let kapat = null;
    const ek = r.bulgular.filter((b) => b.eksik);
    let h = '<div class="kn">';
    h += ek.length
      ? `<div class="kn-durum eksik" role="alert"><span class="kn-d-ik" aria-hidden="true">!</span><div class="kn-d-yazi"><b>${ek.length} eksik var</b><span>Aşağıdaki maddeleri giderin; hepsi giderilince bu alan ve Kontrol düğmesi yeşile döner.</span></div></div>`
      : `<div class="kn-durum tamam" role="status"><span class="kn-d-ik" aria-hidden="true">✓</span><div class="kn-d-yazi"><b>Eksik yok</b><span>${u.ayAd(ay)} girişleri bütün kontrollerden geçti${r.kilitli ? ' (kilitli ay: uyarılar eksik sayılmaz)' : ''}.</span></div></div>`;
    if (ek.length) {
      h += `<section class="kn-eksik"><h4>Giderilmesi gerekenler<small>${ek.length}</small></h4><ol>`;
      for (const x of ek) {
        h += `<li class="kn-e ${x.sev}"><span class="kn-e-ik" title="${SEV[x.sev].ad}" aria-label="${SEV[x.sev].ad}">${SEV[x.sev].ik}</span><div class="kn-m"><span class="kn-e-grup">${u.esc(G[x.grup])}</span>${u.esc(x.m)}${x.ayrinti ? `<small>${u.esc(x.ayrinti)}</small>` : ''}</div>`
          + `<div class="kn-e-is"><button type="button" class="btn kucuk ana" data-git="${x.git}">Düzelt →</button>${x.kabul && !salt ? `<button type="button" class="btn kucuk" data-onay="${u.esc(x.anahtar)}" title="Durum doğruysa (ör. alış gerçekten yoksa) işaretleyin; bu ay eksik sayılmaz">Doğru, eksik değil</button>` : ''}</div></li>`;
      }
      h += '</ol></section>';
    }
    h += '<section class="kn-gruplar"><h4>Bölümler</h4>';
    for (const g of Object.keys(G)) {
      const b = r.bulgular.filter((x) => x.grup === g), e = b.filter((x) => x.eksik).length;
      h += `<div class="kn-grup"><div class="kn-g-bas"><b>${u.esc(G[g])}</b><span class="kn-g-dur ${e ? 'eksik' : 'tamam'}">${e ? `${e} eksik` : '✓ tamam'}</span><button type="button" class="kn-git" data-git="${GRUP_GIT[g]}">${g === 'kapanis' ? 'Listeyi aç' : 'Sayfaya git'} →</button></div>`;
      for (const x of b.filter((y) => !y.eksik)) {
        h += `<div class="kn-b ${x.onay ? 'onay' : x.sev}"><span class="kn-ik" title="${x.onay ? 'doğru olarak işaretlendi' : SEV[x.sev].ad}">${x.onay ? '✓' : SEV[x.sev].ik}</span><div class="kn-m">${u.esc(x.m)}${x.onay ? '<small>Doğru olarak işaretlendi; bu ay eksik sayılmıyor.</small>' : x.ayrinti ? `<small>${u.esc(x.ayrinti)}</small>` : ''}</div>`
          + `${x.onay && !salt ? `<button type="button" class="btn kucuk" data-geri="${u.esc(x.anahtar)}">Geri al</button>` : ''}</div>`;
      }
      if (g === 'kayit') h += K.mutabakatHtml(r);
      h += '</div>';
    }
    h += `</section><p class="pn-not">● hata: sonucu yanlış yapar · ▲ uyarı: büyük olasılıkla eksik giriş · i bilgi: bilinmesi iyi olan. ${s.onay ? `${s.onay} uyarı doğru olarak işaretlendi. ` : ''}Kontroller her açılışta güncel veriden yeniden hesaplanır.</p></div>`;
    const ic = u.el(h);
    ic.addEventListener('click', (e) => {
      const o = e.target.closest('[data-onay], [data-geri]');
      if (o) {
        const app = GT.app;
        if (!app.anaKontrol('İşaretlemek için önce') || !app.kilitKontrol(ay)) return;
        const d = GT.store.donem(ay, true);
        if (o.dataset.onay !== undefined) (d.kontrolOnay = d.kontrolOnay || {})[o.dataset.onay] = true;
        else if (d.kontrolOnay) { delete d.kontrolOnay[o.dataset.geri]; if (!Object.keys(d.kontrolOnay).length) delete d.kontrolOnay; }
        GT.store.donemDegisti(ay);
        if (kapat) kapat(null);
        app.ciz();
        K.ac(ay);
        return;
      }
      const b = e.target.closest('[data-git]');
      if (!b) return;
      if (kapat) kapat(null);
      GT.app.git(b.dataset.git);
    });
    return u.modal({ baslik: `Veri kontrolü · ${u.ayAd(ay)}`, icerik: ic, genis: true, butonlar: [], acilinca: (c, kp) => { kapat = kp; } });
  };
})();
