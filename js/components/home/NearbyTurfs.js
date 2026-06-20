// ─── Nearby Turfs Section ─────────────────────────────────────────────────────
import { TurfCard } from '../turf/TurfCard.js';
import { Skeleton } from '../ui/Skeleton.js';

export const NearbyTurfs = {
  render(turfs, options) {
    const loading = options && options.loading;
    const locationGranted = options ? (options.locationGranted !== false) : true;
    const locationName = options?.locationName || '';

    if (loading) {
      return `
        <div class="px-4">
          <h3 class="text-base font-extrabold text-gray-900 dark:text-white mb-3">Nearby Turfs</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${Array(2).fill(Skeleton.turfCard()).join('')}
          </div>
        </div>
      `;
    }

    if (!locationGranted) {
      return `
        <div class="px-4">
          <h3 class="text-base font-extrabold text-gray-900 dark:text-white mb-3">Nearby Turfs</h3>
          <div class="relative overflow-hidden rounded-2xl border border-gray-100 dark:border-white/5">
            <div class="absolute inset-0 bg-gradient-to-br from-turf-500/5 via-turf-500/10 to-blue-500/5"></div>
            <div class="relative p-6 text-center space-y-3">
              <div class="w-14 h-14 mx-auto rounded-2xl bg-turf-500/10 flex items-center justify-center">
                <i data-lucide="map-pin" class="w-7 h-7 text-turf-500"></i>
              </div>
              <div>
                <p class="text-sm font-bold text-gray-900 dark:text-white">Find turfs near you</p>
                <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">Enable location to discover nearby turfs with distance</p>
              </div>
              <div class="flex gap-2 justify-center">
                <button class="px-5 py-2.5 bg-turf-500 text-white text-xs font-bold rounded-xl btn-press shadow-sm shadow-turf-500/20 flex items-center gap-1.5" id="btn-allow-location">
                  <i data-lucide="locate" class="w-3.5 h-3.5"></i>
                  <span>Use My Location</span>
                </button>
                <button class="px-5 py-2.5 bg-gray-100 dark:bg-navy-light text-gray-700 dark:text-gray-300 text-xs font-bold rounded-xl btn-press" id="btn-search-location">
                  <i data-lucide="search" class="w-3.5 h-3.5 inline mr-1"></i>
                  Search
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (!turfs || !turfs.length) {
      return `
        <div class="px-4">
          <h3 class="text-base font-extrabold text-gray-900 dark:text-white mb-3">Nearby Turfs</h3>
          <div class="bg-gray-50 dark:bg-navy-light/50 rounded-2xl p-6 text-center border border-gray-100 dark:border-white/5">
            <i data-lucide="map-pin-off" class="w-8 h-8 text-gray-400 mx-auto mb-2"></i>
            <p class="text-sm font-semibold text-gray-600 dark:text-gray-400">No turfs found nearby</p>
            <p class="text-xs text-gray-500 mt-1">Try exploring other areas or broadening your search</p>
            <button onclick="window.location.hash='#/explore'" class="mt-3 px-5 py-2 bg-turf-500 text-white text-xs font-bold rounded-xl btn-press">Explore All Turfs</button>
          </div>
        </div>
      `;
    }

    const nearbyCount = turfs.length;

    return `
      <div class="px-4">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h3 class="text-base font-extrabold text-gray-900 dark:text-white">Nearby Turfs</h3>
            <p class="text-[10px] text-gray-400 font-semibold mt-0.5">${nearbyCount} turf${nearbyCount > 1 ? 's' : ''} ${locationName ? 'near ' + locationName : 'near you'}</p>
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

export default NearbyTurfs;
