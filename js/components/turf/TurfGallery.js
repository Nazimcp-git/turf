// ─── Swipeable Image Gallery ──────────────────────────────────────────────────
import { ikCover } from '../../config/imagekit.js';

export const TurfGallery = {
  render(images = [], turfName = '') {
    if (!images.length) {
      return `<div class="aspect-video bg-gray-100 dark:bg-navy flex items-center justify-center text-4xl">⚽</div>`;
    }

    const id = `gallery-${Date.now()}`;
    return `
      <div class="relative overflow-hidden" id="${id}">
        <div class="flex transition-transform duration-300 ease-out" id="${id}-track">
          ${images.map((img, i) => `
            <div class="w-full flex-shrink-0 aspect-video bg-gray-100 dark:bg-navy">
              <img src="${ikCover(img, 600)}" alt="${turfName} photo ${i+1}" class="w-full h-full object-cover" loading="${i === 0 ? 'eager' : 'lazy'}"/>
            </div>
          `).join('')}
        </div>
        <!-- Counter -->
        <div class="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white text-[10px] font-bold z-10">
          <span id="${id}-counter">1</span>/${images.length}
        </div>
        <!-- Dot indicators -->
        <div class="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          ${images.map((_, i) => `<div class="w-1.5 h-1.5 rounded-full transition-all duration-200 ${i === 0 ? 'bg-white w-4' : 'bg-white/50'}" id="${id}-dot-${i}"></div>`).join('')}
        </div>
      </div>
    `;
  },

  init(containerEl) {
    if (!containerEl) return;
    const galleryDiv = containerEl.querySelector('[id^="gallery-"]');
    if (!galleryDiv) return;

    const id = galleryDiv.id;
    const track = galleryDiv.querySelector(`#${id}-track`);
    if (!track) return;

    const slides = track.children;
    const total = slides.length;
    if (total <= 1) return;

    let current = 0;
    let startX = 0, deltaX = 0, isDragging = false;

    const goTo = (idx) => {
      current = Math.max(0, Math.min(total - 1, idx));
      track.style.transform = `translateX(-${current * 100}%)`;
      // Update counter
      const counter = galleryDiv.querySelector(`#${id}-counter`);
      if (counter) counter.textContent = current + 1;
      // Update dots
      for (let i = 0; i < total; i++) {
        const dot = galleryDiv.querySelector(`#${id}-dot-${i}`);
        if (dot) {
          dot.className = `w-1.5 h-1.5 rounded-full transition-all duration-200 ${i === current ? 'bg-white w-4' : 'bg-white/50'}`;
        }
      }
    };

    track.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; isDragging = true; track.style.transition = 'none'; }, { passive: true });
    track.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      deltaX = e.touches[0].clientX - startX;
      track.style.transform = `translateX(calc(-${current * 100}% + ${deltaX}px))`;
    }, { passive: true });
    track.addEventListener('touchend', () => {
      if (!isDragging) return;
      isDragging = false;
      track.style.transition = 'transform 0.3s ease-out';
      if (Math.abs(deltaX) > 50) { goTo(deltaX > 0 ? current - 1 : current + 1); }
      else { goTo(current); }
      deltaX = 0;
    });
  }
};

export default TurfGallery;
