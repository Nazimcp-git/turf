// ─── Quick Book / Book Again Section ──────────────────────────────────────────
import { TurfCardHorizontal } from '../turf/TurfCardHorizontal.js';
import { Skeleton } from '../ui/Skeleton.js';

export const QuickBook = {
  render(recentBookings, options) {
    const loading = options && options.loading;
    if (loading) {
      return `
        <div class="px-4">
          <h3 class="text-base font-extrabold text-gray-900 dark:text-white mb-3">Book Again</h3>
          <div class="space-y-3">
            ${Array(2).fill(Skeleton.turfCardHorizontal ? Skeleton.turfCardHorizontal() : '<div class="h-20 bg-gray-100 dark:bg-navy-light rounded-xl skeleton"></div>').join('')}
          </div>
        </div>
      `;
    }

    if (!recentBookings || recentBookings.length === 0) return '';

    // De-duplicate turfs from recent bookings
    const uniqueTurfs = [];
    const seen = new Set();
    for (const booking of recentBookings) {
      if (booking.turf && !seen.has(booking.turf.id)) {
        seen.add(booking.turf.id);
        uniqueTurfs.push({
          ...booking.turf,
          lastSport: booking.sport
        });
      }
    }

    if (!uniqueTurfs.length) return '';

    return `
      <div class="px-4">
        <h3 class="text-base font-extrabold text-gray-900 dark:text-white mb-3">Book Again</h3>
        <div class="space-y-3">
          ${uniqueTurfs.slice(0, 3).map(turf => `
            <div class="relative bg-white dark:bg-navy-light rounded-2xl border border-gray-100 dark:border-white/5 p-3 flex gap-3 items-center shadow-sm">
              <img src="${turf.coverImage || 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%231a1a2e%22 width=%22100%22 height=%22100%22/><text x=%2250%25%22 y=%2250%25%22 fill=%22%2300C47D%22 font-size=%2224%22 text-anchor=%22middle%22 dominant-baseline=%22central%22>⚽</text></svg>'}" 
                   class="w-16 h-16 object-cover rounded-xl flex-shrink-0" alt="${turf.name}" />
              <div class="flex-1 min-w-0">
                <h4 class="text-sm font-bold text-gray-900 dark:text-white truncate">${turf.name}</h4>
                <p class="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">${turf.locality || ''}, ${turf.district || ''}</p>
                <div class="flex items-center gap-2 mt-1.5">
                  <span class="text-[10px] bg-turf-500/10 text-turf-500 font-bold px-2 py-0.5 rounded-full capitalize">${turf.lastSport || 'Sports'}</span>
                  <span class="text-[10px] text-gray-400">Last played</span>
                </div>
              </div>
              <button class="px-3.5 py-1.5 bg-turf-500 text-white text-xs font-bold rounded-xl btn-press flex-shrink-0" 
                      onclick="window.location.hash='#/booking/${turf.id}/${turf.lastSport || 'football'}'">
                Book
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }
};

export default QuickBook;
