// ─── Bottom Sheet Modal System ────────────────────────────────────────────────
// Slides up from bottom with overlay, drag handle, and swipe-to-dismiss

let modalStack = [];

export const Modal = {
  /**
   * Open a bottom sheet modal
   * @param {Object} options
   * @param {string} [options.title] - Modal title
   * @param {string|HTMLElement} options.content - HTML content or element
   * @param {Array} [options.actions] - [{label, onClick, variant: 'primary'|'secondary'|'danger'}]
   * @param {string} [options.height='auto'] - 'auto' | 'half' | 'full'
   * @param {boolean} [options.dismissible=true] - Can close by tapping overlay/swiping
   * @param {Function} [options.onClose] - Callback when modal closes
   * @returns {string} Modal ID for programmatic close
   */
  open({ title, content, actions = [], height = 'auto', dismissible = true, onClose = null }) {
    const container = document.getElementById('modal-container');
    if (!container) return null;

    const id = `modal-${Date.now()}`;
    container.style.pointerEvents = 'auto';

    const heightClass = {
      auto: 'max-h-[85vh]',
      half: 'h-[50vh]',
      full: 'h-[95vh]',
    }[height] || 'max-h-[85vh]';

    const wrapper = document.createElement('div');
    wrapper.id = id;
    wrapper.className = 'fixed inset-0 z-[80] flex items-end justify-center';

    wrapper.innerHTML = `
      <!-- Overlay -->
      <div class="modal-overlay absolute inset-0" id="${id}-overlay"></div>
      
      <!-- Sheet -->
      <div class="modal-sheet relative w-full max-w-lg bg-white dark:bg-navy rounded-t-[1.5rem] ${heightClass} overflow-hidden flex flex-col z-10" id="${id}-sheet">
        <!-- Drag Handle -->
        <div class="flex justify-center pt-3 pb-2 cursor-grab" id="${id}-handle">
          <div class="w-10 h-1 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
        </div>
        
        ${title ? `
        <div class="px-5 pb-3 border-b border-gray-100 dark:border-white/5">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">${title}</h3>
        </div>` : ''}
        
        <!-- Content -->
        <div class="flex-1 overflow-y-auto px-5 py-4" id="${id}-content">
          ${typeof content === 'string' ? content : ''}
        </div>
        
        ${actions.length > 0 ? `
        <div class="px-5 py-4 border-t border-gray-100 dark:border-white/5 flex gap-3 pb-safe-b">
          ${actions.map((action, i) => {
            const variantClass = {
              primary:   'bg-turf-500 hover:bg-turf-600 text-white',
              secondary: 'bg-gray-100 dark:bg-navy-light hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300',
              danger:    'bg-red-500 hover:bg-red-600 text-white',
            }[action.variant || 'secondary'];
            return `<button class="flex-1 py-3 rounded-xl font-semibold text-sm transition-colors btn-press ${variantClass}" id="${id}-action-${i}">${action.label}</button>`;
          }).join('')}
        </div>` : ''}
      </div>
    `;

    container.appendChild(wrapper);

    // If content is an HTMLElement, append it
    if (content instanceof HTMLElement) {
      wrapper.querySelector(`#${id}-content`).appendChild(content);
    }

    // Initialize Lucide icons
    if (window.lucide) lucide.createIcons({ nodes: [wrapper] });

    // ─── Event Handlers ─────────────────────────────────────────────────

    // Overlay click
    if (dismissible) {
      wrapper.querySelector(`#${id}-overlay`).addEventListener('click', () => this.close(id));
    }

    // Action buttons
    actions.forEach((action, i) => {
      wrapper.querySelector(`#${id}-action-${i}`)?.addEventListener('click', () => {
        if (action.onClick) action.onClick();
        if (action.closeOnClick !== false) this.close(id);
      });
    });

    // Swipe down to dismiss
    if (dismissible) {
      const sheet = wrapper.querySelector(`#${id}-sheet`);
      let startY = 0;
      let currentY = 0;
      let isDragging = false;

      const handle = wrapper.querySelector(`#${id}-handle`);
      handle.addEventListener('touchstart', (e) => {
        startY = e.touches[0].clientY;
        isDragging = true;
        sheet.style.transition = 'none';
      }, { passive: true });

      document.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        currentY = e.touches[0].clientY - startY;
        if (currentY > 0) {
          sheet.style.transform = `translateY(${currentY}px)`;
        }
      }, { passive: true });

      document.addEventListener('touchend', () => {
        if (!isDragging) return;
        isDragging = false;
        sheet.style.transition = 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
        if (currentY > 100) {
          this.close(id);
        } else {
          sheet.style.transform = 'translateY(0)';
        }
        currentY = 0;
      });
    }

    // Store modal info
    modalStack.push({ id, onClose });

    // Escape key
    const escHandler = (e) => {
      if (e.key === 'Escape' && dismissible) {
        this.close(id);
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);

    return id;
  },

  /** Close a specific modal or the top one */
  close(id = null) {
    const container = document.getElementById('modal-container');
    if (!container) return;

    if (!id && modalStack.length > 0) {
      id = modalStack[modalStack.length - 1].id;
    }
    if (!id) return;

    const wrapper = document.getElementById(id);
    if (!wrapper) return;

    // Animate out
    const sheet = wrapper.querySelector(`[id$="-sheet"]`);
    const overlay = wrapper.querySelector(`[id$="-overlay"]`);
    if (sheet) sheet.classList.add('modal-sheet-exit');
    if (overlay) overlay.style.opacity = '0';

    setTimeout(() => {
      wrapper.remove();
      // Cleanup
      const idx = modalStack.findIndex((m) => m.id === id);
      if (idx !== -1) {
        const modal = modalStack.splice(idx, 1)[0];
        if (modal.onClose) modal.onClose();
      }
      // Reset pointer events if no more modals
      if (modalStack.length === 0) {
        container.style.pointerEvents = 'none';
      }
    }, 300);
  },

  /** Close all modals */
  closeAll() {
    modalStack.forEach((m) => this.close(m.id));
  },

  /** Check if any modal is open */
  isOpen() {
    return modalStack.length > 0;
  },
};

export default Modal;
