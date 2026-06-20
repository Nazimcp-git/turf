// ─── Loading Spinner Component ────────────────────────────────────────────────
// Provides clean, reusable spinner elements matching the app's styling

export const Spinner = {
  /**
   * Returns HTML string for an inline spinner
   * @param {string} [size='md'] - 'sm' | 'md' | 'lg'
   * @param {string} [color='text-turf-500'] - Tailwind color class
   */
  inline(size = 'md', color = 'text-turf-500') {
    const sizeClasses = {
      sm: 'w-4 h-4 stroke-[2.5]',
      md: 'w-6 h-6 stroke-[2]',
      lg: 'w-10 h-10 stroke-[1.5]',
    }[size] || 'w-6 h-6 stroke-[2]';

    return `
      <svg class="animate-spin ${sizeClasses} ${color}" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    `;
  },

  /**
   * Returns HTML string for an overlay spinner that fills its parent container
   * @param {string} [message] - Optional message below the spinner
   */
  overlay(message = '') {
    return `
      <div class="absolute inset-0 bg-white/70 dark:bg-navy/70 backdrop-blur-[1px] flex flex-col items-center justify-center gap-3 z-30 transition-all duration-300">
        ${this.inline('lg')}
        ${message ? `<p class="text-sm font-semibold text-gray-500 dark:text-gray-400 animate-pulse">${message}</p>` : ''}
      </div>
    `;
  },

  /**
   * Returns HTML string for a full screen viewport loading spinner
   * @param {string} [message] - Optional message below the spinner
   */
  fullPage(message = '') {
    return `
      <div class="fixed inset-0 bg-white dark:bg-navy flex flex-col items-center justify-center gap-4 z-[999] transition-all duration-300">
        ${this.inline('lg')}
        ${message ? `<p class="text-sm font-semibold text-gray-500 dark:text-gray-400 animate-pulse">${message}</p>` : ''}
      </div>
    `;
  },

  /**
   * Unified render method supporting both absolute overlays and centered block views
   */
  render(options = {}) {
    const text = options.text || options.message || '';
    if (options.overlay) {
      return this.overlay(text);
    }
    return `
      <div class="flex flex-col items-center justify-center min-h-[50vh] w-full gap-4 text-center py-12">
        ${this.inline('lg')}
        ${text ? `<p class="text-sm font-semibold text-gray-500 dark:text-gray-400 animate-pulse">${text}</p>` : ''}
      </div>
    `;
  }
};

export default Spinner;
