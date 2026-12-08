/* Ana sayfa: yalnız ödeme rakamları ve onlara bağlı veriler (sade). Üç bölüm (kullanıcı istedi):
   1 ödemeler ve birim fiyatlar · 2 trend ve TÜFE · 3 hizmet bedelleri.
   Tutarlar milyon TL (6 sıfır atılmış, 2 ondalık; tam tutar fareyle üstüne gelince), tablolar küçük.
   Sağ üstte "Hızlı bilgi": güncel gaz birim fiyatı (Konut, serbest tüketici) ve uygulanan TÜFE;
   tıklanınca ayrıntı penceresi (GT.grafik.fiyatDetay: kademeler alt alta, aylar üstte, değişmeyen aylar birleşik;
   GT.grafik.tufeDetay).
   - üstte, doğrudan kâğıt üzerinde: ay şeridi (önceki aylar sağa doğru küçülerek, üstünde değişim oranı;
     "Yılın tamamı" aylar alt alta + alt toplam; "Önceki yıllar" yıllar yan yana: üstte yıllar ve yıl toplamı,
     yıllar seçilerek eklenip çıkarılır, sığmayınca yana kayar), hangi ay / yıl, ödenecek toplam ve 18 / 25 ödeme günleri.
     Şerit düğmeleri hep aynı yerde; "✕ Kapat" ve "Paylaş" tablonun sağ üst köşesinde sabit
   - seçili ayın (ya da yılın) Botaş ödemeleri şirket grubu → şirket, 18 / 25 ayrımıyla; yanında LNG/CNG ödemeleri tedarikçi bazında.
     Aylara / yıllara göre ayrıntı (şirket / tedarikçi seçimi, "Aylar" / "Yıllar yan yana") Ödemeler sayfasında (kullanıcı istedi)
   - trend (Botaş fiyatı / ödeme / Sm3), TÜFE değişimleri ve tedarikçi seçilerek LNG/CNG birim hizmet bedelleri
   Ana sayfadaki hiçbir tabloda ya da şeritte aya / rakama tıklamak sayfanın ayını değiştirmez (kullanıcı istedi);
   ay yalnız üstteki takvim ve ‹ › oklarıyla değişir.
   Her bölümün "Paylaş" menüsü: Tablo kopyala, Resim kopyala, WhatsApp (GT.paylas).
   Üstteki takvimden "yılın tamamı" seçilirse aynı sayfa o yılın toplamlarını gösterir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;

  function uyarilar(ay) {
    const h = GT.h, S = GT.S, l = [];
    const ka = h.tufeKaynakAy(ay);
    if (h.tufeUygulanan(ay) === null) l.push({ tip: 'kirmizi', m: `${u.ayAd(ka)} TÜFE endeksi girilmemiş; ${u.ayAd(ay)} hizmet bedelleri artışsız hesaplanıyor.`, git: 'tufe' });
    const d = S.donem[ay];
    const fiyatVar = d && d.botasFiyat && Object.keys(d.botasFiyat).length;
    if (!fiyatVar) {
      const k = (S.ana.kategoriler || [])[0];
      const kaynak = k ? h.botasFiyat(ay, k.ad).kaynak : null;
      l.push({ tip: '', m: `Bu ay için Botaş birim fiyatı girilmedi; ${kaynak ? u.ayAd(kaynak) + ' fiyatları' : 'önceki fiyatlar'} kullanılıyor.`, git: 'fiyatlar' });
    }
    const eksik = h.sirketler().filter((s) => !(d && d.botas && d.botas[s.ad] && (d.botas[s.ad].donem || []).some((x) => x.s1 || x.s2)));
    if (eksik.length) l.push({ tip: '', m: `Botaş miktarı girilmemiş şirketler: ${eksik.map((s) => s.ad).join(', ')}`, git: 'botas' });
    // ödenmemiş revize kaydı sayısı ana sayfada gösterilmez (kullanıcı istemedi; Revize sayfasında var)
    if (!GT.gh.ayarli()) l.push({ tip: 'mavi', m: 'GitHub yedeklemesi kurulmadı: veriler yalnızca bu cihazda. Telefondan erişim ve yedek için kurun.', git: 'ayarlar' });
    else if (GT.sync.durum === 'hata') l.push({ tip: 'kirmizi', m: 'Son senkron başarısız: ' + GT.sync.mesaj, git: 'ayarlar' });
    return l;
  }

  /** Ödeme kalemleri (taksit günleri + LNG/CNG) ve ödenme durumu */
  function odemeKalemleri(ay) {
    const h = GT.h;
    const ob = h.odemeBotas(ay), oc = h.odemeCng(ay);
    const kalemler = ob.taksitler.map((t, i) => {
      const liste = ob.satirlar.filter((s) => Math.abs(s.Jtk[i]) > 0.005);
      const odenen = liste.filter((s) => (h.odemeDurum(ay, h.odemeAnahtar('botas', s.sirket, i)) || {}).odendi);
      return { tarih: t.tarih, oran: t.oran, gun: t.gun, tutar: ob.toplam.Jtk[i], odenen: odenen.length, toplam: liste.length, kalan: u.sum(liste.filter((s) => !odenen.includes(s)), (s) => s.Jtk[i]) };
    });
    const cl = oc.satirlar.filter((s) => Math.abs(s.toplam) > 0.005);
    const codenen = cl.filter((s) => (h.odemeDurum(ay, h.odemeAnahtar('cng', s.ted, 0)) || {}).odendi);
    kalemler.push({ tarih: null, tutar: oc.toplam.toplam, odenen: codenen.length, toplam: cl.length, kalan: u.sum(cl.filter((s) => !codenen.includes(s)), (s) => s.toplam) });
    return kalemler;
  }
  /** Aylar boyunca kalemleri toplar (yıl görünümü için) */
  function kalemTopla(aylar) {
    let sonuc = null;
    for (const a of aylar) {
      const k = odemeKalemleri(a);
      if (!sonuc) { sonuc = k.map((x) => Object.assign({}, x)); }
      else k.forEach((x, i) => { if (!sonuc[i]) return; sonuc[i].tutar += x.tutar; sonuc[i].odenen += x.odenen; sonuc[i].toplam += x.toplam; sonuc[i].kalan += x.kalan; });
    }
    return sonuc || [];
  }
  /** Ödeme kaleminin durumu: sınıf (odendi / gecikti / bekliyor / yok) ve kısa yazı.
      Ödenmemiş kalem için yazı yok: ana sayfada "bekliyor" ifadesi gösterilmez (kullanıcı istemedi) */
  function durumBilgi(k, tarih) {
    const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
    if (!k.toplam) return { s: 'yok', y: 'ödeme yok' };
    if (k.odenen === k.toplam) return { s: 'odendi', y: '✔ ödendi' };
    if (tarih && tarih < bugun) return { s: 'gecikti', y: `gecikti · ${k.odenen}/${k.toplam} ödendi` };
    return { s: 'bekliyor', y: k.odenen ? `${k.odenen}/${k.toplam} ödendi` : '' };
  }

  /** Kapanış takip ilerlemesi */
  function kapanis(ay) {
    const sut = GT.S.ana.takipSutunlari || [];
    const d = GT.S.donem[ay];
    const ss = GT.h.sirketler();
    const toplam = ss.length * sut.length;
    const dolu = u.sum(ss, (s) => sut.filter((c) => String((d && d.takip && d.takip[s.ad] && d.takip[s.ad][c]) || '').trim()).length);
    return { toplam, dolu, oran: toplam ? dolu / toplam : 0 };
  }

  // ---------------- veri ----------------
  function donemToplam(aylar) {
    const h = GT.h;
    const t = { botas: 0, cng: 0 };
    for (const a of aylar) { t.botas += h.odemeBotas(a).toplam.J; t.cng += h.odemeCng(a).toplam.toplam; }
    t.toplam = t.botas + t.cng;
    return t;
  }
  // ---------------- görünüm parçaları ----------------
  // Ana sayfada tutarlar milyon TL (6 sıfır atılmış, 2 ondalık); tam tutar fareyle üstüne gelince görünür
  const tl = (v) => u.fmt(v, 0);
  const mn = (v) => u.fmtMn(v);
  const tam = (v) => `title="${tl(v)} TL"`;
  /** Rakamın üstündeki küçük ▲▼ (önceki değere göre); değişmediyse boş */
  const dgUst = (v, o) => {
    if (!o || typeof v !== 'number' || typeof o !== 'number') return '';
    const f = v / o - 1;
    if (Math.abs(f) < 5e-4) return '';
    return `<span class="dg ${f > 0 ? 'artis' : 'azalis'}">${f > 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(f), 1)}</span>`;
  };
  const degisim = (v, o) => {
    if (!o || typeof v !== 'number') return '';
    const f = v / o - 1;
    if (Math.abs(f) < 0.0005) return '<span class="soluk">≈ aynı</span>';
    return `<span class="${f > 0 ? 'artis' : 'azalis'}">${f > 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(f), 1)}</span>`;
  };
  const donemYazi = (ay, yil) => (yil ? yil + ' toplamı' : u.ayAd(ay));
  /** Taksit kolonu başlığı: "18 Ara · %70" (yıl görünümünde "%70 · 18'i") */
  const taksitBaslik = (x, yil) => (yil ? `%${Math.round(x.oran * 100)} · ${x.gun}'i` : `${x.tarih.getDate()} ${u.AYLAR[x.tarih.getMonth()].slice(0, 3)} · %${Math.round(x.oran * 100)}`);

  const iki = (m) => String(m).padStart(2, '0');
  const listeOku = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.map(String) : []; } catch (e) { return []; } };
  const listeYaz = (k, l) => localStorage.setItem(k, JSON.stringify(l));

  // ---- ay şeridi: seçili ay ve geriye doğru gidilen aylar, sağa doğru küçülerek; "Yılın tamamı" dikey liste + alt toplam;
  //      "Önceki yıllar": yıllar yan yana (üstte yıllar ve yıl toplamı, aylar alt alta) ----
  const SERIT_ANAHTAR = 'gt.panelSerit';
  const YIL_GIZLI = 'gt.panelYilGizli';
  /** { n: yatay şeritteki önceki ay sayısı, yil: "Yılın tamamı" açık mı, yillar: "Önceki yıllar" (yıllar yan yana) açık mı }
      Saklanan değer: '0', ay sayısı, 'yil' ya da 'yillar' (eski 'yil:2025' de 'yillar' sayılır) */
  const seritDurum = () => {
    const v = localStorage.getItem(SERIT_ANAHTAR) || '0';
    if (v === 'yillar' || /^yil:\d{4}$/.test(v)) return { n: 0, yil: false, yillar: true };
    if (v === 'yil') return { n: 0, yil: true, yillar: false };
    const n = parseInt(v, 10);
    return { n: n > 0 ? n : 0, yil: false, yillar: false };
  };
  const seritYaz = (v) => localStorage.setItem(SERIT_ANAHTAR, String(v));
  /** Seçili ayın yılı ve öncesinde verisi olan yıllar (en yeni başta) */
  const tumYillar = (ay) => Array.from(new Set(GT.store.veriAylari().filter((a) => a <= ay).map((a) => a.slice(0, 4)))).sort().reverse();
  /** "Önceki yıllar"da gösterilen yıllar: kapatılanlar dışındakiler (hepsi kapatılamaz; yeni yıl kendiliğinden gelir) */
  const seciliYillar = (ay) => { const tum = tumYillar(ay), giz = listeOku(YIL_GIZLI); const l = tum.filter((y) => !giz.includes(y)); return l.length ? l : tum; };
  /** "Yılın tamamı": seçili aydan Ocak'a kadar (Ocak'ta son 12 ay) */
  const yilTamamiN = (ay) => { const n = +ay.slice(5) - 1; return n > 0 ? n : 11; };
  function seritAylari(ay, yil, aylar) {
    if (yil) return aylar.slice().reverse();
    const sd = seritDurum();
    if (sd.yillar) return [];
    const n = sd.yil ? yilTamamiN(ay) : sd.n;
    if (!n) return [];
    const veri = GT.store.veriAylari(), l = [ay];
    for (let i = 1; i <= n; i++) { const a = u.ayKaydir(ay, -i); if (!veri.includes(a)) break; l.push(a); }
    return l;
  }

  /** Sağ üstte "Hızlı bilgi": güncel gaz birim fiyatı (Konut, serbest tüketici) ve uygulanan TÜFE; tıklanınca ayrıntı açılır */
  function hizliBilgi(ay, yil, aylar) {
    const H = GT.h, son = yil ? aylar[aylar.length - 1] : ay;
    const kisa = (a) => `${u.AYLAR[+a.slice(5) - 1].slice(0, 3)} ${a.slice(0, 4)}`;
    const fiyatlar = GT.grafik.anaKademeler().map((k) => {
      const f = GT.grafik.fiyatOzet(k.id, son);
      const dg = f.onc === null ? '' : degisim(f.v, f.onc);
      const not = f.hepAyni ? 'dönem boyunca değişmedi' : `son değişim ${kisa(f.beri)} ${dg}`;
      return `<button type="button" class="hb-oge" data-hb="fiyat" title="Bütün kademelerin aylara göre fiyatları"><span class="hb-ad">${u.esc(k.ad)}${k.alt ? `<small>${u.esc(k.alt)}</small>` : ''}</span><span class="hb-deger">${f.v === null ? '–' : u.fmt(f.v, 4)}</span><span class="hb-not">${not}</span><span class="hb-ok" aria-hidden="true">›</span></button>`;
    }).join('');
    const uyg = H.tufeUygulanan(son), kaynak = H.tufeKaynakAy(son);
    return `<aside class="hizli-bilgi" aria-label="Hızlı bilgi">
      <div class="hb-bas">Hızlı bilgi <span>${u.esc(u.ayAd(son))}</span></div>
      <div class="hb-kutu fiyat"><div class="hb-grup">Gaz birim fiyatı <small>TL/Sm3 · ÖTV hariç</small></div>${fiyatlar}</div>
      <div class="hb-kutu"><div class="hb-grup">TÜFE <small>hizmet bedeline uygulanan</small></div>
      <button type="button" class="hb-oge tufe" data-hb="tufe" title="TÜFE ayrıntısı: endeksler ve uygulandığı aylar"><span class="hb-ad">${u.esc(u.AYLAR[+son.slice(5) - 1])}<small>${u.esc(u.ayAd(kaynak))} TÜFE · n-2</small></span><span class="hb-deger">${uyg === null ? 'girilmedi' : u.fmtYuzde(uyg, 2)}</span><span class="hb-not">${uyg === null ? 'TÜFE sayfasından girin' : `hizmet çarpanı × ${u.fmt(1 + uyg, 4)}`}</span><span class="hb-ok" aria-hidden="true">›</span></button></div>
      <div class="hb-ipucu">ayrıntı için tıklayın</div></aside>`;
  }

  /** Üst bölüm: ay şeridi; solda dönem ve ödenecek toplam, ortada 18 / 25 ödeme günleri ve LNG/CNG, sağ üstte hızlı bilgi */
  function ustBolum(ay, yil, aylar) {
    const h = GT.h;
    const t = donemToplam(aylar);
    const kalem = yil ? kalemTopla(aylar) : odemeKalemleri(ay);
    const tk = h.taksitler(ay);
    const kaydir = GT.S.ana.ayarlar.odemeAyKaydir === undefined ? 1 : GT.S.ana.ayarlar.odemeAyKaydir;
    const veri = GT.store.veriAylari();
    const toplamlar = new Map();
    const T = (a) => { if (!toplamlar.has(a)) toplamlar.set(a, donemToplam([a])); return toplamlar.get(a); };
    // sol
    let not;
    if (yil) {
      const aylik = aylar.map((a) => ({ a, v: T(a).toplam }));
      const enY = aylik.reduce((m, x) => (x.v > m.v ? x : m), aylik[0]);
      const enD = aylik.reduce((m, x) => (x.v < m.v ? x : m), aylik[0]);
      not = `${u.ayAd(aylar[0])} – ${u.ayAd(aylar[aylar.length - 1])} alışları<br>aylık ortalama <b>${mn(t.toplam / aylar.length)}</b> mn TL<br>en yüksek ${u.ayAd(enY.a)} <b>${mn(enY.v)}</b> · en düşük ${u.ayAd(enD.a)} <b>${mn(enD.v)}</b>`;
    } else {
      const onc = u.ayKaydir(ay, -1);
      const o = veri.includes(onc) ? T(onc).toplam : null;
      not = `${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(u.ayKaydir(ay, kaydir))}`
        + (o === null ? '' : `<br>önceki aya göre ${degisim(t.toplam, o)} <span class="soluk" ${tam(o)}>(${u.ayAd(onc)}: ${mn(o)} mn)</span>`);
    }
    const baslik = yil ? u.esc(yil) : `${u.esc(u.AYLAR[+ay.slice(5) - 1])} ${ay.slice(0, 4)}`;
    const sol = `<div class="hero-sol">
      <div class="ust-et">${yil ? `Ödenecek toplam · ${aylar.length} ay` : 'Ödenecek toplam'}</div>
      <h1 class="hero-ay">${baslik}</h1>
      <div class="hero-tutar" ${tam(t.toplam)}>${mn(t.toplam)} <small>mn TL</small></div>
      <div class="hero-not">${not}</div></div>`;
    // sağ: ödeme günleri; ödenmemiş ilk gün kırmızı
    let siradakiVar = false;
    const plan = tk.map((x, i) => {
      const k = kalem[i] || { tutar: 0, odenen: 0, toplam: 0 };
      const d = durumBilgi(k, yil ? null : x.tarih);
      const oran = Math.round(x.oran * 100);
      let sinif = d.s;
      if (!yil && d.s === 'bekliyor' && !siradakiVar) { sinif += ' siradaki'; siradakiVar = true; }
      if (d.s === 'gecikti') siradakiVar = true;
      const tarih = yil ? `%${oran} ödemeleri` : `${x.tarih.getDate()} ${u.AYLAR[x.tarih.getMonth()]}`;
      const alt = yil ? `her ayın ${x.gun}'i · Botaş` : `${u.gunAd(x.tarih).toLocaleLowerCase('tr')} · %${oran} Botaş`;
      return { sinif, tarih, alt, tutar: k.tutar, durum: d.y, tamTarih: yil ? tarih : `${tarih} ${x.tarih.getFullYear()}` };
    });
    const kc = kalem[tk.length] || { tutar: 0, odenen: 0, toplam: 0 };
    const dc = durumBilgi(kc, null);
    plan.push({ sinif: 'lng ' + dc.s, tarih: 'LNG / CNG', alt: 'tedarikçi ödemeleri', tutar: t.cng, durum: yil ? '' : dc.y, tamTarih: 'LNG / CNG' });
    const satirlar = plan.map((p) => `<div class="os ${p.sinif}"><div class="os-tarih">${u.esc(p.tarih)}</div><div class="os-tutar" ${tam(p.tutar)}>${mn(p.tutar)}</div><div class="os-alt">${u.esc(p.alt)}</div><div class="os-durum">${u.esc(p.durum)}</div></div>`);

    // ay şeridi: önceki aylar yatayda; yılın tamamı (ya da yıl görünümü) dikey tablo + alt toplam; önceki yıllar yan yana
    const sl = seritAylari(ay, yil, aylar);
    const sd = seritDurum();
    const tamAktif = !yil && sd.yil;
    const tyl = tumYillar(ay);
    const yillarAktif = !yil && sd.yillar && tyl.length > 1;
    const dikey = !!yil || tamAktif;
    const sy = yillarAktif ? seciliYillar(ay) : [];
    const geriVar = !yil && !tamAktif && !yillarAktif && veri.includes(u.ayKaydir(ay, -Math.max(1, sl.length)));
    const ogeler = dikey ? '' : sl.map((a, i) => {
      const v = T(a).toplam, p = u.ayKaydir(a, -1);
      const o = veri.includes(p) ? T(p).toplam : null;
      const f = Math.max(0.5, Math.pow(0.9, i));
      // yıl yalnız ilk ayda ve yıl değişince yazılır (yıl görünümünde yıl büyük başlıkta)
      const yilYaz = !yil && (i === 0 || sl[i - 1].slice(0, 4) !== a.slice(0, 4));
      const ad = u.AYLAR[+a.slice(5) - 1] + (yilYaz ? ' ' + a.slice(0, 4) : '');
      const dg = o === null ? '' : degisim(v, o).replace(/([▲▼]) %/, '$1%');
      return `<div class="serit-ay" data-ay="${a}" style="--o:${f.toFixed(3)}" title="${u.esc(u.ayAd(a))}: ${tl(v)} TL"><span class="sa-d">${dg}</span><span class="sa-ad">${u.esc(ad)}</span><span class="sa-t">${mn(v)}</span></div>`;
    }).join('');
    // dikey: aylar alt alta (en yakın ay üstte), Botaş / LNG-CNG / toplam ve önceki aya göre değişim; altta toplam
    let dikeyHtml = '';
    if (dikey && sl.length) {
      const top = { botas: 0, cng: 0, toplam: 0 };
      const govde = sl.map((a) => {
        const x = T(a), p = u.ayKaydir(a, -1);
        top.botas += x.botas; top.cng += x.cng; top.toplam += x.toplam;
        const sec = !yil && a === ay;
        return `<tr data-ay="${a}" class="${sec ? 'secili' : ''}"${sec ? ' title="Seçili ay"' : ''}><th>${u.esc(u.ayAd(a))}</th><td ${tam(x.botas)}>${mn(x.botas)}</td><td ${tam(x.cng)}>${mn(x.cng)}</td><td class="top" ${tam(x.toplam)}>${mn(x.toplam)}</td><td class="dg">${veri.includes(p) ? degisim(x.toplam, T(p).toplam) : ''}</td></tr>`;
      }).join('');
      dikeyHtml = `<div class="serit-dikey"><table class="yil-liste"><thead><tr><th>Ay</th><th>Botaş (mn TL)</th><th>LNG / CNG (mn TL)</th><th>Toplam (mn TL)</th><th title="Önceki aya göre değişim">Değişim</th></tr></thead>
        <tbody>${govde}</tbody><tfoot><tr><th>Toplam<small>${sl.length} ay</small></th><td ${tam(top.botas)}>${mn(top.botas)}</td><td ${tam(top.cng)}>${mn(top.cng)}</td><td class="top" ${tam(top.toplam)}>${mn(top.toplam)}</td><td></td></tr></tfoot></table></div>`;
    }
    // önceki yıllar: yıllar yan yana (en yeni solda), hemen altında yıl toplamı; aylar alt alta (Aralık üstte); değer toplam ödeme
    const yilAylari = (y) => veri.filter((a) => a.slice(0, 4) === y && a <= ay);
    const yilAraligi = (y) => {
      const l = yilAylari(y), k = (a) => u.AYLAR[+a.slice(5) - 1].slice(0, 3);
      return !l.length ? '' : l.length === 1 ? k(l[0]) : `${k(l[0])}–${k(l[l.length - 1])}`;
    };
    const oncekiYilAyi = (a) => `${+a.slice(0, 4) - 1}${a.slice(4)}`;
    const yilSatirlari = () => {
      const l = [];
      for (let m = 12; m >= 1; m--) {
        const hc = sy.map((y) => { const a = `${y}-${iki(m)}`; return a <= ay && veri.includes(a) ? a : null; });
        if (hc.some(Boolean)) l.push({ m, hc });
      }
      return l;
    };
    let yillarHtml = '';
    if (yillarAktif) {
      const govde = yilSatirlari().map((r) => `<tr><th>${u.AYLAR[r.m - 1]}</th>` + r.hc.map((a) => {
        if (!a) return '<td class="bos">–</td>';
        const x = T(a), p = oncekiYilAyi(a), sec = a === ay;
        return `<td class="${sec ? 'secili' : ''}" title="${u.esc(u.ayAd(a))}${sec ? ' · seçili ay' : ''} · toplam ${tl(x.toplam)} TL · Botaş ${tl(x.botas)} · LNG/CNG ${tl(x.cng)}">${veri.includes(p) ? dgUst(x.toplam, T(p).toplam) : ''}${mn(x.toplam)}</td>`;
      }).join('') + '</tr>').join('');
      yillarHtml = `<div class="serit-dikey yillar-kap"><table class="yil-liste yil-yan" style="--n:${sy.length}"><thead>
        <tr><th>Ay · mn TL</th>${sy.map((y) => `<th data-y="${y}">${y}<small>${yilAraligi(y)}</small></th>`).join('')}</tr>
        <tr class="yil-top"><th>Toplam ödeme<small>yıl toplamı</small></th>${sy.map((y) => { const l = yilAylari(y), v = u.sum(l, (a) => T(a).toplam); return `<td ${tam(v)}>${mn(v)}<small>${l.length} ay</small></td>`; }).join('')}</tr></thead>
        <tbody>${govde}</tbody></table></div>
        <div class="serit-not">Botaş + LNG/CNG ödemeleri, milyon TL, KDV dahil · en yeni yıl solda · ▲▼ önceki yılın aynı ayına göre · yılları seçerek ekleyip çıkarın, sığmayınca yana kaydırın</div>`;
    }
    // düğmeler hep aynı yerde (gerekmeyen soluk); "✕ Kapat" ve "Paylaş" sağda, tablo genişliğinde sabit
    const arac = yil
      ? '<span class="serit-et">aylara göre · en yakın ay üstte</span><span class="bosluk"></span>'
      : `<button type="button" class="serit-btn" data-s="geri" ${geriVar ? '' : 'disabled'} title="${tamAktif || yillarAktif ? 'Yılın tamamı / önceki yıllar açıkken kullanılmaz' : 'Bir önceki ayı şeride ekle'}">‹ Önceki ay</button>
         <button type="button" class="serit-btn ${tamAktif ? 'aktif' : ''}" data-s="yil" aria-pressed="${tamAktif}" title="${+ay.slice(5) > 1 ? 'Ocak ayına kadar tüm aylar, alt alta' : 'Son 12 ay, alt alta'}">Yılın tamamı</button>
         <button type="button" class="serit-btn ${yillarAktif ? 'aktif' : ''}" data-s="yillar" aria-pressed="${yillarAktif}" ${tyl.length > 1 ? '' : 'disabled'} title="${tyl.length > 1 ? 'Yıllar yan yana: üstte yıllar ve yıl toplamı' : 'Önceki yıl verisi yok'}">Önceki yıllar</button>
         <span class="bosluk"></span>
         <button type="button" class="serit-btn" data-s="kapat" ${sd.n || sd.yil || sd.yillar ? '' : 'disabled'} title="Önceki ayları / yılları gizle">✕ Kapat</button>`;
    const yilCip = yillarAktif
      ? `<div class="serit-yillar" role="group" aria-label="Gösterilen yıllar"><span class="et">Yıllar</span>`
        + tyl.map((y) => { const on = sy.includes(y); return `<button type="button" class="kd-cip ${on ? 'aktif' : ''}" data-yil="${y}" aria-pressed="${on}" title="${on ? (sy.length > 1 ? 'Tablodan çıkar' : 'En az bir yıl gösterilir') : 'Tabloya ekle'}">${y} <small>${yilAraligi(y)}</small></button>`; }).join('') + '</div>'
      : '';
    const sec = u.el(`<section class="ana-ust">
      <div class="ay-serit"><div class="serit-arac">${arac}</div>${yilCip}${yillarAktif ? yillarHtml : dikey ? dikeyHtml : sl.length ? `<div class="serit-aylar">${ogeler}</div>` : ''}</div>
      ${sol}<div class="odeme-liste">${satirlar.join('')}</div>${hizliBilgi(ay, yil, aylar)}</section>`);

    // paylaş: ödeme planı (+ şeritteki aylar); tutarlar ekrandaki gibi milyon TL
    const model = () => {
      const bolumler = [{
        baslik: 'Ödeme planı',
        kolonlar: [{ ad: 'Ödeme' }, { ad: 'Açıklama', sol: true }, { ad: 'Tutar (mn TL)' }].concat(yil ? [] : [{ ad: 'Durum', sol: true }]),
        satirlar: plan.map((p) => ({ tip: /siradaki|gecikti/.test(p.sinif) ? 'vurgu' : '', h: [p.tamTarih, p.alt, mn(p.tutar)].concat(yil ? [] : [p.durum]) }))
          .concat([{ tip: 'toplam', h: ['Toplam', '', mn(t.toplam)].concat(yil ? [] : ['']) }]),
      }];
      if (yillarAktif) {
        const yt = (y) => u.sum(yilAylari(y), (a) => T(a).toplam);
        bolumler.push({
          baslik: 'Yıllar yan yana · toplam ödeme (Botaş + LNG/CNG)',
          kolonlar: [{ ad: 'Ay' }].concat(sy.map((y) => ({ ad: `${y} (mn TL)` }))),
          satirlar: [{ tip: 'grup', h: ['Yıl toplamı'].concat(sy.map((y) => `${mn(yt(y))}`)) }]
            .concat(yilSatirlari().map((r) => ({ h: [u.AYLAR[r.m - 1]].concat(r.hc.map((a) => {
              if (!a) return { y: '–', soluk: true };
              const p = oncekiYilAyi(a);
              return Object.assign({ y: mn(T(a).toplam), vurgu: a === ay }, veri.includes(p) ? GT.paylas.degisim(T(a).toplam, T(p).toplam) : {});
            })) }))),
        });
      } else if (sl.length) {
        bolumler.push({
          baslik: yil ? 'Aylara göre ödenecek' : tamAktif ? 'Yılın tamamı · aylara göre' : 'Önceki aylarla',
          kolonlar: [{ ad: 'Ay' }, { ad: 'Botaş (mn TL)' }, { ad: 'LNG / CNG (mn TL)' }, { ad: 'Toplam (mn TL)' }],
          satirlar: sl.map((a) => {
            const x = T(a), p = u.ayKaydir(a, -1);
            return { tip: !yil && a === ay ? 'vurgu' : '', h: [u.ayAd(a), mn(x.botas), mn(x.cng), Object.assign({ y: mn(x.toplam) }, veri.includes(p) ? GT.paylas.degisim(x.toplam, T(p).toplam) : {})] };
          }).concat(dikey ? [{ tip: 'toplam', h: [`Toplam (${sl.length} ay)`, mn(u.sum(sl, (a) => T(a).botas)), mn(u.sum(sl, (a) => T(a).cng)), mn(u.sum(sl, (a) => T(a).toplam))] }] : []),
        });
      }
      return {
        ust: GT.ozet.baslik(),
        baslik: `${yil || `${u.AYLAR[+ay.slice(5) - 1]} ${ay.slice(0, 4)}`} ödemeleri`,
        alt: yil ? `${u.ayAd(aylar[0])} – ${u.ayAd(aylar[aylar.length - 1])} alışları · milyon TL, KDV dahil · toplam ${mn(t.toplam)} mn TL`
          : `${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(u.ayKaydir(ay, kaydir))} · milyon TL, KDV dahil`,
        bolumler,
        dosya: `odeme-ozeti-${yil || ay}`,
      };
    };
    sec.querySelector('.serit-arac').appendChild(GT.paylas.buton(model));
    // yıllar tablosu sığmayıp yana kayınca ay sütunu zeminli sabit kalır
    const yk = sec.querySelector('.yillar-kap');
    if (yk && window.ResizeObserver) new ResizeObserver(() => yk.classList.toggle('kayar', yk.scrollWidth > yk.clientWidth + 1)).observe(yk);
    // şerit genişliğe sığmazsa tümünü orantılı küçült (yan kaydırma olmasın)
    const sa = sec.querySelector('.serit-aylar');
    if (sa && window.ResizeObserver) {
      let sonG = 0;
      const sigdir = () => {
        let o = 1;
        sa.style.setProperty('--olc', '1');
        // değişim yazıları orantılı küçülmediği için birkaç adımda yaklaş; çok darda (telefon) yan kaydırma kalır
        for (let i = 0; i < 6 && sa.scrollWidth > sa.clientWidth + 1 && o > 0.6; i++) {
          o = Math.max(0.6, o * (sa.clientWidth / sa.scrollWidth) * 0.96);
          sa.style.setProperty('--olc', o.toFixed(3));
        }
      };
      new ResizeObserver((g) => { const w = Math.round(g[0].contentRect.width); if (w && w !== sonG) { sonG = w; sigdir(); } }).observe(sec);
    }

    // hızlı bilgi: gaz birim fiyatı → kademeler × aylar penceresi; TÜFE → TÜFE ayrıntısı
    sec.querySelector('.hizli-bilgi').addEventListener('click', (e) => {
      const b = e.target.closest('[data-hb]');
      if (!b) return;
      const son = yil ? aylar[aylar.length - 1] : ay;
      if (b.dataset.hb === 'tufe') GT.grafik.tufeDetay(son); else GT.grafik.fiyatDetay(son);
    });
    sec.querySelector('.ay-serit').addEventListener('click', (e) => {
      // yıl düğmesi: tabloya ekle / çıkar (en az bir yıl kalır); eklenen yılın sütunu görünür olsun diye yana kaydırılır
      const yb = e.target.closest('[data-yil]');
      if (yb) {
        const y = yb.dataset.yil, ekle = !sy.includes(y), giz = listeOku(YIL_GIZLI);
        if (!ekle && sy.length <= 1) return;
        listeYaz(YIL_GIZLI, ekle ? giz.filter((x) => x !== y) : giz.concat(y));
        const yeni = ustBolum(ay, yil, aylar);
        sec.replaceWith(yeni);
        const kap = yeni.querySelector('.yillar-kap'), th = yeni.querySelector(`.yil-yan th[data-y="${y}"]`);
        if (ekle && kap && th) kap.scrollLeft = Math.max(0, th.offsetLeft - kap.querySelector('th').offsetWidth);
        return;
      }
      const b = e.target.closest('[data-s]');
      if (!b || b.disabled) return;
      if (b.dataset.s === 'geri') seritYaz(Math.max(1, sl.length));
      else if (b.dataset.s === 'yil') seritYaz(tamAktif ? 0 : 'yil');
      else if (b.dataset.s === 'yillar') seritYaz(yillarAktif ? 0 : 'yillar');
      else if (b.dataset.s === 'kapat') seritYaz(0);
      sec.replaceWith(ustBolum(ay, yil, aylar));
    });
    return sec;
  }

  // ---- ödeme kartları: seçili ayın (ya da yılın) Botaş ödemeleri şirket bazında, LNG/CNG ödemeleri tedarikçi bazında.
  //      Aylara / yıllara göre ayrıntı (seçim düğmeleri, "Aylar" / "Yıllar yan yana") Ödemeler sayfasında (GT.odemeAylik) ----
  /** Botaş ödemeleri şirket grubu → şirket, 18 / 25 taksit ayrımıyla (aylar boyunca toplanır) */
  function grupVerisi(aylar) {
    const h = GT.h;
    const son = aylar[aylar.length - 1];
    const n = h.taksitler(son).length;
    const sifir = () => Array.from({ length: n }, () => 0);
    const sirket = new Map();
    for (const a of aylar) for (const s of h.odemeBotas(a).satirlar) {
      const x = sirket.get(s.sirket) || { J: 0, t: sifir() };
      x.J += s.J;
      (s.Jtk || []).forEach((v, i) => { if (i < n) x.t[i] += v; });
      sirket.set(s.sirket, x);
    }
    const gruplar = h.odemeBotas(son).gruplar.map((g) => {
      const satirlar = g.satirlar.map((s) => { const x = sirket.get(s.sirket) || { J: 0, t: sifir() }; return { ad: s.sirket, tutar: x.J, tk: x.t }; });
      return { ad: GT.ozet.grupAdi(g), satirlar, tutar: u.sum(satirlar, (x) => x.tutar), tk: sifir().map((_, i) => u.sum(satirlar, (x) => x.tk[i])) };
    });
    return { gruplar, toplam: u.sum(gruplar, (g) => g.tutar), tk: sifir().map((_, i) => u.sum(gruplar, (g) => g.tk[i])) };
  }
  /** LNG/CNG ödemeleri tedarikçi bazında (en çok ödenen üstte); tekAy verilirse ödendi bilgisiyle */
  function tedarikciVerisi(aylar, tekAy) {
    const h = GT.h, m = new Map();
    for (const a of aylar) for (const s of h.odemeCng(a).satirlar) {
      const x = m.get(s.ted) || { ted: s.ted, toplam: 0 };
      x.toplam += s.toplam;
      m.set(s.ted, x);
    }
    const l = Array.from(m.values()).filter((x) => Math.abs(x.toplam) > 0.005).sort((a, b) => b.toplam - a.toplam);
    if (tekAy) for (const x of l) x.odendi = !!(h.odemeDurum(tekAy, h.odemeAnahtar('cng', x.ted, 0)) || {}).odendi;
    return l;
  }

  const ACIK_ANAHTAR = 'gt.panelGrupAcik';
  /** Botaş ödemeleri: şirket grubu satırları (+ / − ile şirketler açılır), ödenecek tutar ve 18 / 25 taksitleri */
  function botasKart(ay, yil, aylar) {
    const v = grupVerisi(aylar);
    const tk = GT.h.taksitler(aylar[aylar.length - 1]).slice(0, v.tk.length);
    let acik = [];
    try { acik = JSON.parse(localStorage.getItem(ACIK_ANAHTAR) || '[]'); } catch (e) { acik = []; }
    const tkHucre = (l) => l.map((x) => `<td class="tk" ${tam(x)}>${mn(x)}</td>`).join('');
    let govde = '';
    v.gruplar.forEach((g) => {
      const ac = acik.includes(g.ad);
      govde += `<tr class="grup-satir ${ac ? 'acik' : ''}" data-g="${u.esc(g.ad)}"><th><button class="ac-kapa" aria-expanded="${ac}" title="Şirketleri ${ac ? 'gizle' : 'göster'}">${ac ? '−' : '+'}</button>${u.esc(g.ad)} <span class="soluk kucuk daktilo">${g.satirlar.length} şirket</span></th><td ${tam(g.tutar)}>${mn(g.tutar)}</td>${tkHucre(g.tk)}</tr>`;
      for (const s of g.satirlar) govde += `<tr class="alt-satir ${ac ? '' : 'gizli'}" data-ust="${u.esc(g.ad)}"><th style="--renk:${u.sirketRenk(s.ad)}"><i class="renk-nokta"></i>${u.esc(s.ad)}</th><td ${tam(s.tutar)}>${mn(s.tutar)}</td>${tkHucre(s.tk)}</tr>`;
    });
    govde += `<tr class="genel"><th>Toplam</th><td ${tam(v.toplam)}>${mn(v.toplam)}</td>${tkHucre(v.tk)}</tr>`;
    const k = u.el(`<div class="kart kompakt botas-kart"><h3>Botaş ödemeleri <span class="soluk kucuk">${donemYazi(ay, yil)} · mn TL · KDV dahil</span>
      <span class="araclar"><button class="btn kucuk" data-i="hepsi">${acik.length >= v.gruplar.length ? 'Kapat' : 'Şirketleri aç'}</button><button class="btn kucuk" data-i="tam" title="Aylara / yıllara göre ayrıntı ve ödeme işaretleme Ödemeler sayfasında">Tam tablo →</button></span></h3>
      <div class="tablo-kap"><table class="mini-tablo"><thead><tr><th>Şirket grubu</th><th>Ödenecek</th>${tk.map((x) => `<th class="tk">${u.esc(taksitBaslik(x, yil))}</th>`).join('')}</tr></thead><tbody>${govde}</tbody></table></div></div>`);
    const model = () => ({
      ust: GT.ozet.baslik(), baslik: 'Botaş ödemeleri', alt: `${donemYazi(ay, yil)} · milyon TL, KDV dahil · dönem faturası + fiyat farkı`,
      bolumler: [{ kolonlar: [{ ad: 'Şirket' }, { ad: 'Ödenecek (mn TL)' }].concat(tk.map((x) => ({ ad: taksitBaslik(x, yil) }))),
        satirlar: v.gruplar.flatMap((g) => [{ tip: 'grup', h: [g.ad, mn(g.tutar)].concat(g.tk.map(mn)) }]
          .concat(g.satirlar.map((s) => ({ tip: 'alt', h: [{ y: s.ad, nokta: u.sirketRenk(s.ad) }, mn(s.tutar)].concat(s.tk.map(mn)) }))))
          .concat([{ tip: 'toplam', h: ['Toplam', mn(v.toplam)].concat(v.tk.map(mn)) }]) }],
      dosya: `botas-odemeleri-${yil || ay}`,
    });
    k.querySelector('.araclar').insertBefore(GT.paylas.buton(model), k.querySelector('[data-i=tam]'));
    const yaz = () => localStorage.setItem(ACIK_ANAHTAR, JSON.stringify(acik));
    k.addEventListener('click', (e) => {
      const g = e.target.closest('.grup-satir');
      if (g) {
        const ad = g.dataset.g;
        acik = acik.includes(ad) ? acik.filter((x) => x !== ad) : acik.concat(ad); yaz();
        const ac = acik.includes(ad);
        g.classList.toggle('acik', ac);
        const b = g.querySelector('.ac-kapa'); b.textContent = ac ? '−' : '+'; b.setAttribute('aria-expanded', ac); b.title = `Şirketleri ${ac ? 'gizle' : 'göster'}`;
        u.$$('.alt-satir', k).forEach((r) => { if (r.dataset.ust === ad) r.classList.toggle('gizli', !ac); });
        k.querySelector('[data-i=hepsi]').textContent = acik.length >= v.gruplar.length ? 'Kapat' : 'Şirketleri aç';
        return;
      }
      const b = e.target.closest('[data-i]');
      if (!b) return;
      if (b.dataset.i === 'tam') GT.app.git('odemeler');
      else if (b.dataset.i === 'hepsi') { acik = acik.length >= v.gruplar.length ? [] : v.gruplar.map((x) => x.ad); yaz(); GT.app.ciz(); }
    });
    return k;
  }

  /** LNG/CNG ödemeleri tedarikçi bazında; seçili ayda ödenen tedarikçide ✔ ("bekliyor" yazılmaz) */
  function cngKart(ay, yil, aylar) {
    const l = tedarikciVerisi(aylar, yil ? null : ay);
    const top = u.sum(l, (x) => x.toplam);
    const durum = (x) => (yil ? '' : x.odendi ? '<span class="durum-ik yesil" title="Ödendi">✔</span>' : '<span class="durum-ik" aria-hidden="true"></span>');
    let govde = l.map((x) => `<tr><th>${durum(x)}${u.esc(x.ted)}</th><td ${tam(x.toplam)}>${mn(x.toplam)}</td></tr>`).join('');
    if (!l.length) govde = '<tr><td colspan="2" class="soluk" style="text-align:left">Bu dönemde LNG/CNG alışı yok</td></tr>';
    else govde += `<tr class="genel"><th>Toplam</th><td ${tam(top)}>${mn(top)}</td></tr>`;
    const k = u.el(`<div class="kart kompakt cng-kart"><h3>LNG / CNG ödemeleri <span class="soluk kucuk">tedarikçi bazında · ${donemYazi(ay, yil)} · mn TL · KDV dahil</span><span class="araclar"><button class="btn kucuk" data-i="ayrinti" title="Dönem faturası / fiyat farkı ayrımı ve aylara / yıllara göre ayrıntı Ödemeler sayfasında">Ayrıntı →</button></span></h3>
      <div class="tablo-kap"><table class="mini-tablo"><thead><tr><th>Tedarikçi</th><th>Ödenecek</th></tr></thead><tbody>${govde}</tbody></table></div>
      <div class="kucuk soluk tablo-not">${yil ? '' : '<span class="durum-ik yesil">✔</span>ödendi · '}dönem faturası / fiyat farkı ayrımı ve aylara göre ayrıntı Ödemeler sayfasında</div></div>`);
    const model = () => ({
      ust: GT.ozet.baslik(),
      baslik: 'LNG / CNG ödemeleri',
      alt: `tedarikçi bazında · ${donemYazi(ay, yil)} · milyon TL, KDV dahil`,
      bolumler: [{
        kolonlar: [{ ad: 'Tedarikçi' }, { ad: 'Ödenecek (mn TL)' }].concat(yil ? [] : [{ ad: 'Durum', sol: true }]),
        satirlar: l.map((x) => ({ h: [x.ted, mn(x.toplam)].concat(yil ? [] : [x.odendi ? '✔ ödendi' : '']) }))
          .concat([{ tip: 'toplam', h: ['Toplam', mn(top)].concat(yil ? [] : ['']) }]),
      }],
      dosya: `lng-cng-odemeleri-${yil || ay}`,
    });
    k.querySelector('.araclar').insertBefore(GT.paylas.buton(model), k.querySelector('[data-i=ayrinti]'));
    k.querySelector('[data-i=ayrinti]').onclick = () => { GT.app.durum.odemeler = Object.assign(GT.app.durum.odemeler || {}, { odak: 'cng' }); GT.app.git('odemeler'); };
    return k;
  }

  function uyariKutusu(ay) {
    const uy = uyarilar(ay);
    if (!uy.length) return null;
    const ciddi = uy.some((x) => x.tip === 'kirmizi');
    const d = u.el(`<details class="uyari-ozet ${ciddi ? 'kirmizi' : ''}"><summary>⚠ ${uy.length} uyarı <span class="soluk">${u.esc(uy[0].m.slice(0, 70))}${uy[0].m.length > 70 ? '…' : ''}</span></summary><div class="uyarilar"></div></details>`);
    const k = d.querySelector('.uyarilar');
    uy.forEach((x) => { const e = u.el(`<div class="uyari-kutu ${x.tip}" style="cursor:pointer">${u.esc(x.m)} <u>Git →</u></div>`); e.onclick = () => GT.app.git(x.git); k.appendChild(e); });
    return d;
  }

  GT.sayfalar.panel = {
    yilDestek: true,
    ciz(kap, ay) {
      const app = GT.app;
      const veri = GT.store.veriAylari();
      let yil = app.yil;
      let aylar = yil ? veri.filter((a) => a.slice(0, 4) === yil) : [ay];
      if (yil && !aylar.length) { app.yil = null; yil = null; aylar = [ay]; app.ayDoldur(); }
      const kp = kapanis(ay), yz = Math.round(kp.oran * 100);
      app.baslik(kap, GT.ozet.baslik(), null, [
        yil ? null : { html: `<span class="mini-halka" style="--o:${yz}%"></span>Kapanış %${yz}`, ipucu: `Kapanış takip listesi · ${kp.dolu}/${kp.toplam} adım`, tik: () => app.popupAc('takip') },
        { yazi: '＋ Yeni ay aç', tik: () => app.yeniAy() },
        { yazi: 'Ödemeleri işaretle', tip: 'ana', tik: () => app.git('odemeler') },
      ]);
      const cari = veri.length ? veri[veri.length - 1] : app.sonAy();
      if (yil) {
        const n = u.el(`<div class="uyari-kutu mavi bilgi-serit"><b>${yil}</b> yılının toplamları gösteriliyor. <button class="btn kucuk">${u.ayAd(ay)} ayına dön</button></div>`);
        n.querySelector('button').onclick = () => app.ayDegistir(ay);
        kap.appendChild(n);
      } else if (ay !== cari) {
        const n = u.el(`<div class="uyari-kutu mavi bilgi-serit">Şu an <b>${u.ayAd(ay)}</b> görüntüleniyor. Cari (en son) ay <b>${u.ayAd(cari)}</b>. <button class="btn kucuk">Cari aya dön</button></div>`);
        n.querySelector('button').onclick = () => app.ayDegistir(cari);
        kap.appendChild(n);
      }
      if (!yil) { const uy = uyariKutusu(ay); if (uy) kap.appendChild(uy); }

      // ana sayfa üç bölüm (kullanıcı istedi): 1 ödemeler ve birim fiyatlar · 2 trend ve TÜFE · 3 hizmet bedelleri
      const b1 = bolum('1', 'Ödemeler ve birim fiyatlar', `${donemYazi(ay, yil)} · tutarlar milyon TL (6 sıfır atıldı) · KDV dahil`);
      b1.appendChild(ustBolum(ay, yil, aylar));
      const iz = u.el('<div class="izgara2 odeme-iz"></div>');
      iz.appendChild(botasKart(ay, yil, aylar));
      iz.appendChild(cngKart(ay, yil, aylar));
      b1.appendChild(iz);
      kap.appendChild(b1);
      const b2 = bolum('2', 'Trend ve TÜFE', 'Botaş birim fiyatı, ödeme ve alış trendi · TÜFE aylık değişimi');
      const alt = u.el('<div class="ana-alt"></div>');
      alt.appendChild(GT.grafik.trendKart(ay, yil));
      alt.appendChild(GT.grafik.tufeKart(ay, yil));
      b2.appendChild(alt);
      kap.appendChild(b2);
      const b3 = bolum('3', 'Hizmet bedelleri', 'LNG / CNG birim hizmet bedelleri · önce tedarikçi, sonra dağıtım şirketi seçin');
      b3.appendChild(GT.grafik.hizmetKart(ay, yil));
      kap.appendChild(b3);
    },
  };
  /** Ana sayfa bölümü: numaralı başlık şeridi + içerik */
  function bolum(no, baslik, alt) {
    return u.el(`<section class="ana-bolum"><header class="bolum-bas"><span class="no">${no}</span><h2>${u.esc(baslik)}</h2>${alt ? `<span class="alt">${u.esc(alt)}</span>` : ''}</header></section>`);
  }
})();
