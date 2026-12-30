/* Gaz Takip Programı - Ayarlar ve telefonun açılış ekranı (v76, kullanıcı istedi: "bütün tanımlar Ayarlar'da; tüm ana veri ayarlardan
   girilebilmeli; içerde data varsa değiştirilemeyecek; programın her yeri ile uyumlu olsun").
   Aylık veri girişi: ayın veri setleri, her birinin durumu ve kullanıldığı bölümler. Giriş ekranları eski sayfalardır; Ayarlar'dan açılınca
   giriş yapılır (app.girisModu), başka yerden açılınca yalnız gösterir. Dolu veri kuralı js/app.js › app.kilitIhlali ve js/grid.js'tedir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, h = GT.h, app = GT.app, Y = GT.yv, K = GT.kabuk, D = K.d, I = GT.simge, N = GT.yeni, esc = u.esc;
  const kay = Y.kay, ayAd = u.ayAd, mn = (n) => u.fmt((n || 0) / 1e6, 2);

  // ---------------- ayın veri setleri ----------------
  /** [{ id, r: renk, ik, ad, d: ['kilit' dolu | 'gir' eksik | 'bekle' sırası gelmedi | 'surer' işaretler | 'yok', yazı], yer: [bölümler], sayfa, hedef, dug }] */
  N.setler = (ay) => h.bellek('y|set|' + ay + '|' + (GT.satis.var() ? 1 : 0), () => {
    const var1 = GT.store.aylar().includes(ay), don = GT.S.donem[ay] || {}, son = ay >= app.sonAy(), l = [];
    const ekle = (id, r, ik, ad, d, yer, sayfa, hedef, dug) => l.push({ id, r, ik, ad, d: var1 || id === 'tufe' || id === 'satis' ? d : ['bekle', 'ay açılmadı'], yer, sayfa, hedef, dug });
    // Botaş birim fiyatları: bu aya girilmeyen kullanım amacı önceki aydan devam eder
    const kt = (GT.S.ana.kategoriler || []).filter((k) => !h.botasFiyat(ay, k.ad).yok), dv = kt.filter((k) => !(don.botasFiyat && don.botasFiyat[k.ad])).length, fy = Y.anaFiyat().map((x) => { const f = Y.fiyat(ay, x.kat); return f ? `${u.amac(x.kat).amac.replace(' tüketici', '')} ${u.fmt(f.f, 4)}` : ''; }).filter(Boolean).join(' · ');
    ekle('fiyat', 'fiyat', 'etiket', 'Botaş birim fiyatları', !kt.length ? ['gir', 'fiyat yok'] : dv && son ? ['gir', `${dv} kullanım amacı girilmedi, önceki ay fiyatıyla sürüyor`] : ['kilit', fy + ' TL/Sm3'], ['alis', 'odeme', 'fiyat', 'raporlar'], 'fiyatlar', { sekme: 'botas', kwh: false });
    const il = h.sirketler().map((s) => s.ad), dolu = il.filter((x) => h.botasDonem(ay, x).sm3 > 0), b = Y.tpl('botas', 'tum', ay);
    ekle('botas', 'alis', 'alev', 'Botaş alışları', !dolu.length ? ['gir', 'girilmedi'] : dolu.length < il.length && son ? ['gir', `${dolu.length} il girildi, ${il.length - dolu.length} il bekliyor`] : ['kilit', `${mn(b.s)} mn Sm3 · ${dolu.length} il`], ['ana', 'alis', 'odeme', 'raporlar'], 'botas');
    const g = Y.tpl('lng', 'tum', ay);
    ekle('lng', 'alis', 'kamyon', 'LNG / CNG alışları', !g.s ? ['gir', 'girilmedi'] : ['kilit', `${mn(g.s)} mn Sm3`], ['ana', 'alis', 'odeme', 'raporlar'], 'cng');
    const lok = var1 ? Y.lokasyonlar('tum', ay) : [], ek = lok.filter((x) => x.v.eksik).length, t = Y.tufe(ay);
    ekle('hizmet', 'fiyat', 'konum', 'LNG / CNG hizmet fiyatı', ek ? ['gir', `${ek} lokasyonun fiyatı yok`] : t.o === null ? ['gir', `${ayAd(t.ka)} TÜFE’si girilince hesaplanır`] : ['kilit', `${K.ayT(t.ka)} TÜFE’siyle × ${u.fmt(1 + t.o, 4)}`], ['alis', 'odeme', 'fiyat'], 'fiyatlar', { sekme: 'hizmet' });
    const td = h.tufeDegisim(ay);
    ekle('tufe', 'fiyat', 'yuzde', 'TÜFE · ' + ayAd(ay), td !== null ? ['kilit', `aylık %${u.fmt(td * 100, 2)}, ${ayAd(kay(ay, kay(t.ka, 2) === ay ? 2 : 0))} fiyatına uygulanır`] : GT.endeks.aciklandi(ay) ? ['gir', 'açıklandı, girilmedi'] : ['bekle', 'henüz açıklanmadı'], ['ana', 'fiyat', 'alis', 'odeme'], 'tufe');
    const rv = Y.revize('tum', ay);
    ekle('revize', 'odeme', 'revize', 'Revize kayıtları', ['kilit', rv.n ? `${u.fmt(rv.n, 0)} kayıt` : 'kayıt yok'], ['odeme', 'alis', 'raporlar'], 'revize', { mDonem: ay }, 'Kayıt ekle');
    const s = Y.tpl('satis', 'tum', ay);
    ekle('satis', 'satislar', 'cubuk', 'Botaş satış raporu', s.s ? ['kilit', `${mn(s.s)} mn Sm3`] : ['yok', GT.satis.var() ? 'rapor klasörde yok' : 'yalnız masaüstü programda'], ['ana', 'satislar', 'raporlar'], 'satis');
    const kp = Y.kapanis('tum', ay);
    ekle('odeme', 'odeme', 'kart', 'Ödeme işaretleri', ['surer', '18 / 25 ve tedarikçi ödemeleri'], ['odeme'], 'odemeler');
    ekle('kapanis', 'raporlar', 'onay', 'Kapanış takip', ['surer', `${kp.dolu} / ${kp.toplam} kutucuk tamam`], ['raporlar'], 'takip');
    return l;
  });
  /** Girilmeyi bekleyen veri setleri (son açılan ay) */
  N.eksikSayisi = () => N.setler(app.sonAy()).filter((s) => s.d[0] === 'gir').length;

  // ---------------- sol liste ----------------
  const A = () => GT.S.ana, sayi = (k) => (A()[k] || []).length;
  const LISTE = () => [
    ['Veri', 'alis', [['veri', 'takvim', 'Aylık veri girişi', N.eksikSayisi() && !app.salt ? `<small class="uy">${N.eksikSayisi()} eksik</small>` : ''], ['kontrol', 'hedef', 'Veri kontrolü', ''], ['hesap', 'yuzde', 'Hesap kuralları', '']]],
    ['Tanımlar', 'ana', [['sirketler', 'bina', 'Şirketler', sayi('sirketler')], ['tedarikciler', 'kamyon', 'Tedarikçiler', sayi('tedarikciler')], ['lokasyonlar', 'konum', 'LNG / CNG lokasyonları', sayi('lokasyonlar')], ['kategoriler', 'katman', 'Kullanım amaçları', sayi('kategoriler')], ['botasSatirlari', 'belge', 'Botaş fatura satırları', sayi('botasSatirlari')], ['karmerkezi', 'hedef', 'Kar merkezleri', ''], ['esleme', 'esle', 'Satış eşleştirme', ''], ['limit', 'sinir', 'Tüketim limitleri', ''], ['listeler', 'liste', 'Listeler', '']]],
    ['Program', 'ayar', [['gorunum', 'goz', 'Görünüm', app.gece() ? 'Koyu' : 'Açık'], ['kilit', 'kilit', 'Kilit', app.salt ? '' : app.progKilitli() ? 'Kilitli' : 'Açık'], ['giris', 'kisi', 'Kullanıcılar', sayi('kullanicilar') || ''], ['cihaz', 'telefon', 'Bu cihaz ve telefon', ''], ['yedek', 'bulut', 'Yedek ve GitHub', ''], ['gecmis', 'saat', 'Değişiklik geçmişi', '']]],
  ];
  const TANIM = { hesap: 'genel', sirketler: 1, tedarikciler: 1, lokasyonlar: 1, kategoriler: 1, botasSatirlari: 1, karmerkezi: 1, esleme: 1, limit: 1, listeler: 1, giris: 1 };
  const KULLANIM = { hesap: ['odeme', 'alis', 'fiyat'], sirketler: ['ana', 'odeme', 'alis', 'satislar', 'raporlar'], tedarikciler: ['alis', 'odeme', 'fiyat'], lokasyonlar: ['alis', 'odeme', 'fiyat'], kategoriler: ['alis', 'fiyat', 'satislar', 'raporlar'], botasSatirlari: ['alis', 'fiyat'], karmerkezi: ['satislar', 'raporlar'], esleme: ['satislar', 'fiyat'], limit: ['satislar', 'fiyat'], listeler: ['alis', 'odeme'] };
  const cipler = (l) => l.map((y) => `<button type="button" class="y-cip" data-yr="${y}" data-ysayfa="${y}">${K.BOL[y][0]}</button>`).join('');

  // ---------------- sağ taraf ----------------
  function veri(kok) {
    const ay = K.ay(), l = N.setler(ay), g = l.filter((s) => s.d[0] === 'gir').length, kl = l.filter((s) => s.d[0] === 'kilit').length, acik = !app.salt && !app.progKilitli();
    const sag = (s) => { const [d] = s.d, m = d === 'kilit' ? `<span class="y-kil">${I('kilit')}Dolu, kilitli</span>` : d === 'gir' ? '<span class="y-kil uy">Eksik</span>' : d === 'surer' ? '' : `<span class="y-kil">${d === 'bekle' ? 'Bekliyor' : 'Yok'}</span>`, oz = `data-ysayfa="${s.sayfa}"${s.hedef ? ` data-yhedef="${esc(JSON.stringify(s.hedef))}"` : ''}`;
      return `<div class="is">${m}${d === 'bekle' || app.salt ? '' : ['satis', 'odeme', 'kapanis'].includes(s.id) ? `<button type="button" class="y-dugme" ${oz}>Aç</button>` : `<button type="button" class="y-dugme${d === 'gir' ? ' dolu' : ''}" ${oz} data-ygir>${d === 'gir' ? 'Veri gir' : s.dug || 'Aç'}</button>`}</div>`; };
    kok.innerHTML = `${app.salt ? `<div class="y-kural">${I('telefon')}<span>Telefonda yalnız görüntülenir; giriş bilgisayardan yapılır.</span></div>` : `<div class="y-kural">${I(acik ? 'acik' : 'kilit')}<span><b>Bütün veri buradan girilir.</b> Dolu olan kilitlidir, yalnız boş olan girilir. Girilen veri, altında yazan bölümlerin hepsinde birlikte değişir.</span><button type="button" class="y-dugme" style="margin-left:auto" data-yis="kilit">${acik ? 'Programı kilitle' : 'Program kilidini aç'}</button></div>`}
      <div class="y-vk"><div class="y-vk-bas"><h2 style="font:700 20px var(--f-ab)">${ayAd(ay)}</h2><span class="y-kil${g ? ' uy' : ' iyi'}">${g ? `${g} veri bekliyor` : `${kl} veri dolu`}</span><div class="y-sag">${app.salt ? '' : `${app.duzeltAcik(ay) ? `<span class="y-rozet giris">Düzeltme açık</span><button type="button" class="y-dugme" data-kapa>Düzeltmeyi kapat</button>` : acik ? '<button type="button" class="y-dugme" data-duzelt title="Yanlış girilen dolu veriyi değiştirmek için yetkili onayı ister">Düzeltme aç</button>' : ''}`}</div></div>
      ${l.map((s) => `<div class="y-vs" data-yr="${s.r}"><span class="y-ikon">${I(s.ik)}</span><div class="vad">${s.ad}<small>${s.d[1]}</small></div>${sag(s)}<div class="yer">Kullanıldığı yerler ${cipler(s.yer)}</div></div>`).join('')}</div>`;
    const dz = kok.querySelector('[data-duzelt]'), kp = kok.querySelector('[data-kapa]');
    if (dz) dz.onclick = () => app.duzeltAc(ay); if (kp) kp.onclick = () => app.kilitle(ay);
  }
  function gorunum(kok) {
    kok.innerHTML = `<div class="y-vk"><div class="y-sat"><div><b>Görünüm</b><small>Bütün program koyu ya da açık görünür. Baskı, resim ve Excel açık renkli kalır.</small></div>${K.seg('tema', [['a', 'Açık'], ['k', 'Koyu']], app.gece() ? 'k' : 'a', 'Görünüm')}</div><div class="y-sat"><div><b>Rakamların birimi</b><small>Ana sayfa, Gaz alışları, Gaz satışları ve Rapor kutularında.</small></div>${K.seg('birim', [['s', 'Sm3'], ['t', 'TL'], ['iki', 'İkisi']], D.birim, 'Birim')}</div><div class="y-sat"><div><b>Alış ve ödeme tutarları</b><small>Satış tutarları raporda KDV hariçtir.</small></div>${K.seg('kdv', [['d', 'KDV dahil'], ['h', 'KDV hariç']], D.kdv, 'KDV')}</div><div class="y-sat"><div><b>Açılış görünümü</b><small>Sağ üstteki damgaya basınca açık sayfanın seçimleri saklanır, sayfa hep öyle açılır.</small></div></div></div>`;
  }
  function kilit(kok) {
    const kl = app.progKilitli();
    kok.innerHTML = `<div class="y-vk"><div class="y-sat"><div><b>Program kilidi</b><small>Program her açılışta kilitli gelir. Açılınca yalnız boş veri girilebilir.</small></div><span class="y-kil${kl ? '' : ' uy'}">${I(kl ? 'kilit' : 'acik')}${kl ? 'Kilitli' : 'Açık'}</span><button type="button" class="y-dugme${kl ? ' dolu' : ''}" data-yis="kilit">${kl ? 'Kilidi aç' : 'Kilitle'}</button></div>
      <div class="y-sat"><div><b>Dolu veri</b><small>Verisi olan hücre, kayıt ve tanım değiştirilemez, silinemez. Yanlış girilen bir rakam için o ayda “Düzeltme aç” kullanılır; yetkili onayı ister ve değişiklik geçmişine yazılır.</small></div></div>
      <div class="y-sat"><div><b>Geçmiş aylar</b><small>${ayAd(app.sonAy())} öncesindeki aylar bütünüyle kilitlidir; ayı açmak da yetkili onayı ister.</small></div></div></div>`;
  }
  function kontrol(kok) {
    const ay = app.ay, s = GT.kontrol.calistir(ay).sayim;
    kok.innerHTML = `<div class="y-vk"><div class="y-sat"><div><b>${ayAd(ay)}</b><small>Eksik giriş, olağan dışı miktar ve Kayıt ile Ödemeler karşılaştırması</small></div><span class="y-kil${s.eksik ? ' uy' : ' iyi'}">${s.eksik ? `${s.eksik} eksik` : `${I('onay')}Eksik yok`}</span><button type="button" class="y-dugme dolu" data-yis="kontrol">Listeyi aç</button></div></div>`;
    if (!app.salt) { const e = u.el('<div class="y-eski" style="margin-top:16px"></div>'); kok.appendChild(e); GT.ayarKart.kontrol(e); }
  }
  const eskiKart = (l) => (kok) => { kok.classList.add('y-eski'); l.forEach((k) => GT.ayarKart[k](kok)); };
  const OZEL = { veri, gorunum, kilit, kontrol, cihaz: eskiKart(['cihaz']), yedek: eskiKart(['github', 'yedek', 'surum']), gecmis: eskiKart(['degisiklik']) };

  function ayar(kap) {
    const tel = app.telefon, k = D.ayar === 'liste' && !tel ? 'veri' : D.ayar, l = LISTE(), bul = l.flatMap((g) => g[2]).find((x) => x[0] === k), liste = tel && (k === 'liste' || !bul);
    const sol = `<div class="y-ayar-sol">${l.map(([ad, r, x]) => `<div data-yr="${r}"><div class="y-liste-bas">${ad}</div><div class="y-liste">${x.map(([id, ik, t, v]) => `<button type="button" data-yayar="${id}" class="${id === k ? 'on' : ''}"${id === k ? ' aria-current="true"' : ''}><span class="y-ikon">${I(ik)}</span>${t}${String(v).startsWith('<') ? v : `<small>${v}</small>`}${tel ? I('sag', 'ok') : ''}</button>`).join('')}</div></div>`).join('')}</div>`;
    const bas = liste || !tel ? K.baslik('') : `<div class="y-sbas"><h1>${bul[2]}</h1>${k === 'veri' ? K.secici() : ''}</div>`;
    const kok = K.sayfa(kap, bas + (liste ? sol : `<div class="y-ayar">${tel ? '' : sol}<div class="y-ayar-sag">${k === 'veri' || tel ? '' : `<div class="y-ayar-bas"><h2>${bul[2]}</h2></div>`}<div class="y-alan"></div></div></div>`));
    if (liste) return;
    const alan = kok.querySelector('.y-alan');
    if (OZEL[k]) { OZEL[k](alan); return; }
    if (!TANIM[k]) return;
    alan.innerHTML = `${k === 'giris' ? '' : `<div class="y-kural">${I('kilit')}<span>Dolu kayıt değiştirilemez ve silinemez, yeni kayıt eklenir. Kullanıldığı yerler ${cipler(KULLANIM[k] || [])}</span>${app.salt || app.progKilitli() ? '' : `<button type="button" class="y-dugme" style="margin-left:auto" data-duzelt>${app.duzeltAcik('ana') ? 'Düzeltmeyi kapat' : 'Düzeltme aç'}</button>`}</div>`}<div class="y-eski"></div>`;
    const dz = alan.querySelector('[data-duzelt]'); if (dz) dz.onclick = () => (app.duzeltAcik('ana') ? app.kilitle('ana') : app.duzeltAc('ana'));
    GT.tanimSekme[TANIM[k] === 1 ? k : TANIM[k]].ciz(alan.querySelector('.y-eski'), app.ay);
  }

  // ---------------- telefon: uygulama klasörü ----------------
  function ev(kap) {
    const n = app.salt ? 0 : N.eksikSayisi(), d = u.el(`<div class="y-ev"><h1>Gaz Takip</h1><div class="y-klasor">${K.SIRA.map((b) => `<button type="button" class="y-uyg" data-yr="${b}" data-yac="${b}"><span class="simge">${I(K.BOL[b][1])}${b === 'ayar' && n ? `<small>${n}</small>` : ''}</span><span class="ad">${K.BOL[b][0]}</span></button>`).join('')}</div></div>`);
    d.onclick = (e) => {
      const x = e.target.closest('[data-yac]'); if (!x) return; const b = x.dataset.yac, r = x.querySelector('.simge').getBoundingClientRect(); if (b === 'ayar') D.ayar = 'liste';
      app.git(b);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const m = u.$('#icerik'); setTimeout(() => m.animate([{ transform: `translate(${r.left}px,${r.top}px) scale(${r.width / innerWidth},${r.height / innerHeight})`, transformOrigin: '0 0', opacity: 0.3, borderRadius: '60px' }, { transform: 'none', transformOrigin: '0 0', opacity: 1, borderRadius: 0 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' }), 0);
    };
    kap.appendChild(d);
  }

  Object.assign(GT.sayfalar, { ayar: { ciz: (kap) => { K.ayUydur(); ayar(kap); } }, ev: { ciz: ev } });
})();
