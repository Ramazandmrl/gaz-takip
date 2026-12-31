/* Gaz Takip Programı - Veri sekmesi (v81, kullanıcı istedi: "bir de Veri sekmesi olsun; gaz alışı, satışı, revize, TÜFE, birim fiyatlar, tüm giriş
   yapılacak verileri bu sekmede kutularda toplayalım"). Her kutu bir veri seti: bu ayki rakamı, durumu (dolu / eksik / bekliyor) ve kullanıldığı
   bölümler. Kutuya basınca giriş ekranı açılır: ekranlar eski sayfalardır; buradan açılınca giriş yapılır (app.girisModu), başka yerden açılınca
   yalnız gösterir. Dolu veri kuralı js/app.js › app.kilitIhlali ve js/grid.js'tedir. Kapanış (v77'de Rapor'daydı) da bu sekmededir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, h = GT.h, app = GT.app, Y = GT.yv, K = GT.kabuk, I = GT.simge, N = GT.yeni, esc = u.esc, B = u.baslikYaz, C = u.ilkB;
  const { tpl, mn, bs, bt, kdvAd, kdvDug, kutuYeri, ciz, sayfa } = N.ortak, kay = Y.kay, ayAd = u.ayAd;

  // ---------------- ayın veri setleri ----------------
  /** [{ id, r: renk, ik, ad, d: ['kilit' dolu | 'gir' eksik | 'bekle' sırası gelmedi | 'surer' işaretler | 'yok', yazı], yer: [bölümler], sayfa, hedef, dug }] */
  N.setler = (ay) => h.bellek('y|set|' + ay + '|' + (GT.satis.var() ? 1 : 0), () => {
    const var1 = GT.store.aylar().includes(ay), don = GT.S.donem[ay] || {}, son = ay >= app.sonAy(), l = [];
    const ekle = (id, r, ik, ad, d, yer, sayfa, hedef, dug) => l.push({ id, r, ik, ad, d: var1 || id === 'tufe' || id === 'satis' ? d : ['bekle', 'ay açılmadı'], yer, sayfa, hedef, dug });
    const il = h.sirketler().map((s) => s.ad), dolu = il.filter((x) => h.botasDonem(ay, x).sm3 > 0), g = Y.tpl('lng', 'tum', ay);
    ekle('botas', 'alis', 'alev', 'Botaş alışları', !dolu.length ? ['gir', 'girilmedi'] : dolu.length < il.length && son ? ['gir', `${dolu.length} il girildi, ${il.length - dolu.length} il bekliyor`] : ['kilit', `${dolu.length} il`], ['ana', 'alis', 'odeme', 'raporlar'], 'botas');
    ekle('lng', 'alis', 'kamyon', 'LNG / CNG alışları', !g.s ? ['gir', 'girilmedi'] : ['kilit', `${Y.tedarikci('tum', [ay]).filter((x) => x.s).length} tedarikçi`], ['ana', 'alis', 'odeme', 'raporlar'], 'cng');
    const s = Y.tpl('satis', 'tum', ay);
    ekle('satis', 'satislar', 'cubuk', 'Gaz satışları', s.s ? ['kilit', 'tahakkuk raporundan okundu'] : ['yok', GT.satis.var() ? 'rapor klasörde yok' : 'yalnız masaüstü programda'], ['ana', 'satislar', 'raporlar'], 'satis');
    const rv = Y.revize('tum', ay);
    ekle('revize', 'odeme', 'revize', 'Revize', ['kilit', rv.n ? `${K.ayT(ay)} ödemesine giren fiyat farkı` : 'kayıt yok'], ['odeme', 'alis', 'raporlar'], 'revize', { mDonem: ay }, 'Kayıt ekle');
    // Botaş birim fiyatları: bu aya girilmeyen kullanım amacı önceki aydan devam eder
    const kt = (GT.S.ana.kategoriler || []).filter((k) => !h.botasFiyat(ay, k.ad).yok), dv = kt.filter((k) => !(don.botasFiyat && don.botasFiyat[k.ad])).length;
    ekle('fiyat', 'fiyat', 'etiket', 'Botaş birim fiyatları', !kt.length ? ['gir', 'fiyat yok'] : dv && son ? ['gir', `${dv} kullanım amacı girilmedi, önceki ay fiyatıyla sürüyor`] : ['kilit', `${kt.length} kullanım amacı`], ['alis', 'odeme', 'fiyat', 'raporlar'], 'fiyatlar', { sekme: 'botas', kwh: false });
    const lok = var1 ? Y.lokasyonlar('tum', ay) : [], ek = lok.filter((x) => x.v.eksik).length, t = Y.tufe(ay);
    ekle('hizmet', 'fiyat', 'konum', 'LNG / CNG birim fiyatları', ek ? ['gir', `${ek} lokasyonun fiyatı yok`] : t.o === null ? ['gir', `${ayAd(t.ka)} TÜFE’si girilince hesaplanır`] : ['kilit', `${K.ayT(t.ka)} TÜFE’siyle hesaplandı`], ['alis', 'odeme', 'fiyat'], 'fiyatlar', { sekme: 'hizmet' });
    const td = h.tufeDegisim(ay);
    ekle('tufe', 'fiyat', 'yuzde', 'TÜFE', td !== null ? ['kilit', `${ayAd(kay(ay, kay(t.ka, 2) === ay ? 2 : 0))} fiyatına uygulanır`] : GT.endeks.aciklandi(ay) ? ['gir', 'açıklandı, girilmedi'] : ['bekle', 'henüz açıklanmadı'], ['ana', 'fiyat', 'alis', 'odeme'], 'tufe');
    ekle('odeme', 'odeme', 'kart', 'Ödeme işaretleri', ['surer', '18 / 25 ve tedarikçi ödemeleri'], ['odeme'], 'odemeler');
    return l;
  });
  /** Girilmeyi bekleyen veri setleri (son açılan ay) */
  N.eksikSayisi = () => N.setler(app.sonAy()).filter((s) => s.d[0] === 'gir').length;

  // ---------------- kutular ----------------
  /** Kutunun rakamları: [büyük, altındaki] */
  const RAKAM = {
    botas: (ay) => { const v = tpl('botas', 'tum', ay); return v.s ? [bs(mn(v.s)), bt(mn(v.t))] : ['–']; },
    lng: (ay) => { const v = tpl('lng', 'tum', ay); return v.s ? [bs(mn(v.s)), bt(mn(v.t))] : ['–']; },
    satis: (ay) => { const v = tpl('satis', 'tum', ay); return v.s ? [bs(mn(v.s)), v.t ? bt(mn(v.t)) : ''] : ['–']; },
    revize: (ay) => { const v = Y.revize('tum', ay); return [`${u.fmt(v.n, 0)}<span class="y-b">kayıt</span>`, v.n ? bt(mn(v.t * (K.d.kdv === 'h' ? 1 / (1 + h.kdv()) : 1))) : '']; },
    tufe: (ay) => { const o = h.tufeDegisim(ay), y = o === null ? null : GT.endeks.yillik('tufe', ay); return [o === null ? '–' : `%${u.fmt(o * 100, 2)}<span class="y-b">aylık</span>`, typeof y === 'number' ? `%${u.fmt(y * 100, 2)}<span class="y-b">yıllık</span>` : '']; },
    fiyat: (ay) => { const [a, b] = Y.anaFiyat().map((x) => { const f = Y.fiyat(ay, x.kat); return f ? `${u.fmt(f.f, 4)}<span class="y-b">${esc(x.ad.replace(' Tüketici', ''))} TL/Sm3</span>` : ''; }); return [a || '–', b]; },
    hizmet: (ay) => { const t = Y.tufe(ay), n = GT.store.aylar().includes(ay) ? Y.lokasyonlar('tum', ay).length : 0; return [t.o === null ? '–' : `× ${u.fmt(1 + t.o, 4)}<span class="y-b">TÜFE katsayısı</span>`, n ? `${n}<span class="y-b">lokasyon</span>` : '']; },
    odeme: (ay) => { const v = tpl('alis', 'tum', ay); return [v.t ? bt(mn(v.t)) : '–', '']; },
  };
  const KDV = { botas: 1, lng: 1, revize: 1, odeme: 1 };
  const DURUM = { kilit: ['Dolu', 'iyi', 'kilit'], gir: ['Eksik', 'uy', 'kalem'], bekle: ['Bekliyor', '', 'saat'], yok: ['Rapor Yok', '', 'belge'], surer: ['', '', ''] };
  function kutu(s, ay) {
    const [d, yazi] = s.d, [ad, sn, ik] = DURUM[d], r = RAKAM[s.id](ay), ac = d !== 'bekle' || s.id === 'tufe', git = app.salt || ['satis', 'odeme'].includes(s.id) ? '' : ' data-ygir';
    const kd = KDV[s.id] ? `<span class="y-kdvy">${B(kdvAd())}</span>` : s.id === 'satis' ? '<span class="y-kdvy">KDV Hariç</span>' : '';
    const dug = !ac ? '' : `<span class="y-dugme${d === 'gir' && !app.salt ? ' dolu' : ''}">${B(app.salt || !git ? 'Aç' : d === 'gir' ? 'Veri gir' : s.dug || 'Aç')}${I('sag')}</span>`, et = ac ? 'button' : 'div';
    return `<${et} class="y-kutu y-vkut" data-yr="${s.r}" data-durum="${d}"${ac ? ` type="button" data-ysayfa="${s.sayfa}"${s.hedef ? ` data-yhedef="${esc(JSON.stringify(s.hedef))}"` : ''}${git}` : ''}><span class="bas"><span class="y-ikon">${I(s.ik)}</span><em>${B(s.ad)}</em>${ad ? `<span class="y-drm ${sn}">${I(ik)}${ad}</span>` : ''}</span>
      <span class="d1">${r[0]}${s.id === 'odeme' ? kd : ''}</span><span class="d2">${r[1] ? r[1] + kd : '&nbsp;'}</span><span class="alt">${C(yazi)}</span>
      <span class="vk-alt"><span class="vk-yer" title="Bu veri değişince birlikte değişen bölümler">${s.yer.map((y) => `<span><i data-yr="${y}"></i>${K.BOL[y][0]}</span>`).join(' ')}</span>${dug}</span></${et}>`;
  }

  /** Ay kapanışı (v77: ana sayfadan Rapor'a; v81: Rapor bütünüyle görsel olunca buraya): seçili ayın kutucukları */
  function kapanis(ay) {
    const f = (s, ad, ik) => { const k = Y.kapanis(s, ay); return k.toplam ? { kucuk: 1, r: 'raporlar', ik, gr: Y.renk(s), ad: esc(ad), d: ['%' + Math.round(k.oran * 100)], oran: k.oran * 100, alt: k.dolu === k.toplam ? 'tamam' : `<b>${k.toplam - k.dolu}</b> kutucuk kaldı`, git: 'kapanis:' + s } : null; };
    const l = [f('tum', 'Bütün işler', 'onay')].concat(Y.gruplar().map((g) => f(g.id, g.ad, 'bina'))).filter(Boolean); if (!l.length) return '';
    return N.bolum('Kapanış', ayAd(ay), N.kutular(l.concat([{ kucuk: 1, r: 'raporlar', ik: 'liste', ad: 'Kapanış Takip', d: ['Aç'], alt: 'işaretleme ve takvim', sayfa: 'takip' }]), 4, 'veri:kapanis'), '', 'kapanis');
  }

  function veri(kap) {
    const ay = K.ay(), l = N.setler(ay), eks = l.filter((s) => s.d[0] === 'gir').length, dolu = l.filter((s) => s.d[0] === 'kilit').length, n = l.length - 1, acik = !app.salt && !app.progKilitli(), dz = app.duzeltAcik(ay);
    const du = (ad, oz, ik, sn = '', ip = '') => `<button type="button" class="y-dugme${sn}" ${oz}${ip ? ` title="${ip}"` : ''}>${ik ? I(ik) : ''}${B(ad)}</button>`;
    const kural = app.salt ? `<div class="y-kural">${I('telefon')}<span>Telefonda yalnız görüntülenir; giriş bilgisayardan yapılır.</span></div>`
      : `<div class="y-kural y-vdur">${I(acik ? 'acik' : 'kilit')}<span class="vd-y"><b>${dz ? 'Düzeltme açık: dolu veri de değişir' : acik ? 'Program açık: boş olan girilir, dolu olan kilitlidir' : 'Program kilitli: veri girmek için kilidi açın'}</b><small>${ayAd(ay)} · ${dolu} / ${n} veri dolu${eks ? `, <em>${eks} veri bekliyor</em>` : ''}</small></span><span class="vd-cub" aria-hidden="true">${l.slice(0, n).map((s) => `<i class="${s.d[0]}" title="${B(s.ad)}"></i>`).join('')}</span><span class="vd-d">${dz ? du('Düzeltmeyi kapat', 'data-kapa', '') : acik ? du('Düzeltme aç', 'data-duzelt', 'kalem', '', 'Yanlış girilen dolu veriyi değiştirmek için yetkili onayı ister') : ''}${du(acik ? 'Programı kilitle' : 'Program kilidini aç', 'data-yis="kilit"', acik ? 'kilit' : 'acik', acik ? '' : ' dolu')}</span></div>`;
    const kutular = kutuYeri('kutu', l.map((s) => ({ id: s.id, k: 3, min: 3, ad: B(s.ad), sinif: '', html: () => kutu(s, ay) })), 4);
    ciz(kap, `${kdvDug()}${du('Veri kontrolü', 'data-yis="kontrol"', 'hedef', '', 'Eksik giriş, olağan dışı miktar ve Kayıt ile Ödemeler karşılaştırması')}`, [`<section class="y-ustbol">${kural}${kutular}</section>`, kapanis(ay)], null);
    const d1 = kap.querySelector('[data-duzelt]'), d2 = kap.querySelector('[data-kapa]'); if (d1) d1.onclick = () => app.duzeltAc(ay); if (d2) d2.onclick = () => app.kilitle(ay);
  }
  GT.sayfalar.veri = sayfa(veri);
})();
