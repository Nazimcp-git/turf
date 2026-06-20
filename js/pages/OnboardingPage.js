// ─── Onboarding Page ──────────────────────────────────────────────────────────
import { router } from '../router/router.js';
import { store } from '../store/store.js';

export const OnboardingPage = {
  async render(container) {
    let currentSlide = 0;
    const slides = [
      {
        emoji: '⚽',
        title: 'Discover Premium Turfs',
        desc: 'Find and book football, cricket, and badminton courts near you in seconds across Kerala.'
      },
      {
        emoji: '⚡',
        title: 'Instant Slot Booking',
        desc: 'Select date and time, lock your slot, and secure your session instantly with flexible payment options.'
      },
      {
        emoji: '🏆',
        title: 'Play & Earn Rewards',
        desc: 'Earn loyalty points with every booking. Level up your tier from Bronze to Platinum for exclusive discounts.'
      }
    ];

    const renderOnboarding = () => {
      const isLast = currentSlide === slides.length - 1;
      container.innerHTML = `
        <div class="min-h-screen bg-navy flex flex-col justify-between py-12 px-6 text-white overflow-hidden relative">
          <!-- Background glow -->
          <div class="absolute w-[300px] h-[300px] bg-turf-500/10 rounded-full blur-[100px] -top-10 -right-10 pointer-events-none animate-pulse-soft"></div>
          
          <!-- Top bar -->
          <div class="flex justify-between items-center z-10">
            <div class="flex items-center gap-1">
              <span class="text-xl">⚽</span>
              <span class="text-lg font-extrabold tracking-tight">Turf<span class="text-turf-500">Mate</span></span>
            </div>
            ${!isLast ? `<button class="text-xs font-semibold text-gray-400 hover:text-white transition-colors btn-press" id="btn-skip">Skip</button>` : ''}
          </div>

          <!-- Slide Content -->
          <div class="flex flex-col items-center text-center my-auto space-y-6 max-w-sm mx-auto z-10 animate-fade-in">
            <!-- Icon/Emoji Wrapper -->
            <div class="w-32 h-32 rounded-[2.5rem] bg-navy-light border border-white/5 flex items-center justify-center text-6xl shadow-xl shadow-black/35 relative">
              <div class="absolute inset-0 rounded-[2.5rem] bg-gradient-to-br from-turf-500/10 to-transparent"></div>
              <span class="animate-bounce-in">${slides[currentSlide].emoji}</span>
            </div>

            <h2 class="text-2xl font-extrabold tracking-tight leading-snug">${slides[currentSlide].title}</h2>
            <p class="text-sm text-gray-400 font-medium leading-relaxed px-4">${slides[currentSlide].desc}</p>
          </div>

          <!-- Bottom controls -->
          <div class="space-y-8 z-10 max-w-sm mx-auto w-full">
            <!-- Dot indicators -->
            <div class="flex justify-center gap-2">
              ${slides.map((_, index) => `
                <div class="dot-indicator ${index === currentSlide ? 'active' : ''}"></div>
              `).join('')}
            </div>

            <!-- Buttons -->
            <div>
              <button class="w-full py-4 bg-turf-500 hover:bg-turf-600 text-navy font-bold rounded-xl shadow-lg shadow-turf-500/20 transition-all text-sm tracking-wide btn-press" id="btn-next">
                ${isLast ? 'Get Started' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      `;

      // Event handlers
      document.getElementById('btn-next').onclick = () => {
        if (isLast) {
          completeOnboarding();
        } else {
          currentSlide++;
          renderOnboarding();
        }
      };

      const skipBtn = document.getElementById('btn-skip');
      if (skipBtn) {
        skipBtn.onclick = completeOnboarding;
      }
    };

    const completeOnboarding = () => {
      localStorage.setItem('turfmate_turfmate_onboarded', 'true');
      store.set('turfmate_onboarded', true);
      
      // Navigate to Auth so users can sign in, or home if guest flow
      router.navigate('/auth', { replace: true });
    };

    renderOnboarding();

    return () => {}; // Cleanup
  }
};

export default OnboardingPage.render;
