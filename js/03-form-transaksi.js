// Bagian tampilan: form-transaksi
document.currentScript.insertAdjacentHTML('beforebegin', `
      <!-- PANEL KIRI: FORM INPUT BARANG -->
      <section class="lg:col-span-4 lg:sticky lg:top-20 no-print">
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div class="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
            <h2 class="text-sm font-bold text-slate-900">Catat Transaksi</h2>
            <span id="formModeBadge" class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Pelanggan Baru</span>
          </div>

          <form id="entryForm" class="p-4 space-y-3.5" autocomplete="off">
            <!-- Input No (Urutan Pelanggan) -->
            <div>
              <label for="inputNo" class="block text-xs font-semibold text-slate-700 mb-1">No (Urutan Pelanggan)</label>
              <div class="flex items-center gap-1.5">
                <button type="button" id="btnNoMinus" aria-label="Kurangi nomor"
                  class="w-10 h-10 shrink-0 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-lg font-bold flex items-center justify-center transition active:scale-95">
                  &minus;
                </button>
                <input type="number" id="inputNo" min="1" step="1" inputmode="numeric"
                  class="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-center text-sm font-extrabold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500" />
                <button type="button" id="btnNoPlus" aria-label="Tambah nomor"
                  class="w-10 h-10 shrink-0 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-lg font-bold flex items-center justify-center transition active:scale-95">
                  +
                </button>
              </div>
              <p id="noHelperText" class="text-[11px] text-slate-500 mt-1 leading-snug"></p>
            </div>

            <!-- Input Produk + Pencarian Pintar & Saran Otomatis -->
            <div class="relative">
              <div class="flex items-center justify-between mb-1">
                <label for="inputProduk" class="block text-xs font-semibold text-slate-700">Produk (Cari / Ketik Baru)</label>
                <label class="inline-flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer select-none">
                  <input type="checkbox" id="chkAutoSaveProduct" checked class="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300" />
                  Simpan otomatis
                </label>
              </div>
              <div class="relative">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M10 18a8 8 0 100-16 8 8 0 000 16z" />
                </svg>
                <input type="text" id="inputProduk" placeholder="Ketik nama barang (mis. partalit, susu, roko)..."
                  class="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500" />
                <button type="button" id="btnClearProduk" title="Bersihkan kolom produk" aria-label="Bersihkan kolom produk"
                  class="hidden absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold transition">
                  &times;
                </button>
              </div>
              <!-- Dropdown saran produk tersimpan (mendukung nama mirip / typo) -->
              <div id="productSuggestions" class="hidden absolute left-0 right-0 top-full mt-1 z-20 bg-white rounded-xl border border-slate-200 shadow-lg max-h-60 overflow-y-auto thin-scroll divide-y divide-slate-100"></div>
            </div>

            <!-- Pilih Cepat Produk Tersimpan (tersaring otomatis saat mengetik) -->
            <div id="quickProductsSection" class="hidden">
              <div class="flex items-center justify-between mb-1">
                <span id="quickProductsLabel" class="text-[11px] font-medium text-slate-500">Pilih cepat produk tersimpan:</span>
              </div>
              <div id="quickProductsList" class="flex flex-nowrap gap-1.5 overflow-x-auto thin-scroll pb-1"></div>
            </div>

            <!-- Input Harga + Saklar Otomatis .000 (ON/OFF) + Tombol Kalkulator -->
            <div>
              <div class="flex items-center justify-between gap-2 mb-1">
                <label for="inputHarga" class="block text-xs font-semibold text-slate-700">Harga (Rp)</label>
                <!-- Tombol ON / OFF Mode Otomatis .000 -->
                <button type="button" id="btnToggleAutoThousand" role="switch" aria-checked="true"
                  class="inline-flex items-center gap-1.5 px-2 py-1 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-800 text-[10px] font-extrabold transition active:scale-95">
                  <span id="autoThousandDot" class="inline-flex items-center w-6 h-3.5 rounded-full bg-emerald-600 p-0.5 transition-colors">
                    <span id="autoThousandThumb" class="w-2.5 h-2.5 rounded-full bg-white shadow transition-transform translate-x-2.5"></span>
                  </span>
                  <span id="autoThousandText">Auto .000: ON</span>
                </button>
              </div>

              <div class="relative">
                <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">Rp</span>
                <input type="text" id="inputHarga" inputmode="decimal" placeholder="0" readonly
                  class="rupiah-keypad-input w-full pl-10 pr-14 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 cursor-pointer" />
                <span class="auto-thousand-suffix absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold tabular-nums pointer-events-none select-none">.000</span>
              </div>

              <!-- Bar info nilai asli rupiah & petunjuk mode -->
              <div class="flex items-center justify-between gap-2 mt-1">
                <p id="hargaModeHint" class="text-[10px] text-slate-500 leading-snug">Ketuk kolom harga untuk buka keypad &bull; isi <strong class="text-slate-700">per satuan</strong></p>
                <span id="hargaPreviewText" class="text-[11px] font-extrabold text-emerald-700 tabular-nums shrink-0"></span>
              </div>

              <!-- Peringatan pengaman bila nominal terbaca jutaan -->
              <div id="hargaBigWarn" class="hidden mt-1.5 rounded-xl bg-amber-50 border border-amber-300 px-2.5 py-2 flex items-center justify-between gap-2">
                <p id="hargaBigWarnText" class="text-[10px] font-semibold text-amber-900 leading-snug"></p>
                <button type="button" id="btnFixBigPrice" class="shrink-0 px-2 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold transition active:scale-95"></button>
              </div>

              <!-- Jumlah Beli (Qty) — mengalikan harga satuan secara otomatis -->
              <div id="qtySection" class="mt-2.5 p-2.5 rounded-xl border border-violet-200 bg-violet-50/60">
                <div class="flex items-center justify-between gap-2 mb-1.5">
                  <span class="text-[11px] font-bold text-violet-900">Jumlah Beli</span>
                  <span id="qtySubtotalText" class="hidden text-[11px] font-semibold text-violet-700 tabular-nums"></span>
                </div>
                <div class="flex items-center gap-1.5">
                  <button type="button" id="btnQtyMinus" aria-label="Kurangi jumlah"
                    class="w-9 h-9 shrink-0 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-base font-bold flex items-center justify-center transition active:scale-95">
                    &minus;
                  </button>
                  <div id="qtyValueBox" class="h-9 px-3 min-w-[2.75rem] rounded-lg border border-violet-300 bg-white flex items-center justify-center text-sm font-extrabold text-violet-900 tabular-nums">1</div>
                  <button type="button" id="btnQtyPlus" aria-label="Tambah jumlah"
                    class="w-9 h-9 shrink-0 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-base font-bold flex items-center justify-center transition active:scale-95">
                    +
                  </button>
                  <div id="qtyQuickChips" class="flex flex-nowrap items-center gap-1.5 ml-1 overflow-x-auto thin-scroll pb-0.5">
                    <button type="button" data-qty="1" class="qty-chip shrink-0 px-2.5 py-1.5 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-[11px] font-bold tabular-nums transition active:scale-95">&times;1</button>
                    <button type="button" data-qty="2" class="qty-chip shrink-0 px-2.5 py-1.5 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-[11px] font-bold tabular-nums transition active:scale-95">&times;2</button>
                    <button type="button" data-qty="3" class="qty-chip shrink-0 px-2.5 py-1.5 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-[11px] font-bold tabular-nums transition active:scale-95">&times;3</button>
                    <button type="button" data-qty="4" class="qty-chip shrink-0 px-2.5 py-1.5 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-[11px] font-bold tabular-nums transition active:scale-95">&times;4</button>
                    <button type="button" data-qty="5" class="qty-chip shrink-0 px-2.5 py-1.5 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-[11px] font-bold tabular-nums transition active:scale-95">&times;5</button>
                    <button type="button" data-qty="6" class="qty-chip shrink-0 px-2.5 py-1.5 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-[11px] font-bold tabular-nums transition active:scale-95">&times;6</button>
                    <button type="button" data-qty="10" class="qty-chip shrink-0 px-2.5 py-1.5 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-[11px] font-bold tabular-nums transition active:scale-95">&times;10</button>
                    <button type="button" data-qty="12" class="qty-chip shrink-0 px-2.5 py-1.5 rounded-lg border border-violet-300 bg-white hover:bg-violet-100 text-violet-800 text-[11px] font-bold tabular-nums transition active:scale-95">&times;12</button>
                  </div>
                </div>
                <p class="text-[10px] text-violet-700/80 mt-1.5 leading-snug">Isi harga 1 pcs dulu, lalu pilih jumlah belinya di sini &mdash; harga total dihitung otomatis.</p>
              </div>

              <!-- Tombol gaya kalkulator (+000, +00, +500, Hapus) -->
              <div id="hargaCalcButtons" class="flex flex-nowrap items-center gap-1.5 mt-2 overflow-x-auto thin-scroll pb-1">
                <button type="button" data-calc="000" class="calc-off-only hidden shrink-0 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold tabular-nums transition active:scale-95">+000</button>
                <button type="button" data-calc="00" class="calc-off-only hidden shrink-0 px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-[11px] font-extrabold tabular-nums transition active:scale-95">+00</button>
                <button type="button" data-calc="500" class="shrink-0 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[11px] font-bold tabular-nums transition active:scale-95">+500</button>
                <button type="button" data-calc="clear" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 border border-slate-200 text-slate-600 hover:text-rose-700 text-[11px] font-bold transition active:scale-95">C</button>
              </div>

              <!-- Tombol harga cepat -->
              <div id="quickPriceChips" class="flex flex-nowrap gap-1.5 mt-1.5 overflow-x-auto thin-scroll pb-1">
                <button type="button" data-price="2000" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums transition">2rb</button>
                <button type="button" data-price="5000" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums transition">5rb</button>
                <button type="button" data-price="8000" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums transition">8rb</button>
                <button type="button" data-price="10000" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums transition">10rb</button>
                <button type="button" data-price="12000" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums transition">12rb</button>
                <button type="button" data-price="15000" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums transition">15rb</button>
                <button type="button" data-price="20000" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums transition">20rb</button>
                <button type="button" data-price="50000" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums transition">50rb</button>
                <button type="button" data-price="100000" class="shrink-0 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums transition">100rb</button>
              </div>
            </div>

            <!-- Metode Pembayaran -->
            <div>
              <span class="block text-xs font-semibold text-slate-700 mb-1.5">Metode Pembayaran</span>
              <div class="grid grid-cols-3 gap-1.5">
                <button type="button" id="btnPayTunai"
                  class="py-2.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1 transition active:scale-95">
                  Tunai
                </button>
                <button type="button" id="btnPayQR"
                  class="py-2.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1 transition active:scale-95">
                  QR (QRIS)
                </button>
                <button type="button" id="btnPayCampur"
                  class="py-2.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1 transition active:scale-95">
                  Campur
                </button>
              </div>

              <!-- Rincian Pembayaran Campur (QRIS + Tunai otomatis hitung sisa) -->
              <div id="mixPaymentBox" class="hidden mt-2.5 p-3 rounded-xl border border-violet-200 bg-violet-50/70 space-y-2">
                <p class="text-[11px] font-semibold text-violet-900">Isi salah satu &mdash; sisanya dihitung otomatis:</p>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label for="inputMixQR" class="block text-[11px] font-semibold text-indigo-700 mb-1">Bayar QR (QRIS)</label>
                    <div class="relative">
                      <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-indigo-400 pointer-events-none">Rp</span>
                      <input type="text" id="inputMixQR" inputmode="decimal" placeholder="0" readonly
                    class="rupiah-keypad-input w-full pl-8 pr-11 py-2 rounded-lg border border-indigo-200 bg-white text-xs sm:text-sm font-bold text-indigo-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer" />
                      <span class="auto-thousand-suffix absolute right-1.5 top-1/2 -translate-y-1/2 px-1 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9px] font-extrabold pointer-events-none select-none">.000</span>
                    </div>
                  </div>
                  <div>
                    <label for="inputMixTunai" class="block text-[11px] font-semibold text-emerald-700 mb-1">Bayar Tunai</label>
                    <div class="relative">
                      <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-emerald-400 pointer-events-none">Rp</span>
                      <input type="text" id="inputMixTunai" inputmode="decimal" placeholder="0" readonly
                    class="rupiah-keypad-input w-full pl-8 pr-11 py-2 rounded-lg border border-emerald-200 bg-white text-xs sm:text-sm font-bold text-emerald-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer" />
                      <span class="auto-thousand-suffix absolute right-1.5 top-1/2 -translate-y-1/2 px-1 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-extrabold pointer-events-none select-none">.000</span>
                    </div>
                  </div>
                </div>
                <p id="mixHelperText" class="text-[11px] text-slate-600 leading-snug">Isi Harga barang di atas terlebih dahulu.</p>
              </div>

              <p class="text-[11px] text-slate-400 mt-1.5">Pilih <strong class="text-violet-600">Campur</strong> jika pembeli bayar sebagian <strong class="text-indigo-600">QR</strong> &amp; sebagian Tunai.</p>
            </div>

            <!-- KALKULATOR KEMBALIAN (OPSIONAL, OTOMATIS SEMBUNYI SAAT FULL QR) -->
            <div id="changeCalcSection" class="rounded-2xl border border-emerald-200 bg-emerald-50/50 overflow-hidden">
              <div class="px-3 py-2 flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 min-w-0">
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-emerald-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span class="text-xs font-bold text-emerald-950 truncate">Hitung Kembalian</span>
                  <span id="changeMiniBadge" class="hidden text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-600 text-white tabular-nums shrink-0"></span>
                </div>
                <button type="button" id="btnToggleChangeCalc"
                  class="px-2 py-0.5 rounded-full border border-emerald-300 bg-white text-[10px] font-extrabold text-emerald-800 hover:bg-emerald-100 transition active:scale-95 shrink-0">
                  ON
                </button>
              </div>

              <div id="changeCalcBody" class="px-3 pb-3 pt-1 space-y-2 border-t border-emerald-200/60">
                <!-- Pilihan hitung terhadap barang ini atau total pelanggan No sama -->
                <div id="changeScopeToggle" class="hidden grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-emerald-100/80">
                  <button type="button" id="btnScopeItem" class="py-1 rounded-md text-[10px] font-bold transition">Barang ini</button>
                  <button type="button" id="btnScopeTotal" class="py-1 rounded-md text-[10px] font-bold transition">Total No.</button>
                </div>

                <div class="flex items-center justify-between text-[11px] text-slate-600">
                  <span>Tagihan Tunai:</span>
                  <strong id="changeDueLabel" class="text-slate-900 tabular-nums">Rp 0</strong>
                </div>

                <div class="relative">
                  <span class="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">Rp</span>
                  <input type="text" id="inputCashReceived" inputmode="decimal" placeholder="Uang diterima pembeli..." readonly
                    class="rupiah-keypad-input w-full pl-9 pr-14 py-2 rounded-xl border border-emerald-300 bg-white text-sm font-bold text-slate-900 tabular-nums placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer" />
                  <span class="auto-thousand-suffix absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold pointer-events-none select-none">.000</span>
                </div>

                <!-- Tombol nominal uang diterima cepat -->
                <div id="quickCashChips" class="flex flex-nowrap gap-1 overflow-x-auto thin-scroll pb-1">
                  <button type="button" data-cash="exact" class="shrink-0 px-2 py-1 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold transition active:scale-95">Uang Pas</button>
                  <button type="button" data-cash="10000" class="shrink-0 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10px] font-bold tabular-nums transition active:scale-95">10rb</button>
                  <button type="button" data-cash="20000" class="shrink-0 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10px] font-bold tabular-nums transition active:scale-95">20rb</button>
                  <button type="button" data-cash="50000" class="shrink-0 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10px] font-bold tabular-nums transition active:scale-95">50rb</button>
                  <button type="button" data-cash="100000" class="shrink-0 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10px] font-bold tabular-nums transition active:scale-95">100rb</button>
                  <button type="button" data-cash="clear" class="shrink-0 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600 text-[10px] font-bold transition active:scale-95">C</button>
                </div>

                <!-- Hasil kembalian -->
                <div id="changeResultBox" class="hidden rounded-xl px-3 py-2 text-center"></div>
              </div>
            </div>

            <!-- Pesan validasi form -->
            <p id="formError" class="hidden text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"></p>

            <!-- Tombol Simpan -->
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 pt-1">
              <button type="submit" class="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm shadow-emerald-600/20 flex items-center justify-center gap-2 transition active:scale-[0.99]">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Simpan &amp; Pelanggan Baru
              </button>
              <button type="button" id="btnSaveSameNo" class="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition active:scale-[0.99]">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Simpan &amp; Tambah Barang (No Sama)
              </button>
              <button type="button" id="btnHoldAndNew" class="sm:col-span-2 lg:col-span-1 w-full py-2.5 px-4 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.99]">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span id="btnHoldAndNewLabel">Tunda No. 1 &amp; Layani Baru</span>
              </button>
            </div>
          </form>

          <!-- Tombol Hari Baru untuk tampilan HP -->
          <div class="px-4 py-2.5 border-t border-slate-100 bg-slate-50/50 md:hidden flex justify-end">
            <button type="button" id="btnNewDayMobile" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition">
              Kosongkan / Hari Baru
            </button>
          </div>
        </div>
      </section>

`);
document.currentScript.remove();
