// ─── Empty & Error State Component ───────────────────────────────────────────
// Provides clean, vector-illustrated layouts for search results, empty lists, offline status

export const EmptyState = {
  /**
   * Render empty state layout
   * @param {Object} options
   * @param {string} options.preset - 'no-results' | 'no-bookings' | 'no-favorites' | 'no-reviews' | 'offline' | 'error'
   * @param {string} [options.title] - Override default title
   * @param {string} [options.subtitle] - Override default subtitle
   * @param {Object} [options.action] - { label, onClick, icon } - optional CTA
   * @returns {string} HTML string
   */
  render({ preset, title = '', subtitle = '', action = null }) {
    const config = {
      'no-results': {
        icon: 'search-x',
        title: 'No turfs found',
        subtitle: 'Try adjusting your filters, location or search terms.',
      },
      'no-bookings': {
        icon: 'calendar-x',
        title: 'No bookings yet',
        subtitle: 'Your completed and upcoming bookings will show up here.',
      },
      'no-favorites': {
        icon: 'heart-off',
        title: 'No favorites saved',
        subtitle: 'Tap the heart icon on any turf to access it quickly later.',
      },
      'no-reviews': {
        icon: 'message-square-off',
        title: 'No reviews yet',
        subtitle: 'Be the first to review this turf and share your play experience!',
      },
      'offline': {
        icon: 'wifi-off',
        title: 'No Internet Connection',
        subtitle: 'Please check your connectivity and try refreshing.',
      },
      'error': {
        icon: 'alert-triangle',
        title: 'Something went wrong',
        subtitle: 'We encountered an error loading this content. Please try again.',
      }
    }[preset] || {
      icon: 'info',
      title: 'No content available',
      subtitle: 'There is nothing to display here at the moment.'
    };

    const finalTitle = title || config.title;
    const finalSubtitle = subtitle || config.subtitle;

    const actionHtml = action
      ? `
        <button 
          class="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-xl bg-turf-500 hover:bg-turf-600 text-white font-semibold text-sm transition-all shadow-md shadow-turf-500/20 btn-press"
          id="empty-action-btn"
        >
          ${action.icon ? `<i data-lucide="${action.icon}" class="w-4 h-4"></i>` : ''}
          <span>${action.label}</span>
        </button>
      `
      : '';

    const presetColor = preset === 'error' ? 'text-red-500 bg-red-50 dark:bg-red-500/10' : 'text-gray-400 bg-gray-50 dark:bg-navy-light/40';

    return `
      <div class="flex flex-col items-center justify-center text-center px-6 py-12 max-w-sm mx-auto">
        <!-- Icon Shell with subtle pulses for dynamic feel -->
        <div class="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 ${presetColor}">
          <i data-lucide="${config.icon}" class="w-8 h-8 stroke-[1.5]"></i>
        </div>
        
        <!-- Typography -->
        <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-2">${finalTitle}</h3>
        <p class="text-sm text-gray-500 dark:text-gray-400 leading-relaxed mb-6">${finalSubtitle}</p>
        
        <!-- Call to Action -->
        ${actionHtml}
      </div>
    `;
  },

  /**
   * Attach action click listener
   * @param {HTMLElement|string} rootElement - Page container containing the empty state
   * @param {Function} onClick - Action handler
   */
  attachEvents(rootElement, onClick) {
    const root = typeof rootElement === 'string' ? document.querySelector(rootElement) : rootElement;
    if (!root || !onClick) return;

    const btn = root.querySelector('#empty-action-btn');
    btn?.addEventListener('click', onClick);
  }
};

export default EmptyState;
