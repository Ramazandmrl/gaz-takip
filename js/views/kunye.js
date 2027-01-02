/* Gaz Takip Programı - Detay künye (v85, kullanıcı istedi: "tedarikçilerin ünvanını, VKN, vergi dairesi gibi bilgilerini detay künyesine yaz, Enerya
   şirketleri için de detay künye yarat; mevcut yerde uzun ismi yerine kısa ismi yazıp şirket üzerinde linklediğimizde detay künyesine gidebilelim,
   varsa IBAN bilgisini de al").
   - Ayarlar › Şirketler ve Tedarikçiler listelerinde kısa ad bağlantıdır; künye aynı yerde açılır: "Ayarlar › Şirketler › Denizli".
   - Düzenle / Kaydet düğmeleri js/views/tanim-liste.js'teki ortak düzendir. Kendi yetkisi vardır: "Detay Künyeler" (js/yetki.js).
   - Alanlar kaydın kendisinde durur (unvan, cari, vd, vkn, iban, adres, tel, faks, eposta). Aynı şirket kodlu iller (Nevşehir, Niğde) tek
     şirkettir: künyeleri ortaktır, birine yazılan ötekine de yazılır.
   - Gerçek bilgiler kodda durmaz: ilk değerler bu bilgisayardaki veri/tanim-ek.js dosyasından bir kez okunur (js/tanim-ek.js). */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, esc = u.esc, app = GT.app, K = GT.kabuk, D = K.d, Z = GT.yetki, I = GT.simge, TL = GT.tanimListe, N = (GT.kunye = {});
  const A = () => GT.S.ana, yz = (v) => String(v === null || v === undefined ? '' : v).trim(), sikis = (v) => yz(v).replace(/\s+/g, '');

  // ---------------- numara denetimleri ----------------
  /** Vergi kimlik no (10 hane) ya da T.C. kimlik no (11 hane): kontrol basamağı tutuyor mu */
  N.vknMi = function (v) {
    const s = sikis(v), d = [...s].map(Number);
    if (/^\d{10}$/.test(s)) { let t = 0; for (let i = 0; i < 9; i++) { const a = (d[i] + 9 - i) % 10; t += a ? (a * 2 ** (9 - i)) % 9 || 9 : 0; } return (10 - (t % 10)) % 10 === d[9]; }
    if (/^[1-9]\d{10}$/.test(s)) { const tek = d[0] + d[2] + d[4] + d[6] + d[8], cift = d[1] + d[3] + d[5] + d[7]; return (((tek * 7 - cift) % 10) + 10) % 10 === d[9] && d.slice(0, 10).reduce((a, b) => a + b, 0) % 10 === d[10]; }
    return false;
  };
  /** IBAN: uzunluk ve mod 97. Türkiye IBAN'ı 26 karakterdir */
  N.ibanMi = function (v) {
    const s = sikis(v).toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s) || (s.startsWith('TR') && !/^TR\d{24}$/.test(s))) return false;
    let m = 0; for (const c of s.slice(4) + s.slice(0, 4)) for (const r of /\d/.test(c) ? c : String(c.charCodeAt(0) - 55)) m = (m * 10 + +r) % 97;
    return m === 1;
  };
  /** Banka adı IBAN'ın içindeki banka kodundan bulunur (Türkiye banka kodları) */
  const BANKA = { '00010': 'Ziraat Bankası', '00012': 'Halkbank', '00015': 'VakıfBank', '00032': 'TEB', '00046': 'Akbank', '00059': 'Şekerbank', '00062': 'Garanti BBVA', '00064': 'İş Bankası', '00067': 'Yapı Kredi', '00099': 'ING', '00103': 'Fibabanka', '00111': 'QNB', '00123': 'HSBC', '00124': 'Alternatif Bank', '00125': 'Burgan Bank', '00134': 'DenizBank', '00135': 'Anadolubank', '00143': 'Aktif Bank', '00146': 'Odeabank', '00203': 'Albaraka Türk', '00205': 'Kuveyt Türk', '00206': 'Türkiye Finans', '00209': 'Ziraat Katılım', '00210': 'Vakıf Katılım', '00211': 'Emlak Katılım' };
  N.banka = (v) => { const s = sikis(v).toUpperCase(); return s.startsWith('TR') ? BANKA[s.slice(4, 9)] || '' : ''; };
  const ibanYaz = (v) => sikis(v).toUpperCase().replace(/(.{4})(?=.)/g, '$1 ');

  // ---------------- kayıtlar ----------------
  const gazSira = (r) => (r.ad === 'BOTAŞ' ? 0 : { LNG: 1, CNG: 2 }[r.gaz] || 3);
  const TUR = {
    sirketler: { ad: 'Şirketler', ikon: 'bina', renk: (r) => r.renk || u.sirketRenk(r.ad), sira: (a, b) => (+a.sk || 1e9) - (+b.sk || 1e9) || (a.sira || 0) - (b.sira || 0), kim: (r) => (r.sk ? 'sk' + r.sk : r.ad) },
    tedarikciler: { ad: 'Tedarikçiler', ikon: 'kamyon', renk: () => '', sira: (a, b) => gazSira(a) - gazSira(b) || a.ad.localeCompare(b.ad, 'tr'), kim: (r) => r.ad },
  };
  /** Künyesi ortak olan kayıtlar (aynı şirket kodlu iller) */
  const ortak = (tur, r) => A()[tur].filter((x) => TUR[tur].kim(x) === TUR[tur].kim(r));
  /** [bölüm, [[alan, ad, seçenekler]]] ; _ ile başlayan alan yalnız gösterilir */
  const BOLUM = (tur) => [
    ['Kimlik', [['unvan', 'Tam Ünvan'], tur === 'sirketler' ? ['_sk', 'Şirket Kodu', { ver: (r) => yz(r.sk) }] : ['_gaz', 'Gaz Türü', { ver: (r) => yz(r.gaz) }], ['cari', 'SAP Cari Kodu']]],
    ['Vergi', [['vd', 'Vergi Dairesi'], ['vkn', 'Vergi No', { kop: 1, yer: '10 haneli VKN', mod: 'numeric' }]]],
    ['Banka', [['iban', 'IBAN', { kop: 1, yer: 'TR…', fmt: ibanYaz }], ['_banka', 'Banka', { ver: (r) => N.banka(r.iban) }]]],
    ['İletişim', [['adres', 'Adres', { uzun: 1 }], ['tel', 'Telefon', { mod: 'tel' }], ['faks', 'Faks', { mod: 'tel' }], ['eposta', 'E-posta', { mod: 'email' }]]],
  ];
  const YAZILAN = ['unvan', 'cari', 'vd', 'vkn', 'iban', 'adres', 'tel', 'faks', 'eposta'];
  /** IBAN'ın altındaki yazı: hata ya da başka künyede de duran aynı IBAN */
  function ibanNot(v, tur, r) {
    const s = sikis(v).toUpperCase(); if (!s) return ''; if (!N.ibanMi(s)) return 'Bu IBAN geçerli değil: numaralardan biri eksik ya da yanlış.';
    const l = [...new Set(Object.keys(TUR).flatMap((t) => A()[t].filter((x) => sikis(x.iban).toUpperCase() === s && !(t === tur && TUR[t].kim(x) === TUR[tur].kim(r))).map((x) => x.ad)))];
    return l.length ? `Aynı IBAN ${l.map(esc).join(', ')} künyesinde de yazıyor; hangisinin doğru olduğunu kontrol edin.` : '';
  }
  const vknNot = (v) => (sikis(v) && !N.vknMi(v) ? 'Bu vergi numarası geçerli değil: 10 hane olmalı ve kontrol basamağı tutmalı.' : '');

  // ---------------- açma, kapama ----------------
  /** Listedeki kısa ad: künyeyi görme yetkisi yoksa düz yazı */
  N.bag = (tur, r) => (Z.gor('kunye') ? `<button type="button" class="kn-bag" data-kunye="${tur}" data-ad="${esc(r.ad)}" title="${esc(r.ad)} künyesini aç">${esc(r.ad)}${I('sag')}</button>` : esc(r.ad));
  let yer = 0; // listenin kaydırma yeri: geri dönünce aynı satır görünür
  N.ac = function (tur, ad) {
    const r = A()[tur].find((x) => x.ad === ad); if (!r || !Z.gor('kunye')) return;
    if (!D.kunye) yer = scrollY; D.ayar = tur; D.kunye = { tur, ad }; TL.formBirak(id(tur, r));
    if (app.sayfa === 'ayar') app.ciz(); else app.git('ayar');
    // dar pencerede sol menü üstte durur: künye ekranın altında kalmasın
    const e = document.querySelector('.kn-ust'), y = e ? e.getBoundingClientRect().top + scrollY : 0; scrollTo(0, y > innerHeight * .6 ? y - 90 : 0);
  };
  N.kapat = function () { D.kunye = null; if (app.sayfa === 'ayar') app.ciz(); app.gezGoster(); scrollTo(0, yer); };
  const id = (tur, r) => `kunye|${tur}|${TUR[tur].kim(r)}`;
  /** Ayarlar'da açık olan künyenin kaydı; yoksa null */
  N.acik = function (bolum) {
    const k = D.kunye; if (!k) return null; const r = k.tur === bolum && Z.gor('kunye') && A()[k.tur].find((x) => x.ad === k.ad);
    if (!r) D.kunye = null; return r || null;
  };
  /** Sayfa başlığındaki yol: Şirketler › Denizli */
  N.yol = (r) => `<button type="button" class="kn-yol" data-kunyedon>${TUR[D.kunye.tur].ad}</button>${I('sag')}<span>${esc(r.ad)}</span>`;
  document.addEventListener('click', async (e) => {
    const x = e.target.closest('[data-kunye], [data-kunyedon], [data-kunyekop]'); if (!x) return;
    if (x.dataset.kunyekop !== undefined) { const ok = await u.kopyala(esc(x.dataset.kunyekop), x.dataset.kunyekop); u.toast(ok ? `${x.dataset.ad} kopyalandı` : 'Kopyalanamadı', ok ? 'ok' : 'hata'); return; }
    if (x.dataset.kunyedon !== undefined) N.kapat(); else N.ac(x.dataset.kunye, x.dataset.ad);
  });

  // ---------------- ekran ----------------
  function govde(tur, r, acik) {
    const sat = ([k, ad, o = {}]) => {
      const v = o.ver ? o.ver(r) : yz(r[k]), yaz = o.fmt && v ? o.fmt(v) : v, not = k === 'iban' ? ibanNot(v, tur, r) : k === 'vkn' ? vknNot(v) : '', kutu = acik && !o.ver;
      const ic = !kutu ? `<span class="kn-v${k === 'vkn' || k === 'iban' ? ' no' : ''}"${k === '_banka' ? ' data-kbanka' : ''}>${yaz ? esc(yaz) : `<span class="tn-bos">${o.ver ? '–' : 'Girilmedi'}</span>`}</span>`
        : o.uzun ? `<textarea name="${k}" rows="2" aria-label="${ad}">${esc(yaz)}</textarea>` : `<input type="text" name="${k}" value="${esc(yaz)}" aria-label="${ad}" autocomplete="off"${o.yer ? ` placeholder="${o.yer}"` : ''}${o.mod ? ` inputmode="${o.mod}"` : ''}>`;
      return `<div class="kn-sat"><span class="kn-et">${ad}</span><div class="kn-d">${ic}${o.kop && v && !kutu ? `<button type="button" class="kn-kop" data-kunyekop="${esc(k === 'iban' ? sikis(v) : v)}" data-ad="${ad}" title="${ad} kopyala" aria-label="${ad} kopyala">${I('kopya')}</button>` : ''}${k === 'iban' || k === 'vkn' ? `<small class="kn-not" data-knot="${k}"${not ? '' : ' hidden'}>${not}</small>` : ''}</div></div>`;
    };
    return BOLUM(tur).map(([b, l]) => `<section class="kn-bol"><h4>${b}</h4><div>${l.map(sat).join('')}</div></section>`).join('');
  }
  N.ciz = function (kap) {
    setTimeout(app.gezGoster, 0);
    const { tur } = D.kunye, r = N.acik(tur), T = TUR[tur], l = A()[tur].slice().sort(T.sira), tek = l.filter((x, i) => l.findIndex((y) => T.kim(y) === T.kim(x)) === i), i = tek.findIndex((x) => T.kim(x) === T.kim(r));
    const es = ortak(tur, r), ok = (x, ik, ad) => `<button type="button" class="y-yuv" ${x ? `data-kunye="${tur}" data-ad="${esc(x.ad)}" title="${esc(x.ad)}"` : 'disabled'} aria-label="${ad}${x ? ': ' + esc(x.ad) : ''}">${I(ik)}</button>`;
    kap.append(u.el(`<div class="kn-ust"><button type="button" class="y-don" data-kunyedon>${I('sol')}${T.ad}</button><div class="kn-gez">${ok(tek[i - 1], 'sol', 'Önceki')}<span>${i + 1} / ${tek.length}</span>${ok(tek[i + 1], 'sag', 'Sonraki')}</div></div>`));
    kap.append(u.el(`<div class="kn-bas"><span class="kn-rozet"${T.renk(r) ? ` style="--kr:${esc(T.renk(r))}"` : ''}>${I(T.ikon)}</span><div><h3>${esc(r.ad)}</h3><p>${yz(r.unvan) ? esc(r.unvan) : 'Tam ünvanı girilmedi'}</p></div></div>`));
    const f = u.el('<div class="kn-form"></div>'); kap.append(f);
    TL.form(f, {
      id: id(tur, r), ad: `${r.ad} künyesi`, yk: 'kunye', sinif: 'y-vk kn-kart', govde: (acik) => govde(tur, r, acik),
      not: `${es.length > 1 ? `${es.map((x) => esc(x.ad)).join(' ve ')} aynı şirkettir (${esc(r.sk)}); künyeleri ortaktır. ` : ''}İlk bilgiler SAP satıcı kaydından alındı. Vergi numarası ve IBAN kaydedilirken denetlenir; banka adı IBAN’dan bulunur.`,
      kaydet(oku) {
        const y = {}; for (const k of YAZILAN) y[k] = yz(oku(k)).replace(/\s+/g, ' ');
        y.vkn = sikis(y.vkn); y.iban = sikis(y.iban).toUpperCase();
        if (y.vkn && !N.vknMi(y.vkn)) return 'Vergi numarası geçerli değil; kaydedilmedi'; if (y.iban && !N.ibanMi(y.iban)) return 'IBAN geçerli değil; kaydedilmedi'; if (y.eposta && !/^\S+@\S+\.\S+$/.test(y.eposta)) return 'E-posta adresi geçerli değil; kaydedilmedi';
        for (const x of ortak(tur, r)) for (const k of YAZILAN) if (y[k] !== yz(x[k])) { if (y[k]) x[k] = y[k]; else delete x[k]; }
        return '';
      },
    });
    // yazarken: banka adı ve uyarı hemen görünür
    f.addEventListener('input', (e) => {
      const k = e.target.name, n = f.querySelector(`[data-knot="${k}"]`); if (!n) return; const t = k === 'iban' ? ibanNot(e.target.value, tur, r) : vknNot(e.target.value);
      n.innerHTML = t; n.hidden = !t; if (k === 'iban') f.querySelector('[data-kbanka]').textContent = N.banka(e.target.value) || '–';
    });
  };
})();
