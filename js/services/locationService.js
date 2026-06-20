// ─── Location Service ─────────────────────────────────────────────────────────
// Geolocation, Nominatim geocoding, Haversine distance, turf proximity sorting
// Uses OpenStreetMap Nominatim API (free, no API key)

import { store } from '../store/store.js';

// Kerala bounding box for biasing Nominatim results
const KERALA_VIEWBOX = '74.52,8.18,77.41,12.79';
const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'TurfMate/1.0 (turfmate-kerala-sports-booking)';

// Rate limiting: max 1 request/second for Nominatim
let _lastNominatimCall = 0;
const NOMINATIM_MIN_INTERVAL = 1100; // ms

async function _rateLimitedFetch(url) {
  const now = Date.now();
  const elapsed = now - _lastNominatimCall;
  if (elapsed < NOMINATIM_MIN_INTERVAL) {
    await new Promise(r => setTimeout(r, NOMINATIM_MIN_INTERVAL - elapsed));
  }
  _lastNominatimCall = Date.now();

  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT }
  });
  if (!res.ok) throw new Error(`Nominatim request failed: ${res.status}`);
  return res.json();
}

export const locationService = {

  // ─── Geolocation ──────────────────────────────────────────────────────────

  /** Get user's current GPS position via browser Geolocation API */
  getCurrentPosition(options = {}) {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          // Update store
          store.batch({
            userLat: coords.lat,
            userLng: coords.lng,
            locationSource: 'gps'
          });
          resolve(coords);
        },
        (err) => {
          console.warn('[Location] Geolocation denied or failed:', err.message);
          reject(err);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000, // 5 min cache
          ...options
        }
      );
    });
  },

  // ─── Nominatim Geocoding ──────────────────────────────────────────────────

  /** Reverse geocode: lat/lng → address info */
  async reverseGeocode(lat, lng) {
    try {
      const url = `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1&zoom=16`;
      const data = await _rateLimitedFetch(url);
      
      const addr = data.address || {};
      return {
        displayName: data.display_name || '',
        locality: addr.suburb || addr.village || addr.town || addr.city_district || addr.city || '',
        district: addr.state_district || addr.county || '',
        city: addr.city || addr.town || '',
        state: addr.state || '',
        postcode: addr.postcode || '',
        lat: parseFloat(data.lat),
        lng: parseFloat(data.lon)
      };
    } catch (err) {
      console.error('[Location] Reverse geocode failed:', err);
      return { displayName: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, locality: '', district: '', city: '', state: '', postcode: '', lat, lng };
    }
  },

  /** Forward geocode: address string → lat/lng + address info */
  async forwardGeocode(query) {
    try {
      const url = `${NOMINATIM_BASE}/search?format=jsonv2&q=${encodeURIComponent(query)}&addressdetails=1&limit=5&countrycodes=in&viewbox=${KERALA_VIEWBOX}&bounded=0`;
      const results = await _rateLimitedFetch(url);
      
      return results.map(r => {
        const addr = r.address || {};
        return {
          displayName: r.display_name || '',
          locality: addr.suburb || addr.village || addr.town || addr.city_district || addr.city || '',
          district: addr.state_district || addr.county || '',
          city: addr.city || addr.town || '',
          state: addr.state || '',
          lat: parseFloat(r.lat),
          lng: parseFloat(r.lon),
          importance: r.importance || 0
        };
      });
    } catch (err) {
      console.error('[Location] Forward geocode failed:', err);
      return [];
    }
  },

  /** Search locations with autocomplete-friendly results */
  async searchLocations(query, options = {}) {
    const { limit = 5 } = options;
    if (!query || query.trim().length < 2) return [];

    try {
      const url = `${NOMINATIM_BASE}/search?format=jsonv2&q=${encodeURIComponent(query + ', Kerala, India')}&addressdetails=1&limit=${limit}&countrycodes=in&viewbox=${KERALA_VIEWBOX}&bounded=1`;
      const results = await _rateLimitedFetch(url);

      return results.map(r => {
        const addr = r.address || {};
        const locality = addr.suburb || addr.village || addr.town || addr.city_district || '';
        const district = addr.state_district || addr.county || '';
        const shortName = [locality, district].filter(Boolean).join(', ') || r.display_name?.split(',').slice(0, 2).join(',');
        
        return {
          displayName: shortName,
          fullName: r.display_name || '',
          locality,
          district,
          lat: parseFloat(r.lat),
          lng: parseFloat(r.lon)
        };
      });
    } catch (err) {
      console.error('[Location] Location search failed:', err);
      return [];
    }
  },

  // ─── Distance Calculation ─────────────────────────────────────────────────

  /** Calculate distance between two points using Haversine formula (returns km) */
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Earth's radius in km
    const dLat = _toRad(lat2 - lat1);
    const dLng = _toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(_toRad(lat1)) * Math.cos(_toRad(lat2)) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10; // Rounded to 1 decimal
  },

  /** Sort turfs by distance from a point, attaching .distance property */
  sortByDistance(turfs, userLat, userLng) {
    if (!userLat || !userLng || !turfs?.length) return turfs || [];

    return turfs
      .map(turf => {
        const turfLat = turf.latitude || turf.lat;
        const turfLng = turf.longitude || turf.lng;
        if (turfLat && turfLng) {
          turf.distance = this.calculateDistance(userLat, userLng, turfLat, turfLng);
        } else {
          turf.distance = null;
        }
        return turf;
      })
      .sort((a, b) => {
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;
        return a.distance - b.distance;
      });
  },

  /** Filter turfs within a radius (km) from a point */
  filterByRadius(turfs, userLat, userLng, radiusKm = 25) {
    if (!userLat || !userLng || !turfs?.length) return turfs || [];

    return turfs.filter(turf => {
      const turfLat = turf.latitude || turf.lat;
      const turfLng = turf.longitude || turf.lng;
      if (!turfLat || !turfLng) return false;
      const dist = this.calculateDistance(userLat, userLng, turfLat, turfLng);
      turf.distance = dist;
      return dist <= radiusKm;
    });
  },

  /** Format distance for display */
  formatDistance(distanceKm) {
    if (distanceKm === null || distanceKm === undefined) return '';
    if (distanceKm < 1) return `${Math.round(distanceKm * 1000)}m`;
    if (distanceKm < 10) return `${distanceKm.toFixed(1)} km`;
    return `${Math.round(distanceKm)} km`;
  },

  /** Update store with user location + resolved name */
  async setUserLocation(lat, lng, source = 'manual') {
    store.batch({ userLat: lat, userLng: lng, locationSource: source });

    // Resolve location name in background
    try {
      const geo = await this.reverseGeocode(lat, lng);
      const name = [geo.locality, geo.district].filter(Boolean).join(', ') || geo.displayName?.split(',').slice(0, 2).join(',');
      store.set('locationName', name);
    } catch {
      store.set('locationName', `${lat.toFixed(3)}, ${lng.toFixed(3)}`);
    }
  }
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function _toRad(deg) {
  return deg * (Math.PI / 180);
}

export default locationService;
