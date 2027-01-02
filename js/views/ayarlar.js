/* Ayarlar & Yedek: GitHub senkron kurulumu, yedek indir/yükle, sürüm geçmişinden geri alma */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;

  function dosyaAdi(p) {
    if (p === GT.store.ANA) return 'Tanımlar ve TÜFE';
    if (p === GT.store.TARIFE) return 'Fiyat geçmişi ve sistem kullanım bedelleri';
    const m = p.match(/donem\/(.+)\.json$/);
    return m ? u.ayAd(m[1]) : p;
  }

  function githubKart(kap) {
    const a = GT.gh.ayar() || {};
    const s = GT.sync;
    const kirli = GT.store.kirliSayisi();
    const k = u.el(`<div class="kart"><h3>☁️ GitHub yedekleme ve cihazlar arası senkron</h3>
      <div class="uyari-kutu ${GT.gh.ayarli() ? (s.durum === 'hata' ? 'kirmizi' : 'mavi') : ''}">
        ${GT.gh.ayarli() ? `Bağlı depo: <b>${u.esc(a.owner)}/${u.esc(a.repo)}</b> (${u.esc(a.branch || 'main')}) · Durum: <b>${u.esc(s.mesaj || s.durum)}</b>${kirli ? ` · <b>${kirli}</b> dosya gönderilmeyi bekliyor` : ''}`
        : 'GitHub bağlantısı yok. Veriler yalnızca bu cihazda (tarayıcı deposunda) duruyor. Telefondan erişmek ve otomatik yedek almak için kurun.'}</div>
      <div class="form">
        <label>GitHub kullanıcı / kuruluş adı<input type="text" name="owner" value="${u.esc(a.owner || '')}" autocomplete="off" placeholder="kullanici-adi"></label>
        <label>Veri deposu (özel / private)<input type="text" name="repo" value="${u.esc(a.repo || '')}" autocomplete="off" placeholder="gaz-takip-veri"></label>
        <label>Dal<input type="text" name="branch" value="${u.esc(a.branch || 'main')}" autocomplete="off"></label>
        <label>Erişim anahtarı (fine-grained token)<input type="password" name="token" value="" autocomplete="new-password" placeholder="${a.token ? '•••••• kayıtlı (değiştirmek için yazın)' : 'github_pat_…'}"></label>
        <label>Bu cihazın adı (commit mesajında görünür)<input type="text" name="cihaz" value="${u.esc(localStorage.getItem('gt.cihaz') || GT.gh.cihaz())}"></label>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button class="btn ana kaydet">💾 Kaydet ve bağlan</button>
        <button class="btn senk" ${GT.gh.ayarli() ? '' : 'disabled'}>⟳ Şimdi senkronize et</button>
        <button class="btn kaldir" ${GT.gh.ayarli() ? '' : 'disabled'}>Bağlantıyı kaldır</button>
        <button class="btn telefon" ${GT.gh.ayarli() ? '' : 'disabled'} title="Bu bağlantıyı telefona QR kodla aktarın: token yazmak gerekmez">📱 Telefona bağla (QR)</button>
      </div>
      <details style="margin-top:14px"><summary><b>Kurulum adımları</b></summary><ol class="kucuk" style="line-height:1.7">
        <li>GitHub'da <b>özel (private)</b> bir depo oluşturun (örn. <i>gaz-takip-veri</i>). Veriler yalnızca bu depoda tutulur.</li>
        <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Fine-grained token</a> oluşturun: <i>Repository access → Only select repositories →</i> veri deposu; <i>Permissions → Contents: Read and write</i>. Süreyi ihtiyacınıza göre seçin.</li>
        <li>Token'ı bu sayfaya yapıştırıp "💾 Kaydet ve bağlan"a basın. Token yalnızca bu cihazın tarayıcısında saklanır, başka yere gönderilmez (yalnızca api.github.com).</li>
        <li>Telefon için: bilgisayarda <b>📱 Telefona bağla (QR)</b> düğmesine basıp kodu telefonun kamerasıyla okutun; program telefonda açılır ve bağlanır, veriler otomatik iner. Her değişiklik birkaç saniye içinde GitHub'a commit olarak kaydedilir; geçmiş sürümler aşağıdan geri alınabilir.</li>
      </ol></details></div>`);
    if (!GT.store.bosMu() && !GT.yetki.var('yedek', 'd')) { u.$$('.form, .kaydet, .kaldir, .telefon, details', k).forEach((e) => e.remove()); k.querySelector('.senk').onclick = async () => { await GT.sync.calistir(); GT.app.ciz(); }; kap.appendChild(k); return; } // v84: bağlantıyı yalnız yetkisi olan değiştirir
    k.querySelector('.kaydet').onclick = async () => {
      const v = (n) => k.querySelector(`[name=${n}]`).value.trim();
      const yeni = { owner: v('owner'), repo: v('repo'), branch: v('branch') || 'main', token: v('token') || a.token || '' };
      if (!yeni.owner || !yeni.repo || !yeni.token) { u.toast('Kullanıcı, depo ve token gerekli', 'hata'); return; }
      if (v('cihaz')) localStorage.setItem('gt.cihaz', v('cihaz'));
      await GT.baglan.kur(yeni, { dalBos: !v('branch') });
      GT.app.ciz();
    };
    // QR'daki bağlantı adresi token kutusuna yapıştırılırsa alanlar kendiliğinden dolar
    k.querySelector('[name=token]').addEventListener('input', (e) => {
      const b = GT.baglan.coz(e.target.value);
      if (!b) return;
      k.querySelector('[name=owner]').value = b.owner;
      k.querySelector('[name=repo]').value = b.repo;
      k.querySelector('[name=branch]').value = b.branch;
      e.target.value = b.token;
      u.toast('Bağlantı bilgileri dolduruldu: "💾 Kaydet ve bağlan"a basın', 'ok');
    });
    k.querySelector('.telefon').onclick = () => GT.baglan.qrGoster();
    k.querySelector('.senk').onclick = async () => { await GT.sync.calistir(); GT.app.ciz(); };
    k.querySelector('.kaldir').onclick = async () => {
      if (!(await u.onay('GitHub bağlantısı bu cihazdan kaldırılsın mı? Veriler bu cihazda ve GitHub\'da kalır.'))) return;
      GT.gh.ayarSil(); GT.app.ciz();
    };
    kap.appendChild(k);
  }

  function yedekKart(kap) {
    const k = u.el(`<div class="kart"><h3>💾 Yedek dosyası</h3>
      <p class="soluk">Tüm tanımlar ve aylar tek bir JSON dosyasına yedeklenir. Başlangıç verisi (Excel'den aktarılan <i>baslangic-verisi.json</i>) da buradan yüklenir.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn ana indir">⬇ Tam yedek indir</button>
        <button class="btn birlestir">⬆ Yedekten ekle / güncelle</button>
        <button class="btn degistir">⬆ Yedekten tümüyle geri yükle</button>
        <button class="btn tehlike excel">📊 Excel verisini yeniden yükle</button>
      </div></div>`);
    k.querySelector('.excel').onclick = async () => {
      try { if (await GT.app.baslangicYukle(true)) GT.app.ciz(); } catch (e) { u.bilgi(e.message, 'Yüklenemedi'); }
    };
    k.querySelector('.indir').onclick = () => {
      const y = GT.store.yedekNesnesi();
      u.indir(`gaz-takip-yedek_${u.isoTarih(new Date())}.json`, JSON.stringify(y), 'application/json');
    };
    k.querySelector('.birlestir').onclick = () => GT.app.yedekYukle('birlestir');
    k.querySelector('.degistir').onclick = () => GT.app.yedekYukle('degistir');
    if (GT.app.telSalt || !GT.yetki.var('yedek', 'd')) k.querySelectorAll('.birlestir, .degistir, .excel').forEach((b) => b.remove());
    kap.appendChild(k);
  }

  function gecmisKart(kap) {
    const k = u.el(`<div class="kart"><h3>🕘 Sürüm geçmişi (GitHub)</h3>
      <p class="soluk">Bir veri dosyasının eski bir sürümünü geri yükleyebilirsiniz. Geri yükleme de yeni bir commit olarak kaydedilir; hiçbir şey kaybolmaz.</p>
      <div class="cizgi-ara"><label>Dosya <select name="dosya">${u.secenekler([{ v: '', y: 'Tüm değişiklikler' }, { v: GT.store.ANA, y: 'Tanımlar ve TÜFE' }].concat(GT.store.aylar().slice().reverse().map((a) => ({ v: GT.store.donemYolu(a), y: u.ayAd(a) }))), '')}</select></label>
      <button class="btn getir">Geçmişi getir</button></div><div class="liste-alan"></div></div>`);
    const alan = k.querySelector('.liste-alan');
    k.querySelector('.getir').onclick = async () => {
      if (!GT.gh.ayarli()) { u.toast('Önce GitHub bağlantısını kurun', 'hata'); return; }
      const path = k.querySelector('[name=dosya]').value;
      alan.innerHTML = '<div class="yukleniyor">Yükleniyor…</div>';
      try {
        const liste = await GT.gh.commitler(path || 'veri', 1);
        if (!liste.length) { alan.innerHTML = '<p class="soluk">Kayıt yok.</p>'; return; }
        alan.innerHTML = '<ul class="liste">' + liste.map((c) => `<li><div><b>${u.esc(c.commit.message.split('\n')[0])}</b><div class="kucuk soluk">${u.tarih(c.commit.author.date)} ${u.saat(new Date(c.commit.author.date))} · ${u.esc(c.sha.slice(0, 7))}</div></div>
          <div class="sag-blok">${path && !GT.app.telSalt && GT.yetki.var('yedek', 'd') ? `<button class="btn kucuk" data-sha="${c.sha}">Bu sürüme dön</button>` : ''}</div></li>`).join('') + '</ul>';
        alan.querySelectorAll('[data-sha]').forEach((b) => {
          b.onclick = async () => {
            if (!(await GT.app.yetkiIste(`Mevcut hâli geçmişte kalır. ${dosyaAdi(path)} verisi ${b.closest('li').querySelector('.kucuk').textContent.split('·')[0].trim()} tarihli sürüme döndürülsün mü`))) return;
            try {
              const data = await GT.gh.dosyaSurumu(path, b.dataset.sha);
              const m = GT.S.meta[path];
              await GT.store.dosyaYaz(path, data, { sha: m ? m.sha : null, dirty: true });
              GT.store.degisti(path);
              u.toast('Sürüm geri yüklendi', 'ok');
              GT.app.ayDoldur();
            } catch (e) { u.bilgi('Geri yüklenemedi: ' + e.message); }
          };
        });
      } catch (e) { alan.innerHTML = `<div class="uyari-kutu kirmizi">${u.esc(e.message)}</div>`; }
    };
    kap.appendChild(k);
  }

  // ---------------- geçmiş ay veri kontrolü ----------------
  const DURUM_YOLU = (f) => ['odeme', 'takip', 'notlar'].includes(f.yol[0]) || (f.yol[0] === 'revize' && ['odeme', 'durum', 'kod'].includes(f.yol[f.yol.length - 1]));
  async function referansAl() {
    // yerel sunucuda (masaüstü) başlangıç verisi programın yanındaki veri klasöründedir
    try {
      const r = await fetch('../veri/baslangic-verisi.json', { cache: 'no-store' });
      if (r.ok) { const j = await r.json(); if (j && j.dosyalar) return { veri: j, ad: 'baslangic-verisi.json (Excel aktarımı)' }; }
    } catch (e) { /* dosya seçtir */ }
    const [f] = await u.dosyaSec('.json,application/json');
    if (!f) return null;
    try { const j = JSON.parse(await u.dosyaOku(f)); if (!j || !j.dosyalar) throw new Error('gaz-takip-yedek biçiminde değil'); return { veri: j, ad: f.name }; } catch (e) { u.bilgi('Dosya okunamadı: ' + e.message); return null; }
  }
  function kontrolKart(kap) {
    const app = GT.app;
    const k = u.el(`<div class="kart"><h3>🔍 Geçmiş ay veri kontrolü</h3>
      <p class="soluk">Cari ay (<b>${u.ayAd(app.sonAy())}</b>) dışındaki ayları bir referansla karşılaştırır: Excel'den aktarılan başlangıç verisi veya daha önce indirdiğiniz bir yedek. Yanlışlıkla değişmiş rakamlar listelenir; seçtiklerinizi yetkili onayıyla referanstaki değerine döndürebilirsiniz.</p>
      <div class="cizgi-ara"><button class="btn ana bas">Karşılaştır</button>
        <label><input type="checkbox" name="durumDa"> Ödeme/kapanış işaretlerini de göster</label>
        <label><input type="checkbox" name="ana"> Tanımlar ve TÜFE'yi de karşılaştır</label></div>
      <div class="sonuc"></div></div>`);
    const sonuc = k.querySelector('.sonuc');
    k.querySelector('.bas').onclick = async () => {
      const ref = await referansAl();
      if (!ref) return;
      const durumDa = k.querySelector('[name=durumDa]').checked, anaDa = k.querySelector('[name=ana]').checked;
      const son = app.sonAy();
      const satirlar = [];
      const dosyalar = GT.store.aylar().filter((a) => a < son).map((a) => GT.store.donemYolu(a));
      if (anaDa) dosyalar.unshift(GT.store.ANA);
      let yeniDosya = 0;
      for (const p of dosyalar) {
        const simdi = GT.store.veriAl(p), eski = ref.veri.dosyalar[p];
        if (eski === undefined) { yeniDosya++; continue; }
        const farklar = GT.fark.bul(eski, simdi, 1000).filter((f) => durumDa || !DURUM_YOLU(f));
        for (const f of farklar) satirlar.push({ p, ay: (p.match(/donem\/(.+)\.json$/) || [])[1] || '', f, etiket: GT.fark.etiket(f.yol, eski, simdi), e: GT.fark.degerYazi(f.e, f.yol), n: GT.fark.degerYazi(f.n, f.yol), fark: typeof f.e === 'number' && typeof f.n === 'number' ? f.n - f.e : null });
      }
      if (!satirlar.length) {
        sonuc.innerHTML = `<div class="uyari-kutu yesil">✔ ${dosyalar.length} dosya karşılaştırıldı (${u.esc(ref.ad)}): cari ay dışındaki verilerde referanstan farklı rakam yok.${yeniDosya ? ` ${yeniDosya} ay referansta bulunmuyor (sonradan açılmış).` : ''}</div>`;
        return;
      }
      const aylar = new Set(satirlar.map((x) => x.ay || 'Tanımlar'));
      sonuc.innerHTML = `<div class="uyari-kutu kirmizi"><b>${satirlar.length}</b> alan referanstan (${u.esc(ref.ad)}) farklı · ${aylar.size} dosya: ${Array.from(aylar).map((a) => (a === 'Tanımlar' ? a : u.ayAd(a))).join(', ')}. Bilerek yapılmış değişiklikleri işaretlemeyin.</div>
        <div class="cizgi-ara"><label><input type="checkbox" class="hepsi"> Tümünü seç</label><button class="btn tehlike geri" disabled>↺ Seçilenleri referans değerine döndür</button></div>
        ${GT.grid.sar(`<table class="grid ro"><thead><tr><th></th><th>Dosya</th><th>Alan</th><th class="sag">Referans</th><th class="sag">Şimdiki</th><th class="sag">Fark</th></tr></thead><tbody>${satirlar.map((x, i) => `<tr><td><input type="checkbox" data-i="${i}"></td><td>${x.ay ? u.ayAd(x.ay) : 'Tanımlar'}</td><td>${u.esc(x.etiket)}</td><td class="sag">${u.esc(x.e)}</td><td class="sag"><b>${u.esc(x.n)}</b></td><td class="sag ${x.fark < 0 ? 'neg' : ''}"${x.fark !== null ? ` data-v="${x.fark}"` : ''}>${x.fark === null ? '' : u.fmt(x.fark, 2)}</td></tr>`).join('')}</tbody></table>`, 'uzun')}`;
      const geri = sonuc.querySelector('.geri');
      const secililer = () => u.$$('input[data-i]:checked', sonuc).map((c) => satirlar[+c.dataset.i]);
      sonuc.addEventListener('change', (e) => {
        if (e.target.classList.contains('hepsi')) u.$$('input[data-i]', sonuc).forEach((c) => { c.checked = e.target.checked; });
        geri.disabled = !secililer().length;
      });
      geri.onclick = async () => {
        const s = secililer();
        if (!s.length || !(await app.yetkiIste(`${s.length} alan referans değerine döndürülsün mü`))) return;
        const degisen = new Set();
        GT.store.serbestIslem(() => {
          for (const x of s) { const kok = GT.store.veriAl(x.p); if (GT.fark.yaz(kok, x.f.yol, x.f.e)) degisen.add(x.p); }
          degisen.forEach((p) => { GT.store.kayitNotu(p, `↺ Veri kontrolü: ${s.filter((x) => x.p === p).length} alan referansa (${ref.ad}) döndürüldü`); });
        });
        u.toast(`${s.length} alan düzeltildi · ${degisen.size} dosya. Geri almak için ↶`, 'ok');
        app.ciz();
      };
    };
    kap.appendChild(k);
  }

  // ---------------- değişiklik geçmişi (kim, ne zaman, ne) ----------------
  function degisiklikKart(kap) {
    const k = u.el(`<div class="kart"><h3>📝 Değişiklik geçmişi</h3>
      <p class="soluk">Programda yapılan her değişiklik kim/ne zaman/hangi cihaz bilgisiyle ilgili ayın dosyasına yazılır (dosya başına son 60 işlem). Geri almak için üstteki ↶ düğmesini, eski bir günü geri getirmek için GitHub sürüm geçmişini kullanın.</p>
      <div class="cizgi-ara"><label>Dosya <select name="d">${u.secenekler([{ v: '', y: 'Tümü' }, { v: GT.store.ANA, y: 'Tanımlar ve TÜFE' }].concat(GT.store.aylar().slice().reverse().map((a) => ({ v: GT.store.donemYolu(a), y: u.ayAd(a) }))), '')}</select></label>
        <label>Kişi <select name="k"></select></label></div><div class="liste"></div></div>`);
    const tum = [];
    const yollar = [GT.store.ANA].concat(GT.store.aylar().map((a) => GT.store.donemYolu(a)));
    for (const p of yollar) { const d = GT.store.veriAl(p); for (const x of (d && d.kayitlar) || []) tum.push(Object.assign({ p }, x)); }
    tum.sort((a, b) => String(b.t).localeCompare(String(a.t)));
    const kisiler = Array.from(new Set(tum.map((x) => x.k || '(girişsiz)')));
    k.querySelector('[name=k]').innerHTML = u.secenekler(kisiler, '', 'Tümü');
    const ciz = () => {
      const d = k.querySelector('[name=d]').value, ki = k.querySelector('[name=k]').value;
      const l = tum.filter((x) => (!d || x.p === d) && (!ki || (x.k || '(girişsiz)') === ki)).slice(0, 200);
      k.querySelector('.liste').innerHTML = GT.grid.tabloHtml([
        { b: 'Tarih', f: (x) => u.tarih(x.t) + ' ' + u.saat(new Date(x.t)) },
        { b: 'Kişi', f: (x) => x.k || '(girişsiz)' },
        { b: 'Cihaz', k: 'c' },
        { b: 'Dosya', f: (x) => dosyaAdi(x.p) },
        { b: 'Değişiklik', f: (x) => (x.o ? x.o : (x.d || []).map((y) => `${y.y}: ${y.e} → ${y.n}`).join(' | ') + (x.n > (x.d || []).length ? ` | … +${x.n - x.d.length} alan` : '')) + (x.g ? ` (${x.g})` : ''), sinif: 'metin-genis' },
      ], l, { bos: 'Henüz kayıtlı değişiklik yok' }).replace('class="grid-sar"', 'class="grid-sar uzun"');
    };
    k.addEventListener('change', ciz);
    ciz();
    kap.appendChild(k);
  }

  function cihazKart(kap) {
    const meta = GT.S.meta;
    const dosyalar = Object.keys(meta).sort();
    const boyut = Math.round(JSON.stringify(GT.store.yedekNesnesi()).length / 1024);
    const k = u.el(`<div class="kart"><h3>📱 Bu cihaz</h3>
      <p>${dosyalar.length} veri dosyası · yaklaşık ${u.fmt0(boyut)} KB · ${GT.store.kirliSayisi()} dosya gönderilmeyi bekliyor.</p>
      <p class="soluk kucuk">Telefona kurmak için: yukarıdaki <b>📱 Telefona bağla (QR)</b> kodunu telefonun kamerasıyla okutun → program açılıp bağlanınca <b>📲 Ana ekrana ekle</b> adımlarını izleyin. Masaüstünde "Gaz Takip Programı" kısayolu ile açılır.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${GT.kurulum.oner() ? '<button class="btn ana anaekran">📲 Ana ekrana ekle</button>' : ''}<button class="btn tehlike sil">Bu cihazdaki verileri sil</button></div></div>`);
    // v37 (kullanıcı istedi): telefonda yalnız görüntüleme; gerekirse bu cihazda girişe izin verilebilir
    if (GT.app.telefon) {
      const tk = u.el(`<div class="tel-ayar"><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" ${GT.app.telSalt ? '' : 'checked'}>
        <span><b>Telefonda düzenlemeye izin ver</b><br><span class="soluk kucuk">Kapalıyken (önerilen) telefonda yalnız rakamlar görünür; giriş kutuları, ödendi işaretleri gizlenir, tutarlar milyon TL yazılır.</span></span></label></div>`);
      tk.querySelector('input').onchange = (e) => {
        if (e.target.checked) localStorage.setItem('gt.telDuzen', '1'); else localStorage.removeItem('gt.telDuzen');
        GT.app.kapaniyor = true; // "ayrılınsın mı" sorusu bu yenilemede sorulmaz
        location.reload();
      };
      k.insertBefore(tk, k.querySelector('div[style]'));
    }
    const ae = k.querySelector('.anaekran');
    if (ae) ae.onclick = () => GT.kurulum.rehber();
    if (!GT.yetki.var('cihaz', 's')) k.querySelector('.sil').remove();
    else k.querySelector('.sil').onclick = async () => {
      const kirli = GT.store.kirliSayisi();
      if (!(await u.onay(`Bu cihazdaki tüm veriler silinecek.${kirli ? `\nDİKKAT: ${kirli} dosya henüz GitHub'a gönderilmedi ve kaybolacak!` : '\nGitHub\'daki veriler etkilenmez.'}`, { baslik: 'Verileri sil', evet: 'Sil', tehlike: true }))) return;
      await GT.store.hepsiniSil();
      localStorage.removeItem('gt.silinecek');
      GT.app.ay = u.buAy(); GT.app.ayDoldur(); GT.app.ciz();
    };
    kap.appendChild(k);
  }

  GT.ayarKart = { github: githubKart, yedek: yedekKart, surum: gecmisKart, kontrol: kontrolKart, degisiklik: degisiklikKart, cihaz: cihazKart }; // v76: Ayarlar sayfası
  GT.sayfalar.ayarlar = {
    ciz(kap) {
      kap.innerHTML = '';
      GT.app.baslik(kap, 'Ayarlar & Yedek', 'GitHub senkronu, yedekler ve sürüm geçmişi');
      githubKart(kap);
      // v37: telefonda (yalnız görüntüleme) veriyi değiştiren kartlar (geçmiş ay düzeltme, sürüm geri yükleme, yedekten yükleme) yok
      if (!GT.store.bosMu()) { if (!GT.app.salt) kontrolKart(kap); degisiklikKart(kap); yedekKart(kap); if (!GT.app.salt) gecmisKart(kap); cihazKart(kap); }
      else {
        const b = u.el('<div class="kart"><h3>Başlangıç</h3><p>Bu cihazda veri yok. GitHub bağlantısını kurarsanız veriler otomatik iner; ya da yedek/başlangıç dosyasını yükleyin.</p><button class="btn">⬆ Başlangıç verisi / yedek yükle</button></div>');
        b.querySelector('button').onclick = () => GT.app.yedekYukle('degistir');
        const ex = u.el('<button class="btn ana" style="margin-left:8px">📊 Excel verisini yükle</button>');
        ex.onclick = async () => { try { if (await GT.app.baslangicYukle(false)) GT.app.ciz(); else u.bilgi('Excel verisi bulunamadı (veri\\baslangic-verisi.js).', 'Bulunamadı'); } catch (e) { u.bilgi(e.message, 'Yüklenemedi'); } };
        b.appendChild(ex);
        kap.appendChild(b);
      }
    },
  };
})();
