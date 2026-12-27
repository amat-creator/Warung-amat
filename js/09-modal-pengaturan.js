// Bagian tampilan: modal-pengaturan
document.currentScript.insertAdjacentHTML('beforebegin', `
  <!-- ==================== MODAL PENGATURAN TOKO ==================== -->
  <div id="settingsModal" class="hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
    <div class="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-in">
      <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 class="text-base font-extrabold text-slate-900">Pengaturan Toko</h3>
          <p class="text-[11px] text-slate-500">Digunakan otomatis pada header dan laporan WA.</p>
        </div>
        <button type="button" id="btnCloseSettingsModal" class="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <form id="settingsForm" class="p-5 space-y-3.5">
        <div>
          <label for="settingStoreName" class="block text-xs font-semibold text-slate-700 mb-1">Nama Toko / Warung <span class="font-normal text-slate-400">(opsional)</span></label>
          <input type="text" id="settingStoreName" placeholder="Contoh: Warung Maju Jaya"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
        <div>
          <label for="settingDate" class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Laporan</label>
          <input type="date" id="settingDate"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
        <div>
          <label for="settingBossPhone" class="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp Bos</label>
          <input type="tel" id="settingBossPhone" inputmode="numeric" placeholder="Contoh: 081234567890"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
        <div class="flex items-center justify-end gap-2 pt-1">
          <button type="button" id="btnCancelSettings" class="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition">Batal</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition active:scale-95">Simpan Pengaturan</button>
        </div>
      </form>
    </div>
  </div>

`);
document.currentScript.remove();
