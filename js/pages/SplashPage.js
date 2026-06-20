// ─── Splash Screen Page ────────────────────────────────────────────────────────
import { router } from '../router/router.js';
import { store } from '../store/store.js';

export const SplashPage = {
  async render(container) {
    container.innerHTML = `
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

    // Initialize Lucide icons if loaded
    if (window.lucide) window.lucide.createIcons();

    // Auto navigate after animation
    const timer = setTimeout(() => {
      const isOnboarded = store.get('turfmate_onboarded');
      if (!isOnboarded) {
        router.navigate('/onboarding', { replace: true });
      } else {
        router.navigate('/home', { replace: true });
      }
    }, 2000);

    // Return cleanup function to clear timeouts
    return () => clearTimeout(timer);
  }
};

export default SplashPage.render;
