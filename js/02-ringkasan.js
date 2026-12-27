// Bagian tampilan: ringkasan
document.currentScript.insertAdjacentHTML('beforebegin', `
    <!-- ==================== KARTU RINGKASAN (KPI) ==================== -->
    <section class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
      <!-- Total Keseluruhan -->
      <div class="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-sm print-card">
        <p class="text-[11px] sm:text-xs font-medium text-slate-500 uppercase tracking-wide">Total Penjualan</p>
        <p id="statTotal" class="text-lg sm:text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">Rp 0</p>
        <p id="statItemCount" class="text-[11px] text-slate-400 mt-0.5">0 barang tercatat</p>
      </div>
      <!-- Total Tunai -->
      <div class="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-sm print-card">
        <p class="text-[11px] sm:text-xs font-medium text-emerald-700 uppercase tracking-wide">Tunai</p>
        <p id="statTunai" class="text-lg sm:text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">Rp 0</p>
        <p id="statTunaiPct" class="text-[11px] text-slate-400 mt-0.5">0% dari total</p>
      </div>
      <!-- Total QRIS -->
      <div class="bg-white rounded-2xl border border-indigo-200/80 p-3.5 sm:p-4 shadow-sm print-card">
        <div class="flex items-center justify-between gap-1">
          <p class="text-[11px] sm:text-xs font-semibold text-indigo-700 uppercase tracking-wide">QR (QRIS)</p>
          <span class="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px] font-extrabold">QR</span>
        </div>
        <p id="statQR" class="text-lg sm:text-2xl font-extrabold text-indigo-700 mt-1 tabular-nums">Rp 0</p>
        <p id="statQRCount" class="text-[11px] text-slate-400 mt-0.5">0 transaksi QR</p>
      </div>
      <!-- Total Pelanggan -->
      <div class="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-sm print-card">
        <p class="text-[11px] sm:text-xs font-medium text-slate-500 uppercase tracking-wide">Jumlah Pelanggan</p>
        <p id="statCustomerCount" class="text-lg sm:text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">0</p>
        <p id="statNextNoLabel" class="text-[11px] text-slate-400 mt-0.5">Urutan berikutnya: #1</p>
      </div>
    </section>

    <!-- Bar Antrean Pelanggan Tertunda (Masih Belanja / Mau Nambah) -->
    <section id="heldCustomersBar" class="hidden no-print bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 shadow-sm">
      <div class="flex items-center gap-1.5 shrink-0">
        <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
        <span class="text-xs font-bold text-amber-900">Masih Nambah (Tunda):</span>
      </div>
      <div id="heldCustomersList" class="flex flex-wrap gap-1.5 flex-1"></div>
    </section>

`);
document.currentScript.remove();
