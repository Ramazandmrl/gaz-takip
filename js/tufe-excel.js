/* TÜFE ve Yİ-ÜFE · Excel şablonu ve Excel'den yükleme (v47, kullanıcı istedi: "excelden yükle olsun, tüm datayı değiştirebilelim, yanında şablon olsun").
   Şablon dolu gelir: bütün aylar, en yeni üstte. Yüklenen dosya önce yalnız okunur ve programdaki değerlerle karşılaştırılır; ne değişeceği
   gösterilir, "Uygula" denmeden hiçbir şey yazılmaz. Boş hücre = değişiklik yok (hiçbir ay silinmez). Hepsi tek adımda kaydedilir (↶ ile geri alınır). */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, E = GT.endeks, X = (E.excel = {});
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const yz = (v) => (ok(v) ? (u.yuvarla(v, 4) < 0 ? '−' : '') + u.fmtYuzde(Math.abs(v), 2) : '–');
  const AD = { tufe: 'TÜFE', ufe: 'Yİ-ÜFE' };
  const DOSYA = 'tufe-yiufe-sablon.xlsx';

  // ---------------- şablon ----------------
  X.sablon = function () {
    const K = (c) => ({ v: c, s: 'baslik' }), s2 = (v) => (ok(v) ? { v, s: 'sayi' } : null);
    const R = [['Ay', 'TÜFE endeksi (2025=100)', 'TÜFE endeksi (2003=100; 2002 ve öncesi 1994=100)', 'Yİ-ÜFE endeksi (2003=100)', 'TÜFE aylık %', 'Yİ-ÜFE aylık %'].map(K)];
    const bek = new Set(E.bekleyen()), son = [E.sonAy('tufe'), E.sonGirilen() || '', [...bek].pop()].sort().pop();
    for (let a = u.ayKaydir(son, 3); a >= '1994-01'; a = u.ayKaydir(a, -1)) {
      const bos = bek.has(a) || a > son, r = R.length + 1, T = bos ? null : E.deger('tufe', a), U = a > son ? null : E.ufe(a), oT = E.deger('tufe', u.ayKaydir(a, -1)), oU = E.ufe(u.ayKaydir(a, -1));
      const oran = (kol, v, o, hazir) => (!ok(v) || !ok(o) ? null : hazir !== null ? { v: hazir, s: 'yuzde' } : { f: `${kol}${r}/${kol}${r + 1}-1`, v: v / o - 1, s: 'yuzde' });
      const k = GT.h.tufeKayit(a), sabit = k && ok(k.degisim) ? k.degisim : a === '2003-01' ? E.aylik('tufe', a) : null; // elle girilmiş oran ve baz yılının değiştiği ay formülle çıkmaz
      R.push([{ v: u.ayAd(a), s: 'kalin' }, a < '2005-01' || bos ? null : s2(E.tufe25(a)), s2(T), s2(U), oran('C', T, oT, sabit), oran('D', U, oU, null)]);
    }
    const N = [[{ v: 'Nasıl doldurulur', s: 'kalin' }],
      ['1. Değiştirmek istediğiniz ayın rakamını yazın. Dokunmadığınız hücreler programda aynı kalır.'],
      ['2. TÜFE için iki endeksten birini yazmanız yeter; öbürü hesaplanır. Yalnız aylık oranı biliyorsanız "TÜFE aylık %" hücresine yazın (örn. %1,11).'],
      ['3. Boş hücre "değişiklik yok" demektir; hiçbir ay silinmez.'],
      ['4. En üstteki boş satırlar yeni aylar içindir. Aylar sırayla girilir, arada boş ay kalamaz.'],
      ['5. Programda TÜFE › Excel\'den yükle deyin. Önce değişecek rakamlar gösterilir; siz Uygula demeden hiçbir şey yazılmaz.'],
      ['Başlık satırını ve sütun adlarını değiştirmeyin.']];
    return [{ ad: 'TÜFE ve Yİ-ÜFE', satirlar: R, baslikSatiri: 0, filtre: false, genislik: [16, 18, 26, 18, 14, 14] }, { ad: 'Nasıl doldurulur', satirlar: N, baslikSatiri: null, genislik: [130] }];
  };
  X.indir = function () { GT.xlsx.indir(DOSYA, X.sablon()); u.toast(`📄 ${DOSYA} indirildi. Doldurup "Excel'den yükle" ile geri alın.`, 'ok'); };

  // ---------------- okuma ----------------
  const kucuk = (s) => u.trLower(String(s)).replace(/\s+/g, ' ').trim();
  const AYK = u.AYLAR.map((a) => u.trLower(a));
  /** Ay hücresi: "Kasım 2026", "Kas 26", "2026-11", "11.2026", "01.11.2026" ya da Excel tarihi */
  function ayCoz(v, t1904) {
    const yap = (y, m) => (m >= 1 && m <= 12 && y >= 1994 && y <= 2100 ? `${y}-${String(m).padStart(2, '0')}` : null);
    if (typeof v === 'number') { if (v < 34000 - (t1904 ? 1462 : 0) || v > 73500) return null; const d = new Date(Date.UTC(1899, 11, 30) + (Math.floor(v) + (t1904 ? 1462 : 0)) * 864e5); return yap(d.getUTCFullYear(), d.getUTCMonth() + 1); }
    if (typeof v !== 'string') return null;
    const s = kucuk(v); let m;
    if ((m = s.match(/^(\d{4})[-./ ](\d{1,2})(?:[-./]\d{1,2})?$/))) return yap(+m[1], +m[2]);
    if ((m = s.match(/^(?:\d{1,2}[-./])?(\d{1,2})[-./ ](\d{4})$/))) return yap(+m[2], +m[1]);
    if ((m = s.match(/^([a-zçğıöşü]{3,})\.?[ '.-]*(\d{4}|\d{2})$/))) { const i = AYK.findIndex((a) => a === m[1] || a.slice(0, 3) === m[1]); return i < 0 ? null : yap(+m[2] < 100 ? 2000 + +m[2] : +m[2], i + 1); }
    return null;
  }
  /** Başlık satırını ve sütunları bulur → { bas, ay, t25, t03, tOran, uEnd, uOran } */
  function basliklar(sf) {
    for (let i = 0; i < Math.min(sf.satirlar.length, 25); i++) {
      const s = (sf.satirlar[i] || []), b = {};
      for (let j = 0; j < s.length; j++) {
        if (!s[j] || typeof s[j].v !== 'string') continue;
        const t = kucuk(s[j].v), oran = /%|aylık|değişim|oran|artış/.test(t), ek = (k) => { if (b[k] === undefined) b[k] = j; };
        if (/^(ay|aylar|dönem|tarih|yıl ay)$/.test(t)) ek('ay');
        else if (/yıllık|uygulan/.test(t)) continue;
        else if (/tüfe|tüketici/.test(t)) ek(oran ? 'tOran' : /2025/.test(t) ? 't25' : 't03');
        else if (/üfe|üretici/.test(t)) ek(oran ? 'uOran' : 'uEnd');
        else if (t === 'aylık değişim') ek('tOran');
      }
      if (b.ay !== undefined && ['t25', 't03', 'tOran', 'uEnd', 'uOran'].some((k) => b[k] !== undefined)) return Object.assign(b, { bas: i });
    }
    return null;
  }
  /** Dosyadaki satırlar: [{ ay, no, t25, t03, tOran, uEnd, uOran }] ; okunamayan hücreler ayrıca */
  X.coz = function (sayfalar) {
    let sf = null, b = null;
    for (const s of sayfalar) { b = basliklar(s); if (b) { sf = s; break; } }
    if (!b) return null;
    const satirlar = [], sorun = [], gorulen = new Set();
    for (let i = b.bas + 1; i < sf.satirlar.length; i++) {
      const s = sf.satirlar[i]; if (!s || !s.some((x) => x)) continue;
      const h = s[b.ay], ay = h ? ayCoz(h.v, sf.t1904) : null, veri = {};
      let dolu = false;
      for (const k of ['t25', 't03', 'tOran', 'uEnd', 'uOran']) {
        const c = b[k] === undefined ? null : s[b[k]]; if (!c || (c.f && /Oran/.test(k))) continue; // formüllü oran sonuçtur, giriş değildir
        let v = typeof c.v === 'boolean' ? NaN : u.parseNum(c.v);
        if (v === null) continue;
        if (/Oran/.test(k)) { if (typeof c.v === 'string' || Math.abs(v) > 0.3) v /= 100; }
        if (Number.isNaN(v) || (!/Oran/.test(k) && v <= 0)) { if (ay) sorun.push({ ay, seri: k[0] === 't' ? 'tufe' : 'ufe', neden: `"${String(c.v).slice(0, 20)}" sayı olarak okunamadı (${i + 1}. satır)` }); continue; }
        veri[k] = v; dolu = true;
      }
      if (!ay) { if (dolu) sorun.push({ ay: null, seri: null, neden: `${i + 1}. satırın ayı okunamadı${h ? `: "${String(h.v).slice(0, 20)}"` : ''}` }); continue; }
      if (!dolu) continue;
      if (gorulen.has(ay)) { sorun.push({ ay, seri: null, neden: `dosyada iki kez yazılı; ilki alındı (${i + 1}. satır atlandı)` }); continue; }
      gorulen.add(ay); satirlar.push(Object.assign({ ay, no: i + 1 }, veri));
    }
    return { sayfa: sf.ad, satirlar: satirlar.sort((p, q) => p.ay.localeCompare(q.ay)), sorun };
  };

  // ---------------- karşılaştırma ----------------
  /** Dosyayı programla karşılaştırır: yalnız farklı olanlar. Eskiden yeniye işlenir, çünkü oranla yazılan ay bir öncekine dayanır.
      → { liste: [{ seri, ay, eski, yeni, dEski, dYeni, yeniAy, m }], sorun, uygula() } */
  X.karsilastir = function (c) {
    const liste = [], sorun = c.sorun.slice(), fark = (a, b, e) => a !== undefined && (!ok(b) || Math.abs(a - b) > e);
    const isle = (yazilan) => {
      for (const r of c.satirlar) for (const seri of ['tufe', 'ufe']) {
        const T = seri === 'tufe', simdi = E.deger(seri, r.ay), o = E.onceki(r.ay, seri), bek = T && !GT.h.tufeKayit(r.ay) && r.ay > (E.sonGirilen() || ''), eski = bek ? null : simdi, dEski = bek ? null : E.aylik(seri, r.ay);
        const e = T ? r.t03 : r.uEnd, e25 = T && r.ay >= '2005-01' ? r.t25 : undefined, d = T ? r.tOran : r.uOran;
        let m = null;
        const fA = fark(e, eski, 0.005), fB = fark(e25, bek ? null : E.tufe25(r.ay), 0.005), fD = d !== undefined && (!ok(dEski) || Math.abs(d - dEski) > 5e-5);
        if (fA && fB && Math.abs(e / E.K - e25) > 0.011) { if (yazilan) sorun.push({ ay: r.ay, seri, neden: `iki endeks birbirini tutmuyor: ${u.fmt(e25, 2)} (2025=100) ve ${u.fmt(e, 2)} (2003=100)` }); continue; }
        if (fA) m = { e03: u.yuvarla(e, 2), yz: null }; else if (fB) m = { e03: u.yuvarla(e25 * E.K, 2), yz: null }; else if (fD) m = ok(o) ? E.isleSeri(seri, { e03: bek ? null : simdi, yz: null }, 'yz', d * 100, r.ay) : null;
        if (fD && !ok(o) && (!m || !ok(m.e03))) { if (yazilan) sorun.push({ ay: r.ay, seri, neden: T && bek && E.bekleyen()[0] && r.ay !== E.bekleyen()[0] ? `önce ${u.ayAd(E.bekleyen()[0])} girilmeli` : `önceki ayın ${AD[seri]}'si yok` }); continue; }
        if (!m || !ok(m.e03)) continue;
        // aynı satırda hem endeks hem oran yazıldıysa ve yalnız yuvarlama kadar farklıysa yazılan oran geçerlidir
        if (T && (fA || fB) && d !== undefined && ok(o) && !ok(m.yz)) { const h = m.e03 / o - 1; if (Math.abs(h - d) <= 2e-4 && u.yuvarla(h, 4) !== u.yuvarla(d, 4)) m.yz = d; }
        if (bek) { const s = E.bekleyen()[0]; if (r.ay !== s) { if (yazilan) sorun.push({ ay: r.ay, seri, neden: `önce ${u.ayAd(s)} girilmeli` }); continue; } }
        if (!T && eski === null && !ok(E.ufe(u.ayKaydir(r.ay, -1)))) { if (yazilan) sorun.push({ ay: r.ay, seri, neden: 'önceki ayın Yİ-ÜFE\'si yok' }); continue; }
        E.duzelt(seri, r.ay, m); GT.h.temizle();
        if (yazilan) yazilan.push({ seri, ay: r.ay, eski, yeni: E.deger(seri, r.ay), dEski, dYeni: E.aylik(seri, r.ay), yeniAy: eski === null });
      }
    };
    const d = E.dene(() => isle(liste));
    return { liste: liste.sort((p, q) => q.ay.localeCompare(p.ay) || (p.seri === 'tufe' ? -1 : 1)), sorun, degisen: d.degisen, uygula: () => E.islet(() => isle(null)) };
  };

  // ---------------- ekran ----------------
  function onizleme(k, dosya) {
    const t = k.liste.filter((x) => x.seri === 'tufe').length, f = k.liste.length - t, uz = k.liste.filter((x) => Math.abs(x.dYeni) > 0.3 && x.ay > '1996-01').length;
    const tablo = k.liste.length ? `<div class="tablo-kap te-xl-kap"><table class="tufe-tablo te-xl"><thead><tr><th>Ay</th><th class="sol">Endeks</th><th>Programda</th><th>Excel'de</th><th>Aylık, eski</th><th>Aylık, yeni</th></tr></thead><tbody>${k.liste.map((x) => `<tr class="${x.seri}"><th>${u.esc(u.ayAd(x.ay))}</th><td class="sol"><b class="te-et ${x.seri}">${AD[x.seri]}</b></td><td>${x.eski === null ? 'yok' : u.fmt(x.eski, 2)}</td><td><b>${u.fmt(x.yeni, 2)}</b></td><td>${yz(x.dEski)}</td><td><b>${yz(x.dYeni)}</b>${Math.abs(x.dYeni) > 0.3 && x.ay > '1996-01' ? ' ⚠' : ''}</td></tr>`).join('')}</tbody></table></div>` : '';
    const hesap = k.degisen.length ? `<div class="te-xl-hesap"><b>Hesabı değişen aylar</b><ul>${k.degisen.slice().reverse().map((x) => `<li>${u.esc(u.ayAd(x.ay))}: ${yz(x.o)} → <b>${yz(x.y)}</b>${x.kilitli ? ' 🔒 kilitli, onay sorulur' : ''}</li>`).join('')}</ul></div>` : k.liste.length ? '<p class="te-xl-hesap">Programdaki hiçbir ayın hesabı değişmez.</p>' : '';
    const sorun = k.sorun.length ? `<div class="te-xl-sorun"><b>Alınmayan satırlar (${k.sorun.length})</b><ul>${k.sorun.slice(0, 40).map((x) => `<li>${x.ay ? u.esc(u.ayAd(x.ay)) + (x.seri ? ' ' + AD[x.seri] : '') + ': ' : ''}${u.esc(x.neden)}</li>`).join('')}</ul></div>` : '';
    const bas = k.liste.length ? `<p class="te-xl-bas"><b>${[t ? `${t} ayın TÜFE'si` : '', f ? `${f} ayın Yİ-ÜFE'si` : ''].filter(Boolean).join(' ve ')} değişecek.</b> Öbür aylar aynı kalır.${uz ? ` <b class="te-uyar">⚠ ${uz} satırda aylık değişim %30'dan büyük; kontrol edin.</b>` : ''}</p>` : `<p class="te-xl-bas"><b>Dosyadaki bütün rakamlar programla aynı.</b> Değişecek bir şey yok.</p>`;
    return u.modal({ baslik: `Excel'den yükle · ${dosya}`, icerik: `<div class="te-xl-ic">${bas}${hesap}${tablo}${sorun}</div>`, genis: true, butonlar: k.liste.length ? [{ yazi: 'Vazgeç', deger: false }, { yazi: `Uygula (${k.liste.length})`, tip: 'ana', deger: true }] : [{ yazi: 'Kapat', tip: 'ana', deger: false }] });
  }
  /** Dosyayı okur, farkları gösterir, onaylanırsa uygular → uygulandıysa true */
  X.yukle = async function (dosya) {
    let c;
    try {
      if (/\.xls$/i.test(dosya.name)) throw new Error('Eski .xls biçimi okunamaz. Excel\'de "Farklı kaydet › Excel Çalışma Kitabı (.xlsx)" ile kaydedip yeniden deneyin.');
      c = X.coz(await GT.xlsx.oku(await dosya.arrayBuffer()));
      if (!c) throw new Error('Dosyada "Ay" ve "TÜFE endeksi" başlıkları bulunamadı. "Excel şablonu"nu indirip onu doldurun.');
    } catch (e) { await u.bilgi(e.message, 'Excel okunamadı'); return false; }
    const k = X.karsilastir(c);
    if (!(await onizleme(k, dosya.name))) return false;
    if (!(await k.uygula())) return false;
    u.toast(`✓ ${k.liste.length} rakam Excel'den alındı. Geri almak için ↶ Geri al.`, 'ok');
    return true;
  };
  X.sec = function () {
    return new Promise((r) => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.xlsm,.xls'; i.className = 'te-dosya'; i.hidden = true;
      i.onchange = async () => { const f = i.files[0]; i.remove(); r(f ? await X.yukle(f) : false); };
      i.addEventListener('cancel', () => { i.remove(); r(false); });
      document.body.appendChild(i); i.click();
    });
  };
})();
