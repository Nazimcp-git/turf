// ─── Turf Amenities Grid ──────────────────────────────────────────────────────
import { AMENITIES } from '../../config/constants.js';

export const TurfAmenities = {
  render(turfAmenities = []) {
    const amenitiesList = Array.isArray(turfAmenities) ? turfAmenities : [];
    
    // Map legacy/seeder names to canonical constant keys
    const KEY_MAP = {
      'drinking-water': 'drinking_water',
      'lights': 'floodlights',
      'change-room': 'changingRoom'
    };
    
    const canonicalList = amenitiesList.map(k => KEY_MAP[k] || k);

    const items = Object.keys(AMENITIES).map(key => {
      const amenity = AMENITIES[key];
      const available = canonicalList.includes(key);
      return `
        <div class="flex items-center gap-2.5 py-2 ${available ? '' : 'opacity-40'}">
          <div class="w-9 h-9 rounded-xl flex items-center justify-center ${available ? 'bg-turf-500/10 text-turf-500' : 'bg-gray-100 dark:bg-navy-light text-gray-400'}">
            <i data-lucide="${amenity.icon}" class="w-4 h-4"></i>
          </div>
          <span class="text-xs font-semibold ${available ? 'text-gray-700 dark:text-gray-300' : 'text-gray-400 dark:text-gray-600 line-through'}">${amenity.label}</span>
          ${available ? '<i data-lucide="check" class="w-3.5 h-3.5 text-turf-500 ml-auto"></i>' : ''}
        </div>
      `;
    });

    return `<div class="grid grid-cols-2 gap-x-4">${items.join('')}</div>`;
  }
};

export default TurfAmenities;
