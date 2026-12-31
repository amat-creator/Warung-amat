// Halaman Produk dan arsip harian
(function () {
  const w = window.warung, $ = (s) => document.querySelector(s);
  const hal = document.createElement('section');
  hal.id = 'halProduk';
  hal.innerHTML = '<div class="tab"><button data-tab="0">Harga Tetap</button><button data-tab="1">Harga Berubah</button></div>' +
    '<input id="cariProduk" type="search" placeholder="Cari produk…">' +
    '<div class="alat"><button id="modePilih">Pilih</button><button id="pilihSemua">Pilih semua</button><button id="pindahPilihan">Pindahkan</button></div><div id="daftarProduk"></div>';
  $('#halKasir').parentElement.appendChild(hal);

  let tab = 0, pilih = false;
  const dipilih = new Set();
  const berubah = (p) => w.daftarBerubah().includes(w.kunci(p.name));
  const tampil = () => w.state.products.filter((p) => berubah(p) === !!tab && p.name.toLowerCase().includes($('#cariProduk').value.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  function gambar() {
    hal.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('aktif', +b.dataset.tab === tab));
    $('#modePilih').textContent = pilih ? 'Batal' : 'Pilih';
    $('#pilihSemua').hidden = $('#pindahPilihan').hidden = !pilih;
    $('#pindahPilihan').textContent = 'Pindah ke ' + (tab ? 'Tetap' : 'Berubah') + ' (' + dipilih.size + ')';
    $('#daftarProduk').innerHTML = tampil().map((p) => '<div class="brg" data-id="' + w.esc(p.id) + '">' +
      (pilih ? '<input type="checkbox"' + (dipilih.has(p.id) ? ' checked' : '') + '>' : '') +
      '<span>' + w.esc(p.name) + '<small>' + (tab ? 'Harga diisi saat jual' : p.price > 0 ? w.rp(p.price) : '⚠ Isi harga dulu') + '</small></span>' +
      (pilih ? '' : '<button data-aksi="pindah">Pindahkan</button><button data-aksi="edit">Edit</button><button data-aksi="hapus">Hapus</button>') +
      '</div>').join('') || '<p>Belum ada produk.</p>';
  }
  function pindah(ids) {
    const daftar = new Set(w.daftarBerubah());
    w.state.products.filter((p) => ids.includes(p.id)).forEach((p) => daftar[tab ? 'delete' : 'add'](w.kunci(p.name)));
    localStorage.setItem('harga_berubah', JSON.stringify([...daftar]));
    dipilih.clear(); pilih = false; w.simpan();
  }
  hal.addEventListener('click', (e) => {
    const t = e.target;
    if (t.dataset.tab) { tab = +t.dataset.tab; dipilih.clear(); }
    else if (t.id === 'modePilih') { pilih = !pilih; dipilih.clear(); }
    else if (t.id === 'pilihSemua') tampil().forEach((p) => dipilih.add(p.id));
    else if (t.id === 'pindahPilihan') { if (dipilih.size) pindah([...dipilih]); return; }
    else {
      const baris = t.closest('.brg');
      if (!baris) return;
      const p = w.state.products.find((x) => x.id === baris.dataset.id);
      if (pilih) dipilih[dipilih.has(p.id) ? 'delete' : 'add'](p.id);
      else if (t.dataset.aksi === 'pindah') return pindah([p.id]);
      else if (t.dataset.aksi === 'hapus') return w.konfirmasi('Hapus Produk?', p.name, () => { w.state.products = w.state.products.filter((x) => x !== p); w.simpan(); });
      else if (t.dataset.aksi === 'edit') return bukaModalEdit(p); else return;
    }
    gambar();
  });
  $('#cariProduk').addEventListener('input', gambar);

  const menu = $('#menuBawah'), tombol = document.createElement('button');
  tombol.type = 'button'; tombol.dataset.hal = 'produk'; tombol.textContent = '📦 Produk';
  menu.appendChild(tombol);

  const arsip = document.createElement('details');
  arsip.id = 'arsip';
  $('#halRiwayat').prepend(arsip);

  function bacaArsip() {
    try { return JSON.parse(localStorage.getItem('arsip')) || []; } catch (e) { return []; }
  }
  function tulisArsip(data) {
    data.sort((a, b) => String(b.tgl).localeCompare(String(a.tgl)));
    localStorage.setItem('arsip', JSON.stringify(data.slice(0, 180)));
  }
  function simpanHariKeArsip(tgl, customers) {
    if (!tgl) return;
    let data = bacaArsip().filter((h) => h.tgl !== tgl);
    if (Array.isArray(customers) && customers.length > 0) {
      data.push({ tgl: tgl, customers: JSON.parse(JSON.stringify(customers)) });
    }
    tulisArsip(data);
  }
  function simpanSettingsAktif() {
    try {
      const s = JSON.parse(localStorage.getItem('cpq_empty_settings_v1')) || {};
      s.reportDate = w.state.reportDate;
      s.storeName = w.state.storeName || '';
      s.bossPhone = w.state.bossPhone || '';
      localStorage.setItem('cpq_empty_settings_v1', JSON.stringify(s));
    } catch (e) {}
  }
  function gantiTanggalAktif(tglBaru) {
    if (!tglBaru || tglBaru === w.state.reportDate) return;
    // Simpan data hari yang sedang dibuka ke arsip tanpa menghapusnya
    simpanHariKeArsip(w.state.reportDate, w.state.customers);
    // Ambil data tanggal tujuan (jika belum ada, otomatis kosong = Rp 0)
    const arsipData = bacaArsip();
    const target = arsipData.find((h) => h.tgl === tglBaru);
    w.state.reportDate = tglBaru;
    w.state.customers = target && Array.isArray(target.customers)
      ? JSON.parse(JSON.stringify(target.customers))
      : [];
    w.state.pendingDrafts = [];
    localStorage.setItem('cpq_empty_customers_v1', JSON.stringify(w.state.customers));
    localStorage.setItem('cpq_empty_pending_drafts_v1', '[]');
    simpanSettingsAktif();
    const noInp = $('#inputNo');
    if (noInp) {
      const maxNo = w.state.customers.reduce((m, c) => (c.no > m ? c.no : m), 0);
      noInp.value = maxNo + 1;
    }
    w.simpan();
  }
  function hitungTotalCustomers(customers) {
    let total = 0, tunai = 0, qr = 0, brg = 0;
    (customers || []).forEach((c) => (c.items || []).forEach((i) => {
      const p = Math.max(0, Math.round(Number(i.price) || 0));
      total += p; brg++;
      if (i.payment === 'qr') qr += p;
      else if (i.payment === 'campur') {
        const q = Math.min(p, Math.max(0, Math.round(Number(i.qrAmount) || 0)));
        qr += q; tunai += (p - q);
      } else tunai += p;
    }));
    return { total, tunai, qr, brg, plg: (customers || []).length };
  }
  function ambilSemuaHari() {
    const map = new Map();
    bacaArsip().forEach((h) => { if (h && h.tgl) map.set(h.tgl, h.customers || []); });
    if (w.state.reportDate) map.set(w.state.reportDate, w.state.customers || []);
    return Array.from(map.entries())
      .map(([tgl, customers]) => ({ tgl, customers }))
      .sort((a, b) => String(b.tgl).localeCompare(String(a.tgl)));
  }

  function ubahTanggalArsip(tglLama) {
    const tglBaru = prompt('Ubah tanggal "' + tglLama + '" ke tanggal baru (YYYY-MM-DD):', tglLama);
    if (!tglBaru) return;
    const bersih = tglBaru.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bersih)) {
      alert('Format tanggal harus YYYY-MM-DD (contoh: 2026-12-30).');
      return;
    }
    if (bersih === tglLama) return;

    const sedangAktif = (tglLama === w.state.reportDate);
    let data = bacaArsip();
    const sumber = sedangAktif
      ? JSON.parse(JSON.stringify(w.state.customers || []))
      : ((data.find((h) => h.tgl === tglLama) || {}).customers || []);

    const adaTujuan = (bersih === w.state.reportDate)
      ? (w.state.customers || [])
      : ((data.find((h) => h.tgl === bersih) || {}).customers || []);

    let hasil = sumber;
    if (adaTujuan.length > 0) {
      const gabung = confirm('Tanggal ' + bersih + ' sudah ada ' + adaTujuan.length + ' pelanggan. Gabungkan transaksi?');
      if (!gabung) return;
      let maxNo = adaTujuan.reduce((m, c) => (c.no > m ? c.no : m), 0);
      hasil = adaTujuan.concat(sumber.map((c) => Object.assign({}, c, { no: ++maxNo })));
    }

    // Hapus tanggal lama dari arsip
    data = data.filter((h) => h.tgl !== tglLama && h.tgl !== bersih);
    if (hasil.length > 0) {
      data.push({ tgl: bersih, customers: hasil });
    }
    tulisArsip(data);

    if (sedangAktif) {
      w.state.reportDate = bersih;
      w.state.customers = hasil;
      localStorage.setItem('cpq_empty_customers_v1', JSON.stringify(w.state.customers));
      simpanSettingsAktif();
    } else if (bersih === w.state.reportDate) {
      w.state.customers = hasil;
      localStorage.setItem('cpq_empty_customers_v1', JSON.stringify(w.state.customers));
    }
    w.simpan();
  }

  const dipilihArsip = new Set();

  function hapusArsipTanggal(tglHapus) {
    if (tglHapus === w.state.reportDate) {
      alert('Tanggal yang sedang aktif tidak bisa dihapus dari sini.');
      return;
    }
    if (!confirm('Hapus arsip tanggal ' + tglHapus + '? Data tidak bisa dikembalikan.')) return;
    dipilihArsip.delete(tglHapus);
    tulisArsip(bacaArsip().filter((h) => h.tgl !== tglHapus));
    gambarArsip();
  }

  function hapusArsipTerpilih() {
    const daftar = Array.from(dipilihArsip).filter((t) => t !== w.state.reportDate);
    if (daftar.length === 0) {
      alert('Centang dulu tanggal arsip yang mau dihapus.');
      return;
    }
    if (!confirm('Hapus ' + daftar.length + ' arsip yang dipilih? Data tidak bisa dikembalikan.')) return;
    tulisArsip(bacaArsip().filter((h) => !dipilihArsip.has(h.tgl)));
    dipilihArsip.clear();
    gambarArsip();
  }

  function hapusSemuaArsip() {
    const arsipData = bacaArsip().filter((h) => h.tgl !== w.state.reportDate);
    const adaAktif = Array.isArray(w.state.customers) && w.state.customers.length > 0;
    if (arsipData.length === 0 && !adaAktif) {
      alert('Tidak ada data arsip atau transaksi untuk dihapus.');
      return;
    }
    if (!confirm('Hapus SEMUA ' + arsipData.length + ' arsip harian? Data tidak bisa dikembalikan.')) return;
    tulisArsip([]);
    dipilihArsip.clear();
    if (adaAktif && confirm('Sekalian kosongkan transaksi hari aktif (' + w.state.reportDate + ')?')) {
      w.state.customers = [];
      w.state.pendingDrafts = [];
      localStorage.setItem('cpq_empty_customers_v1', '[]');
      localStorage.setItem('cpq_empty_pending_drafts_v1', '[]');
      const noInp = $('#inputNo');
      if (noInp) noInp.value = 1;
      w.simpan();
      return;
    }
    gambarArsip();
  }

  let tglDari = '', tglSampai = '';
  arsip.addEventListener('change', (e) => {
    const chk = e.target;
    if (chk.dataset && chk.dataset.pilihTgl) {
      if (chk.checked) dipilihArsip.add(chk.dataset.pilihTgl);
      else dipilihArsip.delete(chk.dataset.pilihTgl);
      const btnHapus = $('#btnHapusDipilih');
      if (btnHapus) btnHapus.textContent = 'Hapus Dipilih (' + dipilihArsip.size + ')';
    }
  });

  arsip.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.id === 'btnBukaTgl') {
      const inp = $('#inpTglAktif');
      if (inp && inp.value) gantiTanggalAktif(inp.value);
    } else if (btn.id === 'btnCekOmset') {
      tglDari = ($('#inpOmsetDari') && $('#inpOmsetDari').value) || '';
      tglSampai = ($('#inpOmsetSampai') && $('#inpOmsetSampai').value) || '';
      gambarOmset();
    } else if (btn.id === 'btnPilihSemuaArsip') {
      const daftarNonAktif = ambilSemuaHari()
        .filter((h) => h.customers.length > 0 && h.tgl !== w.state.reportDate)
        .map((h) => h.tgl);
      if (daftarNonAktif.length === 0) return;
      const semuaSudahDipilih = daftarNonAktif.every((t) => dipilihArsip.has(t));
      if (semuaSudahDipilih) dipilihArsip.clear();
      else daftarNonAktif.forEach((t) => dipilihArsip.add(t));
      gambarArsip();
    } else if (btn.id === 'btnHapusDipilih') {
      hapusArsipTerpilih();
    } else if (btn.id === 'btnHapusSemuaArsip') {
      hapusSemuaArsip();
    } else if (btn.dataset.bukaTgl) {
      gantiTanggalAktif(btn.dataset.bukaTgl);
    } else if (btn.dataset.ubahTgl) {
      ubahTanggalArsip(btn.dataset.ubahTgl);
    } else if (btn.dataset.hapusTgl) {
      hapusArsipTanggal(btn.dataset.hapusTgl);
    }
  });

  function gambarOmset() {
    const hasilEl = $('#hasilOmset');
    if (!hasilEl) return;
    const semua = ambilSemuaHari().filter((h) => {
      if (tglDari && h.tgl < tglDari) return false;
      if (tglSampai && h.tgl > tglSampai) return false;
      return h.customers.length > 0;
    });
    let total = 0, tunai = 0, qr = 0, brg = 0, plg = 0;
    semua.forEach((h) => {
      const t = hitungTotalCustomers(h.customers);
      total += t.total; tunai += t.tunai; qr += t.qr; brg += t.brg; plg += t.plg;
    });
    hasilEl.innerHTML =
      '<div class="omset-box">' +
        '<div><strong>Omset ' + semua.length + ' hari: ' + w.rp(total) + '</strong></div>' +
        '<div class="omset-sub">Tunai: ' + w.rp(tunai) + ' · QR: ' + w.rp(qr) + ' · ' + plg + ' plg · ' + brg + ' brg</div>' +
      '</div>';
  }

  function gambarArsip() {
    const semua = ambilSemuaHari().filter((h) => h.customers.length > 0 || h.tgl === w.state.reportDate);
    if (!tglDari) tglDari = w.state.reportDate;
    if (!tglSampai) tglSampai = w.state.reportDate;
    arsip.innerHTML =
      '<summary>📅 Tanggal: ' + w.esc(w.state.reportDate) + ' · Arsip (' + semua.length + ')</summary>' +
      '<div class="panel-tgl">' +
        '<div class="baris-tgl">' +
          '<input id="inpTglAktif" type="date" value="' + w.esc(w.state.reportDate) + '">' +
          '<button type="button" id="btnBukaTgl">Buka / Mulai</button>' +
        '</div>' +
        '<div class="baris-tgl" style="margin-top:6px">' +
          '<input id="inpOmsetDari" type="date" value="' + w.esc(tglDari) + '">' +
          '<span>s/d</span>' +
          '<input id="inpOmsetSampai" type="date" value="' + w.esc(tglSampai) + '">' +
          '<button type="button" id="btnCekOmset">Hitung</button>' +
        '</div>' +
        '<div id="hasilOmset"></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;">' +
          '<button type="button" id="btnPilihSemuaArsip" style="padding:4px 8px;font-size:10px;font-weight:700;border-radius:7px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;">Pilih Semua</button>' +
          '<button type="button" id="btnHapusDipilih" style="padding:4px 8px;font-size:10px;font-weight:700;border-radius:7px;border:1px solid #fecdd3;background:#fff1f2;color:#be123c;">Hapus Dipilih (' + dipilihArsip.size + ')</button>' +
          '<button type="button" id="btnHapusSemuaArsip" style="margin-left:auto;padding:4px 8px;font-size:10px;font-weight:700;border-radius:7px;border:1px solid #fda4af;background:#be123c;color:#ffffff;">Hapus Semua</button>' +
        '</div>' +
        '<div class="daftar-arsip">' +
          semua.map((h) => {
            const t = hitungTotalCustomers(h.customers);
            const isAktif = h.tgl === w.state.reportDate;
            const aktif = isAktif ? ' (Aktif)' : '';
            const cek = dipilihArsip.has(h.tgl) ? ' checked' : '';
            return '<div class="item-arsip">' +
              '<label style="display:flex;align-items:center;gap:6px;min-width:0;cursor:pointer;">' +
                (isAktif
                  ? '<span style="display:inline-block;width:15px;"></span>'
                  : '<input type="checkbox" data-pilih-tgl="' + w.esc(h.tgl) + '"' + cek + ' style="width:15px;height:15px;accent-color:#be123c;">') +
                '<span><strong>' + w.esc(h.tgl) + aktif + '</strong><br><small>' + w.rp(t.total) + ' · ' + t.plg + ' plg</small></span>' +
              '</label>' +
              '<div style="display:flex;gap:4px;">' +
                (isAktif ? '' : '<button type="button" data-buka-tgl="' + w.esc(h.tgl) + '">Buka</button>') +
                '<button type="button" data-ubah-tgl="' + w.esc(h.tgl) + '">Ubah Tgl</button>' +
                (isAktif ? '' : '<button type="button" data-hapus-tgl="' + w.esc(h.tgl) + '" style="color:#be123c;border-color:#fecdd3;background:#fff1f2;">Hapus</button>') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
    gambarOmset();
  }
  document.addEventListener('warung:render', () => { gambar(); gambarArsip(); });
  gambar(); gambarArsip();

  let produkSedangEdit = null;
  const modalEdit = document.createElement('div');
  modalEdit.id = 'modalEditProduk';
  modalEdit.hidden = true;
  modalEdit.innerHTML = '<div class="kartu">' +
    '<h3>Edit Produk</h3>' +
    '<label for="mEditNama">Nama produk</label><input id="mEditNama" type="text">' +
    '<label for="mEditHarga">Harga satuan (Rp penuh)</label><input id="mEditHarga" type="number" inputmode="numeric">' +
    '<div class="tombol-bar"><button type="button" class="btn-batal" id="mEditBatal">Batal</button><button type="button" class="btn-simpan" id="mEditSimpan">Simpan</button></div>' +
    '</div>';
  document.body.appendChild(modalEdit);
  function bukaModalEdit(p) {
    produkSedangEdit = p;
    $('#mEditNama').value = p.name;
    $('#mEditHarga').value = p.price || '';
    modalEdit.hidden = false;
    setTimeout(() => $('#mEditNama').focus(), 50);
  }
  modalEdit.addEventListener('click', (e) => {
    if (e.target === modalEdit || e.target.id === 'mEditBatal') modalEdit.hidden = true;
  });
  $('#mEditSimpan').addEventListener('click', () => {
    const p = produkSedangEdit;
    if (!p) return;
    const nama = $('#mEditNama').value.trim();
    if (!nama) return alert('Nama produk tidak boleh kosong.');
    if (w.state.products.some((x) => x !== p && w.kunci(x.name) === w.kunci(nama))) return alert('Nama itu sudah dipakai.');
    const bersih = String($('#mEditHarga').value || '').replace(/\D/g, '');
    if (berubah(p)) localStorage.setItem('harga_berubah', JSON.stringify(w.daftarBerubah().map((k) => k === w.kunci(p.name) ? w.kunci(nama) : k)));
    p.name = nama;
    if (bersih !== '') p.price = Number(bersih);
    modalEdit.hidden = true;
    w.simpan();
  });
})();
