// ─── TurfMate App Entry Point ─────────────────────────────────────────────────
// Boot sequence: Splash → Firebase Init → Auth Listener → Router Init

import { initFirebase, getAuth, dbGet } from './config/firebase.js';
import { seedDatabaseIfNeeded } from './config/seeder.js';
import { store } from './store/store.js';
import { router } from './router/router.js';
import { BottomNav } from './components/ui/BottomNav.js';

// ─── Boot Sequence ────────────────────────────────────────────────────────────
async function boot() {
  console.log('[TurfMate] 🚀 Booting...');

  // 1. Show splash
  showSplash();

  // 2. Initialize Firebase
  try {
    initFirebase();
    console.log('[TurfMate] ✅ Firebase initialized');
    await seedDatabaseIfNeeded();
  } catch (err) {
    console.error('[TurfMate] ❌ Firebase init failed:', err);
  }

  // 3. Apply saved theme
  applyTheme(store.get('theme'));
  store.subscribe('theme', applyTheme);

  // 4. Set up auth state listener
  setupAuthListener();

  // 5. Set up online/offline detection
  setupConnectivity();

  // 6. Initialize Lucide icons
  if (window.lucide) {
    lucide.createIcons();
  }

  // 7. Initialize router after a brief splash delay
  setTimeout(() => {
    const isOnboarded = store.get('turfmate_onboarded');
    
    // Hide splash
    const splash = document.getElementById('splash-container');
    if (splash) {
      splash.style.transition = 'opacity 0.4s ease-out';
      splash.style.opacity = '0';
      setTimeout(() => { splash.style.display = 'none'; }, 400);
    }

    // Set initial route
    const hash = window.location.hash.slice(1) || '/';
    if (hash === '/' || hash === '') {
      if (!isOnboarded) {
        router.navigate('/onboarding', { replace: true });
      } else {
        router.navigate('/home', { replace: true });
      }
    }

    // Initialize router
    router.init();
    console.log('[TurfMate] ✅ Router initialized');

    // Initialize Bottom Nav
    BottomNav.init();
  }, 2000);

  // 8. Register Service Worker
  registerSW();
}

// ─── Splash Screen ────────────────────────────────────────────────────────────
function showSplash() {
  const splash = document.getElementById('splash-container');
  if (!splash) return;

  splash.innerHTML = `
    <div class="fixed inset-0 bg-navy flex flex-col items-center justify-center gap-6">
      <!-- Animated Logo -->
      <div class="relative">
        <!-- Bouncing ball -->
        <div class="w-16 h-16 rounded-full bg-turf-500 animate-bounce-in flex items-center justify-center shadow-lg shadow-turf-500/30">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            <path d="M2 12h20"></path>
          </svg>
        </div>
        <!-- Glow ring -->
        <div class="absolute inset-0 rounded-full bg-turf-500/20 animate-ping"></div>
      </div>
      
      <!-- Brand Name -->
      <div class="animate-fade-in" style="animation-delay: 0.4s; animation-fill-mode: both;">
        <h1 class="text-4xl font-extrabold text-white tracking-tight">
          Turf<span class="text-turf-500">Mate</span>
        </h1>
      </div>
      
      <!-- Tagline -->
      <div class="animate-fade-in" style="animation-delay: 0.8s; animation-fill-mode: both;">
        <p class="text-gray-400 text-sm font-medium tracking-widest uppercase">Book · Play · Win</p>
      </div>

      <!-- Loading dots -->
      <div class="flex gap-1.5 animate-fade-in" style="animation-delay: 1.2s; animation-fill-mode: both;">
        <div class="w-2 h-2 rounded-full bg-turf-500 animate-pulse" style="animation-delay: 0s;"></div>
        <div class="w-2 h-2 rounded-full bg-turf-500 animate-pulse" style="animation-delay: 0.15s;"></div>
        <div class="w-2 h-2 rounded-full bg-turf-500 animate-pulse" style="animation-delay: 0.3s;"></div>
      </div>
    </div>
  `;
}

// ─── Auth State Listener ──────────────────────────────────────────────────────
function setupAuthListener() {
  try {
    const auth = getAuth();
    auth.onAuthStateChanged(async (user) => {
      if (user) {
        console.log('[Auth] User signed in:', user.uid);
        store.set('currentUser', {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          phoneNumber: user.phoneNumber,
        });
        store.set('isAuthenticated', true);

        // Fetch user profile from RTDB
        try {
          const profile = await dbGet(`users/${user.uid}/profile`);
          if (profile) {
            store.set('userProfile', profile);
          } else {
            // First-time user — create basic profile
            store.set('userProfile', {
              name: user.displayName || 'User',
              email: user.email || '',
              phone: user.phoneNumber || '',
              role: 'customer',
              loyaltyPoints: 0,
              loyaltyTier: 'bronze',
              totalBookings: 0,
              totalSpent: 0,
            });
          }
        } catch (err) {
          console.error('[Auth] Failed to fetch profile:', err);
        }
      } else {
        console.log('[Auth] User signed out');
        store.batch({
          currentUser: null,
          userProfile: null,
          isAuthenticated: false,
        });
      }
      store.set('isAuthLoading', false);
    });
  } catch (err) {
    console.error('[Auth] Listener setup failed:', err);
    store.set('isAuthLoading', false);
  }
}



// ─── Theme Management ─────────────────────────────────────────────────────────
function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else if (theme === 'light') {
    root.classList.remove('dark');
  } else {
    // System preference
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
}

// ─── Connectivity ─────────────────────────────────────────────────────────────
function setupConnectivity() {
  window.addEventListener('online', () => {
    store.set('isOnline', true);
    showConnectivityToast('Back online! 🟢', 'success');
  });
  window.addEventListener('offline', () => {
    store.set('isOnline', false);
    showConnectivityToast('You\'re offline 🔴', 'warning');
  });
}

function showConnectivityToast(message, type) {
  // Will use Toast component once loaded; for now use simple alert
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto mx-4 px-4 py-3 rounded-xl shadow-lg text-white text-sm font-medium toast-enter
    ${type === 'success' ? 'bg-emerald-500' : 'bg-amber-500'}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ─── Service Worker ───────────────────────────────────────────────────────────
async function registerSW() {
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      console.log('[SW] Registered:', reg.scope);
    } catch (err) {
      console.warn('[SW] Registration failed:', err);
    }
  }
}

// ─── Global Error Handler ─────────────────────────────────────────────────────
window.addEventListener('unhandledrejection', (event) => {
  console.error('[TurfMate] Unhandled promise rejection:', event.reason);
});

window.addEventListener('error', (event) => {
  console.error('[TurfMate] Global error:', event.error);
});

// ─── Kick off! ────────────────────────────────────────────────────────────────
boot();
