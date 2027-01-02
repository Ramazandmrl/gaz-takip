/* Gaz Takip Programı - ortak yardımcılar */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const nfCache = {};
  function nf(d) {
    if (!nfCache[d]) nfCache[d] = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
    return nfCache[d];
  }

  // basit olay sistemi
  const dinleyiciler = {};
  GT.on = (ad, fn) => { (dinleyiciler[ad] = dinleyiciler[ad] || []).push(fn); };
  GT.emit = (ad, veri) => { (dinleyiciler[ad] || []).forEach((fn) => { try { fn(veri); } catch (e) { console.error(e); } }); };

  const u = (GT.u = {
    AYLAR,
    esc(s) {
      if (s === null || s === undefined) return '';
      return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    sayi(v) { return typeof v === 'number' && isFinite(v) ? v : 0; },
    fmt(n, d = 2) {
      if (n === null || n === undefined || n === '' || typeof n !== 'number' || !isFinite(n)) return '';
      const r = nf(d).format(n);
      return r === '-0,00' ? '0,00' : r;
    },
    fmt0(n) { return u.fmt(n, 0); },
    /** Milyon (6 sıfır atılmış) tutar: 1.234.567.890 → "1.234,57" (ana sayfa tabloları) */
    fmtMn(n, d = 2) { return typeof n === 'number' && isFinite(n) ? u.fmt(n / 1e6, d) : ''; },
    /** v37 (kullanıcı istedi): telefonda TL tutarları milyon olarak yazılır; masaüstünde tam tutar */
    tel() { return !!(GT.app && GT.app.telefon); },
    tl(n, d = 2) { return u.tel() ? u.fmtMn(n) : u.fmt(n, d); },
    tlEk() { return u.tel() ? 'mn TL' : 'TL'; },
    /** TL sütun başlığı: telefonda "TL" → "mn TL" (başlıkta TL yoksa sona eklenir) */
    tlBaslik(b) { return !u.tel() ? b : /(^|[^A-Za-z])TL(?![A-Za-z/])/.test(b) ? b.replace(/(^|[^A-Za-z])TL(?![A-Za-z/])/, '$1mn TL') : b + ' · mn TL'; },
    fmtYuzde(n, d = 2) { return n === null || n === undefined || !isFinite(n) ? '' : '%' + nf(d).format(n * 100); },
    /** Türkçe/İngilizce sayı metnini sayıya çevirir. Boş -> null, hatalı -> NaN */
    parseNum(s) {
      if (s === null || s === undefined) return null;
      if (typeof s === 'number') return isFinite(s) ? s : NaN;
      let t = String(s).trim().replace(/\s| |TL|₺/gi, '');
      if (t === '' || t === '-') return null;
      let neg = false;
      if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
      if (t.endsWith('-')) { neg = true; t = t.slice(0, -1); }
      if (t.startsWith('%')) t = t.slice(1);
      const virgul = t.lastIndexOf(','), nokta = t.lastIndexOf('.');
      if (virgul >= 0 && nokta >= 0) {
        if (virgul > nokta) t = t.replace(/\./g, '').replace(',', '.');
        else t = t.replace(/,/g, '');
      } else if (virgul >= 0) {
        if ((t.match(/,/g) || []).length > 1) t = t.replace(/,/g, '');
        else t = t.replace(',', '.');
      } else if (nokta >= 0) {
        // tek nokta: "12.345" / "1.234.567" binlik; "0.1468" / "10.62" ondalık
        if ((t.match(/\./g) || []).length > 1 || /^-?\d{1,3}\.\d{3}$/.test(t)) t = t.replace(/\./g, '');
      }
      const v = Number(t);
      if (!isFinite(v)) return NaN;
      return neg ? -v : v;
    },
    // ---- ay işlemleri ("YYYY-MM") ----
    ayAd(ay) { if (!ay || ay.length < 7) return ay || ''; const [y, m] = ay.split('-'); return AYLAR[+m - 1] + ' ' + y; },
    ayKisa(ay) { if (!ay || ay.length < 7) return ay || ''; const [y, m] = ay.split('-'); return AYLAR[+m - 1].slice(0, 3) + ' ' + y.slice(2); },
    ayKaydir(ay, k) {
      const [y, m] = ay.split('-').map(Number);
      const t = y * 12 + (m - 1) + k;
      return Math.floor(t / 12) + '-' + String((t % 12) + 1).padStart(2, '0');
    },
    ayFark(a, b) { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y2 * 12 + m2) - (y1 * 12 + m1); },
    buAy() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); },
    ayTarih(ay, gun) {
      const [y, m] = ay.split('-').map(Number);
      const son = new Date(y, m, 0).getDate();
      return new Date(y, m - 1, Math.min(gun, son));
    },
    tarih(d) { if (!d) return ''; if (typeof d === 'string') d = new Date(d); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); },
    isoTarih(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    gunAd(d) { return GUNLER[d.getDay()]; },
    saat(d) { d = d || new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
    /** "2026-11", "11.2026", "Kasım 2026", "Kas.26", Excel seri no -> "YYYY-MM" */
    ayParse(s) {
      if (s === null || s === undefined || s === '') return '';
      if (typeof s === 'number' || /^\d{5}(\.\d+)?$/.test(String(s).trim())) {
        const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000);
        return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
      }
      const t = String(s).trim();
      let m = t.match(/^(\d{4})[-./](\d{1,2})/); if (m) return m[1] + '-' + m[2].padStart(2, '0');
      m = t.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{2,4})$/); if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + m[2].padStart(2, '0'); }
      m = t.match(/^(\d{1,2})[-./](\d{4})$/); if (m) return m[2] + '-' + m[1].padStart(2, '0');
      const k = u.trLower(t);
      for (let i = 0; i < 12; i++) {
        const ad = u.trLower(AYLAR[i]);
        if (k.startsWith(ad.slice(0, 3))) {
          const y = (k.match(/(\d{4}|\d{2})\s*$/) || [])[1];
          if (y) return (y.length === 2 ? '20' + y : y) + '-' + String(i + 1).padStart(2, '0');
        }
      }
      return '';
    },
    /** Kullanım amacı ve kademe (v43, kullanıcı istedi): Konut, Serbest Tüketici, Elektrik Üretimi… "Kullanım amacı"dır; yalnız 1, 2, 3… "Kademe"dir.
        Verideki kategori adları ("kademe1", "Konut 2"…) değişmez, ekranda hep bu adlar yazar.
        → { amac: 'Serbest Tüketici', no: 1, cng, alt: '1. Kademe · CNG', ad: 'Serbest Tüketici 1. Kademe CNG' } */
    amac(kat) {
      let t = String(kat === null || kat === undefined ? '' : kat).trim(), no = 0, m;
      const cng = /^CNG\s+|\s+CNG$/i.test(t);
      t = t.replace(/^CNG\s+|\s+CNG$/i, '').replace(/\s*\(Cami.*\)/i, '').replace(/\s+Amaçlı(?=\s|$)/i, '');
      if ((m = t.match(/^konut\s*(\d*)$/i))) { t = 'Konut'; no = +m[1] || 1; }
      else if (/^konut\s+şehit\s+ailesi$/i.test(t)) t = 'Şehit Ailesi';
      else if ((m = t.match(/^kademe\s*(\d+)$/i))) { t = 'Serbest Tüketici'; no = +m[1]; }
      else if ((m = t.match(/^kademe\s*(\d+)\s+(.+)$/i))) { t = m[2]; no = +m[1]; }
      else if ((m = t.match(/^(.+?)\s+kademe\s*(\d+)(?:\s+(.+))?$/i))) { t = m[1] + (m[3] ? ` (${m[3]})` : ''); no = +m[2]; }
      t = u.baslikYaz(t);
      const kad = no ? no + '. Kademe' : '';
      return { amac: t, no, cng, alt: [kad, cng ? 'CNG' : ''].filter(Boolean).join(' · '), ad: [t, kad, cng ? 'CNG' : ''].filter(Boolean).join(' ') };
    },
    /** İki satır: kullanım amacı, altında küçük "1. Kademe" */
    amacHtml(kat) { const x = u.amac(kat); return u.esc(x.amac) + (x.alt ? `<small class="am-kad">${u.esc(x.alt)}</small>` : ''); },
    /** Botaş faturasındaki satır adı, kullanım amacından ayrı bir şey söylüyorsa (yoksa ''): 'CNG Fiyat - 2', 'Elektrik Üretimi Amacı Dışındaki Kullanım' */
    faturaAlt(satir, kat) {
      if (!satir || satir === kat) return '';
      const x = u.amac(kat), s = u.amac(satir);
      return s.ad === x.ad || (!x.cng && u.trLower(satir).includes(u.trLower(x.amac))) ? '' : satir;
    },
    /** Birkaç kategori tek yazıda: ['Konut', 'Konut 2', 'Ekmek Üreticileri'] → ['Konut 1. ve 2. Kademe', 'Ekmek Üreticileri'] */
    amacListe(katlar) {
      const gr = [];
      for (const k of katlar) { const x = u.amac(k); let g = gr.find((z) => z.amac === x.amac && z.cng === x.cng); if (!g) gr.push((g = { amac: x.amac, cng: x.cng, no: [] })); if (x.no) g.no.push(x.no); }
      return gr.map((g) => [g.amac, g.no.length ? g.no.map((n) => n + '.').join(' ve ') + ' Kademe' : '', g.cng ? 'CNG' : ''].filter(Boolean).join(' '));
    },
    trLower(s) { return String(s || '').toLocaleLowerCase('tr-TR'); },
    trUpper(s) { return String(s || '').toLocaleUpperCase('tr-TR'); },
    karsilastir(a, b) { return String(a || '').localeCompare(String(b || ''), 'tr'); },
    sum(arr, f) { let t = 0; for (const x of arr) { const v = f ? f(x) : x; if (typeof v === 'number' && isFinite(v)) t += v; } return t; },
    yuvarla(v, d) { const p = Math.pow(10, d); return Math.round((v + Number.EPSILON * Math.sign(v)) * p) / p; },
    debounce(fn, ms) { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); }; },
    uid() { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
    clone(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); },
    $(sel, root) { return (root || document).querySelector(sel); },
    $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); },
    el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
    indir(ad, icerik, tip) {
      const blob = icerik instanceof Blob ? icerik : new Blob([icerik], { type: tip || 'application/octet-stream' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = ad;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    },
    dosyaSec(accept, coklu) {
      return new Promise((res) => {
        const i = document.createElement('input');
        i.type = 'file'; if (accept) i.accept = accept; if (coklu) i.multiple = true;
          // Chromium tabanlı bazı tarayıcılar DOM'a eklenmemiş input.click() için
          // dosya seçimini açsa da change olayını üretmiyor. Seçiciyi görünmez
          // biçimde DOM'a ekle; seçim, iptal ve pencere odağı dönüşünde temizle.
          i.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;opacity:0';
          i.setAttribute('aria-hidden', 'true');
          document.body.appendChild(i);
          let bitti = false;
          const temizle = (dosyalar) => {
            if (bitti) return;
            bitti = true;
            window.removeEventListener('focus', odakDondu);
            i.remove();
            res(dosyalar);
          };
          const odakDondu = () => setTimeout(() => {
            if (!bitti && !(i.files && i.files.length)) temizle([]);
          }, 350);
          i.addEventListener('change', () => temizle(Array.from(i.files || [])), { once: true });
          i.addEventListener('cancel', () => temizle([]), { once: true });
          window.addEventListener('focus', odakDondu, { once: true });
          try { i.click(); } catch (e) { temizle([]); }
      });
    },
    dosyaOku(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f, 'utf-8'); }); },
    /** Excel'den yapıştırılan metni (TSV) satır/sütun dizisine çevirir */
    tsv(metin) {
      const satirlar = String(metin || '').replace(/\r\n?/g, '\n').split('\n');
      while (satirlar.length && satirlar[satirlar.length - 1] === '') satirlar.pop();
      return satirlar.map((s) => s.split('\t'));
    },
    /** Cihazda "hareketi azalt" ayarı açık mı */
    hareketAz: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    /** Kapanan pencere (v82): iş hemen biter, görüntüsü 200 ms'de silinerek gider. Giden pencere tıklanmaz ve odak almaz;
        açık pencere ararken ":not(.gider)" yazılır (u.pencereler) */
    sondur(e) { if (u.hareketAz() || !e.isConnected) { e.remove(); return; } e.classList.add('gider'); e.inert = true; setTimeout(() => e.remove(), 200); },
    /** Açık pencereler, alttan üste */
    pencereler: () => Array.from(document.querySelectorAll('.modal-arka:not(.gider)')),
    toast(mesaj, tip, sure) {
      let kutu = document.getElementById('toastlar');
      if (!kutu) { kutu = document.createElement('div'); kutu.id = 'toastlar'; document.body.appendChild(kutu); }
      const t = document.createElement('div');
      t.className = 'toast gor ' + (tip || ''); // belirmesi css'te (@starting-style)
      t.innerHTML = `${GT.ikon({ ok: 'onay', hata: 'carpi', uyari: 'zil' }[tip] || 'bilgi')}<span></span>`; t.lastChild.textContent = mesaj;
      kutu.appendChild(t);
      // uzun yönerge (ör. "WhatsApp'ta sohbeti seçip Ctrl+V") okunabilsin diye daha uzun kalır
      setTimeout(() => { t.classList.remove('gor'); setTimeout(() => t.remove(), 220); }, sure || (tip === 'hata' ? 6000 : String(mesaj).length > 60 ? 5200 : 3200));
    },
    /** Birim rozeti (v25, kullanıcı istedi): rakamların ne olduğu ilk bakışta anlaşılsın ("TL", "Sm3", "TL/Sm3", "%").
        tur: tl | sm3 | fiyat | oran | adet; ek: yanındaki kısa açıklama (ör. "KDV dahil"); tam: true tam rakam, false milyon,
        'iki' ikisi birlikte yazılır ve kabın "tam-acik" sınıfı (000 düğmesi) hangisinin görüneceğini seçer */
    birimRozet(tur, ek = '', tam = false) {
      const ad = { tl: 'TL', sm3: 'Sm3', fiyat: 'TL/Sm3', kwh: 'TL/kWh', oran: '%', adet: 'adet', liste: 'Liste' }[tur] || tur;
      const uzun = { tl: 'Tutar (TL)', sm3: 'Miktar (Sm3)', fiyat: 'Birim fiyat (TL/Sm3)', kwh: 'Birim fiyat (TL/kWh) = TL/Sm3 ÷ 10,64', oran: 'Oran (%)', adet: 'Sayı (adet)', liste: 'Liste (tutar yok)' }[tur] || ad;
      const olcekli = tur === 'tl' || tur === 'sm3';
      let alt = u.esc(ek);
      if (olcekli) {
        const ay = ek ? ' · ' : '';
        alt = tam === 'iki' ? `<span class="p-mn">milyon${ay}</span><span class="p-tam">tam${ay}</span>${alt}` : `${tam ? 'tam' : 'milyon'}${ay}${alt}`;
      }
      const ipucu = `${uzun}${olcekli ? (tam === 'iki' ? '' : tam ? ' · tam rakam' : ' · milyon (6 sıfır atılmış)') : ''}${ek ? ' · ' + ek : ''}`;
      return `<span class="birim-rozet ${tur}" title="${u.esc(ipucu)}"><b>${ad}</b>${alt ? `<span>${alt}</span>` : ''}</span>`;
    },
    /** Geri ve kapat simgesi (v59, kullanıcı istedi: her yerde aynı simge, "Kapat" yazısı yok) */
    simge: (ad) => `<svg class="pen-sim" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><path d="${ad === 'geri' ? 'M13.4 8H3M7.3 3.3 2.6 8l4.7 4.7' : 'M3.6 3.6l8.8 8.800M12.400 3.600l-8.800 8.800'}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    /** Modal pencere. butonlar: [{yazi, tip:'ana'|'tehlike'|'', deger, sayfa}] -> seçilen deger ile çözülür; [] = alt düğme yok.
        birim: başlığın yanındaki birim rozeti(leri) (html; u.birimRozet)
        v59 (kullanıcı istedi: "sayfadan çıkmadan yeni pencereler açılsın, geri ve kapat simgesi olsun"):
        - Kapatma her pencerede sağ üstteki simgedir; alttaki "Kapat" düğmeleri kaldırıldı.
        - Bir pencerenin üstüne açılan bilgi penceresinde solda geri simgesi çıkar: yalnız o pencere kapanır (Esc ve boşluğa tıklamak da öyle),
          başlığın üstünde nereden gelindiği yazar. Kapat simgesi üst üste açılmış bilgi pencerelerinin hepsini kapatıp sayfaya döner;
          altta kaydedilecek bir form varsa onda durur.
        - kal: buradan açılan pencerelerde sayfa değiştiren düğmeler (sayfa: true) gösterilmez.
        - geri: false geri simgesini kaldırır; başka bir değer simgeyi her durumda gösterir ve pencere o değerle çözülür. */
    modal({ baslik, icerik, butonlar, genis, sigdir, kapanabilir = true, acilinca, birim, geri, kal }) {
      // sigdir: pencere içeriği kadar genişler (en dar hâliyle açılır; tabloya sütun eklenince genişler)
      return new Promise((res) => {
        const P = (u.pencereler().pop() || {}).pen, kalir = !!(kal || (P && P.kal)); // P: altta kalan pencere
        const dugmeler = (butonlar || [{ yazi: 'Tamam', tip: 'ana', deger: true }]).filter((b) => !(b.sayfa && kalir));
        const bilgi = kapanabilir && dugmeler.every((b) => b.sayfa); // seçim ya da kayıt istemeyen pencere
        const geriVar = kapanabilir && (geri === undefined ? !!P && (bilgi || kalir) : geri !== false), zincir = bilgi || (geriVar && kalir);
        const yol = P && geriVar ? P.yol.concat(P.baslik) : [], once = document.activeElement, yazi = (x) => !!x && /^(INPUT|SELECT|TEXTAREA)$/.test(x.tagName);
        const arka = u.el(`<div class="modal-arka"><div class="modal ${genis ? 'genis' : ''}${sigdir ? ' sigdir' : ''}${dugmeler.length ? '' : ' altsiz'}" role="dialog" aria-modal="true" aria-label="${u.esc(baslik || '')}" tabindex="-1">
          <div class="modal-bas">${geriVar ? `<button type="button" class="ikon-btn pen-geri" title="${yol.length ? `Geri: ${u.esc(P.baslik)}` : 'Geri'} (Esc)" aria-label="Geri">${u.simge('geri')}</button>` : ''}${yol.length ? `<div class="pen-ad"><small class="pen-yol" title="${u.esc(yol.join(' › '))}">${u.esc(yol.join(' › '))} ›</small><h3>${u.esc(baslik || '')}</h3></div>` : `<h3>${u.esc(baslik || '')}</h3>`}<span class="modal-birim">${birim || ''}</span>${kapanabilir ? `<button type="button" class="ikon-btn kapat" title="${yol.length && zincir ? 'Kapat (sayfaya dön)' : 'Kapat'}" aria-label="Kapat"><span aria-hidden="true">${u.simge('kapat')}</span></button>` : ''}</div>
          <div class="modal-icerik"></div><div class="modal-alt"></div></div></div>`);
        const ic = arka.querySelector('.modal-icerik');
        if (typeof icerik === 'string') ic.innerHTML = icerik; else if (icerik) ic.appendChild(icerik);
        const alt = arka.querySelector('.modal-alt');
        const kapat = (deger) => {
          if (arka.classList.contains('gider')) return;
          const icte = arka.contains(document.activeElement);
          u.sondur(arka); document.removeEventListener('keydown', esc);
          if (icte && once && once.isConnected && !yazi(once)) once.focus({ preventScroll: true }); // klavyeyle kalınan yere dönülür
          res(deger);
        };
        /** Bu pencereyi ve altındaki bilgi pencerelerini kapatır */
        const hepsiniKapat = () => {
          const l = zincir ? u.pencereler() : [];
          const i = l.indexOf(arka); kapat(null);
          for (let j = i - 1; j >= 0 && l[j].pen && l[j].pen.zincir; j--) l[j].pen.kapat(null);
        };
        arka.pen = { kapat, zincir, kal: kalir, baslik: String(baslik || ''), yol };
        // iç içe pencerelerde Esc yalnız en üsttekini kapatır
        const esc = (e) => { if (e.key === 'Escape' && kapanabilir && arka === u.pencereler().pop()) { e.stopImmediatePropagation(); kapat(null); } };
        dugmeler.forEach((b) => {
          const btn = document.createElement('button');
          btn.className = 'btn ' + (b.tip || '');
          btn.textContent = b.yazi;
          btn.onclick = async () => {
            if (b.dogrula) { const ok = await b.dogrula(ic); if (!ok) return; }
            kapat(typeof b.deger === 'function' ? b.deger(ic) : b.deger);
          };
          alt.appendChild(btn);
        });
        if (kapanabilir) {
          arka.querySelector('.modal-bas .kapat').onclick = hepsiniKapat;
          if (geriVar) arka.querySelector('.pen-geri').onclick = () => kapat(geri === undefined || geri === true ? null : geri);
          arka.addEventListener('mousedown', (e) => { if (e.target === arka) kapat(null); });
        }
        document.addEventListener('keydown', esc);
        document.body.appendChild(arka);
        const ilk = ic.querySelector('input,select,textarea');
        if (ilk) setTimeout(() => ilk.focus(), 30);
        else if (!yazi(once)) setTimeout(() => { if (arka.isConnected && !arka.contains(document.activeElement) && !arka.nextElementSibling) arka.firstElementChild.focus({ preventScroll: true }); }, 30);
        if (acilinca) acilinca(ic, kapat);
      });
    },
    onay(mesaj, { baslik = 'Onay', evet = 'Evet', hayir = 'Vazgeç', tehlike = false } = {}) {
      return u.modal({ geri: false, baslik, icerik: `<p>${u.esc(mesaj).replace(/\n/g, '<br>')}</p>`, butonlar: [{ yazi: hayir, deger: false }, { yazi: evet, tip: tehlike ? 'tehlike' : 'ana', deger: true }] }).then((v) => !!v);
    },
    bilgi(mesaj, baslik) {
      return u.modal({ geri: false, baslik: baslik || 'Bilgi', icerik: `<p>${u.esc(mesaj).replace(/\n/g, '<br>')}</p>` });
    },
    secenekler(liste, secili, bosYazi) {
      let h = bosYazi !== undefined ? `<option value="">${u.esc(bosYazi)}</option>` : '';
      for (const o of liste) {
        const v = typeof o === 'object' ? o.v : o, y = typeof o === 'object' ? o.y : o;
        h += `<option value="${u.esc(v)}" ${String(v) === String(secili) ? 'selected' : ''}>${u.esc(y)}</option>`;
      }
      return h;
    },
    sinifSayi(v) { return v < -0.004 ? 'neg' : v > 0.004 ? 'pos' : ''; },
    /** Kısa tutar: 1,23 Mr · 512,4 Mn · 84,0 B */
    fmtKisa(n) {
      if (typeof n !== 'number' || !isFinite(n)) return '';
      const a = Math.abs(n);
      if (a >= 1e9) return nf(2).format(n / 1e9) + ' Mr';
      if (a >= 1e6) return nf(1).format(n / 1e6) + ' Mn';
      if (a >= 1e3) return nf(1).format(n / 1e3) + ' B';
      return nf(0).format(n);
    },
    /** Panoya zengin (HTML) + düz metin (TSV) kopyalama: Excel ve e-posta ikisini de doğru yapıştırır */
    async kopyala(html, metin) {
      // v43: önce 'copy' olayı: HTML olduğu gibi gider. Clipboard API HTML'i süzer, Word / Excel'e özel biçimler (sayı biçimi) kaybolurdu
      let ok = false;
      const dinle = (e) => { e.clipboardData.setData('text/html', html); e.clipboardData.setData('text/plain', metin); e.preventDefault(); e.stopImmediatePropagation(); ok = true; };
      document.addEventListener('copy', dinle, true);
      try { if (!document.execCommand('copy')) ok = false; } catch (e) { ok = false; }
      document.removeEventListener('copy', dinle, true);
      if (ok) return true;
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([metin], { type: 'text/plain' }) })]);
          return true;
        }
      } catch (e) { /* aşağıdaki yönteme düş */ }
      if (navigator.clipboard) { try { await navigator.clipboard.writeText(metin); ok = true; } catch (e) { /* yok */ } }
      return ok;
    },
    /** Excel'e yapıştırmaya uygun sayı metni: binlik ayırıcısız, virgüllü ondalık */
    excelSayi(v) { return typeof v === 'number' && isFinite(v) ? String(u.yuvarla(v, 6)).replace('.', ',') : v === null || v === undefined ? '' : String(v); },
    /** SHA-256 (hex). Şifre/PIN özetleri için; kriptografik API'ye bağlı değildir (file:// adresinde de çalışır). */
    sha256(metin) {
      const k = [];
      for (let i = 0, n = 2; i < 64; n++) { let asal = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { asal = false; break; } if (asal) { k[i++] = (Math.pow(n, 1 / 3) * 0x100000000) | 0; } }
      const H = [];
      for (let i = 0, n = 2; i < 8; n++) { let asal = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { asal = false; break; } if (asal) H[i++] = (Math.sqrt(n) * 0x100000000) | 0; }
      const bayt = Array.from(new TextEncoder().encode(String(metin)));
      const bitUz = bayt.length * 8;
      bayt.push(0x80);
      while (bayt.length % 64 !== 56) bayt.push(0);
      for (let i = 7; i >= 0; i--) bayt.push(i >= 4 ? 0 : (bitUz >>> (i * 8)) & 0xff);
      const r = (x, n) => (x >>> n) | (x << (32 - n));
      for (let o = 0; o < bayt.length; o += 64) {
        const w = new Array(64);
        for (let i = 0; i < 16; i++) w[i] = (bayt[o + i * 4] << 24) | (bayt[o + i * 4 + 1] << 16) | (bayt[o + i * 4 + 2] << 8) | bayt[o + i * 4 + 3];
        for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
        let [a, b, c, d, e, f, g, h] = H;
        for (let i = 0; i < 64; i++) {
          const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + k[i] + w[i]) | 0;
          const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
          h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
      }
      return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
    },
  });

  // ---------- şirket renkleri ----------
  // İlk sekiz: doğrulanmış kategorik palet (renk körlüğüne uygun sıra); sonrakiler koyu tonlar. Şirket adı her zaman yazılır, renk ek ayırt edicidir.
  const PALET = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647', '#0f4a96', '#a0522d', '#5b6b7f', '#b0177a'];
  u.PALET = PALET;
  u.sirketRenk = function (ad) {
    const liste = (GT.S && GT.S.ana && GT.S.ana.sirketler) || [];
    const s = liste.find((x) => x.ad === ad);
    if (s && s.renk) return s.renk;
    const sirali = liste.slice().sort((a, b) => (a.sira || 0) - (b.sira || 0));
    const i = sirali.findIndex((x) => x.ad === ad);
    return PALET[(i < 0 ? 0 : i) % PALET.length];
  };

  // ---------- v26 (kullanıcı istedi): her tablo başlığında birim belirgin ----------
  // Sütun başlıklarının altındaki küçük birim yazıları ("mn TL", "Sm3", "TL/Sm3", "%") renkli etikete dönüşür (TL koyu,
  // Sm3 mavi-gri, TL/Sm3 kahve); sayfa ya da pencere her değiştiğinde yeni tablolar da işaretlenir
  const birimTuru = (s) => {
    const t = String(s || '').trim();
    if (!t || t.length > 22) return '';
    if (/TL\s*\/\s*Sm3|TL\/m3|kr\/Sm3/i.test(t)) return 'fiyat';
    if (/Sm3|m³|m3\b/.test(t)) return 'sm3';
    if (/(^|\s)(mn\s+)?TL\b/.test(t)) return 'tl';
    if (/^%|^\(%\)$|yüzde/i.test(t)) return 'oran';
    return '';
  };
  u.birimVurgula = function (kok) {
    (kok || document).querySelectorAll('th small:not([data-bk]):not(.duz)').forEach((s) => {
      s.dataset.bk = '';
      const t = birimTuru((s.querySelector('.p-mn') || s).textContent); // ikili birimde ("mn TL" / "TL") milyon yazısına bakılır
      if (t) s.classList.add('bk', 'bk-' + t);
    });
  };
  // ---------- v78 (kullanıcı istedi): "ilk kelime büyük başlamış, ikinci kelime küçük harf olmasın" ----------
  // Başlık, düğme, sekme ve sütun adlarında her kelime büyük harfle başlar. TDK kuralı: ve, ile, veya, ya, da, de, ki ve soru eki küçük kalır;
  // birimler (mn, bin, kr, kWh …) olduğu gibi yazılır. Cümleler (uzun ya da noktayla biten yazılar) ve verinin kendisi değişmez, yalnız görünüşü.
  const KUCUK = new Set('ve ile veya ya da de ki mi mı mu mü mn mlr bin kr x vb vs kcal kg km cm dk sn'.split(' '));
  /** 'Yıllar ve aylar' → 'Yıllar ve Aylar'; HTML etiketlerine ve &quot; gibi işaretlere dokunmaz */
  u.baslikYaz = (s) => String(s === null || s === undefined ? '' : s).replace(/<[^>]*>|&[a-z#0-9]+;|[^\s<&]+/gi, (w) => {
    if (w[0] === '<' || w[0] === '&' || /[@_\\]|\.[a-zçğıöşü0-9]|Sm3|m3|kWh/i.test(w) || /^n[-–]?\d/.test(w)) return w;
    return w.replace(/(^|[/(“"‘[])([a-zçğıöşü][a-zçğıöşüâîû]*)/g, (t, o, k) => (KUCUK.has(k) ? t : o + k[0].toLocaleUpperCase('tr') + k.slice(1)));
  });
  /** Cümlenin ilk harfi büyük: '<b>kasım</b> ile aynı' → '<b>Kasım</b> ile aynı'; birimle başlıyorsa değişmez */
  u.ilkB = (s) => String(s === null || s === undefined ? '' : s).replace(/^((?:<[^>]*>|\s)*)([a-zçğıöşü])([^\s<]*)/, (t, o, h, k) => ((KUCUK.has(h + k) && !['ve', 'ya', 'da', 'de'].includes(h + k)) || /^[-–]\d|\.[a-z]/.test(k) ? t : o + h.toLocaleUpperCase('tr') + k));
  const YAZIM = 'h1,h2,h3,h4,th,button,summary,legend,label,option[value],td.sabit,td.ad,.btn,.rozet,.sekme,.et', YAZMA = 'small,p,svg,style,script,input,textarea,[contenteditable],.duz-yazi,.soluk,.alt';
  /** Başlık türü yazılar her çizimden sonra düzeltilir: eski ekranlar da aynı kuralla yazılır */
  u.yazimDuzelt = function (kok) {
    for (const e of (kok || document).querySelectorAll(YAZIM)) {
      const t = e.textContent; if (e._yz === t) continue;
      if (/(^|[\s/(“"])[a-zçğıöşü]/.test(t)) {
        const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { const v = n.nodeValue; if (!/[a-zçğıöşü]/.test(v) || (n.parentElement !== e && n.parentElement.closest(YAZMA)) || /[.!?:…]\s*$/.test(v.trim()) && v.trim().split(/\s+/).length > 3 || v.trim().split(/\s+/).length > 8) continue; const y = u.baslikYaz(v); if (y !== v) n.nodeValue = y; }
      }
      e._yz = e.textContent;
    }
  };
  /** İki yazı, büyük / küçük harf farkı olmadan aynı mı */
  u.ayniYazi = (a, b) => u.trLower(String(a).trim()) === u.trLower(String(b).trim());
  if (typeof MutationObserver !== 'undefined') {
    let bekleyen = 0;
    const isle = () => { u.birimVurgula(document); u.yazimDuzelt(document); };
    const gozcu = new MutationObserver(() => {
      if (bekleyen) return;
      bekleyen = requestAnimationFrame(() => { bekleyen = 0; isle(); });
    });
    const basla = () => { gozcu.observe(document.body, { childList: true, subtree: true }); isle(); };
    if (document.body) basla(); else document.addEventListener('DOMContentLoaded', basla);
  }
})();
