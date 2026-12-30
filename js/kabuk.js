/* Gaz Takip Programı - yeni yapının iskeleti (v76, kullanıcı istedi: "grup içi mutabakat programındaki gibi düğmeler üstte, Apple tasarım dili,
   telefonda uygulama klasörü"; "takvim çok büyük, minimalist olsun, ay / yıl / dönem seçilsin").
   - Üstte yedi başlık; eski ekranlar silinmedi, ilgili başlığın altında "‹ geri" düğmeli alt sayfa olarak açılır.
   - Tek satırlık seçici: ‹ Kasım 2026 › ve A | Y | 3Y | 5Y | Tüm (v77, kullanıcı istedi: "daha kısa seçimler"). Liste yalnız tıklayınca
     küçük balonda açılır; iki ay arası seçim balonun altındaki "Ay aralığı" ile yapılır.
   - Noktalı TL düğmesi (v77, kullanıcı istedi: "grup içi mutabakat programında kullandığımız"): TL / Bin TL / Milyon TL / Milyar TL. Yanan her
     nokta ekrana üç sıfır ekler. Sm3 de aynı ölçekle yazılır; seçim bu cihazda kalır (gt.olcek).
   - Bölümler başlığından kapanır (gt.kapBolum), tabloda yılın ayları yılın başlığından kapanır (v77).
   - Kutudan açılan pencereler üst üste durur, ‹ ile geri dönülür.
   - Kutunun kendi süresi ve ölçeği (v78, kullanıcı istedi: "o kutuya özel hareket etsin, çıkınca standarda dönsün"): kutudaki küçük
     A Y 3Y 5Y Tüm ve ••• yalnız o kutuyu (pencerede o pencereyi) değiştirir; sayfadan ya da pencereden çıkınca silinir.
   - Kutular taşınır ve boyu değişir (v78): üst ortadaki çizgiden tutulur, sağ alt köşeden büyür; yer ve boy bu cihazda kalır (gt.yDuzen).
   - Durum app.durum.yeni'dedir (Bayat damgası saklayabilir). Sayfaların içeriği js/views/yeni.js'te, rakamlar js/yapi-veri.js'tedir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, app = GT.app, Y = GT.yv, I = GT.simge;
  const K = (GT.kabuk = {});
  const esc = u.esc;
  K.BOL = { ana: ['Ana Sayfa', 'ev'], odeme: ['Ödemeler', 'kart'], alis: ['Gaz Alışları', 'alev'], satislar: ['Gaz Satışları', 'cubuk'], raporlar: ['Rapor', 'rapor'], fiyat: ['Fiyatlar', 'etiket'], ayar: ['Ayarlar', 'disli'] };
  K.SIRA = Object.keys(K.BOL);
  const menu = (ad) => app.MENU.find((x) => x.ad === ad) || {};
  /** Açık sayfanın başlığı: alt sayfada bağlı olduğu bölüm, giriş ekranında Ayarlar */
  K.bolum = () => (K.BOL[app.sayfa] ? app.sayfa : app.girisModu ? 'ayar' : menu(app.sayfa).bol || 'ana');

  // ---------------- durum ----------------
  const VARS = { sec: 'tum', don: 'ay', bas: '', dis: '', birim: 'iki', kdv: 'd', mat: 'alis', mk: 'alis', mt: 'alis', mo: 'alis', ska: 'satis', gst: 'r', rap: 'iki', ayar: 'veri', yil: null, kapG: [] };
  const kok = () => (app.durum.yeni = app.durum.yeni || {});
  /** Kutuya özel seçim { don, olc, sec }: ORT o an çizilen kutunun ya da pencerenin seçimi, OZ sayfadaki kutuların seçimleri */
  let ORT = null, OZ = {}, ozSayfa = '';
  K.icinde = (o, f) => { const e = ORT; ORT = o || e; try { return f(); } finally { ORT = e; } };
  K.kutuda = (id, f) => K.icinde(OZ[id], f);
  const D = (K.d = new Proxy({}, { get: (_, k) => { const v = ORT && ORT[k] !== undefined ? ORT[k] : kok()[k]; return v === undefined || v === null ? VARS[k] : v; }, set: (_, k, v) => { kok()[k] = v; return true; } }));

  // bu cihazda kalan görünüm seçimleri: rakam ölçeği (noktalı TL) ve kapatılan bölümler
  const oku = (k, v) => { try { return localStorage.getItem(k) || v; } catch (e) { return v; } }, yazLs = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* saklanamazsa yalnız bu oturumda geçerli */ } };
  const OLC = [['', 1, 0, '', 'Bütün sıfırlar görünür'], ['Bin ', 1e3, 0, 'bin ', '3 sıfır atılmış'], ['Milyon ', 1e6, 2, 'mn ', '6 sıfır atılmış'], ['Milyar ', 1e9, 3, 'mlr ', '9 sıfır atılmış']];
  let olc = OLC[+oku('gt.olcek', '2')] ? +oku('gt.olcek', '2') : 2, kapB = []; try { kapB = JSON.parse(oku('gt.kapBolum', '[]')); } catch (e) { kapB = []; }
  /** Büyük rakam seçili ölçekle: 1.234.567.890 · 1.234.568 · 1.234,57 · 1,235; K.olcekBirim('TL') yanındaki birim: TL · bin TL · mn TL · mlr TL */
  const ol = () => (ORT && ORT.olc !== undefined ? ORT.olc : olc);
  K.olcekli = (n) => u.fmt(n / OLC[ol()][1], OLC[ol()][2]);
  K.olcekBirim = (k) => OLC[ol()][3] + k;
  K.uzun = () => ol() < 2;
  const noktalar = (i) => `<span class="y-nk" aria-hidden="true">${[0, 1, 2].map((n) => `<i class="${n < 3 - i ? 'd' : ''}"></i>`).join('')}</span>`;
  const olcAd = (i) => OLC[i][0] + (D.birim === 's' && ['ana', 'alis', 'satislar', 'raporlar'].includes(K.bolum()) ? 'Sm3' : 'TL');
  K.olcekDug = () => `<button type="button" class="y-sirsec y-olc" data-ybal="olcek" aria-haspopup="dialog" title="Rakamların kaç sıfırla görüneceği" aria-label="Rakam ölçeği: ${olcAd(ol())}">${noktalar(ol())}<span><em>${OLC[ol()][0]}</em>${olcAd(ol()).slice(OLC[ol()][0].length)}</span></button>`;
  K.bolKapali = (id) => kapB.includes(id);

  // ---------------- dönem ----------------
  const kay = Y.kay, yil = Y.yil;
  /** Birden çok yıl gösteren seçimler: seçili ayın yılı ve önceki yıllar */
  const COK = { y3: 3, y5: 5, tum: 99 };
  K.cokYil = () => K.don() in COK;
  const EK = ['a', 'a', 'a', 'a', 'a', 'a', 'a', 'a', 'e', 'e', 'a', 'a'];
  K.ayE = (a) => u.AYLAR[+a.slice(5) - 1] + '’' + EK[+a.slice(5) - 1];
  K.ayT = (a) => u.AYLAR[+a.slice(5) - 1];
  K.gunE = (n) => n + '’' + (n % 10 ? { 1: 'inde', 2: 'sinde', 3: 'ünde', 4: 'ünde', 5: 'inde', 6: 'sında', 7: 'sinde', 8: 'inde', 9: 'unda' }[n % 10] : { 10: 'unda', 20: 'sinde', 30: 'unda' }[n]);
  /** Bölümde seçilebilen aylar, eskiden yeniye */
  K.aylar = function (b = K.bolum()) {
    if (b === 'satislar') return Y.aylar('satis');
    if (b === 'ana' || b === 'raporlar') return [...new Set(Y.aylar('alis').concat(Y.aylar('satis')))].sort();
    if (b === 'odeme' || b === 'alis') return Y.aylar('alis');
    return GT.store.aylar();
  };
  K.ay = () => D.dis || app.ay;
  /** Yalnız ay seçilen yerler: Fiyatlar, Ayarlar ve bütün alt sayfalar */
  K.yalnizAy = () => !K.BOL[app.sayfa] || ['fiyat', 'ayar'].includes(app.sayfa);
  K.don = () => (K.yalnizAy() ? 'ay' : D.don);
  /** Seçili dönemin ayları */
  K.donAylar = function () {
    const a = K.ay(), d = K.don(); if (d === 'ay') return [a];
    if (d === 'yil') return K.aylar().filter((x) => yil(x) === yil(a));
    if (d === 'tum') return K.aylar();
    if (COK[d]) return K.aylar().filter((x) => yil(x) <= yil(a) && +yil(x) > yil(a) - COK[d]);
    const l = []; for (let x = D.bas && D.bas <= a ? D.bas : yil(a) + '-01'; x <= a; x = kay(x, 1)) l.push(x); return l;
  };
  K.donAd = function (kisa) {
    const l = K.donAylar(), a = K.ay(), d = K.don(); if (d === 'ay') return u.ayAd(a); if (d === 'yil') return yil(a) + (l.length < 12 && !kisa ? ` · ${l.length} ay` : '');
    if (COK[d]) { const i = yil(l[0] || a), s = yil(l[l.length - 1] || a); return i === s ? i : `${i} – ${s}`; }
    const b = l[0]; return b === a ? u.ayAd(a) : yil(b) === yil(a) ? `${K.ayT(b)} – ${u.ayAd(a)}` : `${u.ayKisa(b)} – ${u.ayKisa(a)}`;
  };
  K.aySec = function (a, ciz = true) {
    if (GT.store.aylar().includes(a)) { D.dis = ''; app.ay = a; app.yil = null; localStorage.setItem('gt.ay', a); } else D.dis = a;
    if (D.yil !== null && D.yil.length && !D.yil.includes(yil(a))) D.yil = D.yil.concat([yil(a)]);
    if (ciz) K.yenile();
  };
  /** Sayfa açılırken: seçili ayın bu bölümde verisi yoksa en yakın önceki aya geçilir */
  K.ayUydur = function () {
    const l = K.aylar(), a = K.ay(); if (!l.length || l.includes(a)) { if (!K.BOL[app.sayfa]) D.dis = ''; return; }
    const o = l.filter((x) => x <= a); K.aySec(o.length ? o[o.length - 1] : l[l.length - 1], false);
  };
  /** ‹ ›: ay ay, ay aralığında aralık aralık, yıllarda yıl yıl; Tüm'de gidilecek yer yok. uygula=false: yalnız gidilebilir mi */
  K.kaydir = function (yon, uygula = true) {
    const l = K.aylar(), a = K.ay(), d = K.don(); let y;
    if (d === 'tum') return false;
    if (d === 'yil' || COK[d]) { const t = l.filter((x) => yil(x) === String(+yil(a) + yon)); y = t[t.length - 1]; if (y && uygula) K.aySec(y); return !!y; }
    if (d === 'don' && D.bas && !(D.bas.endsWith('-01') && yil(D.bas) === yil(a))) {
      const n = K.donAylar().length * yon; y = kay(a, n); if (!l.includes(y) || !l.includes(kay(D.bas, n))) return false;
      if (uygula) { D.bas = kay(D.bas, n); K.aySec(y); } return true;
    }
    y = l[l.indexOf(a) + yon]; if (!y) { if (yon > 0 && K.bolum() === 'ayar') { if (uygula) app.yeniAy(); return true; } return false; }
    if (uygula) { if (d === 'don') D.bas = yil(y) + '-01'; K.aySec(y); } return true;
  };

  // ---------------- ortak parçalar ----------------
  K.seg = (ad, l, v, etiket = '') => `<div class="y-seg" data-yseg="${ad}" role="group"${etiket ? ` aria-label="${etiket}"` : ''}>${l.map(([k, t, ip]) => `<button type="button" data-v="${k}" class="${k === v ? 'on' : ''}" aria-pressed="${k === v}"${ip ? ` title="${esc(ip)}"` : ''}>${u.baslikYaz(t)}</button>`).join('')}</div>`;
  /** A | Y | 3Y | 5Y | Tüm: [kod, kısa ad, açıklama] */
  const SURE = () => { const y = +yil(K.ay()); return [['ay', 'A', 'Ay: ' + u.ayAd(K.ay())], ['yil', 'Y', `Yıl: ${y}`], ['y3', '3Y', `3 yıl: ${y - 2} – ${y}`], ['y5', '5Y', `5 yıl: ${y - 4} – ${y}`], ['tum', 'Tüm', 'Bütün yıllar']]; };
  /** Küçük seçici: ‹ Kasım 2026 ⌄ › ve (yalnız ay seçilmeyen yerde) A | Y | 3Y | 5Y | Tüm */
  K.secici = function () {
    const tek = K.yalnizAy();
    return `<div class="y-secici"><div class="y-hap"><button type="button" class="y-ok" data-yok="-1" aria-label="Önceki"${K.kaydir(-1, false) ? '' : ' disabled'}>${I('sol')}</button><button type="button" class="y-ay" data-ybal="ay" aria-haspopup="dialog" aria-label="Seçili: ${esc(K.donAd())}. Değiştir">${K.donAd(true)}${I('asagi')}</button><button type="button" class="y-ok" data-yok="1" aria-label="Sonraki"${K.kaydir(1, false) ? '' : ' disabled'}>${I('sag')}</button></div>
      ${tek ? '' : K.seg('don', SURE(), D.don, 'Gösterilen süre')}</div>`;
  };
  /** Kutunun satırı: hangi ay ya da dönem (belirgin), küçük A Y 3Y 5Y Tüm ve ••• TL. o.ay: yalnız dönem yazısı (süresi değişmeyen kutu), o.olcek: false → ölçek düğmesi yok */
  K.serit = function (o = {}) {
    const ozel = ORT && Object.keys(ORT).length > 0;
    const sag = `${o.ay ? '' : `${ozel ? `<button type="button" class="y-std" data-yis="kutuStd" title="Sayfanın seçimine dön" aria-label="Kutuyu sayfanın seçimine döndür">${I('geri')}</button>` : ''}${K.mini()}`}${o.olcek === false ? '' : K.molc()}`;
    return `<div class="yt-don"><b class="yt-ay">${o.ay || K.donAd()}</b>${sag && `<span class="yt-sag">${sag}</span>`}</div>`;
  };
  K.mini = () => `<span class="y-mini" role="group" aria-label="Bu kutunun süresi">${SURE().map(([k, t, ip]) => `<button type="button" data-ysur="${k}" class="${k === K.don() ? 'on' : ''}" aria-pressed="${k === K.don()}" title="${esc(ip)}">${t}</button>`).join('')}</span>`;
  K.molc = () => `<button type="button" class="y-molc" data-ybal="olcek" aria-haspopup="dialog" title="Rakamlar: ${olcAd(ol())}" aria-label="Rakam ölçeği: ${olcAd(ol())}">${noktalar(ol())}</button>`;
  K.sirketSec = () => `<button type="button" class="y-sirsec${D.sec === 'tum' ? '' : ' secili'}" data-ybal="sirket" aria-haspopup="dialog">${esc(Y.secAd(D.sec))}${I('asagi')}</button>`;
  /** Bölüm sayfasının başlık satırı. sag: başlığın sağındaki seçenekler (HTML) */
  K.baslik = (sag = '') => { const b = K.bolum(); return `<div class="y-sbas"><h1>${K.BOL[b][0]}</h1>${b === 'ayar' && D.ayar !== 'veri' ? '' : K.secici()}<div class="y-sag">${sag}${K.duzenVar(app.sayfa) ? `<button type="button" class="y-dugme" data-yis="duzenSil" title="Kutular ilk yerine ve boyuna döner">${I('geri')}Düzeni Sıfırla</button>` : ''}${['fiyat', 'ayar'].includes(b) ? '' : K.olcekDug()}<span data-ypay></span></div></div>`; };
  /** Eski ekranların üstündeki satır: ‹ geldiği yer, ay seçici ve giriş durumu */
  K.altBas = function (kap) {
    const b = K.bolum(), s = GT.sayfalar[app.sayfa] || {}, gir = app.girisModu, sar = u.el(`<div class="y-kok y-altbas" data-yr="${b}"></div>`);
    const dz = app.duzeltAcik(), gecmis = ['fiyatlar', 'botas', 'cng', 'revize'].includes(app.sayfa) && app.ayKilitli(app.ay);
    const ed = app.salt ? '' : app.izleme() ? `<span class="y-rozet">${I('goz')}Yalnız Görüntüleme</span><button type="button" class="y-dugme" data-yis="gir">${I('kalem')}Ayarlar’dan Gir</button>`
      : gir && !app.progKilitli() ? `<span class="y-rozet giris">${I(dz ? 'acik' : 'kilit')}${dz ? 'Düzeltme açık, dolu veri de değişir' : gecmis ? 'Geçmiş ay kilitli' : 'Dolu veri kilitli, boş olan girilir'}</span><button type="button" class="y-dugme" data-yis="${dz ? 'dkapat' : 'duzelt'}">${dz ? 'Düzeltmeyi Kapat' : 'Düzeltme Aç'}</button><button type="button" class="y-dugme dolu" data-yis="bitir">Kaydet ve Kilitle</button>`
        : gir ? `<span class="y-rozet">${I('kilit')}Program Kilitli</span><button type="button" class="y-dugme dolu" data-yis="kilit">Program Kilidini Aç</button>` : '';
    sar.innerHTML = `<button type="button" class="y-don" data-yis="geri">${I('sol')}${esc(K.geriAd())}</button>${['satis', 'tufe', 'tanimlar', 'ayarlar'].includes(app.sayfa) ? '' : K.secici()}<div class="y-sag" style="margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${ed}</div>`;
    kap.appendChild(sar);
  };
  K.geriAd = () => { const o = app.gezilenSon(), ad = o && o.split('?')[0]; return ad && K.BOL[ad] ? K.BOL[ad][0] : K.BOL[K.bolum()][0]; };
  K.geri = () => { const o = app.gezilenSon(); if (o && K.BOL[o.split('?')[0]]) app.sayfaGeri(); else app.git(K.bolum()); };
  /** Kapsayıcı: yeni bölüm sayfalarının kökü */
  K.sayfa = (kap, html) => { const d = u.el(`<div class="y-kok" data-yr="${K.bolum()}"></div>`); d.innerHTML = html; kap.appendChild(d); return d; };

  /** Aynı yerde yeniden çizer: tabloların yana kaydırması ve açık pencere korunur */
  K.yenile = function () {
    const ad = (m, i) => m.closest('[data-ykut]')?.dataset.ykut || i, ky = new Map(u.$$('#icerik .y-mat').map((m, i) => [ad(m, i), [m.scrollLeft, m.scrollTop]]));
    app.ciz();
    u.$$('#icerik .y-mat').forEach((m, i) => { const k = ky.get(ad(m, i)); if (k) { m.scrollLeft = k[0]; m.scrollTop = k[1]; } });
    if (yigin.length) K.penCiz();
  };

  // ---------------- balonlar ----------------
  let balon = null, balonDug = null;
  K.balonKapat = function (odak) { if (!balon) return; balon.remove(); balon = null; if (balonDug && odak) odakla(balonDug); balonDug = null; };
  /** Düğmenin adresi (kutu ya da pencere + düğme): yeniden çizilen ekranda aynı düğme bulunur */
  const adres = (x, s) => (x.closest('.y-perde') ? '.y-perde ' : x.closest('[data-ykut]') ? `#icerik [data-ykut="${CSS.escape(x.closest('[data-ykut]').dataset.ykut)}"] ` : '.y-sbas ') + s, odakla = (s) => { const d = klavye && u.$(s); if (d) d.focus({ preventScroll: true }); };
  /** Odak yalnız klavyeyle çalışırken geri verilir; fareyle tıklayınca düğmenin çevresinde çerçeve kalmaz */
  let klavye = false; addEventListener('keydown', () => { klavye = true; }, true); addEventListener('pointerdown', () => { klavye = false; }, true); K.klavyeMi = () => klavye;
  function balonAc(dug, ic, sinif, ad) {
    const tur = adres(dug, `[data-ybal="${dug.dataset.ybal}"]`); if (balon) { const ayni = balonDug === tur; K.balonKapat(); if (ayni) return null; }
    balonDug = tur; balon = u.el(`<div class="y-balon ${sinif}" role="dialog" aria-label="${ad}" data-yr="${dug.closest('[data-yr]')?.dataset.yr || K.bolum()}"></div>`);
    const r = dug.getBoundingClientRect(), g = sinif ? 250 : 268; document.body.appendChild(balon);
    balon.style.top = Math.round(r.bottom + 8) + 'px'; balon.style.left = Math.round(Math.max(8, Math.min(innerWidth - g - 8, r.left + r.width / 2 - g / 2))) + 'px';
    ic(balon);
    const tas = r.bottom + 8 + balon.offsetHeight - innerHeight + 8; if (tas > 0) { balon.style.maxHeight = innerHeight - r.bottom - 16 + 'px'; balon.style.overflowY = 'auto'; }
    return balon;
  }
  function ayBalon(dug) {
    const l = K.aylar(), tek = K.yalnizAy(), ilk = +yil(l[0] || K.ay()), son = l.length ? l[l.length - 1] : K.ay(), yeni = K.bolum() === 'ayar' ? kay(app.sonAy(), 1) : '';
    let d = K.don(), gy = +yil(K.ay()), bas = null; // bas: ay aralığı seçilirken ilk tıklanan ay
    const alt = (yazi) => `<div class="y-tk-alt"><span>${yazi}</span>${tek ? '' : d === 'don' ? '<button type="button" data-b="tur" data-v="ay">Tek ay</button>' : '<button type="button" data-b="tur" data-v="don">Ay aralığı</button>'}</div>`;
    const ciz = () => {
      if (!balon) return;
      if (d === 'yil' || COK[d]) {
        const yl = [...new Set(l.map(yil))].reverse();
        balon.innerHTML = `<div class="y-tk-ay">${yl.map((y) => `<button type="button" data-b="yil" data-v="${y}" class="${d !== 'tum' && y === yil(K.ay()) ? 'on' : ''}">${y}</button>`).join('')}</div>` + alt(COK[d] && d !== 'tum' ? 'Son yılı seçin' : ''); return;
      }
      const sec = K.donAylar(), b0 = bas || sec[0], b1 = bas || sec[sec.length - 1], h = [['ytd', 'Yıl başı'], ['3', '3 ay'], ['6', '6 ay'], ['12', '12 ay']];
      const hiz = (k) => (k === 'ytd' ? yil(K.ay()) + '-01' : kay(K.ay(), 1 - k));
      balon.innerHTML = (d === 'don' ? `<div class="y-tk-hiz">${h.map(([k, t]) => { const x = hiz(k); return `<button type="button" data-b="hiz" data-v="${x}" class="${!bas && x === sec[0] ? 'on' : ''}"${k === 'ytd' || l.includes(x) ? '' : ' disabled'}>${t}</button>`; }).join('')}</div>` : '')
        + `<div class="y-tk-yil"><button type="button" class="y-yuv" data-b="y" data-v="-1" aria-label="Önceki yıl"${gy <= ilk ? ' disabled' : ''}>${I('sol')}</button><b>${gy}</b><button type="button" class="y-yuv" data-b="y" data-v="1" aria-label="Sonraki yıl"${gy >= +yil(yeni || son) ? ' disabled' : ''}>${I('sag')}</button></div>`
        + `<div class="y-tk-ay">${Y.yilAylari(String(gy)).map((a) => { const var1 = l.includes(a), on = a === b0 || a === b1, ara = d === 'don' && !bas && a > b0 && a < b1; return `<button type="button" data-b="ay" data-v="${a}" class="${on ? 'on' : ara ? 'ara' : ''}"${var1 || a === yeni ? '' : ' disabled'} aria-label="${u.ayAd(a)}${a === yeni ? ' ayını aç' : ''}">${a === yeni ? '+ ' : ''}${u.AYLAR[+a.slice(5) - 1].slice(0, 3)}</button>`; }).join('')}</div>`
        + (d === 'don' ? alt(bas ? `${u.ayAd(bas)} ile hangi ay arası?` : 'İlk ayı, sonra son ayı seçin') : yeni && gy === +yil(yeni) ? `<div class="y-tk-alt">+ ile ${u.ayAd(yeni)} açılır</div>` : tek ? '' : alt(''));
    };
    const b = balonAc(dug, () => ciz(), '', d === 'yil' || COK[d] ? 'Yıl seç' : d === 'don' ? 'Ay aralığı seç' : 'Ay seç'); if (!b) return;
    ciz();
    b.addEventListener('click', (e) => {
      const x = e.target.closest('[data-b]'); if (!x) return; const v = x.dataset.v;
      if (x.dataset.b === 'y') { gy += +v; ciz(); return; }
      if (x.dataset.b === 'tur') { d = v; bas = null; if (v === 'ay' && D.don === 'don') { D.don = 'ay'; K.yenile(); } ciz(); return; }
      if (x.dataset.b === 'yil') { const t = l.filter((a) => yil(a) === v); K.balonKapat(true); if (d === 'tum') D.don = 'yil'; K.aySec(t[t.length - 1]); return; }
      if (x.dataset.b === 'hiz') { K.balonKapat(true); D.don = 'don'; D.bas = v; K.yenile(); return; }
      if (v === yeni && !l.includes(v)) { K.balonKapat(); app.yeniAy(); return; }
      if (d !== 'don') { K.balonKapat(true); if (!tek) D.don = 'ay'; K.aySec(v); return; }
      if (!bas) { bas = v; ciz(); return; }
      const [i, s] = [bas, v].sort(); K.balonKapat(true); D.don = 'don'; D.bas = i; K.aySec(s);
    });
    const o = b.querySelector('.on') || b.querySelector('button'); if (o && !app.telefon) o.focus();
  }
  function sirketBalon(dug) {
    const h = yer(dug), sec = K.icinde(h && h.o, () => D.sec), sat = (k, ic, c) => `<button type="button" data-v="${esc(k)}" data-gr="${Y.renk(k)}" class="${c}${sec === k ? ' on' : ''}" aria-pressed="${sec === k}">${ic}</button>`;
    const b = balonAc(dug, () => {}, 'y-sirket y-sl', 'Şirket seç'); if (!b) return;
    b.innerHTML = sat('tum', `Tüm Şirketler<span class="say">${Y.sirketler().length}</span>`, 'grp') + Y.gruplar().map((g) => sat(g.id, `${esc(g.ad)}<span class="say">${Y.kodlar(g.id).length}</span>`, 'grp') + Y.kodlar(g.id).map((S) => sat(S.k, `<span class="kod">${S.k}</span>${esc(S.ad)}`, 'sir')).join('')).join('');
    b.onclick = (e) => { const x = e.target.closest('[data-v]'); if (!x) return; const o = balonDug; K.balonKapat(); if (h) ata(h, 'sec', x.dataset.v); else { D.sec = x.dataset.v; Object.values(OZ).forEach((z) => { delete z.sec; }); K.yenile(); } odakla(o); };
    if (!app.telefon) (b.querySelector('.on') || b.firstElementChild).focus();
  }

  /** Noktalı TL: TL · Bin TL · Milyon TL · Milyar TL; sayfa ve açık pencere yeni ölçekle yeniden yazılır */
  function olcekBalon(dug) {
    const h = yer(dug), olc1 = K.icinde(h && h.o, ol), b = balonAc(dug, () => {}, 'y-sirket y-olcek', 'Rakam ölçeği'); if (!b) return;
    b.innerHTML = OLC.map((o, i) => `<button type="button" data-v="${i}" class="${i === olc1 ? 'on' : ''}" aria-pressed="${i === olc1}">${noktalar(i)}<span><b>${olcAd(i)}</b><small>${o[4]}</small></span></button>`).join('');
    b.onclick = (e) => { const x = e.target.closest('[data-v]'); if (!x) return; const o = balonDug; K.balonKapat(); if (h) ata(h, 'olc', +x.dataset.v); else { olc = +x.dataset.v; yazLs('gt.olcek', String(olc)); Object.values(OZ).forEach((z) => { delete z.olc; }); K.yenile(); } odakla(o); };
    if (!app.telefon) b.querySelector('.on').focus();
  }

  // ---------------- pencereler: kutudan kutuya ----------------
  /** Açık pencereler: { g: hangi pencere, o: o pencerenin süresi, ölçeği ve şirketi (açıldığı kutudan gelir, kapanınca silinir) } */
  let yigin = [], oncekiOdak = null;
  /** Tıklanan düğmenin seçimi nereye yazılır: açık pencere ya da kutu; başlık satırındaysa null (sayfanın kendisi) */
  function yer(x) {
    if (x.closest('.y-perde')) { const p = yigin[yigin.length - 1]; return p ? { o: p.o, ciz: () => K.penCiz() } : null; }
    const c = x.closest('#icerik [data-ykut]'); if (!c) return null;
    const id = c.dataset.ykut; return { id, o: (OZ[id] = OZ[id] || {}), ciz: () => K.yenile() };
  }
  /** Kutuya özel seçimi yazar; sayfanınkiyle aynıysa siler */
  function ata(h, k, v) { if (v === (k === 'olc' ? olc : D[k])) delete h.o[k]; else h.o[k] = v; if (k === 'don' && h.id) D.yil = null; h.ciz(); }
  const icerik = (p) => K.icinde(p.o, () => GT.yeni.pencere(p.g));
  K.penAcik = () => yigin.length > 0;
  K.penKapat = function () { const p = u.$('.y-perde'); if (p) p.remove(); yigin = []; document.documentElement.classList.remove('y-pen-var'); if (oncekiOdak && oncekiOdak.isConnected) oncekiOdak.focus({ preventScroll: true }); oncekiOdak = null; };
  K.penGeri = function () { if (yigin.length > 1) { yigin.pop(); K.penCiz(); } else K.penKapat(); };
  K.pen = function (g, kaynak) { const ilk = !yigin.length; if (ilk) oncekiOdak = kaynak || document.activeElement; const h = kaynak && yer(kaynak); yigin.push({ g, o: { ...(h ? h.o : {}) } }); K.penCiz(kaynak, ilk); };
  K.penCiz = function (kaynak, yeni) {
    const g = yigin[yigin.length - 1], A = icerik(g); let p = u.$('.y-perde');
    if (!A) { K.penGeri(); return; }
    const ky = p && !kaynak ? p.querySelector('.y-pen-ic').scrollTop : 0;
    if (!p) { p = u.el('<div class="y-perde"></div>'); document.body.appendChild(p); document.documentElement.classList.add('y-pen-var'); }
    const once = yigin.length > 1 ? (icerik(yigin[yigin.length - 2]) || { ad: 'Geri' }).ad : '';
    const bas = K.icinde(g.o, () => ({ tam: K.uzun(), ay: `<b class="yt-ay">${A.ay || K.donAd()}</b>`, sag: A.sade ? '' : K.mini() + K.olcekDug() })), duz = K.duzenVar('p-' + g.g.split(':')[0]);
    p.innerHTML = `<div class="y-pen${bas.tam ? ' y-tam' : ''}" data-gr="${A.gr || ''}" data-yr="${A.r || K.bolum()}" role="dialog" aria-modal="true" aria-label="${esc(A.ad)}" tabindex="-1"><div class="y-pen-bas">${once || app.telefon ? `<button type="button" class="y-don" data-yis="pgeri">${I('sol')}${esc(once || 'Geri')}</button>` : ''}<h3>${esc(u.baslikYaz(A.ad))}</h3>${bas.ay}<span>${esc(A.alt || '')}</span><div class="y-sag">${duz ? `<button type="button" class="y-yuv" data-yis="duzenSil" title="Kutular ilk yerine ve boyuna döner" aria-label="Düzeni Sıfırla">${I('geri')}</button>` : ''}${bas.sag}<span data-ypen></span><button type="button" class="y-yuv" data-yis="kapat" aria-label="Kapat">${I('kapat')}</button></div></div><div class="y-pen-ic">${A.ic}</div></div>`;
    const pen = p.firstElementChild, ic = pen.querySelector('.y-pen-ic');
    if (A.model) p.querySelector('[data-ypen]').appendChild(GT.paylas.buton(() => K.icinde(g.o, A.model)));
    ic.scrollTop = ky;
    if (kaynak || yeni) pen.focus({ preventScroll: true });
    if (kaynak && kaynak.getBoundingClientRect && pen.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const eg = { easing: 'cubic-bezier(.2,.9,.25,1)' };
      if (yeni && !app.telefon) { const a = kaynak.getBoundingClientRect(), b = pen.getBoundingClientRect(); pen.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width},${a.height / b.height})`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 340, ...eg }); }
      else (app.telefon ? pen : ic).animate([{ transform: app.telefon ? 'translateX(100%)' : 'translateX(40px)', opacity: app.telefon ? 1 : 0 }, { transform: 'none', opacity: 1 }], { duration: 280, ...eg });
    }
  };

  // ---------------- tıklamalar ----------------
  const ALAN = '.y-kok, .y-perde, .y-ust, .y-balon, .y-ev';
  const IS = {
    geri: () => K.geri(), pgeri: () => K.penGeri(), kapat: () => K.penKapat(),
    gir: () => app.gir(app.sayfa), duzelt: () => app.duzeltAc(), dkapat: () => app.duzeltKapat(), bitir: () => app.girisBitir(),
    ayKapat: (x) => { const h = yer(x); D.yil = K.icinde(h && h.o, () => GT.yeni.acikYillar()).length ? [] : [yil(K.ay())]; K.yenile(); },
    kutuStd: (x) => { const h = yer(x), s = adres(x, '.y-mini .on'); if (!h) return; Object.keys(h.o).forEach((k) => delete h.o[k]); D.yil = null; h.ciz(); odakla(s); },
    duzenSil: (x) => { const pen = x.closest('.y-perde'); K.duzenSil(pen ? 'p-' + yigin[yigin.length - 1].g.split(':')[0] : app.sayfa); if (pen) K.penCiz(); else K.yenile(); },
    kdv: () => { D.kdv = D.kdv === 'h' ? 'd' : 'h'; K.yenile(); }, ev: () => app.git('ev'),
    kilit: () => u.$('#anaKilit').click(), kontrol: () => GT.kontrol.ac(app.ay),
  };
  document.addEventListener('click', (e) => {
    const f = (s) => e.target.closest(s); let x;
    if (balon && !e.composedPath().includes(balon) && !f('[data-ybal]')) K.balonKapat(); // balon kendini yeniden çizince tıklanan düğme sayfadan çıkar: yol olaydan okunur
    if (e.target.classList && e.target.classList.contains('y-perde')) { K.penKapat(); return; }
    if (!f(ALAN) || f('.y-balon')) return;
    if ((x = f('[data-ybal]'))) { ({ ay: ayBalon, olcek: olcekBalon }[x.dataset.ybal] || sirketBalon)(x); return; }
    if ((x = f('[data-yok]'))) { K.kaydir(+x.dataset.yok); return; }
    if ((x = f('[data-yseg] button'))) { const k = x.parentElement.dataset.yseg, v = x.dataset.v; if (k === 'tema') { app.geceYap(v === 'k'); K.yenile(); return; } D[k] = v; if (k === 'don') { D.yil = null; Object.values(OZ).forEach((z) => { delete z.don; }); K.ayUydur(); } const s = adres(x, `[data-yseg="${k}"] .on`); K.yenile(); odakla(s); return; }
    if ((x = f('[data-ysur]'))) { const h = yer(x), s = adres(x, '.y-mini .on'); if (h) ata(h, 'don', x.dataset.ysur); odakla(s); return; }
    if ((x = f('[data-yay]'))) { if (yer(x)) { const l = K.icinde(yer(x).o, () => GT.yeni.acikYillar()); if (D.don !== 'ay') D.yil = l; } D.don = 'ay'; K.aySec(x.dataset.yay); return; }
    if ((x = f('[data-yyil]'))) { const y = x.dataset.yyil, h = yer(x), l = K.icinde(h && h.o, () => GT.yeni.acikYillar()), ac = !l.includes(y); D.yil = ac ? l.concat([y]) : l.filter((z) => z !== y); K.yenile(); if (ac) { const t = u.$(`[data-yybas="${y}"]`), m = t && t.closest('.y-mat'); if (m) m.scrollTo({ left: t.offsetLeft - m.querySelector('th.ad').offsetWidth, behavior: 'smooth' }); } return; }
    if ((x = f('[data-ybol]'))) { const b = x.dataset.ybol; kapB = kapB.includes(b) ? kapB.filter((z) => z !== b) : kapB.concat([b]); yazLs('gt.kapBolum', JSON.stringify(kapB)); K.yenile(); const y = document.querySelector(`[data-ybol="${b}"]`); if (y) y.focus({ preventScroll: true }); return; }
    if ((x = f('[data-ykap]'))) { const g = x.dataset.ykap; D.kapG = D.kapG.includes(g) ? D.kapG.filter((z) => z !== g) : D.kapG.concat([g]); K.yenile(); return; }
    if ((x = f('[data-ysec]'))) { D.sec = x.dataset.ysec; K.yenile(); return; }
    if ((x = f('[data-yayar]'))) { D.ayar = x.dataset.yayar; if (app.sayfa === 'ayar') { app.ciz(); if (app.telefon) scrollTo(0, 0); } else app.git('ayar'); return; }
    if ((x = f('[data-ygit]'))) { K.pen(x.dataset.ygit, x); return; }
    if ((x = f('[data-ysayfa]'))) { const h = x.dataset.yhedef ? JSON.parse(x.dataset.yhedef) : null; K.penKapat(); if (x.dataset.ygir !== undefined) app.gir(x.dataset.ysayfa, h); else app.git(x.dataset.ysayfa, h); return; }
    if ((x = f('[data-yeski]'))) { const h = yer(x); K.icinde(h && h.o, () => GT.yeni.eski(x.dataset.yeski)); return; }
    if ((x = f('[data-yis]')) && IS[x.dataset.yis]) IS[x.dataset.yis](x);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('.modal-arka')) return;
    if (balon) { e.stopPropagation(); K.balonKapat(true); } else if (yigin.length) K.penGeri();
  });
  window.addEventListener('resize', () => K.balonKapat());

  // ---------------- üst çubuk ----------------
  K.menuCiz = function () {
    u.$('#ySekmeler').innerHTML = K.SIRA.map((b) => `<a class="y-sekme" href="#/${b}" data-yr="${b}" data-s="${b}"><span class="y-ikon">${I(K.BOL[b][1])}</span><span class="y-ad">${K.BOL[b][0]}</span>${b === 'ayar' ? '<small class="y-nokta" hidden></small>' : ''}</a>`).join('');
    u.$$('[data-simge]').forEach((e) => { e.innerHTML = I(e.dataset.simge); });
    u.$('#yTema').onclick = () => { app.geceYap(!app.gece()); K.temaGoster(); if (app.sayfa === 'ayar') app.ciz(); };
    u.$('#yTelGeri').onclick = () => (K.penAcik() ? K.penGeri() : K.BOL[app.sayfa] ? (app.sayfa === 'ayar' && D.ayar !== 'liste' ? (D.ayar = 'liste', app.ciz()) : app.git('ev')) : K.geri());
    K.temaGoster();
  };
  K.temaGoster = () => { const b = u.$('#yTema'), g = app.gece(); b.innerHTML = I(g ? 'gunes' : 'ay'); b.title = g ? 'Açık görünüme geç' : 'Koyu görünüme geç'; b.setAttribute('aria-label', b.title); };
  K.menuIsaretle = function () {
    if (ozSayfa !== app.sayfa) { OZ = {}; ozSayfa = app.sayfa; for (const k of ['mat', 'mk', 'mt', 'mo', 'ska', 'gst']) D[k] = VARS[k]; } // başka sayfaya geçildi: kutular ve büyük kutunun ölçü, kaynak, gösterim seçimi standarda döner
    const b = K.bolum(); u.$$('.y-sekme').forEach((a) => { const on = a.dataset.s === b; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.documentElement.dataset.yacik = app.sayfa;
    const g = u.$('#yTelGeri span'); if (g) g.textContent = K.BOL[app.sayfa] ? (app.sayfa === 'ayar' && D.ayar !== 'liste' ? 'Ayarlar' : 'Gaz Takip') : K.geriAd();
    // Ayarlar'ın üstündeki kırmızı sayı: girilmesi gereken veri
    let n = 0; try { if (!app.salt && !GT.store.bosMu() && GT.yeni) n = GT.yeni.eksikSayisi(); } catch (e) { console.error(e); }
    u.$$('.y-nokta').forEach((e) => { e.hidden = !n; e.textContent = n; e.title = n ? `${n} veri girilmeyi bekliyor` : ''; });
  };

  // satış raporları büyük dosyadır: ilk çizimden sonra arkada yüklenir (yalnız masaüstünde vardır)
  K.satisDurum = 'bekle';
  K.satisYukle = async function () { let ok = false; try { ok = await GT.satis.getir(); } catch (e) { console.error(e); } K.satisDurum = ok ? 'var' : 'yok'; if (K.BOL[app.sayfa]) K.yenile(); };
})();
