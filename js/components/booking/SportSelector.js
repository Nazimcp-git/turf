// ─── Sport Selector Cards ─────────────────────────────────────────────────────
import { SPORTS } from '../../config/constants.js';

export const SportSelector = {
  render({ availableSports = [], selectedSport = null }) {
    return `
      <div class="grid grid-cols-2 gap-3">
        ${availableSports.map(sportConfig => {
          const sport = SPORTS[sportConfig.key] || { emoji: '🏈', label: sportConfig.key, color: '#00C47D' };
          const isSelected = selectedSport === sportConfig.key;
          return `
            <button class="flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all duration-200 btn-press
              ${isSelected ? 'border-turf-500 bg-turf-500/5 shadow-md shadow-turf-500/10' : 'border-gray-100 dark:border-white/5 bg-white dark:bg-navy-light hover:border-turf-500/40'}"
              data-sport="${sportConfig.key}">
              <span class="text-3xl">${sport.emoji}</span>
              <span class="text-sm font-bold text-gray-900 dark:text-white">${sport.label}</span>
              <span class="text-xs font-semibold text-turf-500">₹${sportConfig.pricePerHour || 0}/hr</span>
              ${sportConfig.courts ? `<span class="text-[10px] text-gray-400">${sportConfig.courts} court${sportConfig.courts > 1 ? 's' : ''}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>
    `;
  },

  attachEvents(container, onSelect) {
    if (!container) return;
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sport]');
      if (btn && onSelect) onSelect(btn.getAttribute('data-sport'));
    });
  }
};

export default SportSelector;
