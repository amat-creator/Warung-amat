    (function () {
      'use strict';

      /* ---------------------------------------------------------------
         1. KONFIGURASI PENYIMPANAN (LOCAL STORAGE)
      ---------------------------------------------------------------- */
      const STORAGE_KEYS = {
        products: 'cpq_empty_products_v1',
        customers: 'cpq_empty_customers_v1',
        settings: 'cpq_empty_settings_v1',
        pendingDrafts: 'cpq_empty_pending_drafts_v1',
        sortOrder: 'cpq_empty_sort_order_v1',
        autoThousand: 'cpq_empty_auto_thousand_v1',
        showChangeCalc: 'cpq_empty_show_change_v1'
      };

      /* ---------------------------------------------------------------
         2. UTILITAS AMAN (TANGGAL, RUPIAH, MODE AUTO .000, STORAGE)
      ---------------------------------------------------------------- */
      function createId(prefix) {
        return String(prefix || 'id') + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      }

      function getTodayISO() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return y + '-' + m + '-' + d;
      }

      function formatDateIndo(isoStr) {
        if (!isoStr || typeof isoStr !== 'string') return '';
        const parts = isoStr.split('-');
        if (parts.length !== 3) return isoStr;
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const d = parseInt(parts[2], 10);
        const dt = new Date(y, m, d);
        if (isNaN(dt.getTime())) return isoStr;
        const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        return hari[dt.getDay()] + ', ' + dt.getDate() + ' ' + bulan[dt.getMonth()] + ' ' + dt.getFullYear();
      }

      function escapeHTML(value) {
        return String(value == null ? '' : value)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function formatNumber(num) {
        const n = Math.round(Number(num) || 0);
        try {
          return new Intl.NumberFormat('id-ID').format(n);
        } catch (err) {
          return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        }
      }

      function formatRupiah(num) {
        return 'Rp ' + formatNumber(num);
      }

      function formatNumberTrimmedDecimal(val) {
        const rounded = Math.round(val * 1000) / 1000;
        const parts = String(rounded).split('.');
        const intPart = formatNumber(parseInt(parts[0], 10) || 0);
        if (parts.length === 1 || !parts[1]) return intPart;
        return intPart + ',' + parts[1];
      }

      // Mengonversi nilai input menjadi angka Rupiah penuh (mendukung Mode Auto .000 ON/OFF)
      // Juga mengamankan format penuh Indonesia seperti "10.000" agar tidak terkalikan 1.000 lagi.
      function parseSmartPrice(raw, useAutoThousand) {
        const isAuto = typeof useAutoThousand === 'boolean' ? useAutoThousand : state.autoThousand;
        const str = String(raw == null ? '' : raw).trim();
        if (!str) return 0;

        if (!isAuto) {
          const digits = str.replace(/\D/g, '');
          if (!digits) return 0;
          const val = parseInt(digits, 10);
          return isNaN(val) ? 0 : val;
        }

        const cleaned = str.replace(/[^0-9.,]/g, '');
        if (!cleaned) return 0;

        // Jika pengguna menempel/mengetik format penuh ribuan (mis. 10.000 atau 17.500),
        // baca langsung sebagai Rupiah penuh agar tidak berubah menjadi 10.000.000.
        if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
          const direct = parseInt(cleaned.replace(/\./g, ''), 10);
          return isNaN(direct) ? 0 : direct;
        }

        let normalized = cleaned;
        if (cleaned.includes(',') && cleaned.includes('.')) {
          normalized = cleaned.replace(/\./g, '').replace(',', '.');
        } else if (cleaned.includes(',')) {
          const commaParts = cleaned.split(',');
          normalized = commaParts[0] + '.' + commaParts.slice(1).join('');
        } else if (cleaned.includes('.')) {
          const dotParts = cleaned.split('.');
          normalized = dotParts[0] + '.' + dotParts.slice(1).join('');
        }

        const num = parseFloat(normalized);
        if (isNaN(num) || num <= 0) return 0;
        return Math.round(num * 1000);
      }

      // Mengubah angka Rupiah penuh (mis. 10000 atau 17500) menjadi teks tampilan input
      // sesuai Mode Auto .000 ON (10 / 17,5) atau OFF (10.000 / 17.500).
      function formatSmartPriceValue(actualPrice, useAutoThousand) {
        const isAuto = typeof useAutoThousand === 'boolean' ? useAutoThousand : state.autoThousand;
        const val = Math.max(0, Math.round(Number(actualPrice) || 0));
        if (val <= 0) return '';
        if (!isAuto) return formatNumber(val);
        return formatNumberTrimmedDecimal(val / 1000);
      }

      function setSmartPriceInput(inputEl, actualPrice, useAutoThousand) {
        if (!inputEl) return;
        inputEl.value = formatSmartPriceValue(actualPrice, useAutoThousand);
      }

      // Merapikan input saat mengetik tanpa mengacaukan posisi kursor
      function formatPriceInputLive(inputEl) {
        if (!inputEl) return;
        if (state.autoThousand) {
          // Hanya sisakan angka, titik, dan koma agar mengetik "17,5" atau "3" tetap mulus
          const cleaned = inputEl.value.replace(/[^0-9.,]/g, '');
          if (cleaned !== inputEl.value) {
            inputEl.value = cleaned;
          }
          return;
        }

        const raw = inputEl.value;
        const selStart = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : raw.length;
        const digitsBeforeCursor = raw.slice(0, selStart).replace(/\D/g, '').length;
        const onlyDigits = raw.replace(/\D/g, '');
        if (!onlyDigits) {
          inputEl.value = '';
          return;
        }
        const formatted = formatNumber(parseInt(onlyDigits, 10));
        inputEl.value = formatted;

        try {
          let newPos = 0;
          let digitsSeen = 0;
          while (newPos < formatted.length && digitsSeen < digitsBeforeCursor) {
            if (/\d/.test(formatted[newPos])) digitsSeen++;
            newPos++;
          }
          inputEl.setSelectionRange(newPos, newPos);
        } catch (err) {
          // Abaikan jika browser tidak mendukung setSelectionRange
        }
      }

      function normalizePhoneForWA(phone) {
        let digits = String(phone || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.startsWith('0')) {
          digits = '62' + digits.slice(1);
        } else if (digits.startsWith('8')) {
          digits = '62' + digits;
        }
        return digits;
      }

      function normalizeProductKey(name) {
        return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
      }

      function levenshteinDistance(a, b) {
        const s1 = String(a || '');
        const s2 = String(b || '');
        if (s1 === s2) return 0;
        if (!s1.length) return s2.length;
        if (!s2.length) return s1.length;

        const prev = new Array(s2.length + 1);
        const curr = new Array(s2.length + 1);
        for (let j = 0; j <= s2.length; j++) prev[j] = j;

        for (let i = 1; i <= s1.length; i++) {
          curr[0] = i;
          for (let j = 1; j <= s2.length; j++) {
            const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
            curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
          }
          for (let j = 0; j <= s2.length; j++) prev[j] = curr[j];
        }
        return prev[s2.length];
      }

      function scoreProductMatch(productName, rawQuery) {
        const name = normalizeProductKey(productName);
        const q = normalizeProductKey(rawQuery);
        if (!name || !q) return { score: 0, isSimilar: false };

        if (name === q) return { score: 100, isSimilar: false };
        if (name.startsWith(q)) return { score: 92, isSimilar: false };
        if (name.includes(q)) return { score: 84, isSimilar: false };

        const nameTokens = name.split(' ').filter(Boolean);
        const qTokens = q.split(' ').filter(Boolean);

        if (qTokens.length > 0) {
          let tokenScoreSum = 0;
          let matchedAll = true;
          let usedFuzzy = false;

          for (let i = 0; i < qTokens.length; i++) {
            const qt = qTokens[i];
            let bestToken = 0;
            let tokenFuzzy = false;

            for (let j = 0; j < nameTokens.length; j++) {
              const nt = nameTokens[j];
              if (nt.includes(qt)) {
                bestToken = 1;
                tokenFuzzy = false;
                break;
              }
              if (qt.length >= 3) {
                const dist = levenshteinDistance(qt, nt);
                const maxLen = Math.max(qt.length, nt.length);
                const ratio = 1 - dist / maxLen;
                if (ratio >= 0.6 || (maxLen <= 5 && dist === 1)) {
                  if (ratio > bestToken) {
                    bestToken = ratio;
                    tokenFuzzy = true;
                  }
                }
              }
            }

            if (bestToken <= 0) {
              matchedAll = false;
              break;
            }
            if (tokenFuzzy) usedFuzzy = true;
            tokenScoreSum += bestToken;
          }

          if (matchedAll) {
            return {
              score: Math.round(58 + (tokenScoreSum / qTokens.length) * 20),
              isSimilar: usedFuzzy
            };
          }
        }

        if (q.length >= 3) {
          const distWhole = levenshteinDistance(q, name);
          const maxLenWhole = Math.max(q.length, name.length);
          const wholeRatio = 1 - distWhole / maxLenWhole;
          if (wholeRatio >= 0.56 || (maxLenWhole <= 5 && distWhole === 1)) {
            return { score: Math.round(wholeRatio * 72), isSimilar: true };
          }
        }

        return { score: 0, isSimilar: false };
      }

      function getMatchingProducts(query, limit) {
        const sorted = getSortedProducts();
        const q = normalizeProductKey(query);
        if (!q) {
          return sorted.slice(0, limit || 12).map(function (p) {
            return { product: p, score: 0, isSimilar: false };
          });
        }

        return sorted
          .map(function (p) {
            const m = scoreProductMatch(p.name, q);
            return { product: p, score: m.score, isSimilar: m.isSimilar };
          })
          .filter(function (entry) { return entry.score > 0; })
          .sort(function (a, b) {
            if (b.score !== a.score) return b.score - a.score;
            return (b.product.usageCount || 0) - (a.product.usageCount || 0);
          })
          .slice(0, limit || 8);
      }

      function getItemSplit(item) {
        const price = Math.max(0, Math.round(Number(item && item.price) || 0));
        const mode = item && (item.payment === 'qr' || item.payment === 'campur') ? item.payment : 'tunai';
        if (mode === 'qr') {
          return { price: price, qr: price, tunai: 0, mode: 'qr' };
        }
        if (mode === 'campur') {
          const rawQR = Math.round(Number(item && item.qrAmount) || 0);
          const qr = Math.min(price, Math.max(0, rawQR));
          const tunai = Math.max(0, price - qr);
          return { price: price, qr: qr, tunai: tunai, mode: 'campur' };
        }
        return { price: price, qr: 0, tunai: price, mode: 'tunai' };
      }

      function syncMixInputs(totalPrice, qrInputEl, tunaiInputEl, helperEl, changedField) {
        if (!qrInputEl || !tunaiInputEl || !helperEl) return;
        const total = Math.max(0, Math.round(Number(totalPrice) || 0));

        if (total <= 0) {
          helperEl.className = 'text-[11px] text-slate-600 leading-snug';
          helperEl.textContent = 'Isi Harga barang di atas terlebih dahulu agar sisa QR / Tunai terhitung otomatis.';
          return;
        }

        if (changedField === 'qr') {
          if (qrInputEl.value.trim() === '') {
            tunaiInputEl.value = '';
          } else {
            let qrVal = parseSmartPrice(qrInputEl.value);
            if (qrVal > total) {
              qrVal = total;
              setSmartPriceInput(qrInputEl, qrVal);
            }
            const tunaiVal = Math.max(0, total - qrVal);
            tunaiInputEl.value = tunaiVal > 0 ? formatSmartPriceValue(tunaiVal) : '0';
          }
        } else if (changedField === 'tunai') {
          if (tunaiInputEl.value.trim() === '') {
            qrInputEl.value = '';
          } else {
            let tunaiVal = parseSmartPrice(tunaiInputEl.value);
            if (tunaiVal > total) {
              tunaiVal = total;
              setSmartPriceInput(tunaiInputEl, tunaiVal);
            }
            const qrVal = Math.max(0, total - tunaiVal);
            qrInputEl.value = qrVal > 0 ? formatSmartPriceValue(qrVal) : '0';
          }
        } else if (changedField === 'total') {
          const modeLast = qrInputEl === el.editMixQR
            ? ((state.editContext && state.editContext.mixLastEdited) || 'qr')
            : (state.mixLastEdited || 'qr');
          if (modeLast === 'tunai' && tunaiInputEl.value.trim() !== '') {
            let tunaiVal = parseSmartPrice(tunaiInputEl.value);
            if (tunaiVal > total) {
              tunaiVal = total;
              setSmartPriceInput(tunaiInputEl, tunaiVal);
            }
            const qrVal = Math.max(0, total - tunaiVal);
            qrInputEl.value = qrVal > 0 ? formatSmartPriceValue(qrVal) : '0';
          } else if (qrInputEl.value.trim() !== '') {
            let qrVal = parseSmartPrice(qrInputEl.value);
            if (qrVal > total) {
              qrVal = total;
              setSmartPriceInput(qrInputEl, qrVal);
            }
            const tunaiVal = Math.max(0, total - qrVal);
            tunaiInputEl.value = tunaiVal > 0 ? formatSmartPriceValue(tunaiVal) : '0';
          }
        }

        const qrNow = parseSmartPrice(qrInputEl.value);
        const tunaiNow = parseSmartPrice(tunaiInputEl.value);
        const hasInput = qrInputEl.value.trim() !== '' || tunaiInputEl.value.trim() !== '';

        if (!hasInput) {
          helperEl.className = 'text-[11px] text-slate-600 leading-snug';
          helperEl.textContent = 'Total ' + formatRupiah(total) + '. Ketik bagian QR atau Tunai untuk hitung sisa otomatis.';
        } else if (qrNow > 0 && tunaiNow > 0 && qrNow + tunaiNow === total) {
          helperEl.className = 'text-[11px] font-semibold text-emerald-700 leading-snug';
          helperEl.textContent = 'Cocok! QR ' + formatRupiah(qrNow) + ' + Tunai ' + formatRupiah(tunaiNow) + ' = ' + formatRupiah(total);
        } else {
          helperEl.className = 'text-[11px] font-semibold text-amber-700 leading-snug';
          helperEl.textContent = 'Nominal QR dan Tunai harus lebih dari Rp 0 (atau pilih tombol Tunai / QR saja).';
        }
      }

      function loadFromStorage(key, fallback) {
        try {
          const raw = window.localStorage.getItem(key);
          if (raw === null) return fallback;
          const parsed = JSON.parse(raw);
          return parsed === null ? fallback : parsed;
        } catch (err) {
          return fallback;
        }
      }

      function saveToStorage(key, value) {
        try {
          window.localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (err) {
          return false;
        }
      }

      function copyTextSafe(text) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-9999px';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          ta.setSelectionRange(0, text.length);
          const ok = document.execCommand('copy');
          document.body.removeChild(ta);
          return ok;
        } catch (err) {
          return false;
        }
      }

      /* ---------------------------------------------------------------
         3. STATE APLIKASI & REFERENSI ELEMEN DOM
      ---------------------------------------------------------------- */
      const state = {
        customers: [],
        products: [],
        pendingDrafts: [],
        reportDate: getTodayISO(),
        storeName: '',
        bossPhone: '',
        autoThousand: true, // Default ON: ketik 3 otomatis jadi Rp 3.000
        showChangeCalc: true, // Default ON: tampilkan panel hitung kembalian di form
        changeScope: 'total', // 'item' | 'total' (berlaku bila No pelanggan sudah punya barang)
        changeModalCustId: null,
        selectedPayment: 'tunai',
        mixLastEdited: 'qr',
        sortOrder: 'desc',
        filter: 'all',
        viewMode: 'ledger',
        searchQuery: '',
        catalogSearchQuery: '',
        editingProductId: null,
        editContext: null,
        confirmAction: null,

        // Jumlah Beli (Qty) pada form Catat Transaksi
        qty: 1,
        qtyUnitPrice: 0,

        // Keypad rupiah kustom (pengganti keyboard HP)
        keypadTarget: null
      };

      const el = {
        // Header
        headerSubtitle: document.getElementById('headerSubtitle'),
        btnOpenProducts: document.getElementById('btnOpenProducts'),
        productCountBadge: document.getElementById('productCountBadge'),
        btnOpenSettings: document.getElementById('btnOpenSettings'),
        btnNewDay: document.getElementById('btnNewDay'),
        btnNewDayMobile: document.getElementById('btnNewDayMobile'),
        btnOpenWA: document.getElementById('btnOpenWA'),

        // Ringkasan KPI
        statTotal: document.getElementById('statTotal'),
        statItemCount: document.getElementById('statItemCount'),
        statTunai: document.getElementById('statTunai'),
        statTunaiPct: document.getElementById('statTunaiPct'),
        statQR: document.getElementById('statQR'),
        statQRCount: document.getElementById('statQRCount'),
        statCustomerCount: document.getElementById('statCustomerCount'),
        statNextNoLabel: document.getElementById('statNextNoLabel'),

        // Bar antrean pelanggan tertunda
        heldCustomersBar: document.getElementById('heldCustomersBar'),
        heldCustomersList: document.getElementById('heldCustomersList'),

        // Form tambah barang
        entryForm: document.getElementById('entryForm'),
        formModeBadge: document.getElementById('formModeBadge'),
        inputNo: document.getElementById('inputNo'),
        btnNoMinus: document.getElementById('btnNoMinus'),
        btnNoPlus: document.getElementById('btnNoPlus'),
        noHelperText: document.getElementById('noHelperText'),
        inputProduk: document.getElementById('inputProduk'),
        btnClearProduk: document.getElementById('btnClearProduk'),
        chkAutoSaveProduct: document.getElementById('chkAutoSaveProduct'),
        productSuggestions: document.getElementById('productSuggestions'),
        quickProductsSection: document.getElementById('quickProductsSection'),
        quickProductsLabel: document.getElementById('quickProductsLabel'),
        quickProductsList: document.getElementById('quickProductsList'),

        // Harga + Mode Auto .000 + Kalkulator
        inputHarga: document.getElementById('inputHarga'),
        btnToggleAutoThousand: document.getElementById('btnToggleAutoThousand'),
        autoThousandDot: document.getElementById('autoThousandDot'),
        autoThousandThumb: document.getElementById('autoThousandThumb'),
        autoThousandText: document.getElementById('autoThousandText'),
        hargaModeHint: document.getElementById('hargaModeHint'),
        hargaPreviewText: document.getElementById('hargaPreviewText'),
        hargaBigWarn: document.getElementById('hargaBigWarn'),
        hargaBigWarnText: document.getElementById('hargaBigWarnText'),
        btnFixBigPrice: document.getElementById('btnFixBigPrice'),
        hargaCalcButtons: document.getElementById('hargaCalcButtons'),
        quickPriceChips: document.getElementById('quickPriceChips'),

        // Jumlah Beli (Qty)
        qtySection: document.getElementById('qtySection'),
        qtySubtotalText: document.getElementById('qtySubtotalText'),
        qtyValueBox: document.getElementById('qtyValueBox'),
        btnQtyMinus: document.getElementById('btnQtyMinus'),
        btnQtyPlus: document.getElementById('btnQtyPlus'),
        qtyQuickChips: document.getElementById('qtyQuickChips'),

        // Keypad rupiah kustom
        numKeypad: document.getElementById('numKeypad'),
        numKeypadBackdrop: document.getElementById('numKeypadBackdrop'),
        numKeypadLabel: document.getElementById('numKeypadLabel'),
        numKeypadGrid: document.getElementById('numKeypadGrid'),
        btnKeypadDone: document.getElementById('btnKeypadDone'),

        // Metode bayar
        btnPayTunai: document.getElementById('btnPayTunai'),
        btnPayQR: document.getElementById('btnPayQR'),
        btnPayCampur: document.getElementById('btnPayCampur'),
        mixPaymentBox: document.getElementById('mixPaymentBox'),
        inputMixQR: document.getElementById('inputMixQR'),
        inputMixTunai: document.getElementById('inputMixTunai'),
        mixHelperText: document.getElementById('mixHelperText'),

        // Kalkulator Kembalian di form
        changeCalcSection: document.getElementById('changeCalcSection'),
        btnToggleChangeCalc: document.getElementById('btnToggleChangeCalc'),
        changeMiniBadge: document.getElementById('changeMiniBadge'),
        changeCalcBody: document.getElementById('changeCalcBody'),
        changeScopeToggle: document.getElementById('changeScopeToggle'),
        btnScopeItem: document.getElementById('btnScopeItem'),
        btnScopeTotal: document.getElementById('btnScopeTotal'),
        changeDueLabel: document.getElementById('changeDueLabel'),
        inputCashReceived: document.getElementById('inputCashReceived'),
        quickCashChips: document.getElementById('quickCashChips'),
        changeResultBox: document.getElementById('changeResultBox'),

        formError: document.getElementById('formError'),
        btnSaveSameNo: document.getElementById('btnSaveSameNo'),
        btnHoldAndNew: document.getElementById('btnHoldAndNew'),
        btnHoldAndNewLabel: document.getElementById('btnHoldAndNewLabel'),

        // Tabel buku catatan & rekap
        tableTitle: document.getElementById('tableTitle'),
        tableSubtitle: document.getElementById('tableSubtitle'),
        tabLedger: document.getElementById('tabLedger'),
        tabRecap: document.getElementById('tabRecap'),
        btnToggleSort: document.getElementById('btnToggleSort'),
        sortOrderLabel: document.getElementById('sortOrderLabel'),
        btnRenumber: document.getElementById('btnRenumber'),
        searchInput: document.getElementById('searchInput'),
        filterAll: document.getElementById('filterAll'),
        filterTunai: document.getElementById('filterTunai'),
        filterQR: document.getElementById('filterQR'),
        filterCampur: document.getElementById('filterCampur'),
        ledgerHeaderRow: document.getElementById('ledgerHeaderRow'),
        recapHeaderRow: document.getElementById('recapHeaderRow'),
        ledgerContainer: document.getElementById('ledgerContainer'),
        recapContainer: document.getElementById('recapContainer'),
        tableFooterSummary: document.getElementById('tableFooterSummary'),

        // Modal Kalkulator Kembalian
        changeModal: document.getElementById('changeModal'),
        btnCloseChangeModal: document.getElementById('btnCloseChangeModal'),
        btnCloseChangeModalBottom: document.getElementById('btnCloseChangeModalBottom'),
        changeModalNoLabel: document.getElementById('changeModalNoLabel'),
        changeModalSummary: document.getElementById('changeModalSummary'),
        changeModalCashInput: document.getElementById('changeModalCashInput'),
        changeModalCashPreview: document.getElementById('changeModalCashPreview'),
        changeModalQuickCash: document.getElementById('changeModalQuickCash'),
        changeModalResultBox: document.getElementById('changeModalResultBox'),

        // Modal produk tersimpan
        productsModal: document.getElementById('productsModal'),
        btnCloseProductsModal: document.getElementById('btnCloseProductsModal'),
        productForm: document.getElementById('productForm'),
        productFormTitle: document.getElementById('productFormTitle'),
        prodNameInput: document.getElementById('prodNameInput'),
        prodPriceInput: document.getElementById('prodPriceInput'),
        prodPricePreview: document.getElementById('prodPricePreview'),
        btnSaveProduct: document.getElementById('btnSaveProduct'),
        btnCancelEditProduct: document.getElementById('btnCancelEditProduct'),
        prodFormError: document.getElementById('prodFormError'),
        catalogSearchInput: document.getElementById('catalogSearchInput'),
        catalogCountLabel: document.getElementById('catalogCountLabel'),
        catalogList: document.getElementById('catalogList'),

        // Modal edit transaksi
        editModal: document.getElementById('editModal'),
        btnCloseEditModal: document.getElementById('btnCloseEditModal'),
        editForm: document.getElementById('editForm'),
        editNoLabel: document.getElementById('editNoLabel'),
        editProduk: document.getElementById('editProduk'),
        editHarga: document.getElementById('editHarga'),
        editHargaPreview: document.getElementById('editHargaPreview'),
        editBtnTunai: document.getElementById('editBtnTunai'),
        editBtnQR: document.getElementById('editBtnQR'),
        editBtnCampur: document.getElementById('editBtnCampur'),
        editMixPaymentBox: document.getElementById('editMixPaymentBox'),
        editMixQR: document.getElementById('editMixQR'),
        editMixTunai: document.getElementById('editMixTunai'),
        editMixHelperText: document.getElementById('editMixHelperText'),
        chkUpdateSavedPrice: document.getElementById('chkUpdateSavedPrice'),
        editFormError: document.getElementById('editFormError'),
        btnCancelEdit: document.getElementById('btnCancelEdit'),

        // Modal WhatsApp
        waModal: document.getElementById('waModal'),
        btnCloseWAModal: document.getElementById('btnCloseWAModal'),
        waHeldWarning: document.getElementById('waHeldWarning'),
        waPhoneInput: document.getElementById('waPhoneInput'),
        chkIncludeRecapWA: document.getElementById('chkIncludeRecapWA'),
        waPreviewText: document.getElementById('waPreviewText'),
        btnCopyWA: document.getElementById('btnCopyWA'),
        waOpenLink: document.getElementById('waOpenLink'),

        // Modal Pengaturan
        settingsModal: document.getElementById('settingsModal'),
        btnCloseSettingsModal: document.getElementById('btnCloseSettingsModal'),
        settingsForm: document.getElementById('settingsForm'),
        settingStoreName: document.getElementById('settingStoreName'),
        settingDate: document.getElementById('settingDate'),
        settingBossPhone: document.getElementById('settingBossPhone'),
        btnCancelSettings: document.getElementById('btnCancelSettings'),

        // Modal Konfirmasi
        confirmModal: document.getElementById('confirmModal'),
        confirmTitle: document.getElementById('confirmTitle'),
        confirmMessage: document.getElementById('confirmMessage'),
        btnConfirmCancel: document.getElementById('btnConfirmCancel'),
        btnConfirmOk: document.getElementById('btnConfirmOk'),

        // Toast
        toastContainer: document.getElementById('toastContainer')
      };

      function persistCustomers() { saveToStorage(STORAGE_KEYS.customers, state.customers); }
      function persistProducts() { saveToStorage(STORAGE_KEYS.products, state.products); }
      function persistPendingDrafts() { saveToStorage(STORAGE_KEYS.pendingDrafts, state.pendingDrafts); }
      function persistSettings() {
        saveToStorage(STORAGE_KEYS.settings, {
          reportDate: state.reportDate,
          storeName: state.storeName,
          bossPhone: state.bossPhone
        });
      }
      function persistSortOrder() { saveToStorage(STORAGE_KEYS.sortOrder, state.sortOrder); }
      function persistAutoThousand() { saveToStorage(STORAGE_KEYS.autoThousand, state.autoThousand); }
      function persistShowChangeCalc() { saveToStorage(STORAGE_KEYS.showChangeCalc, state.showChangeCalc); }

      /* ---------------------------------------------------------------
         4. NOTIFIKASI TOAST & DIALOG KONFIRMASI
      ---------------------------------------------------------------- */
      function showToast(message, type) {
        const tone = type || 'success';
        let classes = 'bg-slate-900 text-white';
        if (tone === 'success') classes = 'bg-emerald-700 text-white';
        if (tone === 'error') classes = 'bg-rose-600 text-white';
        if (tone === 'info') classes = 'bg-slate-800 text-white';

        const node = document.createElement('div');
        node.className = 'animate-in pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-xs sm:text-sm font-semibold text-center ' + classes;
        node.textContent = message;
        el.toastContainer.appendChild(node);

        setTimeout(function () {
          node.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
          node.style.opacity = '0';
          node.style.transform = 'translateY(6px)';
          setTimeout(function () {
            if (node.parentNode) node.parentNode.removeChild(node);
          }, 260);
        }, 2600);
      }

      function openConfirm(title, message, onConfirm, okLabel, okTone) {
        el.confirmTitle.textContent = title;
        el.confirmMessage.textContent = message;
        el.btnConfirmOk.textContent = okLabel || 'Ya, Lanjutkan';
        el.btnConfirmOk.className = okTone === 'primary'
          ? 'px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition active:scale-95'
          : 'px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition active:scale-95';
        state.confirmAction = typeof onConfirm === 'function' ? onConfirm : null;
        el.confirmModal.classList.remove('hidden');
      }

      function closeConfirm() {
        state.confirmAction = null;
        el.confirmModal.classList.add('hidden');
      }

      /* ---------------------------------------------------------------
         5. LOGIKA PERHITUNGAN, PRODUK TERSIMPAN & URUTAN NOMOR
      ---------------------------------------------------------------- */
      function getSortedCustomers(order) {
        const dir = order || 'asc';
        return state.customers.slice().sort(function (a, b) {
          return dir === 'desc' ? b.no - a.no : a.no - b.no;
        });
      }

      function getSortedProducts() {
        return state.products.slice().sort(function (a, b) {
          const diffUse = (b.usageCount || 0) - (a.usageCount || 0);
          if (diffUse !== 0) return diffUse;
          return (b.lastUsed || 0) - (a.lastUsed || 0);
        });
      }

      function getMaxNo() {
        const maxCust = state.customers.reduce(function (m, c) { return c.no > m ? c.no : m; }, 0);
        const maxDraft = state.pendingDrafts.reduce(function (m, d) { return d.no > m ? d.no : m; }, 0);
        return Math.max(maxCust, maxDraft);
      }

      function getNextNo() {
        return getMaxNo() + 1;
      }

      function getAllHeldNumbers() {
        const noSet = new Set();
        state.customers.forEach(function (c) {
          if (c.hold) noSet.add(c.no);
        });
        state.pendingDrafts.forEach(function (d) {
          noSet.add(d.no);
        });
        return Array.from(noSet).sort(function (a, b) { return a - b; });
      }

      function getCustomerTotals(cust) {
        let total = 0;
        let tunai = 0;
        let qr = 0;
        (cust && cust.items ? cust.items : []).forEach(function (item) {
          const split = getItemSplit(item);
          total += split.price;
          tunai += split.tunai;
          qr += split.qr;
        });
        return { total: total, tunai: tunai, qr: qr };
      }

      function calculateTotals() {
        let total = 0;
        let tunai = 0;
        let qr = 0;
        let itemCount = 0;
        let qrCount = 0;
        let mixedCount = 0;

        state.customers.forEach(function (cust) {
          (cust.items || []).forEach(function (item) {
            const split = getItemSplit(item);
            total += split.price;
            tunai += split.tunai;
            qr += split.qr;
            itemCount++;
            if (split.qr > 0) qrCount++;
            if (split.mode === 'campur') mixedCount++;
          });
        });

        return {
          total: total,
          tunai: tunai,
          qr: qr,
          itemCount: itemCount,
          qrCount: qrCount,
          mixedCount: mixedCount,
          customerCount: state.customers.length
        };
      }

      function calculateProductRecap() {
        const map = new Map();
        state.customers.forEach(function (cust) {
          (cust.items || []).forEach(function (item) {
            const key = normalizeProductKey(item.name);
            if (!key) return;
            const split = getItemSplit(item);
            if (!map.has(key)) {
              map.set(key, {
                key: key,
                displayName: item.name,
                count: 0,
                totalAmount: 0,
                qrCount: 0,
                tunaiCount: 0,
                mixedCount: 0,
                qrAmount: 0,
                tunaiAmount: 0,
                lastPrice: split.price
              });
            }
            const entry = map.get(key);
            const itemQty = Number(item.qty) > 0 ? Math.round(Number(item.qty)) : 1;
            entry.count += itemQty;
            entry.totalAmount += split.price;
            entry.qrAmount += split.qr;
            entry.tunaiAmount += split.tunai;
            entry.lastPrice = split.price;
            if (split.mode === 'campur') entry.mixedCount++;
            else if (split.mode === 'qr') entry.qrCount++;
            else entry.tunaiCount++;
          });
        });
        return Array.from(map.values()).sort(function (a, b) {
          if (b.count !== a.count) return b.count - a.count;
          return b.totalAmount - a.totalAmount;
        });
      }

      function upsertSavedProduct(name, price, incrementUsage) {
        const cleanName = String(name || '').trim();
        const key = normalizeProductKey(cleanName);
        if (!key) return false;
        const cleanPrice = Math.max(0, Math.round(Number(price) || 0));

        const existing = state.products.find(function (p) {
          return normalizeProductKey(p.name) === key;
        });

        if (existing) {
          existing.name = cleanName;
          if (cleanPrice > 0) existing.price = cleanPrice;
          if (incrementUsage) existing.usageCount = (existing.usageCount || 0) + 1;
          existing.lastUsed = Date.now();
          persistProducts();
          return false;
        }

        state.products.push({
          id: createId('prod'),
          name: cleanName,
          price: cleanPrice,
          usageCount: incrementUsage ? 1 : 0,
          lastUsed: Date.now()
        });
        persistProducts();
        return true;
      }

      /* ---------------------------------------------------------------
         6. MODE OTOMATIS .000 & KALKULATOR KEMBALIAN
      ---------------------------------------------------------------- */
      function updateAutoThousandUI() {
        const isAuto = state.autoThousand;

        // Saklar ON/OFF di atas input Harga
        el.btnToggleAutoThousand.setAttribute('aria-checked', isAuto ? 'true' : 'false');
        el.btnToggleAutoThousand.className = isAuto
          ? 'inline-flex items-center gap-1.5 px-2 py-1 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-800 text-[10px] font-extrabold transition active:scale-95'
          : 'inline-flex items-center gap-1.5 px-2 py-1 rounded-full border border-slate-300 bg-slate-100 text-slate-600 text-[10px] font-bold transition active:scale-95';
        el.autoThousandDot.className = isAuto
          ? 'inline-flex items-center w-6 h-3.5 rounded-full bg-emerald-600 p-0.5 transition-colors'
          : 'inline-flex items-center w-6 h-3.5 rounded-full bg-slate-400 p-0.5 transition-colors';
        el.autoThousandThumb.className = isAuto
          ? 'w-2.5 h-2.5 rounded-full bg-white shadow transition-transform translate-x-2.5'
          : 'w-2.5 h-2.5 rounded-full bg-white shadow transition-transform translate-x-0';
        el.autoThousandText.textContent = isAuto ? 'Auto .000: ON' : 'Auto .000: OFF';

        // Hint mode di bawah input Harga
        el.hargaModeHint.innerHTML = isAuto
          ? 'Ketik <strong class="text-slate-700">3</strong> &rarr; Rp 3.000 &bull; <strong class="text-slate-700">17,5</strong> &rarr; Rp 17.500'
          : 'Ketik angka penuh atau pakai tombol <strong class="text-emerald-700">+000</strong>';

        // Tampilkan / sembunyikan lencana ".000" pada semua input harga
        const suffixes = document.querySelectorAll('.auto-thousand-suffix');
        suffixes.forEach(function (node) {
          node.classList.toggle('hidden', !isAuto);
        });

        // Tampilkan tombol kalkulator +000 / +00 saat Auto .000 OFF
        const offButtons = document.querySelectorAll('.calc-off-only');
        offButtons.forEach(function (btn) {
          btn.classList.toggle('hidden', isAuto);
        });

        // Nonaktifkan tombol 000 di keypad kustom saat Auto .000 ON agar tidak salah jadi jutaan
        const key000 = el.numKeypadGrid ? el.numKeypadGrid.querySelector('[data-key="000"]') : null;
        if (key000) {
          key000.disabled = isAuto;
          key000.classList.toggle('opacity-40', isAuto);
          key000.classList.toggle('pointer-events-none', isAuto);
        }

        // Atur padding kanan & keyboard HP agar nyaman
        const largeInputs = [el.inputHarga, el.inputCashReceived, el.changeModalCashInput, el.editHarga];
        largeInputs.forEach(function (inp) {
          if (!inp) return;
          inp.setAttribute('inputmode', isAuto ? 'decimal' : 'numeric');
          inp.classList.toggle('pr-14', isAuto);
          inp.classList.toggle('pr-3.5', !isAuto);
        });
        const mediumInputs = [el.prodPriceInput];
        mediumInputs.forEach(function (inp) {
          if (!inp) return;
          inp.setAttribute('inputmode', isAuto ? 'decimal' : 'numeric');
          inp.classList.toggle('pr-12', isAuto);
          inp.classList.toggle('pr-3', !isAuto);
        });
        const compactInputs = [el.inputMixQR, el.inputMixTunai, el.editMixQR, el.editMixTunai];
        compactInputs.forEach(function (inp) {
          if (!inp) return;
          inp.setAttribute('inputmode', isAuto ? 'decimal' : 'numeric');
          inp.classList.toggle('pr-11', isAuto);
          inp.classList.toggle('pr-2.5', !isAuto);
        });

        updateHargaPreviewAndWarning();
        updateAllModalPricePreviews();
      }

      function toggleAutoThousand() {
        const oldMode = state.autoThousand;
        const newMode = !oldMode;

        // Simpan seluruh nominal rupiah sebenarnya agar konversi tampilan selalu akurat
        const mainHarga = parseSmartPrice(el.inputHarga.value, oldMode);
        const mainMixQR = parseSmartPrice(el.inputMixQR.value, oldMode);
        const mainMixTunai = parseSmartPrice(el.inputMixTunai.value, oldMode);
        const mainCash = parseSmartPrice(el.inputCashReceived.value, oldMode);
        const editHarga = parseSmartPrice(el.editHarga.value, oldMode);
        const editMixQR = parseSmartPrice(el.editMixQR.value, oldMode);
        const editMixTunai = parseSmartPrice(el.editMixTunai.value, oldMode);
        const prodPrice = parseSmartPrice(el.prodPriceInput.value, oldMode);
        const modalCash = parseSmartPrice(el.changeModalCashInput.value, oldMode);

        state.autoThousand = newMode;
        persistAutoThousand();

        setSmartPriceInput(el.inputHarga, mainHarga, newMode);
        setSmartPriceInput(el.inputMixQR, mainMixQR, newMode);
        setSmartPriceInput(el.inputMixTunai, mainMixTunai, newMode);
        setSmartPriceInput(el.inputCashReceived, mainCash, newMode);
        setSmartPriceInput(el.editHarga, editHarga, newMode);
        setSmartPriceInput(el.editMixQR, editMixQR, newMode);
        setSmartPriceInput(el.editMixTunai, editMixTunai, newMode);
        setSmartPriceInput(el.prodPriceInput, prodPrice, newMode);
        setSmartPriceInput(el.changeModalCashInput, modalCash, newMode);

        updateAutoThousandUI();
        renderChangeCalcInForm();
        renderChangeModal();

        showToast(
          newMode
            ? 'Mode Auto .000 AKTIF (ketik 3 = Rp 3.000).'
            : 'Mode Auto .000 NONAKTIF (pakai angka lengkap / tombol +000).',
          'info'
        );
      }

      function updateHargaPreviewAndWarning() {
        const raw = el.inputHarga.value.trim();
        const actual = parseSmartPrice(raw);

        if (actual > 0) {
          el.hargaPreviewText.textContent = '= ' + formatRupiah(actual);
        } else {
          el.hargaPreviewText.textContent = '';
        }

        // Pengaman ekstra jika mode Auto .000 aktif & angka terbaca >= 1.000.000
        if (state.autoThousand && actual >= 1000000) {
          const divided = Math.round(actual / 1000);
          el.hargaBigWarnText.textContent = 'Terbaca ' + formatRupiah(actual) + '. Jika maksudmu ' + formatRupiah(divided) + ', tekan tombol di kanan.';
          el.btnFixBigPrice.textContent = 'Jadi ' + formatRupiah(divided);
          el.btnFixBigPrice.dataset.fixPrice = String(divided);
          el.hargaBigWarn.classList.remove('hidden');
        } else {
          el.hargaBigWarn.classList.add('hidden');
        }
      }

      function updateAllModalPricePreviews() {
        const prodVal = parseSmartPrice(el.prodPriceInput.value);
        if (prodVal > 0 && state.autoThousand) {
          el.prodPricePreview.textContent = 'Harga tersimpan: ' + formatRupiah(prodVal);
          el.prodPricePreview.classList.remove('hidden');
        } else {
          el.prodPricePreview.classList.add('hidden');
        }

        const editVal = parseSmartPrice(el.editHarga.value);
        el.editHargaPreview.textContent = editVal > 0 ? '= ' + formatRupiah(editVal) : '';

        const cashModalVal = parseSmartPrice(el.changeModalCashInput.value);
        el.changeModalCashPreview.textContent = cashModalVal > 0 ? '= ' + formatRupiah(cashModalVal) : '';
      }

      function applyCalculatorAction(action) {
        clearFormError();
        if (action === 'clear') {
          el.inputHarga.value = '';
          el.hargaBigWarn.classList.add('hidden');
          resetQty();
        } else if (action === '500') {
          const cur = parseSmartPrice(el.inputHarga.value);
          setSmartPriceInput(el.inputHarga, cur + 500);
          captureQtyBaseFromHarga();
        } else if (action === '000' || action === '00') {
          const digits = el.inputHarga.value.replace(/\D/g, '');
          if (!digits || digits === '0') {
            showToast('Ketik angka depan dulu (mis. 3 lalu +' + action + ').', 'info');
            el.inputHarga.focus();
            return;
          }
          const combined = parseInt(digits + action, 10);
          if (!isNaN(combined)) {
            setSmartPriceInput(el.inputHarga, combined, false);
            captureQtyBaseFromHarga();
          }
        }

        updateHargaPreviewAndWarning();
        if (state.selectedPayment === 'campur') {
          syncMixInputs(parseSmartPrice(el.inputHarga.value), el.inputMixQR, el.inputMixTunai, el.mixHelperText, 'total');
        }
        renderChangeCalcInForm();
        el.inputHarga.focus();
      }

      function getFormTunaiDue() {
        const noVal = parseInt(el.inputNo.value, 10);
        const existingCust = !isNaN(noVal) ? state.customers.find(function (c) { return c.no === noVal; }) : null;
        const existingTunai = existingCust ? getCustomerTotals(existingCust).tunai : 0;

        let currentItemTunai = 0;
        const currentPrice = parseSmartPrice(el.inputHarga.value);
        if (state.selectedPayment === 'tunai') {
          currentItemTunai = currentPrice;
        } else if (state.selectedPayment === 'campur') {
          const mixTunai = parseSmartPrice(el.inputMixTunai.value);
          const mixQR = parseSmartPrice(el.inputMixQR.value);
          if (mixTunai > 0) currentItemTunai = mixTunai;
          else if (currentPrice > 0 && mixQR > 0 && mixQR < currentPrice) currentItemTunai = currentPrice - mixQR;
        }

        return {
          existingCust: existingCust,
          existingTunai: existingTunai,
          currentItemTunai: currentItemTunai,
          totalDue: existingTunai + currentItemTunai,
          activeDue: (existingTunai > 0 && state.changeScope === 'total')
            ? existingTunai + currentItemTunai
            : currentItemTunai
        };
      }

      function renderChangeCalcInForm() {
        const isFullQR = state.selectedPayment === 'qr';
        el.changeCalcSection.classList.toggle('hidden', isFullQR);
        if (isFullQR) return;

        // Saklar tampil / sembunyi
        el.btnToggleChangeCalc.textContent = state.showChangeCalc ? 'ON' : 'OFF';
        el.btnToggleChangeCalc.className = state.showChangeCalc
          ? 'px-2 py-0.5 rounded-full border border-emerald-300 bg-emerald-600 text-[10px] font-extrabold text-white transition active:scale-95 shrink-0'
          : 'px-2 py-0.5 rounded-full border border-slate-300 bg-white text-[10px] font-bold text-slate-600 transition active:scale-95 shrink-0';
        el.changeCalcBody.classList.toggle('hidden', !state.showChangeCalc);

        const dueInfo = getFormTunaiDue();
        const due = dueInfo.activeDue;
        const cash = parseSmartPrice(el.inputCashReceived.value);

        // Mini badge kembalian saat panel ditutup / terbuka
        if (cash > 0 && due > 0) {
          const diff = cash - due;
          el.changeMiniBadge.classList.remove('hidden');
          if (diff >= 0) {
            el.changeMiniBadge.textContent = 'Kembali ' + formatRupiah(diff);
            el.changeMiniBadge.className = 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-600 text-white tabular-nums shrink-0';
          } else {
            el.changeMiniBadge.textContent = 'Kurang ' + formatRupiah(Math.abs(diff));
            el.changeMiniBadge.className = 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500 text-white tabular-nums shrink-0';
          }
        } else {
          el.changeMiniBadge.classList.add('hidden');
        }

        // Toggle scope bila No pelanggan sudah punya transaksi tunai sebelumnya
        if (dueInfo.existingCust && dueInfo.existingTunai > 0) {
          el.changeScopeToggle.classList.remove('hidden');
          el.btnScopeItem.textContent = 'Barang ini (' + formatNumber(dueInfo.currentItemTunai) + ')';
          el.btnScopeTotal.textContent = 'Total No.' + dueInfo.existingCust.no + ' (' + formatNumber(dueInfo.totalDue) + ')';
          el.btnScopeItem.className = state.changeScope === 'item'
            ? 'py-1 rounded-md text-[10px] font-extrabold bg-white text-emerald-800 shadow-sm transition'
            : 'py-1 rounded-md text-[10px] font-semibold text-emerald-900/70 transition';
          el.btnScopeTotal.className = state.changeScope === 'total'
            ? 'py-1 rounded-md text-[10px] font-extrabold bg-white text-emerald-800 shadow-sm transition'
            : 'py-1 rounded-md text-[10px] font-semibold text-emerald-900/70 transition';
        } else {
          el.changeScopeToggle.classList.add('hidden');
        }

        el.changeDueLabel.textContent = formatRupiah(due);

        if (cash <= 0) {
          el.changeResultBox.classList.add('hidden');
          el.changeResultBox.innerHTML = '';
          return;
        }

        el.changeResultBox.classList.remove('hidden');
        if (due <= 0) {
          el.changeResultBox.className = 'rounded-xl px-3 py-2 text-center bg-white border border-slate-200 text-[11px] text-slate-600 font-semibold';
          el.changeResultBox.textContent = 'Uang diterima: ' + formatRupiah(cash) + ' (isi Harga barang dulu).';
          return;
        }

        const diff = cash - due;
        if (diff === 0) {
          el.changeResultBox.className = 'rounded-xl px-3 py-2 text-center bg-emerald-600 text-white';
          el.changeResultBox.innerHTML = '<p class="text-xs font-extrabold">Uang Pas &bull; Kembalian Rp 0</p>';
        } else if (diff > 0) {
          el.changeResultBox.className = 'rounded-xl px-3 py-2 text-center bg-emerald-600 text-white shadow-sm';
          el.changeResultBox.innerHTML = '' +
            '<p class="text-[10px] font-semibold opacity-90 uppercase tracking-wide">Kembalian</p>' +
            '<p class="text-lg font-extrabold tabular-nums leading-tight">' + formatRupiah(diff) + '</p>' +
            '<p class="text-[10px] opacity-85 tabular-nums mt-0.5">' + formatRupiah(cash) + ' &minus; ' + formatRupiah(due) + '</p>';
        } else {
          el.changeResultBox.className = 'rounded-xl px-3 py-2 text-center bg-amber-50 border border-amber-300 text-amber-900';
          el.changeResultBox.innerHTML = '' +
            '<p class="text-[10px] font-bold uppercase tracking-wide">Uang Kurang</p>' +
            '<p class="text-base font-extrabold tabular-nums leading-tight">' + formatRupiah(Math.abs(diff)) + '</p>' +
            '<p class="text-[10px] text-amber-800/80 tabular-nums mt-0.5">Diterima ' + formatRupiah(cash) + ' dari ' + formatRupiah(due) + '</p>';
        }
      }

      function openChangeModalForCustomer(custId) {
        const cust = state.customers.find(function (c) { return c.id === custId; });
        if (!cust) return;
        state.changeModalCustId = custId;
        el.changeModalCashInput.value = '';
        updateAutoThousandUI();
        renderChangeModal();
        el.changeModal.classList.remove('hidden');
        setTimeout(function () { el.changeModalCashInput.focus(); }, 100);
      }

      function closeChangeModal() {
        state.changeModalCustId = null;
        el.changeModal.classList.add('hidden');
      }

      function renderChangeModal() {
        if (!state.changeModalCustId) return;
        const cust = state.customers.find(function (c) { return c.id === state.changeModalCustId; });
        if (!cust) return;

        const ct = getCustomerTotals(cust);
        el.changeModalNoLabel.textContent = 'Pelanggan No. ' + cust.no + ' (' + cust.items.length + ' barang)';
        el.changeModalSummary.innerHTML = '' +
          '<div class="flex justify-between"><span class="text-slate-500">Total Belanja:</span><strong class="text-slate-900 tabular-nums">' + formatRupiah(ct.total) + '</strong></div>' +
          (ct.qr > 0
            ? '<div class="flex justify-between"><span class="text-indigo-700">Sudah Dibayar QR (QRIS):</span><strong class="text-indigo-700 tabular-nums">&minus; ' + formatRupiah(ct.qr) + '</strong></div>'
            : '') +
          '<div class="flex justify-between pt-1.5 border-t border-slate-200 text-sm"><span class="font-bold text-emerald-800">Harus Bayar Tunai:</span><strong class="text-emerald-800 tabular-nums">' + formatRupiah(ct.tunai) + '</strong></div>';

        const cash = parseSmartPrice(el.changeModalCashInput.value);
        el.changeModalCashPreview.textContent = cash > 0 ? '= ' + formatRupiah(cash) : '';

        if (cash <= 0) {
          el.changeModalResultBox.className = 'rounded-2xl px-4 py-3.5 text-center border border-slate-200 bg-slate-50 text-xs text-slate-500';
          el.changeModalResultBox.textContent = 'Masukkan uang pembeli atau tekan tombol nominal cepat di atas.';
          return;
        }

        const diff = cash - ct.tunai;
        if (diff === 0) {
          el.changeModalResultBox.className = 'rounded-2xl px-4 py-4 text-center bg-emerald-600 text-white shadow-sm';
          el.changeModalResultBox.innerHTML = '<p class="text-sm font-extrabold">Uang Pas &bull; Kembalian Rp 0</p>';
        } else if (diff > 0) {
          el.changeModalResultBox.className = 'rounded-2xl px-4 py-4 text-center bg-emerald-600 text-white shadow-sm';
          el.changeModalResultBox.innerHTML = '' +
            '<p class="text-xs font-semibold uppercase tracking-wide opacity-90">Kembalian Pembeli</p>' +
            '<p class="text-2xl sm:text-3xl font-extrabold tabular-nums mt-0.5">' + formatRupiah(diff) + '</p>' +
            '<p class="text-[11px] opacity-85 tabular-nums mt-1">' + formatRupiah(cash) + ' &minus; ' + formatRupiah(ct.tunai) + '</p>';
        } else {
          el.changeModalResultBox.className = 'rounded-2xl px-4 py-4 text-center bg-amber-50 border border-amber-300 text-amber-900';
          el.changeModalResultBox.innerHTML = '' +
            '<p class="text-xs font-bold uppercase tracking-wide">Uang Kurang</p>' +
            '<p class="text-2xl font-extrabold tabular-nums mt-0.5">' + formatRupiah(Math.abs(diff)) + '</p>' +
            '<p class="text-[11px] text-amber-800/80 tabular-nums mt-1">Diterima ' + formatRupiah(cash) + ' dari ' + formatRupiah(ct.tunai) + '</p>';
        }
      }

      /* ---------------------------------------------------------------
         7. PEMBARUAN TAMPILAN UTAMA (UI RENDER)
      ---------------------------------------------------------------- */
      function updateHeaderDisplay() {
        const dateLabel = formatDateIndo(state.reportDate);
        el.headerSubtitle.textContent = state.storeName && state.storeName.trim()
          ? state.storeName.trim() + ' • ' + dateLabel
          : dateLabel;
        el.productCountBadge.textContent = String(state.products.length);
      }

      function renderSummaryStats() {
        const t = calculateTotals();
        const tunaiPct = t.total > 0 ? Math.round((t.tunai / t.total) * 100) : 0;

        el.statTotal.textContent = formatRupiah(t.total);
        el.statItemCount.textContent = t.itemCount + ' barang tercatat';
        el.statTunai.textContent = formatRupiah(t.tunai);
        el.statTunaiPct.textContent = tunaiPct + '% dari total';
        el.statQR.textContent = formatRupiah(t.qr);
        el.statQRCount.textContent = t.mixedCount > 0
          ? t.qrCount + ' transaksi QR (' + t.mixedCount + ' campur)'
          : t.qrCount + ' transaksi QR';
        el.statCustomerCount.textContent = String(t.customerCount);
        el.statNextNoLabel.textContent = 'Urutan berikutnya: #' + getNextNo();
      }

      function updatePaymentToggleUI() {
        const baseInactive = 'py-2.5 px-2 rounded-xl border-2 border-slate-200 bg-white text-slate-600 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 transition active:scale-95';
        el.btnPayTunai.className = state.selectedPayment === 'tunai'
          ? 'py-2.5 px-2 rounded-xl border-2 border-emerald-600 bg-emerald-600 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1 shadow-sm transition active:scale-95'
          : baseInactive;
        el.btnPayQR.className = state.selectedPayment === 'qr'
          ? 'py-2.5 px-2 rounded-xl border-2 border-indigo-600 bg-indigo-600 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1 shadow-sm transition active:scale-95'
          : baseInactive;
        el.btnPayCampur.className = state.selectedPayment === 'campur'
          ? 'py-2.5 px-2 rounded-xl border-2 border-violet-600 bg-violet-600 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1 shadow-sm transition active:scale-95'
          : baseInactive;

        const isCampur = state.selectedPayment === 'campur';
        el.mixPaymentBox.classList.toggle('hidden', !isCampur);
        if (isCampur) {
          syncMixInputs(parseSmartPrice(el.inputHarga.value), el.inputMixQR, el.inputMixTunai, el.mixHelperText, 'total');
        }
        renderChangeCalcInForm();
      }

      function updateEditPaymentToggleUI() {
        const pay = state.editContext ? state.editContext.payment : 'tunai';
        const baseInactive = 'py-2 rounded-xl border-2 border-slate-200 bg-white text-slate-600 text-xs font-semibold transition';
        el.editBtnTunai.className = pay === 'tunai'
          ? 'py-2 rounded-xl border-2 border-emerald-600 bg-emerald-600 text-white text-xs font-bold transition'
          : baseInactive;
        el.editBtnQR.className = pay === 'qr'
          ? 'py-2 rounded-xl border-2 border-indigo-600 bg-indigo-600 text-white text-xs font-bold transition'
          : baseInactive;
        el.editBtnCampur.className = pay === 'campur'
          ? 'py-2 rounded-xl border-2 border-violet-600 bg-violet-600 text-white text-xs font-bold transition'
          : baseInactive;

        const isCampur = pay === 'campur';
        el.editMixPaymentBox.classList.toggle('hidden', !isCampur);
        if (isCampur) {
          syncMixInputs(parseSmartPrice(el.editHarga.value), el.editMixQR, el.editMixTunai, el.editMixHelperText, 'total');
        }
      }

      function updateFormNoIndicator() {
        const noVal = parseInt(el.inputNo.value, 10);
        if (isNaN(noVal) || noVal < 1) {
          el.formModeBadge.textContent = 'Isi Nomor';
          el.formModeBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700';
          el.noHelperText.textContent = 'Masukkan nomor pelanggan minimal 1.';
          el.btnHoldAndNewLabel.textContent = 'Tunda & Layani Baru';
          return;
        }

        el.btnHoldAndNewLabel.textContent = 'Tunda No. ' + noVal + ' & Layani Baru';

        const existing = state.customers.find(function (c) { return c.no === noVal; });
        const draft = state.pendingDrafts.find(function (d) { return d.no === noVal; });

        if (existing && existing.hold) {
          el.formModeBadge.textContent = 'Tunda • No. ' + noVal;
          el.formModeBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800';
          el.noHelperText.textContent = 'Pelanggan No. ' + noVal + ' sedang ditunda (' + existing.items.length + ' barang tersimpan). Barang baru akan ditambahkan tanpa menghapus belanjaan sebelumnya.';
        } else if (existing) {
          el.formModeBadge.textContent = 'Tambah ke No. ' + noVal;
          el.formModeBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800';
          el.noHelperText.textContent = 'Pelanggan No. ' + noVal + ' sudah punya ' + existing.items.length + ' barang. Barang baru akan ditambahkan di bawahnya.';
        } else if (draft) {
          el.formModeBadge.textContent = 'Draf • No. ' + noVal;
          el.formModeBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800';
          el.noHelperText.textContent = 'Draf tersimpan sementara untuk No. ' + noVal + ' ("' + draft.name + '").';
        } else {
          el.formModeBadge.textContent = 'Pelanggan Baru';
          el.formModeBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800';
          el.noHelperText.textContent = 'Akan dicatat sebagai pelanggan baru (No. ' + noVal + ').';
        }
        renderChangeCalcInForm();
      }

      function updateSortButtonUI() {
        const isNewestFirst = state.sortOrder === 'desc';
        el.sortOrderLabel.textContent = isNewestFirst ? 'Terbaru di Atas' : 'No. 1 di Atas';
        el.btnToggleSort.className = isNewestFirst
          ? 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[11px] font-bold text-emerald-800 transition'
          : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-600 transition';
      }

      function updateFilterButtonsUI() {
        const buttons = [
          { node: el.filterAll, key: 'all' },
          { node: el.filterTunai, key: 'tunai' },
          { node: el.filterQR, key: 'qr' },
          { node: el.filterCampur, key: 'campur' }
        ];
        buttons.forEach(function (b) {
          b.node.className = state.filter === b.key
            ? 'px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white text-slate-900 shadow-sm transition'
            : 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-slate-900 transition';
        });
      }

      function updateViewTabsUI() {
        const isLedger = state.viewMode === 'ledger';
        el.tabLedger.className = isLedger
          ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-900 shadow-sm transition'
          : 'px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-600 hover:text-slate-900 transition';
        el.tabRecap.className = !isLedger
          ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-900 shadow-sm transition'
          : 'px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-600 hover:text-slate-900 transition';

        el.ledgerHeaderRow.classList.toggle('hidden', !isLedger);
        el.ledgerContainer.classList.toggle('hidden', !isLedger);
        el.recapHeaderRow.classList.toggle('hidden', isLedger);
        el.recapContainer.classList.toggle('hidden', isLedger);
        el.btnToggleSort.classList.toggle('hidden', !isLedger);
        el.btnRenumber.classList.toggle('hidden', !isLedger);
        el.tableTitle.textContent = isLedger ? 'Buku Catatan Penjualan' : 'Rekap Produk Terjual';
      }

      function renderHeldCustomersBar() {
        const heldNos = getAllHeldNumbers();
        if (heldNos.length === 0) {
          el.heldCustomersBar.classList.add('hidden');
          el.heldCustomersList.innerHTML = '';
          return;
        }

        el.heldCustomersBar.classList.remove('hidden');
        el.heldCustomersList.innerHTML = heldNos.map(function (no) {
          const cust = state.customers.find(function (c) { return c.no === no; });
          const draft = state.pendingDrafts.find(function (d) { return d.no === no; });
          const itemCount = cust ? cust.items.length : 0;
          const total = cust ? getCustomerTotals(cust).total : 0;
          const infoParts = [];
          if (itemCount > 0) infoParts.push(itemCount + ' brg • ' + formatRupiah(total));
          if (draft) infoParts.push('Draf: ' + draft.name);

          return '' +
            '<div class="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl bg-white border border-amber-300 shadow-sm text-xs">' +
              '<span class="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-extrabold tabular-nums">No. ' + no + '</span>' +
              '<span class="text-slate-600 font-medium max-w-[160px] truncate">' + escapeHTML(infoParts.join(' • ') || 'Belum ada barang') + '</span>' +
              '<button type="button" data-held-action="resume" data-no="' + no + '" class="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition active:scale-95">Lanjut</button>' +
              '<button type="button" data-held-action="finish" data-no="' + no + '" title="' + (cust ? 'Selesai nambah (data tetap tersimpan)' : 'Buang draf sementara') + '" class="px-2 py-0.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold transition active:scale-95">' + (cust ? 'Selesai' : 'Hapus') + '</button>' +
            '</div>';
        }).join('');
      }

      function renderQuickProductChips() {
        const rawQuery = el.inputProduk ? el.inputProduk.value.trim() : '';
        const matches = getMatchingProducts(rawQuery, 12);

        if (rawQuery) {
          el.quickProductsLabel.textContent = matches.length > 0
            ? 'Cocok / mirip dengan "' + rawQuery + '":'
            : 'Belum ada produk mirip — tekan Simpan untuk menambah produk baru.';
        } else {
          el.quickProductsLabel.textContent = 'Pilih cepat produk tersimpan:';
        }

        if (state.products.length === 0) {
          el.quickProductsSection.classList.add('hidden');
          el.quickProductsList.innerHTML = '';
          return;
        }

        el.quickProductsSection.classList.remove('hidden');
        if (matches.length === 0) {
          el.quickProductsList.innerHTML = '';
          return;
        }

        const chip = function (entry) {
          const p = entry.product;
          const chipStyle = entry.isSimilar
            ? 'border-amber-200 bg-amber-50/80 hover:bg-amber-100 text-amber-900'
            : 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900';
          return '' +
            '<button type="button" data-prod-id="' + escapeHTML(p.id) + '" ' +
            'class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border ' + chipStyle + ' text-[11px] font-semibold transition active:scale-95">' +
              '<span class="max-w-[120px] truncate">' + escapeHTML(p.name) + '</span>' +
              '<span class="opacity-80 tabular-nums">&bull; ' + escapeHTML(formatNumber(p.price)) + '</span>' +
            '</button>';
        };
        el.quickProductsList.style.cssText = 'display:block';
        el.quickProductsList.innerHTML = [['Harga Tetap', false], ['Harga Berubah', true]].map(function (g) {
          const isi = matches.filter(function (m) { return hargaBerubah(m.product.name) === g[1]; });
          return isi.length ? '<p class="text-[10px] font-bold text-slate-500 mt-1">' + g[0] + '</p><div class="flex gap-1.5 overflow-x-auto py-1">' + isi.map(chip).join('') + '</div>' : '';
        }).join('');
      }

      function renderProductSuggestions(query) {
        const raw = String(query || '').trim();
        const q = normalizeProductKey(raw);
        if (!q) {
          hideProductSuggestions();
          return;
        }

        const matches = getMatchingProducts(q, 8);
        const hasExactMatch = matches.some(function (m) {
          return normalizeProductKey(m.product.name) === q;
        });

        let html = matches.map(function (entry) {
          const p = entry.product;
          const similarBadge = entry.isSimilar
            ? '<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">Mirip</span>'
            : '';
          return '' +
            '<button type="button" data-suggest-id="' + escapeHTML(p.id) + '" class="w-full px-3.5 py-2.5 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 transition">' +
              '<div class="flex items-center gap-1.5 min-w-0">' +
                '<span class="text-xs sm:text-sm font-semibold text-slate-800 truncate">' + escapeHTML(p.name) + '</span>' +
                similarBadge +
              '</div>' +
              '<span class="text-xs font-bold text-emerald-700 tabular-nums shrink-0">' + formatRupiah(p.price) + '</span>' +
            '</button>';
        }).join('');

        if (!hasExactMatch) {
          html += '' +
            '<button type="button" data-suggest-new="1" class="w-full px-3.5 py-2.5 text-left bg-slate-50 hover:bg-emerald-50 flex items-center justify-between gap-2 text-emerald-700 transition">' +
              '<span class="text-xs font-bold truncate">+ Pakai "' + escapeHTML(raw) + '" sebagai produk baru</span>' +
              '<span class="text-[10px] font-semibold text-slate-500 shrink-0">Isi harga &rarr;</span>' +
            '</button>';
        }

        el.productSuggestions.innerHTML = html;
        el.productSuggestions.classList.remove('hidden');
      }

      function hideProductSuggestions() {
        el.productSuggestions.classList.add('hidden');
        el.productSuggestions.innerHTML = '';
      }

      function renderLedger() {
        const sorted = getSortedCustomers(state.sortOrder);
        const query = state.searchQuery.trim().toLowerCase();

        const visibleGroups = [];
        let visibleItemCount = 0;

        sorted.forEach(function (cust) {
          const matchedItems = (cust.items || []).filter(function (item) {
            const split = getItemSplit(item);
            if (state.filter === 'tunai' && split.tunai <= 0) return false;
            if (state.filter === 'qr' && split.qr <= 0) return false;
            if (state.filter === 'campur' && split.mode !== 'campur') return false;
            if (query) {
              const noMatch = String(cust.no).includes(query);
              const nameMatch = String(item.name || '').toLowerCase().includes(query);
              if (!noMatch && !nameMatch) return false;
            }
            return true;
          });
          if (matchedItems.length > 0) {
            visibleGroups.push({ cust: cust, items: matchedItems });
            visibleItemCount += matchedItems.length;
          }
        });

        if (state.viewMode === 'ledger') {
          const sortHint = state.sortOrder === 'desc' ? 'terbaru di atas' : 'No. 1 di atas';
          if (state.customers.length === 0) {
            el.tableSubtitle.textContent = 'Belum ada transaksi tercatat hari ini';
          } else if (query || state.filter !== 'all') {
            el.tableSubtitle.textContent = 'Menampilkan ' + visibleItemCount + ' barang dari ' + visibleGroups.length + ' pelanggan (' + sortHint + ')';
          } else {
            el.tableSubtitle.textContent = state.customers.length + ' pelanggan tercatat • urutan ' + sortHint;
          }
        }

        if (visibleGroups.length === 0) {
          const isCompletelyEmpty = state.customers.length === 0;
          el.ledgerContainer.innerHTML = '' +
            '<div class="py-12 px-4 text-center space-y-2">' +
              '<div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">' +
                '<svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">' +
                  '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />' +
                '</svg>' +
              '</div>' +
              '<p class="text-sm font-bold text-slate-700">' + (isCompletelyEmpty ? 'Buku catatan masih kosong' : 'Tidak ada transaksi yang cocok') + '</p>' +
              '<p class="text-xs text-slate-500">' + (isCompletelyEmpty ? 'Mulai catat barang pertama lewat formulir di samping/atas.' : 'Coba ubah kata kunci pencarian atau filter pembayaran.') + '</p>' +
            '</div>';
        } else {
          el.ledgerContainer.innerHTML = visibleGroups.map(function (group) {
            const cust = group.cust;
            const items = group.items;
            const ct = getCustomerTotals(cust);
            const allQR = cust.items.every(function (i) { return i.payment === 'qr'; });
            const hasMultiple = cust.items.length > 1;
            const isHeld = Boolean(cust.hold);

            const itemsHtml = items.map(function (item, idx) {
              const split = getItemSplit(item);
              const isFullQR = split.mode === 'qr';
              const isCampur = split.mode === 'campur';
              const rowBg = isFullQR
                ? 'bg-indigo-50/45'
                : (isCampur ? 'bg-violet-50/45' : 'hover:bg-slate-50/70');
              const priceColor = isFullQR
                ? 'text-indigo-700'
                : (isCampur ? 'text-violet-700' : 'text-slate-900');

              return '' +
                '<div class="baris flex items-start gap-2 ' + rowBg + ' transition">' +
                  '<div class="w-7 shrink-0 text-center pt-0.5">' +
                    (idx === 0
                      ? '<span class="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1 rounded-md ' + (isHeld ? 'bg-amber-500 text-white' : 'bg-slate-800 text-white') + ' text-[11px] font-extrabold tabular-nums">' + cust.no + '</span>' + (isHeld ? '<span class="block mt-0.5 text-[8px] font-bold text-amber-700 leading-none">Tunda</span>' : '')
                      : '<span class="text-slate-300 text-xs select-none">&#8627;</span>') +
                  '</div>' +
                  '<div class="flex-1 min-w-0">' +
                    '<div class="flex items-start justify-between gap-2">' +
                      '<div class="min-w-0 flex flex-wrap items-center gap-1">' +
                        '<span class="text-xs font-semibold text-slate-900 break-words leading-snug">' + escapeHTML(labelBarang(item)) + '</span>' +
                        (isFullQR
                          ? '<span class="inline-flex items-center px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9px] font-extrabold" title="QRIS">QR</span>'
                          : '') +
                        (isCampur
                          ? '<span class="inline-flex items-center px-1.5 py-0.5 rounded bg-violet-600 text-white text-[9px] font-extrabold" title="QRIS + Tunai">Campur</span>'
                          : '') +
                      '</div>' +
                      '<span class="shrink-0 text-xs font-extrabold tabular-nums ' + priceColor + '">' + formatRupiah(split.price) + '</span>' +
                    '</div>' +
                    (isCampur
                      ? '<p class="text-[10px] font-semibold mt-0.5 tabular-nums flex flex-wrap gap-x-2">' +
                          '<span class="text-indigo-700">QR: ' + formatRupiah(split.qr) + '</span>' +
                          '<span class="text-emerald-700">Tunai: ' + formatRupiah(split.tunai) + '</span>' +
                        '</p>'
                      : '') +
                    '<div class="aksi no-print flex items-center gap-2 mt-2">' +
                      '<button type="button" data-action="edit-item" data-cust-id="' + escapeHTML(cust.id) + '" data-item-id="' + escapeHTML(item.id) + '" ' +
                        'class="font-bold border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 transition">' + (isCampur ? 'Edit / Bagi' : 'Edit') + '</button>' +
                      '<button type="button" data-action="toggle-qr" data-cust-id="' + escapeHTML(cust.id) + '" data-item-id="' + escapeHTML(item.id) + '" ' +
                        'class="font-semibold border transition ' + (isFullQR || isCampur
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600') + '">' +
                        (isFullQR || isCampur ? 'Tunai' : 'Tandai QR') +
                      '</button>' +
                      '<button type="button" data-action="delete-item" data-cust-id="' + escapeHTML(cust.id) + '" data-item-id="' + escapeHTML(item.id) + '" ' +
                        'class="ml-auto font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition">Hapus</button>' +
                    '</div>' +
                  '</div>' +
                '</div>';
            }).join('');

            const footerBarHtml = '' +
              '<div class="kaki no-print px-3.5 sm:px-4 py-1.5 ' + (isHeld ? 'bg-amber-50/60 border-t border-amber-100' : 'bg-slate-50/70 border-t border-slate-100') + ' flex flex-wrap items-center justify-between gap-2 text-[11px]">' +
                '<div class="flex flex-wrap items-center gap-1.5">' +
                  '<button type="button" data-action="add-to-cust" data-no="' + cust.no + '" class="font-semibold text-emerald-700 hover:text-emerald-900 px-2 py-0.5 rounded-md hover:bg-emerald-50 transition">+ Tambah barang ke No. ' + cust.no + '</button>' +
                  (ct.tunai > 0
                    ? '<button type="button" data-action="calc-change" data-cust-id="' + escapeHTML(cust.id) + '" class="font-semibold text-teal-700 hover:text-teal-900 px-2 py-0.5 rounded-md border border-teal-200 bg-white hover:bg-teal-50 transition">Kembalian</button>'
                    : '') +
                  '<button type="button" data-action="toggle-hold" data-cust-id="' + escapeHTML(cust.id) + '" class="font-semibold px-2 py-0.5 rounded-md transition ' + (isHeld ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'text-amber-700 hover:bg-amber-100') + '">' +
                    (isHeld ? '&#10003; Selesai Nambah' : 'Tunda / Nambah') +
                  '</button>' +
                  (hasMultiple
                    ? '<button type="button" data-action="toggle-cust-qr" data-cust-id="' + escapeHTML(cust.id) + '" class="font-semibold text-indigo-600 hover:text-indigo-800 px-2 py-0.5 rounded-md hover:bg-indigo-50 transition">' + (allQR ? 'Semua Tunai' : 'Semua QR') + '</button>'
                    : '') +
                '</div>' +
                (hasMultiple
                  ? '<span class="text-slate-500 font-medium tabular-nums">Subtotal No. ' + cust.no + ': <strong class="text-slate-800">' + formatRupiah(ct.total) + '</strong></span>'
                  : '') +
              '</div>';

            return '<div class="blok' + (hasMultiple ? ' banyak' : '') + ' ' + (isHeld ? 'bg-amber-50/25 border-l-4 border-l-amber-400' : 'bg-white') + '">' + itemsHtml + footerBarHtml + '</div>';
          }).join('');
        }

        const totals = calculateTotals();
        el.tableFooterSummary.innerHTML = '' +
          '<span>Total: <strong class="text-slate-900 tabular-nums">' + formatRupiah(totals.total) + '</strong></span>' +
          '<span class="flex items-center gap-3 tabular-nums">' +
            '<span class="text-emerald-700 font-semibold">Tunai: ' + formatRupiah(totals.tunai) + '</span>' +
            '<span class="text-indigo-700 font-semibold">QR: ' + formatRupiah(totals.qr) + '</span>' +
          '</span>';
      }

      function renderProductRecap() {
        const query = state.searchQuery.trim().toLowerCase();
        const recap = calculateProductRecap().filter(function (entry) {
          if (state.filter === 'qr' && entry.qrAmount <= 0) return false;
          if (state.filter === 'tunai' && entry.tunaiAmount <= 0) return false;
          if (state.filter === 'campur' && entry.mixedCount === 0) return false;
          if (query && !entry.displayName.toLowerCase().includes(query)) return false;
          return true;
        });

        if (state.viewMode === 'recap') {
          el.tableSubtitle.textContent = recap.length + ' jenis produk terjual hari ini';
        }

        if (recap.length === 0) {
          el.recapContainer.innerHTML = '<div class="py-12 px-4 text-center text-xs text-slate-500">Belum ada rekap produk yang sesuai filter.</div>';
          return;
        }

        el.recapContainer.innerHTML = recap.map(function (r) {
          return '' +
            '<div class="grid grid-cols-12 gap-2 px-3.5 sm:px-4 py-3 items-center hover:bg-slate-50/70 transition">' +
              '<div class="col-span-6 sm:col-span-5 min-w-0">' +
                '<p class="text-xs sm:text-sm font-bold text-slate-900 truncate">' + escapeHTML(r.displayName) + '</p>' +
                '<div class="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-slate-500">' +
                  (r.tunaiCount > 0 ? '<span class="text-emerald-700 font-semibold">' + r.tunaiCount + ' Tunai</span>' : '') +
                  (r.qrCount > 0 ? '<span class="text-indigo-700 font-semibold">' + r.qrCount + ' QR</span>' : '') +
                  (r.mixedCount > 0 ? '<span class="text-violet-700 font-semibold">' + r.mixedCount + ' Campur</span>' : '') +
                  '<button type="button" data-recap-add-name="' + escapeHTML(r.displayName) + '" data-recap-add-price="' + r.lastPrice + '" class="no-print text-emerald-700 hover:underline font-semibold ml-1">+ Catat Lagi</button>' +
                '</div>' +
              '</div>' +
              '<div class="col-span-2 text-center">' +
                '<span class="inline-flex items-center justify-center min-w-[2rem] px-2 py-0.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-extrabold tabular-nums">' + r.count + '&times;</span>' +
              '</div>' +
              '<div class="col-span-4 sm:col-span-5 text-right">' +
                '<p class="text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums">' + formatRupiah(r.totalAmount) + '</p>' +
              '</div>' +
            '</div>';
        }).join('');
      }

      function renderCatalogList() {
        const query = normalizeProductKey(state.catalogSearchQuery);
        const list = getSortedProducts().filter(function (p) {
          return !query || normalizeProductKey(p.name).includes(query);
        });

        el.catalogCountLabel.textContent = list.length + ' produk';

        if (list.length === 0) {
          el.catalogList.innerHTML = '<div class="py-8 px-4 text-center text-xs text-slate-500">Belum ada produk tersimpan yang cocok.</div>';
          return;
        }

        el.catalogList.innerHTML = list.map(function (p) {
          return '' +
            '<div class="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition">' +
              '<div class="min-w-0 flex-1">' +
                '<p class="text-xs sm:text-sm font-bold text-slate-900 truncate">' + escapeHTML(p.name) + '</p>' +
                '<p class="text-[11px] text-emerald-700 font-semibold tabular-nums">' + formatRupiah(p.price) + ' <span class="text-slate-400 font-normal">&bull; dipakai ' + (p.usageCount || 0) + '&times;</span></p>' +
                '<button type="button" data-var="' + escapeHTML(p.name) + '" class="mt-1 px-2 py-0.5 rounded-md border border-slate-300 text-[10px] font-bold text-slate-600">' + (hargaBerubah(p.name) ? 'Harga berubah' : 'Harga tetap') + '</button>' +
              '</div>' +
              '<div class="flex items-center gap-1 shrink-0">' +
                '<button type="button" data-catalog-action="use" data-id="' + escapeHTML(p.id) + '" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition">Pakai</button>' +
                '<button type="button" data-catalog-action="edit" data-id="' + escapeHTML(p.id) + '" class="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-[11px] font-semibold transition">Ubah</button>' +
                '<button type="button" data-catalog-action="delete" data-id="' + escapeHTML(p.id) + '" class="px-2 py-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-[11px] font-semibold transition">Hapus</button>' +
              '</div>' +
            '</div>';
        }).join('');
      }

      // Kartu pesanan terakhir di halaman Kasir
      function renderPesanan() {
        let box = document.getElementById('pesananKini');
        if (!box) {
          box = document.createElement('div');
          box.id = 'pesananKini';
          el.entryForm.closest('section').prepend(box);
          box.addEventListener('click', function (e) {
            const b = e.target.closest('[data-bayar]');
            if (b) openChangeModalForCustomer(b.dataset.bayar);
          });
        }
        const cust = state.customers.find(function (c) { return c.items.some(function (i) { return i.id === idTerakhir; }); }) ||
          state.customers.slice().sort(function (a, b) { return b.no - a.no; })[0];
        box.hidden = !cust;
        if (!cust) return;
        const t = getCustomerTotals(cust);
        box.innerHTML = '<div class="kepala"><span>No. ' + cust.no + ' &bull; ' + cust.items.length + ' barang</span><strong>' + formatRupiah(t.total) + '</strong></div>' +
          '<div class="isi">' + cust.items.slice().reverse().map(function (i) {
            return '<div><span>' + escapeHTML(labelBarang(i)) + '</span><b class="tabular-nums">' + formatRupiah(i.price) + '</b></div>';
          }).join('') + '</div>' +
          (t.tunai > 0 ? '<button type="button" data-bayar="' + escapeHTML(cust.id) + '">&#128181; Terima uang / Kembalian</button>' : '');
      }

      function jumlahBarang(total) {
        const q = state.qty, u = state.qtyUnitPrice;
        return q > 1 && u * q === total ? { qty: q, unit: u } : { qty: 1, unit: total };
      }
      function labelBarang(i) {
        return i.qty > 1 && i.unit * i.qty === i.price ? i.name + ' (' + i.qty + ' \u00d7 ' + formatNumber(i.unit) + ')' : i.name;
      }
      window.warung = {
        state: state, rp: formatRupiah, esc: escapeHTML, kunci: normalizeProductKey,
        daftarBerubah: daftarBerubah, angka: parseSmartPrice, label: labelBarang, konfirmasi: openConfirm,
        simpan: function () { persistProducts(); renderAll(); }
      };

      function renderAll() {
        setTimeout(function () { document.dispatchEvent(new Event('warung:render')); });
        updateHeaderDisplay();
        updateAutoThousandUI();
        renderSummaryStats();
        renderHeldCustomersBar();
        renderQuickProductChips();
        updateViewTabsUI();
        updateSortButtonUI();
        renderLedger();
        renderProductRecap();
        renderPesanan();
        updateFilterButtonsUI();
        updatePaymentToggleUI();
        updateFormNoIndicator();
      }

      /* ---------------------------------------------------------------
         8. PEMBUATAN LAPORAN WHATSAPP KE BOS (DUKUNG RENTANG TANGGAL)
      ---------------------------------------------------------------- */
      let waRangeMode = '1hari'; // '1hari' | '7hari' | '30hari' | 'custom'
      let waRangeFrom = '';
      let waRangeTo = '';

      function shiftISODate(iso, deltaDays) {
        const p = String(iso || getTodayISO()).split('-');
        const dt = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
        dt.setDate(dt.getDate() + deltaDays);
        return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
      }

      function getAllDaysForWA() {
        const map = new Map();
        try {
          const arsip = JSON.parse(localStorage.getItem('arsip')) || [];
          arsip.forEach(function (h) {
            if (h && h.tgl) map.set(h.tgl, Array.isArray(h.customers) ? h.customers : []);
          });
        } catch (e) {}
        if (state.reportDate) map.set(state.reportDate, state.customers || []);
        return Array.from(map.entries())
          .map(function (entry) { return { tgl: entry[0], customers: entry[1] }; })
          .sort(function (a, b) { return String(a.tgl).localeCompare(String(b.tgl)); });
      }

      function getSelectedDaysForWA() {
        const to = waRangeTo || state.reportDate || getTodayISO();
        const from = waRangeFrom || to;
        return getAllDaysForWA().filter(function (h) {
          if (h.tgl < from || h.tgl > to) return false;
          return h.customers.length > 0 || (from === to && h.tgl === to);
        });
      }

      function calcDayTotalsWA(customers) {
        let total = 0, tunai = 0, qr = 0, itemCount = 0;
        (customers || []).forEach(function (c) {
          (c.items || []).forEach(function (it) {
            const sp = getItemSplit(it);
            total += sp.price; tunai += sp.tunai; qr += sp.qr; itemCount++;
          });
        });
        return { total: total, tunai: tunai, qr: qr, itemCount: itemCount, customerCount: (customers || []).length };
      }

      function ensureWARangePicker() {
        if (!el.waPreviewText || document.getElementById('waRangeBox')) return;
        const box = document.createElement('div');
        box.id = 'waRangeBox';
        box.className = 'mb-2 p-2 rounded-xl bg-slate-50 border border-slate-200 space-y-2';
        box.innerHTML =
          '<div class="grid grid-cols-4 gap-1">' +
            '<button type="button" data-wa-mode="1hari" class="wa-mode-btn py-1 rounded-lg text-[11px] font-bold border">1 Hari</button>' +
            '<button type="button" data-wa-mode="7hari" class="wa-mode-btn py-1 rounded-lg text-[11px] font-bold border">7 Hari</button>' +
            '<button type="button" data-wa-mode="30hari" class="wa-mode-btn py-1 rounded-lg text-[11px] font-bold border">1 Bulan</button>' +
            '<button type="button" data-wa-mode="custom" class="wa-mode-btn py-1 rounded-lg text-[11px] font-bold border">Pilih Tgl</button>' +
          '</div>' +
          '<div class="flex items-center gap-1.5 text-[11px]">' +
            '<input id="waInpFrom" type="date" class="flex-1 min-w-0 px-2 py-1 rounded-lg border border-slate-300 bg-white">' +
            '<span class="text-slate-500">s/d</span>' +
            '<input id="waInpTo" type="date" class="flex-1 min-w-0 px-2 py-1 rounded-lg border border-slate-300 bg-white">' +
          '</div>';

        const parent = el.waPreviewText.parentElement;
        if (parent) parent.insertBefore(box, el.waPreviewText);

        function refreshBtns() {
          box.querySelectorAll('.wa-mode-btn').forEach(function (b) {
            const active = b.dataset.waMode === waRangeMode;
            b.className = active
              ? 'wa-mode-btn py-1 rounded-lg text-[11px] font-bold border border-emerald-600 bg-emerald-600 text-white'
              : 'wa-mode-btn py-1 rounded-lg text-[11px] font-bold border border-slate-200 bg-white text-slate-600';
          });
          document.getElementById('waInpFrom').value = waRangeFrom;
          document.getElementById('waInpTo').value = waRangeTo;
        }

        function applyMode(mode) {
          waRangeMode = mode;
          const anchor = state.reportDate || getTodayISO();
          if (mode === '1hari') { waRangeFrom = anchor; waRangeTo = anchor; }
          else if (mode === '7hari') { waRangeFrom = shiftISODate(anchor, -6); waRangeTo = anchor; }
          else if (mode === '30hari') { waRangeFrom = shiftISODate(anchor, -29); waRangeTo = anchor; }
          refreshBtns();
          el.waPreviewText.value = buildWhatsAppReportText();
          updateWALinkHref();
        }

        box.addEventListener('click', function (e) {
          const btn = e.target.closest('.wa-mode-btn');
          if (!btn) return;
          applyMode(btn.dataset.waMode);
        });
        box.addEventListener('change', function (e) {
          if (e.target.id === 'waInpFrom' || e.target.id === 'waInpTo') {
            waRangeMode = 'custom';
            waRangeFrom = document.getElementById('waInpFrom').value || state.reportDate;
            waRangeTo = document.getElementById('waInpTo').value || waRangeFrom;
            if (waRangeFrom > waRangeTo) { const tmp = waRangeFrom; waRangeFrom = waRangeTo; waRangeTo = tmp; }
            refreshBtns();
            el.waPreviewText.value = buildWhatsAppReportText();
            updateWALinkHref();
          }
        });

        box._syncWA = function () {
          waRangeMode = '1hari';
          waRangeFrom = state.reportDate || getTodayISO();
          waRangeTo = waRangeFrom;
          refreshBtns();
        };
        box._syncWA();
      }

      function buildWhatsAppReportText() {
        const isMulti = waRangeFrom && waRangeTo && waRangeFrom !== waRangeTo;
        if (isMulti) {
          const days = getSelectedDaysForWA();
          let grandTotal = 0, grandTunai = 0, grandQR = 0, grandPlg = 0, grandBrg = 0;
          const lines = [];
          lines.push('*LAPORAN PENJUALAN PERIODE*');
          lines.push('Periode: ' + formatDateIndo(waRangeFrom) + ' s/d ' + formatDateIndo(waRangeTo));
          if (state.storeName && state.storeName.trim()) lines.push('Toko: ' + state.storeName.trim());
          lines.push('--------------------------------');
          if (days.length === 0) {
            lines.push('(Tidak ada transaksi pada periode ini)');
          } else {
            days.forEach(function (h) {
              const t = calcDayTotalsWA(h.customers);
              grandTotal += t.total; grandTunai += t.tunai; grandQR += t.qr;
              grandPlg += t.customerCount; grandBrg += t.itemCount;
              lines.push('• ' + h.tgl + ' : *' + formatRupiah(t.total) + '* (' + t.customerCount + ' plg, Tunai ' + formatRupiah(t.tunai) + ', QR ' + formatRupiah(t.qr) + ')');
            });
          }
          lines.push('--------------------------------');
          lines.push('Total Tunai : ' + formatRupiah(grandTunai));
          lines.push('Total QR (QRIS) : ' + formatRupiah(grandQR));
          lines.push('*TOTAL OMSET (' + days.length + ' hari) : ' + formatRupiah(grandTotal) + '*');
          lines.push('Total Pelanggan : ' + grandPlg + ' orang (' + grandBrg + ' barang)');
          return lines.join('\n');
        }
        const sorted = getSortedCustomers('asc');
        const totals = calculateTotals();
        const lines = [];

        lines.push('*LAPORAN HARI INI*');
        lines.push('Tanggal: ' + formatDateIndo(state.reportDate));
        if (state.storeName && state.storeName.trim()) {
          lines.push('Toko: ' + state.storeName.trim());
        }
        lines.push('--------------------------------');

        if (sorted.length === 0) {
          lines.push('(Belum ada transaksi tercatat)');
        } else {
          sorted.forEach(function (cust) {
            const custItems = cust.items || [];
            lines.push('');
            lines.push('*No. ' + cust.no + '*');
            custItems.forEach(function (item) {
              const split = getItemSplit(item);
              lines.push('• ' + labelBarang(item) + (split.mode === 'qr' ? ' *(QR)*' : '') + ' — ' + formatRupiah(split.price));
              if (split.mode === 'campur') {
                lines.push('   QR ' + formatRupiah(split.qr) + ' + Tunai ' + formatRupiah(split.tunai));
              }
            });
            if (custItems.length > 1 && localStorage.getItem('wa_subtotal') !== '0') {
              lines.push('Subtotal: *' + formatRupiah(getCustomerTotals(cust).total) + '*');
            }
          });
        }
        lines.push('');

        if (el.chkIncludeRecapWA && el.chkIncludeRecapWA.checked && sorted.length > 0) {
          const recap = calculateProductRecap();
          lines.push('--------------------------------');
          lines.push('*REKAP PRODUK HARI INI*');
          lines.push('');
          recap.forEach(function (r) {
            const tags = [];
            if (r.qrCount > 0) tags.push(r.qrCount + ' QR');
            if (r.mixedCount > 0) tags.push(r.mixedCount + ' Campur');
            const info = tags.length > 0 ? ' (' + tags.join(', ') + ')' : '';
            lines.push('- ' + r.displayName + ' ×' + r.count + info + ': ' + formatRupiah(r.totalAmount));
          });
        }

        lines.push('--------------------------------');
        lines.push('');
        lines.push('Total Tunai : ' + formatRupiah(totals.tunai));
        lines.push('Total QR (QRIS) : ' + formatRupiah(totals.qr));
        lines.push('');
        lines.push('*TOTAL KESELURUHAN : ' + formatRupiah(totals.total) + '*');
        lines.push('Jumlah Pelanggan : ' + totals.customerCount + ' orang');
        lines.push('');
        if (totals.mixedCount > 0) {
          lines.push('_Keterangan: Tulisan *(QR)* artinya pembayaran lewat QRIS. Pembayaran campur dipecah QR + Tunai._');
        } else {
          lines.push('_Keterangan: Tulisan *(QR)* artinya pembayaran lewat QRIS._');
        }

        return lines.join('\n');
      }

      function updateWALinkHref() {
        const phone = normalizePhoneForWA(el.waPhoneInput.value);
        const text = el.waPreviewText.value || '';
        const encoded = encodeURIComponent(text);
        el.waOpenLink.href = phone
          ? 'https://wa.me/' + phone + '?text=' + encoded
          : 'https://wa.me/?text=' + encoded;
      }


      function drawRoundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      }

            const WA_IMG_PER_PAGE = 9;
      const WA_IMG_FONT_SCALE = 1.32;

      function drawReportPageCanvas(chunk, pageIdx, totalPages, allTotals, recap) {
        const W = 820;
        const padX = 34;
        const innerW = W - padX * 2;
        const isLast = pageIdx === totalPages - 1;
        const fontScale = WA_IMG_FONT_SCALE;

        const fsTitle = Math.round(28 * fontScale);
        const fsSub = Math.round(16 * fontScale);
        const fsCust = Math.round(17 * fontScale);
        const fsRow = Math.round(17 * fontScale);
        const fsSmall = Math.round(14 * fontScale);
        const rowH = Math.round(36 * fontScale);
        const cardHeadH = Math.round(42 * fontScale);

        let totalH = 140;
        if (chunk.length === 0) {
          totalH += 72;
        } else {
          chunk.forEach(function (c) {
            const items = c.items || [];
            totalH += cardHeadH + items.length * rowH + (items.length > 1 ? Math.round(32 * fontScale) : 0);
            items.forEach(function (it) { if (it.payment === 'campur') totalH += Math.round(24 * fontScale); });
            totalH += 16;
          });
        }
        if (isLast && recap.length > 0) {
          totalH += Math.round(48 * fontScale) + recap.length * Math.round(31 * fontScale) + 22;
        }
        if (isLast) {
          totalH += Math.round(142 * fontScale) + 24;
        }
        totalH += 72;

        const scale = 2;
        const canvas = document.createElement('canvas');
        canvas.width = W * scale;
        canvas.height = totalH * scale;
        const ctx = canvas.getContext('2d');
        ctx.scale(scale, scale);

        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, W, totalH);

        // Header Hijau Gelap
        ctx.fillStyle = '#065f46';
        ctx.fillRect(0, 0, W, 118);

        ctx.fillStyle = '#a7f3d0';
        ctx.font = '700 ' + Math.round(14 * Math.min(fontScale, 1.15)) + 'px system-ui, -apple-system, sans-serif';
        ctx.fillText('LAPORAN TRANSAKSI HARIAN', padX, 34);

        if (totalPages > 1) {
          const pLabel = 'Halaman ' + (pageIdx + 1) + ' / ' + totalPages;
          ctx.font = '800 15px system-ui, -apple-system, sans-serif';
          const pw = ctx.measureText(pLabel).width + 26;
          drawRoundRect(ctx, W - padX - pw, 18, pw, 32, 16);
          ctx.fillStyle = '#047857';
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(pLabel, W - padX - pw / 2, 40);
          ctx.textAlign = 'left';
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 ' + fsTitle + 'px system-ui, -apple-system, sans-serif';
        const storeTitle = (state.storeName && state.storeName.trim()) ? state.storeName.trim() : 'Catatan Penjualan';
        ctx.fillText(storeTitle, padX, 72);

        ctx.fillStyle = '#d1fae5';
        ctx.font = '600 ' + fsSub + 'px system-ui, -apple-system, sans-serif';
        ctx.fillText(formatDateIndo(state.reportDate) + '  •  ' + allTotals.customerCount + ' Pelanggan  •  ' + allTotals.itemCount + ' Barang', padX, 100);

        let y = 138;
        if (chunk.length === 0) {
          ctx.fillStyle = '#64748b';
          ctx.font = '600 ' + fsRow + 'px system-ui, -apple-system, sans-serif';
          ctx.fillText('Belum ada transaksi tercatat hari ini.', padX, y + 32);
          y += 72;
        } else {
          chunk.forEach(function (cust) {
            const items = cust.items || [];
            let cardH = cardHeadH + items.length * rowH + (items.length > 1 ? Math.round(32 * fontScale) : 0);
            items.forEach(function (it) { if (it.payment === 'campur') cardH += Math.round(24 * fontScale); });

            drawRoundRect(ctx, padX, y, innerW, cardH, 14);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            ctx.fillStyle = '#ecfdf5';
            drawRoundRect(ctx, padX + 1, y + 1, innerW - 2, cardHeadH - 4, 13);
            ctx.fill();
            ctx.fillRect(padX + 1, y + cardHeadH - 16, innerW - 2, 13);

            ctx.fillStyle = '#065f46';
            ctx.font = '800 ' + fsCust + 'px system-ui, -apple-system, sans-serif';
            ctx.fillText('No. ' + cust.no, padX + 16, y + Math.round(cardHeadH * 0.63));

            let iy = y + cardHeadH;
            items.forEach(function (item) {
              const split = getItemSplit(item);
              let label = labelBarang(item);
              if (split.mode === 'qr') label += ' (QR)';
              if (split.mode === 'campur') label += ' (Campur)';

              ctx.fillStyle = '#0f172a';
              ctx.font = '600 ' + fsRow + 'px system-ui, -apple-system, sans-serif';
              const maxW = innerW - Math.round(190 * fontScale);
              while (ctx.measureText(label).width > maxW && label.length > 4) {
                label = label.slice(0, -2) + '…';
              }
              ctx.fillText('• ' + label, padX + 16, iy + Math.round(rowH * 0.66));

              ctx.textAlign = 'right';
              ctx.fillStyle = split.mode === 'qr' ? '#4338ca' : (split.mode === 'campur' ? '#6d28d9' : '#0f172a');
              ctx.font = '800 ' + fsRow + 'px system-ui, -apple-system, sans-serif';
              ctx.fillText(formatRupiah(split.price), padX + innerW - 16, iy + Math.round(rowH * 0.66));
              ctx.textAlign = 'left';
              iy += rowH;

              if (split.mode === 'campur') {
                ctx.fillStyle = '#475569';
                ctx.font = '600 ' + fsSmall + 'px system-ui, -apple-system, sans-serif';
                ctx.fillText('   QR ' + formatRupiah(split.qr) + ' + Tunai ' + formatRupiah(split.tunai), padX + 16, iy + 14);
                iy += Math.round(24 * fontScale);
              }
            });

            if (items.length > 1) {
              ctx.strokeStyle = '#e2e8f0';
              ctx.beginPath();
              ctx.moveTo(padX + 16, iy + 2);
              ctx.lineTo(padX + innerW - 16, iy + 2);
              ctx.stroke();

              ctx.textAlign = 'right';
              ctx.fillStyle = '#065f46';
              ctx.font = '800 ' + fsSmall + 'px system-ui, -apple-system, sans-serif';
              ctx.fillText('Subtotal: ' + formatRupiah(getCustomerTotals(cust).total), padX + innerW - 16, iy + Math.round(22 * fontScale));
              ctx.textAlign = 'left';
            }

            y += cardH + 14;
          });
        }

        if (isLast && recap.length > 0) {
          y += 4;
          const rh = Math.round(44 * fontScale) + recap.length * Math.round(31 * fontScale);
          drawRoundRect(ctx, padX, y, innerW, rh, 14);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.font = '800 ' + fsCust + 'px system-ui, -apple-system, sans-serif';
          ctx.fillText('REKAP PRODUK HARI INI', padX + 16, y + Math.round(29 * fontScale));

          let ry = y + Math.round(44 * fontScale);
          recap.forEach(function (r) {
            const tags = [];
            if (r.qrCount > 0) tags.push(r.qrCount + ' QR');
            if (r.mixedCount > 0) tags.push(r.mixedCount + ' Campur');
            const info = tags.length > 0 ? ' (' + tags.join(', ') + ')' : '';

            ctx.fillStyle = '#334155';
            ctx.font = '600 ' + fsSmall + 'px system-ui, -apple-system, sans-serif';
            ctx.fillText(r.displayName + '  ×' + r.count + info, padX + 16, ry + Math.round(20 * fontScale));

            ctx.textAlign = 'right';
            ctx.fillStyle = '#0f172a';
            ctx.font = '700 ' + fsSmall + 'px system-ui, -apple-system, sans-serif';
            ctx.fillText(formatRupiah(r.totalAmount), padX + innerW - 16, ry + Math.round(20 * fontScale));
            ctx.textAlign = 'left';
            ry += Math.round(31 * fontScale);
          });
          y += rh + 18;
        }

        if (isLast) {
          const boxH = Math.round(138 * fontScale);
          drawRoundRect(ctx, padX, y, innerW, boxH, 16);
          ctx.fillStyle = '#ecfdf5';
          ctx.fill();
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.font = '700 ' + fsRow + 'px system-ui, -apple-system, sans-serif';
          ctx.fillStyle = '#065f46';
          ctx.fillText('Total Tunai', padX + 22, y + Math.round(36 * fontScale));
          ctx.textAlign = 'right';
          ctx.fillText(formatRupiah(allTotals.tunai), padX + innerW - 22, y + Math.round(36 * fontScale));
          ctx.textAlign = 'left';

          ctx.fillStyle = '#3730a3';
          ctx.fillText('Total QR (QRIS)', padX + 22, y + Math.round(68 * fontScale));
          ctx.textAlign = 'right';
          ctx.fillText(formatRupiah(allTotals.qr), padX + innerW - 22, y + Math.round(68 * fontScale));
          ctx.textAlign = 'left';

          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(padX + 22, y + Math.round(84 * fontScale));
          ctx.lineTo(padX + innerW - 22, y + Math.round(84 * fontScale));
          ctx.stroke();

          ctx.fillStyle = '#064e3b';
          ctx.font = '900 ' + Math.round(21 * fontScale) + 'px system-ui, -apple-system, sans-serif';
          ctx.fillText('TOTAL KESELURUHAN', padX + 22, y + Math.round(118 * fontScale));
          ctx.textAlign = 'right';
          ctx.fillText(formatRupiah(allTotals.total), padX + innerW - 22, y + Math.round(118 * fontScale));
          ctx.textAlign = 'left';
          y += boxH + 22;
        }

        // Watermark centang hijau gelap + https://amat-bajualan.vercel.app/
        const markText = 'https://amat-bajualan.vercel.app/';
        ctx.font = '700 15px system-ui, -apple-system, sans-serif';
        const tw = ctx.measureText(markText).width;
        const iconSize = 20;
        const mx = (W - (iconSize + 9 + tw)) / 2;

        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.arc(mx + iconSize / 2, y + 14, iconSize / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(mx + 5.5, y + 14);
        ctx.lineTo(mx + 9.2, y + 18);
        ctx.lineTo(mx + 14.5, y + 10);
        ctx.stroke();

        ctx.fillStyle = '#065f46';
        ctx.fillText(markText, mx + iconSize + 9, y + 19);

        return canvas;
      }

      async function generateReportImageFiles() {
        const isMulti = waRangeFrom && waRangeTo && waRangeFrom !== waRangeTo;
        if (isMulti) {
          const days = getSelectedDaysForWA();
          let grandTotal = 0, grandTunai = 0, grandQR = 0, grandPlg = 0, grandBrg = 0;
          const summaryRows = days.map(function (h) {
            const t = calcDayTotalsWA(h.customers);
            grandTotal += t.total; grandTunai += t.tunai; grandQR += t.qr;
            grandPlg += t.customerCount; grandBrg += t.itemCount;
            return { no: h.tgl, items: [{ name: t.customerCount + ' plg • Tunai ' + formatRupiah(t.tunai) + ' • QR ' + formatRupiah(t.qr), price: t.total, payment: 'tunai', qrAmount: 0 }] };
          });
          const allTotals = { total: grandTotal, tunai: grandTunai, qr: grandQR, customerCount: grandPlg, itemCount: grandBrg };
          const dateTag = waRangeFrom + '_sd_' + waRangeTo;
          const canvas = drawReportPageCanvas(summaryRows, 0, 1, allTotals, []);
          const blob = await new Promise(function (resolve) { canvas.toBlob(function (b) { resolve(b); }, 'image/png'); });
          return blob ? [new File([blob], 'laporan-' + dateTag + '.png', { type: 'image/png' })] : [];
        }
        const sorted = getSortedCustomers('asc');
        const allTotals = calculateTotals();
        const includeRecap = el.chkIncludeRecapWA && el.chkIncludeRecapWA.checked && sorted.length > 0;
        const recap = includeRecap ? calculateProductRecap() : [];

        const chunks = [];
        if (sorted.length === 0) {
          chunks.push([]);
        } else {
          for (let i = 0; i < sorted.length; i += WA_IMG_PER_PAGE) {
            chunks.push(sorted.slice(i, i + WA_IMG_PER_PAGE));
          }
        }

        const files = [];
        const dateTag = state.reportDate || getTodayISO();
        for (let idx = 0; idx < chunks.length; idx++) {
          const canvas = drawReportPageCanvas(chunks[idx], idx, chunks.length, allTotals, recap);
          const blob = await new Promise(function (resolve) {
            canvas.toBlob(function (b) { resolve(b); }, 'image/png');
          });
          if (blob) {
            const name = chunks.length > 1
              ? 'laporan-' + dateTag + '-hal-' + (idx + 1) + '-dari-' + chunks.length + '.png'
              : 'laporan-' + dateTag + '.png';
            files.push(new File([blob], name, { type: 'image/png' }));
          }
        }
        return files;
      }

      async function shareOrDownloadReportImage() {
        try {
          showToast('Membuat gambar laporan...', 'info');
          const files = await generateReportImageFiles();
          if (files.length === 0) {
            showToast('Gagal membuat gambar laporan.', 'error');
            return;
          }

          // Kirim SEMUA gambar sekaligus dalam satu kali share ke WhatsApp
          if (navigator.canShare && navigator.canShare({ files: files })) {
            await navigator.share({
              files: files,
              title: 'Laporan Transaksi ' + formatDateIndo(state.reportDate)
            });
            showToast(files.length + ' foto siap dikirim sekaligus!', 'success');
            return;
          }

          // Fallback: unduh otomatis semua file PNG berurutan
          files.forEach(function (file, i) {
            setTimeout(function () {
              const url = URL.createObjectURL(file);
              const a = document.createElement('a');
              a.href = url;
              a.download = file.name;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
            }, i * 350);
          });
          showToast(files.length + ' gambar laporan berhasil diunduh!', 'success');
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          showToast('Gagal membuat/membagikan gambar laporan.', 'error');
        }
      }

      function ensureWAImageButton() {
        if (!el.btnCopyWA || document.getElementById('btnDownloadWAImg')) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'btnDownloadWAImg';
        btn.className = 'w-full mt-2 py-2.5 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold transition active:scale-95 flex items-center justify-center gap-1.5 shadow-sm';
        btn.textContent = 'Kirim Semua Foto Laporan ke Bos (PNG)';
        btn.addEventListener('click', shareOrDownloadReportImage);
        const parent = el.btnCopyWA.parentElement;
        if (parent && parent.parentElement) {
          parent.parentElement.insertBefore(btn, parent.nextSibling);
        }
      }

      function openWAModal() {
        ensureWAImageButton();
        ensureWARangePicker();
        const rBox = document.getElementById('waRangeBox');
        if (rBox && rBox._syncWA) rBox._syncWA();
        const heldNos = getAllHeldNumbers();
        if (heldNos.length > 0) {
          el.waHeldWarning.textContent = 'Perhatian: Masih ada pelanggan berstatus Tunda / Masih Nambah (' + heldNos.map(function (n) { return 'No. ' + n; }).join(', ') + '). Pastikan semua belanjaannya sudah selesai dicatat sebelum dikirim ke bos.';
          el.waHeldWarning.classList.remove('hidden');
        } else {
          el.waHeldWarning.classList.add('hidden');
          el.waHeldWarning.textContent = '';
        }

        el.waPhoneInput.value = state.bossPhone || '';
        el.waPreviewText.value = buildWhatsAppReportText();
        updateWALinkHref();
        el.waModal.classList.remove('hidden');
      }

      function closeWAModal() {
        const newPhone = el.waPhoneInput.value.trim();
        if (newPhone !== state.bossPhone) {
          state.bossPhone = newPhone;
          persistSettings();
        }
        el.waModal.classList.add('hidden');
      }

      /* ---------------------------------------------------------------
         9. AKSI TRANSAKSI, TUNDA PELANGGAN & KATALOG PRODUK
      ---------------------------------------------------------------- */
      function showFormError(msg) {
        el.formError.textContent = msg;
        el.formError.classList.remove('hidden');
      }

      function clearFormError() {
        el.formError.textContent = '';
        el.formError.classList.add('hidden');
      }

      function addEntry(advanceToNextCustomer) {
        clearFormError();
        const noVal = parseInt(el.inputNo.value, 10);
        const productVal = el.inputProduk.value.trim();
        const priceVal = parseSmartPrice(el.inputHarga.value);

        if (isNaN(noVal) || noVal < 1) {
          showFormError('Nomor urutan pelanggan harus diisi minimal 1.');
          el.inputNo.focus();
          return;
        }
        if (!productVal) {
          showFormError('Nama produk belum diisi.');
          el.inputProduk.focus();
          return;
        }
        if (priceVal <= 0) {
          showFormError('Harga barang harus lebih dari Rp 0.');
          el.inputHarga.focus();
          return;
        }

        let qrAmount = 0;
        if (state.selectedPayment === 'qr') {
          qrAmount = priceVal;
        } else if (state.selectedPayment === 'campur') {
          qrAmount = parseSmartPrice(el.inputMixQR.value);
          const tunaiVal = Math.max(0, priceVal - qrAmount);
          if (qrAmount <= 0 || qrAmount >= priceVal || tunaiVal <= 0) {
            showFormError('Untuk bayar Campur, isi nominal QR lebih dari Rp 0 dan kurang dari ' + formatRupiah(priceVal) + ' (atau pilih Tunai/QR saja).');
            el.inputMixQR.focus();
            return;
          }
        }

        let targetCustomer = state.customers.find(function (c) { return c.no === noVal; });
        if (!targetCustomer) {
          targetCustomer = {
            id: createId('cust'),
            no: noVal,
            items: [],
            hold: false
          };
          state.customers.push(targetCustomer);
        }

        const wasHeld = Boolean(targetCustomer.hold);
        targetCustomer.items.push({
          id: (idTerakhir = createId('item')),
          name: productVal,
          price: priceVal, ...jumlahBarang(priceVal),
          payment: state.selectedPayment,
          qrAmount: qrAmount
        });

        state.pendingDrafts = state.pendingDrafts.filter(function (d) { return d.no !== noVal; });
        persistPendingDrafts();

        if (advanceToNextCustomer) {
          targetCustomer.hold = false;
        }
        persistCustomers();

        const autoSave = el.chkAutoSaveProduct ? el.chkAutoSaveProduct.checked : true;
        const isBrandNewProduct = autoSave ? upsertSavedProduct(productVal, jumlahBarang(priceVal).unit, true) : false;

        el.inputProduk.value = '';
        el.btnClearProduk.classList.add('hidden');
        el.inputHarga.value = '';
        el.inputMixQR.value = '';
        el.inputMixTunai.value = '';
        state.mixLastEdited = 'qr';
        resetQty();
        hideProductSuggestions();

        if (advanceToNextCustomer) {
          el.inputCashReceived.value = '';
          el.inputNo.value = getNextNo();
          state.selectedPayment = 'tunai';
          const statusNote = wasHeld ? ' (selesai nambah)' : '';
          showToast(
            isBrandNewProduct
              ? 'Tersimpan di No. ' + noVal + statusNote + ' & produk baru disimpan!'
              : 'Tersimpan di No. ' + noVal + statusNote + ' (' + productVal + ' - ' + formatRupiah(priceVal) + ')',
            'success'
          );
        } else {
          el.inputNo.value = noVal;
          showToast(
            isBrandNewProduct
              ? 'Ditambahkan ke No. ' + noVal + ' & produk disimpan!'
              : 'Ditambahkan ke No. ' + noVal + ' (' + formatRupiah(priceVal) + '). Isi barang berikutnya.',
            'info'
          );
        }

        renderAll();
        el.inputProduk.focus();
      }

      function saveDraftForNo(noVal, name, price, payment, qrAmount) {
        const cleanPay = (payment === 'qr' || payment === 'campur') ? payment : 'tunai';
        state.pendingDrafts = state.pendingDrafts.filter(function (d) { return d.no !== noVal; });
        state.pendingDrafts.push({
          no: noVal,
          name: String(name || '').trim(),
          price: Math.max(0, Number(price) || 0),
          payment: cleanPay,
          qrAmount: Math.max(0, Number(qrAmount) || 0)
        });
        persistPendingDrafts();
      }

      function holdAndSwitchToNew() {
        clearFormError();
        const noVal = parseInt(el.inputNo.value, 10) || getNextNo();
        const productVal = el.inputProduk.value.trim();
        const priceVal = parseSmartPrice(el.inputHarga.value);
        const qrInputVal = parseSmartPrice(el.inputMixQR.value);
        const isCampurInvalid = state.selectedPayment === 'campur' && (qrInputVal <= 0 || qrInputVal >= priceVal);

        let targetCustomer = state.customers.find(function (c) { return c.no === noVal; });

        if (productVal && priceVal > 0 && !isCampurInvalid) {
          if (!targetCustomer) {
            targetCustomer = { id: createId('cust'), no: noVal, items: [], hold: true };
            state.customers.push(targetCustomer);
          } else {
            targetCustomer.hold = true;
          }
          targetCustomer.items.push({
            id: (idTerakhir = createId('item')),
            name: productVal,
            price: priceVal, ...jumlahBarang(priceVal),
            payment: state.selectedPayment,
            qrAmount: state.selectedPayment === 'qr' ? priceVal : (state.selectedPayment === 'campur' ? qrInputVal : 0)
          });
          state.pendingDrafts = state.pendingDrafts.filter(function (d) { return d.no !== noVal; });
          persistPendingDrafts();
          persistCustomers();

          const autoSave = el.chkAutoSaveProduct ? el.chkAutoSaveProduct.checked : true;
          if (autoSave) upsertSavedProduct(productVal, jumlahBarang(priceVal).unit, true);

          const nextNo = getNextNo();
          el.inputProduk.value = '';
          el.btnClearProduk.classList.add('hidden');
          el.inputHarga.value = '';
          el.inputMixQR.value = '';
          el.inputMixTunai.value = '';
          el.inputCashReceived.value = '';
          state.mixLastEdited = 'qr';
          resetQty();
          hideProductSuggestions();
          state.selectedPayment = 'tunai';
          el.inputNo.value = nextNo;
          renderAll();
          showToast('No. ' + noVal + ' ditunda (barang disimpan). Silakan layani No. ' + nextNo + '.', 'info');
          el.inputProduk.focus();
          return;
        }

        if (productVal && (priceVal <= 0 || isCampurInvalid)) {
          saveDraftForNo(noVal, productVal, priceVal, state.selectedPayment, qrInputVal);
          if (targetCustomer) {
            targetCustomer.hold = true;
            persistCustomers();
          }
          const nextNo = getNextNo();
          el.inputProduk.value = '';
          el.btnClearProduk.classList.add('hidden');
          el.inputHarga.value = '';
          el.inputMixQR.value = '';
          el.inputMixTunai.value = '';
          el.inputCashReceived.value = '';
          state.mixLastEdited = 'qr';
          resetQty();
          hideProductSuggestions();
          state.selectedPayment = 'tunai';
          el.inputNo.value = nextNo;
          renderAll();
          showToast('No. ' + noVal + ' ditunda (draf "' + productVal + '" diamankan). Lanjut No. ' + nextNo + '.', 'info');
          el.inputProduk.focus();
          return;
        }

        if (targetCustomer) {
          targetCustomer.hold = true;
          persistCustomers();
          const nextNo = getNextNo();
          el.inputNo.value = nextNo;
          el.inputCashReceived.value = '';
          state.selectedPayment = 'tunai';
          el.inputMixQR.value = '';
          el.inputMixTunai.value = '';
          resetQty();
          renderAll();
          showToast('No. ' + noVal + ' ditandai Tunda. Silakan layani pelanggan No. ' + nextNo + '.', 'info');
          el.inputProduk.focus();
          return;
        }

        showToast('Belum ada belanjaan di No. ' + noVal + ' untuk ditunda.', 'info');
        el.inputProduk.focus();
      }

      function resumeHeldCustomer(targetNo) {
        clearFormError();
        const currentNo = parseInt(el.inputNo.value, 10);
        const currentProduct = el.inputProduk.value.trim();
        const currentPrice = parseSmartPrice(el.inputHarga.value);
        const currentMixQR = parseSmartPrice(el.inputMixQR.value);
        let parkedNote = '';

        if (!isNaN(currentNo) && currentNo !== targetNo && currentProduct) {
          saveDraftForNo(currentNo, currentProduct, currentPrice, state.selectedPayment, currentMixQR);
          const currentCust = state.customers.find(function (c) { return c.no === currentNo; });
          if (currentCust) {
            currentCust.hold = true;
            persistCustomers();
          }
          parkedNote = ' Draf No. ' + currentNo + ' ikut diamankan.';
        }

        el.inputNo.value = targetNo;
        const draftIdx = state.pendingDrafts.findIndex(function (d) { return d.no === targetNo; });
        if (draftIdx !== -1) {
          const draft = state.pendingDrafts[draftIdx];
          el.inputProduk.value = draft.name || '';
          setSmartPriceInput(el.inputHarga, draft.price);
          captureQtyBaseFromHarga();
          state.selectedPayment = (draft.payment === 'qr' || draft.payment === 'campur') ? draft.payment : 'tunai';
          setSmartPriceInput(el.inputMixQR, draft.qrAmount);
          if (draft.payment === 'campur' && draft.price > 0 && draft.qrAmount > 0) {
            setSmartPriceInput(el.inputMixTunai, Math.max(0, draft.price - draft.qrAmount));
          } else {
            el.inputMixTunai.value = '';
          }
          state.mixLastEdited = 'qr';
          state.pendingDrafts.splice(draftIdx, 1);
          persistPendingDrafts();
        } else {
          el.inputProduk.value = '';
          el.inputHarga.value = '';
          el.inputMixQR.value = '';
          el.inputMixTunai.value = '';
          resetQty();
        }

        el.btnClearProduk.classList.toggle('hidden', !el.inputProduk.value);
        hideProductSuggestions();
        renderAll();
        try {
          el.entryForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (err) {
          // Abaikan
        }
        setTimeout(function () {
          if (el.inputProduk.value.trim() && !el.inputHarga.value.trim()) {
            el.inputHarga.focus();
          } else {
            el.inputProduk.focus();
          }
        }, 200);
        showToast('Melanjutkan pelanggan No. ' + targetNo + '.' + parkedNote, 'info');
      }

      function toggleCustomerHold(custId) {
        const cust = state.customers.find(function (c) { return c.id === custId; });
        if (!cust) return;
        cust.hold = !cust.hold;
        persistCustomers();
        renderAll();
        showToast(
          cust.hold
            ? 'No. ' + cust.no + ' ditandai Tunda (Masih Nambah).'
            : 'No. ' + cust.no + ' selesai dilayani (data belanja tetap tersimpan).',
          cust.hold ? 'info' : 'success'
        );
      }

      function finishHeldItem(no) {
        const cust = state.customers.find(function (c) { return c.no === no; });
        const draft = state.pendingDrafts.find(function (d) { return d.no === no; });

        if (cust) {
          if (draft) {
            openConfirm(
              'Selesaikan No. ' + no + '?',
              'Status Tunda pada No. ' + no + ' akan diakhiri dan draf "' + draft.name + '" yang belum disimpan akan dibuang. Belanjaan yang sudah tercatat tetap aman.',
              function () {
                cust.hold = false;
                state.pendingDrafts = state.pendingDrafts.filter(function (d) { return d.no !== no; });
                persistCustomers();
                persistPendingDrafts();
                renderAll();
                showToast('No. ' + no + ' selesai dilayani.');
              },
              'Selesai',
              'primary'
            );
            return;
          }
          cust.hold = false;
          persistCustomers();
          renderAll();
          showToast('No. ' + no + ' selesai dilayani.');
          return;
        }

        if (draft) {
          openConfirm(
            'Buang Draf No. ' + no + '?',
            'Draf "' + draft.name + '" belum masuk ke daftar transaksi. Yakin ingin menghapus draf sementara ini?',
            function () {
              state.pendingDrafts = state.pendingDrafts.filter(function (d) { return d.no !== no; });
              persistPendingDrafts();
              el.inputNo.value = getNextNo();
              renderAll();
              showToast('Draf No. ' + no + ' dibuang.', 'info');
            },
            'Buang Draf'
          );
        }
      }

      function toggleItemQR(custId, itemId) {
        const cust = state.customers.find(function (c) { return c.id === custId; });
        if (!cust) return;
        const item = cust.items.find(function (i) { return i.id === itemId; });
        if (!item) return;
        if (item.payment === 'qr' || item.payment === 'campur') {
          item.payment = 'tunai';
          item.qrAmount = 0;
        } else {
          item.payment = 'qr';
          item.qrAmount = Number(item.price) || 0;
        }
        persistCustomers();
        renderAll();
        showToast(
          item.payment === 'qr'
            ? item.name + ' ditandai QR (QRIS).'
            : item.name + ' diubah ke Tunai.',
          'info'
        );
      }

      function toggleCustomerAllQR(custId) {
        const cust = state.customers.find(function (c) { return c.id === custId; });
        if (!cust) return;
        const allQR = cust.items.every(function (i) { return i.payment === 'qr'; });
        const nextPayment = allQR ? 'tunai' : 'qr';
        cust.items.forEach(function (i) {
          i.payment = nextPayment;
          i.qrAmount = nextPayment === 'qr' ? (Number(i.price) || 0) : 0;
        });
        persistCustomers();
        renderAll();
        showToast(
          nextPayment === 'qr'
            ? 'Semua barang No. ' + cust.no + ' ditandai QR (QRIS).'
            : 'Semua barang No. ' + cust.no + ' diubah ke Tunai.',
          'info'
        );
      }

      function deleteItem(custId, itemId) {
        const cust = state.customers.find(function (c) { return c.id === custId; });
        if (!cust) return;
        const item = cust.items.find(function (i) { return i.id === itemId; });
        if (!item) return;

        openConfirm(
          'Hapus Barang?',
          'Hapus "' + item.name + '" (' + formatRupiah(item.price) + ') dari Pelanggan No. ' + cust.no + '?',
          function () {
            cust.items = cust.items.filter(function (i) { return i.id !== itemId; });
            if (cust.items.length === 0) {
              state.customers = state.customers.filter(function (c) { return c.id !== custId; });
            }
            persistCustomers();
            renderAll();
            showToast('Barang dihapus.', 'info');
          },
          'Hapus'
        );
      }

      function openEditModal(custId, itemId) {
        const cust = state.customers.find(function (c) { return c.id === custId; });
        if (!cust) return;
        const item = cust.items.find(function (i) { return i.id === itemId; });
        if (!item) return;

        const split = getItemSplit(item);
        state.editContext = {
          custId: custId,
          itemId: itemId,
          payment: split.mode,
          qrAmount: split.qr,
          mixLastEdited: 'qr'
        };
        el.editNoLabel.textContent = 'Pelanggan No. ' + cust.no;
        el.editProduk.value = item.name;
        setSmartPriceInput(el.editHarga, split.price);
        setSmartPriceInput(el.editMixQR, split.mode === 'campur' ? split.qr : 0);
        setSmartPriceInput(el.editMixTunai, split.mode === 'campur' ? split.tunai : 0);
        el.editFormError.classList.add('hidden');
        updateAutoThousandUI();
        updateEditPaymentToggleUI();
        el.editModal.classList.remove('hidden');
        setTimeout(function () {
          if (split.mode === 'campur') el.editMixQR.focus();
          else el.editProduk.focus();
        }, 80);
      }

      function closeEditModal() {
        state.editContext = null;
        el.editModal.classList.add('hidden');
      }

      function openProductsModal() {
        resetProductForm();
        el.catalogSearchInput.value = '';
        state.catalogSearchQuery = '';
        renderCatalogList();
        updateAutoThousandUI();
        el.productsModal.classList.remove('hidden');
      }

      function closeProductsModal() {
        resetProductForm();
        el.productsModal.classList.add('hidden');
      }

      function resetProductForm() {
        state.editingProductId = null;
        el.productFormTitle.textContent = 'Tambah Produk Baru';
        el.btnSaveProduct.textContent = 'Simpan Produk';
        el.btnCancelEditProduct.classList.add('hidden');
        el.prodNameInput.value = '';
        el.prodPriceInput.value = '';
        el.prodPricePreview.classList.add('hidden');
        el.prodFormError.classList.add('hidden');
      }

      function openSettingsModal() {
        el.settingStoreName.value = state.storeName || '';
        el.settingDate.value = state.reportDate || getTodayISO();
        el.settingBossPhone.value = state.bossPhone || '';
        el.settingsModal.classList.remove('hidden');
      }

      function closeSettingsModal() {
        el.settingsModal.classList.add('hidden');
      }

      function clearAllForNewDay() {
        openConfirm(
          'Mulai Catatan Hari Baru?',
          'Semua transaksi yang sedang tampil akan dikosongkan dan nomor urutan kembali ke 1. Daftar produk tersimpan TIDAK akan terhapus.',
          function () {
            if (state.customers.length) {
              try {
                const arsip = JSON.parse(localStorage.getItem('arsip')) || [];
                arsip.unshift({ tgl: state.reportDate, customers: state.customers });
                localStorage.setItem('arsip', JSON.stringify(arsip.slice(0, 60)));
              } catch (e) { showToast('Arsip gagal disimpan, catatan tidak dikosongkan.', 'error'); return; }
            }
            state.customers = [];
            state.pendingDrafts = [];
            state.reportDate = getTodayISO();
            state.filter = 'all';
            state.searchQuery = '';
            persistCustomers();
            persistPendingDrafts();
            persistSettings();
            el.searchInput.value = '';
            el.inputCashReceived.value = '';
            el.inputNo.value = 1;
            resetQty();
            renderAll();
            showToast('Catatan baru siap dipakai! Daftar produk tetap tersimpan.', 'success');
            el.inputProduk.focus();
          },
          'Kosongkan & Mulai Baru'
        );
      }

      function renumberCustomers() {
        if (state.customers.length === 0) {
          showToast('Belum ada data untuk diurutkan.', 'info');
          return;
        }
        const sorted = getSortedCustomers('asc');
        const noMap = new Map();
        sorted.forEach(function (cust, idx) {
          noMap.set(cust.no, idx + 1);
          cust.no = idx + 1;
        });
        let nextDraftNo = sorted.length + 1;
        state.pendingDrafts.forEach(function (draft) {
          if (noMap.has(draft.no)) {
            draft.no = noMap.get(draft.no);
          } else {
            draft.no = nextDraftNo++;
          }
        });
        state.customers = sorted;
        persistCustomers();
        persistPendingDrafts();
        el.inputNo.value = getNextNo();
        renderAll();
        showToast('Nomor urutan pelanggan dirapikan (1 sampai ' + sorted.length + ').');
      }

      // Selalu menggunakan setSmartPriceInput sehingga harga produk Rp 10.000
      // TIDAK PERNAH berubah menjadi Rp 10.000.000 saat mode Auto .000 aktif!
      function fillEntryFromProduct(name, price) {
        el.inputProduk.value = name || '';
        el.btnClearProduk.classList.toggle('hidden', !el.inputProduk.value);
        setSmartPriceInput(el.inputHarga, price);
        captureQtyBaseFromHarga();
        hideProductSuggestions();
        renderQuickProductChips();
        updateHargaPreviewAndWarning();
        if (state.selectedPayment === 'campur') {
          syncMixInputs(parseSmartPrice(el.inputHarga.value), el.inputMixQR, el.inputMixTunai, el.mixHelperText, 'total');
        }
        renderChangeCalcInForm();
        if (hargaBerubah(name)) {
          el.inputHarga.value = '';
          resetQty();
          updateHargaPreviewAndWarning();
        }
        if (!el.inputHarga.value) el.inputHarga.focus();
      }

      function daftarBerubah() {
        try { return JSON.parse(localStorage.getItem('harga_berubah')) || []; } catch (e) { return []; }
      }
      function hargaBerubah(name) { return daftarBerubah().indexOf(normalizeProductKey(name || '')) !== -1; }
      document.addEventListener('click', function (e) {
        const b = e.target.closest('[data-var]');
        if (!b) return;
        const key = normalizeProductKey(b.dataset.var);
        const list = daftarBerubah();
        const i = list.indexOf(key);
        if (i === -1) list.push(key); else list.splice(i, 1);
        localStorage.setItem('harga_berubah', JSON.stringify(list));
        b.textContent = i === -1 ? 'Harga berubah' : 'Harga tetap';
      });

      // Batalkan barang yang terakhir disimpan (tetap minta konfirmasi)
      let idTerakhir = null;
      document.addEventListener('click', function (e) {
        if (!e.target.closest('#btnUndo')) return;
        const cust = state.customers.find(function (c) { return c.items.some(function (i) { return i.id === idTerakhir; }); });
        if (!cust) { showToast('Belum ada simpanan baru yang bisa dibatalkan.', 'info'); return; }
        deleteItem(cust.id, idTerakhir);
      });

      /* ---------------------------------------------------------------
         9B. JUMLAH BELI (QTY) — mengalikan harga satuan secara otomatis
      ---------------------------------------------------------------- */
      function captureQtyBaseFromHarga() {
        state.qty = 1;
        state.qtyUnitPrice = parseSmartPrice(el.inputHarga.value);
        updateQtyUI();
      }

      function resetQty() {
        state.qty = 1;
        state.qtyUnitPrice = 0;
        updateQtyUI();
      }

      function updateQtyUI() {
        if (!el.qtyValueBox) return;
        el.qtyValueBox.textContent = String(state.qty);

        const chips = el.qtyQuickChips ? el.qtyQuickChips.querySelectorAll('[data-qty]') : [];
        chips.forEach(function (chip) {
          const isActive = parseInt(chip.dataset.qty, 10) === state.qty;
          chip.classList.toggle('bg-violet-600', isActive);
          chip.classList.toggle('text-white', isActive);
          chip.classList.toggle('border-violet-600', isActive);
          chip.classList.toggle('bg-white', !isActive);
          chip.classList.toggle('text-violet-800', !isActive);
        });

        if (state.qty > 1 && state.qtyUnitPrice > 0) {
          el.qtySubtotalText.innerHTML = formatRupiah(state.qtyUnitPrice) + ' &times; ' + state.qty + ' = ' + formatRupiah(state.qtyUnitPrice * state.qty);
          el.qtySubtotalText.classList.remove('hidden');
        } else {
          el.qtySubtotalText.classList.add('hidden');
        }
      }

      function setQty(newQty) {
        const q = Math.max(1, Math.min(999, Math.round(Number(newQty) || 1)));
        if (state.qtyUnitPrice <= 0) {
          state.qtyUnitPrice = parseSmartPrice(el.inputHarga.value);
        }
        if (q > 1 && state.qtyUnitPrice <= 0) {
          showToast('Isi harga satuan dulu sebelum memilih jumlah (×' + q + ').', 'info');
          el.inputHarga.focus();
          return;
        }
        state.qty = q;
        const total = state.qtyUnitPrice * q;
        setSmartPriceInput(el.inputHarga, total);
        updateQtyUI();
        updateHargaPreviewAndWarning();
        if (state.selectedPayment === 'campur') {
          syncMixInputs(total, el.inputMixQR, el.inputMixTunai, el.mixHelperText, 'total');
        }
        renderChangeCalcInForm();
      }

      /* ---------------------------------------------------------------
         9C. KEYPAD RUPIAH KUSTOM (PENGGANTI KEYBOARD BAWAAN HP)
      ---------------------------------------------------------------- */
      const KEYPAD_LABELS = {
        inputHarga: 'Harga barang (per satuan)',
        inputMixQR: 'Nominal dibayar QR',
        inputMixTunai: 'Nominal dibayar Tunai',
        inputCashReceived: 'Uang diterima pembeli',
        changeModalCashInput: 'Uang diterima pembeli',
        prodPriceInput: 'Harga produk',
        editHarga: 'Harga barang',
        editMixQR: 'Nominal dibayar QR',
        editMixTunai: 'Nominal dibayar Tunai'
      };

      function openKeypad(inputEl) {
        if (!inputEl || !el.numKeypad) return;
        if (state.keypadTarget) state.keypadTarget.classList.remove('keypad-active');
        state.keypadTarget = inputEl;
        inputEl.classList.add('keypad-active');
        el.numKeypadLabel.textContent = KEYPAD_LABELS[inputEl.id] || 'Masukkan nominal';
        el.numKeypad.classList.remove('hidden');
      }

      function closeKeypad() {
        if (state.keypadTarget) {
          state.keypadTarget.classList.remove('keypad-active');
          state.keypadTarget.blur();
        }
        state.keypadTarget = null;
        if (el.numKeypad) el.numKeypad.classList.add('hidden');
      }

      function keypadPressKey(key) {
        const target = state.keypadTarget;
        if (!target) return;
        if (key === 'clear') {
          target.value = '';
        } else if (key === 'backspace') {
          target.value = target.value.slice(0, -1);
        } else if (key === ',') {
          // Cegah koma ganda (mis. 12,,5)
          if (target.value.includes(',')) return;
          target.value = target.value === '' ? '0,' : target.value + ',';
        } else if (key === '000' && state.autoThousand) {
          // Abaikan 000 saat mode Auto .000 aktif agar tidak terbaca jutaan
          return;
        } else {
          target.value = target.value + key;
        }
        target.dispatchEvent(new Event('input', { bubbles: true }));
      }

      /* ---------------------------------------------------------------
         10. PENDAFTARAN EVENT LISTENER
      ---------------------------------------------------------------- */
      function bindEvents() {
        // Header
        el.btnOpenProducts.addEventListener('click', openProductsModal);
        el.btnOpenSettings.addEventListener('click', openSettingsModal);
        el.btnOpenWA.addEventListener('click', openWAModal);
        el.btnNewDay.addEventListener('click', clearAllForNewDay);
        if (el.btnNewDayMobile) el.btnNewDayMobile.addEventListener('click', clearAllForNewDay);

        // Saklar Auto .000 ON/OFF
        el.btnToggleAutoThousand.addEventListener('click', toggleAutoThousand);

        // Tombol perbaikan cepat bila harga terbaca jutaan
        el.btnFixBigPrice.addEventListener('click', function () {
          const fixed = parseInt(el.btnFixBigPrice.dataset.fixPrice, 10) || 0;
          if (fixed > 0) {
            setSmartPriceInput(el.inputHarga, fixed);
            captureQtyBaseFromHarga();
            updateHargaPreviewAndWarning();
            if (state.selectedPayment === 'campur') {
              syncMixInputs(fixed, el.inputMixQR, el.inputMixTunai, el.mixHelperText, 'total');
            }
            renderChangeCalcInForm();
            showToast('Harga dikoreksi menjadi ' + formatRupiah(fixed), 'success');
          }
        });

        // Tombol kalkulator (+000, +00, +500, C)
        el.hargaCalcButtons.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-calc]') : null;
          if (!btn) return;
          applyCalculatorAction(btn.dataset.calc);
        });

        // Kontrol nomor urutan pelanggan (- / input / +)
        el.btnNoMinus.addEventListener('click', function () {
          const cur = parseInt(el.inputNo.value, 10) || 1;
          el.inputNo.value = Math.max(1, cur - 1);
          clearFormError();
          updateFormNoIndicator();
        });
        el.btnNoPlus.addEventListener('click', function () {
          const cur = parseInt(el.inputNo.value, 10) || 0;
          el.inputNo.value = cur + 1;
          clearFormError();
          updateFormNoIndicator();
        });
        el.inputNo.addEventListener('input', function () {
          clearFormError();
          updateFormNoIndicator();
        });

        // Produk pencarian pintar, autocomplete, & format harga
        el.inputProduk.addEventListener('input', function () {
          clearFormError();
          el.btnClearProduk.classList.toggle('hidden', !el.inputProduk.value);
          renderProductSuggestions(el.inputProduk.value);
          renderQuickProductChips();
        });
        el.inputProduk.addEventListener('focus', function () {
          if (el.inputProduk.value.trim()) renderProductSuggestions(el.inputProduk.value);
        });
        el.btnClearProduk.addEventListener('click', function () {
          el.inputProduk.value = '';
          el.btnClearProduk.classList.add('hidden');
          hideProductSuggestions();
          renderQuickProductChips();
          el.inputProduk.focus();
        });
        el.inputHarga.addEventListener('input', function () {
          clearFormError();
          formatPriceInputLive(el.inputHarga);
          captureQtyBaseFromHarga();
          updateHargaPreviewAndWarning();
          if (state.selectedPayment === 'campur') {
            syncMixInputs(parseSmartPrice(el.inputHarga.value), el.inputMixQR, el.inputMixTunai, el.mixHelperText, 'total');
          }
          renderChangeCalcInForm();
        });

        // Kontrol Jumlah Beli (Qty): - / + / chip cepat ×1..×12
        el.btnQtyMinus.addEventListener('click', function () {
          setQty(state.qty - 1);
        });
        el.btnQtyPlus.addEventListener('click', function () {
          setQty(state.qty + 1);
        });
        el.qtyQuickChips.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-qty]') : null;
          if (!btn) return;
          setQty(parseInt(btn.dataset.qty, 10) || 1);
        });

        document.addEventListener('click', function (e) {
          const target = e.target;
          if (!target) return;
          if (target !== el.inputProduk && target !== el.btnClearProduk && !el.productSuggestions.contains(target)) {
            hideProductSuggestions();
          }
        });

        el.productSuggestions.addEventListener('click', function (e) {
          const newBtn = e.target && e.target.closest ? e.target.closest('[data-suggest-new]') : null;
          if (newBtn) {
            hideProductSuggestions();
            el.inputHarga.focus();
            showToast('Silakan isi harga untuk produk baru.', 'info');
            return;
          }
          const btn = e.target && e.target.closest ? e.target.closest('[data-suggest-id]') : null;
          if (!btn) return;
          const prod = state.products.find(function (p) { return p.id === btn.dataset.suggestId; });
          if (!prod) return;
          fillEntryFromProduct(prod.name, prod.price);
          showToast('Harga otomatis diisi: ' + formatRupiah(prod.price), 'info');
        });

        el.quickProductsList.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-prod-id]') : null;
          if (!btn) return;
          const prod = state.products.find(function (p) { return p.id === btn.dataset.prodId; });
          if (!prod) return;
          fillEntryFromProduct(prod.name, prod.price);
          showToast(prod.name + ' (' + formatRupiah(prod.price) + ') dipilih.', 'info');
        });

        el.quickPriceChips.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-price]') : null;
          if (!btn) return;
          const val = parseInt(btn.dataset.price, 10) || 0;
          setSmartPriceInput(el.inputHarga, val);
          captureQtyBaseFromHarga();
          clearFormError();
          updateHargaPreviewAndWarning();
          if (state.selectedPayment === 'campur') {
            syncMixInputs(val, el.inputMixQR, el.inputMixTunai, el.mixHelperText, 'total');
          }
          renderChangeCalcInForm();
          el.inputHarga.focus();
        });

        // Pilihan Tunai / QR / Campur
        el.btnPayTunai.addEventListener('click', function () {
          state.selectedPayment = 'tunai';
          clearFormError();
          updatePaymentToggleUI();
        });
        el.btnPayQR.addEventListener('click', function () {
          state.selectedPayment = 'qr';
          clearFormError();
          updatePaymentToggleUI();
        });
        el.btnPayCampur.addEventListener('click', function () {
          state.selectedPayment = 'campur';
          clearFormError();
          updatePaymentToggleUI();
          if (parseSmartPrice(el.inputHarga.value) > 0 && !el.inputMixQR.value.trim()) {
            el.inputMixQR.focus();
          }
        });
        el.inputMixQR.addEventListener('input', function () {
          clearFormError();
          state.mixLastEdited = 'qr';
          formatPriceInputLive(el.inputMixQR);
          syncMixInputs(parseSmartPrice(el.inputHarga.value), el.inputMixQR, el.inputMixTunai, el.mixHelperText, 'qr');
          renderChangeCalcInForm();
        });
        el.inputMixTunai.addEventListener('input', function () {
          clearFormError();
          state.mixLastEdited = 'tunai';
          formatPriceInputLive(el.inputMixTunai);
          syncMixInputs(parseSmartPrice(el.inputHarga.value), el.inputMixQR, el.inputMixTunai, el.mixHelperText, 'tunai');
          renderChangeCalcInForm();
        });

        // Kontrol Kalkulator Kembalian di form utama
        el.btnToggleChangeCalc.addEventListener('click', function () {
          state.showChangeCalc = !state.showChangeCalc;
          persistShowChangeCalc();
          renderChangeCalcInForm();
        });
        el.btnScopeItem.addEventListener('click', function () {
          state.changeScope = 'item';
          renderChangeCalcInForm();
        });
        el.btnScopeTotal.addEventListener('click', function () {
          state.changeScope = 'total';
          renderChangeCalcInForm();
        });
        el.inputCashReceived.addEventListener('input', function () {
          formatPriceInputLive(el.inputCashReceived);
          renderChangeCalcInForm();
        });
        el.quickCashChips.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-cash]') : null;
          if (!btn) return;
          const mode = btn.dataset.cash;
          if (mode === 'clear') {
            el.inputCashReceived.value = '';
          } else if (mode === 'exact') {
            const dueInfo = getFormTunaiDue();
            if (dueInfo.activeDue <= 0) {
              showToast('Isi Harga barang dulu untuk memakai Uang Pas.', 'info');
              el.inputHarga.focus();
              return;
            }
            setSmartPriceInput(el.inputCashReceived, dueInfo.activeDue);
          } else {
            const amount = parseInt(mode, 10) || 0;
            setSmartPriceInput(el.inputCashReceived, amount);
          }
          renderChangeCalcInForm();
        });

        // Modal Kalkulator Kembalian per Pelanggan
        el.btnCloseChangeModal.addEventListener('click', closeChangeModal);
        el.btnCloseChangeModalBottom.addEventListener('click', closeChangeModal);
        el.changeModal.addEventListener('click', function (e) {
          if (e.target === el.changeModal) closeChangeModal();
        });
        el.changeModalCashInput.addEventListener('input', function () {
          formatPriceInputLive(el.changeModalCashInput);
          renderChangeModal();
        });
        el.changeModalQuickCash.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-cash]') : null;
          if (!btn || !state.changeModalCustId) return;
          const mode = btn.dataset.cash;
          if (mode === 'clear') {
            el.changeModalCashInput.value = '';
          } else if (mode === 'exact') {
            const cust = state.customers.find(function (c) { return c.id === state.changeModalCustId; });
            if (cust) setSmartPriceInput(el.changeModalCashInput, getCustomerTotals(cust).tunai);
          } else {
            setSmartPriceInput(el.changeModalCashInput, parseInt(mode, 10) || 0);
          }
          renderChangeModal();
        });

        // Submit form tambah transaksi
        el.entryForm.addEventListener('submit', function (e) {
          e.preventDefault();
          addEntry(true);
        });
        el.btnSaveSameNo.addEventListener('click', function () { addEntry(false); });
        el.btnHoldAndNew.addEventListener('click', holdAndSwitchToNew);

        // Bilah Pelanggan Tertunda
        el.heldCustomersList.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-held-action]') : null;
          if (!btn) return;
          const no = parseInt(btn.dataset.no, 10);
          if (isNaN(no)) return;
          if (btn.dataset.heldAction === 'resume') resumeHeldCustomer(no);
          if (btn.dataset.heldAction === 'finish') finishHeldItem(no);
        });

        // Tab Catatan / Rekap Produk
        el.tabLedger.addEventListener('click', function () {
          state.viewMode = 'ledger';
          updateViewTabsUI();
          renderLedger();
        });
        el.tabRecap.addEventListener('click', function () {
          state.viewMode = 'recap';
          updateViewTabsUI();
          renderProductRecap();
        });

        // Urutan transaksi & Urutkan Ulang No
        el.btnToggleSort.addEventListener('click', function () {
          state.sortOrder = state.sortOrder === 'desc' ? 'asc' : 'desc';
          persistSortOrder();
          updateSortButtonUI();
          renderLedger();
          showToast(state.sortOrder === 'desc' ? 'Urutan: Transaksi terbaru di atas.' : 'Urutan: No. 1 di atas.', 'info');
        });
        el.btnRenumber.addEventListener('click', renumberCustomers);

        // Pencarian & Filter Pembayaran
        el.searchInput.addEventListener('input', function () {
          state.searchQuery = el.searchInput.value;
          renderLedger();
          renderProductRecap();
        });
        [el.filterAll, el.filterTunai, el.filterQR, el.filterCampur].forEach(function (btn) {
          btn.addEventListener('click', function () {
            state.filter = btn.dataset.filter || 'all';
            updateFilterButtonsUI();
            renderLedger();
            renderProductRecap();
          });
        });

        // Delegasi tombol aksi di dalam Buku Catatan
        el.ledgerContainer.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
          if (!btn) return;
          const action = btn.dataset.action;
          const custId = btn.dataset.custId;
          const itemId = btn.dataset.itemId;

          if (action === 'toggle-qr') toggleItemQR(custId, itemId);
          else if (action === 'toggle-cust-qr') toggleCustomerAllQR(custId);
          else if (action === 'toggle-hold') toggleCustomerHold(custId);
          else if (action === 'calc-change') openChangeModalForCustomer(custId);
          else if (action === 'edit-item') openEditModal(custId, itemId);
          else if (action === 'delete-item') deleteItem(custId, itemId);
          else if (action === 'add-to-cust') {
            const no = parseInt(btn.dataset.no, 10);
            if (!isNaN(no)) resumeHeldCustomer(no);
          }
        });

        // Tombol "+ Catat Lagi" di dalam Rekap Produk
        el.recapContainer.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-recap-add-name]') : null;
          if (!btn) return;
          const name = btn.dataset.recapAddName;
          const price = parseInt(btn.dataset.recapAddPrice, 10) || 0;
          fillEntryFromProduct(name, price);
          try {
            el.entryForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } catch (err) {
            // Abaikan
          }
          showToast('"' + name + '" siap dicatat lagi.', 'info');
        });

        // Modal Kelola Produk Tersimpan
        el.btnCloseProductsModal.addEventListener('click', closeProductsModal);
        el.productsModal.addEventListener('click', function (e) {
          if (e.target === el.productsModal) closeProductsModal();
        });
        el.prodPriceInput.addEventListener('input', function () {
          formatPriceInputLive(el.prodPriceInput);
          updateAllModalPricePreviews();
        });
        el.btnCancelEditProduct.addEventListener('click', resetProductForm);
        el.catalogSearchInput.addEventListener('input', function () {
          state.catalogSearchQuery = el.catalogSearchInput.value;
          renderCatalogList();
        });
        el.productForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const name = el.prodNameInput.value.trim();
          const price = parseSmartPrice(el.prodPriceInput.value);
          if (!name) {
            el.prodFormError.textContent = 'Nama produk wajib diisi.';
            el.prodFormError.classList.remove('hidden');
            el.prodNameInput.focus();
            return;
          }
          if (price <= 0) {
            el.prodFormError.textContent = 'Harga produk harus lebih dari Rp 0.';
            el.prodFormError.classList.remove('hidden');
            el.prodPriceInput.focus();
            return;
          }
          el.prodFormError.classList.add('hidden');

          if (state.editingProductId) {
            const target = state.products.find(function (p) { return p.id === state.editingProductId; });
            if (target) {
              const oldKey = normalizeProductKey(target.name);
              const newKey = normalizeProductKey(name);
              if (oldKey !== newKey && hargaBerubah(target.name)) {
                localStorage.setItem('harga_berubah', JSON.stringify(
                  daftarBerubah().map(function (k) { return k === oldKey ? newKey : k; })
                ));
              }
              target.name = name;
              target.price = price;
              target.lastUsed = Date.now();
              persistProducts();
              showToast('Produk "' + name + '" diperbarui (' + formatRupiah(price) + ').');
            }
          } else {
            const isNew = upsertSavedProduct(name, price, false);
            showToast(isNew ? 'Produk "' + name + '" (' + formatRupiah(price) + ') ditambahkan.' : 'Harga "' + name + '" diperbarui.');
          }
          resetProductForm();
          renderCatalogList();
          renderAll();
        });

        el.catalogList.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-catalog-action]') : null;
          if (!btn) return;
          const action = btn.dataset.catalogAction;
          const id = btn.dataset.id;
          const prod = state.products.find(function (p) { return p.id === id; });
          if (!prod) return;

          if (action === 'use') {
            fillEntryFromProduct(prod.name, prod.price);
            closeProductsModal();
            showToast(prod.name + ' (' + formatRupiah(prod.price) + ') siap dicatat.', 'info');
          } else if (action === 'edit') {
            state.editingProductId = prod.id;
            el.productFormTitle.textContent = 'Ubah Produk: ' + prod.name;
            el.btnSaveProduct.textContent = 'Simpan Perubahan';
            el.btnCancelEditProduct.classList.remove('hidden');
            el.prodNameInput.value = prod.name;
            setSmartPriceInput(el.prodPriceInput, prod.price);
            updateAllModalPricePreviews();
            el.prodFormError.classList.add('hidden');
            el.prodNameInput.focus();
          } else if (action === 'delete') {
            openConfirm(
              'Hapus Produk Tersimpan?',
              'Hapus "' + prod.name + '" dari daftar produk? Transaksi yang sudah tercatat TIDAK akan terhapus.',
              function () {
                state.products = state.products.filter(function (p) { return p.id !== id; });
                persistProducts();
                if (state.editingProductId === id) resetProductForm();
                renderCatalogList();
                renderAll();
                showToast('Produk dihapus dari daftar.', 'info');
              },
              'Hapus'
            );
          }
        });

        // Modal Edit Barang Transaksi
        el.btnCloseEditModal.addEventListener('click', closeEditModal);
        el.btnCancelEdit.addEventListener('click', closeEditModal);
        el.editModal.addEventListener('click', function (e) {
          if (e.target === el.editModal) closeEditModal();
        });
        el.editHarga.addEventListener('input', function () {
          formatPriceInputLive(el.editHarga);
          updateAllModalPricePreviews();
          if (state.editContext && state.editContext.payment === 'campur') {
            syncMixInputs(parseSmartPrice(el.editHarga.value), el.editMixQR, el.editMixTunai, el.editMixHelperText, 'total');
          }
        });
        el.editBtnTunai.addEventListener('click', function () {
          if (state.editContext) state.editContext.payment = 'tunai';
          el.editFormError.classList.add('hidden');
          updateEditPaymentToggleUI();
        });
        el.editBtnQR.addEventListener('click', function () {
          if (state.editContext) state.editContext.payment = 'qr';
          el.editFormError.classList.add('hidden');
          updateEditPaymentToggleUI();
        });
        el.editBtnCampur.addEventListener('click', function () {
          if (state.editContext) state.editContext.payment = 'campur';
          el.editFormError.classList.add('hidden');
          updateEditPaymentToggleUI();
          if (parseSmartPrice(el.editHarga.value) > 0 && !el.editMixQR.value.trim()) {
            el.editMixQR.focus();
          }
        });
        el.editMixQR.addEventListener('input', function () {
          if (state.editContext) state.editContext.mixLastEdited = 'qr';
          el.editFormError.classList.add('hidden');
          formatPriceInputLive(el.editMixQR);
          syncMixInputs(parseSmartPrice(el.editHarga.value), el.editMixQR, el.editMixTunai, el.editMixHelperText, 'qr');
        });
        el.editMixTunai.addEventListener('input', function () {
          if (state.editContext) state.editContext.mixLastEdited = 'tunai';
          el.editFormError.classList.add('hidden');
          formatPriceInputLive(el.editMixTunai);
          syncMixInputs(parseSmartPrice(el.editHarga.value), el.editMixQR, el.editMixTunai, el.editMixHelperText, 'tunai');
        });
        el.editForm.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!state.editContext) return;
          const name = el.editProduk.value.trim();
          const price = parseSmartPrice(el.editHarga.value);
          if (!name) {
            el.editFormError.textContent = 'Nama produk tidak boleh kosong.';
            el.editFormError.classList.remove('hidden');
            el.editProduk.focus();
            return;
          }
          if (price <= 0) {
            el.editFormError.textContent = 'Harga harus lebih dari Rp 0.';
            el.editFormError.classList.remove('hidden');
            el.editHarga.focus();
            return;
          }

          let qrAmount = 0;
          if (state.editContext.payment === 'qr') {
            qrAmount = price;
          } else if (state.editContext.payment === 'campur') {
            qrAmount = parseSmartPrice(el.editMixQR.value);
            if (qrAmount <= 0 || qrAmount >= price) {
              el.editFormError.textContent = 'Nominal QR harus lebih dari Rp 0 dan kurang dari ' + formatRupiah(price) + '.';
              el.editFormError.classList.remove('hidden');
              el.editMixQR.focus();
              return;
            }
          }

          const cust = state.customers.find(function (c) { return c.id === state.editContext.custId; });
          if (cust) {
            const item = cust.items.find(function (i) { return i.id === state.editContext.itemId; });
            if (item) {
              item.name = name;
              item.price = price;
              item.qty = 1;
              item.unit = price;
              item.payment = state.editContext.payment;
              item.qrAmount = qrAmount;
              persistCustomers();
              if (el.chkUpdateSavedPrice.checked) {
                upsertSavedProduct(name, price, false);
              }
            }
          }
          closeEditModal();
          renderAll();
          showToast('Perubahan barang disimpan.');
        });

        // Modal Kirim WhatsApp
        el.btnCloseWAModal.addEventListener('click', closeWAModal);
        el.waModal.addEventListener('click', function (e) {
          if (e.target === el.waModal) closeWAModal();
        });
        el.waPhoneInput.addEventListener('input', updateWALinkHref);
        el.waPreviewText.addEventListener('input', updateWALinkHref);
        el.chkIncludeRecapWA.addEventListener('change', function () {
          el.waPreviewText.value = buildWhatsAppReportText();
          updateWALinkHref();
        });
        el.btnCopyWA.addEventListener('click', function () {
          const ok = copyTextSafe(el.waPreviewText.value);
          showToast(ok ? 'Pesan laporan berhasil disalin!' : 'Gagal menyalin otomatis, silakan blok & salin manual.', ok ? 'success' : 'error');
        });
        el.waOpenLink.addEventListener('click', function () {
          state.bossPhone = el.waPhoneInput.value.trim();
          persistSettings();
          updateWALinkHref();
        });

        // Modal Pengaturan Toko
        el.btnCloseSettingsModal.addEventListener('click', closeSettingsModal);
        el.btnCancelSettings.addEventListener('click', closeSettingsModal);
        el.settingsModal.addEventListener('click', function (e) {
          if (e.target === el.settingsModal) closeSettingsModal();
        });
        el.settingsForm.addEventListener('submit', function (e) {
          e.preventDefault();
          state.storeName = el.settingStoreName.value.trim();
          state.reportDate = el.settingDate.value || getTodayISO();
          state.bossPhone = el.settingBossPhone.value.trim();
          persistSettings();
          closeSettingsModal();
          renderAll();
          showToast('Pengaturan toko disimpan.');
        });

        // Modal Konfirmasi
        el.btnConfirmCancel.addEventListener('click', closeConfirm);
        el.confirmModal.addEventListener('click', function (e) {
          if (e.target === el.confirmModal) closeConfirm();
        });
        el.btnConfirmOk.addEventListener('click', function () {
          const fn = state.confirmAction;
          closeConfirm();
          if (typeof fn === 'function') fn();
        });

        // Keypad rupiah kustom: buka saat kolom rupiah mana pun disentuh
        document.querySelectorAll('.rupiah-keypad-input').forEach(function (inputEl) {
          inputEl.addEventListener('focus', function () { openKeypad(inputEl); });
          inputEl.addEventListener('click', function () { openKeypad(inputEl); });
        });
        el.numKeypadGrid.addEventListener('click', function (e) {
          const btn = e.target && e.target.closest ? e.target.closest('[data-key]') : null;
          if (!btn) return;
          keypadPressKey(btn.dataset.key);
        });
        el.btnKeypadDone.addEventListener('click', closeKeypad);
        el.numKeypadBackdrop.addEventListener('click', closeKeypad);

        // Pintasan tombol Escape
        document.addEventListener('keydown', function (e) {
          if (e.key !== 'Escape') return;
          if (!el.numKeypad.classList.contains('hidden')) closeKeypad();
          else if (!el.confirmModal.classList.contains('hidden')) closeConfirm();
          else if (!el.changeModal.classList.contains('hidden')) closeChangeModal();
          else if (!el.editModal.classList.contains('hidden')) closeEditModal();
          else if (!el.productsModal.classList.contains('hidden')) closeProductsModal();
          else if (!el.waModal.classList.contains('hidden')) closeWAModal();
          else if (!el.settingsModal.classList.contains('hidden')) closeSettingsModal();
          else hideProductSuggestions();
        });
      }

      /* ---------------------------------------------------------------
         11. INISIALISASI APLIKASI
      ---------------------------------------------------------------- */
      function init() {
        try {
          // Muat pengaturan toko & nomor WA bos
          const savedSettings = loadFromStorage(STORAGE_KEYS.settings, null);
          if (savedSettings && typeof savedSettings === 'object') {
            state.reportDate = savedSettings.reportDate || getTodayISO();
            state.storeName = savedSettings.storeName || '';
            state.bossPhone = savedSettings.bossPhone || '';
          }

          // Muat preferensi urutan tampilan, Auto .000, & panel Kembalian
          const savedSort = loadFromStorage(STORAGE_KEYS.sortOrder, 'desc');
          state.sortOrder = savedSort === 'asc' ? 'asc' : 'desc';

          const savedAuto = loadFromStorage(STORAGE_KEYS.autoThousand, true);
          state.autoThousand = savedAuto !== false;

          const savedShowChange = loadFromStorage(STORAGE_KEYS.showChangeCalc, true);
          state.showChangeCalc = savedShowChange !== false;

          // Muat draf sementara, daftar produk, & transaksi (semua awal kosong)
          const savedDrafts = loadFromStorage(STORAGE_KEYS.pendingDrafts, []);
          state.pendingDrafts = Array.isArray(savedDrafts) ? savedDrafts : [];

          const savedProducts = loadFromStorage(STORAGE_KEYS.products, []);
          state.products = Array.isArray(savedProducts) ? savedProducts : [];

          const savedCustomers = loadFromStorage(STORAGE_KEYS.customers, []);
          state.customers = Array.isArray(savedCustomers) ? savedCustomers : [];

          // Isi nomor urutan pelanggan baru berikutnya (mulai dari 1 bila kosong)
          el.inputNo.value = getNextNo();

          bindEvents();
          renderAll();
        } catch (err) {
          if (typeof console !== 'undefined' && console.error) {
            console.error('Gagal memuat aplikasi:', err);
          }
          showToast('Terjadi kendala saat memuat data. Coba muat ulang halaman.', 'error');
        }
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
      } else {
        init();
      }
    })();
