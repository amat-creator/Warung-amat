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
  function gambarArsip() {
    let data = [];
    try { data = JSON.parse(localStorage.getItem('arsip')) || []; } catch (e) {}
    arsip.innerHTML = '<summary>🗂 Arsip harian (' + data.length + ')</summary><div>' + data.map((h) => {
      const barang = h.customers.flatMap((c) => c.items.map((i) => ({ no: c.no, i })));
      return '<details><summary class="tabular-nums">' + w.esc(h.tgl) + ' — ' + w.rp(barang.reduce((n, b) => n + b.i.price, 0)) + '</summary>' +
        barang.map((b) => '<p>No. ' + b.no + ' · ' + w.esc(w.label(b.i)) + ' — ' + w.rp(b.i.price) + '</p>').join('') + '</details>';
    }).join('') + '</div>';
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
