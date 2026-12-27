// Bagian tampilan: modal-konfirmasi
document.currentScript.insertAdjacentHTML('beforebegin', `
  <!-- ==================== MODAL KONFIRMASI ==================== -->
  <div id="confirmModal" class="hidden fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 no-print">
    <div class="bg-white w-full max-w-sm rounded-2xl shadow-2xl p-5 space-y-4 animate-in">
      <div class="space-y-1.5">
        <h3 id="confirmTitle" class="text-base font-extrabold text-slate-900">Konfirmasi</h3>
        <p id="confirmMessage" class="text-xs sm:text-sm text-slate-600 leading-relaxed"></p>
      </div>
      <div class="flex items-center justify-end gap-2">
        <button type="button" id="btnConfirmCancel" class="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition">Batal</button>
        <button type="button" id="btnConfirmOk" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition active:scale-95">Lanjutkan</button>
      </div>
    </div>
  </div>

  <!-- Container Notifikasi Toast -->
  <div id="toastContainer" class="fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] flex flex-col items-center gap-2 pointer-events-none px-3 w-full max-w-md no-print"></div>

`);
document.currentScript.remove();
