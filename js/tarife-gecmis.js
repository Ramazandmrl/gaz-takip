/* Gaz Takip Programı - Fiyatlar › "Botaş fiyat geçmişi" sekmesi
   v65 (kullanıcı istedi: baştan, derli toplu):
   - Üstte kullanım amaçları yan yana; başta Konut, Kademe 1, Kademe 2. Açılışta hepsi seçili; birden çok seçilebilir
     ("Hepsi" seçiliyken tıklanan tek başına kalır, sonraki tıklamalar ekler / çıkarır).
   - Kullanılmayan (kapanmış) kullanım amaçları aynı sırada "Kullanılmayanlar" düğmesiyle açılır; altlarında geçerli oldukları dönem yazar.
   - Altta tek tablo: sütunlar seçilen kullanım amaçları, satırlar geçerlilik tarihleri (ay yıl, en yeni üstte).
     O tarihte değişen fiyat koyu ve altında önceki fiyata göre oranı; değişmeyen soluk (o tarihte geçerli olan fiyat).
   Ana sayfadaki "Hızlı bilgi" fiyat penceresi tarife.js'teki eski ekranı kullanır. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, T = GT.tarife, BR = GT.birim;
  const { ayYil, tarihYazi, oran, oranYazi, degerTd, tablo, payHucre, sayfaModeli, yokKutu, D, sakla } = T.ic;
  const ALAN = T.ALAN;
  const SIRA = ['konut', 'kademe1', 'kademe2', 'konut2', 'sehit', 'elektrik', 'ekmek', 'ibadethane', 'konaklama', 'osb1', 'osb1k', 'osb2', 'kompozit'];
  const kok = (s) => s.id.replace(/^cng-/, '');
  const sirasi = (s) => (SIRA.includes(kok(s)) ? SIRA.indexOf(kok(s)) : 40) * 2 + (s.grup === 'cng' ? 1 : 0);
  // seçim oturum boyunca durur; program her açılışta "Hepsi" ile başlar. SEC: null = hepsi, yoksa seçilen kimlikler
  let SEC = null, KUL = false;

  /** CNG fiyatı boru hattı fiyatından hiç ayrılmadıysa ayrı sütun olmaz */
  function cngFarkli(s, son) {
    const b = T.seriler().find((x) => x.grup !== 'cng' && x.id === kok(s));
    if (!b) return true;
    const m = new Map(T.aylar(b, 'f1', son).map((x) => [x.ay, x.v]));
    return T.aylar(s, 'f1', son).some((x) => !m.has(x.ay) || Math.abs(m.get(x.ay) - x.v) > 2e-6);
  }
  function listeler(son) {
    const tum = T.seriler().filter((s) => { const l = T.olaylar(s, 'f1'); return l.length && l[0].t <= son + '-31' && (s.grup !== 'cng' || cngFarkli(s, son)); })
      .sort((a, b) => sirasi(a) - sirasi(b));
    const kapandi = (s) => s.grup === 'kapali' || !!(s.bit && s.bit.slice(0, 7) < son);
    return { acik: tum.filter((s) => !kapandi(s)), kapali: tum.filter(kapandi) };
  }
  /** Kapanan kullanım amacının geçerli olduğu dönem: "Eki 2022 – Tem 2024" */
  const donemi = (s) => { const l = T.olaylar(s, 'f1'); return l.length ? `${ayYil(l[0].t)} – ${ayYil(s.bit || l[l.length - 1].t)}` : ''; };
  const ad = (s) => u.amac(s.ad);

  /** Tablo: S = [{ s, ol, kapali, donem }] */
  function tabloYap(S, son) {
    const bas = BR.bas(4), sinir = son + '-31';
    const tarih = new Map();
    for (const x of S) for (const e of x.ol) if (e.t <= sinir) tarih.set(e.t, tarih.get(e.t) === false ? false : !!e.gunsuz);
    const liste = Array.from(tarih.keys()).sort().reverse();
    const al = (x, t) => { let z = null; for (const e of x.ol) if (e.t <= t) z = e; else break; return z && x.s.bit && t > x.s.bit ? null : z; };
    const yazi = (t) => tarihYazi({ t, gunsuz: tarih.get(t) });
    const yilBasi = (i) => i === 0 || liste[i - 1].slice(0, 4) !== liste[i].slice(0, 4);
    const hucre = (x, t) => {
      const e = al(x, t);
      if (!e) return { e: null };
      const d = e.t === t, v = BR.al(e.v), o = d ? (e.o === null ? null : BR.al(e.o)) : v;
      return { e, d, v, o };
    };
    const ipucu = (x, t, h) => {
      const a = ad(x.s).ad;
      if (!h.d) return `${a}: ${tarihYazi(h.e)} tarihinden beri ${u.fmt(h.v, 6)} ${BR.tek()}`;
      return h.o === null ? `${a}: ${yazi(t)} ilk kayıt ${u.fmt(h.v, 6)} ${BR.tek()}` : `${a} · ${yazi(t)}: ${u.fmt(h.o, 6)} → ${u.fmt(h.v, 6)} ${BR.tek()} (${oranYazi(oran(h.o, h.v))})`;
    };
    const th = S.map((x) => { const a = ad(x.s); return `<th class="${x.kapali ? 'fg-kap' : ''}" title="${u.esc(a.ad)}"><b>${u.esc(a.amac)}</b>${a.alt ? `<small>${u.esc(a.alt)}</small>` : ''}${x.kapali ? `<small class="fg-gec">${u.esc(x.donem)}</small>` : ''}</th>`; }).join('');
    const govde = liste.map((t, i) => {
      const gunsuz = tarih.get(t) && t.slice(8, 10) !== '01';
      const tarihTh = `<th class="fg-t">${u.esc(yazi(t))}${i === 0 ? '<small>bugün geçerli</small>' : gunsuz ? '<small>ay içinde</small>' : ''}</th>`;
      return `<tr class="${yilBasi(i) && i ? 'fg-yb' : ''}${i === 0 ? ' fg-son' : ''}">${tarihTh}${S.map((x) => { const h = hucre(x, t); return h.e ? degerTd(h.v, h.o, bas, { ipucu: ipucu(x, t, h) }) : '<td class="yok"></td>'; }).join('')}</tr>`;
    }).join('');
    const html = tablo('fg-tablo', `<tr><th>Geçerlilik tarihi</th>${th}</tr>`, govde);
    const bolum = {
      kolonlar: [{ ad: 'Geçerlilik tarihi', sol: true }].concat(S.map((x) => { const a = ad(x.s); return { ad: a.amac, alt: [a.alt, x.kapali ? x.donem : ''].filter(Boolean).join(' · ') }; })),
      satirlar: liste.map((t, i) => ({ tip: i === 0 ? 'vurgu' : '', ust: yilBasi(i) && i > 0, h: [{ y: yazi(t), kalin: i === 0 }].concat(S.map((x) => { const h = hucre(x, t); return h.e ? payHucre(h.v, h.o, bas) : ''; })) })),
    };
    return { html, bolum, n: liste.length, ilk: liste[liste.length - 1], son: liste[0] };
  }

  T.gecmisSayfasi = function (kap, ay) {
    if (!T.var()) { kap.appendChild(yokKutu()); return null; }
    const son = T.sonAy(), { acik, kapali } = listeler(son);
    const kapId = kapali.map((s) => s.id);
    // ana sayfadaki fiyat penceresinden "Fiyatlar sayfasında aç" ile gelindiyse o seçimle açılır
    if (Array.isArray(T.gecmisIlk)) { SEC = T.gecmisIlk.filter((id) => acik.concat(kapali).some((s) => s.id === id)); if (!SEC.length) SEC = null; if (SEC && SEC.some((id) => kapId.includes(id))) KUL = true; T.gecmisIlk = null; }
    const kart = u.el('<div class="kart tg-kart fg-kart"><div class="tg fg"></div></div>');
    kap.appendChild(kart);
    const ic = kart.firstElementChild;
    let p = null, r = null;
    const gorunur = () => (KUL ? acik.concat(kapali) : acik);
    const hepsi = () => SEC === null;
    const gosterilen = () => gorunur().filter((s) => hepsi() || SEC.includes(s.id));
    const secYaz = (l) => { const g = gorunur().map((s) => s.id), x = g.filter((id) => l.includes(id)); SEC = !x.length || x.length === g.length ? null : x; };
    const baslik = () => { const l = gosterilen(); return hepsi() ? (KUL ? 'Bütün kullanım amaçları (kullanılmayanlar dahil)' : 'Bütün kullanım amaçları') : l.length <= 3 ? u.amacListe(l.map((s) => s.ad)).join(', ') : `${l.length} kullanım amacı`; };
    const cip = (s, kap) => {
      const a = ad(s), sec = !hepsi() && SEC.includes(s.id);
      return `<button type="button" class="kd-cip tg-isr fg-cip${sec ? ' aktif' : hepsi() ? ' dahil' : ''}${kap ? ' fg-kcip' : ''}" data-fgkad="${u.esc(s.id)}" aria-pressed="${sec || hepsi()}" title="${u.esc(hepsi() ? `Yalnız ${a.ad} kalır; sonra başkalarını ekleyebilirsiniz` : sec ? 'Tıklayınca çıkar' : 'Tıklayınca eklenir')}"><span>${u.esc(a.ad)}</span>${kap ? `<small>${u.esc(donemi(s))}</small>` : ''}</button>`;
    };
    const ciz = (odak) => {
      const alan = ALAN[D().alan] ? D().alan : 'f1';
      const S = gosterilen().map((s) => ({ s, ol: T.olaylar(s, alan), kapali: kapId.includes(s.id), donem: kapId.includes(s.id) ? donemi(s) : '' })).filter((x) => x.ol.length);
      r = S.length ? tabloYap(S, son) : null;
      const dn = r ? `${ayYil(r.ilk)} – ${ayYil(r.son)}` : '';
      const ne = alan === 'o1' ? 'ÖTV' : `${ALAN[alan].y}, KDV hariç`;
      p = { tur: 'Botaş fiyat geçmişi', secim: baslik(), alt: `${BR.ad()} · ${ne}${dn ? ' · ' + dn : ''}`,
        ozellik: [['Kullanım amacı', u.amacListe(S.map((x) => x.s.ad)).join(', ')], ['Fiyat', ALAN[alan].y]], dosya: `botas-fiyat-gecmisi${alan === 'f1' ? '' : '-' + alan}` };
      ic.innerHTML = `<div class="fg-ust"><div class="fg-ad"><b>Botaş fiyat geçmişi</b><span>${u.esc(`${BR.ad()} · ${ne}`)}${r ? ` · ${u.esc(dn)} · ${r.n} geçerlilik tarihi` : ''}</span></div>`
        + `<div class="fg-sag"><span class="tg-sekme fg-alan" role="group" aria-label="Fiyat">${['f1', 'top', 'o1'].map((k) => `<button type="button" data-fgalan="${k}" class="${k === alan ? 'aktif' : ''}" aria-pressed="${k === alan}">${u.esc(ALAN[k].y)}</button>`).join('')}</span>${BR.dugme()}</div></div>`
        + `<div class="fg-amac" role="group" aria-label="Kullanım amacı"><span class="fg-et">Kullanım amacı</span>`
        + `<button type="button" class="kd-cip tg-isr hepsi fg-cip${hepsi() ? ' aktif' : ''}" data-fghep aria-pressed="${hepsi()}" title="${hepsi() ? 'Hepsi gösteriliyor' : 'Hepsini göster'}"><span>Hepsi</span></button>`
        + acik.map((s) => cip(s, false)).join('')
        + (kapali.length ? `<button type="button" class="kd-cip fg-kul${KUL ? ' acik' : ''}" data-fgkul aria-expanded="${KUL}" title="${KUL ? 'Kullanılmayan kullanım amaçlarını gizle' : 'Artık kullanılmayan (kapanmış) kullanım amaçlarını göster'}">Kullanılmayanlar <b>${kapali.length}</b><span class="fg-ok" aria-hidden="true">${KUL ? '▴' : '▾'}</span></button>` : '')
        + (KUL ? `<span class="fg-kapali">${kapali.map((s) => cip(s, true)).join('')}</span>` : '')
        + '</div>'
        + (r ? `<div class="tg-gor">${r.html}</div><p class="trend-not kucuk">En yeni tarih üstte. Koyu: o tarihte değişen fiyat, altında önceki fiyata göre değişimi. Soluk: değişmedi, o tarihte geçerli fiyat.${BR.iki() ? ' Rakamın altında kWh karşılığı.' : ''}</p>` : '<div class="grafik-bos">Seçilenlerin kaydı yok.</div>');
      const k = ic.querySelector('.tg-gor > .tablo-kap');
      if (k) { const ol = () => k.classList.toggle('sg', k.firstElementChild.offsetWidth <= ic.clientWidth - 2); if (ic.isConnected) ol(); else queueMicrotask(ol); }
      if (odak) { const b = ic.querySelector(odak); if (b) b.focus({ preventScroll: true }); }
    };
    ic.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset;
      if (v.fgkad !== undefined) {
        const id = v.fgkad;
        if (hepsi()) SEC = [id];
        else if (!SEC.includes(id)) secYaz(SEC.concat(id));
        else if (SEC.length > 1) SEC = SEC.filter((x) => x !== id);
        ciz(`[data-fgkad="${CSS.escape(id)}"]`);
      } else if (v.fghep !== undefined) { SEC = null; ciz('[data-fghep]'); }
      else if (v.fgkul !== undefined) {
        KUL = !KUL;
        if (SEC) { SEC = KUL ? SEC.concat(kapId) : SEC.filter((x) => !kapId.includes(x)); if (!SEC.length) SEC = null; }
        ciz('[data-fgkul]');
      } else if (v.fgalan !== undefined) { sakla({ alan: v.fgalan }); ciz(`[data-fgalan="${v.fgalan}"]`); }
      else if (v.birim !== undefined) { BR.sec(v.birim); ciz(`[data-birim="${v.birim}"]`); }
    });
    // pencere boyutu değişince tablo yeniden ölçülür (sayfayla mı, kendi içinde mi kayacak)
    ic.tgCiz = () => { const k = ic.querySelector('.tg-gor > .tablo-kap'); if (k) k.classList.toggle('sg', k.firstElementChild.offsetWidth <= ic.clientWidth - 2); };
    ic.classList.add('tg-blok-olc');
    ciz();
    return () => sayfaModeli(p, r ? [{ bolumler: [r.bolum], ad: p.secim, gor: 'Geçerlilik tarihleri', donem: p.alt.split(' · ').pop(), payNot: 'En yeni tarih üstte. Koyu: o tarihte değişen fiyat ve önceki fiyata göre değişimi; soluk: değişmedi.' }] : []);
  };
  window.addEventListener('resize', u.debounce(() => { for (const k of u.$$('.fg.tg-blok-olc')) if (k.tgCiz) k.tgCiz(); }, 200));
})();
