// Bagian tampilan: buku-catatan
document.currentScript.insertAdjacentHTML('beforebegin', `
      <!-- PANEL KANAN: BUKU CATATAN & REKAP PRODUK -->
      <section class="lg:col-span-8">
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden print-card">
          <!-- Bar judul, tab, pengurutan, dan filter -->
          <div class="px-3.5 sm:px-4 py-3 border-b border-slate-200/80 bg-slate-50/60 space-y-2.5">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 id="tableTitle" class="text-sm font-bold text-slate-900">Buku Catatan Penjualan</h2>
                <p id="tableSubtitle" class="text-[11px] text-slate-500">Memuat data...</p>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 no-print">
                <!-- Pengalih tampilan: Buku Catatan vs Rekap Produk Sama -->
                <div class="flex p-0.5 rounded-xl bg-slate-200/70">
                  <button type="button" id="tabLedger" data-view="ledger" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-900 shadow-sm transition">
                    Catatan
                  </button>
                  <button type="button" id="tabRecap" data-view="recap" class="px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-600 hover:text-slate-900 transition">
                    Rekap Produk
                  </button>
                </div>
                <button type="button" id="btnToggleSort" title="Ubah urutan daftar transaksi"
                  class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[11px] font-bold text-emerald-800 transition">
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                  </svg>
                  <span id="sortOrderLabel">Terbaru di Atas</span>
                </button>
                <button type="button" id="btnRenumber" title="Rapikan ulang nomor urutan pelanggan 1, 2, 3..."
                  class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-600 transition">
                  Urutkan Ulang No
                </button>
              </div>
            </div>

            <!-- Bar pencarian & filter pembayaran -->
            <div class="flex flex-col sm:flex-row gap-2 no-print">
              <div class="relative flex-1">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M10 18a8 8 0 100-16 8 8 0 000 16z" />
                </svg>
                <input type="text" id="searchInput" placeholder="Cari nomor pelanggan atau nama produk..."
                  class="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500" />
              </div>
              <div class="flex flex-wrap items-center gap-1 bg-slate-200/70 p-0.5 rounded-xl shrink-0">
                <button type="button" id="filterAll" data-filter="all" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition">Semua</button>
                <button type="button" id="filterTunai" data-filter="tunai" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition">Tunai</button>
                <button type="button" id="filterQR" data-filter="qr" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition">QR (QRIS)</button>
                <button type="button" id="filterCampur" data-filter="campur" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition">Campur</button>
              </div>
            </div>
          </div>

          <!-- Header Kolom: Catatan (No | Produk | Harga) -->
          <div id="ledgerHeaderRow" class="grid grid-cols-12 gap-2 px-3.5 sm:px-4 py-2 bg-slate-100 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
            <div class="col-span-2 sm:col-span-1 text-center">No</div>
            <div class="col-span-6 sm:col-span-7">Produk</div>
            <div class="col-span-4 text-right">Harga</div>
          </div>

          <!-- Header Kolom: Rekap Produk -->
          <div id="recapHeaderRow" class="hidden grid grid-cols-12 gap-2 px-3.5 sm:px-4 py-2 bg-slate-100 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
            <div class="col-span-6 sm:col-span-5">Nama Produk</div>
            <div class="col-span-2 text-center">Jml</div>
            <div class="col-span-4 sm:col-span-5 text-right">Total Omzet</div>
          </div>

          <!-- Daftar Buku Catatan -->
          <div id="ledgerContainer" class="divide-y-2 divide-slate-200/90 max-h-[68vh] overflow-y-auto thin-scroll"></div>

          <!-- Daftar Rekap Produk -->
          <div id="recapContainer" class="hidden divide-y divide-slate-200/80 max-h-[68vh] overflow-y-auto thin-scroll"></div>

          <!-- Footer ringkasan tabel -->
          <div id="tableFooterSummary" class="px-3.5 sm:px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] sm:text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2"></div>
        </div>
      </section>
`);
document.currentScript.remove();
