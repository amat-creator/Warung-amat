// Bagian tampilan: modal-edit
document.currentScript.insertAdjacentHTML('beforebegin', `
  <!-- ==================== MODAL EDIT BARANG TRANSAKSI ==================== -->
  <div id="editModal" class="hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
    <div class="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-in">
      <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 class="text-base font-extrabold text-slate-900">Edit Barang</h3>
          <p id="editNoLabel" class="text-[11px] text-slate-500">Pelanggan No. -</p>
        </div>
        <button type="button" id="btnCloseEditModal" class="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <form id="editForm" class="p-5 space-y-3.5">
        <div>
          <label for="editProduk" class="block text-xs font-semibold text-slate-700 mb-1">Nama Produk</label>
          <input type="text" id="editProduk" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
        <div>
          <div class="flex items-center justify-between mb-1">
            <label for="editHarga" class="block text-xs font-semibold text-slate-700">Harga (Rp)</label>
            <span id="editHargaPreview" class="text-[11px] font-bold text-emerald-700 tabular-nums"></span>
          </div>
          <div class="relative">
            <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">Rp</span>
            <input type="text" id="editHarga" inputmode="decimal" readonly
                    class="rupiah-keypad-input w-full pl-10 pr-14 py-2.5 rounded-xl border border-slate-300 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer" />
            <span class="auto-thousand-suffix absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold pointer-events-none select-none">.000</span>
          </div>
        </div>
        <div>
          <span class="block text-xs font-semibold text-slate-700 mb-1.5">Metode Pembayaran</span>
          <div class="grid grid-cols-3 gap-1.5">
            <button type="button" id="editBtnTunai" class="py-2 rounded-xl border-2 text-xs font-bold transition">Tunai</button>
            <button type="button" id="editBtnQR" class="py-2 rounded-xl border-2 text-xs font-bold transition">QR (QRIS)</button>
            <button type="button" id="editBtnCampur" class="py-2 rounded-xl border-2 text-xs font-bold transition">Campur</button>
          </div>
          <!-- Rincian Campur di modal edit -->
          <div id="editMixPaymentBox" class="hidden mt-2.5 p-3 rounded-xl border border-violet-200 bg-violet-50/70 space-y-2">
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label for="editMixQR" class="block text-[11px] font-semibold text-indigo-700 mb-1">Bayar QR (QRIS)</label>
                <div class="relative">
                  <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-indigo-400 pointer-events-none">Rp</span>
                  <input type="text" id="editMixQR" inputmode="decimal" placeholder="0" readonly
                    class="rupiah-keypad-input w-full pl-8 pr-11 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-bold text-indigo-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer" />
                  <span class="auto-thousand-suffix absolute right-1.5 top-1/2 -translate-y-1/2 px-1 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9px] font-extrabold pointer-events-none select-none">.000</span>
                </div>
              </div>
              <div>
                <label for="editMixTunai" class="block text-[11px] font-semibold text-emerald-700 mb-1">Bayar Tunai</label>
                <div class="relative">
                  <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-emerald-400 pointer-events-none">Rp</span>
                  <input type="text" id="editMixTunai" inputmode="decimal" placeholder="0" readonly
                    class="rupiah-keypad-input w-full pl-8 pr-11 py-1.5 rounded-lg border border-emerald-200 bg-white text-xs font-bold text-emerald-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer" />
                  <span class="auto-thousand-suffix absolute right-1.5 top-1/2 -translate-y-1/2 px-1 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-extrabold pointer-events-none select-none">.000</span>
                </div>
              </div>
            </div>
            <p id="editMixHelperText" class="text-[11px] text-slate-600 leading-snug"></p>
          </div>
        </div>
        <label class="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
          <input type="checkbox" id="chkUpdateSavedPrice" checked class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300" />
          Perbarui juga harga di daftar produk tersimpan
        </label>
        <p id="editFormError" class="hidden text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"></p>
        <div class="flex items-center justify-end gap-2 pt-1">
          <button type="button" id="btnCancelEdit" class="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition">Batal</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition active:scale-95">Simpan Perubahan</button>
        </div>
      </form>
    </div>
  </div>

`);
document.currentScript.remove();
