/* Ana sayfa: yalnız ödeme rakamları ve onlara bağlı veriler (sade). Üç bölüm (kullanıcı istedi):
   1 ödemeler ve birim fiyatlar · 2 trend, TÜFE ve kısa bilgiler · 3 hizmet bedelleri.
   Tutarlar milyon TL (6 sıfır atılmış, 2 ondalık). Her tablonun "000" simgesi o tabloyu tam (sıfırlı) TL'ye çevirir
   (rakam iki biçimde yazılır: .p-mn / .p-tam; kabın "tam-acik" sınıfı hangisinin görüneceğini seçer).
   Sağ üstte "Hızlı bilgi": güncel gaz birim fiyatı (Konut, serbest tüketici) ve uygulanan TÜFE; tıklanınca ayrıntı penceresi
   (GT.grafik.fiyatDetay / tufeDetay).
   - üstte, doğrudan kâğıt üzerinde: ay şeridi (önceki aylar sağa doğru küçülerek, üstünde değişim oranı;
     "Yılın tamamı" aylar alt alta + alt toplam; "Önceki yıllar" yıllar yan yana: üstte yıllar ve yıl toplamı,
     yıllar seçilerek eklenip çıkarılır, sığmayınca yana kayar), hangi ay / yıl, ödenecek toplam ve 18 / 25 ödeme günleri.
     Şerit düğmeleri hep aynı yerde; "✕ Kapat", "000" ve "Paylaş" tablonun sağ üst köşesinde sabit
   - küçük kutucuklar (kullanıcı istedi): her biri kısa bir tablo; tıklanınca ayrıntı penceresi açılır, Paylaş ve "000" orada.
     Bölüm 1: Botaş ödemeleri (şirket grubu), LNG/CNG ödemeleri (tedarikçi), ortalama maliyet (TL/Sm3), kademelere göre alış.
     Bölüm 2: trend (penceresinde trend kartı), TÜFE (penceresinde TÜFE tablosu), son fiyat değişiklikleri, tedarikçiler.
   - hizmet bedelleri: tedarikçi seçilerek LNG/CNG birim hizmet bedelleri (GT.grafik.hizmetKart)
   Ana sayfada ödeme işaretleme yok (kullanıcı istemedi; Ödemeler sayfasında).
   Ana sayfadaki hiçbir tabloda ya da şeritte aya / rakama tıklamak sayfanın ayını değiştirmez (kullanıcı istedi);
   ay yalnız üstteki takvim ve ‹ › oklarıyla değişir.
   Paylaş menüsü: Tablo kopyala, Resim kopyala, WhatsApp (GT.paylas); paylaşılan tablo ekrandaki birimle (milyon ya da tam).
   Üstteki takvimden "yılın tamamı" seçilirse aynı sayfa o yılın toplamlarını gösterir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const ok = (v) => typeof v === 'number' && isFinite(v);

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
  // Ana sayfada tutarlar milyon TL (6 sıfır atılmış, 2 ondalık); "000" simgesiyle o tablo tam TL olur
  const tl = (v) => u.fmt(v, 0);
  const mn = (v) => u.fmtMn(v);
  const tam = (v) => `title="${tl(v)} TL"`;
  /** Tutar: milyon TL ve tam TL birlikte yazılır; görünen, kabın "tam-acik" sınıfına göre */
  const para = (v) => `<span class="p-mn">${mn(v)}</span><span class="p-tam">${tl(v)}</span>`;
  /** Miktar (Sm3): milyon ve tam */
  const mik = (v) => `<span class="p-mn">${u.fmt(v / 1e6, 2)}</span><span class="p-tam">${u.fmt(v, 0)}</span>`;
  /** Birim yazısı: "mn TL" / "TL" (ya da Sm3) */
  const birimP = (tur = 'TL') => `<span class="p-mn">mn ${tur}</span><span class="p-tam">${tur}</span>`;
  const TAM_IPUCU = 'Rakamları tam göster (6 sıfırıyla)';
  const tamBtn = () => `<button type="button" class="tam-btn" data-tam aria-pressed="false" title="${TAM_IPUCU}" aria-label="${TAM_IPUCU}"><span class="p-mn">000</span><span class="p-tam">mn</span></button>`;
  /** "000" simgesine tıklandıysa kabını tam / milyon arasında çevirir ve true döner (tıklama başka işe gitmesin) */
  function tamCevir(e) {
    const b = e.target.closest('[data-tam]');
    if (!b) return false;
    e.stopPropagation();
    const k = b.closest('[data-tam-kap]');
    if (k) tamYaz(k, !k.classList.contains('tam-acik'));
    return true;
  }
  function tamYaz(k, on) {
    k.classList.toggle('tam-acik', on);
    u.$$('[data-tam]', k).forEach((x) => { x.setAttribute('aria-pressed', on); x.title = on ? 'Milyon TL göster (6 sıfır atılmış)' : TAM_IPUCU; });
  }
  /** Paylaşımda o an görünen birim: tam açıksa TL, değilse milyon TL */
  const pBirim = (k) => (k && k.classList.contains('tam-acik')
    ? { f: tl, b: 'TL', m: (v) => u.fmt(v, 0), mb: 'Sm3' }
    : { f: mn, b: 'mn TL', m: (v) => u.fmt(v / 1e6, 2), mb: 'mn Sm3' });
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
  const oranYaz = (f, b = 2) => `<span class="${Math.abs(f) < 5e-5 ? 'soluk' : f > 0 ? 'artis' : 'azalis'}">${Math.abs(f) < 5e-5 ? '%0' : (f > 0 ? '▲ ' : '▼ ') + u.fmtYuzde(Math.abs(f), b)}</span>`;
  const donemYazi = (ay, yil) => (yil ? yil + ' toplamı' : u.ayAd(ay));
  const ayKisa = (a) => `${u.AYLAR[+a.slice(5) - 1].slice(0, 3)} ${a.slice(2, 4)}`;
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
    const tk = h.taksitler(ay);
    // taksit tutarları (seçili ay ya da yılın ayları boyunca)
    const tkTutar = tk.map((_, i) => u.sum(aylar, (a) => h.odemeBotas(a).toplam.Jtk[i] || 0));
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
      not = `${u.ayAd(aylar[0])} – ${u.ayAd(aylar[aylar.length - 1])} alışları<br>aylık ortalama <b>${para(t.toplam / aylar.length)}</b> ${birimP()}<br>en yüksek ${u.ayAd(enY.a)} <b>${para(enY.v)}</b> · en düşük ${u.ayAd(enD.a)} <b>${para(enD.v)}</b>`;
    } else {
      const onc = u.ayKaydir(ay, -1);
      const o = veri.includes(onc) ? T(onc).toplam : null;
      not = `${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(u.ayKaydir(ay, kaydir))}`
        + (o === null ? '' : `<br>önceki aya göre ${degisim(t.toplam, o)} <span class="soluk">(${u.ayAd(onc)}: ${para(o)} ${birimP()})</span>`);
    }
    const baslik = yil ? u.esc(yil) : `${u.esc(u.AYLAR[+ay.slice(5) - 1])} ${ay.slice(0, 4)}`;
    const sol = `<div class="hero-sol">
      <div class="ust-et">${yil ? `Ödenecek toplam · ${aylar.length} ay` : 'Ödenecek toplam'}</div>
      <h1 class="hero-ay">${baslik}</h1>
      <div class="hero-tutar" ${tam(t.toplam)}>${para(t.toplam)} <small>${birimP()}</small></div>
      <div class="hero-not">${not}</div></div>`;
    // sağ: ödeme günleri; gelecekteki ilk ödeme günü kırmızı (ödeme işaretleme ana sayfada yok)
    const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
    let siradakiVar = false;
    const plan = tk.map((x, i) => {
      const oran = Math.round(x.oran * 100);
      let sinif = '';
      if (!yil && !siradakiVar && x.tarih >= bugun && tkTutar[i]) { sinif = 'siradaki'; siradakiVar = true; }
      const tarih = yil ? `%${oran} ödemeleri` : `${x.tarih.getDate()} ${u.AYLAR[x.tarih.getMonth()]}`;
      const alt = yil ? `her ayın ${x.gun}'i · Botaş` : `${u.gunAd(x.tarih).toLocaleLowerCase('tr')} · %${oran} Botaş`;
      return { sinif, tarih, alt, tutar: tkTutar[i], tamTarih: yil ? tarih : `${tarih} ${x.tarih.getFullYear()}` };
    });
    plan.push({ sinif: 'lng', tarih: 'LNG / CNG', alt: 'tedarikçi ödemeleri', tutar: t.cng, tamTarih: 'LNG / CNG' });
    const satirlar = plan.map((p) => `<div class="os ${p.sinif}"><div class="os-tarih">${u.esc(p.tarih)}</div><div class="os-tutar" ${tam(p.tutar)}>${para(p.tutar)}</div><div class="os-alt">${u.esc(p.alt)}</div></div>`);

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
      return `<div class="serit-ay" data-ay="${a}" style="--o:${f.toFixed(3)}" title="${u.esc(u.ayAd(a))}: ${tl(v)} TL"><span class="sa-d">${dg}</span><span class="sa-ad">${u.esc(ad)}</span><span class="sa-t">${para(v)}</span></div>`;
    }).join('');
    // dikey: aylar alt alta (en yakın ay üstte), Botaş / LNG-CNG / toplam ve önceki aya göre değişim; altta toplam
    let dikeyHtml = '';
    if (dikey && sl.length) {
      const top = { botas: 0, cng: 0, toplam: 0 };
      const govde = sl.map((a) => {
        const x = T(a), p = u.ayKaydir(a, -1);
        top.botas += x.botas; top.cng += x.cng; top.toplam += x.toplam;
        const sec = !yil && a === ay;
        return `<tr data-ay="${a}" class="${sec ? 'secili' : ''}"${sec ? ' title="Seçili ay"' : ''}><th>${u.esc(u.ayAd(a))}</th><td ${tam(x.botas)}>${para(x.botas)}</td><td ${tam(x.cng)}>${para(x.cng)}</td><td class="top" ${tam(x.toplam)}>${para(x.toplam)}</td><td class="dg">${veri.includes(p) ? degisim(x.toplam, T(p).toplam) : ''}</td></tr>`;
      }).join('');
      dikeyHtml = `<div class="serit-dikey"><table class="yil-liste"><thead><tr><th>Ay</th><th>Botaş (${birimP()})</th><th>LNG / CNG (${birimP()})</th><th>Toplam (${birimP()})</th><th title="Önceki aya göre değişim">Değişim</th></tr></thead>
        <tbody>${govde}</tbody><tfoot><tr><th>Toplam<small>${sl.length} ay</small></th><td ${tam(top.botas)}>${para(top.botas)}</td><td ${tam(top.cng)}>${para(top.cng)}</td><td class="top" ${tam(top.toplam)}>${para(top.toplam)}</td><td></td></tr></tfoot></table></div>`;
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
        return `<td class="${sec ? 'secili' : ''}" title="${u.esc(u.ayAd(a))}${sec ? ' · seçili ay' : ''} · toplam ${tl(x.toplam)} TL · Botaş ${tl(x.botas)} · LNG/CNG ${tl(x.cng)}">${veri.includes(p) ? dgUst(x.toplam, T(p).toplam) : ''}${para(x.toplam)}</td>`;
      }).join('') + '</tr>').join('');
      yillarHtml = `<div class="serit-dikey yillar-kap"><table class="yil-liste yil-yan" style="--n:${sy.length}"><thead>
        <tr><th>Ay · ${birimP()}</th>${sy.map((y) => `<th data-y="${y}">${y}<small>${yilAraligi(y)}</small></th>`).join('')}</tr>
        <tr class="yil-top"><th>Toplam ödeme<small>yıl toplamı</small></th>${sy.map((y) => { const l = yilAylari(y), v = u.sum(l, (a) => T(a).toplam); return `<td ${tam(v)}>${para(v)}<small>${l.length} ay</small></td>`; }).join('')}</tr></thead>
        <tbody>${govde}</tbody></table></div>
        <div class="serit-not">Botaş + LNG/CNG ödemeleri, KDV dahil · en yeni yıl solda · ▲▼ önceki yılın aynı ayına göre · yılları seçerek ekleyip çıkarın, sığmayınca yana kaydırın</div>`;
    }
    // düğmeler hep aynı yerde (gerekmeyen soluk); "✕ Kapat", "000" ve "Paylaş" sağda, tablo genişliğinde sabit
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
    const sec = u.el(`<section class="ana-ust" data-tam-kap>
      <div class="ay-serit"><div class="serit-arac">${arac}${tamBtn()}</div>${yilCip}${yillarAktif ? yillarHtml : dikey ? dikeyHtml : sl.length ? `<div class="serit-aylar">${ogeler}</div>` : ''}</div>
      ${sol}<div class="odeme-liste">${satirlar.join('')}</div>${hizliBilgi(ay, yil, aylar)}</section>`);

    // paylaş: ödeme planı (+ şeritteki aylar); tutarlar ekrandaki gibi (milyon ya da tam)
    const model = () => {
      const P = pBirim(sec);
      const bolumler = [{
        baslik: 'Ödeme planı',
        kolonlar: [{ ad: 'Ödeme' }, { ad: 'Açıklama', sol: true }, { ad: `Tutar (${P.b})` }],
        satirlar: plan.map((p) => ({ tip: /siradaki/.test(p.sinif) ? 'vurgu' : '', h: [p.tamTarih, p.alt, P.f(p.tutar)] }))
          .concat([{ tip: 'toplam', h: ['Toplam', '', P.f(t.toplam)] }]),
      }];
      if (yillarAktif) {
        const yt = (y) => u.sum(yilAylari(y), (a) => T(a).toplam);
        bolumler.push({
          baslik: 'Yıllar yan yana · toplam ödeme (Botaş + LNG/CNG)',
          kolonlar: [{ ad: 'Ay' }].concat(sy.map((y) => ({ ad: `${y} (${P.b})` }))),
          satirlar: [{ tip: 'grup', h: ['Yıl toplamı'].concat(sy.map((y) => `${P.f(yt(y))}`)) }]
            .concat(yilSatirlari().map((r) => ({ h: [u.AYLAR[r.m - 1]].concat(r.hc.map((a) => {
              if (!a) return { y: '–', soluk: true };
              const p = oncekiYilAyi(a);
              return Object.assign({ y: P.f(T(a).toplam), vurgu: a === ay }, veri.includes(p) ? GT.paylas.degisim(T(a).toplam, T(p).toplam) : {});
            })) }))),
        });
      } else if (sl.length) {
        bolumler.push({
          baslik: yil ? 'Aylara göre ödenecek' : tamAktif ? 'Yılın tamamı · aylara göre' : 'Önceki aylarla',
          kolonlar: [{ ad: 'Ay' }, { ad: `Botaş (${P.b})` }, { ad: `LNG / CNG (${P.b})` }, { ad: `Toplam (${P.b})` }],
          satirlar: sl.map((a) => {
            const x = T(a), p = u.ayKaydir(a, -1);
            return { tip: !yil && a === ay ? 'vurgu' : '', h: [u.ayAd(a), P.f(x.botas), P.f(x.cng), Object.assign({ y: P.f(x.toplam) }, veri.includes(p) ? GT.paylas.degisim(x.toplam, T(p).toplam) : {})] };
          }).concat(dikey ? [{ tip: 'toplam', h: [`Toplam (${sl.length} ay)`, P.f(u.sum(sl, (a) => T(a).botas)), P.f(u.sum(sl, (a) => T(a).cng)), P.f(u.sum(sl, (a) => T(a).toplam))] }] : []),
        });
      }
      return {
        ust: GT.ozet.baslik(),
        baslik: `${yil || `${u.AYLAR[+ay.slice(5) - 1]} ${ay.slice(0, 4)}`} ödemeleri`,
        alt: yil ? `${u.ayAd(aylar[0])} – ${u.ayAd(aylar[aylar.length - 1])} alışları · ${P.b}, KDV dahil · toplam ${P.f(t.toplam)} ${P.b}`
          : `${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(u.ayKaydir(ay, kaydir))} · ${P.b}, KDV dahil`,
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
      // tam rakama geçince şerit genişler: yeniden sığdır
      sec.addEventListener('click', (e) => { if (e.target.closest('[data-tam]')) requestAnimationFrame(sigdir); });
    }

    // yeniden çizilen bölüm tam / milyon seçimini korur
    const degistir = (yeni) => { if (sec.classList.contains('tam-acik')) tamYaz(yeni, true); sec.replaceWith(yeni); return yeni; };
    sec.addEventListener('click', tamCevir);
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
        const yeni = degistir(ustBolum(ay, yil, aylar));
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
      degistir(ustBolum(ay, yil, aylar));
    });
    return sec;
  }

  // ---------------------------------------------------------------------
  //  Küçük kutucuklar ve ayrıntı pencereleri
  // ---------------------------------------------------------------------
  /** Kutucuk: başlık, kısa tablo; tıklanınca ayrıntı penceresi (ac). tam: tutar / miktar içeriyorsa "000" simgesi */
  function kutu({ sinif = '', baslik, alt, govde, tam: tamVar, ac }) {
    const k = u.el(`<div class="kutu ${sinif}" role="button" tabindex="0" aria-label="${u.esc(baslik)}: ayrıntı" ${tamVar ? 'data-tam-kap' : ''}>
      <div class="ku-bas"><h3>${u.esc(baslik)}</h3>${tamVar ? tamBtn() : ''}<span class="ku-ok" aria-hidden="true">›</span></div>
      ${alt ? `<div class="ku-alt">${alt}</div>` : ''}<div class="ku-govde">${govde}</div><div class="ku-ipucu">ayrıntı ve paylaş ›</div></div>`);
    const acil = () => ac(k.classList.contains('tam-acik'));
    k.addEventListener('click', (e) => { if (tamCevir(e)) return; acil(); });
    k.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === k) { e.preventDefault(); acil(); } });
    return k;
  }
  /** Ayrıntı penceresi: üstte açıklama, "000" ve Paylaş; altta ilgili sayfaya git ve Kapat */
  function pencere({ baslik, alt, icerik, model, tam: tamVar, tamAcik, git, acilinca }) {
    const ic = u.el(`<div class="pn" ${tamVar ? 'data-tam-kap' : ''}><div class="pn-arac"><span class="pn-aciklama">${alt || ''}</span><span class="pn-sag">${tamVar ? tamBtn() : ''}</span></div></div>`);
    if (typeof icerik === 'string') ic.insertAdjacentHTML('beforeend', icerik); else ic.appendChild(icerik);
    if (tamVar && tamAcik) tamYaz(ic, true);
    if (model) ic.querySelector('.pn-sag').appendChild(GT.paylas.buton(() => model(ic)));
    ic.addEventListener('click', tamCevir);
    const butonlar = (git ? [{ yazi: git.yazi, deger: 'git' }] : []).concat([{ yazi: 'Kapat', tip: 'ana', deger: null }]);
    return u.modal({ baslik, icerik: ic, genis: true, butonlar, acilinca }).then((v) => { if (v === 'git' && git) git.f(); });
  }
  const tabloHtml = (bas, govde, sinif = '') => `<div class="tablo-kap"><table class="pn-tablo ${sinif}"><thead><tr>${bas}</tr></thead><tbody>${govde}</tbody></table></div>`;
  const yuzde = (f) => u.fmtYuzde(f, 1);
  const payBar = (f) => `<span class="ku-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, f * 100)).toFixed(1)}%"></i></span>`;

  // ---- Botaş ödemeleri: şirket grubu → şirket; dönem faturası, fiyat farkı, ödenecek ve 18 / 25 taksitleri ----
  function grupVerisi(aylar) {
    const h = GT.h, son = aylar[aylar.length - 1], n = h.taksitler(son).length;
    const bos = () => ({ B: 0, G: 0, tutar: 0, tk: Array.from({ length: n }, () => 0) });
    const ekle = (x, y) => { x.B += y.B; x.G += y.G; x.tutar += y.tutar; y.tk.forEach((v, i) => { if (i < n) x.tk[i] += v; }); return x; };
    const sirket = new Map();
    for (const a of aylar) for (const s of h.odemeBotas(a).satirlar) {
      if (!sirket.has(s.sirket)) sirket.set(s.sirket, bos());
      ekle(sirket.get(s.sirket), { B: s.B, G: s.G, tutar: s.J, tk: s.Jtk || [] });
    }
    const gruplar = h.odemeBotas(son).gruplar.map((g) => {
      const satirlar = g.satirlar.map((s) => Object.assign({ ad: s.sirket }, sirket.get(s.sirket) || bos()));
      return Object.assign({ ad: GT.ozet.grupAdi(g), satirlar }, satirlar.reduce(ekle, bos()));
    });
    return { gruplar, toplam: gruplar.reduce(ekle, bos()), n };
  }
  function botasKutu(ay, yil, aylar) {
    const v = grupVerisi(aylar);
    const govde = `<table class="ku-tablo"><tbody>${v.gruplar.map((g) => `<tr><th>${u.esc(g.ad)}<small>${g.satirlar.length} şirket</small></th><td ${tam(g.tutar)}>${para(g.tutar)}</td></tr>`).join('')}
      <tr class="genel"><th>Toplam</th><td ${tam(v.toplam.tutar)}>${para(v.toplam.tutar)}</td></tr></tbody></table>`;
    return kutu({ sinif: 'k-botas', baslik: 'Botaş ödemeleri', alt: `${donemYazi(ay, yil)} · ${birimP()} · KDV dahil`, govde, tam: true, ac: (t) => botasPencere(ay, yil, aylar, t) });
  }
  function botasPencere(ay, yil, aylar, tamAcik) {
    const v = grupVerisi(aylar);
    const tk = GT.h.taksitler(aylar[aylar.length - 1]).slice(0, v.n);
    const hc = (x, s = '') => `<td class="${s}" ${tam(x)}>${para(x)}</td>`;
    const satir = (s, sinif, ad) => `<tr class="${sinif}"><th>${ad}</th>${hc(s.B)}${hc(s.G)}${hc(s.tutar, 'top')}${s.tk.map((x) => hc(x)).join('')}</tr>`;
    let govde = '';
    for (const g of v.gruplar) {
      govde += satir(g, 'grup-satir', `${u.esc(g.ad)}<small>${g.satirlar.length} şirket</small>`);
      for (const s of g.satirlar) govde += satir(s, 'alt-satir', `<i class="renk-nokta" style="--renk:${u.sirketRenk(s.ad)}"></i>${u.esc(s.ad)}`);
    }
    govde += satir(v.toplam, 'genel', 'Toplam');
    const icerik = tabloHtml(`<th>Şirket</th><th>Dönem faturası</th><th>Fiyat farkı<small>önceki ay revizesi</small></th><th>Ödenecek</th>${tk.map((x) => `<th>${u.esc(taksitBaslik(x, yil))}</th>`).join('')}`, govde)
      + '<div class="pn-not">Ödenecek = dönem faturası + fiyat farkı · KDV dahil · ödeme günleri ve oranları Ayarlar\'dan.</div>';
    const model = (k) => {
      const P = pBirim(k), f = P.f;
      return {
        ust: GT.ozet.baslik(), baslik: 'Botaş ödemeleri', alt: `${donemYazi(ay, yil)} · ${P.b}, KDV dahil · dönem faturası + fiyat farkı`,
        bolumler: [{
          kolonlar: [{ ad: 'Şirket' }, { ad: `Dönem faturası (${P.b})` }, { ad: `Fiyat farkı (${P.b})` }, { ad: `Ödenecek (${P.b})` }].concat(tk.map((x) => ({ ad: taksitBaslik(x, yil) }))),
          satirlar: v.gruplar.flatMap((g) => [{ tip: 'grup', h: [g.ad, f(g.B), f(g.G), f(g.tutar)].concat(g.tk.map(f)) }]
            .concat(g.satirlar.map((s) => ({ tip: 'alt', h: [{ y: s.ad, nokta: u.sirketRenk(s.ad) }, f(s.B), f(s.G), f(s.tutar)].concat(s.tk.map(f)) }))))
            .concat([{ tip: 'toplam', h: ['Toplam', f(v.toplam.B), f(v.toplam.G), f(v.toplam.tutar)].concat(v.toplam.tk.map(f)) }]),
        }],
        dosya: `botas-odemeleri-${yil || ay}`,
      };
    };
    return pencere({ baslik: 'Botaş ödemeleri', alt: `${u.esc(donemYazi(ay, yil))} · ${birimP()} · KDV dahil`, icerik, model, tam: true, tamAcik, git: { yazi: 'Ödemeler sayfası →', f: () => GT.app.git('odemeler') } });
  }

  // ---- LNG / CNG ödemeleri: tedarikçi bazında ----
  function tedarikciVerisi(aylar) {
    const h = GT.h, m = new Map();
    for (const a of aylar) for (const s of h.odemeCng(a).satirlar) {
      const x = m.get(s.ted) || { ted: s.ted, donem: 0, revize: 0, sm3: 0, toplam: 0 };
      x.donem += s.donem; x.revize += s.revize; x.sm3 += s.sm3; x.toplam += s.toplam;
      m.set(s.ted, x);
    }
    return Array.from(m.values()).filter((x) => Math.abs(x.toplam) > 0.005 || x.sm3).sort((a, b) => b.toplam - a.toplam);
  }
  const KUTU_SATIR = 4;
  function cngKutu(ay, yil, aylar) {
    const l = tedarikciVerisi(aylar), top = u.sum(l, (x) => x.toplam);
    const ilk = l.slice(0, KUTU_SATIR), kalan = l.slice(KUTU_SATIR);
    let govde = ilk.map((x) => `<tr><th>${u.esc(x.ted)}</th><td ${tam(x.toplam)}>${para(x.toplam)}</td></tr>`).join('');
    if (kalan.length) { const v = u.sum(kalan, (x) => x.toplam); govde += `<tr class="diger"><th>Diğer ${kalan.length} tedarikçi</th><td ${tam(v)}>${para(v)}</td></tr>`; }
    govde = l.length ? `<table class="ku-tablo"><tbody>${govde}<tr class="genel"><th>Toplam</th><td ${tam(top)}>${para(top)}</td></tr></tbody></table>`
      : '<div class="ku-bos">Bu dönemde LNG/CNG alışı yok</div>';
    return kutu({ sinif: 'k-cng', baslik: 'LNG / CNG ödemeleri', alt: `tedarikçi bazında · ${donemYazi(ay, yil)} · ${birimP()}`, govde, tam: true, ac: (t) => cngPencere(ay, yil, aylar, t) });
  }
  function cngPencere(ay, yil, aylar, tamAcik) {
    const l = tedarikciVerisi(aylar);
    const top = { sm3: u.sum(l, (x) => x.sm3), donem: u.sum(l, (x) => x.donem), revize: u.sum(l, (x) => x.revize), toplam: u.sum(l, (x) => x.toplam) };
    const hc = (x, s = '') => `<td class="${s}" ${tam(x)}>${para(x)}</td>`;
    const satir = (x, sinif, ad) => `<tr class="${sinif}"><th>${ad}</th><td>${mik(x.sm3)}</td>${hc(x.donem)}${hc(x.revize)}${hc(x.toplam, 'top')}<td>${top.toplam ? yuzde(x.toplam / top.toplam) : '–'}</td></tr>`;
    const govde = l.map((x) => satir(x, '', u.esc(x.ted))).join('') + satir(top, 'genel', 'Toplam');
    const icerik = (l.length ? tabloHtml(`<th>Tedarikçi</th><th>Alış<small>${birimP('Sm3')}</small></th><th>Dönem faturası</th><th>Fiyat farkı<small>revize</small></th><th>Ödenecek</th><th>Pay</th>`, govde)
      : '<div class="ku-bos">Bu dönemde LNG/CNG alışı yok</div>') + '<div class="pn-not">En çok ödenen tedarikçi üstte · KDV dahil · ödeme ayrıntısı ve işaretleme Ödemeler sayfasında.</div>';
    const model = (k) => {
      const P = pBirim(k), f = P.f;
      return {
        ust: GT.ozet.baslik(), baslik: 'LNG / CNG ödemeleri', alt: `tedarikçi bazında · ${donemYazi(ay, yil)} · ${P.b}, KDV dahil`,
        bolumler: [{
          kolonlar: [{ ad: 'Tedarikçi' }, { ad: `Alış (${P.mb})` }, { ad: `Dönem faturası (${P.b})` }, { ad: `Fiyat farkı (${P.b})` }, { ad: `Ödenecek (${P.b})` }, { ad: 'Pay' }],
          satirlar: l.map((x) => ({ h: [x.ted, P.m(x.sm3), f(x.donem), f(x.revize), f(x.toplam), top.toplam ? yuzde(x.toplam / top.toplam) : '–'] }))
            .concat([{ tip: 'toplam', h: ['Toplam', P.m(top.sm3), f(top.donem), f(top.revize), f(top.toplam), ''] }]),
        }],
        dosya: `lng-cng-odemeleri-${yil || ay}`,
      };
    };
    return pencere({ baslik: 'LNG / CNG ödemeleri', alt: `tedarikçi bazında · ${u.esc(donemYazi(ay, yil))} · ${birimP()} · KDV dahil`, icerik, model, tam: true, tamAcik,
      git: { yazi: 'Ödemeler sayfası →', f: () => { GT.app.durum.odemeler = Object.assign(GT.app.durum.odemeler || {}, { odak: 'cng' }); GT.app.git('odemeler'); } } });
  }

  // ---- Ortalama maliyet: 1 Sm3 gaz kaça geldi (dönem faturası KDV dahil ÷ alınan Sm3; fiyat farkı hariç) ----
  function maliyet(aylar) {
    const h = GT.h, t = { bT: 0, bS: 0, cT: 0, cS: 0 };
    for (const a of aylar) {
      const oz = h.ozet(a);
      t.bT += h.odemeBotas(a).toplam.B; t.bS += oz.botasSm3;
      t.cT += h.odemeCng(a).toplam.donem; t.cS += oz.cngSm3;
    }
    const b = (T, S) => (S > 0 ? T / S : null);
    return { botas: b(t.bT, t.bS), cng: b(t.cT, t.cS), genel: b(t.bT + t.cT, t.bS + t.cS), sm3: t.bS + t.cS, tutar: t.bT + t.cT };
  }
  const MAL = [['botas', 'Botaş'], ['cng', 'LNG / CNG'], ['genel', 'Ortalama']];
  /** Önceki dönem: ay görünümünde bir önceki ay, yıl görünümünde önceki yılın aynı ayları */
  function oncekiDonem(ay, yil, aylar) {
    const veri = GT.store.veriAylari();
    const l = yil ? aylar.map((a) => `${+a.slice(0, 4) - 1}${a.slice(4)}`) : [u.ayKaydir(ay, -1)];
    return l.every((a) => veri.includes(a)) ? l : null;
  }
  function maliyetKutu(ay, yil, aylar) {
    const m = maliyet(aylar), op = oncekiDonem(ay, yil, aylar), o = op ? maliyet(op) : null;
    const govde = `<table class="ku-tablo"><tbody>${MAL.map(([id, ad]) => `<tr class="${id === 'genel' ? 'genel' : ''}"><th>${ad}</th><td>${ok(m[id]) ? u.fmt(m[id], 2) : '–'}</td><td class="ku-dg">${o && ok(m[id]) && ok(o[id]) ? degisim(m[id], o[id]) : ''}</td></tr>`).join('')}</tbody></table>`;
    return kutu({ sinif: 'k-maliyet', baslik: 'Ortalama maliyet', alt: `1 Sm3 gaz · TL/Sm3 · KDV dahil · ${yil ? 'önceki yıla' : 'önceki aya'} göre`, govde, ac: () => maliyetPencere(ay, yil, aylar) });
  }
  function maliyetPencere(ay, yil, aylar) {
    const veri = GT.store.veriAylari();
    const l = (yil ? aylar : veri.filter((a) => a <= ay)).slice().reverse().slice(0, 24);
    const M = new Map(l.concat(l.map((a) => u.ayKaydir(a, -1)).filter((a) => veri.includes(a))).map((a) => [a, maliyet([a])]));
    const hucre = (a, id) => {
      const v = M.get(a)[id], p = M.get(u.ayKaydir(a, -1));
      return `<td class="${id === 'genel' ? 'top' : ''}">${p && ok(v) ? dgUst(v, p[id]) : ''}${ok(v) ? u.fmt(v, 2) : '–'}</td>`;
    };
    const govde = l.map((a) => `<tr class="${!yil && a === ay ? 'secili' : ''}"><th>${u.esc(u.ayAd(a))}</th>${MAL.map(([id]) => hucre(a, id)).join('')}<td>${mik(M.get(a).sm3)}</td><td ${tam(M.get(a).tutar)}>${para(M.get(a).tutar)}</td></tr>`).join('');
    const icerik = tabloHtml(`<th>Ay</th><th>Botaş<small>TL/Sm3</small></th><th>LNG / CNG<small>TL/Sm3</small></th><th>Ortalama<small>TL/Sm3</small></th><th>Alış<small>${birimP('Sm3')}</small></th><th>Dönem faturası<small>${birimP()}</small></th>`, govde, 'sik')
      + '<div class="pn-not">Ortalama maliyet = dönem faturası (KDV dahil) ÷ alınan Sm3. Önceki ayların fiyat farkı (revize) hariç; Botaş tutarı taşıma bedelini de içerir. En yakın ay üstte · ▲▼ önceki aya göre.</div>';
    const model = (k) => {
      const P = pBirim(k);
      return {
        ust: GT.ozet.baslik(), baslik: 'Ortalama maliyet (TL/Sm3)', alt: 'dönem faturası KDV dahil ÷ alınan Sm3 · fiyat farkı hariç',
        bolumler: [{
          kolonlar: [{ ad: 'Ay' }, { ad: 'Botaş' }, { ad: 'LNG / CNG' }, { ad: 'Ortalama' }, { ad: `Alış (${P.mb})` }, { ad: `Dönem faturası (${P.b})` }],
          satirlar: l.map((a) => {
            const x = M.get(a), p = M.get(u.ayKaydir(a, -1));
            return { tip: !yil && a === ay ? 'vurgu' : '', h: [u.ayAd(a)].concat(MAL.map(([id]) => Object.assign({ y: ok(x[id]) ? u.fmt(x[id], 2) : '–' }, p && ok(x[id]) && ok(p[id]) ? GT.paylas.degisim(x[id], p[id]) : {}))).concat([P.m(x.sm3), P.f(x.tutar)]) };
          }),
        }],
        dosya: `ortalama-maliyet-${yil || ay}`,
      };
    };
    return pencere({ baslik: 'Ortalama maliyet · TL/Sm3', alt: '1 Sm3 gaz ortalama kaça geldi · KDV dahil', icerik, model, tam: true });
  }

  // ---- Kademelere göre Botaş alışı (Sm3 ve pay) ----
  function kademeVerisi(aylar) {
    const h = GT.h, m = new Map();
    for (const a of aylar) for (const s of h.sirketler()) for (const r of h.botasDonem(a, s.ad).satirlar) {
      if (r.tip === 'Taşıma' || !r.sm3) continue;
      const x = m.get(r.kat) || { kat: r.kat, tip: r.tip, sm3: 0, matrah: 0, kdvli: 0 };
      x.sm3 += r.sm3; x.matrah += r.matrah; x.kdvli += r.kdvli;
      m.set(r.kat, x);
    }
    const l = Array.from(m.values()).sort((a, b) => b.sm3 - a.sm3);
    const sm3 = u.sum(l, (x) => x.sm3);
    l.forEach((x) => { x.pay = sm3 ? x.sm3 / sm3 : 0; });
    return { l, sm3, matrah: u.sum(l, (x) => x.matrah), kdvli: u.sum(l, (x) => x.kdvli) };
  }
  const kAd = (kat) => GT.grafik.kademeAd(kat);
  const serbestNot = (kat) => (/^kademe\s*1$/i.test(kat) ? '<small>serbest tüketici</small>' : '');
  function kademeKutu(ay, yil, aylar) {
    const v = kademeVerisi(aylar), ilk = v.l.slice(0, KUTU_SATIR), kalan = v.l.slice(KUTU_SATIR);
    let govde = ilk.map((x) => `<tr><th>${u.esc(kAd(x.kat))}</th><td>${mik(x.sm3)}</td><td class="ku-pay">${yuzde(x.pay)}${payBar(x.pay)}</td></tr>`).join('');
    if (kalan.length) { const s = u.sum(kalan, (x) => x.sm3); govde += `<tr class="diger"><th>Diğer ${kalan.length} kademe</th><td>${mik(s)}</td><td class="ku-pay">${yuzde(v.sm3 ? s / v.sm3 : 0)}${payBar(v.sm3 ? s / v.sm3 : 0)}</td></tr>`; }
    govde = v.l.length ? `<table class="ku-tablo"><tbody>${govde}<tr class="genel"><th>Toplam</th><td>${mik(v.sm3)}</td><td class="ku-pay">%100</td></tr></tbody></table>` : '<div class="ku-bos">Bu dönemde Botaş alışı yok</div>';
    return kutu({ sinif: 'k-kademe', baslik: 'Kademelere göre alış', alt: `Botaş · ${donemYazi(ay, yil)} · ${birimP('Sm3')} · pay`, govde, tam: true, ac: (t) => kademePencere(ay, yil, aylar, t) });
  }
  function kademePencere(ay, yil, aylar, tamAcik) {
    const v = kademeVerisi(aylar);
    const satir = (x, sinif, ad, tip) => `<tr class="${sinif}"><th>${ad}</th><td class="sol">${tip}</td><td>${mik(x.sm3)}</td><td class="ku-pay">${yuzde(x.pay)}${payBar(x.pay)}</td><td>${x.sm3 ? u.fmt(x.matrah / x.sm3, 4) : '–'}</td><td ${tam(x.kdvli)}>${para(x.kdvli)}</td></tr>`;
    const govde = v.l.map((x) => satir(x, '', `${u.esc(kAd(x.kat))}${serbestNot(x.kat)}`, u.esc(x.tip || ''))).join('') + satir(Object.assign({ pay: 1 }, v), 'genel', 'Toplam', '');
    const icerik = (v.l.length ? tabloHtml(`<th>Kademe</th><th class="sol">Tip</th><th>Alış<small>${birimP('Sm3')}</small></th><th>Pay</th><th>Ort. birim fiyat<small>TL/Sm3 · KDV hariç</small></th><th>Tutar<small>${birimP()} · KDV dahil</small></th>`, govde)
      : '<div class="ku-bos">Bu dönemde Botaş alışı yok</div>')
      + '<div class="pn-not">Botaş dönem faturasındaki kademeler, en çok alınan üstte (taşıma hariç). Ortalama birim fiyat = fatura matrahı ÷ Sm3 (ÖTV ve hizmet bedeli dahil, KDV hariç).</div>';
    const model = (k) => {
      const P = pBirim(k);
      return {
        ust: GT.ozet.baslik(), baslik: 'Kademelere göre Botaş alışı', alt: `${donemYazi(ay, yil)} · taşıma hariç`,
        bolumler: [{
          kolonlar: [{ ad: 'Kademe' }, { ad: 'Tip', sol: true }, { ad: `Alış (${P.mb})` }, { ad: 'Pay' }, { ad: 'Ort. birim (TL/Sm3)' }, { ad: `Tutar (${P.b})` }],
          satirlar: v.l.map((x) => ({ h: [kAd(x.kat), x.tip || '', P.m(x.sm3), yuzde(x.pay), x.sm3 ? u.fmt(x.matrah / x.sm3, 4) : '–', P.f(x.kdvli)] }))
            .concat([{ tip: 'toplam', h: ['Toplam', '', P.m(v.sm3), '%100', v.sm3 ? u.fmt(v.matrah / v.sm3, 4) : '–', P.f(v.kdvli)] }]),
        }],
        dosya: `kademe-alis-${yil || ay}`,
      };
    };
    return pencere({ baslik: 'Kademelere göre Botaş alışı', alt: `${u.esc(donemYazi(ay, yil))} · taşıma hariç`, icerik, model, tam: true, tamAcik, git: { yazi: 'Botaş Alışları →', f: () => GT.app.git('botas') } });
  }

  // ---- Trend: son aylar ödeme ve alış; penceresinde trend kartı (Botaş fiyatı / ödeme / Sm3, karşılaştırma) ----
  function trendKutu(ay, yil, aylar) {
    const h = GT.h, veri = GT.store.veriAylari();
    const l = (yil ? aylar : veri.filter((a) => a <= ay)).slice().reverse().slice(0, KUTU_SATIR);
    const T = (a) => donemToplam([a]).toplam;
    const S = (a) => { const o = h.ozet(a); return o.botasSm3 + o.cngSm3; };
    const govde = `<table class="ku-tablo"><thead><tr><th>Ay</th><th>Ödeme</th><th>Alış</th></tr></thead><tbody>${l.map((a) => {
      const p = u.ayKaydir(a, -1), pv = veri.includes(p);
      return `<tr class="${!yil && a === ay ? 'secili' : ''}"><th>${u.esc(ayKisa(a))}</th><td ${tam(T(a))}>${pv ? dgUst(T(a), T(p)) : ''}${para(T(a))}</td><td>${mik(S(a))}</td></tr>`;
    }).join('')}</tbody></table>`;
    return kutu({ sinif: 'k-trend', baslik: 'Trend', alt: `ödeme ${birimP()} · alış ${birimP('Sm3')} · en yakın ay üstte`, govde, tam: true,
      ac: () => pencere({ baslik: 'Trend · Botaş fiyatı, ödeme ve alış', alt: 'ölçüyü seçin · iki dönemi karşılaştırın', icerik: GT.grafik.trendKart(ay, yil) }) });
  }
  // ---- TÜFE: uygulanan oran ve son kayıtlar; penceresinde TÜFE tablosu (aylar × yıllar) ----
  function tufeKutu(ay, yil, aylar) {
    const H = GT.h, son = aylar[aylar.length - 1];
    const a0 = GT.S.ana.ayarlar || {}, gec = a0.tufeGecikme === undefined ? 2 : a0.tufeGecikme;
    const kaynak = H.tufeKaynakAy(son), uyg = H.tufeUygulanan(son);
    const l = (GT.S.ana.tufe || []).map((t) => t.ay).filter((a) => ok(H.tufeDegisim(a))).sort().reverse().slice(0, 3);
    const govde = `<div class="ku-tufe"><span class="ku-buyuk">${uyg === null ? '–' : u.fmtYuzde(uyg, 2)}</span><span class="ku-alt">${u.esc(u.AYLAR[+son.slice(5) - 1])} hizmet bedeline<br>${u.esc(u.ayAd(kaynak))} TÜFE · n-${gec}</span></div>
      <table class="ku-tablo"><thead><tr><th>TÜFE ayı</th><th>Aylık</th><th>Uygulandığı</th></tr></thead><tbody>${l.map((a) => `<tr class="${a === kaynak ? 'secili' : ''}"><th>${u.esc(ayKisa(a))}</th><td>${u.fmtYuzde(H.tufeDegisim(a), 2)}</td><td>${u.esc(ayKisa(u.ayKaydir(a, gec)))}</td></tr>`).join('')}</tbody></table>`;
    return kutu({ sinif: 'k-tufe', baslik: 'TÜFE', alt: 'hizmet bedeline uygulanan aylık değişim', govde,
      ac: () => pencere({ baslik: 'TÜFE · aylık değişim', alt: `n-${gec} kuralı: bir ayın TÜFE'si ${gec} ay sonraki hizmet bedeline uygulanır`, icerik: GT.grafik.tufeKart(ay, yil), git: { yazi: 'TÜFE sayfası →', f: () => GT.app.git('tufe') } }) });
  }

  // ---- Son fiyat değişiklikleri: Botaş kademe fiyatları ve TÜFE dışında değişen hizmet bedelleri ----
  function degisimler(ay, yil, aylar) {
    const H = GT.h, veri = GT.store.veriAylari();
    const kapsam = yil ? aylar : veri.filter((a) => a <= ay);
    const kad = GT.grafik.kademeSirasi();
    const f = (a, id) => { const x = H.botasFiyat(a, id); return x.yok ? null : x.f1; };
    const lok = (GT.S.ana.lokasyonlar || []).filter((l) => l.aktif !== false && l.ted);
    const hz = (a, id) => { const x = H.hizmet(a, id); return x && x.h > 0 && !x.eksik ? x.h : null; };
    const olay = [];
    for (const a of kapsam) {
      const p = u.ayKaydir(a, -1);
      if (!veri.includes(p)) continue;
      const fl = kad.map((id) => { const v = f(a, id), o = f(p, id); return ok(v) && ok(o) && o && Math.abs(v / o - 1) >= 5e-5 ? { id, ad: kAd(id), v, o, f: v / o - 1 } : null; }).filter(Boolean);
      if (fl.length) olay.push({ ay: a, tur: 'botas', l: fl });
      const t = H.tufeUygulanan(a);
      const hl = lok.map((l) => { const v = hz(a, l.id), o = hz(p, l.id); if (!ok(v) || !ok(o)) return null; const fv = v / o - 1; return Math.abs(fv - (ok(t) ? t : 0)) > 1e-3 ? { l, v, o, f: fv } : null; }).filter(Boolean);
      if (hl.length) olay.push({ ay: a, tur: 'hizmet', l: hl, tufe: t });
    }
    return olay.reverse();
  }
  function olayOzet(o) {
    if (o.tur === 'botas') {
      const ana = GT.grafik.anaKademeler().map((k) => k.id);
      const one = o.l.filter((x) => ana.includes(x.id)).concat(o.l.filter((x) => !ana.includes(x.id))).slice(0, 2);
      return { ne: 'Botaş fiyatı', yazi: one.map((x) => `${u.esc(x.ad)} ${oranYaz(x.f, 1)}`).join(' · ') + (o.l.length > 2 ? ` <span class="soluk">+${o.l.length - 2}</span>` : '') };
    }
    const tedler = Array.from(new Set(o.l.map((x) => x.l.ted)));
    return { ne: 'Hizmet bedeli', yazi: `${o.l.length} lokasyon · ${u.esc(tedler.slice(0, 2).join(', '))}${tedler.length > 2 ? ` +${tedler.length - 2}` : ''}` };
  }
  function degisimKutu(ay, yil, aylar) {
    const l = degisimler(ay, yil, aylar);
    const govde = l.length ? `<ul class="ku-liste">${l.slice(0, KUTU_SATIR).map((o) => { const z = olayOzet(o); return `<li><b>${u.esc(ayKisa(o.ay))}</b><span class="ne">${z.ne}</span><span class="oz">${z.yazi}</span></li>`; }).join('')}</ul>`
      : '<div class="ku-bos">Bu dönemde fiyat değişikliği yok</div>';
    return kutu({ sinif: 'k-degisim', baslik: 'Son fiyat değişiklikleri', alt: `Botaş fiyatı ve TÜFE dışı hizmet bedeli · ${l.length} değişiklik`, govde, ac: () => degisimPencere(ay, yil, aylar, l) });
  }
  function degisimPencere(ay, yil, aylar, l) {
    const blok = (o) => {
      const baslik = `<h4 class="pn-olay"><b>${u.esc(u.ayAd(o.ay))}</b> · ${o.tur === 'botas' ? `Botaş birim fiyatı <small>${o.l.length} kademe değişti · TL/Sm3 ÖTV hariç</small>` : `Hizmet bedeli <small>${o.l.length} lokasyonda TÜFE dışında değişti${ok(o.tufe) ? ` · uygulanan TÜFE ${u.fmtYuzde(o.tufe, 2)}` : ''}</small>`}</h4>`;
      const govde = o.l.map((x) => `<tr><th>${o.tur === 'botas' ? `${u.esc(x.ad)}${serbestNot(x.id)}` : `${u.esc(x.l.lokasyon)}<small>${u.esc(x.l.sirket || '')} · ${u.esc(x.l.ted)}</small>`}</th><td>${u.fmt(x.o, 4)}</td><td class="top">${u.fmt(x.v, 4)}</td><td>${oranYaz(x.f)}</td></tr>`).join('');
      return baslik + tabloHtml(`<th>${o.tur === 'botas' ? 'Kademe' : 'Lokasyon'}</th><th>Önceki</th><th>Yeni</th><th>Değişim</th>`, govde, 'dar');
    };
    const icerik = (l.length ? l.map(blok).join('') : '<div class="ku-bos">Bu dönemde fiyat değişikliği yok</div>')
      + '<div class="pn-not">En yeni değişiklik üstte. Hizmet bedellerinde yalnız TÜFE ile açıklanamayan (elle girilen) değişiklikler listelenir; TÜFE artışları her ay kendiliğinden uygulanır.</div>';
    const model = () => ({
      ust: GT.ozet.baslik(), baslik: 'Son fiyat değişiklikleri', alt: 'Botaş birim fiyatı ve TÜFE dışında değişen hizmet bedelleri · en yeni üstte',
      bolumler: l.map((o) => ({
        baslik: `${u.ayAd(o.ay)} · ${o.tur === 'botas' ? 'Botaş birim fiyatı (TL/Sm3)' : 'Hizmet bedeli (TL/Sm3)'}`,
        kolonlar: [{ ad: o.tur === 'botas' ? 'Kademe' : 'Lokasyon' }, { ad: 'Önceki' }, { ad: 'Yeni' }, { ad: 'Değişim' }],
        satirlar: o.l.map((x) => ({ h: [o.tur === 'botas' ? x.ad : `${x.l.lokasyon} (${x.l.ted})`, u.fmt(x.o, 4), u.fmt(x.v, 4), Object.assign({ y: '' }, GT.paylas.degisim(x.v, x.o, 2))] })),
      })),
      dosya: `fiyat-degisiklikleri-${yil || ay}`,
    });
    return pencere({ baslik: 'Son fiyat değişiklikleri', alt: `${l.length} değişiklik · ${u.esc(yil ? yil + ' yılı' : u.ayAd(ay) + ' ve öncesi')}`, icerik, model: l.length ? model : null, git: { yazi: 'Fiyatlar sayfası →', f: () => GT.app.git('fiyatlar') } });
  }

  // ---- Tedarikçiler: il ve lokasyon sayısı, dönemin alışı ve ödemesi; penceresinden hizmet bedellerine geçilir ----
  const HZ_SEC = 'gt.hizmetSec';
  function tedarikciOzet(aylar) {
    const lok = (GT.S.ana.lokasyonlar || []).filter((l) => l.aktif !== false && l.ted && l.sirket);
    const m = new Map();
    const yeni = (ted) => ({ ted, iller: new Set(), lok: 0, gaz: new Set(), odeme: 0, sm3: 0 });
    for (const l of lok) { const x = m.get(l.ted) || yeni(l.ted); x.iller.add(l.sirket); x.lok++; if (l.gaz) x.gaz.add(l.gaz); m.set(l.ted, x); }
    for (const v of tedarikciVerisi(aylar)) { const x = m.get(v.ted) || yeni(v.ted); x.odeme = v.toplam; x.sm3 = v.sm3; m.set(v.ted, x); }
    const l = Array.from(m.values()).filter((x) => x.lok || x.odeme);
    l.forEach((x) => { if (!x.gaz.size && GT.h.tedarikci(x.ted).gaz) x.gaz.add(GT.h.tedarikci(x.ted).gaz); });
    return l.sort((a, b) => b.lok - a.lok || b.odeme - a.odeme || u.karsilastir(a.ted, b.ted));
  }
  function tedarikciKutu(ay, yil, aylar) {
    const l = tedarikciOzet(aylar);
    const iller = new Set(), nLok = u.sum(l, (x) => x.lok);
    l.forEach((x) => x.iller.forEach((i) => iller.add(i)));
    const ilk = l.slice(0, KUTU_SATIR + 1);
    const govde = l.length ? `<table class="ku-tablo"><thead><tr><th>Tedarikçi</th><th>İl</th><th>Lokasyon</th></tr></thead><tbody>${ilk.map((x) => `<tr><th>${u.esc(x.ted)}</th><td>${x.iller.size}</td><td>${x.lok}</td></tr>`).join('')}${l.length > ilk.length ? `<tr class="diger"><th>+${l.length - ilk.length} tedarikçi daha</th><td></td><td></td></tr>` : ''}</tbody></table>`
      : '<div class="ku-bos">Tanımlı tedarikçi yok</div>';
    return kutu({ sinif: 'k-ted', baslik: 'Tedarikçiler', alt: `LNG / CNG · ${l.length} tedarikçi · ${iller.size} il · ${nLok} lokasyon`, govde, ac: () => tedarikciPencere(ay, yil, aylar) });
  }
  function tedarikciPencere(ay, yil, aylar) {
    const l = tedarikciOzet(aylar), top = u.sum(l, (x) => x.odeme);
    const govde = l.map((x) => `<tr><th>${u.esc(x.ted)}<small>${u.esc(Array.from(x.iller).join(', ') || '–')}</small></th><td class="sol">${u.esc(Array.from(x.gaz).join(' / ') || '–')}</td><td>${x.iller.size}</td><td>${x.lok}</td><td>${mik(x.sm3)}</td><td ${tam(x.odeme)}>${para(x.odeme)}</td><td>${top ? yuzde(x.odeme / top) : '–'}</td><td class="sol">${x.lok ? `<button type="button" class="btn kucuk" data-hz="${u.esc(x.ted)}" title="Ana sayfadaki hizmet bedelleri tablosunda bu tedarikçiyi seç">Hizmet bedelleri →</button>` : ''}</td></tr>`).join('');
    const icerik = tabloHtml(`<th>Tedarikçi<small>iller</small></th><th class="sol">Gaz</th><th>İl</th><th>Lokasyon</th><th>Alış<small>${birimP('Sm3')}</small></th><th>Ödeme<small>${birimP()} · KDV dahil</small></th><th>Pay</th><th></th>`, govde, 'ted-tablo')
      + `<div class="pn-not">Lokasyon sayısı tanımlardaki aktif lokasyonlardan; alış ve ödeme ${u.esc(donemYazi(ay, yil))}. "Hizmet bedelleri →" o tedarikçinin bütün il ve lokasyonlarındaki bedelleri ana sayfada gösterir.</div>`;
    const model = (k) => {
      const P = pBirim(k);
      return {
        ust: GT.ozet.baslik(), baslik: 'LNG / CNG tedarikçileri', alt: `${donemYazi(ay, yil)} · alış ve ödeme · KDV dahil`,
        bolumler: [{
          kolonlar: [{ ad: 'Tedarikçi' }, { ad: 'Gaz', sol: true }, { ad: 'İl' }, { ad: 'Lokasyon' }, { ad: `Alış (${P.mb})` }, { ad: `Ödeme (${P.b})` }, { ad: 'Pay' }],
          satirlar: l.map((x) => ({ h: [x.ted, Array.from(x.gaz).join(' / '), String(x.iller.size), String(x.lok), P.m(x.sm3), P.f(x.odeme), top ? yuzde(x.odeme / top) : '–'] })),
        }],
        dosya: `tedarikciler-${yil || ay}`,
      };
    };
    return pencere({
      baslik: 'LNG / CNG tedarikçileri', alt: `${l.length} tedarikçi · ${u.esc(donemYazi(ay, yil))}`, icerik, model, tam: true,
      git: { yazi: 'Tanımlar →', f: () => GT.app.git('tanimlar') },
      acilinca: (ic, kapat) => ic.addEventListener('click', (e) => {
        const b = e.target.closest('[data-hz]');
        if (!b) return;
        localStorage.setItem(HZ_SEC, JSON.stringify({ teds: [b.dataset.hz], iller: [] }));
        kapat(null);
        GT.app.ciz();
        setTimeout(() => { const el = document.querySelector('.hizmet-kart'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
      }),
    });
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
      // ödeme işaretleme düğmesi ana sayfada yok (kullanıcı istemedi; Ödemeler sayfasında)
      app.baslik(kap, GT.ozet.baslik(), null, [
        yil ? null : { html: `<span class="mini-halka" style="--o:${yz}%"></span>Kapanış %${yz}`, ipucu: `Kapanış takip listesi · ${kp.dolu}/${kp.toplam} adım`, tik: () => app.popupAc('takip') },
        { yazi: '＋ Yeni ay aç', tik: () => app.yeniAy() },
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

      // ana sayfa üç bölüm (kullanıcı istedi): 1 ödemeler ve birim fiyatlar · 2 trend, TÜFE ve kısa bilgiler · 3 hizmet bedelleri.
      // Kutucuklar kısa tablo; tıklanınca ayrıntı penceresi (Paylaş ve "000" orada)
      const kutular = (l) => { const d = u.el('<div class="kutular"></div>'); l.forEach((f) => d.appendChild(f(ay, yil, aylar))); return d; };
      const b1 = bolum('1', 'Ödemeler ve birim fiyatlar', `${donemYazi(ay, yil)} · tutarlar milyon TL (6 sıfır atıldı) · tam rakam için 000 · KDV dahil`);
      b1.appendChild(ustBolum(ay, yil, aylar));
      b1.appendChild(kutular([botasKutu, cngKutu, maliyetKutu, kademeKutu]));
      kap.appendChild(b1);
      const b2 = bolum('2', 'Trend, TÜFE ve kısa bilgiler', 'kutucuğa tıklayınca ayrıntı ve paylaş açılır');
      b2.appendChild(kutular([trendKutu, tufeKutu, degisimKutu, tedarikciKutu]));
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
