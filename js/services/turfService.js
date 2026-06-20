// ─── Turf Service ─────────────────────────────────────────────────────────────
import { 
  dbGet, 
  dbSet, 
  dbUpdate, 
  dbRemove, 
  dbListen, 
  generateKey, 
  incrementValue, 
  dbRef 
} from '../config/firebase.js';
import { locationService } from './locationService.js';

export const turfService = {
  /** Fetch all turfs, optionally applying client-side filtering */
  async getAllTurfs(filters = {}) {
    const searchIndex = await dbGet('search_index') || {};
    let turfs = Object.values(searchIndex);

    // Apply basic filter
    if (filters.district) {
      turfs = turfs.filter(t => t.district.toLowerCase() === filters.district.toLowerCase());
    }
    if (filters.sport) {
      turfs = turfs.filter(t => t.sports && t.sports.includes(filters.sport));
    }
    if (filters.status) {
      turfs = turfs.filter(t => t.status === filters.status);
    } else {
      // By default, customer-facing lists only show active turfs
      turfs = turfs.filter(t => t.status === 'active');
    }
    if (filters.isFeatured !== undefined) {
      turfs = turfs.filter(t => t.isFeatured === filters.isFeatured);
    }

    return turfs;
  },

  /** Get a single turf by ID with full details */
  async getTurfById(turfId) {
    return dbGet(`turfs/${turfId}`);
  },

  /** Fetch featured turfs */
  async getFeaturedTurfs() {
    return this.getAllTurfs({ isFeatured: true, status: 'active' });
  },

  /** Fetch turfs by district */
  async getTurfsByDistrict(district) {
    return this.getAllTurfs({ district, status: 'active' });
  },

  /** Fetch turfs belonging to a specific owner */
  async getTurfsByOwner(ownerId) {
    const ownerTurfIds = await dbGet(`owner_turfs/${ownerId}`) || {};
    const turfPromises = Object.keys(ownerTurfIds).map(turfId => this.getTurfById(turfId));
    const turfs = await Promise.all(turfPromises);
    return turfs.filter(Boolean);
  },

  /** Get turfs sorted by distance from user, optionally within a radius */
  async getNearbyTurfs(userLat, userLng, { radiusKm = 50, limit = 10 } = {}) {
    const searchIndex = await dbGet('search_index') || {};
    let turfs = Object.values(searchIndex).filter(t => t.status === 'active');

    // Filter by radius and sort by distance
    turfs = locationService.filterByRadius(turfs, userLat, userLng, radiusKm);
    turfs = locationService.sortByDistance(turfs, userLat, userLng);

    return turfs.slice(0, limit);
  },

  /** Create a new turf listing (Pending approval by default) */
  async createTurf(ownerId, turfData) {
    const turfId = generateKey('turfs');
    const newTurf = {
      ...turfData,
      id: turfId,
      ownerId,
      status: 'pending',
      rating: 0,
      reviewCount: 0,
      views: 0,
      isFeatured: false,
      createdAt: firebase.database.ServerValue.TIMESTAMP
    };

    // Calculate lowest price from sports list
    const prices = Object.values(turfData.sportsConfig || {}).map(s => Number(s.pricePerHour || 0));
    const lowestPrice = prices.length ? Math.min(...prices) : 0;
    newTurf.lowestPrice = lowestPrice;

    // Save detailed turf data
    await dbSet(`turfs/${turfId}`, newTurf);

    // Save search index entry
    const searchEntry = {
      id: turfId,
      name: turfData.name,
      ownerId,
      district: turfData.district,
      locality: turfData.locality || '',
      latitude: turfData.latitude || null,
      longitude: turfData.longitude || null,
      coverImage: turfData.coverImage || '',
      lowestPrice,
      rating: 0,
      reviewCount: 0,
      sports: Object.keys(turfData.sportsConfig || {}),
      amenities: turfData.amenities || [],
      status: 'pending',
      isFeatured: false
    };
    await dbSet(`search_index/${turfId}`, searchEntry);

    // Add to owner index
    await dbSet(`owner_turfs/${ownerId}/${turfId}`, true);

    return turfId;
  },

  /** Update an existing turf listing */
  async updateTurf(turfId, updates) {
    const currentTurf = await this.getTurfById(turfId);
    if (!currentTurf) throw new Error('Turf not found');

    const updatedTurf = { ...currentTurf, ...updates };

    // Recalculate lowest price if sports config updated
    if (updates.sportsConfig) {
      const prices = Object.values(updates.sportsConfig).map(s => Number(s.pricePerHour || 0));
      updatedTurf.lowestPrice = prices.length ? Math.min(...prices) : 0;
    }

    // Update detailed turf
    await dbSet(`turfs/${turfId}`, updatedTurf);

    // Update search index entry
    const searchEntry = {
      id: turfId,
      name: updatedTurf.name,
      ownerId: updatedTurf.ownerId,
      district: updatedTurf.district,
      locality: updatedTurf.locality || '',
      latitude: updatedTurf.latitude || null,
      longitude: updatedTurf.longitude || null,
      coverImage: updatedTurf.coverImage || '',
      lowestPrice: updatedTurf.lowestPrice,
      rating: updatedTurf.rating,
      reviewCount: updatedTurf.reviewCount,
      sports: Object.keys(updatedTurf.sportsConfig || {}),
      amenities: updatedTurf.amenities || [],
      status: updatedTurf.status,
      isFeatured: updatedTurf.isFeatured
    };
    await dbSet(`search_index/${turfId}`, searchEntry);

    return turfId;
  },

  /** Delete a turf listing */
  async deleteTurf(turfId) {
    const turf = await this.getTurfById(turfId);
    if (!turf) return;

    await dbRemove(`turfs/${turfId}`);
    await dbRemove(`search_index/${turfId}`);
    if (turf.ownerId) {
      await dbRemove(`owner_turfs/${turf.ownerId}/${turfId}`);
    }
  },

  /** Increment turf page views atomically */
  async incrementViewCount(turfId) {
    return dbUpdate(`turfs/${turfId}`, { views: incrementValue(1) });
  },

  /** Admin: Toggle Featured status */
  async toggleFeatured(turfId, isFeatured) {
    await dbUpdate(`turfs/${turfId}`, { isFeatured });
    await dbUpdate(`search_index/${turfId}`, { isFeatured });
  },

  /** Admin: Update Turf Status (approve, suspend, reject) */
  async updateTurfStatus(turfId, status) {
    await dbUpdate(`turfs/${turfId}`, { status });
    await dbUpdate(`search_index/${turfId}`, { status });
  },

  /** Subscribe to real-time changes on a turf */
  listenToTurf(turfId, callback) {
    return dbListen(`turfs/${turfId}`, callback);
  },

  /** Check if a turf is currently open based on operating hours */
  _isOpen(turf) {
    if (!turf || !turf.operatingHours) return true; // default open if not configured
    const { open = '06:00', close = '22:00' } = turf.operatingHours;
    
    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    
    const [openH, openM] = open.split(':').map(Number);
    const [closeH, closeM] = close.split(':').map(Number);
    
    const nowMins = currentHour * 60 + currentMin;
    const openMins = openH * 60 + openM;
    const closeMins = closeH * 60 + closeM;
    
    if (closeMins < openMins) {
      // Overnight operation (e.g. 6 AM to 2 AM next day)
      return nowMins >= openMins || nowMins <= closeMins;
    }
    return nowMins >= openMins && nowMins <= closeMins;
  }
};

export default turfService;
