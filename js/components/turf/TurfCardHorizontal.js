// ─── Horizontal Turf Card Component ───────────────────────────────────────────
import { ikThumb } from '../../config/imagekit.js';
import { SportBadge } from './SportBadge.js';

export const TurfCardHorizontal = {
  render(turf, { className = '' } = {}) {
    if (!turf) return '';
    const thumbUrl = turf.coverImage ? ikThumb(turf.coverImage, 160) : '';
    const sportBadges = (turf.sports || []).slice(0, 2).map(s => SportBadge.render(s)).join('');

    return `
      <div class="flex gap-3 p-3 rounded-2xl bg-white dark:bg-navy-light border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-md transition-all cursor-pointer btn-press ${className}" data-turf-id="${turf.id}">
        <div class="w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden bg-gray-100 dark:bg-navy">
          ${thumbUrl ? `<img src="${thumbUrl}" alt="${turf.name}" class="w-full h-full object-cover" loading="lazy"/>` : '<div class="w-full h-full flex items-center justify-center text-2xl">⚽</div>'}
        </div>
        <div class="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <h4 class="text-sm font-bold text-gray-900 dark:text-white truncate">${turf.name}</h4>
            <div class="flex items-center gap-1 mt-1 text-gray-500 dark:text-gray-400">
              <i data-lucide="map-pin" class="w-3 h-3"></i>
              <span class="text-[11px] truncate">${turf.locality || ''}, ${turf.district || ''}</span>
              ${turf.distance != null ? `<span class="px-1.5 py-0.5 bg-turf-500/10 text-turf-600 dark:text-turf-400 text-[10px] font-bold rounded-md flex-shrink-0">${turf.distance < 1 ? Math.round(turf.distance * 1000) + 'm' : turf.distance < 10 ? turf.distance.toFixed(1) + ' km' : Math.round(turf.distance) + ' km'}</span>` : ''}
            </div>
          </div>
          <div class="flex items-center justify-between mt-2">
            <div class="flex gap-1">${sportBadges}</div>
            <div class="flex items-center gap-1">
              <i data-lucide="star" class="w-3 h-3 fill-amber-400 text-amber-400"></i>
              <span class="text-xs font-bold text-gray-700 dark:text-gray-300">${(turf.rating || 0).toFixed(1)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }
};

export default TurfCardHorizontal;
