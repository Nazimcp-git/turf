// ─── Filter Chip Component ────────────────────────────────────────────────────
// Individual clickable selection pills used in filters and forms

export const Chip = {
  /**
   * Render a chip element or string
   * @param {Object} options
   * @param {string} options.id - Unique identifier for the chip
   * @param {string} options.label - The text to display
   * @param {boolean} [options.isActive=false] - Whether it is selected
   * @param {boolean} [options.dismissible=false] - Show close button
   * @param {string} [options.icon] - Lucide icon name
   * @param {string} [options.emoji] - Emoji prefix
   * @param {string} [options.className] - Custom classes
   * @returns {string} HTML string
   */
  render({ id, label, isActive = false, dismissible = false, icon = '', emoji = '', className = '' }) {
    const activeClass = isActive
      ? 'bg-turf-500 text-white border-turf-500 shadow-sm shadow-turf-500/10'
      : 'bg-gray-100 dark:bg-navy-light text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 border-transparent';

    const iconHtml = icon ? `<i data-lucide="${icon}" class="w-3.5 h-3.5 stroke-[2] mr-1"></i>` : '';
    const emojiHtml = emoji ? `<span class="mr-1.5 text-sm">${emoji}</span>` : '';
    
    const dismissHtml = dismissible
      ? `
        <button 
          class="ml-1.5 p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center transition-colors btn-press"
          id="chip-dismiss-${id}"
          data-chip-id="${id}"
          aria-label="Remove ${label}"
        >
          <i data-lucide="x" class="w-3 h-3 stroke-[3]"></i>
        </button>
      `
      : '';

    return `
      <div 
        class="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold select-none border transition-all duration-200 cursor-pointer btn-press ${activeClass} ${className}"
        id="chip-${id}"
        data-chip-id="${id}"
      >
        ${iconHtml}
        ${emojiHtml}
        <span>${label}</span>
        ${dismissHtml}
      </div>
    `;
  },

  /**
   * Helper to attach event listeners to a chip list
   * @param {HTMLElement} parent - Parent element containing chips
   * @param {Function} onClick - (chipId, e) => void
   * @param {Function} [onDismiss] - (chipId, e) => void
   */
  attachEvents(parent, onClick, onDismiss = null) {
    if (!parent) return;

    // Normal click
    parent.addEventListener('click', (e) => {
      const chipEl = e.target.closest('[id^="chip-"]:not([id^="chip-dismiss-"])');
      const dismissEl = e.target.closest('[id^="chip-dismiss-"]');

      if (dismissEl) {
        e.stopPropagation();
        const chipId = dismissEl.getAttribute('data-chip-id');
        if (onDismiss) onDismiss(chipId, e);
      } else if (chipEl) {
        const chipId = chipEl.getAttribute('data-chip-id');
        if (onClick) onClick(chipId, e);
      }
    });
  }
};

export default Chip;
