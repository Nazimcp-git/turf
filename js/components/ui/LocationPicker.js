// ─── Location Picker Component ────────────────────────────────────────────────
// Interactive Leaflet map + Nominatim search for selecting a location.
// Used by TurfEditorPage (inline) and HomePage (modal).

import { locationService } from '../../services/locationService.js';

// Debounce helper
let _debounceTimer = null;
function _debounce(fn, delay) {
  return (...args) => {
    clearTimeout(_debounceTimer);
    _debounceTimer = setTimeout(() => fn(...args), delay);
  };
}

export const LocationPicker = {
  _map: null,
  _marker: null,
  _searchResults: [],

  /**
   * Render the location picker HTML
   * @param {Object} opts
   * @param {number} opts.lat - Initial latitude
   * @param {number} opts.lng - Initial longitude
   * @param {string} opts.id - Unique container ID prefix
   * @param {number} opts.height - Map height in px (default 220)
   * @param {boolean} opts.showSearch - Show search bar (default true)
   * @param {boolean} opts.showGPS - Show "Use My Location" button (default true)
   */
  render({ lat = 10.0, lng = 76.3, id = 'loc-picker', height = 220, showSearch = true, showGPS = true } = {}) {
    return `
      <div class="location-picker-container space-y-3" data-picker-id="${id}">
        ${showSearch ? `
          <div class="relative">
            <div class="relative flex gap-2">
              <div class="relative flex-1">
                <span class="absolute inset-y-0 left-0 pl-3 flex items-center"><i data-lucide="search" class="w-4 h-4 text-gray-400"></i></span>
                <input type="text" id="${id}-search-input" placeholder="Search location..." 
                  class="w-full pl-9 pr-3 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:border-turf-500"/>
              </div>
              ${showGPS ? `
                <button id="${id}-gps-btn" class="px-3 bg-turf-500/10 border border-turf-500/20 rounded-xl flex items-center gap-1.5 btn-press hover:bg-turf-500/20 transition-colors" title="Use my location">
                  <i data-lucide="locate" class="w-4 h-4 text-turf-500"></i>
                </button>
              ` : ''}
            </div>
            <div id="${id}-search-results" class="location-search-results hidden"></div>
          </div>
        ` : ''}
        
        <div id="${id}-map" class="rounded-2xl overflow-hidden border border-gray-100 dark:border-white/10 shadow-sm" style="height: ${height}px; z-index: 1;"></div>
        
        <div id="${id}-address" class="flex items-start gap-2 px-1 min-h-[24px]">
          <i data-lucide="map-pin" class="w-4 h-4 text-turf-500 mt-0.5 flex-shrink-0"></i>
          <span class="text-xs text-gray-600 dark:text-gray-400" id="${id}-address-text">Click on map or search to set location</span>
        </div>
        
        <input type="hidden" id="${id}-lat" value="${lat}" />
        <input type="hidden" id="${id}-lng" value="${lng}" />
      </div>
    `;
  },

  /**
   * Initialize the Leaflet map and bind events
   * @param {HTMLElement} container - The container element
   * @param {Object} opts
   * @param {string} opts.id - Unique container ID prefix
   * @param {number} opts.lat - Initial latitude
   * @param {number} opts.lng - Initial longitude
   * @param {Function} opts.onChange - Callback when location changes: ({ lat, lng, displayName, locality, district })
   */
  init(container, { id = 'loc-picker', lat = 10.0, lng = 76.3, onChange = null } = {}) {
    if (!window.L) {
      console.error('[LocationPicker] Leaflet.js not loaded');
      return;
    }

    const mapEl = container.querySelector(`#${id}-map`);
    if (!mapEl) return;

    // Initialize map
    this._map = L.map(mapEl, {
      zoomControl: false,
      attributionControl: false,
      markerZoomAnimation: false
    }).setView([lat, lng], 13);

    // Add zoom control to top-right
    L.control.zoom({ position: 'topright' }).addTo(this._map);

    // OSM tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(this._map);

    // Place initial marker
    const markerIcon = L.divIcon({
      className: 'bg-transparent border-0',
      html: `<div class="turf-map-marker">📍</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -36]
    });

    this._marker = L.marker([lat, lng], { icon: markerIcon, draggable: true }).addTo(this._map);

    // Marker drag end → update location
    this._marker.on('dragend', async () => {
      const pos = this._marker.getLatLng();
      await this._updateLocation(container, id, pos.lat, pos.lng, onChange);
    });

    // Map click → move marker
    this._map.on('click', async (e) => {
      this._marker.setLatLng(e.latlng);
      await this._updateLocation(container, id, e.latlng.lat, e.latlng.lng, onChange);
    });

    // Search input
    const searchInput = container.querySelector(`#${id}-search-input`);
    const searchResultsEl = container.querySelector(`#${id}-search-results`);
    
    if (searchInput && searchResultsEl) {
      const doSearch = _debounce(async (query) => {
        if (query.length < 2) {
          searchResultsEl.classList.add('hidden');
          return;
        }

        const results = await locationService.searchLocations(query);
        this._searchResults = results;

        if (results.length === 0) {
          searchResultsEl.innerHTML = `<div class="px-4 py-3 text-xs text-gray-500">No locations found</div>`;
        } else {
          searchResultsEl.innerHTML = results.map((r, i) => `
            <button class="w-full text-left px-4 py-3 text-xs hover:bg-gray-50 dark:hover:bg-navy-light/50 transition-colors border-b border-gray-50 dark:border-white/5 last:border-0 flex items-center gap-2" data-loc-idx="${i}">
              <i data-lucide="map-pin" class="w-3.5 h-3.5 text-turf-500 flex-shrink-0"></i>
              <span class="text-gray-800 dark:text-gray-200 truncate">${r.displayName}</span>
            </button>
          `).join('');
        }

        searchResultsEl.classList.remove('hidden');
        if (window.lucide) lucide.createIcons({ nodes: [searchResultsEl] });
      }, 500);

      searchInput.addEventListener('input', (e) => doSearch(e.target.value.trim()));
      searchInput.addEventListener('focus', () => {
        if (searchInput.value.trim().length >= 2) {
          searchResultsEl.classList.remove('hidden');
        }
      });

      // Click on search result
      searchResultsEl.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-loc-idx]');
        if (!btn) return;

        const idx = parseInt(btn.getAttribute('data-loc-idx'), 10);
        const loc = this._searchResults[idx];
        if (!loc) return;

        searchInput.value = loc.displayName;
        searchResultsEl.classList.add('hidden');

        this._marker.setLatLng([loc.lat, loc.lng]);
        this._map.flyTo([loc.lat, loc.lng], 15, { duration: 1 });
        await this._updateLocation(container, id, loc.lat, loc.lng, onChange, loc);
      });

      // Close search results on outside click
      document.addEventListener('click', (e) => {
        if (!e.target.closest(`[data-picker-id="${id}"]`)) {
          searchResultsEl.classList.add('hidden');
        }
      });
    }

    // GPS button
    const gpsBtn = container.querySelector(`#${id}-gps-btn`);
    if (gpsBtn) {
      gpsBtn.addEventListener('click', async () => {
        gpsBtn.disabled = true;
        gpsBtn.innerHTML = `<span class="w-4 h-4 border-2 border-turf-500 border-t-transparent rounded-full animate-spin"></span>`;

        try {
          const coords = await locationService.getCurrentPosition();
          this._marker.setLatLng([coords.lat, coords.lng]);
          this._map.flyTo([coords.lat, coords.lng], 15, { duration: 1 });
          await this._updateLocation(container, id, coords.lat, coords.lng, onChange);
        } catch (err) {
          console.warn('[LocationPicker] GPS failed:', err.message);
          // Show error in address
          const addrText = container.querySelector(`#${id}-address-text`);
          if (addrText) addrText.textContent = 'Location permission denied. Try searching instead.';
        } finally {
          gpsBtn.disabled = false;
          gpsBtn.innerHTML = `<i data-lucide="locate" class="w-4 h-4 text-turf-500"></i>`;
          if (window.lucide) lucide.createIcons({ nodes: [gpsBtn] });
        }
      });
    }

    // Fix map size if hidden initially (e.g., in accordion)
    setTimeout(() => {
      if (this._map) this._map.invalidateSize();
    }, 300);

    // Initial reverse geocode if lat/lng are set
    if (lat && lng && lat !== 10.0) {
      this._updateLocation(container, id, lat, lng, onChange);
    }
  },

  /** Internal: update hidden fields, address text, and call onChange */
  async _updateLocation(container, id, lat, lng, onChange, existingGeo = null) {
    // Update hidden inputs
    const latInput = container.querySelector(`#${id}-lat`);
    const lngInput = container.querySelector(`#${id}-lng`);
    if (latInput) latInput.value = lat;
    if (lngInput) lngInput.value = lng;

    // Resolve address
    const addrText = container.querySelector(`#${id}-address-text`);
    if (addrText) addrText.textContent = 'Resolving address...';

    let geo = existingGeo;
    if (!geo || !geo.locality) {
      geo = await locationService.reverseGeocode(lat, lng);
    }

    const displayAddr = [geo.locality, geo.district, geo.state].filter(Boolean).join(', ') || geo.displayName || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    if (addrText) addrText.textContent = displayAddr;

    // Callback
    if (onChange) {
      onChange({
        lat,
        lng,
        displayName: displayAddr,
        locality: geo.locality || '',
        district: geo.district || ''
      });
    }
  },

  /** Get current selected location */
  getLocation(container, id = 'loc-picker') {
    const latInput = container.querySelector(`#${id}-lat`);
    const lngInput = container.querySelector(`#${id}-lng`);
    return {
      lat: latInput ? parseFloat(latInput.value) : null,
      lng: lngInput ? parseFloat(lngInput.value) : null
    };
  },

  /** Destroy map instance */
  destroy() {
    if (this._map) {
      this._map.remove();
      this._map = null;
      this._marker = null;
    }
  }
};

export default LocationPicker;
