/* Gaz Takip Programı - Excel benzeri düzenlenebilir tablo
   - Ok tuşları / Enter / Tab ile gezinme
   - Excel'den kopyalanan blok (Ctrl+V) seçili hücreden itibaren yapıştırılır (toplu giriş)
   - Fareyle hücre aralığı seçip Ctrl+C ile Excel'e kopyalama; her tabloda "Kopyala" düğmesi
   - Kilitli ayda tüm giriş hücreleri pasif (gri, kilit simgeli) görünür
   - Alt toplam satırı, sabit ilk sütun, şirket renk bantları, mobil uyumlu sayı klavyesi */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  const u = GT.u;

  /**
   * opts.sutunlar: [{ k, b, tip:'num'|'text'|'sel'|'renk'|'ro'|'roText'|'btn', d, w, duzen(row)->bool, sec:[...], top:bool, sinif, ipucu(row), renk,
   *   yazAyni(row)->bool: true ise kullanıcı hücreye yazdığında değer aynı olsa da kaydedilir (örn. devralınan fiyatı bu aya onaylamak),
   *   kapali: true ise sütun kilitli (giriş yok, soluk), kapaliTik(sutun): verilirse başlıktaki "🔓 Açık" / "🔒 Kilitli" düğmesidir (sütunu kilitler / açar; v36: düğme durumu gösterir) }]
   * opts.satirlar: dizi
   * opts.al(row, sutun) -> değer ; opts.yaz(row, sutun, değer)
   * opts.degisti(degisenler) -> toplu değişiklikten sonra (bir kez)
   * opts.satirSinif(row), opts.satirRenk(row) -> renk, opts.altToplam (bool | fn(sutun) -> değer), opts.bos (veri yok mesajı)
   * opts.kilitli: true ise (varsayılan: sayfa kilitli ayda) hiçbir hücre düzenlenmez
   */
  function ciz(kap, opts) {
    const sut = opts.sutunlar;
    const satirlar = opts.satirlar;
    // v37 (kullanıcı istedi): telefonda yalnız görüntüleme — giriş kutusu, kilit düğmesi ve satır düğmeleri yok, rakamlar düz yazı
    const salt = !!(GT.app && GT.app.salt);
    const ana = !!(GT.app && GT.app.anaKilitli && GT.app.anaKilitli()); // v60: sağ üstteki ana kilit kapalıysa hiçbir tabloda giriş yok
    const kilit = !salt && (ana || (opts.kilitli !== undefined ? !!opts.kilitli : !!(GT.app && GT.app.kilit)));
    const al = opts.al || ((r, s) => r[s.k]);
    const girisTip = (s) => s.tip === 'num' || s.tip === 'text' || s.tip === 'sel' || s.tip === 'renk';
    const giris = (r, s) => girisTip(s) && (!s.duzen || s.duzen(r));
    // v34: sütun kilidi (s.kapali) — örn. Botaş'ta verisi girilen şirketin sütunu değişmesin diye kilitlenir
    // v76 (kullanıcı istedi: "içerde data varsa değiştirilemeyecek"): dolu hücre kilitlidir; yalnız boş olan yazılır. Bu girişte doldurulan
    // hücre sayfadan çıkana kadar düzeltilebilir. s.serbest: işaret / durum sütunu; s.dolu(r): değer bu kayda mı ait (önceki aydan gelen boş sayılır)
    const app = GT.app || {}, dk = !salt && !kilit && !!app.duzeltAcik;
    const F = GT.fark, sKod = (r) => F.anahtar(r) || F.anahtar(r.rec) || F.anahtar(r.t) || r.k || al(r, sut[0]);
    const hKod = (r, s) => [app.sayfa, app.ay, sKod(r), s.k || s.b, s.sirket || ''].join('|');
    const izinli = (r) => (opts.duzeltme ? opts.duzeltme(r) : app.duzeltAcik(opts.tanim ? 'ana' : app.ay)); // "Düzeltme aç" ile açılan ay / tanımlar
    const doluKilit = (r, s) => dk && !s.serbest && (s.dolu ? s.dolu(r) : app.doluMu(al(r, s))) && !izinli(r) && !app.yeniHucre.has(hKod(r, s)) && !app.yeniSatir(r) && !(r.rec && app.yeniSatir(r.rec));
    const duzenlenir = (r, s) => !salt && !kilit && !s.kapali && giris(r, s) && !doluKilit(r, s);
    if (dk && opts.yaz) { const y0 = opts.yaz; opts = Object.assign({}, opts, { yaz: (r, s, v) => { app.yeniHucre.add(hKod(r, s)); return y0(r, s, v); } }); }
    // v37: TL sütunları (s.tl) telefonda milyon TL yazılır; kopyalamada tam tutar (data-v) kullanılır
    //      opts.satirTl(r): o satırın bütün rakamları TL ise (örn. sütunları Sm3 olan tablonun alt "Matrah TL" satırı)
    const yazi = (s, v, r) => ((s.tl || (r && opts.satirTl && opts.satirTl(r))) && u.tel() ? u.fmtMn(v) : u.fmt(v, s.d === undefined ? 2 : s.d));
    const tablo = document.createElement('table');
    tablo.className = 'grid' + (opts.sinif ? ' ' + opts.sinif : '') + (kilit ? ' kilitli-tablo' : '') + (salt ? ' salt-tablo' : '');
    let h = '<thead><tr>';
    sut.forEach((s, ci) => {
      const renk = s.renk ? ` renkli" style="--renk:${s.renk};${s.w ? 'min-width:' + s.w + 'px' : ''}` : `" style="${s.w ? 'min-width:' + s.w + 'px' : ''}`;
      let isaret = '';
      if (girisTip(s) && !salt) {
        if (kilit) isaret = '<span class="sut-ik" title="Kilitli">🔒</span>';
        else if (s.kapaliTik) isaret = `<button type="button" class="sut-kilit${s.kapali ? ' kapali' : ''}" data-ci="${ci}" aria-pressed="${!!s.kapali}" title="${s.kapali ? `${u.esc(s.b)}: kilitli, giriş yapılamaz. Açmak için tıklayın` : `${u.esc(s.b)}: giriş yapılabilir. Değişmesin diye kilitlemek için tıklayın`}" aria-label="${u.esc(s.b)} ${s.kapali ? 'kilitli, açmak için tıklayın' : 'açık, kilitlemek için tıklayın'}">${s.kapali ? '<span aria-hidden="true">🔒</span>Kilitli' : '<span aria-hidden="true">🔓</span>Açık'}</button>`;
        else isaret = s.kapali ? '<span class="sut-ik" title="Kilitli">🔒</span>' : '<span class="sut-ik" title="Giriş yapılabilir">✎</span>';
      }
      h += `<th class="${ci === 0 && opts.sabitSol !== false ? 'sabit' : ''} ${s.tip === 'num' || s.tip === 'ro' ? 'sag' : ''} ${s.ayrac ? 'ayrac' : ''}${s.thSinif ? ' ' + s.thSinif : ''}${s.kapali && !kilit ? ' sut-kapali' : ''}${renk}" title="${u.esc(s.aciklama || '')}">${u.esc(s.tl ? u.tlBaslik(s.b) : s.b)}${isaret}</th>`;
    });
    h += '</tr></thead><tbody></tbody>';
    if (opts.altToplam) h += '<tfoot><tr></tr></tfoot>';
    tablo.innerHTML = h;
    const tbody = tablo.tBodies[0];
    const hucreler = []; // [ri][ci] -> td
    satirlar.forEach((r, ri) => {
      const tr = document.createElement('tr');
      if (opts.satirSinif) { const c = opts.satirSinif(r); if (c) tr.className = c; }
      if (opts.satirRenk) { const c = opts.satirRenk(r); if (c) { tr.style.setProperty('--renk', c); tr.classList.add('renk-satir'); } }
      hucreler[ri] = [];
      sut.forEach((s, ci) => {
        const td = document.createElement('td');
        if (ci === 0 && opts.sabitSol !== false) td.classList.add('sabit');
        if (s.renk) { td.classList.add('renkli'); td.style.setProperty('--renk', s.renk); }
        if (s.ayrac) td.classList.add('ayrac');
        if (s.sinif) td.classList.add(...String(typeof s.sinif === 'function' ? s.sinif(r) || '' : s.sinif).split(' ').filter(Boolean));
        if (duzenlenir(r, s)) {
          let inp;
          if (s.tip === 'sel') {
            inp = document.createElement('select');
            inp.innerHTML = u.secenekler(typeof s.sec === 'function' ? s.sec(r) : s.sec || [], al(r, s), '');
          } else if (s.tip === 'renk') {
            inp = document.createElement('input');
            inp.type = 'color';
          } else {
            inp = document.createElement('input');
            inp.type = 'text';
            inp.autocomplete = 'off';
            if (s.tip === 'num') { inp.inputMode = 'decimal'; inp.classList.add('sag'); }
          }
          inp.className += ' gi';
          inp.dataset.r = ri; inp.dataset.c = ci;
          td.appendChild(inp);
          td.classList.add('duzen');
        } else if (s.tip === 'btn' && salt) {
          // telefonda (yalnız görüntüleme) satır düğmeleri (sil, ekle…) yok
        } else if (s.tip === 'btn' && dk && s.yazar !== false && (opts.tanim || opts.duzeltme) && !izinli(r) && !app.yeniSatir(r) && !(r.rec && app.yeniSatir(r.rec))) {
          // v76: dolu kaydın düzenle / sil düğmesi yalnız düzeltme açıkken görünür
        } else if (s.tip === 'btn') {
          const b = document.createElement('button');
          b.className = 'ikon-btn'; b.type = 'button'; b.textContent = s.yazi || '…'; b.title = s.aciklama || '';
          if (ana) GT.app.girisBagla(b);
          else if (kilit && s.yazar !== false) { b.disabled = true; b.title = 'Kilitli'; }
          b.onclick = () => s.tik(r, ri);
          td.appendChild(b);
        } else {
          if (s.tip === 'num' || s.tip === 'ro') td.classList.add('sag');
          if (!salt && giris(r, s)) { td.classList.add('kilitli'); if (!kilit && !s.kapali) { td.classList.add('dolu-kilit'); td.title = 'Dolu veri kilitli. Yanlışsa üstteki “Düzeltme aç” düğmesini kullanın.'; } }
          else if (girisTip(s) || s.tip === 'ro' || s.tip === 'roText') td.classList.add('hes');
        }
        tr.appendChild(td);
        hucreler[ri][ci] = td;
      });
      tbody.appendChild(tr);
    });
    if (!satirlar.length) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="${sut.length}" class="bos">${u.esc(opts.bos || 'Kayıt yok')}</td>`;
      tbody.appendChild(tr);
    }

    function goster(ri, ci) {
      const r = satirlar[ri], s = sut[ci], td = hucreler[ri][ci];
      if (s.tip === 'btn') return;
      const v = al(r, s);
      const inp = td.firstElementChild && td.firstElementChild.classList.contains('gi') ? td.firstElementChild : null;
      if (s.tip === 'renk') {
        if (inp) inp.value = v || '#888888';
        else td.innerHTML = v ? `<span class="renk-kare" style="background:${u.esc(v)}"></span>` : '';
        return;
      }
      const metin = s.fmt ? s.fmt(v, r) : (s.tip === 'num' || s.tip === 'ro') ? yazi(s, v, r) : v === null || v === undefined ? '' : String(v);
      if (inp) {
        if (document.activeElement !== inp) {
          if (inp.tagName === 'SELECT') inp.value = v || ''; else inp.value = metin;
        }
      } else {
        td.textContent = metin;
        const ek = s.altAd ? s.altAd(r) : ''; // v43: aynı satırda küçük ek ad (örn. Botaş faturasındaki satır adı)
        if (ek) td.append(' ', u.el(`<small class="gr-alt">· ${u.esc(ek)}</small>`));
      }
      if (s.tip === 'num' || s.tip === 'ro') { td.classList.toggle('neg', typeof v === 'number' && v < -0.0049); }
      if (typeof v === 'number') td.dataset.v = v; else delete td.dataset.v;
      if (s.ipucu) td.title = s.ipucu(r) || '';
      if (s.isaret) td.classList.toggle('isaretli', !!s.isaret(r));
    }
    function altYaz() {
      if (!opts.altToplam) return;
      const tr = tablo.tFoot.rows[0];
      tr.innerHTML = '';
      sut.forEach((s, ci) => {
        const td = document.createElement('td');
        if (ci === 0 && opts.sabitSol !== false) td.classList.add('sabit');
        if (s.ayrac) td.classList.add('ayrac');
        if (ci === 0) td.textContent = opts.altYazi || 'Toplam';
        else if (typeof opts.altToplam === 'function') { const v = opts.altToplam(s); if (v !== undefined && v !== null) { td.textContent = typeof v === 'number' ? yazi(s, v) : v; td.classList.add('sag'); if (typeof v === 'number') { td.dataset.v = v; if (v < 0) td.classList.add('neg'); } } }
        else if (s.top) { const v = u.sum(satirlar, (r) => (opts.toplamaDahil && !opts.toplamaDahil(r) ? 0 : al(r, s))); td.textContent = yazi(s, v); td.dataset.v = v; td.classList.add('sag'); if (v < 0) td.classList.add('neg'); }
        tr.appendChild(td);
      });
    }
    function yenile() {
      satirlar.forEach((r, ri) => sut.forEach((s, ci) => goster(ri, ci)));
      altYaz();
    }

    function deger(s, metin) {
      if (s.tip === 'num') {
        const v = u.parseNum(metin);
        if (v === null) return { v: null };
        if (Number.isNaN(v)) return { hata: true };
        return { v };
      }
      return { v: String(metin).trim() };
    }
    function yazHucre(ri, ci, metin) {
      const r = satirlar[ri], s = sut[ci];
      if (!r || !s || !duzenlenir(r, s)) return false;
      const d = deger(s, metin);
      if (d.hata) { hucreler[ri][ci].classList.add('hatali'); return false; }
      hucreler[ri][ci].classList.remove('hatali');
      opts.yaz(r, s, d.v);
      return true;
    }
    function bitti(sayi) { if (sayi && opts.degisti) opts.degisti(); yenile(); }

    // --- olaylar ---
    tablo.addEventListener('focusin', (e) => {
      const inp = e.target;
      if (!inp.classList || !inp.classList.contains('gi') || inp.tagName === 'SELECT' || inp.type === 'color') return;
      const r = satirlar[+inp.dataset.r], s = sut[+inp.dataset.c];
      const v = al(r, s);
      delete inp.dataset.yazildi;
      if (s.tip === 'num') inp.value = typeof v === 'number' ? String(v).replace('.', ',') : '';
      inp.select();
      tablo.querySelectorAll('tr.aktif').forEach((x) => x.classList.remove('aktif'));
      inp.closest('tr').classList.add('aktif');
    });
    let yoksay = false; // yapıştırma sonrası odak kaybında eski metni geri yazma
    tablo.addEventListener('focusout', (e) => {
      const inp = e.target;
      if (yoksay || !inp.classList || !inp.classList.contains('gi')) return;
      const ri = +inp.dataset.r, ci = +inp.dataset.c;
      if (inp.tagName === 'SELECT' || inp.type === 'color') return;
      const r = satirlar[ri], s = sut[ci];
      const eski = al(r, s);
      const d = deger(s, inp.value);
      if (d.hata) { hucreler[ri][ci].classList.add('hatali'); u.toast('Geçersiz sayı: ' + inp.value, 'hata'); return; }
      const ayni = s.tip === 'num' ? (eski === null || eski === undefined ? d.v === null : d.v !== null && Math.abs(eski - d.v) < 1e-12) : String(eski || '') === String(d.v || '') || (s.fmt && String(s.fmt(eski, r)) === String(d.v || ''));
      // v31: yalnız tıklayıp geçmek değil, kullanıcı yazdıysa aynı değer de kaydedilir (yazAyni açık sütunlarda)
      const zorla = !!(s.yazAyni && inp.dataset.yazildi && d.v !== null && s.yazAyni(r));
      delete inp.dataset.yazildi;
      if (!ayni || zorla) { yazHucre(ri, ci, inp.value); bitti(1); } else goster(ri, ci);
    });
    tablo.addEventListener('input', (e) => { if (e.target.classList && e.target.classList.contains('gi')) e.target.dataset.yazildi = '1'; });
    tablo.addEventListener('change', (e) => {
      const inp = e.target;
      if (!inp.classList.contains('gi') || !(inp.tagName === 'SELECT' || inp.type === 'color')) return;
      if (yazHucre(+inp.dataset.r, +inp.dataset.c, inp.value)) bitti(1);
    });
    function odakla(ri, ci, yon) {
      // yon: 'asagi'|'yukari'|'sag'|'sol'
      let r = ri, c = ci;
      for (let i = 0; i < 500; i++) {
        if (yon === 'asagi') r++; else if (yon === 'yukari') r--; else if (yon === 'sag') c++; else c--;
        if (r < 0 || r >= satirlar.length || c < 0 || c >= sut.length) return;
        const td = hucreler[r][c];
        const inp = td && td.querySelector('.gi');
        if (inp) { inp.focus(); return; }
      }
    }
    tablo.addEventListener('keydown', (e) => {
      const inp = e.target;
      if (!inp.classList || !inp.classList.contains('gi')) return;
      const ri = +inp.dataset.r, ci = +inp.dataset.c;
      const sel = inp.tagName === 'SELECT' || inp.type === 'color';
      if (e.key === 'Enter') { e.preventDefault(); odakla(ri, ci, e.shiftKey ? 'yukari' : 'asagi'); }
      else if (e.key === 'ArrowDown' && !sel) { e.preventDefault(); odakla(ri, ci, 'asagi'); }
      else if (e.key === 'ArrowUp' && !sel) { e.preventDefault(); odakla(ri, ci, 'yukari'); }
      else if (e.key === 'ArrowRight' && !sel && inp.selectionStart === inp.value.length && inp.selectionEnd === inp.value.length) { e.preventDefault(); odakla(ri, ci, 'sag'); }
      else if (e.key === 'ArrowLeft' && !sel && inp.selectionStart === 0 && inp.selectionEnd === 0) { e.preventDefault(); odakla(ri, ci, 'sol'); }
      else if (e.key === 'Escape') { goster(ri, ci); inp.blur(); }
    });
    tablo.addEventListener('paste', (e) => {
      const inp = e.target;
      if (!inp.classList || !inp.classList.contains('gi')) return;
      const metin = (e.clipboardData || window.clipboardData).getData('text');
      if (!/[\t\n]/.test(metin.replace(/\r?\n$/, ''))) return; // tek hücre: normal yapıştır
      e.preventDefault();
      const ri = +inp.dataset.r, ci = +inp.dataset.c;
      const blok = u.tsv(metin);
      let yazilan = 0, hatali = 0, kapali = 0;
      // hedef sütunlar: seçili sütundan itibaren düzenlenebilir sütunlar (salt-okunur sütunlar atlanır).
      // v34: kilitli (kapalı) sütun atlanmaz, yerini korur: o sütuna düşen değer yazılmaz (veri yan sütuna kaymaz)
      blok.forEach((satir, i) => {
        const r = ri + i;
        if (r >= satirlar.length) return;
        let c = ci;
        satir.forEach((hucre) => {
          while (c < sut.length && !duzenlenir(satirlar[r], sut[c]) && !(sut[c].kapali && giris(satirlar[r], sut[c]))) c++;
          if (c >= sut.length) return;
          if (sut[c].kapali) { if (String(hucre).trim()) kapali++; c++; return; }
          if (yazHucre(r, c, hucre)) yazilan++; else if (String(hucre).trim()) hatali++;
          c++;
        });
      });
      yoksay = true; inp.blur(); yoksay = false;
      bitti(yazilan);
      u.toast(`${yazilan} hücre yapıştırıldı` + (hatali ? `, ${hatali} hücre atlandı` : '') + (kapali ? `, ${kapali} hücre kilitli sütunda olduğu için yazılmadı` : ''), hatali || kapali ? 'uyari' : 'ok');
    });
    // kilitli hücreye tıklanınca açıklama
    if (kilit) tablo.addEventListener('dblclick', (e) => { if (!e.target.closest('td.kilitli') || (GT.app && !GT.app.anaKontrol())) return; u.toast('🔒 Bu ay kilitli. Değiştirmek için üstteki "🔒 Kilitli" düğmesine tıklayıp ayı açın.', 'uyari'); });
    else if (sut.some((s) => s.kapali)) tablo.addEventListener('dblclick', (e) => {
      const td = e.target.closest('td.kilitli'); const s = td && sut[td.cellIndex];
      if (s && s.kapali) u.toast(`🔒 ${s.b} kilitli. Açmak için sütun başlığındaki "🔒 Kilitli" düğmesine tıklayın.`, 'uyari');
    });
    // v34: başlıktaki kilit düğmesi sütunu kilitler / açar (v36: "🔓 Açık" ↔ "🔒 Kilitli")
    tablo.addEventListener('click', (e) => {
      const b = e.target.closest('.sut-kilit'); if (!b) return;
      const s = sut[+b.dataset.ci]; if (s && s.kapaliTik) s.kapaliTik(s);
    });

    yenile();
    kap.innerHTML = '';
    const dis = document.createElement('div');
    dis.className = 'tablo-kap';
    dis.innerHTML = '<button type="button" class="kopya-btn" title="Tabloyu kopyala (Excel\'e yapıştırılabilir)">⧉ Kopyala</button>';
    const sar = document.createElement('div');
    sar.className = 'grid-sar';
    sar.appendChild(tablo);
    dis.appendChild(sar);
    // v38 (kullanıcı istedi): Kopyala düğmesinin yanına tabloya özel düğmeler (örn. Botaş ayrıntı tablolarında ↶ Geri al / 💾 Kaydet)
    if (opts.arac) { const ar = document.createElement('div'); ar.className = 'tablo-arac'; ar.appendChild(opts.arac); ar.appendChild(dis.querySelector('.kopya-btn')); dis.prepend(ar); }
    kap.appendChild(dis);
    return { tablo, yenile };
  }

  /** Salt okunur basit tablo HTML'i */
  function tabloHtml(sutunlar, satirlar, { toplam = false, sinif = '', satirSinif, satirRenk, bos = 'Kayıt yok', altSatirlar = [] } = {}) {
    let h = `<div class="tablo-kap"><button type="button" class="kopya-btn" title="Tabloyu kopyala (Excel'e yapıştırılabilir)">⧉ Kopyala</button><div class="grid-sar"><table class="grid ro ${sinif}"><thead><tr>`;
    const yazi = (s, v) => (s.tl && u.tel() ? u.fmtMn(v) : u.fmt(v, s.d === undefined ? 2 : s.d)); // v37: telefonda TL milyon
    sutunlar.forEach((s, i) => { h += `<th class="${i === 0 ? 'sabit' : ''} ${s.tip === 'num' ? 'sag' : ''}" style="${s.w ? 'min-width:' + s.w + 'px' : ''}">${u.esc(s.tl ? u.tlBaslik(s.b) : s.b)}</th>`; });
    h += '</tr></thead><tbody>';
    const hucre = (s, r, i) => {
      const v = s.f ? s.f(r) : r[s.k];
      const icerik = s.html ? s.html(r) : s.tip === 'num' ? yazi(s, v) : u.esc(v === null || v === undefined ? '' : v);
      return `<td class="${i === 0 ? 'sabit' : ''} ${s.tip === 'num' ? 'sag' : ''} ${s.tip === 'num' && typeof v === 'number' && v < -0.0049 ? 'neg' : ''} ${s.sinif || ''}"${typeof v === 'number' ? ` data-v="${v}"` : ''}>${icerik}</td>`;
    };
    for (const r of satirlar) {
      const renk = satirRenk ? satirRenk(r) : '';
      h += `<tr class="${satirSinif ? satirSinif(r) || '' : ''}${renk ? ' renk-satir' : ''}"${renk ? ` style="--renk:${renk}"` : ''}>` + sutunlar.map((s, i) => hucre(s, r, i)).join('') + '</tr>';
    }
    if (!satirlar.length) h += `<tr><td colspan="${sutunlar.length}" class="bos">${u.esc(bos)}</td></tr>`;
    h += '</tbody>';
    if (toplam || altSatirlar.length) {
      h += '<tfoot>';
      for (const a of altSatirlar) h += `<tr class="${a.sinif || ''}">` + sutunlar.map((s, i) => hucre(s, a.satir, i)).join('') + '</tr>';
      if (toplam) {
        h += '<tr>' + sutunlar.map((s, i) => {
          if (i === 0) return `<td class="sabit">${u.esc(typeof toplam === 'string' ? toplam : 'Toplam')}</td>`;
          if (s.tip === 'num' && s.top !== false) { const v = u.sum(satirlar, (r) => (s.f ? s.f(r) : r[s.k])); return `<td class="sag ${v < 0 ? 'neg' : ''}" data-v="${v}">${yazi(s, v)}</td>`; }
          return '<td></td>';
        }).join('') + '</tr>';
      }
      h += '</tfoot>';
    }
    return h + '</table></div></div>';
  }
  /** Elle yazılmış tablo HTML'ini kopyalama düğmeli kaba sarar */
  function sar(tabloIcHtml, sinif) {
    return `<div class="tablo-kap"><button type="button" class="kopya-btn" title="Tabloyu kopyala (Excel'e yapıştırılabilir)">⧉ Kopyala</button><div class="grid-sar ${sinif || ''}">${tabloIcHtml}</div></div>`;
  }

  // ======================= seçim ve kopyalama (tüm tablolar) =======================
  /** Hücrenin kopyalanacak metni: sayılar binlik ayırıcısız (Excel sayı olarak alır) */
  function hucreMetni(td) {
    if (!td) return '';
    if (td.dataset.v !== undefined && td.dataset.v !== '') return u.excelSayi(Number(td.dataset.v));
    const inp = td.querySelector('.gi');
    let t = inp ? (inp.tagName === 'SELECT' ? (inp.selectedOptions[0] ? inp.selectedOptions[0].text : '') : inp.value) : td.innerText;
    // v36: başlıktaki kilit düğmesi ("🔓 Açık" / "🔒 Kilitli") ve ✎ işareti kopyalanmaz
    if (!inp && td.querySelector('.sut-kilit, .sut-ik')) { const c = td.cloneNode(true); c.querySelectorAll('.sut-kilit, .sut-ik').forEach((x) => x.remove()); t = c.textContent; }
    t = String(t || '').replace(/[\t\r\n]+/g, ' ').replace(/[✎🔒🔓]/gu, '').trim();
    if (/^-?\d{1,3}(\.\d{3})*(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
    return t;
  }
  /** Tablonun satırlarını (başlık dahil) hücre metinleri dizisine çevirir; colspan boş hücreyle doldurulur */
  function tabloMatris(tablo, aralik) {
    const satirlar = Array.from(tablo.rows);
    const m = [];
    satirlar.forEach((tr, ri) => {
      if (aralik && (ri < aralik.r1 || ri > aralik.r2)) return;
      const s = [];
      Array.from(tr.cells).forEach((td, ci) => {
        if (aralik && (ci < aralik.c1 || ci > aralik.c2)) return;
        s.push({ t: hucreMetni(td), th: td.tagName === 'TH' || !!td.closest('tfoot') || td.closest('tr').classList.contains('ara-toplam'), sag: td.classList.contains('sag') });
        const cs = td.colSpan || 1;
        for (let k = 1; k < cs && !aralik; k++) s.push({ t: '', th: td.tagName === 'TH' });
      });
      if (s.length) m.push(s);
    });
    return m;
  }
  function matrisPanoya(m) {
    const metin = m.map((s) => s.map((h) => h.t).join('\t')).join('\r\n');
    const html = '<table style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt">' + m.map((s) => '<tr>' + s.map((h) => `<td style="border:1px solid #bfbfbf;padding:2px 6px;${h.th ? 'font-weight:bold;background:#f2f2f2;' : ''}${h.sag ? 'text-align:right;' : ''}">${u.esc(h.t)}</td>`).join('') + '</tr>').join('') + '</table>';
    return { metin, html };
  }

  let secim = null; // { tablo, r1, c1, r2, c2, bas:{r,c} }
  let surukle = false;
  function konum(td) { return { r: td.parentElement.rowIndex, c: td.cellIndex }; }
  function secimCiz() {
    document.querySelectorAll('table.grid .sec').forEach((x) => x.classList.remove('sec'));
    if (!secim || !secim.tablo.isConnected) { secim = null; return; }
    const tek = secim.r1 === secim.r2 && secim.c1 === secim.c2;
    if (tek) return;
    for (let r = secim.r1; r <= secim.r2; r++) {
      const tr = secim.tablo.rows[r];
      if (!tr) continue;
      for (let c = secim.c1; c <= secim.c2; c++) if (tr.cells[c]) tr.cells[c].classList.add('sec');
    }
  }
  function secimAyarla(tablo, bas, son) {
    secim = { tablo, bas, r1: Math.min(bas.r, son.r), r2: Math.max(bas.r, son.r), c1: Math.min(bas.c, son.c), c2: Math.max(bas.c, son.c) };
    secimCiz();
  }
  document.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const td = e.target.closest && e.target.closest('table.grid td, table.grid th');
    if (!td || e.target.closest('button, a, input[type=checkbox], select, input[type=color], label')) { if (!td) { secim = null; secimCiz(); } return; }
    const tablo = td.closest('table.grid');
    if (e.shiftKey && secim && secim.tablo === tablo) { e.preventDefault(); secimAyarla(tablo, secim.bas, konum(td)); return; }
    secimAyarla(tablo, konum(td), konum(td));
    surukle = true;
  });
  document.addEventListener('mouseover', (e) => {
    if (!surukle || !secim) return;
    const td = e.target.closest && e.target.closest('table.grid td, table.grid th');
    if (!td || td.closest('table.grid') !== secim.tablo) return;
    const k = konum(td);
    if (k.r === secim.bas.r && k.c === secim.bas.c && secim.r1 === secim.r2 && secim.c1 === secim.c2) return;
    const a = document.activeElement;
    if (a && a.classList && a.classList.contains('gi')) a.blur();
    const s = window.getSelection(); if (s) s.removeAllRanges();
    secimAyarla(secim.tablo, secim.bas, k);
  });
  document.addEventListener('mouseup', () => { surukle = false; });
  document.addEventListener('selectstart', (e) => { if (surukle && secim && (secim.r1 !== secim.r2 || secim.c1 !== secim.c2)) e.preventDefault(); });
  document.addEventListener('copy', (e) => {
    if (!secim || !secim.tablo.isConnected) return;
    const tek = secim.r1 === secim.r2 && secim.c1 === secim.c2;
    const a = document.activeElement;
    const yaziSecili = a && a.tagName === 'INPUT' && a.selectionStart !== a.selectionEnd;
    if (tek && yaziSecili) return; // input içindeki metin: normal kopyalama
    const ws = window.getSelection();
    if (tek && ws && String(ws).trim()) return; // kullanıcı metin seçmiş
    const { metin, html } = matrisPanoya(tabloMatris(secim.tablo, secim));
    e.clipboardData.setData('text/plain', metin);
    e.clipboardData.setData('text/html', html);
    e.preventDefault();
    const n = (secim.r2 - secim.r1 + 1) * (secim.c2 - secim.c1 + 1);
    u.toast(`${n} hücre kopyalandı – Excel'e yapıştırabilirsiniz`, 'ok');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && secim) { secim = null; secimCiz(); }
  });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest && e.target.closest('.kopya-btn');
    if (!b) return;
    if (b.closest('.ozet-kutu')) return; // özet kutularının kendi kopyalaması var
    const tablo = (b.closest('.tablo-kap') || b.parentElement).querySelector('table');
    if (!tablo) return;
    const { metin, html } = matrisPanoya(tabloMatris(tablo));
    const ok = await u.kopyala(html, metin);
    u.toast(ok ? `Tablo kopyalandı (${tablo.rows.length} satır) – Excel veya e-postaya yapıştırabilirsiniz` : 'Kopyalanamadı', ok ? 'ok' : 'hata');
  });

  GT.grid = { ciz, tabloHtml, sar, tabloMatris, matrisPanoya };
})();
