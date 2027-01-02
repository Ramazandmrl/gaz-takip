/* Gaz Takip Programı - veri farkı (değişiklik kaydı, geri alma, veri kontrolü)
   İki veri sürümünü alan alan karşılaştırır. Diziler mümkünse anahtarla eşlenir
   (revize kaydı id'si, Botaş satır|kategori, CNG lokasyon|konu ...), böylece araya kayıt
   eklenmesi tüm satırları "değişti" göstermez. */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});
  const u = GT.u;
  const ATLA = new Set(['_degisim', 'kayitlar', 'girisler', 'botasKayitli']); // v38: botasKayitli = Botaş son kaydedilen hâli (değişiklik sayılmaz)

  function anahtar(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
    if (x.id !== undefined) return 'id:' + x.id;
    if (x.satir !== undefined) return 'satir:' + x.satir + '|' + (x.kat || '');
    if (x.lok !== undefined) return 'lok:' + x.lok + '|' + (x.konu || '');
    if (x.ay !== undefined) return 'ay:' + x.ay;
    if (x.kat !== undefined) return 'kat:' + x.kat;
    if (x.ad !== undefined) return 'ad:' + x.ad;
    return null;
  }
  /** Dizinin tüm elemanları benzersiz anahtarlıysa anahtar -> eleman haritası, değilse null */
  function harita(dizi) {
    const m = new Map();
    for (const x of dizi) { const k = anahtar(x); if (k === null || m.has(k)) return null; m.set(k, x); }
    return m;
  }
  const bosMu = (v) => v === undefined || (v && typeof v === 'object' && Object.keys(v).length === 0);
  const esit = (a, b) => a === b || (bosMu(a) && bosMu(b)) || JSON.stringify(a) === JSON.stringify(b);

  /** a (eski) ile b (yeni) arasındaki farklar: [{ yol: [parça...], e, n }] ; parça: 'anahtar' veya { k: 'id:..' } veya sayı */
  function bul(a, b, sinir = 400) {
    const out = [];
    (function git(x, y, yol) {
      if (out.length >= sinir) return;
      if (x === y) return;
      const nx = x && typeof x === 'object', ny = y && typeof y === 'object';
      if (nx && ny && Array.isArray(x) === Array.isArray(y)) {
        if (Array.isArray(x)) {
          const hx = harita(x), hy = harita(y);
          if (hx && hy) {
            for (const [k, v] of hx) git(v, hy.get(k), yol.concat([{ k }]));
            for (const [k, v] of hy) if (!hx.has(k)) git(undefined, v, yol.concat([{ k }]));
            return;
          }
          const n = Math.max(x.length, y.length);
          for (let i = 0; i < n; i++) git(x[i], y[i], yol.concat([i]));
          return;
        }
        const ks = new Set(Object.keys(x).concat(Object.keys(y)));
        for (const k of ks) { if (yol.length === 0 && ATLA.has(k)) continue; if (k === '_degisim') continue; git(x[k], y[k], yol.concat([k])); }
        return;
      }
      if (!esit(x, y)) out.push({ yol, e: x, n: y });
    })(a, b, []);
    return out;
  }

  /** Yoldaki parçayı kökte bulur (dizi anahtarlı parça için elemanı arar) */
  function adim(kap, p) {
    if (kap === undefined || kap === null) return undefined;
    if (p && typeof p === 'object') return Array.isArray(kap) ? kap.find((x) => anahtar(x) === p.k) : undefined;
    return kap[p];
  }
  function al(kok, yol) { let c = kok; for (const p of yol) c = adim(c, p); return c; }
  /** Yoldaki değeri yazar (undefined -> siler). Eksik ara nesneleri oluşturur. */
  function yaz(kok, yol, deger) {
    let c = kok;
    for (let i = 0; i < yol.length - 1; i++) {
      const p = yol[i];
      let s = adim(c, p);
      if (s === undefined) {
        const sonraki = yol[i + 1];
        s = typeof sonraki === 'number' || (sonraki && typeof sonraki === 'object') ? [] : {};
        if (p && typeof p === 'object') return false; // eksik dizi elemanının içine yazılamaz
        c[p] = s;
      }
      c = s;
    }
    const son = yol[yol.length - 1];
    if (son && typeof son === 'object') {
      if (!Array.isArray(c)) return false;
      const i = c.findIndex((x) => anahtar(x) === son.k);
      if (deger === undefined) { if (i >= 0) c.splice(i, 1); }
      else if (i >= 0) c[i] = u.clone(deger); else c.push(u.clone(deger));
      return true;
    }
    if (deger === undefined) { if (Array.isArray(c)) c.splice(son, 1); else delete c[son]; }
    else c[son] = u.clone(deger);
    return true;
  }

  // ---------------- okunur etiketler ----------------
  const BOLUM = {
    botas: 'Botaş', cng: 'LNG/CNG', revize: 'Revize', odeme: 'Ödeme', takip: 'Kapanış', botasFiyat: 'Botaş fiyatı', hizmet: 'Hizmet bedeli',
    fiyatOzel: 'Özel fiyat', notlar: 'Ay notu', tufe: 'TÜFE', ufe: 'Yİ-ÜFE', endeksElle: 'Endeks düzeltmesi', sirketler: 'Şirket', tedarikciler: 'Tedarikçi', lokasyonlar: 'Lokasyon',
    kategoriler: 'Kullanım amacı', botasSatirlari: 'Botaş fatura satırı', listeler: 'Liste', ayarlar: 'Ayar', takipSutunlari: 'Kapanış konusu',
    takipNot: 'Kapanış notu', takipKonu: 'Kapanış konu ayarı', takipKisiler: 'Kapanış kişisi', takipAtama: 'Kapanış sorumlusu', sunumlar: 'Kayıtlı sunum',
    kullanicilar: 'Kullanıcı', revizeKategorileri: 'Revize satırı', cngKategorileri: 'LNG/CNG satırı', donem: 'Dönem Ft',
    hesapAd: 'Hesap adı', satisAd: 'Satış veri grubu adı', limitler: 'Tüketim limitleri', botasBos: 'Botaş fiyatı boş', kontrolOnay: 'Veri kontrolü onayı', yetki: 'Yetki', rol: 'Rol', pin: 'PIN',
  };
  const ALAN = {
    s1: '1. Sm3', s2: '2. Sm3', s: 'Sm3', matrah: 'Elle matrah', indirim: 'İndirim', tutar: 'Elle tutar', sm3: 'Elle Sm3', f1: 'Botaş fiyatı',
    o1: 'ÖTV', f2: '2. fiyat', o2: '2. ÖTV', odendi: 'Ödendi', tarih: 'Tarih', endeks: 'TÜFE endeksi', degisim: 'TÜFE %', gs: 'Giden Sm3', ds: 'Düzeltilen Sm3',
    gt: 'Giden TL', dt: 'Düzeltilen TL', odeme: 'Ödeme durumu', durum: 'Durum', fd: 'Fatura düzenleyecek', kod: 'Fatura kod', ted: 'Tedarikçi',
    sirket: 'Şirket', mDonem: 'Maliyet dönemi', donem: 'Gaz dönemi', aktif: 'Aktif', ad: 'Ad', renk: 'Renk', unvan: 'Tam ünvan', vd: 'Vergi dairesi', vkn: 'Vergi no', iban: 'IBAN', adres: 'Adres', tel: 'Telefon', faks: 'Faks', eposta: 'E-posta', grup: 'Grup', sira: 'Sıra', sk: 'Şirket kodu', cari: 'Cari kod', gaz: 'Gaz türü', hesap: '153 hesabı', hesapB: '153 hesabı (Serbest)', hesap621: '621 hesabı', hesap621B: '621 hesabı (Serbest)', hesap740: '740 hesabı', liste: 'Liste', tt: 'Tarife tipi', hs: 'Hesap sınıfı', fs: 'Fark Sm3', ft: 'Fark TL', fatura: 'Fatura',
  };
  function elemanAdi(x) {
    if (!x || typeof x !== 'object') return '';
    if (x.satir !== undefined) { const f = u.faturaAlt(x.satir, x.kat); return u.amac(x.kat || x.satir).ad + (f ? ' · ' + f : ''); }
    if (x.lok !== undefined) { const l = GT.h ? GT.h.lokasyon(x.lok) : null; return (l ? l.lokasyon + ' (' + l.sirket + ', ' + l.ted + ')' : x.lok) + (x.konu && x.konu !== 'Dönem Ft' ? ' · ' + x.konu : ''); }
    if (x.sirket !== undefined && x.ted !== undefined) return 'Revize ' + x.sirket + ' · ' + x.ted + (x.donem ? ' · ' + u.ayKisa(x.donem) : '');
    if (x.ay !== undefined) return u.ayAd(x.ay);
    if (x.kat !== undefined) return u.amac(x.kat).ad;
    if (x.ad !== undefined) return x.ad;
    return '';
  }
  /** kok: yolun ait olduğu veri (eski ya da yeni); okunur "Botaş › Konya › Konut 0-... › 1. Sm3" */
  function etiket(yol, kok, kok2) {
    const parcalar = [];
    let c = kok, c2 = kok2;
    yol.forEach((p, i) => {
      const s = adim(c, p), s2 = adim(c2, p);
      if ((p && typeof p === 'object') || typeof p === 'number') parcalar.push(elemanAdi(s !== undefined ? s : s2) || (typeof p === 'number' ? '#' + (p + 1) : ''));
      else if (i === 0) parcalar.push(BOLUM[p] || p);
      else if (p === 'm') { /* kategori miktarları: kategori adı sonraki parçada */ }
      else if (p === 'endeks' && yol[0] === 'ufe') parcalar.push('Yİ-ÜFE endeksi');
      else if (i === 2 && ['endeksElle', 'limitler'].includes(yol[0]) && /^\d{4}-\d\d$/.test(p)) parcalar.push(u.ayAd(p));
      else if (i === 1 && (yol[0] === 'botasFiyat' || yol[0] === 'botasBos')) parcalar.push(u.amac(p).ad);
      else if (i === 1 && ['botas', 'takip'].includes(yol[0])) parcalar.push(p);
      else if (i && yol[i - 1] === 'm') parcalar.push(u.amac(p).ad);
      else if (i === 1 && ['hizmet', 'fiyatOzel'].includes(yol[0])) parcalar.push(lokAdi(p));
      else if (i === 1 && yol[0] === 'odeme') parcalar.push(odemeAdi(p));
      else if (i === 3 && yol[0] === 'kullanicilar') parcalar.push(GT.yetki.ad(p));
      else parcalar.push(BOLUM[p] || ALAN[p] || p);
      c = s; c2 = s2;
    });
    return parcalar.filter(Boolean).join(' › ');
  }
  function lokAdi(id) { const l = GT.h ? GT.h.lokasyon(id) : null; return l ? l.lokasyon + ' (' + l.sirket + ')' : id; }
  function odemeAdi(k) { const p = String(k).split('|'); return p[0] === 'botas' ? `Botaş ${p[1]} ${+p[2] + 1}. taksit` : p[0] === 'cng' ? `LNG/CNG ${p[1]}` : k; }
  /** yol: farkın yeri; kullanıcı kaydında PIN gizlenir, rol ve yetki okunur yazılır (v84) */
  function degerYazi(v, yol) {
    if (yol && yol[0] === 'kullanicilar' && v !== undefined) { if (yol[2] === 'pin') return '••••'; if (yol[2] === 'rol') return GT.yetki.ROL[v] ? GT.yetki.ROL[v].ad : v; if (yol[2] === 'yetki' && typeof v === 'string') return GT.yetki.yazi(v); }
    if (v === undefined || v === null || v === '') return '—';
    if (typeof v === 'number') return u.fmt(v, 6).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '');
    if (typeof v === 'boolean') return v ? 'Evet' : 'Hayır';
    if (typeof v === 'object') { const a = elemanAdi(v); return a ? '[' + a + ']' : Array.isArray(v) ? `[${v.length} öğe]` : '{…}'; }
    return String(v);
  }

  GT.fark = { bul, al, yaz, anahtar, etiket, degerYazi, odemeAdi };
})();
