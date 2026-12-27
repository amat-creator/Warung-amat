// Bagian tampilan: modal-produk
document.currentScript.insertAdjacentHTML('beforebegin', `
  <!-- ==================== MODAL KELOLA PRODUK TERSIMPAN ==================== -->
  <div id="productsModal" class="hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
    <div class="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in">
      <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 class="text-base font-extrabold text-slate-900">Daftar Produk Tersimpan</h3>
          <p class="text-[11px] text-slate-500">Isi sekali, harga langsung muncul otomatis saat dipakai lagi.</p>
        </div>
        <button type="button" id="btnCloseProductsModal" class="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="p-5 overflow-y-auto thin-scroll space-y-4">
        <!-- Form tambah / ubah produk -->
        <form id="productForm" class="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
          <p id="productFormTitle" class="text-xs font-bold text-slate-800">Tambah Produk Baru</p>
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input type="text" id="prodNameInput" placeholder="Nama barang (mis. Partalet)" class="sm:col-span-7 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            <div class="relative sm:col-span-5">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">Rp</span>
              <input type="text" id="prodPriceInput" inputmode="decimal" placeholder="Harga" readonly
                    class="rupiah-keypad-input w-full pl-9 pr-12 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer" />
              <span class="auto-thousand-suffix absolute right-2 top-1/2 -translate-y-1/2 px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold pointer-events-none select-none">.000</span>
            </div>
          </div>
          <p id="prodPricePreview" class="hidden text-[11px] font-semibold text-emerald-700 tabular-nums"></p>
          <p id="prodFormError" class="hidden text-xs font-semibold text-rose-600"></p>
          <div class="flex items-center gap-2">
            <button type="submit" id="btnSaveProduct" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition active:scale-95">
              Simpan Produk
            </button>
            <button type="button" id="btnCancelEditProduct" class="hidden px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-600 text-xs font-semibold transition">
              Batal Ubah
            </button>
          </div>
        </form>

        <!-- Pencarian produk tersimpan -->
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <input type="text" id="catalogSearchInput" placeholder="Cari produk tersimpan..."
              class="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            <span id="catalogCountLabel" class="text-[11px] font-semibold text-slate-500 shrink-0">0 produk</span>
          </div>
          <div id="catalogList" class="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white max-h-64 overflow-y-auto thin-scroll"></div>
        </div>
      </div>
    </div>
  </div>

`);
document.currentScript.remove();
