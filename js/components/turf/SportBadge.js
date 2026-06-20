// ─── Sport Badge Component ───────────────────────────────────────────────────
// Renders a pill badge showing the sport emoji and label with matching theme colors

import { SPORTS } from '../../config/constants.js';

export const SportBadge = {
  /**
   * Render a sport badge
   * @param {string} sportKey - The sport key (e.g. 'football', 'cricket')
   * @param {string} [className=""] - Custom classes
   * @returns {string} HTML string
   */
  render(sportKey, className = '') {
    const sport = SPORTS[sportKey];
    if (!sport) return '';

    return `
      <span 
        class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-bold select-none leading-none border shadow-sm ${className}"
        style="background-color: ${sport.color}15; color: ${sport.color}; border-color: ${sport.color}25;"
      >
        <span class="text-xs leading-none">${sport.emoji}</span>
        <span>${sport.label}</span>
      </span>
    `;
  }
};

export default SportBadge;
