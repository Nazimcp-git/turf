// ─── Featured Turfs Section ───────────────────────────────────────────────────
import { TurfCard } from '../turf/TurfCard.js';
import { Skeleton } from '../ui/Skeleton.js';

export const FeaturedTurfs = {
  render(turfs, options) {
    const loading = options && options.loading;
    if (loading) {
      return `
        <div class="px-4">
          <h3 class="text-base font-extrabold text-gray-900 dark:text-white mb-3">Featured Turfs</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${Array(2).fill(Skeleton.turfCard()).join('')}
          </div>
        </div>
      `;
    }

    if (!turfs || !turfs.length) return '';

    return `
      <div class="px-4">
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-1.5">
            <span class="text-base font-extrabold text-gray-900 dark:text-white">Featured Turfs</span>
            <span class="flex h-2 w-2 relative">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-turf-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-2 w-2 bg-turf-500"></span>
            </span>
          </div>
          <button onclick="window.location.hash='#/explore'" class="text-xs font-semibold text-turf-500 btn-press">See All →</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${turfs.map(t => TurfCard.render(t)).join('')}
        </div>
      </div>
    `;
  }
};

export default FeaturedTurfs;
