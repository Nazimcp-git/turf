// ─── Sports Selector Bottom Sheet Modal ───────────────────────────────────────
import { Modal } from '../ui/Modal.js';
import { SPORTS } from '../../config/constants.js';

export const SportsSelectorModal = {
  /**
   * Open the sports selector modal. If the turf only has 1 sport, directly fires onSelect.
   * @param {Object} turf - Turf venue object
   * @param {Function} onSelect - Callback receiving the selected sport key
   */
  open(turf, onSelect) {
    const sports = turf.sports || [];
    if (sports.length === 0) {
      onSelect('football');
      return;
    }
    if (sports.length === 1) {
      onSelect(sports[0]);
      return;
    }

    const contentHtml = `
      <div class="space-y-4">
        <p class="text-xs text-gray-500 dark:text-gray-400 font-semibold">Select a sport to check availability and book slots:</p>
        <div class="grid grid-cols-1 gap-2.5">
          ${sports.map(s => {
            const cfg = SPORTS[s] || { label: s, emoji: '🏆', color: '#00C47D' };
            const turfCfg = turf.sportsConfig?.[s] || {};
            const groundsCount = turfCfg.grounds?.length || turfCfg.courts || 1;
            const price = turfCfg.grounds?.length > 0 
              ? Math.min(...turfCfg.grounds.map(g => g.pricePerHour || 800))
              : (turfCfg.pricePerHour || 800);

            return `
              <button class="w-full p-4 rounded-2xl border border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-navy-light/40 text-left flex items-center justify-between hover:border-turf-500/30 transition-all btn-press" data-sport-select-btn="${s}">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style="background:${cfg.color}15">
                    ${cfg.emoji}
                  </div>
                  <div>
                    <h4 class="text-sm font-bold text-gray-900 dark:text-white capitalize">${cfg.label}</h4>
                    <p class="text-[10px] text-gray-500 dark:text-gray-400 font-medium mt-0.5">${groundsCount} Pitch(es) available</p>
                  </div>
                </div>
                <div class="text-right">
                  <span class="text-xs font-black text-turf-500">₹${price}/hr</span>
                  <span class="block text-[8px] text-gray-400 font-semibold mt-0.5">starts at</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const modalId = Modal.open({
      title: `Choose Sport • ${turf.name}`,
      content: contentHtml,
      dismissible: true
    });

    // Attach click events
    setTimeout(() => {
      const modalWrapper = document.getElementById(modalId);
      if (modalWrapper) {
        modalWrapper.querySelectorAll('[data-sport-select-btn]').forEach(btn => {
          btn.onclick = () => {
            const selectedSport = btn.getAttribute('data-sport-select-btn');
            Modal.close(modalId);
            onSelect(selectedSport);
          };
        });
      }
    }, 50);
  }
};

export default SportsSelectorModal;
