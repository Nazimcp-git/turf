// ─── Search & Filtering Service ──────────────────────────────────────────────
import { dbGet, dbSet } from '../config/firebase.js';
import { store } from '../store/store.js';
import { locationService } from './locationService.js';

export const searchService = {
  /** Main search method combining query parsing, filter applications, and sorting */
  async search(query = '', filters = {}, sortBy = 'relevance') {
    // 1. Fetch entire search index
    const searchIndex = await dbGet('search_index') || {};
    let turfs = Object.values(searchIndex);

    // Filter out inactive/deleted turfs by default for normal search
    if (!filters.showAllStatus) {
      turfs = turfs.filter(t => t.status === 'active');
    }

    // 2. Client-side full text match (if query exists)
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      turfs = turfs.filter(t => {
        const nameMatch = t.name?.toLowerCase().includes(q);
        const districtMatch = t.district?.toLowerCase().includes(q);
        const localityMatch = t.locality?.toLowerCase().includes(q);
        const sportsMatch = (t.sports || []).some(s => s.toLowerCase().includes(q));
        return nameMatch || districtMatch || localityMatch || sportsMatch;
      });
    }

    // 3. Apply detailed filters
    turfs = this.applyFilters(turfs, filters);

    // 4. Sort results
    turfs = this.sortResults(turfs, sortBy);

    // 5. Attach distance to all results if user location available
    const userLat = store.get('userLat');
    const userLng = store.get('userLng');
    if (userLat && userLng) {
      turfs = turfs.map(t => {
        const tLat = t.latitude || t.lat;
        const tLng = t.longitude || t.lng;
        if (tLat && tLng) {
          t.distance = locationService.calculateDistance(userLat, userLng, tLat, tLng);
        }
        return t;
      });
    }

    return turfs;
  },

  /** Apply filters: district, sport, price range, rating, amenities */
  applyFilters(turfs, filters) {
    let result = [...turfs];

    if (filters.district) {
      result = result.filter(t => t.district.toLowerCase() === filters.district.toLowerCase());
    }
    if (filters.sport) {
      result = result.filter(t => t.sports && t.sports.includes(filters.sport));
    }
    if (filters.minPrice !== undefined) {
      result = result.filter(t => (t.lowestPrice || 0) >= Number(filters.minPrice));
    }
    if (filters.maxPrice !== undefined) {
      result = result.filter(t => (t.lowestPrice || 0) <= Number(filters.maxPrice));
    }
    if (filters.rating !== undefined) {
      result = result.filter(t => (t.rating || 0) >= Number(filters.rating));
    }
    if (filters.amenities && filters.amenities.length > 0) {
      result = result.filter(t => 
        filters.amenities.every(amenityKey => t.amenities && t.amenities.includes(amenityKey))
      );
    }

    // Location radius filter
    if (filters.locationLat && filters.locationLng && filters.radiusKm) {
      result = locationService.filterByRadius(
        result,
        filters.locationLat,
        filters.locationLng,
        filters.radiusKm
      );
    }

    return result;
  },

  /** Sort: relevance (default), price-low-high, price-high-low, rating-high-low */
  sortResults(turfs, sortBy) {
    const sorted = [...turfs];

    if (sortBy === 'price-low') {
      sorted.sort((a, b) => (a.lowestPrice || 0) - (b.lowestPrice || 0));
    } else if (sortBy === 'price-high') {
      sorted.sort((a, b) => (b.lowestPrice || 0) - (a.lowestPrice || 0));
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === 'reviews') {
      sorted.sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
    } else if (sortBy === 'distance') {
      // Sort by distance — requires user location to have been set
      const userLat = store.get('userLat');
      const userLng = store.get('userLng');
      if (userLat && userLng) {
        return locationService.sortByDistance(sorted, userLat, userLng);
      }
    }
    // 'relevance' keeps database order or featured order
    return sorted;
  },

  /** Save a search query to the user's history and state */
  async addRecentSearch(uid, query) {
    if (!query || !query.trim()) return;
    const q = query.trim();

    // Get current searches from store
    let searches = [...(store.get('recentSearches') || [])];
    
    // Filter out duplicate and insert at beginning
    searches = [q, ...searches.filter(s => s !== q)].slice(0, 10);
    
    store.set('recentSearches', searches);

    if (uid) {
      await dbSet(`users/${uid}/profile/recentSearches`, searches);
    }
  },

  /** Retrieve the user's search history */
  async getRecentSearches(uid) {
    if (uid) {
      const searches = await dbGet(`users/${uid}/profile/recentSearches`);
      if (searches) {
        store.set('recentSearches', searches);
        return searches;
      }
    }
    return store.get('recentSearches') || [];
  }
};

export default searchService;
