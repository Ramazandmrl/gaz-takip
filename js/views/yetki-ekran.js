/* Gaz Takip Programı - Ayarlar › Kullanıcılar ve sağ üstteki oturum penceresi (v84, kullanıcı istedi: "kullanıcılar tarafını yapılandır, her sekme ve
   başlıkta yetkilendirmeyi detaylı çalış"). Yetki kuralları js/yetki.js'tedir; bu ekran kişileri, rolleri ve kişiye özel yetkileri düzenler.
   Düğmeler Ayarlar listeleriyle aynıdır: Ekle, Kaydet, Düzenle, Vazgeç. Kaydet yetkilinin PIN'ini sorar.
   - Kişinin adı sonradan değişmez (PIN özeti ada bağlıdır). PIN burada ya da sağ üstteki kişi düğmesinden yenilenir.
   - Son etkin yetkili silinemez, pasif yapılamaz, rolü değişmez: kimse dışarıda kalmaz. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, Y = GT.yetki, app = GT.app, esc = u.esc, E = (GT.yetkiEkran = {});
  const I = (ad) => GT.simge(ad), A = () => GT.S.ana, yaz = (x) => JSON.stringify(x), yz = (v) => String(v || '').trim();
  /** mod: '' (bakış) | 'yeni' | 'duz'; sec: seçili kişi; k: üzerinde çalışılan kopya { ad, rol, aktif, yetki, p1, p2 } */
  const T = { mod: '', sec: '', k: null, asil: '' };
  const SUT = ['g', 'e', 'd', 's'];

  const kisiler = () => (Array.isArray(A().kullanicilar) ? A().kullanicilar : (A().kullanicilar = []));
  const rolu = (k) => (Y.ROL[k.rol] ? k.rol : 'kullanici');
  const etkinYetkili = () => kisiler().filter((k) => k.rol === 'yetkili' && k.aktif !== false);
  const sonYetkili = (ad) => { const l = etkinYetkili(); return l.length === 1 && l[0].ad === ad; };
  const duzenler = () => !app.telSalt && Y.yetkiliMi();
  const harf = (ad) => yz(ad).split(/\s+/).filter(Boolean).slice(0, 2).map((x) => u.trUpper(x[0])).join('') || '+';
  const avatar = (k) => `<span class="yk-av" data-rol="${rolu(k)}" aria-hidden="true">${esc(harf(k.ad))}</span>`;
  const sonGiris = (ad) => { const x = (A().girisler || []).find((g) => g.ad === ad); return x ? `${u.tarih(x.t)} ${u.saat(new Date(x.t))}` : ''; };
  const degisti = () => !!T.k && yaz(T.k) !== T.asil;

  // ---------------- yetki değiştirme ----------------
  /** Rolün hazır ayarı, başlıkta yapılabilen işlere göre */
  const hazir = (id) => { const h = Y.rolIzin(T.k, id); return [...Y.baslik(id).is].filter((i) => h.includes(i)).join(''); };
  const koy = (id, h) => { const s = [...Y.baslik(id).is].filter((i) => h.includes(i)).join(''); if (s === hazir(id)) delete T.k.yetki[id]; else T.k.yetki[id] = s; };
  /** Bir işi açar ya da kapatır. Gör kapanınca öbür işler de kapanır; iş açılınca Gör ve sekmesi de açılır */
  function isle(id, is, ac) {
    const x = Y.baslik(id); if (!x.is.includes(is)) return;
    const h = new Set(Y.izin(T.k, id));
    if (ac) { h.add(is); if (x.is.includes('g')) h.add('g'); } else if (is === 'g') h.clear(); else h.delete(is);
    koy(id, [...h].join(''));
    if (ac && x.ust && Y.izin(T.k, x.ust) !== 'g') koy(x.ust, 'g');
  }
  const altlar = (sek, is) => Y.AGAC.find((x) => x[0] === sek)[1].map((x) => x[0]).filter((id) => Y.baslik(id).is.includes(is));
  const tamMi = (l, is) => { const n = l.filter((id) => Y.izin(T.k, id).includes(is)).length; return !n ? 'false' : n === l.length ? 'true' : 'mixed'; };

  // ---------------- çizim ----------------
  const isaret = (acik, kilit, oz, ad) => (kilit ? `<span class="yk-is${acik === 'true' ? ' on' : ''}" aria-label="${ad}: ${acik === 'true' ? 'açık' : 'kapalı'}">${acik === 'true' ? I('tik') : ''}</span>` : `<button type="button" class="yk-is${acik === 'false' ? '' : ' on'}${acik === 'mixed' ? ' yari' : ''}" role="checkbox" aria-checked="${acik}" data-k="${oz}" aria-label="${ad}">${acik === 'true' ? I('tik') : ''}</button>`);
  function tablo(k, kilit) {
    const tam = k.rol === 'yetkili'; if (tam) kilit = true;
    const bas = SUT.map((i) => { const l = Y.AGAC.flatMap((x) => (i === 'g' ? [x[0]] : []).concat(altlar(x[0], i))); return `<th scope="col">${kilit ? Y.IS[i] : `<button type="button" data-k="*|${i}" title="Bütün başlıklarda ${u.trLower(Y.IS[i])} yetkisini ${tamMi(l, i) === 'true' ? 'kapatır' : 'açar'}">${Y.IS[i]}</button>`}</th>`; }).join('');
    return `<div class="yk-sar"><table class="yk-tb"><thead><tr><th scope="col">Sekme ve Başlık</th>${bas}</tr></thead>${Y.AGAC.map(([sek, l]) => {
      const acik = Y.izin(k, sek) === 'g', ad = Y.ad(sek);
      return `<tbody data-yr="${sek}" class="${acik ? '' : 'kapali'}"><tr class="sek"><th scope="row"><span class="y-ikon">${I(GT.kabuk.BOL[sek][1])}</span><span><b>${ad}</b>${acik ? '' : '<small>Sekme görünmez</small>'}</span></th>${SUT.map((i) => { if (i === 'g') return `<td>${isaret(String(acik), kilit, sek + '|g', `${ad} sekmesi: Gör`)}</td>`; const a = altlar(sek, i); return `<td>${kilit || !a.length ? '' : isaret(tamMi(a, i), false, `${sek}|${i}`, `${ad} sekmesindeki bütün başlıklar: ${Y.IS[i]}`)}</td>`; }).join('')}</tr>${l.map(([id, bad, is, not]) => {
        const h = Y.izin(k, id), yol = Y.yol(k, id), oz = k.yetki && k.yetki[id] !== undefined && !tam, veriden = !acik && yol && h;
        return `<tr class="${yol ? '' : 'yolsuz'}${h ? '' : ' yok'}"><th scope="row"><span><b>${bad}</b>${oz ? `<i class="yk-oz" title="Rolün hazır ayarı: ${Y.yazi([...is].filter((i) => Y.rolIzin(k, id).includes(i)).join(''))}">Özel</i>` : ''}<small>${veriden ? 'Veri sekmesindeki kutudan açılır' : not || ''}</small></span></th>${SUT.map((i) => `<td>${is.includes(i) ? isaret(String(h.includes(i)), kilit, `${id}|${i}`, `${bad}: ${Y.IS[i]}`) : ''}</td>`).join('')}</tr>`;
      }).join('')}</tbody>`;
    }).join('')}</table></div>`;
  }
  const secim = (ad, deger, l, oz) => `<div class="y-seg" role="group" aria-label="${ad}">${l.map(([v, y, kapali]) => `<button type="button" data-${oz}="${v}" class="${v === deger ? 'on' : ''}" aria-pressed="${v === deger}"${kapali ? ' disabled' : ''}>${y}</button>`).join('')}</div>`;
  const ROLLER = ['yetkili', 'kullanici', 'izleyen'];
  function panel(k) {
    const r = Y.ROL[rolu(k)], yeni = T.mod === 'yeni', duz = !!T.mod, ozel = k.rol === 'yetkili' ? 0 : Object.keys(k.yetki || {}).length, son = !yeni && sonYetkili(k.ad), g = yeni ? '' : sonGiris(k.ad);
    const pin = (n, y) => `<label>${y}<input type="password" name="${n}" value="${esc(k[n] || '')}" inputmode="numeric" autocomplete="new-password" placeholder="${yeni ? 'En az 4 hane' : 'Değişmeyecekse boş'}"></label>`;
    return `<section class="yk-panel"><header>${avatar(k)}<div><h3>${yeni ? 'Yeni Kullanıcı' : esc(k.ad)}</h3><small>${yeni ? 'Ad, rol ve PIN yazın; yetkileri aşağıdan değiştirebilirsiniz' : `${r.ad}${k.aktif === false ? ' · Pasif, giriş yapamaz' : ''}${g ? ` · Son giriş ${g}` : ' · Henüz giriş yapmadı'}`}</small></div>${duz && !yeni ? `<button type="button" class="y-dugme yk-sil" data-i="sil"${son && kisiler().length > 1 ? ' disabled title="Son yetkili silinemez"' : ''}>${I('cop')}Kullanıcıyı Sil</button>` : ''}</header>
      ${duz ? `<div class="yk-form">${yeni ? `<label class="genis">Ad Soyad<input type="text" name="ad" value="${esc(k.ad)}" maxlength="40" autocomplete="off"></label>` : ''}${pin('p1', yeni ? 'PIN' : 'Yeni PIN')}${pin('p2', 'PIN Tekrar')}${yeni ? '' : `<div class="alan"><span>Durum</span>${secim('Durum', k.aktif === false ? '0' : '1', [['1', 'Aktif'], ['0', 'Pasif', son]], 'aktif')}</div>`}</div>` : ''}
      <div class="yk-rol">${duz ? secim('Rol', rolu(k), ROLLER.map((x) => [x, Y.ROL[x].ad, x !== 'yetkili' && (son || !Y.kurulu())]), 'rol') : ''}<p>${r.not}${duz && (son || !Y.kurulu()) ? ` <b>${Y.kurulu() ? 'Son yetkilinin rolü değiştirilemez.' : 'İlk kullanıcı yetkili olur.'}</b>` : ''}</p></div>
      ${ozel ? `<div class="yk-fark"><span><b>${ozel}</b> başlık bu rolün hazır ayarından farklı</span>${duz ? '<button type="button" data-i="rol">Hazır Ayara Dön</button>' : ''}</div>` : ''}
      ${tablo(k, !duz)}</section>`;
  }
  const bosHtml = () => `<section class="yk-bos"><span class="y-ikon">${I('kisi')}</span><h3>Program Şu An Herkese Açık</h3><p>Açan herkes bütün sekmeleri görür ve rakamları değiştirebilir. Yalnız Ayarlar listelerinde silme kapalıdır.</p><ol><li><span>Önce kendinizi <b>Yetkili</b> olarak ekleyin.</span></li><li><span>Sonra öbür kişileri ekleyin; rolünü seçin, gerekiyorsa başlık başlık değiştirin.</span></li><li><span>Bundan sonra program açılırken ad ve PIN sorar; herkes yalnız yetkisi olan sekme ve düğmeleri görür.</span></li></ol>${duzenler() ? '<button type="button" class="y-dugme dolu" data-t="ekle">Yetkili Ekle</button>' : ''}</section>`;
  const dugme = (k, ik, ad, dolu, kapali) => `<button type="button" class="y-dugme${dolu ? ' dolu' : ''}" data-t="${k}"${kapali ? ' disabled' : ''}${k === 'duzenle' ? ` aria-pressed="${T.mod === 'duz'}"` : ''}>${ik ? I(ik) : ''}${ad}</button>`;
  const ustHtml = () => { const ac = !!T.mod; return dugme('ekle', 'arti', 'Ekle', !ac, ac) + dugme('kaydet', 'kaydet', 'Kaydet', ac, !ac) + dugme('duzenle', 'kalem', 'Düzenle', false, ac || !T.sec) + (ac ? dugme('vazgec', '', 'Vazgeç') : '') + `<span class="tn-durum" aria-live="polite">${durumYazi()}</span>`; };
  const durumYazi = () => (T.mod ? (degisti() ? '<b>Kaydedilmedi</b>' : T.mod === 'yeni' ? 'Yeni kullanıcı' : 'Düzenleme açık') : `${kisiler().length} kullanıcı`);

  E.ciz = function (kap) {
    const kok = u.el('<div class="yk"></div>'); kap.append(kok);
    const ciz = (odak) => {
      const l = kisiler(); if (!l.some((k) => k.ad === T.sec)) { T.sec = l.length ? (app.kullanici() || l[0]).ad : ''; if (T.mod === 'duz') birak(); }
      const k = T.mod ? T.k : l.find((x) => x.ad === T.sec), gir = (A().girisler || []).slice(0, 12);
      kok.innerHTML = `${duzenler() && (l.length || T.mod) ? `<div class="tn-ust" role="group" aria-label="Ekle, kaydet, düzenle">${ustHtml()}</div>` : ''}
        ${l.length ? `<div class="yk-kisiler" role="group" aria-label="Kullanıcılar">${l.map((x) => `<button type="button" class="yk-kisi${x.ad === T.sec && T.mod !== 'yeni' ? ' on' : ''}${x.aktif === false ? ' pasif' : ''}" data-kisi="${esc(x.ad)}" aria-pressed="${x.ad === T.sec && T.mod !== 'yeni'}">${avatar(x)}<span><b>${esc(x.ad)}</b><small>${x.aktif === false ? 'Pasif' : Y.ROL[rolu(x)].ad}${x.rol !== 'yetkili' && Object.keys(x.yetki || {}).length ? ' · Özel' : ''}</small></span></button>`).join('')}</div>` : ''}
        ${k ? panel(k) : bosHtml()}
        ${l.length && gir.length ? `<section class="yk-gir"><h3>Son Girişler</h3><div class="y-vk">${gir.map((x) => `<div><b>${esc(x.ad)}</b><span>${u.tarih(x.t)} ${u.saat(new Date(x.t))}</span><small>${esc(x.c || '')}</small></div>`).join('')}</div></section>` : ''}
        <p class="tn-not">${l.length ? 'PIN unutulursa başka bir yetkili yeniler; bu yüzden iki yetkili olması iyi olur. ' : ''}Yetkiler programın ekranlarını yönetir; veri dosyalarına bilgisayardan doğrudan ulaşan birini durdurmaz. Ana sayfa ve raporlardaki ortak tablolarda kapalı bir sekmenin toplam rakamı görünebilir.</p>`;
      if (odak) { const e = kok.querySelector(odak); if (e) e.focus({ preventScroll: true }); }
    };
    const durumYenile = () => { const d = kok.querySelector('.tn-durum'); if (d) d.innerHTML = durumYazi(); };
    kok.addEventListener('input', (e) => { if (!T.k || !e.target.name) return; T.k[e.target.name] = e.target.value; durumYenile(); });
    kok.addEventListener('keydown', (e) => { if (e.key === 'Enter' && T.mod && e.target.matches('input')) { e.preventDefault(); kok.querySelector('[data-t="kaydet"]').click(); } });
    kok.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.kisi !== undefined) { if (d.kisi === T.sec && T.mod !== 'yeni') return; if (!(await birakSor())) return; birak(); T.sec = d.kisi; ciz(`[data-kisi="${CSS.escape(d.kisi)}"]`); return; }
      if (d.t === 'ekle') { ac('yeni', { ad: '', rol: Y.kurulu() ? 'kullanici' : 'yetkili', aktif: true }); ciz('[name="ad"]'); return; }
      if (d.t === 'duzenle') { ac('duz', kisiler().find((k) => k.ad === T.sec)); ciz('[data-t="kaydet"]'); return; }
      if (d.t === 'vazgec') { if (!(await birakSor())) return; birak(); ciz(); return; }
      if (d.t === 'kaydet') { if (await kaydet()) app.ciz(); return; }
      if (d.i === 'sil') { if (await sil()) app.ciz(); return; }
      if (!T.k) return;
      if (d.rol) { T.k.rol = d.rol; T.k.yetki = {}; ciz(`[data-rol="${d.rol}"].on`); return; }
      if (d.aktif) { T.k.aktif = d.aktif === '1'; ciz(`[data-aktif="${d.aktif}"]`); return; }
      if (d.i === 'rol') { T.k.yetki = {}; ciz('[data-t="kaydet"]'); return; }
      if (d.k) {
        const [id, is] = d.k.split('|'), ac1 = b.getAttribute('aria-checked') !== 'true';
        if (id === '*') { const l = Y.AGAC.flatMap((x) => (is === 'g' ? [x[0]] : []).concat(altlar(x[0], is))), hepsi = tamMi(l, is) !== 'true'; l.forEach((x) => isle(x, is, hepsi)); } else if (is !== 'g' && Y.AGAC.some((x) => x[0] === id)) altlar(id, is).forEach((x) => isle(x, is, ac1)); else isle(id, is, ac1);
        ciz(`[data-k="${d.k}"]`);
      }
    });
    ciz();
  };
  function ac(mod, k) { T.mod = mod; T.k = { ad: k.ad, rol: rolu(k), aktif: k.aktif !== false, yetki: Object.assign({}, k.yetki), p1: '', p2: '' }; T.asil = yaz(T.k); }
  function birak() { T.mod = ''; T.k = null; T.asil = ''; }
  const birakSor = async () => !degisti() || u.onay('Kaydedilmemiş değişiklik bırakılsın mı?', { evet: 'Bırak', tehlike: true });

  // ---------------- kaydetme ----------------
  async function kaydet() {
    const k = T.k, yeni = T.mod === 'yeni', l = kisiler(), hata = (m) => { u.toast(m, 'hata'); return false; };
    k.ad = yz(k.ad).replace(/\s+/g, ' ');
    if (!yeni && !degisti()) { birak(); return true; }
    if (!k.ad) return hata('Ad Soyad boş olamaz');
    if (yeni && l.some((x) => u.trLower(x.ad) === u.trLower(k.ad))) return hata(`"${k.ad}" adında bir kullanıcı zaten var`);
    const p1 = yz(k.p1), p2 = yz(k.p2);
    if (yeni || p1 || p2) { if (p1.length < 4) return hata('PIN en az 4 hane olmalı'); if (p1 !== p2) return hata('PIN ile tekrarı aynı değil'); }
    if (!yeni && sonYetkili(k.ad) && (k.rol !== 'yetkili' || !k.aktif)) return hata('Son yetkili pasif yapılamaz ve rolü değiştirilemez');
    if (k.rol !== 'yetkili' && !Y.AGAC.some((x) => Y.izin(k, x[0]) === 'g')) return hata('En az bir sekme açık olmalı');
    const ilk = !Y.kurulu();
    if (!ilk && !(await app.yetkiIste(yeni ? `${k.ad} eklensin mi` : `${k.ad} için değişiklikler kaydedilsin mi`))) return false;
    const y = k.rol === 'yetkili' || !Object.keys(k.yetki).length ? undefined : k.yetki;
    let o = l.find((x) => x.ad === k.ad); if (yeni) { o = { ad: k.ad }; l.push(o); }
    o.rol = k.rol; o.aktif = k.aktif; if (y) o.yetki = y; else delete o.yetki; if (p1) o.pin = app.pinOzet(k.ad, p1);
    GT.store.serbestIslem(() => GT.store.anaDegisti());
    if (ilk) { localStorage.setItem('gt.kullanici', k.ad); localStorage.setItem('gt.sonKullanici', k.ad); localStorage.removeItem('gt.oturumluk'); sessionStorage.setItem('gt.oturumAcik', '1'); GT.store.yiginBosalt(); }
    T.sec = k.ad; birak(); app.oturumGoster();
    u.toast(ilk ? `${o.ad} yetkili olarak eklendi; program bundan sonra açılırken PIN sorar` : `${o.ad} ${yeni ? 'eklendi' : 'kaydedildi'}`, 'ok');
    return true;
  }
  async function sil() {
    const ad = T.sec, l = kisiler(), tek = l.length === 1; if (!tek && sonYetkili(ad)) { u.toast('Son yetkili silinemez', 'hata'); return false; }
    if (!(await u.onay(`${ad} kullanıcısı silinsin mi?${tek ? '\nSon kullanıcı silinince program girişsiz, herkese açık çalışır.' : '\nYaptığı değişikliklerin kaydı geçmişte kalır.'}`, { evet: 'Sil', tehlike: true }))) return false;
    if (Y.kurulu() && !(await app.yetkiIste(`${ad} silinsin mi`))) return false;
    l.splice(l.findIndex((x) => x.ad === ad), 1); GT.store.serbestIslem(() => GT.store.anaDegisti());
    const ben = localStorage.getItem('gt.kullanici') === ad; if (ben) { localStorage.removeItem('gt.kullanici'); GT.store.yiginBosalt(); }
    birak(); T.sec = ''; app.oturumGoster(); u.toast(`${ad} silindi`, 'ok');
    if (ben && l.length) { app.ciz(); await app.girisEkrani(true); }
    return true;
  }
  /** Kaydedilmemiş kullanıcı: js/cikis.js sorar */
  const eskiListe = GT.tanimTaslak.liste;
  GT.tanimTaslak.liste = () => eskiListe().concat(degisti() ? [{ ad: `Ayarlar › Kullanıcılar: ${T.mod === 'yeni' ? 'yeni kullanıcı' : T.k.ad}`, kaydet, geriAl: () => { birak(); return true; } }] : []);

  // ---------------- sağ üstteki kişi düğmesi ----------------
  E.oturum = async function () {
    const k = app.kullanici(); if (!k) return;
    const acik = Y.AGAC.map((x) => x[0]).filter((s) => Y.izin(k, s) === 'g');
    const r = await u.modal({
      baslik: 'Oturum', icerik: `<div class="yk-ot"><div class="yk-ot-bas">${avatar(k)}<div><b>${esc(k.ad)}</b><small>${Y.ROL[rolu(k)].ad}${k.rol !== 'yetkili' && Object.keys(k.yetki || {}).length ? ' · Kişiye özel yetki' : ''}</small></div></div><p>Gördüğünüz sekmeler</p><div class="yk-cip">${acik.map((s) => `<span data-yr="${s}">${I(GT.kabuk.BOL[s][1])}${Y.ad(s)}</span>`).join('')}</div></div>`,
      butonlar: [{ yazi: 'Kapat', deger: null }, { yazi: 'PIN’imi Değiştir', deger: 'pin' }, { yazi: 'Çıkış Yap', tip: 'ana', deger: 'cik' }],
    });
    if (r === 'cik') await app.cikis(); else if (r === 'pin') await pinim(k);
  };
  async function pinim(k) {
    const kutu = (n, y, ac) => `<label>${y}<input type="password" name="${n}" inputmode="numeric" autocomplete="${ac}"></label>`, al = (c, n) => yz(c.querySelector(`[name=${n}]`).value);
    const pin = await u.modal({
      baslik: 'PIN’imi Değiştir', icerik: `<div class="form">${k.pin ? kutu('p0', 'Şimdiki PIN', 'current-password') : ''}${kutu('p1', 'Yeni PIN (en az 4 hane)', 'new-password')}${kutu('p2', 'Yeni PIN Tekrar', 'new-password')}</div>`,
      butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Kaydet', tip: 'ana', deger: (c) => al(c, 'p1'), dogrula: (c) => { const m = k.pin && !app.pinDogru(k, al(c, 'p0')) ? 'Şimdiki PIN hatalı' : al(c, 'p1').length < 4 ? 'PIN en az 4 hane olmalı' : al(c, 'p1') !== al(c, 'p2') ? 'PIN ile tekrarı aynı değil' : ''; if (m) u.toast(m, 'hata'); return !m; } }],
    });
    if (!pin) return;
    k.pin = app.pinOzet(k.ad, pin); GT.store.serbestIslem(() => GT.store.anaDegisti()); u.toast('PIN değiştirildi', 'ok');
  }
})();
