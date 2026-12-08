/* Kapanış takip: ana ekrandaki simgeden açılan pencere.
   - Aylar yan yana (takvim şeridi), tıklayınca hızlı geçiş; her ayın tamamlanma yüzdesi
   - Şirket x adım tablosu: hücreye tıklayınca ✔ (tekrar tıklayınca kaldırır); "Yazı" modunda not yazılır
   - Adım başlıkları seçilip sola/sağa taşınır (sürükle-bırak da olur), yeniden adlandırılır, silinir, eklenir
   - Yapı kilitlenince başlıklar değiştirilemez (açmak için yetkili PIN'i) */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const sutunlar = () => GT.S.ana.takipSutunlari || [];
  const deger = (ay, s, c) => { const d = GT.S.donem[ay]; return (d && d.takip && d.takip[s] && d.takip[s][c]) || ''; };
  const okMu = (v) => /^(ok|✔|✓|tamam|x)$/i.test(String(v || '').trim());

  function ilerleme(ay) {
    const sut = sutunlar(), ss = GT.h.sirketler();
    const toplam = ss.length * sut.length;
    const dolu = u.sum(ss, (s) => sut.filter((c) => String(deger(ay, s.ad, c)).trim()).length);
    return { toplam, dolu, oran: toplam ? dolu / toplam : 0 };
  }

  function excel(ay) {
    const sut = sutunlar();
    GT.xlsx.indir(`Kapanis_Takip_${ay}`, [GT.xlsx.tablo('Kapanış Takip', [{ b: 'Şirket', k: 'ad', w: 16 }].concat(sut.map((c) => ({ b: c, f: (s) => deger(ay, s.ad, c), w: 14 }))), GT.h.sirketler(), { ust: [[`Kapanış takip – ${u.ayAd(ay)}`]] })]);
  }

  async function metinSor(baslik, ilk, etiket) {
    const ic = u.el(`<div class="form"><label>${u.esc(etiket || 'Metin')}<input type="text" name="m" value="${u.esc(ilk || '')}"></label></div>`);
    return u.modal({
      baslik, icerik: ic,
      butonlar: [{ yazi: 'Vazgeç', deger: null }, { yazi: 'Tamam', tip: 'ana', deger: (c) => c.querySelector('[name=m]').value.trim() }],
      acilinca: (c) => { const i = c.querySelector('input'); i.select(); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') c.closest('.modal').querySelector('.modal-alt .btn.ana').click(); }); },
    });
  }

  function ac(baslangicAy) {
    const app = GT.app;
    let ay = baslangicAy || app.ay;
    let seciliAdim = null;
    let mod = 'isaret'; // 'isaret' | 'yazi'
    const ic = u.el('<div class="takip-pop"></div>');
    const yapiKilitli = () => !!(GT.S.ana.ayarlar && GT.S.ana.ayarlar.takipKilit);

    function hucreYaz(s, c, v) {
      if (!app.kilitKontrol(ay, true)) return false;
      const dd = GT.store.donem(ay, true);
      dd.takip[s] = dd.takip[s] || {};
      if (v) dd.takip[s][c] = v; else delete dd.takip[s][c];
      return true;
    }
    function sutunlarYaz(yeni, aciklama) {
      if (yapiKilitli()) { u.toast('🔒 Başlık yapısı kilitli. Önce "Yapı kilidini aç".', 'uyari'); return false; }
      GT.S.ana.takipSutunlari = yeni;
      GT.store.anaDegisti();
      if (aciklama) u.toast(aciklama, 'ok');
      return true;
    }

    function ciz() {
      const sut = sutunlar(), ss = GT.h.sirketler();
      const p = ilerleme(ay);
      const durumKilit = app.durumKilitli(ay);
      if (seciliAdim !== null && seciliAdim >= sut.length) seciliAdim = null;
      ic.innerHTML = '';
      // ay şeridi
      ic.appendChild(GT.ozet.aySeridi(GT.store.aylar(), ay, (a) => { ay = a; ciz(); }, (a) => {
        const x = ilerleme(a);
        return { yazi: x.toplam ? '%' + Math.round(x.oran * 100) : '–', oran: x.oran, sinif: x.toplam && x.dolu === x.toplam ? 'tamam' : '', ipucu: `${x.dolu}/${x.toplam} adım` };
      }));
      // durum satırı
      const ust = u.el(`<div class="takip-ust">
        <div class="takip-ilerleme"><b>${u.ayAd(ay)}</b><div class="ilerleme"><div style="width:${Math.round(p.oran * 100)}%"></div></div><span>${p.dolu}/${p.toplam} adım · %${Math.round(p.oran * 100)}</span></div>
        <div class="oz-sekme kucuk" title="Hücreye tıklayınca ne olsun?"><button data-mod="isaret">✔ İşaretle</button><button data-mod="yazi">✎ Yazı / not</button></div>
        <button class="btn kucuk" data-i="excel">⬇ Excel</button></div>`);
      u.$$('[data-mod]', ust).forEach((b) => b.classList.toggle('aktif', b.dataset.mod === mod));
      ic.appendChild(ust);
      if (durumKilit) {
        const k = u.el(`<div class="kilit-serit"><span class="ik">🔒</span><div><b>${u.ayAd(ay)} kilitli · yalnızca görüntüleme</b><span>Geçmiş aylar yanlışlıkla değişmesin diye kapalıdır.</span></div><button class="btn">🔓 Düzenlemeye aç</button></div>`);
        k.querySelector('button').onclick = async () => { if (await app.kilitAc(ay)) ciz(); };
        ic.appendChild(k);
      }
      // başlık (adım) yapısı araç çubuğu
      const yk = yapiKilitli();
      const arac = u.el(`<div class="takip-arac ${yk ? 'kilitli' : ''}">
        ${seciliAdim === null
          ? `<span class="soluk kucuk">${yk ? '🔒 Başlık yapısı kilitli. Adım başlığına tıklayıp tüm şirketlere ✔ koyabilir veya temizleyebilirsiniz.' : 'Bir adım başlığına tıklayın: taşı, yeniden adlandır, sil. Başlıkları sürükleyerek de sıralayabilirsiniz.'}</span>`
          : `<b class="secili-adim">“${u.esc(sut[seciliAdim])}”</b>
            <button class="btn kucuk" data-a="hepsi">✔ Tüm şirketler</button><button class="btn kucuk" data-a="temizle">✕ Temizle</button>
            ${yk ? '' : `<span class="ayrac-cizgi"></span><button class="btn kucuk" data-a="sol" ${seciliAdim === 0 ? 'disabled' : ''}>◀ Sola</button><button class="btn kucuk" data-a="sag" ${seciliAdim === sut.length - 1 ? 'disabled' : ''}>Sağa ▶</button>
            <button class="btn kucuk" data-a="ad">✎ Yeniden adlandır</button><button class="btn kucuk tehlike" data-a="sil">🗑 Sil</button>`}
            <button class="btn kucuk" data-a="birak">Seçimi bırak</button>`}
        <span class="bosluk"></span>
        ${yk ? '<button class="btn kucuk" data-a="kilitAc">🔓 Yapı kilidini aç</button>' : '<button class="btn kucuk" data-a="ekle">＋ Adım ekle</button><button class="btn kucuk ana" data-a="kilitle">🔒 Yapıyı kilitle</button>'}</div>`);
      ic.appendChild(arac);
      // tablo
      let t = `<table class="grid ro takip-tablo ${durumKilit ? 'kilitli-tablo' : ''}"><thead><tr><th class="sabit">Şirket</th>`;
      sut.forEach((c, i) => { t += `<th class="adim-bas ${i === seciliAdim ? 'secili' : ''}" data-i="${i}" ${yk ? '' : 'draggable="true"'} title="${yk ? 'Tıklayın: tümünü işaretle / temizle' : 'Tıklayın: taşı / adlandır / sil · sürükleyip bırakın'}">${u.esc(c)}</th>`; });
      t += '<th class="sag">Durum</th></tr></thead><tbody>';
      for (const s of ss) {
        const n = sut.filter((c) => String(deger(ay, s.ad, c)).trim()).length;
        t += `<tr class="renk-satir" style="--renk:${u.sirketRenk(s.ad)}"><td class="sabit">${u.esc(s.ad)}</td>`;
        sut.forEach((c, i) => {
          const v = deger(ay, s.ad, c);
          const ok = okMu(v);
          t += `<td class="tk ${ok ? 'ok' : v ? 'not' : ''} ${i === seciliAdim ? 'secili-sut' : ''} ${durumKilit ? 'kilitli' : ''}" data-s="${u.esc(s.ad)}" data-c="${i}" title="${u.esc(v || 'Boş · tıklayınca ✔')}">${ok ? '✔' : u.esc(v)}</td>`;
        });
        t += `<td class="sag"><span class="rozet ${n === sut.length && n ? 'yesil' : n ? 'sari' : ''}">${n}/${sut.length}</span></td></tr>`;
      }
      t += '</tbody><tfoot><tr><td class="sabit">Tamamlanan</td>';
      sut.forEach((c, i) => { const n = ss.filter((s) => String(deger(ay, s.ad, c)).trim()).length; t += `<td class="orta ${i === seciliAdim ? 'secili-sut' : ''}">${n}/${ss.length}</td>`; });
      t += `<td class="sag">${p.dolu}/${p.toplam}</td></tr></tfoot></table>`;
      const tk = u.el(`<div>${GT.grid.sar(t, 'takip-sar')}</div>`);
      ic.appendChild(tk);
      // notlar
      const d = GT.S.donem[ay];
      const not = u.el(`<div class="takip-not"><label>📝 ${u.ayAd(ay)} notları</label><textarea placeholder="Bu ayla ilgili notlar (fatura bekleyenler, açıklamalar…)" ${durumKilit ? 'disabled' : ''}>${u.esc((d && d.notlar) || '')}</textarea></div>`);
      not.querySelector('textarea').addEventListener('change', (e) => {
        if (!app.kilitKontrol(ay, true)) { e.target.value = (d && d.notlar) || ''; return; }
        const dd = GT.store.donem(ay, true); dd.notlar = e.target.value; GT.store.donemDegisti(ay); u.toast('Not kaydedildi', 'ok');
      });
      ic.appendChild(not);

      // ---- olaylar ----
      ust.addEventListener('click', (e) => {
        const m = e.target.closest('[data-mod]');
        if (m) { mod = m.dataset.mod; ciz(); return; }
        if (e.target.closest('[data-i=excel]')) excel(ay);
      });
      arac.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-a]');
        if (!b) return;
        const a = b.dataset.a, liste = sutunlar().slice();
        if (a === 'birak') { seciliAdim = null; ciz(); return; }
        if (a === 'hepsi' || a === 'temizle') {
          const c = liste[seciliAdim];
          if (a === 'temizle' && !(await u.onay(`"${c}" adımı ${u.ayAd(ay)} için tüm şirketlerde temizlensin mi?`))) return;
          let ok = true;
          for (const s of ss) { if (!hucreYaz(s.ad, c, a === 'hepsi' ? (deger(ay, s.ad, c) || 'ok') : '')) { ok = false; break; } }
          if (ok) GT.store.donemDegisti(ay);
          ciz(); return;
        }
        if (a === 'sol' || a === 'sag') {
          const j = seciliAdim + (a === 'sol' ? -1 : 1);
          [liste[seciliAdim], liste[j]] = [liste[j], liste[seciliAdim]];
          if (sutunlarYaz(liste)) seciliAdim = j;
          ciz(); return;
        }
        if (a === 'ad') {
          const eski = liste[seciliAdim];
          const yeni = await metinSor('Adımı yeniden adlandır', eski, 'Yeni ad');
          if (!yeni || yeni === eski) return;
          if (liste.includes(yeni)) { u.toast('Bu adda bir adım zaten var', 'hata'); return; }
          liste[seciliAdim] = yeni;
          if (!sutunlarYaz(liste)) return;
          // tüm aylardaki kayıtları yeni ada taşı (değer değişmez, yalnız başlık adı)
          GT.store.serbestIslem(() => {
            for (const m of GT.store.aylar()) {
              const dd = GT.S.donem[m];
              if (!dd || !dd.takip) continue;
              let degisti = false;
              for (const s of Object.keys(dd.takip)) { const r = dd.takip[s]; if (r && Object.prototype.hasOwnProperty.call(r, eski)) { r[yeni] = r[eski]; delete r[eski]; degisti = true; } }
              if (degisti) GT.store.donemDegisti(m);
            }
          });
          u.toast(`"${eski}" → "${yeni}"`, 'ok');
          ciz(); return;
        }
        if (a === 'sil') {
          const c = liste[seciliAdim];
          if (!(await u.onay(`"${c}" adımı takip listesinden silinsin mi?\nAylardaki eski işaretler silinmez; aynı adla tekrar eklerseniz geri gelir.`, { evet: 'Sil', tehlike: true }))) return;
          liste.splice(seciliAdim, 1);
          if (sutunlarYaz(liste, `"${c}" silindi · geri almak için ↶`)) seciliAdim = null;
          ciz(); return;
        }
        if (a === 'ekle') {
          const ad = await metinSor('Yeni adım', '', 'Adım adı (ör. "Banka talimatı")');
          if (!ad) return;
          if (liste.includes(ad)) { u.toast('Bu adda bir adım zaten var', 'hata'); return; }
          liste.push(ad);
          if (sutunlarYaz(liste)) seciliAdim = liste.length - 1;
          ciz(); return;
        }
        if (a === 'kilitle') {
          GT.S.ana.ayarlar.takipKilit = true; GT.store.anaDegisti();
          seciliAdim = null; u.toast('🔒 Başlık yapısı kilitlendi', 'ok'); ciz(); return;
        }
        if (a === 'kilitAc') {
          if (!(await app.yetkiIste('Kapanış takip başlık yapısı değişikliğe açılsın mı'))) return;
          GT.S.ana.ayarlar.takipKilit = false; GT.store.anaDegisti();
          u.toast('🔓 Başlıklar düzenlemeye açıldı', 'ok'); ciz();
        }
      });
      const tablo = tk.querySelector('table');
      tablo.addEventListener('click', async (e) => {
        const th = e.target.closest('th.adim-bas');
        if (th) { const i = +th.dataset.i; seciliAdim = seciliAdim === i ? null : i; ciz(); return; }
        const td = e.target.closest('td.tk');
        if (!td) return;
        const s = td.dataset.s, c = sut[+td.dataset.c];
        if (durumKilit) { app.kilitKontrol(ay, true); return; }
        const v = deger(ay, s, c);
        if (mod === 'yazi' || (v && !okMu(v))) {
          const yeni = await metinSor(`${s} · ${c}`, v, 'Not (boş bırakırsanız silinir; "ok" = ✔)');
          if (yeni === null) return;
          if (hucreYaz(s, c, yeni)) GT.store.donemDegisti(ay);
        } else if (hucreYaz(s, c, okMu(v) ? '' : 'ok')) GT.store.donemDegisti(ay);
        ciz();
      });
      // başlıkları sürükleyerek sırala
      if (!yk) {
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
    }

    u.modal({ baslik: '✅ Kapanış takip', icerik: ic, genis: true, butonlar: [{ yazi: 'Kapat', tip: 'ana', deger: true }], acilinca: () => ciz() }).then(() => app.ciz());
  }

  GT.takip = { ac, ilerleme };
})();
