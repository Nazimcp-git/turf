// ─── Sport Category Grid ──────────────────────────────────────────────────────
import { SPORTS } from '../../config/constants.js';

export const CategoryGrid = {
  render(options) {
    const onSelect = options && options.onSelect;
    const sports = Object.values(SPORTS);
    return `
      <div class="px-4">
        <h3 class="text-base font-extrabold text-gray-900 dark:text-white mb-3">Sports</h3>
        <div class="flex overflow-x-auto no-scrollbar gap-3 pb-1 -mx-4 px-4">
          ${sports.map(s => `
            <button class="flex flex-col items-center gap-2 min-w-[72px] py-3 px-2 rounded-2xl bg-gray-50 dark:bg-navy-light/50 hover:bg-turf-500/10 dark:hover:bg-turf-500/10 transition-all btn-press border border-transparent hover:border-turf-500/20" data-sport="${s.key}">
              <div class="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style="background:${s.color}15">
                ${s.emoji}
              </div>
              <span class="text-[10px] font-bold text-gray-600 dark:text-gray-400 whitespace-nowrap">${s.label}</span>
            </button>
          `).join('')}
        </div>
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

export default CategoryGrid;
