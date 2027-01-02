/* Gaz Takip Programı - Ayarlar listelerinin ortak düzeni (v83, kullanıcı istedi: "programdaki tüm kilit yapısını kaldır baştan başlıyoruz. Ayarlarda
   Ekle yanında Kaydet butonu da olsun, Kaydet deyince eklenen hemen alta gelsin. Düzenle ile değiştirilebilir alanlar aktifleşmeli, yoksa Kaydet ile
   pasif olarak alta gelmeli").
   - Liste pasif açılır: bütün hücreler düz yazıdır.
   - Ekle: en üstte boş bir satır açılır. Kaydet'e basınca kayıt düğmelerin hemen altına, pasif olarak gelir (oturum boyunca üstte ve işaretli durur).
   - Düzenle: bütün satırların değiştirilebilir alanları açılır, satır başına sil düğmesi gelir. Kaydet'e kadar hiçbir şey değişmez; Vazgeç hepsini bırakır.
   Kaydedilmemiş liste varken program kapatılırsa js/cikis.js sorar (GT.tanimTaslak).

   Ekle, Düzenle ve satır silme, başlığın kendi yetkisine bağlıdır (v84, js/yetki.js): yetkisi olmayan düğme hiç görünmez.

   GT.tanimListe.ciz(kap, tanim, ay). tanim: {
     id, ad: 'Şirketler', tekil: 'şirket', yk: yetki başlığı (yoksa id),
     veri(): kayıtlar, anahtar(r): kaydı tanıtan değer, sutunlar(ay): js/grid.js sütunları + { yeniye: yalnız yeni satırda yazılır },
     bos(): boş kayıt (yoksa Ekle olmaz), dogrula(r, ötekiler) → hata yazısı ya da '', silinmez(r) → neden silinemeyeceği ya da '' (silme: false → silinmez),
     hazirla(r) / topla(r): düzenlemeye açılırken / kaydedilirken kopyayı değiştirir, once({ ek, duz, sil }) → false ise kaydedilmez,
     uygula({ ek, duz, sil }): kayıtları kendisi yazar (yoksa veri() dizisine yazılır), sakla(dizi): yazdıktan sonra (yoksa tanımlar kaydedilir),
     suz(r): gösterilecek mi, sira(a, b), not: alttaki kısa açıklama, satirRenk(r) }
   GT.tanimListe.form(kap, { id, ad, yk, sinif, govde(açık mı) → kutuların HTML'i, kaydet(oku) → hata yazısı ya da '' }): tek kayıtlık ayar sayfaları, aynı düğmelerle */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, Z = GT.yetki, esc = u.esc, L = (GT.tanimListe = {});
  const kopya = (x) => JSON.parse(JSON.stringify(x)), yaz = (x) => JSON.stringify(x);
  const T = {}; // liste ya da form adı → { def, yeni, duz, son } | { def, form: true, acik, deger, ilk }
  const I = (ad) => GT.simge(ad);

  /** Başlıkta bu iş yapılabilir mi (telefonda hiçbiri yapılmaz) */
  const izin = (def, is) => !GT.app.telSalt && Z.var(def.yk || def.id, is) && Z.gor(def.yk || def.id);
  /** Alttaki açıklama; silme kapalıysa nedeni de yazar */
  const notHtml = (def) => {
    const s = !def.bos || def.silme === false || GT.app.telSalt || izin(def, 's') ? '' : !Z.kurulu() ? 'Silme kapalı: yalnız silme yetkisi olan kişi, girişten sonra silebilir. <button type="button" class="tn-bag" data-yayar="giris">Kullanıcıları tanımla</button>' : !izin(def, 'e') && !izin(def, 'd') ? 'Bu listeyi yalnız görebilirsiniz.' : `${izin(def, 'd') ? 'Silme' : 'Düzenleme ve silme'} yetkiniz yok.`;
    return def.not || s ? `<p class="tn-not">${def.not || ''}${s ? `${def.not ? '<br>' : ''}${s}` : ''}</p>` : '';
  };
  // ---------------- ortak düğmeler ----------------
  /** d: { ekle, duzenle: var mı, acik: düzenleme açık mı, n: kaydedilmemiş değişiklik, durum: yazı } */
  function dugmeler(d) {
    const ac = d.acik || d.n > 0 || d.yeni;
    const b = (k, ik, ad, { dolu = false, kapali = false, basili, ip = '' } = {}) => `<button type="button" class="y-dugme${dolu ? ' dolu' : ''}" data-t="${k}"${kapali ? ' disabled' : ''}${basili === undefined ? '' : ` aria-pressed="${basili}"`}${ip ? ` title="${ip}"` : ''}>${ik ? I(ik) : ''}${ad}</button>`;
    return (d.ekle ? b('ekle', 'arti', 'Ekle', { dolu: !ac, ip: 'En üstte boş bir satır açar' }) : '')
      + b('kaydet', 'kaydet', 'Kaydet', { dolu: !!ac, kapali: !ac, ip: ac ? '' : 'Önce Ekle ya da Düzenle’ye basın' })
      + (d.duzenle ? b('duzenle', 'kalem', 'Düzenle', { dolu: !ac && !d.ekle, kapali: d.acik, basili: !!d.acik, ip: d.acik ? 'Düzenleme açık' : 'Değiştirilebilir alanları açar' }) : '')
      + (ac ? b('vazgec', '', 'Vazgeç') : '')
      + `<span class="tn-durum" aria-live="polite">${d.durum}</span>`;
  }
  /** Düğmeler yerinde güncellenir: kutudan çıkarken düğme yeniden çizilirse Kaydet'e basış boşa gider */
  function cubukYaz(ust, html) {
    const y = u.el(`<div>${html}</div>`), yeni = [...y.querySelectorAll('[data-t]')], eski = [...ust.querySelectorAll('[data-t]')];
    if (!eski.length || eski.map((b) => b.dataset.t).join() !== yeni.map((b) => b.dataset.t).join()) { ust.innerHTML = html; return; }
    eski.forEach((b, i) => { const n = yeni[i]; b.className = n.className; b.disabled = n.disabled; b.title = n.title; if (n.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', n.getAttribute('aria-pressed')); });
    ust.querySelector('.tn-durum').innerHTML = y.querySelector('.tn-durum').innerHTML;
  }
  const cubuk = () => u.el('<div class="tn-ust" role="group" aria-label="Ekle, kaydet, düzenle"></div>');
  const birak = async (n) => !n || u.onay(`Kaydedilmemiş ${n === 1 ? 'değişiklik' : `${n} değişiklik`} bırakılsın mı?`, { evet: 'Bırak', tehlike: true });
  /** Yazılmakta olan kutu önce listeye geçsin */
  const odakBirak = () => { const o = document.activeElement; if (o && o !== document.body && o.blur) o.blur(); };

  // ---------------- listeler ----------------
  const degisen = (t) => (t.duz ? t.duz.satir.filter((s) => yaz(s.r) !== s.asil) : []);
  const bosMu = (t, r) => yaz(r) === t.bos;
  const sayi = (t) => (t.form ? Object.keys(t.deger).filter((k) => t.deger[k] !== t.ilk[k]).length : t.yeni.filter((r) => !bosMu(t, r)).length + degisen(t).length + (t.duz ? t.duz.sil.length : 0));
  const durum = (def) => { const t = T[def.id] || (T[def.id] = { yeni: [], duz: null, son: [] }); t.def = def; return t; };
  const ekle = (t) => { const r = t.def.bos(); t.bos = yaz(r); t.yeni.unshift(r); };
  const duzenle = (t) => {
    const { def } = t;
    t.duz = { sil: [], satir: def.veri().map((r) => { const c = kopya(r); if (def.hazirla) def.hazirla(c); return { k: def.anahtar(r), asil: yaz(c), r: c }; }) };
  };
  const birakHepsi = (t) => { t.yeni = []; t.duz = null; };

  async function kaydet(t) {
    odakBirak();
    const { def } = t, ek = t.yeni.filter((r) => !bosMu(t, r)), duz = degisen(t), sil = t.duz ? t.duz.sil : [];
    if (!ek.length && !duz.length && !sil.length) { birakHepsi(t); return true; }
    for (const [l, is] of [[ek, 'e'], [duz, 'd'], [sil, 's']]) if (l.length && !izin(def, is)) return Z.yok(def.yk || def.id, is);
    const hepsi = (t.duz ? t.duz.satir.map((s) => s.r) : def.veri()).concat(ek);
    for (const r of ek.concat(duz.map((s) => s.r))) { const hata = def.dogrula ? def.dogrula(r, hepsi.filter((x) => x !== r)) : ''; if (hata) { u.toast(hata, 'hata'); return false; } }
    if (def.once && !(await def.once({ ek, duz, sil }))) return false;
    // yetki yukarıda listenin kendi başlığında denetlendi; bağlı alanlar (hesap adı, lokasyonun ilk fiyatı) ayrı yetki istemez
    GT.store.serbestIslem(() => yazHepsi(def, ek, duz, sil));
    t.son = ek.map((r) => def.anahtar(r)).concat(t.son.filter((k) => !sil.includes(k)));
    const ne = [ek.length && `${ek.length} ${def.tekil} eklendi`, duz.length && `${duz.length} ${def.tekil} güncellendi`, sil.length && `${sil.length} ${def.tekil} silindi`].filter(Boolean).join(', ');
    birakHepsi(t); u.toast(u.ilkB(ne), 'ok');
    return true;
  }
  function yazHepsi(def, ek, duz, sil) {
    for (const r of ek.concat(duz.map((s) => s.r))) if (def.topla) def.topla(r);
    if (def.uygula) def.uygula({ ek, duz, sil });
    else {
      const l = def.veri(), bul = (k) => l.findIndex((r) => def.anahtar(r) === k);
      for (const s of duz) { const o = l[bul(s.k)], a = JSON.parse(s.asil); if (!o) continue; for (const k of new Set(Object.keys(a).concat(Object.keys(s.r)))) if (yaz(a[k]) !== yaz(s.r[k])) { if (s.r[k] === undefined) delete o[k]; else o[k] = s.r[k]; } }
      for (const k of sil) { const i = bul(k); if (i >= 0) l.splice(i, 1); }
      l.push(...ek);
      if (def.sakla) def.sakla(l); else GT.store.anaDegisti();
    }
  }

  L.ciz = function (kap, def, ay) {
    const t = durum(def), ekler = !!def.bos && izin(def, 'e'), duzer = izin(def, 'd'), siler = def.silme !== false && izin(def, 's'), salt = !ekler && !duzer && !siler, ust = cubuk(), g = u.el('<div class="tn-tablo"></div>');
    const yeniMi = (r) => t.yeni.includes(r), acik = () => !!t.duz;
    const ustYaz = () => {
      if (salt) return;
      const n = sayi(t), k = def.veri().length, yeni = t.yeni.length > 0;
      cubukYaz(ust, dugmeler({ ekle: ekler, duzenle: duzer || siler, acik: acik(), n, yeni, durum: n ? `<b>${n}</b> değişiklik kaydedilmedi` : yeni ? 'Yeni satırı doldurup Kaydet’e basın' : acik() ? 'Düzenleme açık' : `${k} ${def.tekil}` }));
    };
    const ciz = () => {
      const canli = (t.duz ? t.duz.satir.map((s) => s.r) : def.veri().slice()).filter((r) => !def.suz || def.suz(r)), sonSira = (r) => { const i = t.son.indexOf(def.anahtar(r)); return i < 0 ? 1e6 : i; };
      if (def.sira && !t.duz) canli.sort(def.sira); else if (def.sira && t.duz && !t.duz.sirali) { t.duz.satir.sort((a, b) => def.sira(a.r, b.r)); t.duz.sirali = true; g.innerHTML = ''; ciz(); return; }
      const satirlar = t.yeni.concat(canli.map((r, i) => ({ r, i })).sort((a, b) => sonSira(a.r) - sonSira(b.r) || a.i - b.i).map((x) => x.r));
      const sut = def.sutunlar(ay, { yeni: t.yeni.length > 0, duz: acik() }).filter(Boolean).map((s) => Object.assign({}, s, { duzen: (r) => (yeniMi(r) || (acik() && duzer && !s.yeniye)) && (!s.duzen || s.duzen(r)) }));
      if (!salt && (t.yeni.length || (acik() && siler))) {
        sut.push({ b: '', k: '_sil', tip: 'btn', yazi: '', aciklama: 'Satırı sil', gizle: (r) => !yeniMi(r) && (!acik() || !siler), tik: (r) => {
          odakBirak();
          if (yeniMi(r)) { t.yeni.splice(t.yeni.indexOf(r), 1); hepsi(); return; }
          const neden = def.silinmez ? def.silinmez(r) : ''; if (neden) { u.bilgi(neden); return; }
          const i = t.duz.satir.findIndex((s) => s.r === r); t.duz.sil.push(t.duz.satir[i].k); t.duz.satir.splice(i, 1); hepsi();
        } });
      }
      GT.grid.ciz(g, {
        satirlar, sutunlar: sut, pasif: !acik() && !t.yeni.length, satirRenk: def.satirRenk, bos: def.yok || 'Kayıt yok', sinif: 'tn-grid',
        satirSinif: (r) => [r.aktif === false ? 'pasif' : '', yeniMi(r) ? 'tn-yeni' : t.son.includes(def.anahtar(r)) ? 'tn-son' : ''].filter(Boolean).join(' '),
        al: (r, s) => (s.al ? s.al(r) : r[s.k] === undefined ? null : r[s.k]),
        yaz: (r, s, v) => { if (s.yaz) s.yaz(r, v); else r[s.k] = v; },
        degisti: () => { ustYaz(); if (def.degisti) def.degisti(); },
      });
      g.querySelectorAll('td > .ikon-btn[title="Satırı sil"]').forEach((b) => { b.innerHTML = I('cop'); b.setAttribute('aria-label', 'Satırı sil'); });
    };
    const hepsi = () => { ustYaz(); ciz(); };
    L.yenile = () => { if (g.isConnected) ciz(); };
    ust.onclick = async (e) => {
      const b = e.target.closest('[data-t]'); if (!b || b.disabled) return; const is = b.dataset.t;
      if (is === 'kaydet') { if (await kaydet(t)) { if (GT.app.sayfa && g.isConnected) GT.app.ciz(); } else ustYaz(); return; }
      odakBirak();
      if (is === 'ekle') ekle(t); else if (is === 'duzenle') duzenle(t);
      else if (is === 'vazgec') { if (!(await birak(sayi(t)))) return; birakHepsi(t); }
      hepsi();
      const ilk = is === 'ekle' ? g.querySelector('.tn-yeni .gi') : null; if (ilk) ilk.focus({ preventScroll: false });
    };
    if (!salt) kap.append(ust);
    if (def.ust) kap.append(def.ust);
    kap.append(g);
    if (notHtml(def)) kap.append(u.el(notHtml(def)));
    hepsi();
  };

  // ---------------- tek kayıtlık ayarlar ----------------
  L.form = function (kap, def) {
    const t = T[def.id] || (T[def.id] = { form: true, acik: false, deger: {}, ilk: {} }); t.def = def;
    const salt = !izin(def, 'd'), ust = cubuk(), k = u.el(`<div class="${def.sinif || 'kart'} tn-form">${def.govde(t.acik && !salt)}</div>`), kutular = () => u.$$('input[name], textarea[name], select[name]', k);
    const ustYaz = () => { if (!salt) cubukYaz(ust, dugmeler({ duzenle: true, acik: t.acik, n: sayi(t), durum: sayi(t) ? `<b>${sayi(t)}</b> değişiklik kaydedilmedi` : t.acik ? 'Düzenleme açık' : '' })); };
    if (!t.acik) { t.ilk = {}; t.deger = {}; }
    kutular().forEach((i) => { if (!t.acik || t.ilk[i.name] === undefined) t.ilk[i.name] = i.value; else if (t.deger[i.name] !== undefined) i.value = t.deger[i.name]; i.disabled = !t.acik || salt; });
    k.addEventListener('input', (e) => { if (e.target.name) { t.deger[e.target.name] = e.target.value; ustYaz(); } });
    ust.onclick = async (e) => {
      const b = e.target.closest('[data-t]'); if (!b || b.disabled) return; const is = b.dataset.t;
      if (is === 'duzenle') { t.acik = true; GT.app.ciz(); return; }
      if (is === 'vazgec') { if (!(await birak(sayi(t)))) return; t.acik = false; GT.app.ciz(); return; }
      if (is === 'kaydet' && formKaydet(t)) GT.app.ciz();
    };
    ustYaz();
    if (!salt) kap.append(ust);
    kap.append(k);
    if (def.not) kap.append(u.el(`<p class="tn-not">${def.not}</p>`));
  };
  /** Değişikliği olmayan açık form, sayfasına yeniden gelinince kapalı başlar */
  L.formBirak = (id) => { const t = T[id]; if (t && t.form && !sayi(t)) t.acik = false; };
  function formKaydet(t) {
    if (!izin(t.def, 'd')) return Z.yok(t.def.yk || t.def.id, 'd');
    const hata = t.def.kaydet((ad) => (t.deger[ad] !== undefined ? t.deger[ad] : t.ilk[ad] || ''));
    if (hata) { u.toast(hata, 'hata'); return false; }
    t.acik = false; t.deger = {}; GT.store.serbestIslem(() => GT.store.anaDegisti()); u.toast(`${t.def.ad} kaydedildi`, 'ok');
    return true;
  }

  /** Kaydedilmemiş listeler: js/cikis.js sorar */
  GT.tanimTaslak = { liste: () => Object.values(T).filter((t) => t.def && sayi(t)).map((t) => ({
    ad: `Ayarlar › ${t.def.ad}: ${sayi(t)} değişiklik`,
    kaydet: () => (t.form ? formKaydet(t) : kaydet(t)),
    geriAl: () => { if (t.form) { t.acik = false; t.deger = {}; } else birakHepsi(t); return true; },
  })) };
})();
