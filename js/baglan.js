/* Telefona bağlama: bu cihazdaki GitHub bağlantısını QR kodla telefona taşır (token yazmadan).
   Bağlantı adresi: <program adresi>#baglan=1~sahip~depo~dal~token (her parça URL-kodlu).
   "#…" kısmı tarayıcıdan sunucuya hiç gönderilmez; program açılır açılmaz adres çubuğundan da silinir. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const ONEK = '#baglan=';
  const ADRES = 'gt.programAdresi';

  /** Telefonda açılacak program adresi: internetteki kopyada kendi adresi, masaüstünde GitHub Pages adresi */
  function varsayilanAdres(a) {
    if (/^https:$/.test(location.protocol)) return location.origin + location.pathname.replace(/index\.html$/, '');
    return `https://${String((a && a.owner) || '').toLowerCase()}.github.io/gaz-takip/`;
  }
  const programAdresi = (a) => localStorage.getItem(ADRES) || varsayilanAdres(a);

  function link(a, adres) {
    const p = ['1', a.owner, a.repo, a.branch || 'main', a.token].map((x) => encodeURIComponent(x));
    return String(adres).trim().replace(/#.*$/, '') + ONEK + p.join('~');
  }

  /** Bir adresten ya da yapıştırılan metinden bağlantı bilgisini çözer; geçersizse null */
  function coz(metin) {
    const s = String(metin || ''), i = s.indexOf(ONEK);
    if (i < 0) return null;
    const p = s.slice(i + ONEK.length).trim().split('~').map((x) => { try { return decodeURIComponent(x); } catch (e) { return ''; } });
    if (p[0] !== '1' || p.length < 5) return null;
    const [, owner, repo, branch, token] = p;
    if (!/^[A-Za-z0-9-]+$/.test(owner) || !/^[A-Za-z0-9._-]+$/.test(repo) || !/^(github_pat_|ghp_)\w+$/.test(token)) return null;
    return { owner, repo, branch: branch || 'main', token };
  }

  /** Açılış adresinde bağlantı varsa alır ve adresten hemen siler (tarayıcı geçmişinde kalmasın) */
  function adrestenAl() {
    if (!location.hash.startsWith(ONEK)) return null;
    const b = coz(location.hash);
    history.replaceState(null, '', location.pathname + location.search + '#/panel');
    return b;
  }

  /** Bağlantıyı dener, kaydeder ve verileri eşitler. Başarılıysa true. (Ayarlar > Kaydet ve bağlan da bunu kullanır) */
  async function kur(yeni, { dalBos = false } = {}) {
    const eski = GT.gh.ayar();
    const geriAl = () => { if (eski) GT.gh.ayarKaydet(eski); else GT.gh.ayarSil(); };
    GT.gh.ayarKaydet(yeni);
    try {
      const t = await GT.gh.test();
      if (!t.izin.push) throw new Error('Token bu depoya yazma iznine sahip değil (Contents: Read and write gerekli).');
      if (!t.ozel && !(await u.onay(`"${t.ad}" deposu HERKESE AÇIK (public). Şirket verileri herkes tarafından görülebilir!\nYine de bu depoyu kullanmak istiyor musunuz? (Önerilen: depoyu Private yapın.)`, { baslik: 'Dikkat: açık depo', evet: 'Yine de kullan', tehlike: true }))) { geriAl(); return false; }
      if (t.varsayilanDal && dalBos) { yeni.branch = t.varsayilanDal; GT.gh.ayarKaydet(yeni); }
      u.toast(`Bağlandı: ${t.ad}`, 'ok');
    } catch (e) {
      geriAl();
      u.bilgi('Bağlanılamadı: ' + e.message, 'GitHub');
      return false;
    }
    await GT.sync.calistir();
    return true;
  }

  /** Telefonda: QR'dan gelen bağlantıyı onay alıp kurar */
  async function uygula(b) {
    const a = GT.gh.ayar();
    if (a && a.owner === b.owner && a.repo === b.repo && a.token === b.token && (a.branch || 'main') === b.branch) { u.toast('Bu cihaz zaten bağlı', 'ok'); return false; }
    const degisir = !!(a && a.token && (a.owner !== b.owner || a.repo !== b.repo));
    const mesaj = `Bu cihaz GitHub'daki ${b.owner}/${b.repo} deposuna bağlanacak: veriler buraya inecek, burada yapılan değişiklikler oraya kaydedilecek.`
      + (degisir ? `\nŞu anki bağlantı (${a.owner}/${a.repo}) bununla DEĞİŞTİRİLECEK.` : '')
      + '\n\nBu kodu kendi bilgisayarınızdaki Gaz Takip Programı\'ndan okuttuysanız "Bağlan"a basın.';
    if (!(await u.onay(mesaj, { baslik: '📱 Telefona bağla', evet: 'Bağlan', tehlike: degisir }))) return false;
    return kur(b);
  }

  /** Masaüstünde: bağlantıyı QR kod olarak gösterir */
  function qrGoster() {
    const a = GT.gh.ayar();
    if (!GT.gh.ayarli()) { u.toast('Önce bu cihazda GitHub bağlantısını kurun', 'hata'); return; }
    const ic = u.el(`<div class="qr-bag">
      <p>Telefonun <b>kamerasıyla</b> bu kodu okutun ve çıkan bağlantıya dokunun. Program telefonda açılır, <b>${u.esc(a.owner)}/${u.esc(a.repo)}</b> deposuna bağlanır ve veriler kendiliğinden iner.</p>
      <div class="qr-kutu"></div>
      <div class="uyari-kutu kirmizi kucuk">Bu kod GitHub erişim anahtarınızı içerir: kimseye göstermeyin, fotoğrafını ya da ekran görüntüsünü paylaşmayın. Telefon bağlanınca pencereyi kapatın.</div>
      <p class="soluk kucuk">Bağlandıktan sonra telefonda tarayıcı menüsünden <b>Ana ekrana ekle</b> diyerek programı uygulama gibi açabilirsiniz. iPhone'da ana ekrandaki uygulama Safari'den ayrı çalışır; orada bağlantı yoksa Ayarlar'daki "Erişim anahtarı" kutusuna QR'daki bağlantıyı yapıştırabilirsiniz.</p>
      <details class="kucuk"><summary>Program adresi</summary><label>Telefonda açılacak adres<input type="text" name="adres" value="${u.esc(programAdresi(a))}" autocomplete="off"></label></details>
    </div>`);
    const kutu = ic.querySelector('.qr-kutu'), adres = ic.querySelector('[name=adres]');
    const ciz = () => {
      try { kutu.innerHTML = GT.qr.svg(link(a, adres.value), { ec: 'M', piksel: 300 }); }
      catch (e) { kutu.innerHTML = `<div class="uyari-kutu kirmizi">${u.esc(e.message)}</div>`; }
    };
    adres.addEventListener('change', () => {
      const v = adres.value.trim();
      if (!v || v === varsayilanAdres(a)) localStorage.removeItem(ADRES); else localStorage.setItem(ADRES, v);
      ciz();
    });
    ciz();
    return u.modal({ baslik: '📱 Telefona bağla', icerik: ic, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: true }] });
  }

  GT.baglan = { link, coz, adrestenAl, kur, uygula, qrGoster, programAdresi };
})();
