/* Fiyat–Miktar etkisi: iki ay arasındaki tutar değişimini Sm3 (miktar), birim fiyat ve etkileşim etkilerine ayırır.
   Miktar etkisi = ΔSm3 × eski fiyat · Fiyat etkisi = eski Sm3 × Δfiyat · Etkileşim = ΔSm3 × Δfiyat
   Toplam = Miktar + Fiyat + Etkileşim = yeni tutar − eski tutar (kalem bazında: Botaş satır/kademe, LNG/CNG lokasyon/kategori) */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const RENK = { artis: '#f47230', azalis: '#257de0', uc: '#5b6b7f' };

  function durum() {
    const d = (GT.app.durum.analiz = GT.app.durum.analiz || {});
    if (!d.kapsam) d.kapsam = 'botas';
    if (!d.kiyas) d.kiyas = 'onceki';
    if (!d.kirilim) d.kirilim = 'sirket';
    if (d.sirket === undefined) d.sirket = '';
    if (d.simQ === undefined) d.simQ = 0;
    if (d.simP === undefined) d.simP = 0;
    return d;
  }

  /** Bir ayın kalemleri: { anahtar, sirket, kademe, ted, Q, V, gaz, otv, hizmet } (V: KDV hariç tutar) */
  function kalemler(ay, kapsam) {
    const h = GT.h, l = [];
    if (kapsam !== 'cng') {
      for (const s of h.sirketler()) {
        for (const x of h.botasDonem(ay, s.ad).satirlar) {
          if (x.tip === 'Taşıma') continue;
          const Q = x.s1 + x.s2, V = x.matrah - x.indirim;
          if (!Q && !V) continue;
          const hz = x.p1 - x.f1 - x.o1;
          l.push({ anahtar: `B|${s.ad}|${x.satir}|${x.kat}`, kaynak: 'Botaş', sirket: s.ad, kademe: x.kat, ted: 'BOTAŞ', Q, V, gaz: Q ? (x.s1 * x.f1 + x.s2 * x.f2) / Q : 0, otv: Q ? (x.s1 * x.o1 + x.s2 * x.o2) / Q : 0, hizmet: hz });
        }
      }
    }
    if (kapsam !== 'botas') {
      for (const r of h.cngAy(ay)) {
        if (r.revize) continue;
        const sirket = r.lok.sirket || '—', ted = r.lok.ted || '';
        if (r.elle) { if (r.T || r.U) l.push({ anahtar: `C|${r.row.lok}|*`, kaynak: 'LNG/CNG', sirket, kademe: 'Elle tutar', ted, Q: r.T, V: r.U, gaz: 0, otv: 0, hizmet: 0 }); continue; }
        for (const k of Object.keys(r.miktar)) {
          const q = r.miktar[k];
          if (!q) continue;
          const f = h.cngFiyat(r.fiyatAy, r.row.lok, k);
          l.push({ anahtar: `C|${r.row.lok}|${k}`, kaynak: 'LNG/CNG', sirket, kademe: k, ted, Q: q, V: q * r.fiyat[k], gaz: f.ozel ? 0 : f.botas, otv: f.ozel ? 0 : f.otv, hizmet: f.ozel ? 0 : f.hizmet });
        }
      }
    }
    return l;
  }

  /** İki ayın kalemlerini eşleştirip etkileri hesaplar */
  function ayristir(ay0, ay1, kapsam, sirket) {
    const k0 = kalemler(ay0, kapsam).filter((x) => !sirket || x.sirket === sirket);
    const k1 = kalemler(ay1, kapsam).filter((x) => !sirket || x.sirket === sirket);
    const m = new Map();
    const ekle = (x, i) => {
      if (!m.has(x.anahtar)) m.set(x.anahtar, { anahtar: x.anahtar, kaynak: x.kaynak, sirket: x.sirket, kademe: x.kademe, ted: x.ted, a: [null, null] });
      const e = m.get(x.anahtar);
      // aynı anahtar birden çok kez gelirse (ör. aynı lokasyon iki satır) topla
      if (e.a[i]) { const o = e.a[i]; const Q = o.Q + x.Q; const w = (f) => (Q ? (o[f] * o.Q + x[f] * x.Q) / Q : 0); e.a[i] = { Q, V: o.V + x.V, gaz: w('gaz'), otv: w('otv'), hizmet: w('hizmet') }; }
      else e.a[i] = x;
    };
    k0.forEach((x) => ekle(x, 0)); k1.forEach((x) => ekle(x, 1));
    const sonuc = [];
    for (const e of m.values()) {
      const a = e.a[0] || { Q: 0, V: 0, gaz: 0, otv: 0, hizmet: 0 }, b = e.a[1] || { Q: 0, V: 0, gaz: 0, otv: 0, hizmet: 0 };
      const r = { ...e, Q0: a.Q, Q1: b.Q, V0: a.V, V1: b.V, M: 0, F: 0, E: 0, fGaz: 0, fOtv: 0, fHiz: 0, fDiger: 0, yeni: false };
      if (a.Q > 0 && b.Q > 0) {
        const P0 = a.V / a.Q, P1 = b.V / b.Q, dQ = b.Q - a.Q, dP = P1 - P0;
        r.M = dQ * P0; r.F = a.Q * dP; r.E = dQ * dP;
        r.fGaz = a.Q * (b.gaz - a.gaz); r.fOtv = a.Q * (b.otv - a.otv); r.fHiz = a.Q * (b.hizmet - a.hizmet);
        r.fDiger = r.F - r.fGaz - r.fOtv - r.fHiz;
      } else {
        r.M = b.V - a.V; r.yeni = true; // kalem yeni eklendi / çıktı: tamamı miktar etkisi
      }
      sonuc.push(r);
    }
    return sonuc;
  }
  /** Kalemleri toplar. Miktar etkisi ikiye ayrılır:
      Hacim (H)    = ΔtoplamSm3 × eski ortalama fiyat  → kademe dağılımı aynı kalsaydı
      Karışım (K)  = Miktar − Hacim                    → Sm3'ün ucuz/pahalı kademeler arasında kayması */
  function topla(l) {
    const t = { Q0: 0, Q1: 0, V0: 0, V1: 0, M: 0, F: 0, E: 0, fGaz: 0, fOtv: 0, fHiz: 0, fDiger: 0 };
    for (const x of l) for (const k of Object.keys(t)) t[k] += x[k];
    t.P0 = t.Q0 ? t.V0 / t.Q0 : null; t.P1 = t.Q1 ? t.V1 / t.Q1 : null;
    t.H = t.Q0 ? (t.Q1 - t.Q0) * t.P0 : t.M;
    t.K = t.M - t.H;
    t.dQ = t.Q0 ? t.Q1 / t.Q0 - 1 : null; t.dP = t.P0 && t.P1 !== null ? t.P1 / t.P0 - 1 : null; t.dV = t.V0 ? t.V1 / t.V0 - 1 : null;
    return t;
  }
  /** Rapor sayfası aynı ayrıştırmayı kullanır ("neden değişti" köprüsü) */
  GT.analiz = { kalemler, ayristir, topla };

  // ---------------- çizimler ----------------
  const isaretli = (v, d = 0) => (v > 0.5 ? '+' : v < -0.5 ? '−' : '') + u.fmt(Math.abs(v), d);
  /** Şelale: eski tutar → miktar → fiyat → etkileşim → yeni tutar */
  function selale(t, ay0, ay1) {
    const adimlar = [
      { ad: u.ayKisa(ay0), v: t.V0, uc: true, ipucu: 'Karşılaştırılan ay tutarı' },
      { ad: 'Hacim (Sm3)', v: t.H, ipucu: 'Toplam Sm3 değişimi × eski ortalama fiyat (kullanım amacı dağılımı aynı kalsaydı)' },
      { ad: 'Kullanım amacı karışımı', v: t.K, ipucu: 'Sm3\'ün ucuz/pahalı kullanım amaçları arasında kayması (ör. kışın konut payı artınca ortalama fiyat düşer)' },
      { ad: 'Fiyat', v: t.F, ipucu: 'Eski Sm3 × Δbirim fiyat (kullanım amacı bazında)' },
      { ad: 'Etkileşim', v: t.E, ipucu: 'ΔSm3 × Δbirim fiyat (ikisi birlikte değişince)' },
      { ad: u.ayKisa(ay1), v: t.V1, uc: true, ipucu: 'Seçili ay tutarı' },
    ];
    const W = 700, H = 230, ust = 26, alt = 34, sol = 8;
    let kum = 0;
    const kutular = adimlar.map((a) => { if (a.uc) { kum = a.v; return { a, y0: 0, y1: a.v }; } const y0 = kum; kum += a.v; return { a, y0, y1: kum }; });
    const max = Math.max(...kutular.map((k) => Math.max(k.y0, k.y1)), 1);
    const min = Math.min(0, ...kutular.map((k) => Math.min(k.y0, k.y1)));
    const yS = (v) => ust + (H - alt - ust) * (1 - (v - min) / (max - min || 1));
    const bant = (W - sol * 2) / adimlar.length, gen = Math.min(64, bant * 0.56);
    let s = `<svg viewBox="0 0 ${W} ${H}" class="selale" role="img" aria-label="Tutar değişiminin miktar, fiyat ve etkileşim etkilerine ayrışması">`;
    s += `<line x1="0" x2="${W}" y1="${yS(0)}" y2="${yS(0)}" class="eksen"/>`;
    kutular.forEach((k, i) => {
      const x = sol + i * bant + (bant - gen) / 2;
      const yA = yS(Math.max(k.y0, k.y1)), yB = yS(Math.min(k.y0, k.y1));
      const h = Math.max(1, yB - yA);
      const renk = k.a.uc ? RENK.uc : k.a.v >= 0 ? RENK.artis : RENK.azalis;
      const r = Math.min(4, h / 2);
      s += `<g class="sel-adim" data-ipucu="${u.esc(k.a.ad + ': ' + (k.a.uc ? u.fmt(k.a.v, 0) : isaretli(k.a.v)) + ' TL · ' + k.a.ipucu)}">`;
      s += `<rect x="${x - 6}" y="0" width="${gen + 12}" height="${H}" fill="transparent"/>`;
      s += `<rect x="${x}" y="${yA}" width="${gen}" height="${h}" rx="${r}" fill="${renk}"/>`;
      if (i < kutular.length - 1) { const yN = yS(k.y1); s += `<line x1="${x + gen}" x2="${x + bant}" y1="${yN}" y2="${yN}" class="bag"/>`; }
      s += `<text x="${x + gen / 2}" y="${yA - 6}" class="deger" text-anchor="middle">${k.a.uc ? u.fmtKisa(k.a.v) : (k.a.v >= 0 ? '+' : '−') + u.fmtKisa(Math.abs(k.a.v))}</text>`;
      s += `<text x="${x + gen / 2}" y="${H - 12}" class="etiket" text-anchor="middle">${u.esc(k.a.ad)}</text></g>`;
    });
    return s + '</svg>';
  }

  function simulasyon(kap, t, dr, ay1) {
    const V = t.V1;
    const k = u.el(`<div class="kart sim-kart"><h3>🎚 Ne olur? <span class="soluk kucuk">${u.ayAd(ay1)} tutarı üzerinden: Sm3 ve fiyat birlikte değişirse</span></h3>
      <div class="sim-ust">
        <label>Sm3 değişimi <b class="simQ"></b><input type="range" min="-30" max="30" step="1" name="q" value="${dr.simQ}"></label>
        <label>Birim fiyat değişimi <b class="simP"></b><input type="range" min="-30" max="30" step="1" name="p" value="${dr.simP}"></label>
      </div>
      <div class="sim-sonuc"></div>
      <h4>Duyarlılık tablosu <span class="soluk kucuk">tutar değişimi (TL); satır: Sm3, sütun: fiyat</span></h4>
      <div class="sim-tablo"></div></div>`);
    const ciz = () => {
      const q = dr.simQ / 100, p = dr.simP / 100;
      k.querySelector('.simQ').textContent = (q > 0 ? '+' : '') + dr.simQ + '%';
      k.querySelector('.simP').textContent = (p > 0 ? '+' : '') + dr.simP + '%';
      const M = V * q, F = V * p, E = V * q * p, T = M + F + E;
      k.querySelector('.sim-sonuc').innerHTML = `<div class="sim-kutular">
        <div><span>Miktar etkisi</span><b class="${M > 0 ? 'artis' : M < 0 ? 'azalis' : ''}">${isaretli(M)}</b></div>
        <div><span>Fiyat etkisi</span><b class="${F > 0 ? 'artis' : F < 0 ? 'azalis' : ''}">${isaretli(F)}</b></div>
        <div><span>Etkileşim</span><b class="${E > 0 ? 'artis' : E < 0 ? 'azalis' : ''}">${isaretli(E)}</b></div>
        <div class="toplam"><span>Yeni tutar</span><b>${u.fmt(V + T, 0)}</b><i>${isaretli(T)} TL · ${u.fmtYuzde(V ? T / V : 0, 1)}</i></div></div>
        <p class="kucuk soluk">Etkileşim, iki değişimin çarpımından doğan ek tutardır: Sm3 %${Math.abs(dr.simQ)} ve fiyat %${Math.abs(dr.simP)} birlikte ${q * p >= 0 ? 'arttığında/azaldığında tutar ayrı ayrı toplamdan fazla' : 'ters yönde değiştiğinde tutar ayrı ayrı toplamdan az'} değişir.</p>`;
      const adim = [-10, -5, 0, 5, 10];
      const enBuyuk = Math.abs(V * 0.21);
      let h = '<table class="grid ro duyarlilik"><thead><tr><th class="sabit">Sm3 \\ Fiyat</th>' + adim.map((x) => `<th class="sag">${x > 0 ? '+' : ''}${x}%</th>`).join('') + '</tr></thead><tbody>';
      for (const a of adim) {
        h += `<tr><th class="sabit">${a > 0 ? '+' : ''}${a}%</th>`;
        for (const b of adim) {
          const d = V * ((1 + a / 100) * (1 + b / 100) - 1);
          const o = Math.min(1, Math.abs(d) / (enBuyuk || 1));
          const renk = d > 0 ? `rgba(244,114,48,${(0.12 + o * 0.55).toFixed(2)})` : d < 0 ? `rgba(37,125,224,${(0.12 + o * 0.55).toFixed(2)})` : 'transparent';
          h += `<td class="sag ${a === dr.simQ && b === dr.simP ? 'secili' : ''}" style="background:${renk}" data-v="${d}" title="Sm3 ${a}% · fiyat ${b}% → ${isaretli(d)} TL (etkileşim ${isaretli(V * a * b / 10000)})">${d ? (d > 0 ? '+' : '−') + u.fmtKisa(Math.abs(d)) : '0'}</td>`;
        }
        h += '</tr>';
      }
      k.querySelector('.sim-tablo').innerHTML = GT.grid.sar(h + '</tbody></table>');
    };
    k.addEventListener('input', (e) => { if (e.target.name === 'q') dr.simQ = +e.target.value; if (e.target.name === 'p') dr.simP = +e.target.value; ciz(); });
    ciz();
    kap.appendChild(k);
  }

  /** Son aylar: her ay bir önceki aya göre ayrışma */
  function aylikAyrisma(kap, dr, ay) {
    const aylar = GT.store.veriAylari().filter((a) => a <= ay).slice(-12);
    const satir = [];
    for (let i = 1; i < aylar.length; i++) {
      const t = topla(ayristir(aylar[i - 1], aylar[i], dr.kapsam, dr.sirket));
      satir.push({ ay: aylar[i], onceki: aylar[i - 1], ...t, dV_: t.V1 - t.V0 });
    }
    satir.reverse();
    kap.appendChild(u.el(`<div class="kart"><h3>🗓 Aylık ayrışma <span class="soluk kucuk">her ay bir önceki aya göre · KDV hariç TL</span></h3>${GT.grid.tabloHtml([
      { b: 'Ay', f: (r) => `${u.ayKisa(r.ay)} (önceki: ${u.ayKisa(r.onceki)})` },
      { b: 'Sm3 değişimi', f: (r) => r.dQ, tip: 'num', html: (r) => (r.dQ === null ? '' : u.fmtYuzde(r.dQ, 1)) },
      { b: 'Birim fiyat değişimi', f: (r) => r.dP, tip: 'num', html: (r) => (r.dP === null ? '' : u.fmtYuzde(r.dP, 1)) },
      { b: 'Tutar değişimi', k: 'dV_', tip: 'num', d: 0 },
      { b: 'Hacim etkisi', k: 'H', tip: 'num', d: 0 },
      { b: 'Kullanım amacı karışımı', k: 'K', tip: 'num', d: 0 },
      { b: 'Fiyat etkisi', k: 'F', tip: 'num', d: 0 },
      { b: 'Etkileşim', k: 'E', tip: 'num', d: 0 },
      { b: 'Fiyat: Botaş gaz', k: 'fGaz', tip: 'num', d: 0 },
      { b: 'Fiyat: hizmet (TÜFE)', k: 'fHiz', tip: 'num', d: 0 },
    ], satir, { bos: 'Karşılaştırma için en az iki ay veri gerekir' })}</div>`));
  }

  GT.sayfalar.analiz = {
    ciz(kap, ay) {
      const app = GT.app, h = GT.h, dr = durum();
      app.baslik(kap, 'Fiyat–Miktar Etkisi', 'Tutar değişiminin ne kadarı Sm3 hacminden, ne kadarı kullanım amacı karışımından, ne kadarı birim fiyattan ve ne kadarı ikisinin birlikte değişmesinden (etkileşim) geliyor · KDV hariç, taşıma hariç');
      const veri = GT.store.veriAylari().filter((a) => a < ay);
      const gecenYil = u.ayKaydir(ay, -12);
      let ay0 = dr.kiyas === 'onceki' ? veri[veri.length - 1] : dr.kiyas === 'yil' ? gecenYil : dr.kiyasAy;
      const ar = u.el(`<div class="cizgi-ara analiz-ara">
        <div class="oz-sekme" data-ad="kapsam"><button data-v="botas">🔥 Botaş</button><button data-v="cng">🚚 LNG/CNG</button><button data-v="hepsi">Σ Toplam</button></div>
        <label>Karşılaştır <select name="kiyas"><option value="onceki">Önceki ay</option><option value="yil">Geçen yılın aynı ayı</option><option value="sec">Ay seç…</option></select></label>
        ${dr.kiyas === 'sec' ? `<label>Ay <select name="kiyasAy">${u.secenekler(veri.slice().reverse().map((a) => ({ v: a, y: u.ayAd(a) })), dr.kiyasAy)}</select></label>` : ''}
        <label>Kırılım <select name="kirilim"><option value="sirket">Şirket</option><option value="kademe">Kullanım amacı</option>${dr.kapsam !== 'botas' ? '<option value="ted">Tedarikçi</option>' : ''}</select></label>
        <label>Şirket <select name="sirket">${u.secenekler(h.sirketler().map((s) => s.ad), dr.sirket, 'Tümü')}</select></label></div>`);
      u.$$('[data-ad=kapsam] button', ar).forEach((b) => b.classList.toggle('aktif', b.dataset.v === dr.kapsam));
      ar.querySelector('[name=kiyas]').value = dr.kiyas;
      ar.querySelector('[name=kirilim]').value = dr.kirilim;
      ar.addEventListener('click', (e) => { const b = e.target.closest('[data-ad=kapsam] button'); if (b) { dr.kapsam = b.dataset.v; if (dr.kapsam === 'botas' && dr.kirilim === 'ted') dr.kirilim = 'sirket'; app.ciz(); } });
      ar.addEventListener('change', (e) => { const t = e.target; dr[t.name] = t.value; if (t.name === 'kiyas' && t.value === 'sec' && !dr.kiyasAy) dr.kiyasAy = veri[veri.length - 1]; app.ciz(); });
      kap.appendChild(ar);
      if (!ay0 || !GT.S.donem[ay0]) { kap.appendChild(u.el(`<div class="uyari-kutu">Karşılaştırılacak ay için veri yok${dr.kiyas === 'yil' ? ` (${u.ayAd(gecenYil)})` : ''}. Başka bir karşılaştırma seçin.</div>`)); return; }

      const liste = ayristir(ay0, ay, dr.kapsam, dr.sirket);
      const t = topla(liste);
      const yuzde = (v) => (v === null ? '—' : (v >= 0 ? '+' : '−') + u.fmtYuzde(Math.abs(v), 1));
      const etki = (ad, v, aciklama, sinif) => `<div class="ozet-kart ${sinif || ''}"><div class="et">${ad}</div><div class="deger ${v > 0.5 ? 'artis' : v < -0.5 ? 'azalis' : ''}">${isaretli(v)}</div><div class="alt">${aciklama}</div></div>`;
      kap.appendChild(u.el(`<div class="kartlar etki-kartlar">
        <div class="ozet-kart"><div class="et">${u.ayAd(ay0)}</div><div class="deger">${u.fmt(t.V0, 0)}</div><div class="alt">${u.fmt(t.Q0, 0)} Sm3 · ${t.P0 === null ? '—' : u.fmt(t.P0, 4)} TL/Sm3</div></div>
        ${etki('Hacim (Sm3) etkisi', t.H, `toplam Sm3 ${yuzde(t.dQ)} · eski ortalama fiyatla`)}
        ${etki('Kullanım amacı karışımı', t.K, 'Sm3 ucuz/pahalı kullanım amaçları arasında kaydı')}
        ${etki('Fiyat etkisi', t.F, `birim fiyatlar · ort. fiyat ${yuzde(t.dP)}`)}
        ${etki('Etkileşim', t.E, 'Sm3 ve fiyat birlikte değişince')}
        <div class="ozet-kart vurgu-kirmizi"><div class="et">${u.ayAd(ay)}</div><div class="deger">${u.fmt(t.V1, 0)}</div><div class="alt">${isaretli(t.V1 - t.V0)} TL (${yuzde(t.dV)}) · ${u.fmt(t.Q1, 0)} Sm3</div></div>
      </div>`));

      const iz = u.el('<div class="izgara2 genis-sol"></div>');
      const sk = u.el(`<div class="kart selale-kart"><h3>🪜 Değişimin kaynakları <span class="soluk kucuk">${u.ayAd(ay0)} → ${u.ayAd(ay)}</span></h3>${selale(t, ay0, ay)}
        <div class="lejant"><span><i style="background:${RENK.uc}"></i>Ay tutarı</span><span><i style="background:${RENK.artis}"></i>Artıran</span><span><i style="background:${RENK.azalis}"></i>Azaltan</span></div><div class="sel-ipucu gizli"></div></div>`);
      sk.addEventListener('mousemove', (e) => { const g = e.target.closest('.sel-adim'); const ip = sk.querySelector('.sel-ipucu'); if (!g) { ip.classList.add('gizli'); return; } ip.textContent = g.dataset.ipucu; const r = sk.getBoundingClientRect(); ip.style.left = Math.min(r.width - 220, e.clientX - r.left + 10) + 'px'; ip.style.top = (e.clientY - r.top - 44) + 'px'; ip.classList.remove('gizli'); });
      sk.addEventListener('mouseleave', () => sk.querySelector('.sel-ipucu').classList.add('gizli'));
      iz.appendChild(sk);
      const fk = [
        { ad: 'Botaş gaz fiyatı', v: t.fGaz, a: 'Botaş birim fiyat değişimi' },
        { ad: 'ÖTV', v: t.fOtv, a: 'ÖTV birim değişimi' },
        { ad: 'Hizmet bedeli (TÜFE)', v: t.fHiz, a: `n-2 TÜFE ile güncellenen hizmet bedeli` },
        { ad: 'Diğer (elle tutar, indirim)', v: t.fDiger, a: 'Elle girilen tutar / indirim farkı' },
      ];
      const enb = Math.max(...fk.map((x) => Math.abs(x.v)), 1);
      iz.appendChild(u.el(`<div class="kart"><h3>🔎 Fiyat etkisinin kaynağı <span class="soluk kucuk">toplam ${isaretli(t.F)} TL</span></h3>
        <div class="cubuk-liste">${fk.map((x) => `<div class="cl-satir" title="${u.esc(x.a)}"><span class="ad">${x.ad}</span><span class="cubuk-yer"><i style="width:${(Math.abs(x.v) / enb) * 100}%;background:${x.v >= 0 ? RENK.artis : RENK.azalis}"></i></span><b class="${x.v > 0.5 ? 'artis' : x.v < -0.5 ? 'azalis' : ''}">${isaretli(x.v)}</b></div>`).join('')}</div>
        <p class="kucuk soluk">Birim fiyat = Botaş gaz fiyatı + ÖTV + hizmet bedeli. Hizmet bedeli her ay 2 önceki ayın TÜFE değişimiyle artar.</p></div>`));
      kap.appendChild(iz);

      // kırılım tablosu
      const anahtar = dr.kirilim === 'kademe' ? 'kademe' : dr.kirilim === 'ted' ? 'ted' : 'sirket';
      const gruplar = new Map();
      for (const x of liste) { const k = x[anahtar] || '—'; if (!gruplar.has(k)) gruplar.set(k, []); gruplar.get(k).push(x); }
      const sira = new Map(h.sirketler().map((s, i) => [s.ad, i]));
      const satirlar = Array.from(gruplar.entries()).map(([ad, l]) => ({ ad: anahtar === 'kademe' && ad !== '—' && ad !== 'Elle tutar' ? u.amac(ad).ad : ad, ...topla(l) })).sort((a, b) => (anahtar === 'sirket' ? (sira.has(a.ad) ? sira.get(a.ad) : 99) - (sira.has(b.ad) ? sira.get(b.ad) : 99) : Math.abs(b.V1 - b.V0) - Math.abs(a.V1 - a.V0)));
      const baslik = { sirket: 'Şirket', kademe: 'Kullanım amacı', ted: 'Tedarikçi' }[anahtar];
      const pct = (k) => (r) => (r[k] === null ? '' : u.fmtYuzde(r[k], 1));
      kap.appendChild(u.el(`<div class="kart"><h3>📋 ${baslik} bazında ayrışma <span class="soluk kucuk">${u.ayAd(ay0)} → ${u.ayAd(ay)} · KDV hariç TL</span></h3>${GT.grid.tabloHtml([
        { b: baslik, k: 'ad', html: (r) => (r.toplam ? '<b>Toplam</b>' : anahtar === 'sirket' ? `<span class="renk-nokta" style="--renk:${u.sirketRenk(r.ad)}"></span>${u.esc(r.ad)}` : u.esc(r.ad)) },
        { b: `Sm3 ${u.ayKisa(ay)}`, k: 'Q1', tip: 'num', d: 0 }, { b: `Sm3 ${u.ayKisa(ay0)}`, k: 'Q0', tip: 'num', d: 0 }, { b: 'Sm3 Δ%', k: 'dQ', html: pct('dQ'), sinif: 'sag' },
        { b: `Fiyat ${u.ayKisa(ay)}`, k: 'P1', tip: 'num', d: 4, top: false }, { b: `Fiyat ${u.ayKisa(ay0)}`, k: 'P0', tip: 'num', d: 4, top: false }, { b: 'Fiyat Δ%', k: 'dP', html: pct('dP'), sinif: 'sag' },
        { b: `Tutar ${u.ayKisa(ay)}`, k: 'V1', tip: 'num', d: 0 }, { b: `Tutar ${u.ayKisa(ay0)}`, k: 'V0', tip: 'num', d: 0 },
        { b: 'Hacim etkisi', k: 'H', tip: 'num', d: 0 }, { b: 'Kullanım amacı karışımı', k: 'K', tip: 'num', d: 0 }, { b: 'Fiyat etkisi', k: 'F', tip: 'num', d: 0 }, { b: 'Etkileşim', k: 'E', tip: 'num', d: 0 },
        { b: 'Toplam Δ', f: (r) => r.V1 - r.V0, tip: 'num', d: 0 },
      ], satirlar, { altSatirlar: [{ satir: { ad: 'Toplam', toplam: true, ...t }, sinif: 'ara-toplam' }], satirRenk: anahtar === 'sirket' ? (r) => u.sirketRenk(r.ad) : undefined })}
        <p class="kucuk soluk"><b>Kullanım amacı karışımı:</b> fiyatlar değişmese de Sm3 ucuz kullanım amacına (ör. kışın konut) kayınca ortalama fiyat düşer, pahalıya kayınca yükselir. Toplam satırı tüm kapsam üzerinden hesaplanır; şirketler arası kayma da karışıma dahildir. Yeni eklenen ya da o ay alışı olmayan kalemler karışıma yazılır.</p></div>`));

      simulasyon(kap, t, dr, ay);
      aylikAyrisma(kap, dr, ay);
    },
  };
})();
