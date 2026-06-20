// ─── Time Slot Grid ───────────────────────────────────────────────────────────
import { SLOT_STATUS_CONFIG } from '../../config/constants.js';

export const SlotGrid = {
  render(options = {}, selectedSlotsArr = [], onSelectCallback = null) {
    const id = `slotgrid-${Date.now()}`;
    
    let slots = {};
    let selectedSlots = [];
    
    if (options && typeof options === 'object' && !Array.isArray(options) && options.slots !== undefined) {
      slots = options.slots || {};
      selectedSlots = options.selectedSlots || [];
    } else {
      slots = options || {};
      selectedSlots = selectedSlotsArr || [];
    }

    const sortedKeys = Object.keys(slots).sort();

    if (!sortedKeys.length) {
      return `<div class="text-center py-8 text-sm text-gray-400 dark:text-gray-500">No slots available for this date.</div>`;
    }

    const legend = `
      <div class="flex flex-wrap gap-3 mb-4 px-1">
        ${['available','booked','locked','blocked','selected'].map(status => {
          const cfg = SLOT_STATUS_CONFIG[status];
          return `<div class="flex items-center gap-1.5"><div class="w-3 h-3 rounded" style="background:${cfg.bg};border:1px solid ${cfg.color}40"></div><span class="text-[10px] text-gray-500 dark:text-gray-400">${cfg.label}</span></div>`;
        }).join('')}
      </div>
    `;

    // Group by morning/afternoon/evening
    const groups = { 'Morning (6-12)': [], 'Afternoon (12-5)': [], 'Evening (5-11)': [] };
    sortedKeys.forEach(key => {
      const hour = parseInt(key.split(':')[0], 10);
      if (hour < 12) groups['Morning (6-12)'].push(key);
      else if (hour < 17) groups['Afternoon (12-5)'].push(key);
      else groups['Evening (5-11)'].push(key);
    });

    let gridHtml = '';
    for (const [label, keys] of Object.entries(groups)) {
      if (!keys.length) continue;
      gridHtml += `<div class="mb-4">
        <h4 class="text-xs font-bold text-gray-500 dark:text-gray-400 mb-2 px-1">${label}</h4>
        <div class="grid grid-cols-4 sm:grid-cols-5 gap-2">
          ${keys.map(key => {
            const slot = slots[key];
            const status = selectedSlots.includes(key) ? 'selected' : (slot?.status || 'available');
            const cfg = SLOT_STATUS_CONFIG[status] || SLOT_STATUS_CONFIG.available;
            const disabled = status === 'booked' || status === 'blocked' || status === 'locked';
            const lockTime = status === 'locked' && slot?.lockExpiry ? this._lockCountdown(slot.lockExpiry) : '';

            return `
              <button type="button" class="py-2 px-1 rounded-xl text-center transition-all duration-150 border flex flex-col items-center justify-center min-h-[48px] ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer btn-press hover:scale-[1.03]'}"
                style="background:${cfg.bg};color:${cfg.textColor};border-color:${cfg.color}30"
                data-slot="${key}" ${disabled ? 'disabled' : ''} id="${id}-slot-${key.replace(':','')}">
                <span class="font-bold text-[11px]">${this._formatTime(key)}</span>
                ${status !== 'booked' && status !== 'blocked' && slot?.price ? `
                  <span class="text-[9px] font-extrabold text-turf-500 opacity-95 mt-0.5">₹${slot.price}</span>
                ` : ''}
                ${lockTime ? `<div class="text-[8px] opacity-70 mt-0.5">${lockTime}</div>` : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>`;
    }

    return `<div id="${id}">${legend}${gridHtml}</div>`;
  },

  _formatTime(key) {
    const [h, m] = key.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${String(m).padStart(2,'0')} ${ampm}`;
  },

  _lockCountdown(expiryMs) {
    const remaining = Math.max(0, expiryMs - Date.now());
    if (remaining <= 0) return '';
    const mins = Math.floor(remaining / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);
    return `${mins}:${String(secs).padStart(2,'0')}`;
  },

  attachEvents(container, onSelect) {
    if (!container) return;
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-slot]:not([disabled])');
      if (btn && onSelect) onSelect(btn.getAttribute('data-slot'));
    });
  }
};

export default SlotGrid;
