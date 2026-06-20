// ─── Contextual Top Bar ───────────────────────────────────────────────────────
import store from '../../store/store.js';
import router from '../../router/router.js';

/**
 * TopBar — Contextual header per page
 * @param {Object} options
 * @param {string} options.variant - 'home' | 'detail' | 'simple'
 * @param {string} [options.title] - Page title (for detail/simple)
 * @param {boolean} [options.showBack=false] - Show back button
 * @param {boolean} [options.showSearch=false] - Show search icon
 * @param {boolean} [options.showBell=false] - Show notification bell
 * @param {boolean} [options.showShare=false] - Show share button
 * @param {boolean} [options.showFav=false] - Show favorite heart
 * @param {string} [options.favId] - Turf ID for favorite toggle
 * @param {boolean} [options.transparent=false] - Transparent background
 * @param {Array} [options.actions] - [{icon, onClick, id}]
 */
export function TopBar(options = {}) {
  const {
    variant = 'simple',
    title = '',
    showBack = false,
    showSearch = false,
    showBell = false,
    showShare = false,
    showFav = false,
    favId = null,
    transparent = false,
    actions = [],
  } = options;

  const district = store.get('selectedDistrict') || 'Select Location';
  const unreadCount = store.get('unreadNotifCount') || 0;
  const bgClass = transparent 
    ? 'bg-transparent' 
    : 'glass border-b border-gray-200/50 dark:border-white/5';

  if (variant === 'home') {
    return `
      <header class="sticky top-0 z-40 ${bgClass} px-4 py-3" style="padding-top: max(env(safe-area-inset-top), 12px);">
        <div class="flex items-center justify-between">
          <!-- Location Picker -->
          <button class="flex items-center gap-1.5 group" id="topbar-location-btn">
            <i data-lucide="map-pin" class="w-4 h-4 text-turf-500"></i>
            <div class="text-left">
              <p class="text-[10px] text-gray-400 font-medium">Location</p>
              <p class="text-sm font-semibold text-gray-800 dark:text-white flex items-center gap-1">
                ${district}
                <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-gray-400 group-hover:text-turf-500 transition-colors"></i>
              </p>
            </div>
          </button>
          
          <!-- Right Actions -->
          <div class="flex items-center gap-2">
            ${showSearch ? `
              <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-navy-light transition-colors btn-press" onclick="location.hash='#/explore'" id="topbar-search-btn">
                <i data-lucide="search" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
              </button>
            ` : ''}
            ${showBell ? `
              <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-navy-light transition-colors relative btn-press" onclick="location.hash='#/notifications'" id="topbar-bell-btn">
                <i data-lucide="bell" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
                ${unreadCount > 0 ? `<span class="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-accent rounded-full border-2 border-white dark:border-navy"></span>` : ''}
              </button>
            ` : ''}
          </div>
        </div>
      </header>
    `;
  }

  if (variant === 'detail') {
    return `
      <header class="sticky top-0 z-40 ${bgClass} px-2 py-2" style="padding-top: max(env(safe-area-inset-top), 8px);">
        <div class="flex items-center justify-between">
          <!-- Back Button -->
          <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-navy-light transition-colors btn-press" id="topbar-back-btn">
            <i data-lucide="arrow-left" class="w-5 h-5 text-gray-700 dark:text-gray-200"></i>
          </button>
          
          <h1 class="text-base font-semibold text-gray-800 dark:text-white truncate max-w-[200px]">${title}</h1>
          
          <!-- Right Actions -->
          <div class="flex items-center gap-1">
            ${showShare ? `
              <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-navy-light transition-colors btn-press" id="topbar-share-btn">
                <i data-lucide="share-2" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
              </button>
            ` : ''}
            ${showFav ? `
              <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-navy-light transition-colors btn-press" id="topbar-fav-btn">
                <i data-lucide="heart" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
              </button>
            ` : ''}
            ${actions.map((a) => `
              <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-navy-light transition-colors btn-press" id="${a.id || ''}">
                <i data-lucide="${a.icon}" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
              </button>
            `).join('')}
          </div>
        </div>
      </header>
    `;
  }

  // Simple variant
  return `
    <header class="sticky top-0 z-40 ${bgClass} px-2 py-2" style="padding-top: max(env(safe-area-inset-top), 8px);">
      <div class="flex items-center gap-3">
        ${showBack ? `
          <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-navy-light transition-colors btn-press" id="topbar-back-btn">
            <i data-lucide="arrow-left" class="w-5 h-5 text-gray-700 dark:text-gray-200"></i>
          </button>
        ` : ''}
        <h1 class="flex-1 text-lg font-semibold text-gray-800 dark:text-white">${title}</h1>
        ${actions.map((a) => `
          <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-navy-light transition-colors btn-press" id="${a.id || ''}">
            <i data-lucide="${a.icon}" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
          </button>
        `).join('')}
      </div>
    </header>
  `;
}

/** Attach back button handler after rendering */
export function attachTopBarHandlers() {
  document.getElementById('topbar-back-btn')?.addEventListener('click', () => router.back());
}

export default TopBar;
