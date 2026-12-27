// Service worker sederhana: cache-first untuk file aplikasi,
// dan menyimpan salinan sumber daya eksternal (Tailwind, font) saat pertama kali online
// supaya aplikasi tetap bisa dibuka walau sedang offline.

const CACHE_NAME = 'catatan-penjualan-cache-v4';

const APP_SHELL = [
  './',
  './index.html',
  './style.css',
  './js/01-header.js',
  './js/02-ringkasan.js',
  './js/03-form-transaksi.js',
  './js/04-buku-catatan.js',
  './js/05-modal-kembalian.js',
  './js/06-modal-produk.js',
  './js/07-modal-edit.js',
  './js/08-modal-whatsapp.js',
  './js/09-modal-pengaturan.js',
  './js/10-modal-konfirmasi.js',
  './js/11-keypad.js',
  './js/script.js',
  './js/12-halaman.js',
  './js/daftar-sw.js',
  './manifest.json',
  './icon/icon-32.png',
  './icon/icon-180.png',
  './icon/icon-192.png',
  './icon/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) { return key !== CACHE_NAME; })
            .map(function (key) { return caches.delete(key); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;

  // Hanya tangani permintaan GET
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) {
        // Untuk file aplikasi sendiri: pakai cache dulu, lalu perbarui cache di latar belakang.
        const fetchPromise = fetch(req).then(function (networkResponse) {
          if (networkResponse && networkResponse.ok) {
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, networkResponse.clone());
            });
          }
          return networkResponse;
        }).catch(function () { return cached; });
        return cached || fetchPromise;
      }

      // Belum ada di cache (mis. CDN Tailwind / Google Fonts saat online pertama kali):
      // ambil dari jaringan, lalu simpan ke cache untuk dipakai saat offline nanti.
      return fetch(req).then(function (networkResponse) {
        if (networkResponse && networkResponse.ok) {
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, networkResponse.clone());
          });
        }
        return networkResponse;
      }).catch(function () {
        // Offline dan tidak ada di cache (mis. CDN belum pernah dimuat).
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
