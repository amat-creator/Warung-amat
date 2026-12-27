// Bagian tampilan: modal-whatsapp
document.currentScript.insertAdjacentHTML('beforebegin', `
  <!-- ==================== MODAL KIRIM WHATSAPP KE BOS ==================== -->
  <div id="waModal" class="hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
    <div class="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in">
      <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-emerald-50/70">
        <div>
          <h3 class="text-base font-extrabold text-emerald-950">Kirim Laporan ke WhatsApp Bos</h3>
          <p class="text-[11px] text-emerald-800/80">Format rapi dengan judul <strong>LAPORAN HARI INI</strong> &amp; tanda <strong>QR</strong>.</p>
        </div>
        <button type="button" id="btnCloseWAModal" class="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white/70 transition">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="p-5 overflow-y-auto thin-scroll space-y-4">
        <!-- Peringatan jika masih ada pelanggan berstatus Tunda -->
        <div id="waHeldWarning" class="hidden rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900 leading-relaxed"></div>

        <div>
          <label for="waPhoneInput" class="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp Bos <span class="font-normal text-slate-400">(opsional)</span></label>
          <input type="tel" id="waPhoneInput" inputmode="numeric" placeholder="Contoh: 081234567890"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          <p class="text-[11px] text-slate-400 mt-1">Kosongkan bila ingin memilih kontak langsung di aplikasi WhatsApp.</p>
        </div>

        <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
          <input type="checkbox" id="chkIncludeRecapWA" class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300" />
          Sertakan rekap jumlah per produk di bagian bawah pesan
        </label>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label for="waPreviewText" class="block text-xs font-semibold text-slate-700">Pratinjau Pesan</label>
            <span class="text-[11px] text-slate-400">Bisa diedit sebelum dikirim</span>
          </div>
          <textarea id="waPreviewText" rows="10"
            class="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500 thin-scroll"></textarea>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <button type="button" id="btnCopyWA" class="py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition active:scale-95">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Salin Pesan
          </button>
          <a id="waOpenLink" href="https://wa.me/" target="_blank" rel="noopener noreferrer"
            class="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/25 transition active:scale-95">
            Buka WhatsApp
          </a>
        </div>
      </div>
    </div>
  </div>

`);
document.currentScript.remove();
