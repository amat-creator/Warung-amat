// Bagian tampilan: modal-kembalian
document.currentScript.insertAdjacentHTML('beforebegin', `
  <!-- ==================== MODAL KALKULATOR KEMBALIAN PER PELANGGAN ==================== -->
  <div id="changeModal" class="hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
    <div class="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-in">
      <div class="px-5 py-3.5 border-b border-slate-200 bg-emerald-50/70 flex items-center justify-between">
        <div>
          <h3 class="text-base font-extrabold text-emerald-950">Kalkulator Kembalian</h3>
          <p id="changeModalNoLabel" class="text-[11px] text-emerald-800/80">Pelanggan No. -</p>
        </div>
        <button type="button" id="btnCloseChangeModal" class="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white/70 transition">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="p-5 space-y-4">
        <div id="changeModalSummary" class="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1 text-xs"></div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label for="changeModalCashInput" class="block text-xs font-semibold text-slate-700">Uang Diterima Pembeli</label>
            <span id="changeModalCashPreview" class="text-[11px] font-bold text-emerald-700 tabular-nums"></span>
          </div>
          <div class="relative">
            <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">Rp</span>
            <input type="text" id="changeModalCashInput" inputmode="decimal" placeholder="0" readonly
                    class="rupiah-keypad-input w-full pl-10 pr-14 py-3 rounded-xl border border-emerald-300 bg-white text-base font-extrabold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer" />
            <span class="auto-thousand-suffix absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-extrabold pointer-events-none select-none">.000</span>
          </div>
          <div id="changeModalQuickCash" class="flex flex-nowrap gap-1.5 mt-2 overflow-x-auto thin-scroll pb-1">
            <button type="button" data-cash="exact" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition active:scale-95">Uang Pas</button>
            <button type="button" data-cash="10000" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold tabular-nums transition active:scale-95">10rb</button>
            <button type="button" data-cash="20000" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold tabular-nums transition active:scale-95">20rb</button>
            <button type="button" data-cash="50000" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold tabular-nums transition active:scale-95">50rb</button>
            <button type="button" data-cash="100000" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold tabular-nums transition active:scale-95">100rb</button>
            <button type="button" data-cash="clear" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-bold transition active:scale-95">C</button>
          </div>
        </div>

        <div id="changeModalResultBox" class="rounded-2xl px-4 py-3.5 text-center border border-slate-200 bg-slate-50 text-xs text-slate-500">
          Masukkan uang pembeli atau tekan tombol nominal cepat di atas.
        </div>

        <button type="button" id="btnCloseChangeModalBottom" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition active:scale-[0.99]">
          Selesai
        </button>
      </div>
    </div>
  </div>

`);
document.currentScript.remove();
