/* Kapanış takip (v27, kullanıcı istedi): ana ekrandaki "Kapanış" düğmesinden ve menüden açılan pencere.
   v29 (kullanıcı istedi): menü ve ana ekran artık Kapanış Takip SAYFASINI açar (takvim, şirketler, yeni kutucuk adımları,
   rapor; altta All ve şirket kutuları). Bu pencere sayfadaki "Ayrıntılı tablo · tanımlar" düğmesiyle açılır.
   - Konular (adımlar) her şirket için ve "Tümü (All)" için; her konuda durum (✔ tamamlandı · ◐ devam ediyor), not,
     sorumlu kişi ve termin (kapanış ayında gün)
   - Görünümler: Tablo (şirket × konu), Şirket (seçili şirketin ya da Tümü'nün konuları), Kişi (kişinin konuları),
     Takvim (termin gününe göre kapanış takvimi; şirket / kişi süzgeci), Tanımlar (konular, kişiler, şirket sorumluları)
   - Şimdilik mevcut adlar: konular eski adımlar, şirketler tanımlı şirketler; kişiler eski "Sorumlu" sütunundaki adlardan başlar
   Veri:
     ana.takipSutunlari: konu adları (sıra) · ana.takipKonu[konu] = { kapsam: 'sirket' | 'sec' | 'all', sirketler, kisi, gun }
     ana.takipKisiler: kişi adları · ana.takipAtama[şirket | '*'][konu | '*'] = kişi ('*' konu: şirketin sorumlusu)
     donem.takip[şirket | '*'][konu] = 'ok' | 'devam' (eski kayıtlarda serbest yazı: tamamlandı, yazı not olarak görünür)
     donem.takipNot[şirket | '*'][konu] = not
   Konular ve tanımlar kilitlenebilir (açmak için yetkili PIN'i). İlerleme yalnız tamamlananları sayar. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const TUM = '*';
  // v36 (kullanıcı istedi): kilit düğmesi durumu gösterir — kilitliyken "🔒 Kilitli" (tıklayınca açılır), açıkken "🔓 Açık" (tıklayınca kilitlenir)
  const KILITLI_BTN = (oz) => `<button class="btn kucuk kilit-dugme" ${oz}${GT.app.girisOz()} aria-pressed="true" title="Konular ve tanımlar kilitli. Değiştirmek için tıklayıp açın"><span aria-hidden="true">🔒</span> Kilitli</button>`;
  const ACIK_BTN = (oz) => `<button class="btn kucuk kilit-dugme acik" ${oz} aria-pressed="false" title="Konular ve tanımlar düzenlemeye açık. Kilitlemek için tıklayın"><span aria-hidden="true">🔓</span> Açık</button>`;
  const GOR = 'gt.takip.gor', SEC_S = 'gt.takip.sirket', SEC_K = 'gt.takip.kisi', SEC_T = 'gt.takip.takvim', MODK = 'gt.takip.mod';
  const sutunlar = () => GT.S.ana.takipSutunlari || [];
  const konuBilgi = (c) => ((GT.S.ana.takipKonu || {})[c]) || {};
  const kapsam = (c) => { const k = konuBilgi(c).kapsam; return k === 'all' || k === 'sec' ? k : 'sirket'; };
  const ham = (ay, s, c) => { const d = GT.S.donem[ay]; return (d && d.takip && d.takip[s] && d.takip[s][c]) || ''; };
  const okMu = (v) => /^(ok|✔|✓|tamam|tamamlandı|x)$/i.test(String(v || '').trim());
  /** Hücre durumu: 'ok' tamamlandı, 'devam' devam ediyor, '' boş. Eski serbest yazı tamamlandı sayılır (eskisi gibi) */
  const durum = (v) => { const t = String(v || '').trim(); return !t ? '' : /^devam$/i.test(t) ? 'devam' : 'ok'; };
  const eskiNot = (v) => { const t = String(v || '').trim(); return t && !okMu(t) && !/^devam$/i.test(t) ? t : ''; };
  const notAl = (ay, s, c) => { const d = GT.S.donem[ay]; const n = d && d.takipNot && d.takipNot[s] && d.takipNot[s][c]; return n || eskiNot(ham(ay, s, c)); };
  const sirketAdlari = () => GT.h.sirketler().map((s) => s.ad);
  /** Konunun geçerli olduğu şirketler (genel konuda yalnız '*') */
  function konuSirketleri(c) {
    const k = kapsam(c);
    if (k === 'all') return [TUM];
    const ss = sirketAdlari();
    if (k === 'sec') { const l = konuBilgi(c).sirketler || []; return ss.filter((s) => l.includes(s)); }
    return ss;
  }
  const gecerli = (s, c) => konuSirketleri(c).includes(s);
  /** Bütün takip kalemleri: [{ s, c }] (konu sırasıyla) */
  const kalemler = () => sutunlar().flatMap((c) => konuSirketleri(c).map((s) => ({ s, c })));
  const sirketAd = (s) => (s === TUM ? 'Tümü (All)' : s);
  const tanimliMi = () => Array.isArray(GT.S.ana.takipKisiler);
  /** Eski "Sorumlu" sütununda yazan ad (kişiler henüz tanımlanmadıysa; şimdilik mevcut isimler) */
  function eskiSorumlu(s) {
    if (tanimliMi() || s === TUM) return '';
    const aylar = GT.store.aylar();
    for (let i = aylar.length - 1; i >= 0; i--) { const v = eskiNot(ham(aylar[i], s, 'Sorumlu')); if (v) return v; }
    return '';
  }
  const atama = () => GT.S.ana.takipAtama || {};
  /** Sorumlu kişi: şirket + konu ataması > konunun kişisi > şirketin sorumlusu > eski "Sorumlu" sütunu */
  function sorumlu(s, c) {
    const a = atama();
    return (a[s] && a[s][c]) || konuBilgi(c).kisi || (a[s] && a[s][TUM]) || eskiSorumlu(s) || '';
  }
  function kisiler() {
    const l = tanimliMi() ? GT.S.ana.takipKisiler.slice() : [];
    const ekle = (k) => { if (k && !l.includes(k)) l.push(k); };
    Object.values(atama()).forEach((r) => Object.values(r || {}).forEach(ekle));
    Object.values(GT.S.ana.takipKonu || {}).forEach((k) => ekle(k && k.kisi));
    if (!tanimliMi()) sirketAdlari().forEach((s) => ekle(eskiSorumlu(s)));
    return l;
  }
  /** Termin: kapanış ayında (ödeme ayı) konunun günü → Date | null */
  function termin(ay, c) {
    const g = Math.round(+konuBilgi(c).gun);
    if (!g || g < 1) return null;
    const a0 = GT.S.ana.ayarlar || {}, a = u.ayKaydir(ay, a0.odemeAyKaydir === undefined ? 1 : a0.odemeAyKaydir);
    const y = +a.slice(0, 4), m = +a.slice(5) - 1;
    return new Date(y, m, Math.min(g, new Date(y, m + 1, 0).getDate()));
  }
  const terminYaz = (t) => (t ? `${t.getDate()} ${u.AYLAR[t.getMonth()].slice(0, 3)} · ${u.gunAd(t).slice(0, 3)}` : '–');
  const bugun = () => { const b = new Date(); b.setHours(0, 0, 0, 0); return b; };
  const DURUM = [{ id: 'ok', ik: '✔', ad: 'Tamamlandı' }, { id: 'devam', ik: '◐', ad: 'Devam ediyor' }, { id: '', ik: '○', ad: 'Boş' }];
  const durumAd = (d) => (DURUM.find((x) => x.id === d) || DURUM[2]).ad;

  function ilerleme(ay) {
    const l = kalemler();
    let dolu = 0, devam = 0;
    for (const x of l) { const d = durum(ham(ay, x.s, x.c)); if (d === 'ok') dolu++; else if (d === 'devam') devam++; }
    return { toplam: l.length, dolu, devam, oran: l.length ? dolu / l.length : 0 };
  }

  const yapiKilitli = () => GT.app.anaKilitli() || !!(GT.S.ana.ayarlar && GT.S.ana.ayarlar.takipKilit);
  /** Durum / not yazar. not: undefined → değişmez (eski serbest yazı nota taşınır), '' → silinir */
  function durumYaz(ay, s, c, d, not) {
    if (!GT.app.kilitKontrol(ay, true)) return false;
    const dd = GT.store.donem(ay, true);
    const eski = eskiNot(ham(ay, s, c));
    dd.takip = dd.takip || {};
    dd.takip[s] = dd.takip[s] || {};
    if (d) dd.takip[s][c] = d; else delete dd.takip[s][c];
    const n = not === undefined ? (eski || undefined) : not;
    if (n !== undefined) {
      dd.takipNot = dd.takipNot || {};
      dd.takipNot[s] = dd.takipNot[s] || {};
      if (String(n).trim()) dd.takipNot[s][c] = String(n).trim(); else delete dd.takipNot[s][c];
      if (!Object.keys(dd.takipNot[s]).length) delete dd.takipNot[s];
      if (!Object.keys(dd.takipNot).length) delete dd.takipNot;
    }
    return true;
  }
  /** Tanım değişikliği (konular, kişiler, atamalar): yapı kilitliyse yapılmaz. İlk değişiklikte eski "Sorumlu" adları
      kişi listesine ve şirket sorumlusuna yazılır (bundan sonra liste kullanıcının) */
  function tanimYaz(f, aciklama) {
    if (!GT.app.anaKontrol()) return false;
    if (yapiKilitli()) { u.toast('🔒 Kapanış tanımları kilitli. Önce "🔒 Kilitli" düğmesine tıklayıp açın.', 'uyari'); return false; }
    const a = GT.S.ana;
    if (!Array.isArray(a.takipKisiler)) {
      const es = {}; sirketAdlari().forEach((s) => { const k = eskiSorumlu(s); if (k) es[s] = k; });
      a.takipKisiler = kisiler();
      a.takipAtama = a.takipAtama || {};
      Object.keys(es).forEach((s) => { a.takipAtama[s] = Object.assign({ [TUM]: es[s] }, a.takipAtama[s]); });
    }
    a.takipKonu = a.takipKonu || {};
    a.takipAtama = a.takipAtama || {};
    f(a);
    // boş kayıtları temizle
    Object.keys(a.takipAtama).forEach((s) => { const r = a.takipAtama[s]; Object.keys(r).forEach((k) => { if (!r[k]) delete r[k]; }); if (!Object.keys(r).length) delete a.takipAtama[s]; });
    Object.keys(a.takipKonu).forEach((c) => { const k = a.takipKonu[c]; Object.keys(k).forEach((x) => { if (k[x] === '' || k[x] === null || k[x] === undefined || (Array.isArray(k[x]) && !k[x].length && k.kapsam !== 'sec')) delete k[x]; }); if (!Object.keys(k).length) delete a.takipKonu[c]; });
    GT.store.anaDegisti();
    if (aciklama) u.toast(aciklama, 'ok');
    return true;
  }
  const atamaYaz = (s, c, kisi) => tanimYaz((a) => { a.takipAtama[s] = Object.assign({}, a.takipAtama[s], { [c]: kisi || '' }); });
  /** Kalem ayrıntısı penceresi: durum, not, sorumlu (yapı açıksa). Değişiklik kaydedilirse true */
  async function hucreDuzenle(ay, s, c) {
    const yk = yapiKilitli(), t = termin(ay, c), dk = GT.app.durumKilitli(ay);
    let d = durum(ham(ay, s, c));
    const a = atama(), ozel = (a[s] && a[s][c]) || '';
    const vars = konuBilgi(c).kisi || (a[s] && a[s][TUM]) || eskiSorumlu(s) || '';
    const f = u.el(`<div class="tk-duzen">
      <div class="tk-dz-bilgi"><span>👤 ${u.esc(sorumlu(s, c) || 'sorumlu atanmadı')}</span><span>📅 ${t ? `termin ${terminYaz(t)}` : 'termin yok'}</span><span>${u.esc(u.ayAd(ay))}</span></div>
      <div class="tk-dz-durum" role="group" aria-label="Durum">${DURUM.map((x) => `<button type="button" class="tk-dr dr-${x.id || 'bos'}" data-v="${x.id}" aria-pressed="${d === x.id}"${dk ? ' disabled' : ''}>${x.ik} ${x.ad}</button>`).join('')}</div>
      <label class="tk-dz-not">Not<textarea rows="3" placeholder="Açıklama, bekleyen evrak, tedarikçi adı…"${dk ? ' disabled' : ''}>${u.esc(notAl(ay, s, c))}</textarea></label>
      ${yk ? '' : `<label class="tk-dz-kisi">Sorumlu (${u.esc(sirketAd(s))} · ${u.esc(c)})<select><option value="">Varsayılan${vars ? ': ' + u.esc(vars) : ' (atanmadı)'}</option>${kisiler().map((k) => `<option${ozel === k ? ' selected' : ''}>${u.esc(k)}</option>`).join('')}</select></label>`}
      ${dk ? '<p class="soluk kucuk">' + (GT.app.anaKilitli() ? 'Program' : 'Bu ay') + ' kilitli: yalnız görüntüleme.</p>' : ''}</div>`);
    f.addEventListener('click', (e) => {
      const b = e.target.closest('.tk-dr');
      if (!b || b.disabled) return;
      d = b.dataset.v;
      u.$$('.tk-dr', f).forEach((x) => x.setAttribute('aria-pressed', x === b));
    });
    const r = await u.modal({ baslik: `${sirketAd(s)} · ${c}`, icerik: f, butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: '💾 Kaydet', tip: 'ana', deger: (k) => ({ not: k.querySelector('textarea').value, kisi: k.querySelector('.tk-dz-kisi select') ? k.querySelector('.tk-dz-kisi select').value : null }) }] });
    if (!r) return false;
    let degisti = false;
    if (!dk && (d !== durum(ham(ay, s, c)) || r.not.trim() !== notAl(ay, s, c)) && durumYaz(ay, s, c, d, r.not)) { GT.store.donemDegisti(ay); degisti = true; }
    if (r.kisi !== null && r.kisi !== ozel && atamaYaz(s, c, r.kisi)) degisti = true;
    return degisti;
  }

  function excel(ay) {
    const satir = kalemler().map((x) => ({ s: sirketAd(x.s), c: x.c, k: sorumlu(x.s, x.c), t: termin(ay, x.c), d: durumAd(durum(ham(ay, x.s, x.c))), n: notAl(ay, x.s, x.c) }));
    GT.xlsx.indir(`Kapanis_Takip_${ay}`, [GT.xlsx.tablo('Kapanış Takip', [
      { b: 'Şirket', k: 's', w: 16 }, { b: 'Konu', k: 'c', w: 20 }, { b: 'Sorumlu', k: 'k', w: 14 }, { b: 'Termin', f: (r) => (r.t ? u.tarih(r.t) : ''), w: 12 }, { b: 'Durum', k: 'd', w: 14 }, { b: 'Not', k: 'n', w: 34 },
    ], satir, { ust: [[`Kapanış takip – ${u.ayAd(ay)}`]] })]);
  }

  async function metinSor(baslik, ilk, etiket) {
    const ic = u.el(`<div class="form"><label>${u.esc(etiket || 'Metin')}<input type="text" name="m" value="${u.esc(ilk || '')}"></label></div>`);
    return u.modal({
      baslik, icerik: ic,
      butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Tamam', tip: 'ana', deger: (c) => c.querySelector('[name=m]').value.trim() }],
      acilinca: (c) => { const i = c.querySelector('input'); i.select(); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') c.closest('.modal').querySelector('.modal-alt .btn.ana').click(); }); },
    });
  }
  /** Şirket seçimi (onay kutuları) → seçilen adlar | null */
  function sirketSec(baslik, secili) {
    const ic = u.el(`<div class="tk-sirket-sec">${sirketAdlari().map((s) => `<label><input type="checkbox" value="${u.esc(s)}"${secili.includes(s) ? ' checked' : ''}> <i class="renk-nokta" style="--renk:${u.sirketRenk(s)}"></i>${u.esc(s)}</label>`).join('')}</div>`);
    return u.modal({ baslik, icerik: ic, butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Tamam', tip: 'ana', deger: (c) => u.$$('input:checked', c).map((x) => x.value) }] });
  }

  function ac(baslangicAy) {
    const app = GT.app;
    let ay = baslangicAy || app.ay;
    let seciliAdim = null;
    let gor = localStorage.getItem(GOR) || 'tablo';
    let mod = localStorage.getItem(MODK) === 'yazi' ? 'yazi' : 'isaret';
    const ic = u.el('<div class="takip-pop"></div>');
    const durumKilit = () => app.durumKilitli(ay);
    const ss = () => sirketAdlari();
    // v29: yazma ve tanım işlevleri modül düzeyinde (Kapanış Takip sayfası da kullanır)
    const yaz = (s, c, d, not) => durumYaz(ay, s, c, d, not);
    const anaYaz = tanimYaz;
    const konuAyarla = (c, degis, aciklama) => anaYaz((a) => { a.takipKonu[c] = Object.assign({}, a.takipKonu[c], degis); }, aciklama);
    function sutunlarYaz(yeni, aciklama) { return anaYaz((a) => { a.takipSutunlari = yeni; }, aciklama); }

    /** Konu ekleme formu (Tanımlar, Şirket ve Kişi görünümlerinden; ön değerlerle) */
    async function konuEkle(on = {}) {
      if (!app.anaKontrol()) return;
      if (yapiKilitli()) { u.toast('🔒 Kapanış tanımları kilitli. Önce "🔒 Kilitli" düğmesine tıklayıp açın.', 'uyari'); return; }
      const kl = kisiler();
      const f = u.el(`<div class="form tk-konu-form">
        <label>Konu adı<input type="text" name="ad" placeholder="ör. Banka talimatı"></label>
        <label>Kimin için<select name="kap"><option value="sirket">Her şirket</option><option value="all"${on.kap === 'all' ? ' selected' : ''}>Tümü (All) · genel, tek kalem</option>
          <optgroup label="Tek şirket">${ss().map((s) => `<option value="S:${u.esc(s)}"${on.sirket === s ? ' selected' : ''}>${u.esc(s)}</option>`).join('')}</optgroup></select></label>
        <label>Sorumlu<select name="kisi"><option value="">— (şirketin sorumlusu)</option>${kl.map((k) => `<option${on.kisi === k ? ' selected' : ''}>${u.esc(k)}</option>`).join('')}</select></label>
        <label>Termin (kapanış ayında gün)<input type="number" name="gun" min="1" max="31" placeholder="ör. 5"></label></div>`);
      const r = await u.modal({ baslik: 'Konu ekle', icerik: f, butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Ekle', tip: 'ana', deger: (c) => ({ ad: c.querySelector('[name=ad]').value.trim(), kap: c.querySelector('[name=kap]').value, kisi: c.querySelector('[name=kisi]').value, gun: +c.querySelector('[name=gun]').value || 0 }) }],
        acilinca: (c) => c.querySelector('[name=ad]').focus() });
      if (!r || !r.ad) return;
      if (sutunlar().includes(r.ad)) { u.toast('Bu adda bir konu zaten var', 'hata'); return; }
      const bilgi = r.kap === 'all' ? { kapsam: 'all' } : r.kap.startsWith('S:') ? { kapsam: 'sec', sirketler: [r.kap.slice(2)] } : {};
      if (r.kisi) bilgi.kisi = r.kisi;
      if (r.gun >= 1 && r.gun <= 31) bilgi.gun = Math.round(r.gun);
      if (anaYaz((a) => { a.takipSutunlari = sutunlar().concat([r.ad]); a.takipKonu[r.ad] = bilgi; }, `"${r.ad}" konusu eklendi`)) ciz();
    }

    /** Hücre ayrıntısı: durum, not, sorumlu (yapı açıksa) */
    async function hucreAc(s, c) { await hucreDuzenle(ay, s, c); ciz(); }
    /** Hızlı işaret: boş → ✔ → ◐ → boş */
    function dongu(s, c) {
      const d = durum(ham(ay, s, c)), yeni = d === '' ? 'ok' : d === 'ok' ? 'devam' : '';
      if (yaz(s, c, yeni)) GT.store.donemDegisti(ay);
      ciz();
    }

    // ---------------- görünümler ----------------
    const hucreIc = (d, n) => `<span class="tk-ik">${d === 'ok' ? '✔' : d === 'devam' ? '◐' : ''}</span>${n ? `<small class="tk-n">${u.esc(n)}</small>` : ''}`;
    const hucreIpucu = (s, c) => { const t = termin(ay, c), k = sorumlu(s, c), n = notAl(ay, s, c); return [durumAd(durum(ham(ay, s, c))), k ? '👤 ' + k : '', t ? '📅 ' + terminYaz(t) : '', n ? '📝 ' + n : ''].filter(Boolean).join(' · '); };

    function tabloGor() {
      const sut = sutunlar(), dk = durumKilit(), yk = yapiKilitli();
      const satirlar = [TUM].concat(ss());
      let t = `<table class="grid ro takip-tablo ${dk ? 'kilitli-tablo' : ''}"><thead><tr><th class="sabit">Şirket</th>`;
      sut.forEach((c, i) => {
        const tr = termin(ay, c), k = kapsam(c);
        t += `<th class="adim-bas ${i === seciliAdim ? 'secili' : ''}" data-i="${i}" ${yk ? '' : 'draggable="true"'} title="${yk ? 'Tıklayın: tümünü işaretle / temizle' : 'Tıklayın: taşı / adlandır / ayarla / sil · sürükleyip bırakın'}">${u.esc(c)}<small>${k === 'all' ? 'genel' : k === 'sec' ? `${konuSirketleri(c).length} şirket` : ''}${tr ? `${k !== 'sirket' ? ' · ' : ''}${terminYaz(tr)}` : ''}</small></th>`;
      });
      t += '<th class="sag">Durum</th></tr></thead><tbody>';
      for (const s of satirlar) {
        const tum = s === TUM;
        let n = 0, m = 0;
        t += `<tr class="${tum ? 'tk-tum-satir' : 'renk-satir'}"${tum ? '' : ` style="--renk:${u.sirketRenk(s)}"`}><td class="sabit">${tum ? '<b>Tümü (All)</b><small>genel konular · şirketlerin özeti</small>' : u.esc(s)}</td>`;
        sut.forEach((c, i) => {
          const sec = i === seciliAdim ? ' secili-sut' : '';
          if (gecerli(s, c)) {
            const d = durum(ham(ay, s, c)), nt = notAl(ay, s, c);
            m++; if (d === 'ok') n++;
            t += `<td class="tk ${d === 'ok' ? 'ok' : d === 'devam' ? 'devam' : ''}${nt ? ' notlu' : ''}${sec}${dk ? ' kilitli' : ''}" data-s="${u.esc(s)}" data-c="${i}" title="${u.esc(hucreIpucu(s, c))}">${hucreIc(d, nt)}</td>`;
          } else if (tum) {
            // şirket konusunun özeti: tamamlanan / toplam
            const l = konuSirketleri(c), ok = l.filter((x) => durum(ham(ay, x, c)) === 'ok').length, dv = l.filter((x) => durum(ham(ay, x, c)) === 'devam').length;
            t += `<td class="tk-ozet${sec}${l.length && ok === l.length ? ' tamam' : ''}" data-i="${i}" title="${ok}/${l.length} şirkette tamamlandı${dv ? ` · ${dv} devam ediyor` : ''} · tıklayınca bu konu seçilir">${ok}/${l.length}<span class="tk-cubuk"><i style="width:${l.length ? Math.round((ok / l.length) * 100) : 0}%"></i></span></td>`;
          } else t += `<td class="tk-yok${sec}" title="Bu konu ${u.esc(s)} için takip edilmiyor">·</td>`;
        });
        t += `<td class="sag">${m ? `<span class="rozet ${n === m ? 'yesil' : n ? 'sari' : ''}">${n}/${m}</span>` : ''}</td></tr>`;
      }
      t += '</tbody></table>';
      const sar = u.el(`<div>${GT.grid.sar(t, 'takip-sar')}</div>`);
      // başlıkları sürükleyerek sırala
      if (!yk) {
        const tablo = sar.querySelector('table');
        let kaynak = null;
        tablo.addEventListener('dragstart', (e) => { const th = e.target.closest('th.adim-bas'); if (!th) return; kaynak = +th.dataset.i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(kaynak)); th.classList.add('surukle'); });
        tablo.addEventListener('dragover', (e) => { if (kaynak !== null && e.target.closest('th.adim-bas')) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; } });
        tablo.addEventListener('drop', (e) => {
          const th = e.target.closest('th.adim-bas');
          if (!th || kaynak === null) return;
          e.preventDefault();
          const hedef = +th.dataset.i;
          if (hedef !== kaynak) { const l = sutunlar().slice(); const [x] = l.splice(kaynak, 1); l.splice(hedef, 0, x); if (sutunlarYaz(l)) seciliAdim = hedef; }
          kaynak = null; ciz();
        });
        tablo.addEventListener('dragend', () => { kaynak = null; });
      }
      return sar;
    }
    /** Seçili konu araç çubuğu (Tablo görünümü) */
    function adimArac() {
      const sut = sutunlar(), yk = yapiKilitli();
      if (seciliAdim !== null && seciliAdim >= sut.length) seciliAdim = null;
      return u.el(`<div class="takip-arac ${yk ? 'kilitli' : ''}">
        ${seciliAdim === null
    ? `<span class="soluk kucuk">${yk ? '🔒 Konular kilitli. Konu başlığına tıklayıp tüm şirketlerde ✔ ya da ◐ yapabilir, temizleyebilirsiniz.' : 'Bir konu başlığına tıklayın: tümünü işaretle, taşı, adlandır, ayarla (kimin için, sorumlu, termin), sil. Başlıkları sürükleyerek de sıralayabilirsiniz.'}</span>`
    : `<b class="secili-adim">“${u.esc(sut[seciliAdim])}”</b>
            <button class="btn kucuk" data-a="hepsi">✔ Tümü tamamlandı</button><button class="btn kucuk" data-a="devam">◐ Tümü devam</button><button class="btn kucuk" data-a="temizle">✕ Temizle</button>
            ${yk ? '' : `<span class="ayrac-cizgi"></span><button class="btn kucuk" data-a="sol" ${seciliAdim === 0 ? 'disabled' : ''}>◀ Sola</button><button class="btn kucuk" data-a="sag" ${seciliAdim === sut.length - 1 ? 'disabled' : ''}>Sağa ▶</button>
            <button class="btn kucuk" data-a="ad">✎ Yeniden adlandır</button><button class="btn kucuk" data-a="ayar">⚙ Kimin için · sorumlu · termin</button><button class="btn kucuk tehlike" data-a="sil">🗑 Sil</button>`}
            <button class="btn kucuk" data-a="birak">Seçimi bırak</button>`}
        <span class="bosluk"></span>
        ${yk ? KILITLI_BTN('data-a="kilitAc"') : '<button class="btn kucuk" data-a="ekle">＋ Konu ekle</button>' + ACIK_BTN('data-a="kilitle"')}</div>`);
    }
    /** Liste satırı (Şirket, Kişi görünümleri): konu · sorumlu · termin · durum düğmeleri · not */
    function listeSatir(s, c, ilk) {
      const dk = durumKilit(), d = durum(ham(ay, s, c)), t = termin(ay, c), i = sutunlar().indexOf(c);
      const gec = t && t < bugun() && d !== 'ok';
      return `<tr class="tk-ls dr-${d || 'bos'}"><th>${ilk}</th><td class="tk-ls-kisi">${u.esc(sorumlu(s, c) || '–')}</td><td class="tk-ls-ter${gec ? ' gecikti' : ''}">${t ? terminYaz(t) : '–'}${gec ? '<small>gecikti</small>' : ''}</td>
        <td class="tk-drl">${DURUM.map((x) => `<button type="button" class="tk-dr dr-${x.id || 'bos'}" data-dr="${x.id}" data-s="${u.esc(s)}" data-c="${i}" aria-pressed="${d === x.id}" title="${x.ad}"${GT.app.girisOz(dk)}>${x.ik}<span> ${x.ad}</span></button>`).join('')}</td>
        <td class="tk-ls-not"><input type="text" class="tk-not-gir" data-s="${u.esc(s)}" data-c="${i}" value="${u.esc(notAl(ay, s, c))}" placeholder="not…" aria-label="${u.esc(sirketAd(s))} · ${u.esc(c)}: not"${GT.app.girisOz(dk)}></td></tr>`;
    }
    const listeBas = (ilk) => `<thead><tr><th>${ilk}</th><th>Sorumlu</th><th>Termin</th><th>Durum</th><th>Not</th></tr></thead>`;
    const sayac = (l) => { const ok = l.filter((x) => durum(ham(ay, x.s, x.c)) === 'ok').length, dv = l.filter((x) => durum(ham(ay, x.s, x.c)) === 'devam').length; return `<span class="tk-say"><b>${ok}/${l.length}</b> tamamlandı${dv ? ` · <b>${dv}</b> devam ediyor` : ''}</span>`; };

    function sirketGor() {
      let s = localStorage.getItem(SEC_S) || TUM;
      if (s !== TUM && !ss().includes(s)) s = TUM;
      const yk = yapiKilitli();
      const kap = u.el(`<div class="tk-gor"><div class="tk-suz"><label class="pn-secim"><span class="et">Şirket</span><select data-sec="sirket"><option value="${TUM}">Tümü (All)</option>${ss().map((x) => `<option value="${u.esc(x)}"${x === s ? ' selected' : ''}>${u.esc(x)}</option>`).join('')}</select></label></div></div>`);
      const suz = kap.firstChild;
      if (s === TUM) {
        const genel = sutunlar().filter((c) => kapsam(c) === 'all').map((c) => ({ s: TUM, c }));
        suz.insertAdjacentHTML('beforeend', sayac(genel));
        if (!yk) suz.insertAdjacentHTML('beforeend', '<button type="button" class="btn kucuk" data-konu-ekle="all">＋ Genel konu ekle</button>');
        kap.insertAdjacentHTML('beforeend', `<h4 class="tk-h">Genel konular · Tümü (All)</h4>${genel.length ? `<div class="tablo-kap"><table class="pn-tablo tk-liste">${listeBas('Konu')}<tbody>${genel.map((x) => listeSatir(x.s, x.c, u.esc(x.c))).join('')}</tbody></table></div>` : `<p class="soluk kucuk">Genel (tek kalem) konu yok.${yk ? '' : ' "＋ Genel konu ekle" ile ekleyin ya da Tanımlar\'da bir konunun kapsamını "Tümü (All)" yapın.'}</p>`}`);
        // şirket konularının özeti
        const sk = sutunlar().filter((c) => kapsam(c) !== 'all');
        kap.insertAdjacentHTML('beforeend', `<h4 class="tk-h">Şirket konuları · özet</h4><div class="tablo-kap"><table class="pn-tablo tk-ozet-t"><thead><tr><th>Konu</th><th>Tamamlanan</th><th>Devam</th><th>Sorumlu</th><th>Termin</th><th>Bekleyen şirketler</th></tr></thead><tbody>${sk.map((c) => {
          const l = konuSirketleri(c), ok = l.filter((x) => durum(ham(ay, x, c)) === 'ok'), dv = l.filter((x) => durum(ham(ay, x, c)) === 'devam'), bek = l.filter((x) => durum(ham(ay, x, c)) !== 'ok');
          const kl = Array.from(new Set(l.map((x) => sorumlu(x, c)).filter(Boolean)));
          return `<tr class="${l.length && ok.length === l.length ? 'tamam' : ''}"><th>${u.esc(c)}${kapsam(c) === 'sec' ? `<small>${l.length} şirket</small>` : ''}</th><td><b>${ok.length}/${l.length}</b><span class="tk-cubuk"><i style="width:${l.length ? Math.round((ok.length / l.length) * 100) : 0}%"></i></span></td><td>${dv.length || ''}</td><td>${u.esc(kl.join(', ') || '–')}</td><td>${termin(ay, c) ? terminYaz(termin(ay, c)) : '–'}</td><td class="tk-bek">${bek.map((x) => `<span${durum(ham(ay, x, c)) === 'devam' ? ' class="devam"' : ''}>${u.esc(x)}</span>`).join('') || '✔'}</td></tr>`;
        }).join('')}</tbody></table></div>`);
      } else {
        const l = sutunlar().filter((c) => gecerli(s, c)).map((c) => ({ s, c }));
        suz.insertAdjacentHTML('beforeend', sayac(l));
        const ss0 = (atama()[s] || {})[TUM] || eskiSorumlu(s) || '';
        suz.insertAdjacentHTML('beforeend', yk ? `<span class="tk-sirket-kisi">👤 Şirket sorumlusu: <b>${u.esc(ss0 || '–')}</b></span>`
          : `<label class="pn-secim"><span class="et">Şirket sorumlusu</span><select data-sirket-kisi="${u.esc(s)}"><option value="">—</option>${kisiler().map((k) => `<option${k === ss0 ? ' selected' : ''}>${u.esc(k)}</option>`).join('')}</select></label><button type="button" class="btn kucuk" data-konu-ekle="S:${u.esc(s)}">＋ Bu şirkete konu ekle</button>`);
        kap.insertAdjacentHTML('beforeend', l.length ? `<div class="tablo-kap"><table class="pn-tablo tk-liste">${listeBas('Konu')}<tbody>${l.map((x) => listeSatir(x.s, x.c, u.esc(x.c))).join('')}</tbody></table></div>` : '<p class="soluk kucuk">Bu şirket için konu yok.</p>');
      }
      return kap;
    }

    function kisiGor() {
      const kl = kisiler(), yk = yapiKilitli();
      let k = localStorage.getItem(SEC_K);
      if (k === null || (k !== '' && !kl.includes(k))) k = kl[0] || '';
      const l = kalemler().filter((x) => sorumlu(x.s, x.c) === k);
      const kap = u.el(`<div class="tk-gor"><div class="tk-suz"><label class="pn-secim"><span class="et">Kişi</span><select data-sec="kisi">${kl.map((x) => `<option${x === k ? ' selected' : ''}>${u.esc(x)}</option>`).join('')}<option value=""${k === '' ? ' selected' : ''}>(sorumlu atanmamış)</option></select></label>${sayac(l)}${!yk && k ? `<button type="button" class="btn kucuk" data-konu-ekle="K:${u.esc(k)}">＋ Bu kişiye konu ekle</button>` : ''}</div></div>`);
      if (!kl.length) kap.insertAdjacentHTML('beforeend', `<p class="soluk kucuk">Henüz kişi yok. ${yk ? 'Tanımlar\'da yapı kilidini açıp' : 'Tanımlar\'da'} kişi ekleyin; sonra konulara ve şirketlere sorumlu atayın.</p>`);
      // şirkete göre gruplu
      const gr = [TUM].concat(ss()).map((s) => ({ s, l: l.filter((x) => x.s === s) })).filter((g) => g.l.length);
      kap.insertAdjacentHTML('beforeend', gr.length ? `<div class="tablo-kap"><table class="pn-tablo tk-liste">${listeBas('Şirket · konu')}<tbody>${gr.map((g) => `<tr class="grup-satir"><th colspan="5">${g.s === TUM ? 'Tümü (All)' : `<i class="renk-nokta" style="--renk:${u.sirketRenk(g.s)}"></i>${u.esc(g.s)}`} <small>${g.l.filter((x) => durum(ham(ay, x.s, x.c)) === 'ok').length}/${g.l.length}</small></th></tr>${g.l.map((x) => listeSatir(x.s, x.c, u.esc(x.c))).join('')}`).join('')}</tbody></table></div>` : (kl.length ? '<p class="soluk kucuk">Bu kişiye atanmış konu yok.</p>' : ''));
      return kap;
    }

    function takvimGor() {
      const kl = kisiler();
      let f = localStorage.getItem(SEC_T) || 'T';
      if (f.startsWith('S:') && !ss().includes(f.slice(2)) && f !== 'S:' + TUM) f = 'T';
      if (f.startsWith('K:') && !kl.includes(f.slice(2))) f = 'T';
      const l = kalemler().filter((x) => f === 'T' || (f.startsWith('S:') && x.s === f.slice(2)) || (f.startsWith('K:') && sorumlu(x.s, x.c) === f.slice(2)));
      const b = bugun(), gun = new Map();
      for (const x of l) { const t = termin(ay, x.c), k = t ? t.getTime() : Infinity; if (!gun.has(k)) gun.set(k, { t, l: [] }); gun.get(k).l.push(x); }
      const gunler = Array.from(gun.keys()).sort((a, c) => a - c).map((k) => gun.get(k));
      const gecik = l.filter((x) => { const t = termin(ay, x.c); return t && t < b && durum(ham(ay, x.s, x.c)) !== 'ok'; }).length;
      const kap = u.el(`<div class="tk-gor"><div class="tk-suz"><label class="pn-secim"><span class="et">Göster</span><select data-sec="takvim"><option value="T">Tümü · bütün şirketler ve kişiler</option>
        <optgroup label="Şirket"><option value="S:${TUM}"${f === 'S:' + TUM ? ' selected' : ''}>Tümü (All) · genel konular</option>${ss().map((s) => `<option value="S:${u.esc(s)}"${f === 'S:' + s ? ' selected' : ''}>${u.esc(s)}</option>`).join('')}</optgroup>
        <optgroup label="Kişi">${kl.map((k) => `<option value="K:${u.esc(k)}"${f === 'K:' + k ? ' selected' : ''}>${u.esc(k)}</option>`).join('')}</optgroup></select></label>${sayac(l)}${gecik ? `<span class="tk-gecik">⚠ ${gecik} kalem termini geçti</span>` : ''}</div>
        <p class="soluk kucuk tk-tv-not">${u.esc(u.ayAd(ay))} kapanışı · terminler kapanış ayında (ödeme ayı) · kaleme tıklayınca durum ve not</p></div>`);
      if (!gunler.some((g) => g.t)) kap.insertAdjacentHTML('beforeend', '<p class="soluk kucuk">Konulara termin günü verilmemiş. Tanımlar\'da (ya da konu başlığında ⚙) her konuya kapanış ayında bir gün verin; takvim o günlere göre dizilir.</p>');
      const tv = u.el('<div class="tk-takvim"></div>');
      for (const g of gunler) {
        const ok = g.l.filter((x) => durum(ham(ay, x.s, x.c)) === 'ok').length, tamam = ok === g.l.length;
        const gec = g.t && g.t < b && !tamam, bu = g.t && g.t.getTime() === b.getTime();
        tv.insertAdjacentHTML('beforeend', `<section class="tk-gun${gec ? ' gecikti' : ''}${tamam ? ' tamam' : ''}${bu ? ' bugun' : ''}"><header>${g.t ? `<b>${g.t.getDate()}</b><span>${u.AYLAR[g.t.getMonth()]} · ${u.gunAd(g.t)}</span>` : '<b>–</b><span>Termin yok</span>'}${bu ? '<em>bugün</em>' : ''}<small>${ok}/${g.l.length}${gec ? ' · gecikti' : ''}</small></header>
          <div class="tk-gun-l">${g.l.map((x) => { const d = durum(ham(ay, x.s, x.c)), n = notAl(ay, x.s, x.c), k = sorumlu(x.s, x.c); return `<button type="button" class="tk-tv-oge dr-${d || 'bos'}" data-ac-s="${u.esc(x.s)}" data-ac-c="${sutunlar().indexOf(x.c)}" title="${u.esc(hucreIpucu(x.s, x.c))}"><span class="tk-ik">${d === 'ok' ? '✔' : d === 'devam' ? '◐' : '○'}</span><span class="tk-tv-ad"><b>${u.esc(x.c)}</b> · ${x.s === TUM ? 'Tümü' : `<i class="renk-nokta" style="--renk:${u.sirketRenk(x.s)}"></i>${u.esc(x.s)}`}${n ? `<small>📝 ${u.esc(n)}</small>` : ''}</span>${k ? `<span class="tk-tv-kisi">👤 ${u.esc(k)}</span>` : ''}</button>`; }).join('')}</div></section>`);
      }
      kap.appendChild(tv);
      return kap;
    }

    function tanimGor() {
      const yk = yapiKilitli(), kl = kisiler(), sut = sutunlar(), dis = GT.app.girisOz(yk);
      const kap = u.el(`<div class="tk-gor tk-tanim${yk ? ' kilitli' : ''}">
        <div class="takip-arac ${yk ? 'kilitli' : ''}"><span class="soluk kucuk">${yk ? '🔒 Kapanış tanımları kilitli: konular, kişiler ve sorumlular değiştirilemez.' : 'Konuların kimin için olduğunu, sorumlusunu ve terminini; kişileri ve şirket sorumlularını belirleyin.'}</span><span class="bosluk"></span>${yk ? KILITLI_BTN('data-a="kilitAc"') : ACIK_BTN('data-a="kilitle"')}</div>
        <h4 class="tk-h">Konular <small>${sut.length} konu · termin: kapanış ayında gün</small></h4>
        <div class="tablo-kap"><table class="pn-tablo tk-tanim-t"><thead><tr><th>Konu</th><th title="Konu başlığı: kutucuklar başlığın altında yan yana; bir başlıkta en fazla ${BAS_MAX} kutucuk">Başlık</th><th>Kimin için</th><th>Sorumlu</th><th>Termin günü</th><th></th></tr></thead><tbody>${sut.map((c, i) => {
          const k = kapsam(c), kb = konuBilgi(c);
          return `<tr><th>${u.esc(c)}</th><td><input type="text" class="tk-bas-gir" list="tk-bas-l" data-t="baslik" data-c="${i}" value="${u.esc(kb.baslik || '')}" placeholder="–" maxlength="40" autocomplete="off" aria-label="${u.esc(c)}: konu başlığı (en fazla ${BAS_MAX} kutucuk)"${dis}></td><td><select data-t="kapsam" data-c="${i}"${dis}><option value="sirket"${k === 'sirket' ? ' selected' : ''}>Her şirket</option><option value="sec"${k === 'sec' ? ' selected' : ''}>Seçili şirketler</option><option value="all"${k === 'all' ? ' selected' : ''}>Tümü (All) · genel</option></select>${k === 'sec' ? ` <button type="button" class="btn kucuk" data-t="sirketler" data-c="${i}"${dis}>${konuSirketleri(c).length} şirket ✎</button>` : ''}</td>
            <td><select data-t="kisi" data-c="${i}"${dis}><option value="">— (şirketin sorumlusu)</option>${kl.map((x) => `<option${kb.kisi === x ? ' selected' : ''}>${u.esc(x)}</option>`).join('')}</select></td>
            <td><input type="number" min="1" max="31" data-t="gun" data-c="${i}" value="${kb.gun || ''}" placeholder="–" aria-label="${u.esc(c)}: termin günü"${dis}></td>
            <td class="tk-tanim-arac"><button type="button" class="btn kucuk" data-t="yukari" data-c="${i}" title="Yukarı"${dis || (i ? '' : ' disabled')}>▲</button><button type="button" class="btn kucuk" data-t="asagi" data-c="${i}" title="Aşağı"${dis || (i < sut.length - 1 ? '' : ' disabled')}>▼</button><button type="button" class="btn kucuk" data-t="ad" data-c="${i}" title="Yeniden adlandır"${dis}>✎</button><button type="button" class="btn kucuk tehlike" data-t="sil" data-c="${i}" title="Sil"${dis}>🗑</button></td></tr>`;
        }).join('')}</tbody></table></div><datalist id="tk-bas-l">${baslikListesi().map((b) => `<option value="${u.esc(b)}">${baslikSay(b)}/${BAS_MAX} kutucuk</option>`).join('')}</datalist>
        ${yk ? '' : '<div><button type="button" class="btn kucuk" data-konu-ekle="">＋ Konu ekle</button></div>'}
        <h4 class="tk-h">Kişiler <small>sorumlu olarak atanabilecek kişiler</small></h4>
        <div class="tk-kisiler">${kl.map((k) => `<span class="tk-kisi"><b>👤 ${u.esc(k)}</b> <small>${kalemler().filter((x) => sorumlu(x.s, x.c) === k).length} kalem</small>${yk ? '' : `<button type="button" data-t="kisi-ad" data-k="${u.esc(k)}" title="Yeniden adlandır" aria-label="${u.esc(k)}: yeniden adlandır">✎</button><button type="button" data-t="kisi-sil" data-k="${u.esc(k)}" title="Kaldır" aria-label="${u.esc(k)}: kaldır">✕</button>`}</span>`).join('') || '<span class="soluk kucuk">Kişi yok</span>'}${yk ? '' : '<button type="button" class="btn kucuk" data-t="kisi-ekle">＋ Kişi ekle</button>'}</div>
        <h4 class="tk-h">Şirket sorumluları <small>konunun kendi sorumlusu yoksa şirketin sorumlusu geçerli</small></h4>
        <div class="tk-sirket-k">${[TUM].concat(ss()).map((s) => { const v = (atama()[s] || {})[TUM] || eskiSorumlu(s) || ''; return `<label>${s === TUM ? '<b>Tümü (All)</b>' : `<i class="renk-nokta" style="--renk:${u.sirketRenk(s)}"></i>${u.esc(s)}`}<select data-sirket-kisi="${u.esc(s)}"${dis}><option value="">—</option>${kl.map((k) => `<option${k === v ? ' selected' : ''}>${u.esc(k)}</option>`).join('')}</select></label>`; }).join('')}</div></div>`);
      return kap;
    }

    /** Paylaşım modeli: görünümdeki kalemler */
    function model() {
      const kol = [{ ad: 'Şirket' }, { ad: 'Konu' }, { ad: 'Sorumlu' }, { ad: 'Termin' }, { ad: 'Durum' }, { ad: 'Not' }];
      let l = kalemler(), alt = 'bütün konular';
      if (gor === 'sirket') { const s = localStorage.getItem(SEC_S) || TUM; l = s === TUM ? l.filter((x) => x.s === TUM) : l.filter((x) => x.s === s); alt = sirketAd(s); }
      if (gor === 'kisi') { const k = localStorage.getItem(SEC_K) || ''; l = l.filter((x) => sorumlu(x.s, x.c) === k); alt = k ? `👤 ${k}` : 'sorumlu atanmamış'; }
      const p = ilerleme(ay);
      return {
        ust: GT.ozet.baslik(), baslik: `Kapanış takip · ${u.ayAd(ay)}`, alt: `${alt} · ${p.dolu}/${p.toplam} tamamlandı${p.devam ? ` · ${p.devam} devam ediyor` : ''}`,
        bolumler: [{ kolonlar: kol, satirlar: l.map((x) => { const d = durum(ham(ay, x.s, x.c)), t = termin(ay, x.c); return { h: [x.s === TUM ? 'Tümü (All)' : { y: x.s, nokta: u.sirketRenk(x.s) }, x.c, sorumlu(x.s, x.c) || '–', t ? terminYaz(t) : '–', `${d === 'ok' ? '✔' : d === 'devam' ? '◐' : '○'} ${durumAd(d)}`, notAl(ay, x.s, x.c)] }; }) }],
        dosya: `kapanis-takip-${ay}`,
      };
    }

    function ciz() {
      const p = ilerleme(ay), dk = durumKilit();
      if (seciliAdim !== null && seciliAdim >= sutunlar().length) seciliAdim = null;
      const kaydir = ic.closest('.modal-govde') || ic.parentElement, ust0 = kaydir ? kaydir.scrollTop : 0;
      ic.innerHTML = '';
      ic.appendChild(GT.ozet.aySeridi(GT.store.aylar(), ay, (a) => { ay = a; ciz(); }, (a) => {
        const x = ilerleme(a);
        return { yazi: x.toplam ? '%' + Math.round(x.oran * 100) : '–', oran: x.oran, sinif: x.toplam && x.dolu === x.toplam ? 'tamam' : '', ipucu: `${x.dolu}/${x.toplam} tamamlandı${x.devam ? ` · ${x.devam} devam ediyor` : ''}` };
      }));
      const ust = u.el(`<div class="takip-ust">
        <div class="takip-ilerleme"><b>${u.ayAd(ay)}</b><div class="ilerleme"><div style="width:${Math.round(p.oran * 100)}%"></div></div><span>${p.dolu}/${p.toplam} tamamlandı${p.devam ? ` · ${p.devam} devam ediyor` : ''} · %${Math.round(p.oran * 100)}</span></div>
        <button class="btn kucuk" data-i="excel">⬇ Excel</button></div>`);
      ust.appendChild(GT.paylas.buton(() => model()));
      ic.appendChild(ust);
      const sek = u.el(`<div class="pn-grup tk-sekme" role="group" aria-label="Görünüm"><span class="et">Görünüm</span>${[['tablo', '▦ Tablo'], ['sirket', '🏢 Şirket'], ['kisi', '👤 Kişi'], ['takvim', '📅 Takvim'], ['tanim', '⚙ Tanımlar']].map(([k, y]) => `<button type="button" class="kd-cip${gor === k ? ' aktif' : ''}" data-gor="${k}" aria-pressed="${gor === k}">${y}</button>`).join('')}
        ${gor === 'tablo' ? `<span class="tk-mod"><span class="et">Hücreye tıklayınca</span><button type="button" class="kd-cip${mod === 'isaret' ? ' aktif' : ''}" data-mod="isaret" aria-pressed="${mod === 'isaret'}" title="Boş → ✔ tamamlandı → ◐ devam ediyor → boş">✔ İşaretle</button><button type="button" class="kd-cip${mod === 'yazi' ? ' aktif' : ''}" data-mod="yazi" aria-pressed="${mod === 'yazi'}" title="Durum, not ve sorumlu penceresi açılır">✎ Ayrıntı / not</button></span>` : ''}</div>`);
      ic.appendChild(sek);
      if (dk && !app.anaKilitli()) {
        const k = u.el(`<div class="kilit-serit"><span class="ik">🔒</span><div><b>${u.ayAd(ay)} kilitli · yalnızca görüntüleme</b><span>Geçmiş aylar yanlışlıkla değişmesin diye kapalıdır.</span></div><button class="btn kilit-dugme" aria-pressed="true" title="Ay kilitli. Düzenlemeye açmak için tıklayın"><span aria-hidden="true">🔒</span> Kilitli</button></div>`);
        k.querySelector('button').onclick = async () => { if (await app.kilitAc(ay)) ciz(); };
        ic.appendChild(k);
      }
      if (gor === 'tablo') { ic.appendChild(adimArac()); ic.appendChild(tabloGor()); }
      else if (gor === 'sirket') ic.appendChild(sirketGor());
      else if (gor === 'kisi') ic.appendChild(kisiGor());
      else if (gor === 'takvim') ic.appendChild(takvimGor());
      else ic.appendChild(tanimGor());
      // ay notları
      const d = GT.S.donem[ay];
      const not = u.el(`<div class="takip-not"><label>📝 ${u.ayAd(ay)} notları</label><textarea placeholder="Bu ayla ilgili notlar (fatura bekleyenler, açıklamalar…)"${GT.app.girisOz(dk)}>${u.esc((d && d.notlar) || '')}</textarea></div>`);
      not.querySelector('textarea').addEventListener('change', (e) => {
        if (!app.kilitKontrol(ay, true)) { e.target.value = (d && d.notlar) || ''; return; }
        const dd = GT.store.donem(ay, true); dd.notlar = e.target.value; GT.store.donemDegisti(ay); u.toast('Not kaydedildi', 'ok');
      });
      ic.appendChild(not);
      if (kaydir) kaydir.scrollTop = ust0;
    }

    // ---------------- olaylar (tek dinleyici; ciz her seferinde içeriği yeniden yazar) ----------------
    const konuAd = (i) => sutunlar()[+i];
    ic.addEventListener('click', async (e) => {
      const g = e.target.closest('[data-gor]');
      if (g) { gor = g.dataset.gor; localStorage.setItem(GOR, gor); seciliAdim = null; ciz(); const nb = ic.querySelector(`[data-gor="${gor}"]`); if (nb) nb.focus(); return; }
      const m = e.target.closest('[data-mod]');
      if (m) { mod = m.dataset.mod; localStorage.setItem(MODK, mod); ciz(); return; }
      if (e.target.closest('[data-i=excel]')) { excel(ay); return; }
      const ke = e.target.closest('[data-konu-ekle]');
      if (ke) { const v = ke.dataset.konuEkle; konuEkle(v === 'all' ? { kap: 'all' } : v.startsWith('S:') ? { sirket: v.slice(2) } : v.startsWith('K:') ? { kisi: v.slice(2) } : {}); return; }
      // tablo: konu başlığı / özet hücresi → konu seçimi; hücre → işaret ya da ayrıntı
      const th = e.target.closest('th.adim-bas, td.tk-ozet');
      if (th) { const i = +th.dataset.i; seciliAdim = seciliAdim === i ? null : i; ciz(); return; }
      const td = e.target.closest('td.tk');
      if (td) {
        const s = td.dataset.s, c = konuAd(td.dataset.c);
        if (durumKilit()) { app.kilitKontrol(ay, true); return; }
        if (mod === 'yazi') hucreAc(s, c); else dongu(s, c);
        return;
      }
      // liste: durum düğmesi
      const dr = e.target.closest('button[data-dr]');
      if (dr && !dr.disabled) { if (yaz(dr.dataset.s, konuAd(dr.dataset.c), dr.dataset.dr)) GT.store.donemDegisti(ay); ciz(); const nb = ic.querySelector(`button[data-dr="${dr.dataset.dr}"][data-s="${CSS.escape(dr.dataset.s)}"][data-c="${dr.dataset.c}"]`); if (nb) nb.focus(); return; }
      // takvim kalemi → ayrıntı
      const tv = e.target.closest('[data-ac-s]');
      if (tv) { hucreAc(tv.dataset.acS, konuAd(tv.dataset.acC)); return; }
      // tanımlar
      const t = e.target.closest('button[data-t]');
      if (t && !t.disabled) {
        const a = t.dataset.t, c = t.dataset.c !== undefined ? konuAd(t.dataset.c) : null, i = +t.dataset.c;
        if (a === 'yukari' || a === 'asagi') { const l = sutunlar().slice(), j = i + (a === 'yukari' ? -1 : 1); [l[i], l[j]] = [l[j], l[i]]; if (sutunlarYaz(l)) ciz(); return; }
        if (a === 'ad') { await konuYenidenAdlandir(i); return; }
        if (a === 'sil') { await konuSil(i); return; }
        if (a === 'sirketler') { const r = await sirketSec(`${c}: hangi şirketler?`, konuBilgi(c).sirketler || []); if (r && konuAyarla(c, { kapsam: 'sec', sirketler: r })) ciz(); return; }
        if (a === 'kisi-ekle') {
          const ad = await metinSor('Kişi ekle', '', 'Ad soyad');
          if (!ad) return;
          if (kisiler().includes(ad)) { u.toast('Bu kişi zaten var', 'hata'); return; }
          if (anaYaz((x) => { x.takipKisiler = x.takipKisiler.concat([ad]); }, `${ad} eklendi`)) ciz();
          return;
        }
        if (a === 'kisi-ad') {
          const eski = t.dataset.k, yeni = await metinSor('Kişiyi yeniden adlandır', eski, 'Yeni ad');
          if (!yeni || yeni === eski) return;
          if (kisiler().includes(yeni)) { u.toast('Bu adda bir kişi zaten var', 'hata'); return; }
          if (anaYaz((x) => {
            x.takipKisiler = x.takipKisiler.map((k) => (k === eski ? yeni : k));
            Object.values(x.takipAtama).forEach((r) => Object.keys(r).forEach((k) => { if (r[k] === eski) r[k] = yeni; }));
            Object.values(x.takipKonu).forEach((k) => { if (k.kisi === eski) k.kisi = yeni; });
          }, `"${eski}" → "${yeni}"`)) ciz();
          return;
        }
        if (a === 'kisi-sil') {
          const k = t.dataset.k;
          if (!(await u.onay(`${k} kişi listesinden kaldırılsın mı?\nAtandığı konular "sorumlu atanmamış" olur (aylardaki durum ve notlar silinmez).`, { evet: 'Kaldır', tehlike: true }))) return;
          if (anaYaz((x) => {
            x.takipKisiler = x.takipKisiler.filter((y) => y !== k);
            Object.values(x.takipAtama).forEach((r) => Object.keys(r).forEach((y) => { if (r[y] === k) delete r[y]; }));
            Object.values(x.takipKonu).forEach((y) => { if (y.kisi === k) delete y.kisi; });
          }, `${k} kaldırıldı`)) ciz();
          return;
        }
      }
      // seçili konu araç çubuğu
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled) return;
      const a = b.dataset.a, liste = sutunlar().slice();
      if (a === 'birak') { seciliAdim = null; ciz(); return; }
      if (a === 'hepsi' || a === 'devam' || a === 'temizle') {
        const c = liste[seciliAdim];
        if (a === 'temizle' && !(await u.onay(`"${c}" konusu ${u.ayAd(ay)} için bütün şirketlerde temizlensin mi? (durum ve notlar)`))) return;
        let ok = true;
        for (const s of konuSirketleri(c)) { if (!yaz(s, c, a === 'hepsi' ? 'ok' : a === 'devam' ? 'devam' : '', a === 'temizle' ? '' : undefined)) { ok = false; break; } }
        if (ok) GT.store.donemDegisti(ay);
        ciz(); return;
      }
      if (a === 'sol' || a === 'sag') {
        const j = seciliAdim + (a === 'sol' ? -1 : 1);
        [liste[seciliAdim], liste[j]] = [liste[j], liste[seciliAdim]];
        if (sutunlarYaz(liste)) seciliAdim = j;
        ciz(); return;
      }
      if (a === 'ad') { await konuYenidenAdlandir(seciliAdim); return; }
      if (a === 'ayar') { gor = 'tanim'; localStorage.setItem(GOR, gor); ciz(); const el = ic.querySelector(`[data-t="kapsam"][data-c="${seciliAdim}"]`); if (el) { el.focus(); el.closest('tr').classList.add('vurgu'); } return; }
      if (a === 'sil') { if (await konuSil(seciliAdim)) seciliAdim = null; ciz(); return; }
      if (a === 'ekle') { konuEkle(); return; }
      if (a === 'kilitle') { GT.S.ana.ayarlar.takipKilit = true; GT.store.anaDegisti(); seciliAdim = null; u.toast('🔒 Kapanış konuları ve tanımları kilitlendi', 'ok'); ciz(); return; }
      if (a === 'kilitAc') {
        if (!app.anaKontrol() || !(await app.yetkiIste('Kapanış takip konuları ve tanımları değişikliğe açılsın mı'))) return;
        GT.S.ana.ayarlar.takipKilit = false; GT.store.anaDegisti();
        u.toast('🔓 Konular ve tanımlar düzenlemeye açıldı', 'ok'); ciz();
      }
    });
    ic.addEventListener('change', (e) => {
      const el = e.target;
      const sec = el.closest('select[data-sec]');
      if (sec) { localStorage.setItem({ sirket: SEC_S, kisi: SEC_K, takvim: SEC_T }[sec.dataset.sec], sec.value); ciz(); const ns = ic.querySelector(`select[data-sec="${sec.dataset.sec}"]`); if (ns) ns.focus(); return; }
      const sk = el.closest('select[data-sirket-kisi]');
      if (sk) { if (atamaYaz(sk.dataset.sirketKisi, TUM, sk.value)) u.toast(`${sirketAd(sk.dataset.sirketKisi)} sorumlusu: ${sk.value || '—'}`, 'ok'); ciz(); return; }
      const ng = el.closest('input.tk-not-gir');
      if (ng) { const s = ng.dataset.s, c = konuAd(ng.dataset.c); if (yaz(s, c, durum(ham(ay, s, c)), ng.value)) { GT.store.donemDegisti(ay); u.toast('Not kaydedildi', 'ok'); } return; }
      const t = el.closest('[data-t]');
      if (t && t.dataset.c !== undefined) {
        const c = konuAd(t.dataset.c);
        if (t.dataset.t === 'kapsam') {
          if (t.value === 'sec') { sirketSec(`${c}: hangi şirketler?`, konuBilgi(c).sirketler || []).then((r) => { if (r && konuAyarla(c, { kapsam: 'sec', sirketler: r })) ciz(); else ciz(); }); return; }
          if (konuAyarla(c, { kapsam: t.value === 'sirket' ? '' : t.value, sirketler: undefined })) u.toast(`${c}: ${t.value === 'all' ? 'Tümü (All) · genel' : 'her şirket'}`, 'ok');
          ciz(); return;
        }
        if (t.dataset.t === 'baslik') {
          const b = basNorm(t.value);
          if (b && b !== baslikAl(c) && baslikSay(b, c) >= BAS_MAX) { u.toast(`"${b}" başlığında zaten ${BAS_MAX} kutucuk var: bir başlıkta en fazla ${BAS_MAX} kutucuk olur`, 'uyari'); ciz(); return; }
          if (b !== baslikAl(c) && konuAyarla(c, { baslik: b })) u.toast(b ? `${c}: başlık "${b}"` : `${c}: başlık kaldırıldı`, 'ok');
          ciz(); return;
        }
        if (t.dataset.t === 'kisi') { konuAyarla(c, { kisi: t.value }); ciz(); return; }
        if (t.dataset.t === 'gun') { const g = Math.round(+t.value); konuAyarla(c, { gun: g >= 1 && g <= 31 ? g : '' }); ciz(); }
      }
    });

    async function konuYenidenAdlandir(i) {
      const liste = sutunlar().slice(), eski = liste[i];
      const yeni = await metinSor('Konuyu yeniden adlandır', eski, 'Yeni ad');
      if (!yeni || yeni === eski) return;
      if (liste.includes(yeni)) { u.toast('Bu adda bir konu zaten var', 'hata'); return; }
      liste[i] = yeni;
      if (!anaYaz((a) => {
        a.takipSutunlari = liste;
        if (a.takipKonu[eski]) { a.takipKonu[yeni] = a.takipKonu[eski]; delete a.takipKonu[eski]; }
        Object.values(a.takipAtama).forEach((r) => { if (Object.prototype.hasOwnProperty.call(r, eski)) { r[yeni] = r[eski]; delete r[eski]; } });
      })) return;
      // bütün aylardaki kayıtları yeni ada taşı (değer değişmez, yalnız konu adı)
      GT.store.serbestIslem(() => {
        for (const m of GT.store.aylar()) {
          const dd = GT.S.donem[m];
          if (!dd) continue;
          let degisti = false;
          for (const alan of ['takip', 'takipNot']) {
            if (!dd[alan]) continue;
            for (const s of Object.keys(dd[alan])) { const r = dd[alan][s]; if (r && Object.prototype.hasOwnProperty.call(r, eski)) { r[yeni] = r[eski]; delete r[eski]; degisti = true; } }
          }
          if (degisti) GT.store.donemDegisti(m);
        }
      });
      u.toast(`"${eski}" → "${yeni}"`, 'ok');
      ciz();
    }
    async function konuSil(i) {
      const liste = sutunlar().slice(), c = liste[i];
      if (!(await u.onay(`"${c}" konusu kapanış takibinden silinsin mi?\nAylardaki eski işaretler ve notlar silinmez; aynı adla tekrar eklerseniz geri gelir.`, { evet: 'Sil', tehlike: true }))) return false;
      liste.splice(i, 1);
      const ok = sutunlarYaz(liste, `"${c}" silindi · geri almak için ↶`);
      ciz();
      return ok;
    }

    u.modal({ baslik: '✅ Kapanış takip', icerik: ic, genis: true, butonlar: [], acilinca: () => ciz() }).then(() => app.ciz());
  }

  // ===================================================================================================
  //  v29 (kullanıcı istedi): Kapanış Takip artık bir sayfa.
  //   Üstte: Takvim (Windows'taki gibi yılın ayları kısaca; seçili ay renkli, bugünün ayı çerçeveli; "Günler" ile kapanış
  //   ayının günleri ve terminler) · Şirketler (Tüm şirketler / seçilen şirketler: yeni kutucuk kimin için) · Yeni kutucuk
  //   oluşturma adımları · Rapor (sorumlu kişilerin performansı; analiz pencereleri).
  //   Altta: Tümü (All) kutusu (şirketlerin tamamlanma yüzdeleri sırasıyla + genel kutucuklar) ve her şirketin kutusu (o ayın
  //   kutucukları). Hızlı bilgi bu sayfada yok (kullanıcı istedi). Eski pencere "Ayrıntılı tablo · tanımlar" ile açılır.
  // ===================================================================================================
  const KS_SEC = 'gt.takip.secim', KS_TV = 'gt.takip.tvMod', KS_KAP = 'gt.takip.yeniKap';
  let tvYil = null; // takvimde gösterilen yıl (ay değişince seçili ayın yılına döner)
  let tvAy = null;
  /** Kalem listesinin sayımı: tamamlanan, devam, geciken (termini geçti, tamamlanmadı) */
  function say(ay, l) {
    const b = bugun();
    let dolu = 0, devam = 0, gec = 0;
    for (const x of l) {
      const d = durum(ham(ay, x.s, x.c));
      if (d === 'ok') { dolu++; continue; }
      if (d === 'devam') devam++;
      const t = termin(ay, x.c);
      if (t && t < b) gec++;
    }
    return { toplam: l.length, dolu, devam, gec, oran: l.length ? dolu / l.length : 0 };
  }
  const yz = (x) => (x.toplam ? Math.round(x.oran * 100) : null);
  const yzYaz = (x) => (x.toplam ? `%${Math.round(x.oran * 100)}` : '–');
  const sirketKalem = (s) => sutunlar().filter((c) => gecerli(s, c)).map((c) => ({ s, c }));
  const kisiKalem = (k) => kalemler().filter((x) => sorumlu(x.s, x.c) === k);
  const kapanisAyi = (ay) => { const a0 = GT.S.ana.ayarlar || {}; return u.ayKaydir(ay, a0.odemeAyKaydir === undefined ? 1 : a0.odemeAyKaydir); };
  function secimOku() {
    try { const v = JSON.parse(localStorage.getItem(KS_SEC) || '["*"]'); if (Array.isArray(v)) return v.includes(TUM) ? [TUM] : v.filter((s) => sirketAdlari().includes(s)); } catch (e) { /* bozuk: hepsi */ }
    return [TUM];
  }
  const secimYaz = (l) => localStorage.setItem(KS_SEC, JSON.stringify(l));
  const cubuk = (o) => `<span class="ks-cubuk${o >= 1 ? ' tamam' : ''}"><i style="width:${Math.round(Math.max(0, Math.min(1, o)) * 100)}%"></i></span>`;
  const sonAylarT = (ay, n) => GT.store.aylar().filter((a) => a <= ay).slice(-n);
  // ---- v30 (kullanıcı istedi): konu başlığı (bir başlıkta en fazla 5 kutucuk), şirket kodu sırası, Enerya / Büyük Marmara ----
  const BAS_MAX = 5;
  const baslikAl = (c) => String(konuBilgi(c).baslik || '').trim();
  const baslikListesi = () => Array.from(new Set(sutunlar().map(baslikAl).filter(Boolean)));
  const baslikSay = (b, haric) => sutunlar().filter((c) => c !== haric && baslikAl(c) === b).length;
  /** Yazılan başlık var olan bir başlıksa (büyük / küçük harf farkı olsa da) onun yazılışı */
  const baslikBul = (b) => (b ? baslikListesi().find((x) => x.toLocaleLowerCase('tr') === b.toLocaleLowerCase('tr')) || b : '');
  /** Kutucukları konu başlıklarına göre gruplar: [{ b, l }] (başlık ilk kutucuğunun yerinde; başlıksız kutucuk tek başına, b '') */
  function basliklar(l) {
    const g = [], m = new Map();
    for (const c of l) {
      const b = baslikAl(c);
      if (!b) { g.push({ b: '', l: [c] }); continue; }
      if (!m.has(b)) { const x = { b, l: [] }; m.set(b, x); g.push(x); }
      m.get(b).l.push(c);
    }
    return g;
  }
  /** Ard arda gelen başlıksız kutucuklar tek blokta (pencere ve paylaşım listeleri için) */
  const bloklar = (l) => basliklar(l).reduce((a, x) => { const s = a[a.length - 1]; if (!x.b && s && !s.b) s.l.push(...x.l); else a.push({ b: x.b, l: x.l.slice() }); return a; }, []);
  const GRUP_AD = { 'Diğer': 'Büyük Marmara' };
  const grupAd = (g) => GRUP_AD[g] || g || 'Büyük Marmara';
  /** Şirketler şirket koduna göre (aynı kodda tanım sırası) */
  const kodluSirketler = () => GT.h.sirketler().slice().sort((a, b) => (+a.sk || 0) - (+b.sk || 0) || (a.sira || 0) - (b.sira || 0));
  function sirketGruplari() {
    const m = new Map();
    for (const s of kodluSirketler()) { const g = grupAd(s.grup); if (!m.has(g)) m.set(g, []); m.get(g).push(s); }
    return Array.from(m, ([ad, l]) => ({ ad, l }));
  }
  const sirketSorumlusu = (s) => (atama()[s] || {})[TUM] || eskiSorumlu(s) || '';
  const isaret = (d) => (d === 'ok' ? '✔' : d === 'devam' ? '◐' : '○');
  const payIkon = (fn, ad) => GT.paylas.buton(fn, '', { ikon: true, ad });

  // ---------- Takvim ----------
  function takvimKart(ay) {
    const mod = localStorage.getItem(KS_TV) === 'gun' ? 'gun' : 'yil';
    const aylar = GT.store.aylar(), bu = u.buAy();
    if (tvAy !== ay) { tvAy = ay; tvYil = +ay.slice(0, 4); }
    let govde = '';
    if (mod === 'yil') {
      const y = tvYil;
      govde = `<div class="ks-tv-bas"><button type="button" class="ks-tv-ok" data-ks="yilGeri" aria-label="Önceki yıl">‹</button><b>${y}</b><button type="button" class="ks-tv-ok" data-ks="yilIleri" aria-label="Sonraki yıl">›</button></div>
        <div class="ks-aylar">${u.AYLAR.map((ad, i) => {
          const a = `${y}-${String(i + 1).padStart(2, '0')}`, var_ = aylar.includes(a), p = var_ ? ilerleme(a) : null;
          return `<button type="button" class="ks-ay${a === ay ? ' secili' : ''}${a === bu ? ' bugun' : ''}${p && p.toplam && p.dolu === p.toplam ? ' tamam' : ''}" data-ks-ay="${a}"${var_ ? '' : ' disabled'} title="${u.esc(u.ayAd(a))}${p ? ` kapanışı · ${p.dolu}/${p.toplam} tamamlandı` : ' · henüz açılmadı'}" aria-pressed="${a === ay}"><b>${ad.slice(0, 3)}</b><small>${p && p.toplam ? '%' + Math.round(p.oran * 100) : var_ ? '–' : ''}</small></button>`;
        }).join('')}</div>`;
    } else {
      const ka = kapanisAyi(ay), y = +ka.slice(0, 4), m = +ka.slice(5) - 1;
      const ilk = new Date(y, m, 1), gunSay = new Date(y, m + 1, 0).getDate(), bas = (ilk.getDay() + 6) % 7; // pazartesi başlar
      const b = bugun(), gun = {};
      for (const x of kalemler()) { const t = termin(ay, x.c); if (t) (gun[t.getDate()] = gun[t.getDate()] || []).push(x); }
      let h = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((g) => `<span class="ks-gun-ad">${g}</span>`).join('');
      for (let i = 0; i < bas; i++) h += '<span></span>';
      for (let d = 1; d <= gunSay; d++) {
        const t = new Date(y, m, d), l = gun[d] || [], s = l.length ? say(ay, l) : null;
        const sinif = [t.getTime() === b.getTime() ? 'bugun' : '', l.length ? 'termin' : '', s && s.dolu === s.toplam ? 'tamam' : s && t < b ? 'gecikti' : '', (t.getDay() + 6) % 7 > 4 ? 'haftasonu' : ''].filter(Boolean).join(' ');
        h += l.length
          ? `<button type="button" class="ks-gun ${sinif}" data-ks-gun="${d}" title="${d} ${u.AYLAR[m]} · ${l.length} kutucuk termini · ${s.dolu} tamamlandı"><b>${d}</b><small>${s.dolu}/${l.length}</small></button>`
          : `<span class="ks-gun ${sinif}"><b>${d}</b></span>`;
      }
      govde = `<div class="ks-tv-bas"><b>${u.AYLAR[m]} ${y}</b><small>${u.esc(u.ayAd(ay))} kapanışı · terminler</small></div><div class="ks-gunler">${h}</div>${Object.keys(gun).length ? '' : '<p class="ks-ipucu ks-uyari-not">Kutucuklara termin günü verilmemiş. Yeni kutucukta 5. adımda ya da Ayrıntılı tablo → Tanımlar\'da gün verin; takvimde o günler işaretlenir.</p>'}`;
    }
    return `<div class="kart ks-kart ks-takvim"><h3>📅 Takvim<span class="ks-tv-mod" role="group" aria-label="Takvim görünümü"><button type="button" class="kd-cip${mod === 'yil' ? ' aktif' : ''}" data-ks-tv="yil" aria-pressed="${mod === 'yil'}">Aylar</button><button type="button" class="kd-cip${mod === 'gun' ? ' aktif' : ''}" data-ks-tv="gun" aria-pressed="${mod === 'gun'}">Günler</button></span></h3>${govde}
      <p class="ks-ipucu">${mod === 'yil' ? 'Renkli: seçili ay · çerçeveli: bu ay · aya tıklayınca o ayın kapanışı' : 'Termini olan güne tıklayınca o günün kutucukları'}</p></div>`;
  }
  async function gunAc(ay, gun) {
    const l = kalemler().filter((x) => { const t = termin(ay, x.c); return t && t.getDate() === gun; });
    const ka = kapanisAyi(ay);
    const ic = u.el(`<div class="ks-gun-l">${l.map((x) => { const d = durum(ham(ay, x.s, x.c)), k = sorumlu(x.s, x.c); return `<button type="button" class="tk-tv-oge dr-${d || 'bos'}" data-s="${u.esc(x.s)}" data-c="${u.esc(x.c)}"><span class="tk-ik">${d === 'ok' ? '✔' : d === 'devam' ? '◐' : '○'}</span><span class="tk-tv-ad"><b>${u.esc(x.c)}</b> · ${x.s === TUM ? 'Tümü (All)' : `<i class="renk-nokta" style="--renk:${u.sirketRenk(x.s)}"></i>${u.esc(x.s)}`}</span>${k ? `<span class="tk-tv-kisi">👤 ${u.esc(k)}</span>` : ''}</button>`; }).join('')}</div>`);
    let degisti = false;
    ic.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-s]');
      if (!b) return;
      if (await hucreDuzenle(ay, b.dataset.s, b.dataset.c)) { degisti = true; const d = durum(ham(ay, b.dataset.s, b.dataset.c)); b.className = `tk-tv-oge dr-${d || 'bos'}`; b.querySelector('.tk-ik').textContent = d === 'ok' ? '✔' : d === 'devam' ? '◐' : '○'; }
    });
    await u.modal({ baslik: `📅 ${gun} ${u.AYLAR[+ka.slice(5) - 1]} ${ka.slice(0, 4)} · termin`, icerik: ic, butonlar: [] });
    if (degisti) GT.app.ciz();
  }

  // ---------- Şirketler ----------
  function sirketlerKart(ay) {
    const sec = secimOku(), tum = sec.includes(TUM), ss = kodluSirketler().map((s) => s.ad);
    return `<div class="kart ks-kart ks-sirketler"><h3>🏢 Şirketler<small>yeni kutucuk kimin için</small></h3>
      <label class="ks-tum"><input type="checkbox" data-ks-sec="${TUM}"${tum ? ' checked' : ''}> <b>Tüm şirketler</b><small>${ss.length} şirket</small></label>
      <div class="ks-sirket-l">${ss.map((s) => { const p = say(ay, sirketKalem(s)); return `<label><input type="checkbox" data-ks-sec="${u.esc(s)}"${tum || sec.includes(s) ? ' checked' : ''}><i class="renk-nokta" style="--renk:${u.sirketRenk(s)}"></i><span class="ad">${u.esc(s)}</span><small class="${p.toplam && p.dolu === p.toplam ? 'tamam' : ''}">${yzYaz(p)}</small></label>`; }).join('')}</div>
      <p class="ks-ipucu">${tum ? 'Tüm şirketler seçili' : sec.length ? `${sec.length} şirket seçili` : 'Şirket seçilmedi'} · yüzde: ${u.esc(u.ayAd(ay))} kapanışı</p></div>`;
  }

  // ---------- Yeni kutucuk adımları ----------
  /** v30: 2. adım konu başlığı (var olanlardan seçilir ya da yeni yazılır; bir başlıkta en fazla 5 kutucuk), 3. adımda aynı
      başlığa birden fazla kutucuk adı yazılabilir. v: yeniden çizerken yazılmış değerler */
  const basNorm = (b) => baslikBul(String(b || '').trim().replace(/\s+/g, ' '));
  function basDurum(b0) {
    const b = basNorm(b0), n = b ? baslikSay(b) : 0;
    if (!b) return 'başlıksız: kutucuk tek başına bir kolon olur';
    if (n >= BAS_MAX) return `<span class="ks-uyari">"${u.esc(b)}" dolu (${n}/${BAS_MAX}): başka bir başlık seçin</span>`;
    return n ? `"${u.esc(b)}" başlığında ${n}/${BAS_MAX} kutucuk var · ${BAS_MAX - n} yer kaldı` : `yeni başlık · en fazla ${BAS_MAX} kutucuk`;
  }
  const basKalan = (b0) => { const b = basNorm(b0); return b ? Math.max(0, BAS_MAX - baslikSay(b)) : BAS_MAX; };
  function yeniKart(ay, v = {}) {
    const yk = yapiKilitli(), sec = secimOku(), tum = sec.includes(TUM), dis = GT.app.girisOz(yk);
    const kap = localStorage.getItem(KS_KAP) === 'all' ? 'all' : 'sirket';
    const kim = kap === 'all' ? 'Tümü (All) kutusunda tek, genel kutucuk' : tum ? 'Tüm şirketler (her şirkete ayrı kutucuk)' : sec.length ? `${sec.length} şirket: ${sec.join(', ')}` : '<span class="ks-uyari">önce Şirketler kutusundan seçin</span>';
    const ka = kapanisAyi(ay), adlar = v.adlar && v.adlar.length ? v.adlar : [''];
    return `<div class="kart ks-kart ks-yeni${yk ? ' kilitli' : ''}"><h3>＋ Yeni kutucuk<small>oluşturma adımları</small></h3>
      <ol class="ks-adim">
        <li><span class="no">1</span><div><b>Kimin için</b><div class="ks-sec-k"><label><input type="radio" name="ks-kap" value="sirket"${kap === 'sirket' ? ' checked' : ''}${dis}> Şirketler kutusundaki seçim</label><label><input type="radio" name="ks-kap" value="all"${kap === 'all' ? ' checked' : ''}${dis}> All kutusu (genel)</label></div><small class="ks-kim">${kim}</small></div></li>
        <li><span class="no">2</span><div><b>Konu başlığı<small>bir başlıkta en fazla ${BAS_MAX} kutucuk</small></b><input type="text" name="ks-bas" list="ks-bas-l" placeholder="ör. Fatura işlemleri · boş bırakılabilir" maxlength="40" value="${u.esc(v.bas || '')}" autocomplete="off"${dis}><datalist id="ks-bas-l">${baslikListesi().map((b) => `<option value="${u.esc(b)}">${baslikSay(b)}/${BAS_MAX} kutucuk</option>`).join('')}</datalist><small class="ks-bas-durum">${basDurum(v.bas)}</small></div></li>
        <li><span class="no">3</span><div><b>Kutucuk adı</b><div class="ks-adlar">${adlar.map((a, i) => `<input type="text" name="ks-ad" placeholder="${i ? 'bir kutucuk daha' : 'ör. Banka talimatı'}" maxlength="60" value="${u.esc(a)}"${dis}>`).join('')}</div>${yk ? '' : `<button type="button" class="ks-ad-ekle" data-ks="adEkle"${adlar.length >= basKalan(v.bas) ? ' disabled' : ''}>＋ aynı başlığa bir kutucuk daha</button>`}</div></li>
        <li><span class="no">4</span><div><b>Sorumlu</b><select name="ks-kisi"${dis}><option value="">— şirketin sorumlusu</option>${kisiler().map((k) => `<option${v.kisi === k ? ' selected' : ''}>${u.esc(k)}</option>`).join('')}</select></div></li>
        <li><span class="no">5</span><div><b>Termin günü</b><span class="ks-gun-gir"><input type="number" name="ks-gun" min="1" max="31" placeholder="gün" value="${u.esc(v.gun || '')}"${dis}><small>${u.esc(u.AYLAR[+ka.slice(5) - 1])} (kapanış ayı)</small></span></div></li>
      </ol>
      <div class="ks-yeni-alt">${yk ? '<span class="ks-ipucu">Kutucuk yapısı</span>' + KILITLI_BTN('type="button" data-ks="kilitAc"') : '<button type="button" class="btn ana" data-ks="olustur">＋ Kutucuğu oluştur</button>' + ACIK_BTN('type="button" data-ks="kilitle"')}</div></div>`;
  }
  const yeniOku = (k) => ({ bas: k.querySelector('[name="ks-bas"]').value, adlar: u.$$('[name="ks-ad"]', k).map((i) => i.value), kisi: k.querySelector('[name="ks-kisi"]').value, gun: k.querySelector('[name="ks-gun"]').value });
  function kutucukOlustur(kart) {
    const v = yeniOku(kart);
    const adlar = v.adlar.map((a) => a.trim().replace(/\s+/g, ' ')).filter(Boolean), bas = basNorm(v.bas);
    const kap = (kart.querySelector('[name="ks-kap"]:checked') || {}).value || 'sirket';
    const kisi = v.kisi, gun = Math.round(+v.gun || 0);
    const sec = secimOku();
    if (!adlar.length) { u.toast('3. adım: kutucuk adını yazın', 'uyari'); kart.querySelector('[name="ks-ad"]').focus(); return; }
    const iki = adlar.find((a, i) => adlar.indexOf(a) !== i);
    if (iki) { u.toast(`"${iki}" iki kez yazılmış`, 'hata'); return; }
    const varOlan = adlar.find((a) => sutunlar().includes(a));
    if (varOlan) { u.toast(`"${varOlan}" adında bir kutucuk zaten var`, 'hata'); return; }
    if (bas && baslikSay(bas) + adlar.length > BAS_MAX) {
      const n = baslikSay(bas);
      u.toast(`"${bas}" başlığında ${n} kutucuk var: bir konu başlığında en fazla ${BAS_MAX} kutucuk olur${n < BAS_MAX ? ` (${BAS_MAX - n} yer kaldı)` : ''}`, 'uyari');
      kart.querySelector('[name="ks-bas"]').focus(); return;
    }
    if (kap === 'sirket' && !sec.length) { u.toast('1. adım: Şirketler kutusundan en az bir şirket seçin', 'uyari'); return; }
    const bilgi = kap === 'all' ? { kapsam: 'all' } : sec.includes(TUM) ? {} : { kapsam: 'sec', sirketler: sec.slice() };
    if (bas) bilgi.baslik = bas;
    if (kisi) bilgi.kisi = kisi;
    if (gun >= 1 && gun <= 31) bilgi.gun = gun;
    const kime = kap === 'all' ? 'All kutusuna' : sec.includes(TUM) ? 'bütün şirketlere' : `${sec.length} şirkete`;
    const ne = adlar.length > 1 ? `${adlar.length} kutucuk` : `"${adlar[0]}" kutucuğu`;
    if (tanimYaz((a) => {
      // başlığı olan kutucuk başlığının son kutucuğundan sonra gelir (kolonlar başlık altında yan yana)
      const l = sutunlar().slice(), son = bas ? l.map(baslikAl).lastIndexOf(bas) : -1;
      l.splice(son >= 0 ? son + 1 : l.length, 0, ...adlar);
      a.takipSutunlari = l;
      adlar.forEach((ad) => { a.takipKonu[ad] = JSON.parse(JSON.stringify(bilgi)); });
    }, `${ne} ${kime} eklendi${bas ? ` · başlık: ${bas}` : ''}`)) GT.app.ciz();
  }

  // ---------- Rapor ----------
  function raporKart(ay) {
    const kl = kisiler();
    const satir = kl.map((k) => ({ k, l: kisiKalem(k) })).filter((x) => x.l.length).map((x) => Object.assign(x, { p: say(ay, x.l) }));
    satir.sort((a, b) => b.p.oran - a.p.oran || a.p.gec - b.p.gec || u.karsilastir(a.k, b.k));
    const atanmamis = kalemler().filter((x) => !sorumlu(x.s, x.c));
    const sirketler = (l) => Array.from(new Set(l.map((x) => sirketAd(x.s))));
    return `<div class="kart ks-kart ks-rapor"><h3>📊 Rapor<small>sorumluların performansı · ${u.esc(u.ayAd(ay))}</small></h3>
      ${satir.length ? `<table class="ku-tablo ks-kisi-t"><thead><tr><th>Sorumlu</th><th>Kutucuk</th><th>Geciken</th><th>Tamam</th></tr></thead><tbody>${satir.map((x, i) => `<tr data-ks-kisi="${u.esc(x.k)}" tabindex="0" role="button" title="${u.esc(x.k)}: performans analizi"><th><span class="sira">${i + 1}</span>👤 ${u.esc(x.k)}<small>${u.esc(sirketler(x.l).slice(0, 3).join(', '))}${sirketler(x.l).length > 3 ? '…' : ''}</small></th><td>${x.p.dolu}/${x.p.toplam}</td><td class="${x.p.gec ? 'gec' : 'soluk-td'}">${x.p.gec || '–'}</td><td class="ks-yz">${cubuk(x.p.oran)}<b>${yzYaz(x.p)}</b></td></tr>`).join('')}${atanmamis.length ? `<tr class="diger" data-ks-kisi=""><th>(sorumlu atanmamış)</th><td>${say(ay, atanmamis).dolu}/${atanmamis.length}</td><td>${say(ay, atanmamis).gec || '–'}</td><td class="ks-yz">${yzYaz(say(ay, atanmamis))}</td></tr>` : ''}</tbody></table>`
        : '<p class="ks-ipucu">Sorumlu atanmış kutucuk yok. "Ayrıntılı tablo · tanımlar" → Tanımlar\'da kişi ekleyip şirketlere sorumlu atayın.</p>'}
      <div class="ks-analiz-l" role="group" aria-label="Analiz pencereleri"><span class="et">Analiz</span>
        <button type="button" class="kd-cip" data-ks-analiz="kisi">👤 Kişi performansı</button><button type="button" class="kd-cip" data-ks-analiz="sirket">🏢 Şirketler</button><button type="button" class="kd-cip" data-ks-analiz="konu">☑ Kutucuklar</button><button type="button" class="kd-cip" data-ks-analiz="trend">📈 Aylık trend</button></div></div>`;
  }
  /** Analiz pencereleri: kişi performansı (sıralama), şirketler, kutucuklar, aylık trend; dönem: bu ay / son 3 / 6 / 12 ay */
  function analizAc(ay, t, kisi) {
    const KD = GT.kutuDuzen;
    const D0 = KD.pnOku('ks-analiz');
    KD.pnYaz('ks-analiz', Object.assign(D0, { t: t || D0.t || 'kisi' }, kisi !== undefined ? { k: kisi } : {}));
    return KD.pencere({
      id: 'ks-analiz', baslik: '📊 Kapanış raporu · analiz', birimVar: false, vars: { t: 'kisi', n: '6', k: '' },
      birim: () => u.birimRozet('oran', 'tamamlanma'),
      ciz(D) {
        if (!['kisi', 'sirket', 'konu', 'trend'].includes(D.t)) D.t = 'kisi';
        if (!['1', '3', '6', '12'].includes(String(D.n))) D.n = '6';
        const aylar = sonAylarT(ay, +D.n).slice().reverse(), kl = kisiler(); // v43: en yeni ay solda
        const gruplar = [
          { ad: 'Analiz', anahtar: 't', l: [{ v: 'kisi', y: '👤 Kişi performansı' }, { v: 'sirket', y: '🏢 Şirketler' }, { v: 'konu', y: '☑ Kutucuklar' }, { v: 'trend', y: '📈 Aylık trend' }] },
          { ad: 'Dönem', anahtar: 'n', l: [{ v: '1', y: 'Bu ay' }, { v: '3', y: 'Son 3 ay' }, { v: '6', y: 'Son 6 ay' }, { v: '12', y: 'Son 12 ay' }] },
        ];
        if (D.t === 'kisi') gruplar.push({ ad: '↳ Kişi', alt: 1, anahtar: 'k', l: [{ v: '', y: 'Hepsi' }].concat(kl.filter((k) => kisiKalem(k).length).map((k) => ({ v: k, y: k }))) });
        const ayBas = aylar.map((a) => `<th>${u.esc(u.ayKisa(a))}</th>`).join('');
        const ayKol = aylar.map((a) => ({ ad: u.ayKisa(a) }));
        const hucre = (p) => (p.toplam ? `<td class="ks-yzh${p.dolu === p.toplam ? ' tamam' : p.oran < 0.5 ? ' dusuk' : ''}">%${Math.round(p.oran * 100)}</td>` : '<td class="soluk">–</td>');
        const ort = (ps) => { const l = ps.filter((p) => p.toplam); const t = u.sum(l, (p) => p.toplam), d = u.sum(l, (p) => p.dolu); return { toplam: t, dolu: d, oran: t ? d / t : 0 }; };
        const dg = (p, o) => { if (!p || !o || !p.toplam || !o.toplam) return '<td class="soluk">–</td>'; const f = Math.round(p.oran * 100) - Math.round(o.oran * 100); return `<td class="${f > 0 ? 'azalis' : f < 0 ? 'artis' : ''}">${f > 0 ? '▲ +' : f < 0 ? '▼ ' : ''}${f ? f + ' puan' : '='}</td>`; };
        let html = '', bolumler = [], aciklama = '';
        if (D.t === 'kisi') {
          let l = kl.map((k) => ({ k, l: kisiKalem(k) })).filter((x) => x.l.length);
          if (D.k && !l.some((x) => x.k === D.k)) D.k = '';
          l = l.map((x) => Object.assign(x, { ps: aylar.map((a) => say(a, x.l)) })).map((x) => Object.assign(x, { o: ort(x.ps), c: x.ps[0] }));
          l.sort((a, b) => b.o.oran - a.o.oran || u.karsilastir(a.k, b.k));
          const sec = D.k ? l.filter((x) => x.k === D.k) : l;
          html = `<h4 class="pn-olay">Sıralama<small>dönem ortalamasına göre · geciken: ${u.esc(u.ayAd(ay))} için termini geçen ve tamamlanmayan</small></h4>` + KD.tabloHtml(`<th>#</th><th class="sol">Sorumlu</th><th>Şirket</th><th>Kutucuk</th><th>Tamam</th><th>Devam</th><th>Geciken</th>${aylar.length > 1 ? ayBas + '<th>Ortalama</th><th>Önceki aya göre</th>' : '<th>Tamamlanma</th>'}`,
            sec.map((x) => { const i = l.indexOf(x), sr = new Set(x.l.map((y) => y.s)).size; return `<tr class="${D.k === x.k ? 'secili' : ''}"><td>${i + 1}</td><th class="sol">👤 ${u.esc(x.k)}</th><td>${sr}</td><td>${x.c.toplam}</td><td>${x.c.dolu}</td><td>${x.c.devam || '–'}</td><td class="${x.c.gec ? 'artis' : ''}">${x.c.gec || '–'}</td>${aylar.length > 1 ? x.ps.map(hucre).join('') + hucre(x.o) + dg(x.ps[0], x.ps[1]) : hucre(x.c)}</tr>`; }).join('') || '<tr><td colspan="9" class="bos">Sorumlu atanmış kutucuk yok</td></tr>', 'ks-an-t');
          bolumler.push({ baslik: 'Kişi performansı', kolonlar: [{ ad: '#' }, { ad: 'Sorumlu', sol: true }, { ad: 'Kutucuk' }, { ad: 'Tamam' }, { ad: 'Geciken' }].concat(aylar.length > 1 ? ayKol.concat([{ ad: 'Ortalama' }]) : [{ ad: 'Tamamlanma' }]),
            satirlar: sec.map((x) => ({ tip: D.k === x.k ? 'vurgu' : '', h: [String(l.indexOf(x) + 1), x.k, String(x.c.toplam), String(x.c.dolu), String(x.c.gec || '–')].concat(aylar.length > 1 ? x.ps.map(yzYaz).concat([yzYaz(x.o)]) : [yzYaz(x.c)]) })) });
          if (D.k) {
            const x = sec[0];
            if (x) {
              const sat = x.l.map((y) => ({ y, d: durum(ham(ay, y.s, y.c)), t: termin(ay, y.c) }));
              html += `<h4 class="pn-olay">${u.esc(x.k)} · ${u.esc(u.ayAd(ay))} kutucukları<small>${x.c.dolu}/${x.c.toplam} tamamlandı</small></h4>` + KD.tabloHtml('<th class="sol">Şirket</th><th class="sol">Kutucuk</th><th>Termin</th><th>Durum</th><th class="sol">Not</th>',
                sat.map((r) => `<tr class="dr-${r.d || 'bos'}"><th class="sol">${r.y.s === TUM ? 'Tümü (All)' : `<i class="renk-nokta" style="--renk:${u.sirketRenk(r.y.s)}"></i>${u.esc(r.y.s)}`}</th><td class="sol">${u.esc(r.y.c)}</td><td class="${r.t && r.t < bugun() && r.d !== 'ok' ? 'artis' : ''}">${r.t ? terminYaz(r.t) : '–'}</td><td>${r.d === 'ok' ? '✔' : r.d === 'devam' ? '◐' : '○'} ${durumAd(r.d)}</td><td class="sol">${u.esc(notAl(ay, r.y.s, r.y.c))}</td></tr>`).join(''), 'ks-an-t');
              bolumler.push({ baslik: `${x.k} · ${u.ayAd(ay)} kutucukları`, kolonlar: [{ ad: 'Şirket', sol: true }, { ad: 'Kutucuk', sol: true }, { ad: 'Termin' }, { ad: 'Durum' }, { ad: 'Not', sol: true }], satirlar: sat.map((r) => ({ h: [sirketAd(r.y.s), r.y.c, r.t ? terminYaz(r.t) : '–', durumAd(r.d), notAl(ay, r.y.s, r.y.c)] })) });
            }
          }
          aciklama = `<b>${l.length} sorumlu</b> · ${aylar.length > 1 ? `${u.esc(u.ayKisa(aylar[aylar.length - 1]))} – ${u.esc(u.ayKisa(aylar[0]))}` : u.esc(u.ayAd(ay))}${D.k ? ` · <b class="pn-yol">${u.esc(D.k)}</b>` : ''}`;
        } else if (D.t === 'sirket') {
          const l = [TUM].concat(sirketAdlari()).map((s) => ({ s, l: sirketKalem(s) })).filter((x) => x.l.length).map((x) => Object.assign(x, { ps: aylar.map((a) => say(a, x.l)) })).map((x) => Object.assign(x, { o: ort(x.ps), c: x.ps[0] }));
          const sk = (s) => (atama()[s] || {})[TUM] || eskiSorumlu(s) || '';
          html = `<h4 class="pn-olay">Şirketler<small>tamamlanma yüzdesi · ${u.esc(u.ayAd(ay))}: tamamlanan / toplam</small></h4>` + KD.tabloHtml(`<th class="sol">Şirket</th><th class="sol">Sorumlu</th><th>Bu ay</th><th>Geciken</th>${aylar.length > 1 ? ayBas + '<th>Ortalama</th>' : '<th>Tamamlanma</th>'}`,
            l.map((x) => `<tr><th class="sol">${x.s === TUM ? '<b>Tümü (All)</b>' : `<i class="renk-nokta" style="--renk:${u.sirketRenk(x.s)}"></i>${u.esc(x.s)}`}</th><td class="sol">${u.esc(sk(x.s) || '–')}</td><td>${x.c.dolu}/${x.c.toplam}</td><td class="${x.c.gec ? 'artis' : ''}">${x.c.gec || '–'}</td>${aylar.length > 1 ? x.ps.map(hucre).join('') + hucre(x.o) : hucre(x.c)}</tr>`).join(''), 'ks-an-t');
          bolumler.push({ baslik: 'Şirketler', kolonlar: [{ ad: 'Şirket', sol: true }, { ad: 'Sorumlu', sol: true }, { ad: 'Bu ay' }, { ad: 'Geciken' }].concat(aylar.length > 1 ? ayKol.concat([{ ad: 'Ortalama' }]) : [{ ad: 'Tamamlanma' }]),
            satirlar: l.map((x) => ({ h: [x.s === TUM ? 'Tümü (All)' : { y: x.s, nokta: u.sirketRenk(x.s) }, sk(x.s) || '–', `${x.c.dolu}/${x.c.toplam}`, String(x.c.gec || '–')].concat(aylar.length > 1 ? x.ps.map(yzYaz).concat([yzYaz(x.o)]) : [yzYaz(x.c)]) })) });
          aciklama = `<b>${l.length} şirket</b> (Tümü dahil) · ${aylar.length} ay`;
        } else if (D.t === 'konu') {
          const l = sutunlar().map((c) => { const it = konuSirketleri(c).map((s) => ({ s, c })); return { c, it, ps: aylar.map((a) => say(a, it)) }; }).filter((x) => x.it.length).map((x) => Object.assign(x, { o: ort(x.ps), cu: x.ps[0] }));
          const bek = (x) => x.it.filter((y) => durum(ham(ay, y.s, y.c)) !== 'ok').map((y) => sirketAd(y.s));
          html = `<h4 class="pn-olay">Kutucuklar<small>her kutucuğun şirketlerde tamamlanması · bekleyenler ${u.esc(u.ayAd(ay))} için</small></h4>` + KD.tabloHtml(`<th class="sol">Kutucuk</th><th class="sol">Kimin için</th><th>Termin</th><th>Bu ay</th>${aylar.length > 1 ? '<th>Ortalama</th>' : ''}<th class="sol">Bekleyen</th>`,
            l.map((x) => { const t = termin(ay, x.c), k = kapsam(x.c), b = bek(x); return `<tr><th class="sol">${u.esc(x.c)}</th><td class="sol">${k === 'all' ? 'Tümü (All)' : k === 'sec' ? `${x.it.length} şirket` : 'her şirket'}</td><td>${t ? terminYaz(t) : '–'}</td>${hucre(x.cu).replace('</td>', ` <small>${x.cu.dolu}/${x.cu.toplam}</small></td>`)}${aylar.length > 1 ? hucre(x.o) : ''}<td class="sol ks-bek">${b.length ? u.esc(b.join(', ')) : '✔'}</td></tr>`; }).join(''), 'ks-an-t');
          bolumler.push({ baslik: 'Kutucuklar', kolonlar: [{ ad: 'Kutucuk', sol: true }, { ad: 'Kimin için', sol: true }, { ad: 'Termin' }, { ad: 'Bu ay' }].concat(aylar.length > 1 ? [{ ad: 'Ortalama' }] : []).concat([{ ad: 'Bekleyen', sol: true }]),
            satirlar: l.map((x) => { const t = termin(ay, x.c), k = kapsam(x.c); return { h: [x.c, k === 'all' ? 'Tümü (All)' : k === 'sec' ? `${x.it.length} şirket` : 'her şirket', t ? terminYaz(t) : '–', `${yzYaz(x.cu)} (${x.cu.dolu}/${x.cu.toplam})`].concat(aylar.length > 1 ? [yzYaz(x.o)] : []).concat([bek(x).join(', ') || '✔']) }; }) });
          aciklama = `<b>${l.length} kutucuk</b> · ${aylar.length} ay`;
        } else {
          const l = sonAylarT(ay, Math.max(+D.n, 2)).map((a) => ({ a, p: say(a, kalemler()) }));
          html = `<h4 class="pn-olay">Aylık trend<small>bütün kutucuklar · geciken: termini geçen ve tamamlanmayan</small></h4>` + KD.tabloHtml('<th class="sol">Ay</th><th>Kutucuk</th><th>Tamam</th><th>Devam</th><th>Geciken</th><th>Tamamlanma</th><th>Önceki aya göre</th>',
            l.slice().reverse().map((x, i, r) => `<tr class="${x.a === ay ? 'secili' : ''}"><th class="sol">${u.esc(u.ayAd(x.a))}</th><td>${x.p.toplam}</td><td>${x.p.dolu}</td><td>${x.p.devam || '–'}</td><td class="${x.p.gec ? 'artis' : ''}">${x.p.gec || '–'}</td>${hucre(x.p).replace('</td>', `${cubuk(x.p.oran)}</td>`)}${dg(x.p, r[i + 1] && r[i + 1].p)}</tr>`).join(''), 'ks-an-t');
          bolumler.push({ baslik: 'Aylık trend', kolonlar: [{ ad: 'Ay', sol: true }, { ad: 'Kutucuk' }, { ad: 'Tamam' }, { ad: 'Devam' }, { ad: 'Geciken' }, { ad: 'Tamamlanma' }],
            satirlar: l.slice().reverse().map((x) => ({ tip: x.a === ay ? 'vurgu' : '', h: [u.ayAd(x.a), String(x.p.toplam), String(x.p.dolu), String(x.p.devam || '–'), String(x.p.gec || '–'), yzYaz(x.p)] })) });
          aciklama = `<b>${l.length} ay</b> · ${u.esc(u.ayAd(ay))} vurgulu`;
        }
        return {
          gruplar, aciklama, icerik: `<div class="ks-analiz">${html}</div>`,
          not: 'Tamamlanma = ✔ işaretli kutucuk / toplam kutucuk (◐ devam ediyor tamamlanmış sayılmaz). Sorumlu: kutucuğun kendi sorumlusu, yoksa şirketin sorumlusu. Kutucuk ve sorumlu tanımları bugünkü hâliyle geçmiş aylara da uygulanır.',
          model: () => ({ ust: GT.ozet.baslik(), baslik: `Kapanış raporu · ${{ kisi: 'Kişi performansı', sirket: 'Şirketler', konu: 'Kutucuklar', trend: 'Aylık trend' }[D.t]}`, alt: `${u.ayAd(ay)} · ${aylar.length > 1 ? `son ${aylar.length} ay` : 'bu ay'}`, bolumler, dosya: `kapanis-rapor-${D.t}-${ay}` }),
        };
      },
    });
  }

  // ---------- Takip kutuları: Tümü (All) ve şirketler ----------
  function kutucukSatir(ay, s, c, dk) {
    const d = durum(ham(ay, s, c)), t = termin(ay, c), n = notAl(ay, s, c), i = sutunlar().indexOf(c);
    const gec = t && t < bugun() && d !== 'ok';
    const kisi = sorumlu(s, c), sk = s === TUM ? '' : ((atama()[s] || {})[TUM] || eskiSorumlu(s) || '');
    return `<li class="dr-${d || 'bos'}${gec ? ' gecikti' : ''}"><label><input type="checkbox" data-ks-k="${i}" data-s="${u.esc(s)}"${d === 'ok' ? ' checked' : ''}${d === 'devam' ? ' data-devam="1"' : ''}${GT.app.anaKilitli() ? GT.app.girisOz() : dk ? ' aria-disabled="true"' : ''}><span class="ad">${u.esc(c)}${n ? `<small class="not">📝 ${u.esc(n)}</small>` : ''}</span></label>
      <span class="ks-k-sag">${t ? `<small class="ter${gec ? ' gec' : ''}" title="${gec ? 'Termin geçti' : 'Termin'}">${terminYaz(t).split(' · ')[0]}</small>` : ''}${kisi && kisi !== sk ? `<small class="kisi" title="Sorumlu">👤 ${u.esc(kisi)}</small>` : ''}<button type="button" class="ks-ayr" data-ks-ayr="${i}" data-s="${u.esc(s)}" title="Durum (◐ devam ediyor), not, sorumlu" aria-label="${u.esc(sirketAd(s))} · ${u.esc(c)}: ayrıntı">⋯</button></span></li>`;
  }
  /** v30 (kullanıcı istedi): Tümü (All) uzun kutu: Enerya ve Büyük Marmara için ayrı şirket × kutucuk tablosu (matris).
      Üstte kutucuklar konu başlıklarının altında, solda şirketler (kod sırasıyla); yatay ve dikey çizgiler; hücre işaretlenir.
      Kolonlar: genel (All) olmayan ve gruptan en az bir şirkette geçerli kutucuklar, başlıklarına göre yan yana */
  function matrisKolon(ss) {
    const bg = basliklar(sutunlar().filter((c) => kapsam(c) !== 'all' && ss.some((s) => gecerli(s, c))));
    return { bg, sira: bg.flatMap((x) => x.l), ilk: new Set(bg.map((x) => x.l[0])) };
  }
  const grupKalem = (ss, sira) => ss.flatMap((s) => sira.filter((c) => gecerli(s, c)).map((c) => ({ s, c })));
  function matrisHucre(ay, s, c, dk, ilk) {
    const ek = ilk ? ' ilk' : '';
    if (!gecerli(s, c)) return `<td class="ks-m-h yok${ek}" title="${u.esc(s)}: bu kutucuk yok">–</td>`;
    const d = durum(ham(ay, s, c)), t = termin(ay, c), n = notAl(ay, s, c), gec = t && t < bugun() && d !== 'ok', k = sorumlu(s, c);
    const ip = `${s} · ${c}: ${durumAd(d)}${t ? ` · termin ${terminYaz(t)}${gec ? ' (geçti)' : ''}` : ''}${k ? ` · 👤 ${k}` : ''}${n ? ` · 📝 ${n}` : ''}`;
    return `<td class="ks-m-h dr-${d || 'bos'}${gec ? ' gecikti' : ''}${ek}"><label title="${u.esc(ip)}"><input type="checkbox" data-ks-k="${sutunlar().indexOf(c)}" data-s="${u.esc(s)}"${d === 'ok' ? ' checked' : ''}${d === 'devam' ? ' data-devam="1"' : ''}${GT.app.anaKilitli() ? GT.app.girisOz() : dk ? ' aria-disabled="true"' : ''} aria-label="${u.esc(ip)}">${n ? '<i class="ks-m-not" aria-hidden="true"></i>' : ''}</label></td>`;
  }
  function matrisHtml(ay, g, dk) {
    const ss = g.l.map((x) => x.ad), { bg, sira, ilk } = matrisKolon(ss), p = say(ay, grupKalem(ss, sira));
    const tm = p.toplam && p.dolu === p.toplam ? ' tamam' : '';
    const bas = `<div class="ks-m-gbas"><h4><span class="ad">${u.esc(g.ad)}</span><small>${ss.length} şirket · ${p.dolu}/${p.toplam} kutucuk tamamlandı${p.devam ? ` · ${p.devam} devam` : ''}${p.gec ? ` · <em>${p.gec} gecikti</em>` : ''}</small></h4>${cubuk(p.oran)}<span class="ks-rozet${tm}">${yzYaz(p)}</span><span class="ks-m-pay" data-ks-pay-grup="${u.esc(g.ad)}"></span></div>`;
    if (!sira.length) return `<section class="ks-m-grup">${bas}<p class="ks-ipucu">Bu şirketler için kutucuk yok.</p></section>`;
    const iki = bg.some((x) => x.b), rs = iki ? ' rowspan="2"' : '';
    const kb = (c) => { const t = termin(ay, c); return `${u.esc(c)}${t ? `<small title="Termin">${u.esc(terminYaz(t).split(' · ')[0])}</small>` : ''}`; };
    let h1 = `<th class="ks-m-ad" scope="col"${rs}>Şirket<small>kod</small></th>`, h2 = '';
    for (const x of bg) {
      if (x.b) {
        h1 += `<th class="ks-m-bas ilk" scope="colgroup" colspan="${x.l.length}">${u.esc(x.b)}<small>${x.l.length}/${BAS_MAX}</small></th>`;
        h2 += x.l.map((c, i) => `<th class="ks-m-k${i ? '' : ' ilk'}" scope="col">${kb(c)}</th>`).join('');
      } else h1 += `<th class="ks-m-k tek ilk" scope="col"${rs}>${kb(x.l[0])}</th>`;
    }
    h1 += `<th class="ks-m-yz ilk" scope="col"${rs}>Tamam</th>`;
    const govde = g.l.map((so) => {
      const s = so.ad, x = say(ay, sira.filter((c) => gecerli(s, c)).map((c) => ({ s, c })));
      return `<tr><th class="ks-m-ad" scope="row" style="--renk:${u.sirketRenk(s)}"><button type="button" class="ks-m-sirket" data-ks-ac="${u.esc(s)}" title="${u.esc(s)}: kutucuklar (◐ devam, not, sorumlu)"><span class="ad">${u.esc(s)}</span><small>${u.esc(String(so.sk || ''))}</small></button></th>${sira.map((c) => matrisHucre(ay, s, c, dk, ilk.has(c))).join('')}<td class="ks-m-yz ilk${x.toplam && x.dolu === x.toplam ? ' tamam' : ''}"><b>${yzYaz(x)}</b><small>${x.dolu}/${x.toplam}</small></td></tr>`;
    }).join('');
    const alt = `<tr><th class="ks-m-ad" scope="row">Tamamlanan</th>${sira.map((c) => { const q = say(ay, ss.filter((s) => gecerli(s, c)).map((s) => ({ s, c }))); return `<td class="${ilk.has(c) ? 'ilk' : ''}${q.toplam && q.dolu === q.toplam ? ' tamam' : ''}">${q.dolu}/${q.toplam}</td>`; }).join('')}<td class="ks-m-yz ilk${tm}"><b>${yzYaz(p)}</b></td></tr>`;
    return `<section class="ks-m-grup" data-ks-grup="${u.esc(g.ad)}">${bas}<div class="ks-m-kap"><table class="ks-matris"><thead><tr>${h1}</tr>${iki ? `<tr>${h2}</tr>` : ''}</thead><tbody>${govde}</tbody><tfoot>${alt}</tfoot></table></div></section>`;
  }
  function allKart(ay, dk) {
    const genel = sutunlar().filter((c) => kapsam(c) === 'all'), p = ilerleme(ay);
    return `<div class="kart ks-kart ks-all"><h3>Tümü (All)<small>üstte kutucuklar (konu başlığına göre) · solda şirketler · hücreyi işaretleyin = tamamlandı</small><span class="ks-rozet${p.toplam && p.dolu === p.toplam ? ' tamam' : ''}">${p.toplam ? '%' + Math.round(p.oran * 100) : '–'}</span><span class="ks-all-pay"></span></h3>
      ${sirketGruplari().map((g) => matrisHtml(ay, g, dk)).join('')}
      <div class="ks-m-lej"><span><i class="lj ok"></i>✔ tamamlandı</span><span><i class="lj devam"></i>◐ devam ediyor</span><span><i class="lj gec"></i>termin geçti</span><span><i class="lj not"></i>not var</span><span>– bu şirkette yok</span><span>şirket adına tıklayınca kutucuk penceresi (◐ devam, not, sorumlu)</span></div>
      <h4 class="ks-h4">Genel kutucuklar<small>${genel.length ? `${say(ay, genel.map((c) => ({ s: TUM, c }))).dolu}/${genel.length}` : 'yok'}</small></h4>
      ${genel.length ? `<ul class="ks-kutucuklar ks-genel">${genel.map((c) => kutucukSatir(ay, TUM, c, dk)).join('')}</ul>` : '<p class="ks-ipucu">Genel kutucuk yok. "Yeni kutucuk" adımlarında <b>All kutusu (genel)</b> seçerek ekleyebilirsiniz.</p>'}</div>`;
  }
  /** v30: küçük şirket kutusu (şirket rengi, kod, tamamlanma yüzdesi); ⠿ ile yer değişir, tıklayınca kutucuk penceresi */
  function sirketKutu(ay, so) {
    const s = so.ad, p = say(ay, sirketKalem(s)), tm = p.toplam && p.dolu === p.toplam;
    return `<div class="ks-st${tm ? ' tamam' : ''}" data-sk="${u.esc(s)}" data-ks-s="${u.esc(s)}" style="--renk:${u.sirketRenk(s)}">
      <div class="ks-st-ust">${GT.kutuDuzen.tasiBtn(s)}<span class="kod">${u.esc(String(so.sk || ''))}</span><span class="ks-st-pay" data-ks-pay="${u.esc(s)}"></span></div>
      <button type="button" class="ks-st-ac" data-ks-ac="${u.esc(s)}" aria-label="${u.esc(s)}: kutucukları aç · ${p.dolu}/${p.toplam} tamamlandı"><b class="ad">${u.esc(s)}</b><span class="yz">${yzYaz(p)}</span>${cubuk(p.oran)}<small>${p.dolu}/${p.toplam} tamam${p.devam ? ` · ${p.devam} devam` : ''}${p.gec ? ` · <em>${p.gec} geç</em>` : ''}</small></button></div>`;
  }
  /** Şirketin kutucuk penceresi: konu başlıklarına göre kutucuklar; işaret, ⋯ ile ◐ devam / not / sorumlu; paylaş */
  async function sirketAc(ay, s) {
    const dk = GT.app.durumKilitli(ay), ic = u.el('<div class="ks-pop"></div>');
    let degisti = false;
    const ciz = () => {
      const l = sirketKalem(s), p = say(ay, l), sk = sirketSorumlusu(s);
      ic.style.setProperty('--renk', u.sirketRenk(s));
      ic.innerHTML = `<div class="ks-pop-ust"><span>👤 ${u.esc(sk || 'sorumlu yok')}</span><span>${p.dolu}/${p.toplam} tamamlandı${p.devam ? ` · ${p.devam} devam` : ''}${p.gec ? ` · <em>${p.gec} gecikti</em>` : ''}</span><b class="ks-rozet${p.toplam && p.dolu === p.toplam ? ' tamam' : ''}">${yzYaz(p)}</b><span class="ks-pop-pay"></span></div>${cubuk(p.oran)}
        ${l.length ? bloklar(l.map((x) => x.c)).map((x) => `<fieldset class="ks-pop-g"><legend>${x.b ? `${u.esc(x.b)}<small>${x.l.length}/${BAS_MAX}</small>` : 'Kutucuklar'}</legend><ul class="ks-kutucuklar">${x.l.map((c) => kutucukSatir(ay, s, c, dk)).join('')}</ul></fieldset>`).join('') : '<p class="ks-ipucu">Bu şirket için kutucuk yok.</p>'}
        <p class="ks-ipucu">İşaretleyin = tamamlandı · ⋯ ile ◐ devam ediyor, not ve sorumlu${GT.app.kilitEk(dk)}</p>`;
      u.$$('input[data-devam]', ic).forEach((c) => { c.indeterminate = true; });
      ic.querySelector('.ks-pop-pay').appendChild(payIkon(() => sirketModel(ay, s), s));
    };
    ciz();
    ic.addEventListener('change', (e) => {
      const el = e.target;
      if (!el.matches('input[data-ks-k]')) return;
      if (durumYaz(ay, s, sutunlar()[+el.dataset.ksK], el.checked ? 'ok' : '')) { GT.store.donemDegisti(ay); degisti = true; }
      ciz();
      const n = ic.querySelector(`input[data-ks-k="${el.dataset.ksK}"]`); if (n) n.focus();
    });
    ic.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-ks-ayr]');
      if (!b) return;
      if (await hucreDuzenle(ay, s, sutunlar()[+b.dataset.ksAyr])) { degisti = true; ciz(); const n = ic.querySelector(`[data-ks-ayr="${b.dataset.ksAyr}"]`); if (n) n.focus(); }
    });
    await u.modal({ baslik: `${s} · ${u.ayAd(ay)} kapanışı`, icerik: ic, butonlar: [] });
    if (degisti) GT.app.ciz();
  }

  // ---------- Paylaşım modelleri ----------
  const KS_NOT = '✔ tamamlandı · ◐ devam ediyor · ○ boş · – bu şirkette yok';
  function sirketModel(ay, s) {
    const l = sirketKalem(s), p = say(ay, l), sk = sirketSorumlusu(s);
    const kol = [{ ad: 'Kutucuk', sol: true }, { ad: 'Sorumlu', sol: true }, { ad: 'Termin' }, { ad: 'Durum' }, { ad: 'Not', sol: true }];
    return {
      ust: GT.ozet.baslik(), baslik: `Kapanış takip · ${s}`, alt: `${u.ayAd(ay)} · ${p.dolu}/${p.toplam} kutucuk tamamlandı · ${yzYaz(p)}${sk ? ` · sorumlu: ${sk}` : ''}`,
      bolumler: bloklar(l.map((x) => x.c)).map((x) => ({ baslik: x.b ? `${x.b} (${x.l.length}/${BAS_MAX})` : 'Kutucuklar', kolonlar: kol,
        satirlar: x.l.map((c) => { const d = durum(ham(ay, s, c)), t = termin(ay, c); return { h: [c, sorumlu(s, c) || '–', t ? terminYaz(t) : '–', `${isaret(d)} ${durumAd(d)}`, notAl(ay, s, c)] }; }) })),
      dosya: `kapanis-${s}-${ay}`,
    };
  }
  /** Grubun matrisi paylaşım bölümü olarak: üstte konu başlığı satırı, şirket satırları, altta tamamlanan */
  function matrisBolum(ay, g) {
    const ss = g.l.map((x) => x.ad), { bg, sira } = matrisKolon(ss), p = say(ay, grupKalem(ss, sira)), satirlar = [];
    if (bg.some((x) => x.b)) satirlar.push({ tip: 'grup', h: ['Konu başlığı'].concat(bg.flatMap((x) => x.l.map((c, i) => (i ? '' : x.b)))).concat(['']) });
    g.l.forEach((so) => {
      const s = so.ad, x = say(ay, sira.filter((c) => gecerli(s, c)).map((c) => ({ s, c })));
      satirlar.push({ h: [{ y: `${s} · ${so.sk}`, nokta: u.sirketRenk(s) }].concat(sira.map((c) => (gecerli(s, c) ? isaret(durum(ham(ay, s, c))) : '–'))).concat([yzYaz(x)]) });
    });
    satirlar.push({ tip: 'toplam', h: ['Tamamlanan'].concat(sira.map((c) => { const q = say(ay, ss.filter((s) => gecerli(s, c)).map((s) => ({ s, c }))); return `${q.dolu}/${q.toplam}`; })).concat([yzYaz(p)]) });
    return { baslik: `${g.ad} · ${ss.length} şirket · ${p.dolu}/${p.toplam} tamamlandı`, kolonlar: [{ ad: 'Şirket · kod', sol: true }].concat(sira.map((c) => ({ ad: c }))).concat([{ ad: 'Tamam' }]), satirlar };
  }
  function genelBolum(ay) {
    const genel = sutunlar().filter((c) => kapsam(c) === 'all');
    return genel.length ? [{ baslik: 'Genel kutucuklar (All)', kolonlar: [{ ad: 'Kutucuk', sol: true }, { ad: 'Sorumlu', sol: true }, { ad: 'Termin' }, { ad: 'Durum' }, { ad: 'Not', sol: true }],
      satirlar: genel.map((c) => { const d = durum(ham(ay, TUM, c)), t = termin(ay, c); return { h: [c, sorumlu(TUM, c) || '–', t ? terminYaz(t) : '–', `${isaret(d)} ${durumAd(d)}`, notAl(ay, TUM, c)] }; }) }] : [];
  }
  function grupModel(ay, g) {
    const ss = g.l.map((x) => x.ad), p = say(ay, grupKalem(ss, matrisKolon(ss).sira));
    return { ust: GT.ozet.baslik(), baslik: `Kapanış takip · ${g.ad}`, alt: `${u.ayAd(ay)} · ${p.dolu}/${p.toplam} kutucuk tamamlandı · ${yzYaz(p)}`, bolumler: [matrisBolum(ay, g)], not: KS_NOT, dosya: `kapanis-${g.ad}-${ay}` };
  }
  function allModel(ay) {
    const p = ilerleme(ay);
    return { ust: GT.ozet.baslik(), baslik: `Kapanış takip · Tümü (All)`, alt: `${u.ayAd(ay)} · ${p.dolu}/${p.toplam} kutucuk tamamlandı · %${Math.round(p.oran * 100)}`, bolumler: sirketGruplari().map((g) => matrisBolum(ay, g)).concat(genelBolum(ay)), not: KS_NOT, dosya: `kapanis-all-${ay}` };
  }
  function sayfaModel(ay) {
    const p = ilerleme(ay);
    return {
      ust: GT.ozet.baslik(), baslik: `Kapanış takip · ${u.ayAd(ay)}`, alt: `${p.dolu}/${p.toplam} kutucuk tamamlandı · %${Math.round(p.oran * 100)}${p.devam ? ` · ${p.devam} devam ediyor` : ''}`,
      bolumler: [
        { baslik: 'Şirketler', kolonlar: [{ ad: 'Şirket', sol: true }, { ad: 'Kod' }, { ad: 'Sorumlu', sol: true }, { ad: 'Tamam' }, { ad: 'Geciken' }, { ad: 'Tamamlanma' }],
          satirlar: [{ ad: TUM, sk: '' }].concat(kodluSirketler()).map((so) => ({ so, x: say(ay, sirketKalem(so.ad)) })).filter((r) => r.x.toplam).map((r) => ({ h: [r.so.ad === TUM ? 'Tümü (All)' : { y: r.so.ad, nokta: u.sirketRenk(r.so.ad) }, String(r.so.sk || ''), sirketSorumlusu(r.so.ad) || '–', `${r.x.dolu}/${r.x.toplam}`, String(r.x.gec || '–'), yzYaz(r.x)] })).concat([{ tip: 'toplam', h: ['Toplam', '', '', `${p.dolu}/${p.toplam}`, '', `%${Math.round(p.oran * 100)}`] }]) },
      ].concat(sirketGruplari().map((g) => matrisBolum(ay, g))).concat(genelBolum(ay)),
      not: KS_NOT,
      dosya: `kapanis-takip-${ay}`,
    };
  }

  GT.sayfalar.takip = {
    ayBagli: true,
    ciz(kap, ay) {
      const app = GT.app, p = ilerleme(ay), dk = app.durumKilitli(ay);
      const bas = app.baslik(kap, 'Kapanış Takip', `${u.ayAd(ay)} kapanışı · kapanış ayı ${u.ayAd(kapanisAyi(ay))} · ${p.dolu}/${p.toplam} kutucuk tamamlandı · %${Math.round(p.oran * 100)}`, [
        { yazi: '▦ Ayrıntılı tablo · tanımlar', ipucu: 'Şirket × kutucuk tablosu, kişi ve takvim görünümleri; kutucuk, kişi ve sorumlu tanımları', tik: () => ac(ay) },
        { yazi: '⬇ Excel', tik: () => excel(ay) },
      ]);
      bas.querySelector('.araclar').appendChild(GT.paylas.buton(() => sayfaModel(ay)));
      const sayfa = u.el(`<div class="ks-sayfa">
        <section class="ks-ust" aria-label="Takvim, şirketler, yeni kutucuk ve rapor">${takvimKart(ay)}${sirketlerKart(ay)}${yeniKart(ay)}${raporKart(ay)}</section>
        <header class="bolum-bas ks-alt-bas"><h2>Takip kutuları</h2><span class="alt">Tümü (All): şirket × kutucuk tablosu · altta şirket kutuları: tıklayınca kutucukları açılır${GT.app.kilitEk(dk)}</span></header>
        <section class="ks-alt" aria-label="Takip kutuları">${allKart(ay, dk)}
          <div class="ks-st-bas"><h3>Şirketler<small>şirket koduna göre · ⠿ tutup sürükleyerek yer değiştirin · tıklayınca kutucuklar</small></h3><button type="button" class="btn kucuk" data-ks="kodSira" title="Şirket kutularını şirket kodu sırasına döndür">↺ Kod sırası</button></div>
          <div class="ks-st-l" aria-label="Şirket kutuları">${kodluSirketler().map((so) => sirketKutu(ay, so)).join('')}</div></section></div>`);
      kap.appendChild(sayfa);
      // v30: şirket kutuları sürüklenerek yer değiştirir (sıra bu cihazda saklanır: gt.panelSira.ks); paylaşım ikonları
      GT.kutuDuzen.siralanabilir(sayfa.querySelector('.ks-st-l'), 'ks');
      sayfa.querySelector('.ks-all-pay').appendChild(payIkon(() => allModel(ay), 'Tümü (All)'));
      const gl = sirketGruplari();
      u.$$('[data-ks-pay-grup]', sayfa).forEach((el) => { const g = gl.find((x) => x.ad === el.dataset.ksPayGrup); if (g) el.appendChild(payIkon(() => grupModel(ay, g), g.ad)); });
      u.$$('[data-ks-pay]', sayfa).forEach((el) => el.appendChild(payIkon(() => sirketModel(ay, el.dataset.ksPay), el.dataset.ksPay)));
      // devam ediyor = yarım işaret
      u.$$('input[data-devam]', sayfa).forEach((c) => { c.indeterminate = true; });
      // ay notları
      const d = GT.S.donem[ay];
      const not = u.el(`<div class="takip-not ks-not"><label>📝 ${u.ayAd(ay)} notları</label><textarea placeholder="Bu ayla ilgili notlar (fatura bekleyenler, açıklamalar…)"${GT.app.girisOz(dk)}>${u.esc((d && d.notlar) || '')}</textarea></div>`);
      not.querySelector('textarea').addEventListener('change', (e) => {
        if (!app.kilitKontrol(ay, true)) { e.target.value = (d && d.notlar) || ''; return; }
        const dd = GT.store.donem(ay, true); dd.notlar = e.target.value; GT.store.donemDegisti(ay); u.toast('Not kaydedildi', 'ok');
      });
      kap.appendChild(not);

      const odakla = (sec) => { const el = sayfa.querySelector(sec); if (el) el.focus(); };
      const odaklaYeni = (sec) => { const el = document.querySelector('#icerik ' + sec); if (el) el.focus(); }; // sayfa yeniden çizildikten sonra
      sayfa.addEventListener('change', (e) => {
        const el = e.target;
        // kutucuk işareti: işaretli = tamamlandı, boş = boş (devam ediyor yarım görünür; tıklayınca tamamlandı olur)
        if (el.matches('input[data-ks-k]')) {
          const s = el.dataset.s, c = sutunlar()[+el.dataset.ksK];
          if (!durumYaz(ay, s, c, el.checked ? 'ok' : '')) { app.ciz(); return; }
          GT.store.donemDegisti(ay); app.ciz();
          odaklaYeni(`input[data-ks-k="${el.dataset.ksK}"][data-s="${CSS.escape(s)}"]`);
          return;
        }
        if (el.matches('input[data-ks-sec]')) {
          const v = el.dataset.ksSec, ss = sirketAdlari();
          let sec = secimOku();
          if (v === TUM) sec = el.checked ? [TUM] : [];
          else {
            if (sec.includes(TUM)) sec = ss.slice();
            sec = el.checked ? sec.concat([v]) : sec.filter((x) => x !== v);
            if (ss.every((x) => sec.includes(x))) sec = [TUM];
          }
          secimYaz(sec);
          // yalnız iki kutuyu yenile (yazılan başlık, kutucuk adları vb. kaybolmasın)
          sayfa.querySelector('.ks-sirketler').outerHTML = sirketlerKart(ay);
          const yk = sayfa.querySelector('.ks-yeni');
          yk.outerHTML = yeniKart(ay, yeniOku(yk));
          odakla(`input[data-ks-sec="${CSS.escape(v)}"]`);
          return;
        }
        if (el.matches('input[name="ks-kap"]')) {
          localStorage.setItem(KS_KAP, el.value);
          const k = sayfa.querySelector('.ks-kim');
          const sec = secimOku();
          if (k) k.innerHTML = el.value === 'all' ? 'Tümü (All) kutusunda tek, genel kutucuk' : sec.includes(TUM) ? 'Tüm şirketler (her şirkete ayrı kutucuk)' : sec.length ? u.esc(`${sec.length} şirket: ${sec.join(', ')}`) : '<span class="ks-uyari">önce Şirketler kutusundan seçin</span>';
        }
      });
      // konu başlığı yazılırken: başlıkta kaç kutucuk olduğu, "bir kutucuk daha" düğmesi (en fazla 5)
      sayfa.addEventListener('input', (e) => {
        if (!e.target.matches('[name="ks-bas"]')) return;
        const k = sayfa.querySelector('.ks-yeni'), d = k.querySelector('.ks-bas-durum'), ek = k.querySelector('[data-ks="adEkle"]');
        if (d) d.innerHTML = basDurum(e.target.value);
        if (ek) ek.disabled = u.$$('[name="ks-ad"]', k).length >= basKalan(e.target.value);
      });
      sayfa.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.matches('[name="ks-bas"]')) { e.preventDefault(); const a = sayfa.querySelector('[name="ks-ad"]'); if (a) a.focus(); return; }
        if (e.key === 'Enter' && e.target.matches('[name="ks-ad"], [name="ks-gun"]')) { e.preventDefault(); kutucukOlustur(sayfa.querySelector('.ks-yeni')); return; }
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-ks-kisi]')) { e.preventDefault(); e.target.click(); }
      });
      sayfa.addEventListener('click', async (e) => {
        const ayB = e.target.closest('[data-ks-ay]');
        if (ayB && !ayB.disabled) { if (ayB.dataset.ksAy !== ay) app.ayDegistir(ayB.dataset.ksAy); return; }
        const tv = e.target.closest('[data-ks-tv]');
        if (tv) { localStorage.setItem(KS_TV, tv.dataset.ksTv); sayfa.querySelector('.ks-takvim').outerHTML = takvimKart(ay); odakla(`[data-ks-tv="${tv.dataset.ksTv}"]`); return; }
        const gn = e.target.closest('[data-ks-gun]');
        if (gn) { gunAc(ay, +gn.dataset.ksGun); return; }
        const ks = e.target.closest('[data-ks]');
        if (ks) {
          const a = ks.dataset.ks;
          if (a === 'yilGeri' || a === 'yilIleri') { tvYil += a === 'yilGeri' ? -1 : 1; sayfa.querySelector('.ks-takvim').outerHTML = takvimKart(ay); odakla(`[data-ks="${a}"]`); return; }
          if (a === 'olustur') { kutucukOlustur(sayfa.querySelector('.ks-yeni')); return; }
          if (a === 'adEkle') {
            const k = sayfa.querySelector('.ks-yeni'), v = yeniOku(k);
            if (v.adlar.length >= basKalan(v.bas)) { u.toast(`Bir konu başlığında en fazla ${BAS_MAX} kutucuk olur`, 'uyari'); return; }
            v.adlar.push('');
            k.outerHTML = yeniKart(ay, v);
            const l = u.$$('.ks-yeni [name="ks-ad"]', sayfa); if (l.length) l[l.length - 1].focus();
            return;
          }
          if (a === 'kodSira') {
            let s0 = {};
            try { s0 = JSON.parse(localStorage.getItem('gt.panelSira') || '{}') || {}; } catch (er) { s0 = {}; }
            if (!s0.ks) { u.toast('Şirket kutuları zaten kod sırasında', 'ok'); return; }
            delete s0.ks;
            if (Object.keys(s0).length) localStorage.setItem('gt.panelSira', JSON.stringify(s0)); else localStorage.removeItem('gt.panelSira');
            u.toast('Şirket kutuları kod sırasına döndü', 'ok'); app.ciz(); return;
          }
          if (a === 'kilitle') { GT.S.ana.ayarlar.takipKilit = true; GT.store.anaDegisti(); u.toast('🔒 Kutucuk yapısı kilitlendi', 'ok'); app.ciz(); return; }
          if (a === 'kilitAc') { if (!app.anaKontrol() || !(await app.yetkiIste('Kapanış takip kutucukları ve tanımları değişikliğe açılsın mı'))) return; GT.S.ana.ayarlar.takipKilit = false; GT.store.anaDegisti(); u.toast('🔓 Kutucuk yapısı düzenlemeye açıldı', 'ok'); app.ciz(); return; }
        }
        const an = e.target.closest('[data-ks-analiz]');
        if (an) { analizAc(ay, an.dataset.ksAnaliz); return; }
        const ki = e.target.closest('tr[data-ks-kisi]');
        if (ki) { analizAc(ay, 'kisi', ki.dataset.ksKisi); return; }
        const acB = e.target.closest('[data-ks-ac]');
        if (acB) { sirketAc(ay, acB.dataset.ksAc); return; }
        const ayr = e.target.closest('[data-ks-ayr]');
        if (ayr) { if (await hucreDuzenle(ay, ayr.dataset.s, sutunlar()[+ayr.dataset.ksAyr])) { app.ciz(); odaklaYeni(`[data-ks-ayr="${ayr.dataset.ksAyr}"][data-s="${CSS.escape(ayr.dataset.s)}"]`); } }
      });
    },
  };

  GT.takip = { ac, ilerleme, durum: (ay, s, c) => durum(ham(ay, s, c)), sorumlu, termin, kalemler };
})();
