// Bagian tampilan: keypad
document.currentScript.insertAdjacentHTML('beforebegin', `
  <!-- ==================== KEYPAD RUPIAH KUSTOM (PENGGANTI KEYBOARD HP) ==================== -->
  <div id="numKeypad" class="hidden fixed inset-0 z-[80] no-print" aria-hidden="true">
    <div id="numKeypadBackdrop" class="absolute inset-0 bg-slate-900/40"></div>
    <div class="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] max-w-xl mx-auto">
      <div class="w-10 h-1.5 rounded-full bg-slate-200 mx-auto mb-2.5"></div>
      <div class="flex items-center justify-between mb-2.5">
        <p id="numKeypadLabel" class="text-xs font-bold text-slate-700">Masukkan nominal</p>
        <button type="button" id="btnKeypadDone" class="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition active:scale-95">Selesai</button>
      </div>
      <div id="numKeypadGrid" class="grid grid-cols-3 gap-2">
        <button type="button" data-key="1" class="keypad-btn">1</button>
        <button type="button" data-key="2" class="keypad-btn">2</button>
        <button type="button" data-key="3" class="keypad-btn">3</button>
        <button type="button" data-key="4" class="keypad-btn">4</button>
        <button type="button" data-key="5" class="keypad-btn">5</button>
        <button type="button" data-key="6" class="keypad-btn">6</button>
        <button type="button" data-key="7" class="keypad-btn">7</button>
        <button type="button" data-key="8" class="keypad-btn">8</button>
        <button type="button" data-key="9" class="keypad-btn">9</button>
        <button type="button" data-key="," class="keypad-btn keypad-btn-muted">,</button>
        <button type="button" data-key="0" class="keypad-btn">0</button>
        <button type="button" data-key="000" class="keypad-btn keypad-btn-muted">000</button>
        <button type="button" data-key="clear" class="keypad-btn keypad-btn-danger col-span-1">C</button>
        <button type="button" data-key="backspace" class="keypad-btn keypad-btn-muted col-span-2">&larr; Hapus</button>
      </div>
    </div>
  </div>

`);
document.currentScript.remove();
