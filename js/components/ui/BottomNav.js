// ─── Bottom Tab Navigation Component ──────────────────────────────────────────
// Responsive tab navigation routing with dynamic roles, active styling, and badge notifications

import { store } from '../../store/store.js';

export const BottomNav = {
  /** Initialize Bottom Navigation bar */
  init() {
    const nav = document.getElementById('bottom-nav');
    if (!nav) return;

    const render = () => {
      const profile = store.get('userProfile');
      const role = profile?.role || 'customer';
      const activePage = store.get('activePage');
      const unreadCount = store.get('unreadNotifCount') || 0;
      const bookingCount = store.get('upcomingBookingCount') || 0;

      // Define tab lists depending on user role
      let tabs = [];
      if (role === 'admin') {
        tabs = [
          { id: 'home',            icon: 'home',       label: 'Home',      route: '/home' },
          { id: 'explore',         icon: 'search',     label: 'Explore',   route: '/explore' },
          { id: 'admin-dashboard', icon: 'shield',     label: 'Admin',     route: '/admin/dashboard' },
          { id: 'profile',         icon: 'user',       label: 'Profile',   route: '/profile' },
        ];
      } else if (role === 'owner') {
        tabs = [
          { id: 'home',             icon: 'home',       label: 'Home',      route: '/home' },
          { id: 'explore',          icon: 'search',     label: 'Explore',   route: '/explore' },
          { id: 'owner-dashboard',  icon: 'layout-dashboard', label: 'Dashboard', route: '/owner/dashboard' },
          { id: 'profile',          icon: 'user',       label: 'Profile',   route: '/profile' },
        ];
      } else {
        tabs = [
          { id: 'home',        icon: 'home',     label: 'Home',     route: '/home' },
          { id: 'explore',     icon: 'search',   label: 'Explore',  route: '/explore' },
          { id: 'my-bookings', icon: 'calendar', label: 'Bookings', route: '/my-bookings', badge: bookingCount },
          { id: 'profile',     icon: 'user',     label: 'Profile',  route: '/profile',     badge: unreadCount },
        ];
      }

      // Hide navigation on certain pages where app-like isolation is needed (e.g. Auth, Booking Steps, Onboarding)
      const hiddenPages = ['splash', 'onboarding', 'auth', 'booking-flow', 'payment', 'booking-success', 'review'];
      if (hiddenPages.includes(activePage)) {
        nav.classList.add('translate-y-full');
        nav.style.display = 'none';
        return;
      } else {
        nav.style.display = 'block';
        setTimeout(() => nav.classList.remove('translate-y-full'), 50);
      }

      nav.innerHTML = `
        <nav class="flex items-center justify-around w-full max-w-md mx-auto py-2 px-2">
          ${tabs.map((tab) => {
            const isActive = activePage === tab.id;
            return `
              <button 
                onclick="window.location.hash='#${tab.route}'"
                class="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all duration-200 relative btn-press
                  ${isActive ? 'text-turf-500' : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'}"
                id="nav-${tab.id}"
              >
                <div class="relative">
                  <i data-lucide="${tab.icon}" class="w-5 h-5" ${isActive ? 'stroke-width="2.5"' : ''}></i>
                  ${tab.badge ? `<span class="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-accent rounded-full">${tab.badge}</span>` : ''}
                </div>
                <span class="text-[10px] font-medium ${isActive ? 'font-semibold' : ''}">${tab.label}</span>
                ${isActive ? '<div class="absolute -bottom-1 w-4 h-1 bg-turf-500 rounded-full"></div>' : ''}
              </button>
            `;
          }).join('')}
        </nav>
      `;

      if (window.lucide) {
        lucide.createIcons({ nodes: [nav] });
      }
    };

    // Render initially and subscribe to relevant store state changes
    render();
    store.subscribe('activePage', render);
    store.subscribe('userProfile', render);
    store.subscribe('unreadNotifCount', render);
    store.subscribe('upcomingBookingCount', render);
  }
};

export default BottomNav;
