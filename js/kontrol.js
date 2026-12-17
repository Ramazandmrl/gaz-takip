/* Gaz Takip Programı - veri kontrolü ve mutabakat (kayıt giren uzman için)
   Seçili ayın girişlerini tarar ve üç seviyede bulgu üretir:
   - hata  : sonucu yanlış yapar (eksik TÜFE, fiyatı olmayan miktar, Kayıt'a girmeyen satır, mutabakat farkı)
   - uyari : büyük olasılıkla eksik / hatalı giriş (miktarı girilmemiş şirket, geçen ay alışı olup bu ay boş lokasyon,
             diğer şirketlerden çok farklı Sm3 değişimi, devralınan Botaş fiyatı)
   - bilgi : bilinmesi iyi olan (elle girilen tutar / hizmet bedeli, sıradaki TÜFE, kapanış adımları)
   Mutabakat: Kayıt (muhasebe) dönem faturaları Ödemeler sayfasıyla kuruşu kuruşuna tutmalıdır.
   Ana sayfadaki uyarı kutusu yalnız hata ve uyarıları gösterir; tam liste "Veri Kontrolü" penceresindedir. */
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

  K.calistir = function (ay) {
    const h = GT.h, S = GT.S, app = GT.app, l = [];
    const ekle = (sev, grup, m, git, ayrinti) => l.push({ sev, grup, m, git: git || GRUP_GIT[grup], ayrinti: ayrinti || '' });
    const veri = GT.store.veriAylari();
    const d = S.donem[ay];
    const pm = u.ayKaydir(ay, -1), pmVar = veri.includes(pm);
    const cari = veri.length ? veri[veri.length - 1] : ay;
    const k = 1 + h.kdv();
    const ss = h.sirketler();
    const gec = S.ana.ayarlar.tufeGecikme === undefined ? 2 : S.ana.ayarlar.tufeGecikme;

    // ---------- TÜFE ve birim fiyatlar ----------
    const ka = h.tufeKaynakAy(ay);
    if (h.tufeUygulanan(ay) === null) ekle('hata', 'fiyat', `${u.ayAd(ka)} TÜFE endeksi girilmemiş; ${u.ayAd(ay)} hizmet bedelleri artışsız hesaplanıyor.`, 'tufe');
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
    if (!(d && d.botasFiyat && Object.keys(d.botasFiyat).length)) {
      const k0 = (S.ana.kategoriler || [])[0];
      const kaynak = k0 ? h.botasFiyat(ay, k0.ad).kaynak : null;
      ekle('uyari', 'fiyat', `Bu ay için Botaş birim fiyatı girilmedi; ${kaynak ? u.ayAd(kaynak) + ' fiyatları' : 'önceki fiyatlar'} kullanılıyor.`, 'fiyatlar', 'Fiyat değişmediyse Fiyatlar sayfasında "Devralınan fiyatları bu aya sabitle" ile onaylayın.');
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
    if (eksik.length) ekle('uyari', 'botas', `Botaş miktarı girilmemiş şirketler: ${eksik.map((s) => s.ad).join(', ')}`, 'botas');
    if (pmVar) {
      const q = ss.map((s) => ({ ad: s.ad, q1: h.botasDonem(ay, s.ad).sm3, q0: h.botasDonem(pm, s.ad).sm3 })).filter((x) => x.q0 > 0 && x.q1 > 0);
      if (q.length >= 3) {
        const rt = u.sum(q, (x) => x.q1) / u.sum(q, (x) => x.q0);
        for (const x of q) {
          const r = x.q1 / x.q0;
          if (r / rt >= SAPMA || r / rt <= 1 / SAPMA) ekle('uyari', 'botas', `${x.ad}: Botaş alışı geçen aya göre ${dy(r)}, tüm şirketlerde ${dy(rt)}. Miktarı kontrol edin.`, 'botas', `${u.ayAd(pm)} ${u.fmt(x.q0, 0)} Sm3 → ${u.ayAd(ay)} ${u.fmt(x.q1, 0)} Sm3`);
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
      if (bos.length) ekle('uyari', 'cng', `Geçen ay alışı olan ${bos.length} lokasyonda bu ay miktar yok: ${liste(acik, 8)}.`, 'cng', 'Alış gerçekten yoksa bir şey yapmanız gerekmez.');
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

    const say = (s) => l.filter((x) => x.sev === s).length;
    return { ay, bulgular: l, sayim: { hata: say('hata'), uyari: say('uyari'), bilgi: say('bilgi') }, mutabakat, revizeKars, kilitli: !!(app && app.kilitli && app.kilitli(ay)) };
  };

  /** Ana sayfa uyarı kutusu için: hatalar her zaman; uyarılar yalnız açık (kilitlenmemiş) ayda */
  K.onemli = function (ay) {
    const r = K.calistir(ay);
    return r.bulgular.filter((b) => b.sev === 'hata' || (b.sev === 'uyari' && !r.kilitli));
  };

  /** Sayfa başlığına konan durum düğmesi (app.baslik araç tanımı) */
  K.dugme = function (ay) {
    const s = K.calistir(ay).sayim, n = s.hata + s.uyari;
    return {
      html: `<span class="kn-nokta ${s.hata ? 'hata' : s.uyari ? 'uyari' : 'tamam'}"></span>${n ? `Kontrol · ${n}` : 'Kontrol ✓'}`,
      ipucu: `Veri kontrolü · ${s.hata} hata, ${s.uyari} uyarı, ${s.bilgi} bilgi`,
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

  /** "Veri Kontrolü" penceresi */
  K.ac = function (ay) {
    const r = K.calistir(ay), s = r.sayim;
    let kapat = null;
    const sonuc = s.hata ? `<b class="kn-hata">${s.hata} hata düzeltilmeli</b>` : s.uyari ? `<b class="kn-uyari">Hata yok; ${s.uyari} uyarıya bakın</b>` : '<b class="kn-tamam">✓ Sorun görünmüyor</b>';
    let h = `<div class="kn"><div class="kn-ozet">${sonuc}<span class="kn-say hata"><b>${s.hata}</b> hata</span><span class="kn-say uyari"><b>${s.uyari}</b> uyarı</span><span class="kn-say bilgi"><b>${s.bilgi}</b> bilgi</span>${r.kilitli ? '<span class="kn-kilit">🔒 kilitli ay</span>' : ''}</div>`;
    for (const g of Object.keys(G)) {
      const b = r.bulgular.filter((x) => x.grup === g);
      h += `<section class="kn-grup"><h4>${u.esc(G[g])}<button type="button" class="kn-git" data-git="${GRUP_GIT[g]}">${g === 'kapanis' ? 'Listeyi aç' : 'Sayfaya git'} →</button></h4>`;
      if (!b.length) h += '<div class="kn-b tamam"><span class="kn-ik">✓</span><div class="kn-m">Sorun görünmüyor</div></div>';
      for (const x of b) h += `<div class="kn-b ${x.sev}"><span class="kn-ik" title="${SEV[x.sev].ad}">${SEV[x.sev].ik}</span><div class="kn-m">${u.esc(x.m)}${x.ayrinti ? `<small>${u.esc(x.ayrinti)}</small>` : ''}</div>${x.git && x.git !== GRUP_GIT[g] ? `<button type="button" class="btn kucuk" data-git="${x.git}">Git →</button>` : ''}</div>`;
      if (g === 'kayit') h += K.mutabakatHtml(r);
      h += '</section>';
    }
    h += '<p class="pn-not">● hata: sonucu yanlış yapar · ▲ uyarı: büyük olasılıkla eksik giriş · i bilgi: bilinmesi iyi olan. Kontroller her açılışta güncel veriden yeniden hesaplanır.</p></div>';
    const ic = u.el(h);
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('[data-git]');
      if (!b) return;
      if (kapat) kapat(null);
      GT.app.git(b.dataset.git);
    });
    return u.modal({ baslik: `Veri kontrolü · ${u.ayAd(ay)}`, icerik: ic, genis: true, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: null }], acilinca: (c, kp) => { kapat = kp; } });
  };
})();
