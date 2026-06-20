// ─── Toast Notification System ────────────────────────────────────────────────
// Stacked toasts with auto-dismiss, swipe-to-dismiss, and progress bar

const MAX_TOASTS = 3;
let toastQueue = [];
let toastId = 0;

const TOAST_ICONS = {
  success: 'check-circle',
  error:   'x-circle',
  warning: 'alert-triangle',
  info:    'info',
};

const TOAST_COLORS = {
  success: { bg: 'bg-emerald-500', text: 'text-white', progress: 'bg-emerald-300' },
  error:   { bg: 'bg-red-500',     text: 'text-white', progress: 'bg-red-300' },
  warning: { bg: 'bg-amber-500',   text: 'text-white', progress: 'bg-amber-300' },
  info:    { bg: 'bg-blue-500',    text: 'text-white', progress: 'bg-blue-300' },
};

export const Toast = {
  /**
   * Show a toast notification
   * @param {Object} options
   * @param {string} options.message - Toast message
   * @param {string} [options.type='info'] - 'success' | 'error' | 'warning' | 'info'
   * @param {number} [options.duration=3000] - Auto-dismiss duration in ms
   * @param {string} [options.action] - Optional action button text
   * @param {Function} [options.onAction] - Action button callback
   */
  show({ message, type = 'info', duration = 3000, action = null, onAction = null }) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const id = ++toastId;
    const colors = TOAST_COLORS[type] || TOAST_COLORS.info;
    const icon = TOAST_ICONS[type] || 'info';

    const toast = document.createElement('div');
    toast.id = `toast-${id}`;
    toast.className = `pointer-events-auto w-[calc(100%-2rem)] max-w-sm ${colors.bg} ${colors.text} rounded-2xl shadow-2xl overflow-hidden toast-enter mb-2`;
    toast.style.cssText = `--toast-duration: ${duration}ms;`;
    toast.setAttribute('role', 'alert');

    toast.innerHTML = `
      <div class="flex items-center gap-3 px-4 py-3">
        <i data-lucide="${icon}" class="w-5 h-5 flex-shrink-0"></i>
        <p class="flex-1 text-sm font-medium leading-snug">${message}</p>
        ${action ? `<button class="text-xs font-bold uppercase tracking-wider opacity-90 hover:opacity-100 flex-shrink-0 px-2 py-1 rounded-lg hover:bg-white/20 transition-colors" id="toast-action-${id}">${action}</button>` : ''}
        <button class="opacity-60 hover:opacity-100 flex-shrink-0 p-0.5" id="toast-close-${id}">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>
      <div class="h-0.5 ${colors.progress} toast-progress" style="--toast-duration: ${duration}ms;"></div>
    `;

    // Add swipe-to-dismiss
    let startX = 0;
    toast.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    toast.addEventListener('touchmove', (e) => {
      const diff = e.touches[0].clientX - startX;
      if (diff > 0) {
        toast.style.transform = `translateX(${diff}px)`;
        toast.style.opacity = Math.max(0, 1 - diff / 200);
      }
    }, { passive: true });
    toast.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].clientX - startX;
      if (diff > 80) {
        this._dismiss(toast);
      } else {
        toast.style.transform = '';
        toast.style.opacity = '';
      }
    });

    // Manage queue
    const existing = container.querySelectorAll('[id^="toast-"]');
    if (existing.length >= MAX_TOASTS) {
      this._dismiss(existing[existing.length - 1]);
    }

    container.prepend(toast);
    if (window.lucide) lucide.createIcons({ nodes: [toast] });

    // Close button
    toast.querySelector(`#toast-close-${id}`)?.addEventListener('click', () => this._dismiss(toast));
    
    // Action button
    if (action && onAction) {
      toast.querySelector(`#toast-action-${id}`)?.addEventListener('click', () => {
        onAction();
        this._dismiss(toast);
      });
    }

    // Auto-dismiss
    setTimeout(() => this._dismiss(toast), duration);

    return id;
  },

  _dismiss(toast) {
    if (!toast || !toast.parentNode) return;
    toast.classList.remove('toast-enter');
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 300);
  },

  // Convenience methods
  success(message, duration) { return this.show({ message, type: 'success', duration }); },
  error(message, duration)   { return this.show({ message, type: 'error', duration: duration || 4000 }); },
  warning(message, duration) { return this.show({ message, type: 'warning', duration }); },
  info(message, duration)    { return this.show({ message, type: 'info', duration }); },
};

export const toast = Toast;
export default Toast;
