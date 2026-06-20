// ─── Vertical Turf Card Component ─────────────────────────────────────────────
import { SPORTS } from '../../config/constants.js';
import { ikCover } from '../../config/imagekit.js';
import { SportBadge } from './SportBadge.js';
import { RatingStars } from '../ui/RatingStars.js';
import { store } from '../../store/store.js';

export const TurfCard = {
  render(turf, { showFavorite = true, className = '' } = {}) {
    if (!turf) return '';
    const coverUrl = turf.coverImage ? ikCover(turf.coverImage, 400) : 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 225"><rect fill="%231a1a2e" width="400" height="225"/><text x="50%" y="50%" fill="%2300C47D" font-size="24" text-anchor="middle" dominant-baseline="central">⚽</text></svg>';
    const sportBadges = (turf.sports || []).slice(0, 3).map(s => SportBadge.render(s)).join('');
    const isFav = this._isFavorite(turf.id);
    const isOpen = this._isOpen(turf);
    const lowestPrice = turf.lowestPrice || turf.pricePerHour || 0;

    return `
      <div class="turf-card group rounded-2xl bg-white dark:bg-navy-light border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer ${className}" data-turf-id="${turf.id}">
        <!-- Cover Image -->
        <div class="relative aspect-video overflow-hidden bg-gray-100 dark:bg-navy">
          <img src="${coverUrl}" alt="${turf.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 225%22><rect fill=%22%231a1a2e%22 width=%22400%22 height=%22225%22/><text x=%2250%25%22 y=%2250%25%22 fill=%22%2300C47D%22 font-size=%2224%22 text-anchor=%22middle%22>⚽</text></svg>'"/>
          ${showFavorite ? `
          <button class="absolute top-3 right-3 p-2 rounded-full bg-black/30 backdrop-blur-sm hover:bg-black/50 transition-all btn-press z-10" data-action="toggle-fav" data-turf-id="${turf.id}">
            <i data-lucide="heart" class="w-4 h-4 ${isFav ? 'text-red-500 fill-red-500' : 'text-white'}"></i>
          </button>` : ''}
          <div class="absolute top-3 left-3">
            <span class="px-2.5 py-1 rounded-full text-[10px] font-bold backdrop-blur-sm ${isOpen ? 'bg-emerald-500/90 text-white' : 'bg-gray-800/80 text-gray-300'}">${isOpen ? '● Open' : '● Closed'}</span>
          </div>
        </div>
        <!-- Info -->
        <div class="p-4 space-y-2.5">
          <div class="flex items-start justify-between gap-2">
            <h3 class="text-sm font-bold text-gray-900 dark:text-white line-clamp-1 flex-1">${turf.name}</h3>
            <div class="flex items-center gap-1 text-amber-500 flex-shrink-0">
              <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-400 text-amber-400"></i>
              <span class="text-xs font-bold">${(turf.rating || 0).toFixed(1)}</span>
              <span class="text-[10px] text-gray-400">(${turf.reviewCount || 0})</span>
            </div>
          </div>
          <div class="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
            <i data-lucide="map-pin" class="w-3 h-3 flex-shrink-0"></i>
            <span class="text-xs truncate">${turf.locality || ''}, ${turf.district || ''}</span>
            ${turf.distance != null ? `<span class="px-1.5 py-0.5 bg-turf-500/10 text-turf-600 dark:text-turf-400 text-[10px] font-bold rounded-md flex-shrink-0">${turf.distance < 1 ? Math.round(turf.distance * 1000) + 'm' : turf.distance < 10 ? turf.distance.toFixed(1) + ' km' : Math.round(turf.distance) + ' km'}</span>` : ''}
          </div>
          <div class="flex flex-wrap gap-1.5">${sportBadges}</div>
          <div class="flex items-center justify-between pt-1 border-t border-gray-50 dark:border-white/5">
            <div>
              <span class="text-xs text-gray-400">from</span>
              <span class="text-base font-extrabold text-turf-500 ml-1">₹${lowestPrice}</span>
              <span class="text-[10px] text-gray-400">/hr</span>
            </div>
            <button class="px-4 py-2 rounded-xl bg-turf-500 hover:bg-turf-600 text-white text-xs font-bold transition-all shadow-sm shadow-turf-500/20 btn-press" data-action="book" data-turf-id="${turf.id}">Book Now</button>
          </div>
        </div>
      </div>
    `;
  },

  _isFavorite(turfId) {
    const profile = store.get('userProfile');
    return profile?.favorites?.[turfId] === true;
  },

  _isOpen(turf) {
    if (!turf.operatingHours) return true;
    const now = new Date();
    const days = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
    const today = days[now.getDay()];
    const hours = turf.operatingHours[today];
    if (!hours || hours.isClosed) return false;
    const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    return timeStr >= hours.open && timeStr <= hours.close;
  }
};

export default TurfCard;
