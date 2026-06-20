// ─── TurfMate SPA Hash Router ─────────────────────────────────────────────────
// Hash-based routing with guards, params, transitions, and history management

import store from '../store/store.js';
import { ROLES } from '../config/constants.js';

// ─── Route Definitions ───────────────────────────────────────────────────────
const routes = [
  // Public
  { path: '/',                       page: 'splash',           auth: false, role: null,                    hideNav: true },
  { path: '/home',                   page: 'home',             auth: false, role: null },
  { path: '/explore',                page: 'explore',          auth: false, role: null },
  { path: '/turf/:id',               page: 'turf-detail',      auth: false, role: null,                    hideNav: true },
  { path: '/auth',                   page: 'auth',             auth: false, role: null,                    hideNav: true },
  { path: '/onboarding',             page: 'onboarding',       auth: false, role: null,                    hideNav: true },
  // Customer (auth required)
  { path: '/booking/:id/detail',     page: 'booking-detail',   auth: true,  role: null,                    hideNav: true },
  { path: '/booking/:turfId/:sport', page: 'booking-flow',     auth: true,  role: 'customer|owner|admin',  hideNav: true },
  { path: '/payment/:bookingId',     page: 'payment',          auth: true,  role: null,                    hideNav: true },
  { path: '/booking-success/:id',    page: 'booking-success',  auth: true,  role: null,                    hideNav: true },
  { path: '/my-bookings',            page: 'my-bookings',      auth: true,  role: null },
  { path: '/favorites',              page: 'favorites',        auth: true,  role: null },
  { path: '/notifications',          page: 'notifications',    auth: true,  role: null },
  { path: '/loyalty',                page: 'loyalty',          auth: true,  role: null },
  { path: '/profile',                page: 'profile',          auth: true,  role: null },
  { path: '/review/:bookingId',      page: 'review',           auth: true,  role: 'customer',              hideNav: true },
  // Owner
  { path: '/owner/dashboard',        page: 'owner-dashboard',  auth: true,  role: 'owner|admin' },
  { path: '/owner/turfs',            page: 'owner-turfs',      auth: true,  role: 'owner|admin' },
  { path: '/owner/turf/new',         page: 'turf-editor',      auth: true,  role: 'owner|admin',           hideNav: true },
  { path: '/owner/turf/:id/edit',    page: 'turf-editor',      auth: true,  role: 'owner|admin',           hideNav: true },
  { path: '/owner/turf/:id/pricing', page: 'owner-pricing',    auth: true,  role: 'owner|admin',           hideNav: true },
  { path: '/owner/slots/:turfId',    page: 'slot-manager',     auth: true,  role: 'owner|admin',           hideNav: true },
  { path: '/owner/bookings',         page: 'owner-bookings',   auth: true,  role: 'owner|admin' },
  { path: '/owner/analytics',        page: 'owner-analytics',  auth: true,  role: 'owner|admin' },
  { path: '/owner/profile',          page: 'owner-profile',    auth: true,  role: 'owner|admin' },
  // Admin
  { path: '/admin/dashboard',        page: 'admin-dashboard',  auth: true,  role: 'admin' },
  { path: '/admin/approvals',        page: 'turf-approval',    auth: true,  role: 'admin' },
  { path: '/admin/turfs',            page: 'all-turfs',        auth: true,  role: 'admin' },
  { path: '/admin/users',            page: 'all-users',        auth: true,  role: 'admin' },
  { path: '/admin/bookings',         page: 'all-bookings',     auth: true,  role: 'admin' },
  { path: '/admin/revenue',          page: 'revenue-report',   auth: true,  role: 'admin' },
  { path: '/admin/banners',          page: 'banners',          auth: true,  role: 'admin' },
  { path: '/admin/settings',         page: 'admin-settings',   auth: true,  role: 'admin' },
];

// ─── Page Import Map ──────────────────────────────────────────────────────────
const pageImports = {
  'splash':           () => import('../pages/SplashPage.js'),
  'onboarding':       () => import('../pages/OnboardingPage.js'),
  'auth':             () => import('../pages/AuthPage.js'),
  'home':             () => import('../pages/customer/HomePage.js'),
  'explore':          () => import('../pages/customer/ExplorePage.js'),
  'turf-detail':      () => import('../pages/customer/TurfDetailPage.js'),
  'booking-flow':     () => import('../pages/customer/BookingFlowPage.js?v=1.0.3'),
  'payment':          () => import('../pages/customer/PaymentPage.js?v=1.0.1'),
  'booking-success':  () => import('../pages/customer/BookingSuccessPage.js'),
  'my-bookings':      () => import('../pages/customer/MyBookingsPage.js?v=1.0.2'),
  'booking-detail':   () => import('../pages/customer/BookingDetailPage.js'),
  'favorites':        () => import('../pages/customer/FavoritesPage.js'),
  'notifications':    () => import('../pages/customer/NotificationsPage.js'),
  'loyalty':          () => import('../pages/customer/LoyaltyPage.js'),
  'profile':          () => import('../pages/customer/ProfilePage.js'),
  'review':           () => import('../pages/customer/ReviewPage.js'),
  'owner-dashboard':  () => import('../pages/owner/OwnerDashboardPage.js?v=1.0.2'),
  'owner-turfs':      () => import('../pages/owner/OwnerTurfsPage.js'),
  'turf-editor':      () => import('../pages/owner/TurfEditorPage.js'),
  'owner-pricing':    () => import('../pages/owner/OwnerPricingPage.js'),
  'slot-manager':     () => import('../pages/owner/SlotManagerPage.js'),
  'owner-bookings':   () => import('../pages/owner/OwnerBookingsPage.js?v=1.0.1'),
  'owner-analytics':  () => import('../pages/owner/OwnerAnalyticsPage.js'),
  'owner-profile':    () => import('../pages/owner/OwnerProfilePage.js'),
  'admin-dashboard':  () => import('../pages/admin/AdminDashboardPage.js'),
  'turf-approval':    () => import('../pages/admin/TurfApprovalPage.js'),
  'all-turfs':        () => import('../pages/admin/AllTurfsPage.js'),
  'all-users':        () => import('../pages/admin/AllUsersPage.js'),
  'all-bookings':     () => import('../pages/admin/AllBookingsPage.js'),
  'revenue-report':   () => import('../pages/admin/RevenueReportPage.js'),
  'banners':          () => import('../pages/admin/BannersPage.js'),
  'admin-settings':   () => import('../pages/admin/AdminSettingsPage.js'),
};

// ─── Router Class ─────────────────────────────────────────────────────────────
class Router {
  constructor() {
    this.params = {};
    this.query = {};
    this.currentRoute = null;
    this.currentPage = null;
    this._history = [];
    this._currentCleanup = null;
    this._isTransitioning = false;
  }

  /** Initialize the router */
  init() {
    window.addEventListener('hashchange', () => this._onRouteChange());
    // Handle initial route
    this._onRouteChange();
  }

  /** Navigate to a hash path */
  navigate(path, options = {}) {
    const { replace = false, direction = 'forward' } = options;
    store.set('pageDirection', direction);

    if (replace) {
      window.location.replace(`#${path}`);
    } else {
      this._history.push(this._getCurrentHash());
      window.location.hash = path;
    }
  }

  /** Go back in history */
  back() {
    if (this._history.length > 0) {
      store.set('pageDirection', 'back');
      const prev = this._history.pop();
      window.location.hash = prev;
    } else {
      this.navigate('/home', { replace: true });
    }
  }

  /** Replace current route without adding to history */
  replace(path) {
    this.navigate(path, { replace: true });
  }

  // ─── Internal ───────────────────────────────────────────────────────────

  _getCurrentHash() {
    return window.location.hash.slice(1) || '/';
  }

  async _onRouteChange() {
    if (this._isTransitioning) return;

    const hash = this._getCurrentHash();
    const [pathname, queryString] = hash.split('?');

    // Parse query string
    this.query = {};
    if (queryString) {
      queryString.split('&').forEach((pair) => {
        const [key, val] = pair.split('=');
        this.query[decodeURIComponent(key)] = decodeURIComponent(val || '');
      });
    }

    // Match route
    const match = this._matchRoute(pathname);
    if (!match) {
      console.warn(`[Router] No route matched: ${pathname}`);
      this.navigate('/home', { replace: true });
      return;
    }

    const { route, params } = match;
    this.params = params;
    this.currentRoute = route;

    // ─── Route Guards ───────────────────────────────────────────────────

    // Auth guard
    if (route.auth && !store.get('isAuthenticated')) {
      // Wait for auth to finish loading
      if (store.get('isAuthLoading')) {
        // Defer — auth state listener will re-trigger routing
        return;
      }
      this.navigate('/auth', { replace: true });
      return;
    }

    // Role guard
    if (route.role) {
      const userRole = store.get('userProfile')?.role || 'customer';
      const allowedRoles = route.role.split('|');
      if (!allowedRoles.includes(userRole)) {
        console.warn(`[Router] Access denied. Role "${userRole}" not in [${route.role}]`);
        this.navigate('/home', { replace: true });
        return;
      }
    }

    // ─── Load & Render Page ─────────────────────────────────────────────

    this._isTransitioning = true;
    const appContainer = document.getElementById('app');
    const bottomNav = document.getElementById('bottom-nav');

    try {
      // Cleanup previous page
      if (this._currentCleanup) {
        try { this._currentCleanup(); } catch (e) { console.error('[Router] Cleanup error:', e); }
        this._currentCleanup = null;
      }

      // Page transition animation
      const direction = store.get('pageDirection') || 'forward';
      const enterClass = direction === 'back' ? 'page-enter-left' : 'page-enter-right';
      const exitClass = direction === 'back' ? 'page-exit-right' : 'page-exit-left';

      // Animate out
      appContainer.classList.add(exitClass);
      await this._wait(150);
      
      // Load page module
      const importFn = pageImports[route.page];
      if (!importFn) {
        appContainer.innerHTML = `<div class="flex items-center justify-center h-screen text-gray-500">Page not found: ${route.page}</div>`;
        this._isTransitioning = false;
        return;
      }

      const module = await importFn();
      const renderFn = module.default || module[Object.keys(module)[0]];

      // Clear and render
      appContainer.classList.remove(exitClass);
      appContainer.innerHTML = '';
      
      const result = await renderFn(appContainer, this.params, this.query);
      this._currentCleanup = typeof result === 'function' ? result : null;

      // Animate in
      appContainer.classList.add(enterClass);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          appContainer.classList.remove(enterClass);
        });
      });

      // Update store
      store.batch({
        previousPage: store.get('activePage'),
        activePage: route.page,
      });

      // Show/hide bottom nav
      if (bottomNav) {
        bottomNav.style.display = route.hideNav ? 'none' : 'flex';
      }

      // Scroll to top
      window.scrollTo(0, 0);

    } catch (error) {
      console.error(`[Router] Failed to load page "${route.page}":`, error);
      appContainer.innerHTML = `
        <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center">
          <div class="text-6xl">😕</div>
          <h2 class="text-xl font-semibold text-gray-800 dark:text-gray-200">Something went wrong</h2>
          <p class="text-gray-500">${error.message}</p>
          <button onclick="location.hash='#/home'" class="px-6 py-3 bg-emerald-500 text-white rounded-xl font-medium">Go Home</button>
        </div>
      `;
    } finally {
      this._isTransitioning = false;
    }
  }

  _matchRoute(pathname) {
    for (const route of routes) {
      const params = this._extractParams(route.path, pathname);
      if (params !== null) {
        return { route, params };
      }
    }
    return null;
  }

  _extractParams(pattern, pathname) {
    const patternParts = pattern.split('/').filter(Boolean);
    const pathParts = pathname.split('/').filter(Boolean);

    if (patternParts.length !== pathParts.length) {
      // Special case: root '/' matches empty path
      if (pattern === '/' && pathParts.length === 0) return {};
      return null;
    }

    const params = {};
    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i].startsWith(':')) {
        params[patternParts[i].slice(1)] = decodeURIComponent(pathParts[i]);
      } else if (patternParts[i] !== pathParts[i]) {
        return null;
      }
    }
    return params;
  }

  _wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// ─── Singleton Export ─────────────────────────────────────────────────────────
export const router = new Router();
export default router;
