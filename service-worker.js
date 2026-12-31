// Service worker sederhana: network-first (ambil dari internet dulu, pakai cache saat offline),
// dan menyimpan salinan sumber daya eksternal (Tailwind, font) saat pertama kali online
// supaya aplikasi tetap bisa dibuka walau sedang offline.

const CACHE_NAME = 'catatan-penjualan-cache-v22';


const APP_SHELL = [
  './',
  './index.html',
  './style.css',
  './halaman.css',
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
  './js/13-produk.js',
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

// Ambil dari internet dulu; simpanan dipakai hanya saat offline
self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const milikSendiri = new URL(req.url).origin === self.location.origin;

  event.respondWith(
    fetch(req, milikSendiri ? { cache: 'no-cache' } : undefined).then(function (res) {
      if (res.ok || res.type === 'opaque') {
        const salinan = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, salinan); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        if (cached) return cached;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
