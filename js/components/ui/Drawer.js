// ─── Slide-from-Right Drawer System ───────────────────────────────────────────
// Used primarily for filter panels and side settings menu on mobile

let activeDrawers = [];

export const Drawer = {
  /**
   * Open a slide-from-right drawer
   * @param {Object} options
   * @param {string} [options.title] - Drawer title
   * @param {string|HTMLElement} options.content - HTML content or element
   * @param {Array} [options.actions] - [{label, onClick, variant}]
   * @param {boolean} [options.dismissible=true] - Dismiss on backdrop click
   * @param {Function} [options.onClose] - Close callback
   * @returns {string} Drawer ID
   */
  open({ title, content, actions = [], dismissible = true, onClose = null }) {
    const container = document.getElementById('drawer-container');
    if (!container) return null;

    const id = `drawer-${Date.now()}`;
    container.style.pointerEvents = 'auto';

    const wrapper = document.createElement('div');
    wrapper.id = id;
    wrapper.className = 'fixed inset-0 z-[80] flex justify-end';

    wrapper.innerHTML = `
      <!-- Overlay Backdrop -->
      <div class="drawer-overlay absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 opacity-0" id="${id}-overlay"></div>
      
      <!-- Drawer Panel -->
      <div class="drawer-panel relative w-[85%] max-w-sm h-full bg-white dark:bg-navy shadow-2xl flex flex-col z-10 translate-x-full transition-transform duration-300 ease-out" id="${id}-panel">
        
        <!-- Header -->
        <div class="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/5 pt-safe">
          <h3 class="text-lg font-bold text-gray-900 dark:text-white">${title || ''}</h3>
          <button class="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-navy-light btn-press" id="${id}-close">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        
        <!-- Scrollable Content -->
        <div class="flex-1 overflow-y-auto px-5 py-4" id="${id}-content">
          ${typeof content === 'string' ? content : ''}
        </div>
        
        <!-- Actions footer -->
        ${actions.length > 0 ? `
        <div class="px-5 py-4 border-t border-gray-100 dark:border-white/5 flex gap-3 bg-gray-50 dark:bg-navy-dark/30 pb-safe-b">
          ${actions.map((action, i) => {
            const variantClass = {
              primary: 'bg-turf-500 hover:bg-turf-600 text-white',
              secondary: 'bg-gray-100 dark:bg-navy-light hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300',
              danger: 'bg-red-500 hover:bg-red-600 text-white',
            }[action.variant || 'secondary'];
            return `<button class="flex-1 py-3 rounded-xl font-semibold text-sm transition-all btn-press ${variantClass}" id="${id}-action-${i}">${action.label}</button>`;
          }).join('')}
        </div>` : ''}
      </div>
    `;

    container.appendChild(wrapper);

    if (content instanceof HTMLElement) {
      wrapper.querySelector(`#${id}-content`).appendChild(content);
    }

    // Initialize Lucide icons
    if (window.lucide) {
      lucide.createIcons({ nodes: [wrapper] });
    }

    const overlay = wrapper.querySelector(`#${id}-overlay`);
    const panel = wrapper.querySelector(`#${id}-panel`);

    // Trigger animations in the next frame
    requestAnimationFrame(() => {
      overlay.classList.remove('opacity-0');
      panel.classList.remove('translate-x-full');
    });

    // Event listeners
    if (dismissible) {
      overlay.addEventListener('click', () => this.close(id));
    }
    wrapper.querySelector(`#${id}-close`).addEventListener('click', () => this.close(id));

    actions.forEach((action, i) => {
      wrapper.querySelector(`#${id}-action-${i}`)?.addEventListener('click', () => {
        if (action.onClick) action.onClick();
        if (action.closeOnClick !== false) this.close(id);
      });
    });

    activeDrawers.push({ id, onClose });

    // Escape Key listener
    const escHandler = (e) => {
      if (e.key === 'Escape' && dismissible) {
        this.close(id);
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);

    return id;
  },

  /**
   * Close a specific drawer or the top one
   * @param {string} [id=null]
   */
  close(id = null) {
    const container = document.getElementById('drawer-container');
    if (!container) return;

    if (!id && activeDrawers.length > 0) {
      id = activeDrawers[activeDrawers.length - 1].id;
    }
    if (!id) return;

    const wrapper = document.getElementById(id);
    if (!wrapper) return;

    const overlay = wrapper.querySelector(`#${id}-overlay`);
    const panel = wrapper.querySelector(`#${id}-panel`);

    // Animate out
    if (panel) panel.classList.add('translate-x-full');
    if (overlay) overlay.classList.add('opacity-0');

    setTimeout(() => {
      wrapper.remove();
      const idx = activeDrawers.findIndex((d) => d.id === id);
      if (idx !== -1) {
        const drawer = activeDrawers.splice(idx, 1)[0];
        if (drawer.onClose) drawer.onClose();
      }
      if (activeDrawers.length === 0) {
        container.style.pointerEvents = 'none';
      }
    }, 300);
  },

  /** Close all open drawers */
  closeAll() {
    activeDrawers.forEach((d) => this.close(d.id));
  },

  /** Check if any drawer is open */
  isOpen() {
    return activeDrawers.length > 0;
  }
};

export default Drawer;
