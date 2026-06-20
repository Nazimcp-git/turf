// ─── Horizontal Date Strip Picker ─────────────────────────────────────────────
import { PLATFORM_DEFAULTS } from '../../config/constants.js';

export const DateStrip = {
  render(options = {}) {
    const id = `datestrip-${Date.now()}`;
    const today = new Date();
    today.setHours(0,0,0,0);

    let selectedDate = null;
    let days = PLATFORM_DEFAULTS.advanceBookingDays;

    if (options && typeof options === 'object' && !(options instanceof Date)) {
      selectedDate = options.selectedDate;
      if (options.days !== undefined) days = options.days;
    } else {
      selectedDate = options;
    }

    let selectedKey = '';
    if (selectedDate) {
      if (typeof selectedDate === 'string' && selectedDate.includes('-')) {
        selectedKey = selectedDate;
      } else {
        const temp = new Date(selectedDate);
        selectedKey = `${temp.getFullYear()}-${String(temp.getMonth() + 1).padStart(2, '0')}-${String(temp.getDate()).padStart(2, '0')}`;
      }
    } else {
      const temp = today;
      selectedKey = `${temp.getFullYear()}-${String(temp.getMonth() + 1).padStart(2, '0')}-${String(temp.getDate()).padStart(2, '0')}`;
    }

    const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    let cells = '';
    for (let i = 0; i < days; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const isToday = i === 0;
      const isSelected = dateKey === selectedKey;
      const dayName = isToday ? 'Today' : dayNames[d.getDay()];

      cells += `
        <button type="button" class="flex flex-col items-center gap-1 min-w-[60px] py-2.5 px-3 rounded-2xl transition-all duration-200 flex-shrink-0 btn-press
          ${isSelected ? 'bg-turf-500 text-white shadow-md shadow-turf-500/30' : 'bg-gray-50 dark:bg-navy-light/50 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-navy-light'}"
          data-date="${dateKey}" id="${id}-${dateKey}">
          <span class="text-[10px] font-semibold ${isSelected ? 'text-white/80' : 'text-gray-400 dark:text-gray-500'}">${dayName}</span>
          <span class="text-lg font-extrabold leading-none">${d.getDate()}</span>
          <span class="text-[10px] font-semibold ${isSelected ? 'text-white/80' : 'text-gray-400 dark:text-gray-500'}">${monthNames[d.getMonth()]}</span>
        </button>
      `;
    }

    return `
      <div class="overflow-x-auto no-scrollbar scroll-smooth" id="${id}">
        <div class="flex gap-2 px-1 py-1">${cells}</div>
      </div>
    `;
  },

  attachEvents(container, onSelect) {
    if (!container) return;
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-date]');
      if (btn && onSelect) onSelect(btn.getAttribute('data-date'));
    });
  }
};

export default DateStrip;
