// ─── Hero Banner Carousel ─────────────────────────────────────────────────────
import { ikCover } from '../../config/imagekit.js';
import { PLATFORM_DEFAULTS } from '../../config/constants.js';

export const HeroBanner = {
  render(banners) {
    if (!banners || !banners.length) {
      banners = [
        { title: 'Book Your Next Game', subtitle: 'Find the best turfs near you in Kerala', cta: 'Explore Now', ctaRoute: '/explore', bgGradient: 'from-turf-500 to-emerald-600' },
        { title: 'Early Bird Offer', subtitle: '20% off on morning slots before 8 AM', cta: 'Book Now', ctaRoute: '/explore', bgGradient: 'from-blue-500 to-indigo-600' },
        { title: 'Refer & Earn', subtitle: 'Get 200 loyalty points for every referral', cta: 'Learn More', ctaRoute: '/loyalty', bgGradient: 'from-purple-500 to-pink-600' },
      ];
    }

    const id = `hero-${Date.now()}`;
    return `
      <div class="relative overflow-hidden rounded-2xl mx-4" id="${id}">
        <div class="flex transition-transform duration-500 ease-out" id="${id}-track">
          ${banners.map((b, i) => `
            <div class="w-full flex-shrink-0 relative">
              ${b.imageUrl ? `
                <img src="${ikCover(b.imageUrl, 600)}" alt="${b.title}" class="w-full aspect-[2/1] object-cover"/>
                <div class="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent"></div>
              ` : `
                <div class="w-full aspect-[2/1] bg-gradient-to-br ${b.bgGradient || 'from-turf-500 to-emerald-600'}"></div>
              `}
              <div class="absolute inset-0 flex flex-col justify-center px-6">
                <h2 class="text-xl font-extrabold text-white leading-tight">${b.title}</h2>
                <p class="text-sm text-white/80 mt-1">${b.subtitle}</p>
                ${b.cta ? `<button onclick="window.location.hash='#${b.ctaRoute || '/explore'}'" class="mt-3 px-5 py-2 bg-white text-turf-600 text-xs font-bold rounded-xl shadow-lg w-fit btn-press hover:bg-gray-50 transition-colors">${b.cta}</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
        <div class="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          ${banners.map((_, i) => `<div class="w-1.5 h-1.5 rounded-full ${i === 0 ? 'bg-white w-4' : 'bg-white/50'}" id="${id}-dot-${i}"></div>`).join('')}
        </div>
      </div>
    `;
  },

  init(container) {
    if (!container) return;
    const hero = container.querySelector('[id^="hero-"]');
    if (!hero) return;
    const id = hero.id;
    const track = hero.querySelector(`#${id}-track`);
    const total = track?.children.length || 0;
    if (total <= 1) return;

    let current = 0;
    const goTo = (idx) => {
      current = ((idx % total) + total) % total;
      track.style.transform = `translateX(-${current * 100}%)`;
      for (let i = 0; i < total; i++) {
        const dot = hero.querySelector(`#${id}-dot-${i}`);
        if (dot) dot.className = `w-1.5 h-1.5 rounded-full transition-all ${i === current ? 'bg-white w-4' : 'bg-white/50'}`;
      }
    };

    // Autoplay
    let interval = setInterval(() => goTo(current + 1), PLATFORM_DEFAULTS.bannerAutoplayMs);
    hero.addEventListener('touchstart', () => clearInterval(interval), { passive: true });
    hero.addEventListener('touchend', () => { interval = setInterval(() => goTo(current + 1), PLATFORM_DEFAULTS.bannerAutoplayMs); }, { passive: true });

    // Touch swipe
    let startX = 0;
    track.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', (e) => {
      const delta = e.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 50) goTo(delta > 0 ? current - 1 : current + 1);
    });
  }
};

export default HeroBanner;
