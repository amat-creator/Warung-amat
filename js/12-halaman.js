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
