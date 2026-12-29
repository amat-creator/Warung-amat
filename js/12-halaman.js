// Membagi aplikasi menjadi dua halaman: Kasir dan Riwayat
(function () {
  const $ = (s) => document.querySelector(s);
  const form = $('#entryForm'), kasir = form.closest('section'), riwayat = $('#ledgerContainer').closest('section');
  const ringkasan = $('#statTotal').closest('section');
  kasir.id = 'halKasir'; riwayat.id = 'halRiwayat'; ringkasan.id = 'ringkasan';
  form.lastElementChild.id = 'tombolSimpan';

  // Tombol "Hari Baru" versi HP dipindah ke halaman Riwayat
  riwayat.firstElementChild.appendChild($('#btnNewDayMobile').parentElement);

  const lain = document.createElement('button');
  lain.type = 'button'; lain.id = 'btnLainnya';
  lain.textContent = 'Kembalian & harga cepat ▾';
  lain.onclick = () => {
    const buka = document.body.classList.toggle('lengkap');
    lain.textContent = 'Kembalian & harga cepat ' + (buka ? '▴' : '▾');
  };
  form.insertBefore(lain, $('#formError'));

  const menu = document.createElement('nav');
  menu.id = 'menuBawah'; menu.className = 'no-print';
  menu.innerHTML = '<button type="button" data-hal="kasir">🛒 Kasir</button><button type="button" data-hal="riwayat">📒 Riwayat</button>';
  document.body.appendChild(menu);

  function buka(hal) {
    document.body.dataset.hal = hal;
    menu.querySelectorAll('button').forEach((b) => b.classList.toggle('aktif', b.dataset.hal === hal));
  }
  menu.onclick = (e) => { const b = e.target.closest('[data-hal]'); if (b) buka(b.dataset.hal); };
  // "+ Tambah barang" di Riwayat langsung pindah ke Kasir
  document.addEventListener('click', (e) => { if (e.target.closest('[data-action="add-to-cust"]')) buka('kasir'); }, true);
  buka('kasir');
})();

// Pratinjau disembunyikan; teks tetap dibuat untuk dikirim
document.getElementById('waPreviewText').parentElement.style.display = 'none';

// Saklar subtotal per pelanggan di pesan WhatsApp (total akhir selalu tampil)
(function () {
  const rekap = document.getElementById('chkIncludeRecapWA');
  const label = document.createElement('label');
  label.className = 'flex items-center gap-2 text-xs font-medium text-slate-700';
  label.innerHTML = '<input type="checkbox" class="w-4 h-4"> Tampilkan subtotal per pelanggan';
  const cek = label.firstChild;
  cek.checked = localStorage.getItem('wa_subtotal') !== '0';
  cek.onchange = () => {
    localStorage.setItem('wa_subtotal', cek.checked ? '1' : '0');
    rekap.dispatchEvent(new Event('change'));
  };
  rekap.parentElement.before(label);
})();

// Tarik ke bawah untuk muat ulang
(function () {
  const info = document.createElement('div');
  info.style.cssText = 'position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:40;background:#047857;color:#fff;border-radius:99px;padding:6px 14px;font-size:12px;font-weight:700;display:none';
  document.body.appendChild(info);
  let x = 0, y = null, jarak = 0;
  function diPuncak(el) {
    for (; el; el = el.parentElement) if (el.scrollTop > 0) return false;
    return true;
  }
  function batal() { y = null; jarak = 0; info.style.display = 'none'; }
  document.addEventListener('touchstart', (e) => {
    batal();
    // Tidak berlaku di jendela pop-up dan keypad
    if (e.touches.length !== 1 || e.target.closest('.fixed, textarea') || !diPuncak(e.target)) return;
    x = e.touches[0].clientX; y = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (y === null) return;
    const dy = e.touches[0].clientY - y, dx = Math.abs(e.touches[0].clientX - x);
    jarak = dy > dx * 2 ? dy : 0;
    info.style.display = jarak > 40 ? 'block' : 'none';
    info.textContent = jarak > 130 ? 'Lepas untuk muat ulang' : 'Tarik lagi…';
  }, { passive: true });
  document.addEventListener('touchcancel', batal);
  document.addEventListener('touchend', () => {
    const muat = jarak > 130;
    batal();
    if (muat) location.reload();
  });
})();

// Daftar tunda diletakkan di bawah form Kasir
(function () {
  const bar = document.getElementById('heldCustomersBar');
  document.getElementById('halKasir').appendChild(bar);
  bar.style.marginTop = '8px';
})();

// Tombol Kosongkan isian dan Batalkan yang terakhir
(function () {
  const form = document.getElementById('entryForm');
  const baris = document.createElement('div');
  baris.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
  const kelas = 'py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-600';
  baris.innerHTML = '<button type="button" id="btnKosongkan" class="' + kelas + '">↺ Kosongkan isian</button><button type="button" id="btnUndo" class="' + kelas + '">⤺ Batalkan terakhir</button>';
  form.insertBefore(baris, document.getElementById('btnLainnya'));
  document.getElementById('btnKosongkan').onclick = () => {
    document.getElementById('btnClearProduk').click();
    ['inputHarga', 'inputMixQR', 'inputMixTunai'].forEach((id) => {
      const i = document.getElementById(id);
      i.value = '';
      i.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
})();

// Riwayat model tabel: ketuk baris untuk memunculkan tombolnya
document.getElementById('ledgerContainer').addEventListener('click', (e) => {
  if (e.target.closest('button')) return;
  const blok = e.target.closest('.blok');
  if (blok) blok.classList.toggle('buka');
});

// Keypad: tampilkan harga yang sedang diketik dan harga terakhir
(function () {
  const pad = document.getElementById('numKeypad'), label = document.getElementById('numKeypadLabel');
  const info = document.createElement('div');
  info.style.cssText = 'text-align:center;margin-bottom:10px';
  info.innerHTML = '<div style="font-size:32px;font-weight:800;color:#047857"></div><div style="font-size:13px;color:#475569"></div>';
  label.parentElement.after(info);
  function tampil() {
    const w = window.warung, t = document.querySelector('.keypad-active');
    if (!w || !t) return;
    info.firstChild.textContent = w.rp(w.angka(t.value) || 0);
    const nama = document.getElementById('inputProduk').value.trim();
    const p = t.id === 'inputHarga' && w.state.products.find((x) => w.kunci(x.name) === w.kunci(nama));
    info.lastChild.textContent = p ? p.name + (p.price > 0 ? ' · harga terakhir ' + w.rp(p.price) : '') : '';
  }
  new MutationObserver(tampil).observe(pad, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(tampil).observe(label, { childList: true, characterData: true, subtree: true });
  document.addEventListener('input', tampil);
})();
