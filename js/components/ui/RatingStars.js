// ─── Rating Stars Component ───────────────────────────────────────────────────
// Renders star ratings for display (full/half/empty) or as interactive input

export const RatingStars = {
  /**
   * Render rating stars
   * @param {Object} options
   * @param {number} [options.rating=0] - The rating value (0-5)
   * @param {boolean} [options.interactive=false] - If true, permits user input
   * @param {string} [options.size="md"] - 'sm' (3.5) | 'md' (5) | 'lg' (8)
   * @param {string} [options.containerId] - Container ID (needed for interactive clicks)
   * @param {Function} [options.onChange] - Callback(rating) when interactive changes
   * @returns {string} HTML string
   */
  render({ rating = 0, interactive = false, size = 'md', containerId = '', onChange = null }) {
    const sizeClasses = {
      sm: 'w-3.5 h-3.5',
      md: 'w-5 h-5',
      lg: 'w-8 h-8',
    }[size] || 'w-5 h-5';

    const cleanRating = Math.min(5, Math.max(0, rating));
    const containerClass = interactive ? 'cursor-pointer' : '';
    const idAttr = containerId ? `id="${containerId}-stars"` : '';

    let starsHtml = '';

    if (interactive) {
      // For interactive input, render 5 interactive star buttons
      starsHtml = Array.from({ length: 5 }, (_, i) => {
        const index = i + 1;
        const isFilled = index <= cleanRating;
        const colorClass = isFilled ? 'text-amber-400 fill-amber-400' : 'text-gray-300 dark:text-gray-600';
        return `
          <button 
            type="button" 
            class="focus:outline-none transition-transform hover:scale-110 btn-press px-0.5" 
            data-index="${index}"
          >
            <i data-lucide="star" class="${sizeClasses} ${colorClass}"></i>
          </button>
        `;
      }).join('');
    } else {
      // For display-only, calculate full, half, and empty stars
      const fullStars = Math.floor(cleanRating);
      const hasHalfStar = cleanRating % 1 >= 0.25 && cleanRating % 1 < 0.75;
      const roundedFullStars = cleanRating % 1 >= 0.75 ? fullStars + 1 : fullStars;

      starsHtml = Array.from({ length: 5 }, (_, i) => {
        const index = i + 1;
        if (index <= roundedFullStars) {
          return `<i data-lucide="star" class="${sizeClasses} text-amber-400 fill-amber-400 inline-block mr-0.5"></i>`;
        } else if (index === roundedFullStars + 1 && hasHalfStar) {
          return `<i data-lucide="star-half" class="${sizeClasses} text-amber-400 fill-amber-400 inline-block mr-0.5"></i>`;
        } else {
          return `<i data-lucide="star" class="${sizeClasses} text-gray-300 dark:text-gray-600 inline-block mr-0.5"></i>`;
        }
      }).join('');
    }

    return `
      <div class="flex items-center ${containerClass}" ${idAttr}>
        ${starsHtml}
      </div>
    `;
  },

  /**
   * Initialize interactive star handlers
   * @param {string} containerSelector - Selector or element
   * @param {number} currentRating - Initial rating state
   * @param {Function} onChange - (newRating) => void
   */
  attachEvents(containerSelector, currentRating, onChange) {
    const container = typeof containerSelector === 'string' 
      ? document.querySelector(containerSelector) 
      : containerSelector;
      
    if (!container) return;

    let localRating = currentRating;

    container.addEventListener('click', (e) => {
      const starBtn = e.target.closest('button[data-index]');
      if (!starBtn) return;

      const newRating = parseInt(starBtn.getAttribute('data-index'), 10);
      localRating = newRating;

      // Re-style stars in place immediately for micro-interaction speed
      const buttons = container.querySelectorAll('button[data-index]');
      buttons.forEach((btn) => {
        const index = parseInt(btn.getAttribute('data-index'), 10);
        const icon = btn.querySelector('svg, i');
        if (icon) {
          if (index <= newRating) {
            icon.className.baseVal = icon.className.baseVal.replace('text-gray-300', 'text-amber-400 fill-amber-400').replace('dark:text-gray-600', 'text-amber-400 fill-amber-400');
          } else {
            // Revert back
            icon.className.baseVal = icon.className.baseVal.replace('text-amber-400 fill-amber-400', 'text-gray-300 dark:text-gray-600');
          }
        }
      });

      if (onChange) onChange(newRating);
    });
  }
};

export default RatingStars;
