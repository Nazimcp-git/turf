// ─── Customer Explore Page (Map + Location Search) ──────────────────────────
import { TurfCard } from '../../components/turf/TurfCard.js';
import { TurfCardHorizontal } from '../../components/turf/TurfCardHorizontal.js';
import { EmptyState } from '../../components/ui/EmptyState.js';
import { Drawer } from '../../components/ui/Drawer.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { toast } from '../../components/ui/Toast.js';

import { searchService } from '../../services/searchService.js';
import { locationService } from '../../services/locationService.js';
import { SPORTS, DISTRICTS, AMENITIES } from '../../config/constants.js';
import { store } from '../../store/store.js';

export const ExplorePage = {
  _map: null,
  _markers: null,
  _userMarker: null,

  async render(container, params, query) {
    let loading = true;
    let viewMode = query.view || 'grid'; // 'grid' | 'list' | 'map'
    let searchQuery = query.q || '';
    let activeFilters = {
      sport: query.sport || '',
      district: query.district || '',
      minPrice: query.minPrice || 0,
      maxPrice: query.maxPrice || 3000,
      rating: query.rating || 0,
      amenities: query.amenities ? query.amenities.split(',') : [],
      locationLat: null,
      locationLng: null,
      radiusKm: 0
    };
    let sortBy = query.sort || 'relevance';
    let searchResults = [];
    let debounceTimer = null;
    let locationSearchTimer = null;
    let locationSearchResults = [];

    // If user has location, default sort to distance
    const userLat = store.get('userLat');
    const userLng = store.get('userLng');
    if (userLat && userLng && !query.sort) {
      sortBy = 'distance';
    }

    const performSearch = async () => {
      loading = true;
      renderHtml();

      try {
        searchResults = await searchService.search(searchQuery, activeFilters, sortBy);
      } catch (err) {
        toast.error('Search failed. Please try again.');
        console.error('Search error:', err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const updateUrlParams = () => {
      const parts = [];
      if (searchQuery) parts.push(`q=${encodeURIComponent(searchQuery)}`);
      if (activeFilters.sport) parts.push(`sport=${activeFilters.sport}`);
      if (activeFilters.district) parts.push(`district=${activeFilters.district}`);
      if (activeFilters.minPrice > 0) parts.push(`minPrice=${activeFilters.minPrice}`);
      if (activeFilters.maxPrice < 3000) parts.push(`maxPrice=${activeFilters.maxPrice}`);
      if (activeFilters.rating > 0) parts.push(`rating=${activeFilters.rating}`);
      if (activeFilters.amenities.length) parts.push(`amenities=${activeFilters.amenities.join(',')}`);
      if (viewMode !== 'grid') parts.push(`view=${viewMode}`);
      if (sortBy !== 'relevance') parts.push(`sort=${sortBy}`);

      const hash = `#/explore${parts.length ? '?' + parts.join('&') : ''}`;
      window.history.replaceState(null, '', hash);
    };

    const renderHtml = () => {
      container.innerHTML = `
        <div class="space-y-4 pb-6">
          <!-- Sticky Search & Filter Header -->
          <div class="px-4 pt-3 space-y-3 sticky top-0 z-40 bg-surface-light dark:bg-surface-dark backdrop-blur-md bg-opacity-80 border-b border-gray-100 dark:border-white/5 pb-3">
            <div class="flex gap-2">
              <!-- Search Bar -->
              <div class="relative flex-1">
                <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="search" class="w-4 h-4 text-gray-500"></i></span>
                <input type="text" id="input-search" value="${searchQuery}" placeholder="Search turfs, places, sports..." class="w-full pl-10 pr-10 py-3 bg-white dark:bg-navy-light border border-gray-100 dark:border-white/5 rounded-xl text-xs focus:border-turf-500 transition-colors text-gray-900 dark:text-white placeholder-gray-500"/>
                ${searchQuery ? `
                  <button class="absolute inset-y-0 right-0 pr-3 flex items-center" id="btn-clear-search">
                    <i data-lucide="x" class="w-4 h-4 text-gray-500 hover:text-white"></i>
                  </button>
                ` : ''}
              </div>
              
              <!-- Filter Trigger -->
              <button class="p-3 bg-white dark:bg-navy-light border border-gray-100 dark:border-white/5 rounded-xl flex items-center justify-center btn-press relative" id="btn-filter-drawer">
                <i data-lucide="sliders-horizontal" class="w-4.5 h-4.5 text-gray-700 dark:text-gray-300"></i>
                ${getActiveFilterCount() > 0 ? `
                  <span class="absolute -top-1 -right-1 w-5 h-5 bg-turf-500 text-navy font-extrabold text-[10px] rounded-full flex items-center justify-center border-2 border-white dark:border-navy">${getActiveFilterCount()}</span>
                ` : ''}
              </button>
            </div>

            <!-- Inline Sport Selection Pills -->
            <div class="flex overflow-x-auto no-scrollbar gap-2 pb-1">
              <button class="px-3.5 py-1.5 rounded-xl border text-[10px] font-extrabold whitespace-nowrap transition-all btn-press
                ${!activeFilters.sport 
                  ? 'border-turf-500 bg-turf-500/10 text-turf-500' 
                  : 'border-gray-100 dark:border-white/5 bg-white dark:bg-navy-light text-gray-600 dark:text-gray-400'}" 
                data-sport-pill="">
                All Sports
              </button>
              ${Object.values(SPORTS).map(s => `
                <button class="px-3.5 py-1.5 rounded-xl border text-[10px] font-extrabold whitespace-nowrap transition-all btn-press flex items-center gap-1
                  ${activeFilters.sport === s.key 
                    ? 'border-turf-500 bg-turf-500/10 text-turf-500' 
                    : 'border-gray-100 dark:border-white/5 bg-white dark:bg-navy-light text-gray-600 dark:text-gray-400'}" 
                  data-sport-pill="${s.key}">
                  <span>${s.emoji}</span>
                  <span>${s.label}</span>
                </button>
              `).join('')}
            </div>

            <!-- Sorting and View Toggle Bar -->
            <div class="flex items-center justify-between text-xs pt-1">
              <div class="flex items-center gap-1.5">
                <span class="text-gray-500 font-semibold">Sort by:</span>
                <select id="select-sort" class="bg-transparent text-gray-900 dark:text-white font-bold cursor-pointer focus:ring-0 focus:border-0 border-0 p-0 pr-6 text-xs">
                  <option value="relevance" ${sortBy === 'relevance' ? 'selected' : ''}>Relevance</option>
                  ${userLat ? `<option value="distance" ${sortBy === 'distance' ? 'selected' : ''}>Nearest First</option>` : ''}
                  <option value="price-low" ${sortBy === 'price-low' ? 'selected' : ''}>Price: Low to High</option>
                  <option value="price-high" ${sortBy === 'price-high' ? 'selected' : ''}>Price: High to Low</option>
                  <option value="rating" ${sortBy === 'rating' ? 'selected' : ''}>Ratings</option>
                  <option value="reviews" ${sortBy === 'reviews' ? 'selected' : ''}>Popularity</option>
                </select>
              </div>
              <div class="flex items-center bg-gray-100 dark:bg-navy p-0.5 rounded-lg border border-gray-100 dark:border-white/5">
                <button class="p-1 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-navy-light text-turf-500 shadow-sm' : 'text-gray-500'}" data-view="grid">
                  <i data-lucide="grid" class="w-4 h-4"></i>
                </button>
                <button class="p-1 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-navy-light text-turf-500 shadow-sm' : 'text-gray-500'}" data-view="list">
                  <i data-lucide="list" class="w-4 h-4"></i>
                </button>
                <button class="p-1 rounded-md transition-colors ${viewMode === 'map' ? 'bg-white dark:bg-navy-light text-turf-500 shadow-sm' : 'text-gray-500'}" data-view="map">
                  <i data-lucide="map" class="w-4 h-4"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- Listings Area -->
          <div class="${viewMode === 'map' ? '' : 'px-4'}">
            ${loading ? renderShimmers() : renderResults()}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();

      // Init map if in map view
      if (viewMode === 'map' && !loading) {
        setTimeout(() => initExploreMap(), 100);
      }
    };

    const renderShimmers = () => {
      if (viewMode === 'map') {
        return `<div class="px-4"><div class="h-[60vh] bg-gray-100 dark:bg-navy-light rounded-2xl skeleton shadow-sm"></div></div>`;
      }
      if (viewMode === 'grid') {
        return `
          <div class="grid grid-cols-2 gap-4">
            ${Array(4).fill(Skeleton.turfCard()).join('')}
          </div>
        `;
      }
      return `
        <div class="space-y-4">
          ${Array(4).fill('<div class="h-28 bg-white dark:bg-navy-light rounded-2xl skeleton shadow-sm"></div>').join('')}
        </div>
      `;
    };

    const renderResults = () => {
      if (viewMode === 'map') {
        return `
          <div class="relative">
            <div id="explore-map" class="rounded-none" style="height: calc(100vh - 220px); z-index: 1;"></div>
            <div class="absolute bottom-4 left-4 right-4 z-[10] pointer-events-none flex justify-center">
              <p class="text-center text-[10px] font-bold text-gray-500 dark:text-gray-400 bg-white/80 dark:bg-navy/80 backdrop-blur-sm rounded-full px-3 py-1.5 pointer-events-auto">
                ${searchResults.length} turf${searchResults.length !== 1 ? 's' : ''} found
              </p>
            </div>
          </div>
        `;
      }

      if (searchResults.length === 0) {
        return EmptyState.render({
          type: 'no-results',
          title: 'No Turfs Found',
          desc: 'Try broadening your search term or clearing some filters.',
          cta: {
            label: 'Reset Filters',
            onClick: () => {
              activeFilters = { sport: '', district: '', minPrice: 0, maxPrice: 3000, rating: 0, amenities: [], locationLat: null, locationLng: null, radiusKm: 0 };
              searchQuery = '';
              performSearch();
            }
          }
        });
      }

      if (viewMode === 'grid') {
        return `
          <div class="grid grid-cols-2 gap-4" id="explore-grid">
            ${searchResults.map(t => TurfCard.render(t)).join('')}
          </div>
        `;
      }

      return `
        <div class="space-y-4" id="explore-list">
          ${searchResults.map(t => TurfCardHorizontal.render(t)).join('')}
        </div>
      `;
    };

    const initExploreMap = () => {
      const mapEl = container.querySelector('#explore-map');
      if (!mapEl || !window.L) return;

      // Destroy old map
      if (ExplorePage._map) {
        try { ExplorePage._map.remove(); } catch {}
        ExplorePage._map = null;
      }

      const uLat = store.get('userLat');
      const uLng = store.get('userLng');
      const cLat = uLat || 10.5;
      const cLng = uLng || 76.3;

      ExplorePage._map = L.map(mapEl, {
        zoomControl: false,
        attributionControl: false,
        markerZoomAnimation: false
      }).setView([cLat, cLng], uLat ? 11 : 8);

      L.control.zoom({ position: 'topright' }).addTo(ExplorePage._map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
      }).addTo(ExplorePage._map);

      // User location marker
      if (uLat && uLng) {
        const userIcon = L.divIcon({
          className: 'bg-transparent border-0',
          html: `<div class="user-location-marker"></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        ExplorePage._userMarker = L.marker([uLat, uLng], { icon: userIcon, interactive: false }).addTo(ExplorePage._map);
      }

      // Feature group for markers (replaces MarkerCluster so pins never disappear/group)
      ExplorePage._markers = L.featureGroup();

      searchResults.forEach(turf => {
        const tLat = turf.latitude || turf.lat;
        const tLng = turf.longitude || turf.lng;
        if (!tLat || !tLng) return;

        const sports = turf.sports || [];
        const numSports = Math.max(1, sports.length);
        const markerWidth = numSports === 1 ? 36 : (36 + (numSports - 1) * 16);
        const markerIcon = L.divIcon({
          className: 'bg-transparent border-0',
          html: `<div class="turf-map-marker" style="${numSports > 1 ? `border-radius: 9999px; width: ${markerWidth}px; padding: 0 4px; display: flex; gap: 2px;` : ''}">
            ${sports.length > 0 ? sports.map(s => SPORTS[s]?.emoji || '🏆').join('') : '⚽'}
          </div>`,
          iconSize: [markerWidth, 36],
          iconAnchor: [markerWidth / 2, 36],
          popupAnchor: [0, -40]
        });

        const marker = L.marker([tLat, tLng], { icon: markerIcon });
        const distText = turf.distance != null ? `<span style="color:#00C47D;font-weight:700;">${turf.distance < 1 ? Math.round(turf.distance * 1000) + 'm' : turf.distance.toFixed(1) + ' km'}</span>` : '';

        marker.bindPopup(`
          <div class="turf-popup-card" data-turf-id="${turf.id}" style="width: 220px; font-family: Inter, sans-serif; cursor: pointer;">
            <div style="position: relative; height: 100px; overflow: hidden;">
              <img src="${turf.coverImage || ''}" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.background='#1A1A2E';this.alt='⚽'"/>
            </div>
            <div style="padding: 10px 12px; background: white;">
              <h4 style="font-size: 13px; font-weight: 700; margin: 0 0 4px 0; color: #1A1A2E;">${turf.name}</h4>
              <div style="font-size: 11px; color: #6B7280; margin-bottom: 6px;">
                📍 ${turf.locality || ''}, ${turf.district || ''} ${distText ? ' · ' + distText : ''}
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <span style="color: #F59E0B; font-size: 11px;">★ ${(turf.rating || 0).toFixed(1)}</span>
                  <span style="color: #9CA3AF; font-size: 10px;"> (${turf.reviewCount || 0})</span>
                </div>
                <span style="font-size: 13px; font-weight: 800; color: #00C47D;">₹${turf.lowestPrice || 0}<span style="font-size: 9px; color: #9CA3AF;">/hr</span></span>
              </div>
              <button style="width:100%;margin-top:8px;padding:8px;background:#00C47D;color:white;border:none;border-radius:10px;font-size:11px;font-weight:700;cursor:pointer;">
                View & Book →
              </button>
            </div>
          </div>
        `, { closeButton: true, className: 'turf-popup' });

        ExplorePage._markers.addLayer(marker);
      });

      ExplorePage._map.addLayer(ExplorePage._markers);

      // Navigate to turf details when clicking popup card
      ExplorePage._map.on('popupopen', (e) => {
        const popupNode = e.popup.getElement();
        const popupCard = popupNode.querySelector('.turf-popup-card');
        if (popupCard) {
          popupCard.onclick = () => {
            const turfId = popupCard.getAttribute('data-turf-id');
            window.location.hash = `#/turf/${turfId}`;
          };
        }
      });

      // Fit bounds
      if (searchResults.length > 0) {
        const bounds = ExplorePage._markers.getBounds();
        if (bounds.isValid()) {
          ExplorePage._map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
        }
      }
    };

    const getActiveFilterCount = () => {
      let count = 0;
      if (activeFilters.sport) count++;
      if (activeFilters.district) count++;
      if (activeFilters.minPrice > 0 || activeFilters.maxPrice < 3000) count++;
      if (activeFilters.rating > 0) count++;
      if (activeFilters.amenities.length > 0) count += activeFilters.amenities.length;
      if (activeFilters.radiusKm > 0) count++;
      return count;
    };

    const bindEvents = () => {
      // Search typing (debounced)
      const input = document.getElementById('input-search');
      if (input) {
        input.addEventListener('input', (e) => {
          searchQuery = e.target.value;
          clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => {
            updateUrlParams();
            performSearch();
          }, 300);
        });
      }

      // Clear search button
      const clearBtn = document.getElementById('btn-clear-search');
      if (clearBtn) {
        clearBtn.onclick = () => {
          searchQuery = '';
          updateUrlParams();
          performSearch();
        };
      }

      // Sport pill filter clicks
      container.querySelectorAll('[data-sport-pill]').forEach(pill => {
        pill.onclick = () => {
          activeFilters.sport = pill.getAttribute('data-sport-pill');
          updateUrlParams();
          performSearch();
        };
      });

      // Sort changes
      const sortSelect = document.getElementById('select-sort');
      if (sortSelect) {
        sortSelect.onchange = (e) => {
          sortBy = e.target.value;
          updateUrlParams();
          performSearch();
        };
      }

      // View switcher
      container.querySelectorAll('[data-view]').forEach(btn => {
        btn.onclick = () => {
          viewMode = btn.getAttribute('data-view');
          updateUrlParams();
          renderHtml();
        };
      });

      // Filter Drawer trigger
      const filterBtn = document.getElementById('btn-filter-drawer');
      if (filterBtn) {
        filterBtn.onclick = () => openFilterDrawer();
      }

      // Card / Booking navigations inside listings
      container.addEventListener('click', (e) => {
        const bookBtn = e.target.closest('[data-action="book"]');
        if (bookBtn) {
          e.stopPropagation();
          const tId = bookBtn.getAttribute('data-turf-id');
          const turf = searchResults.find(t => t.id === tId);
          if (turf) {
            import('../../components/booking/SportsSelectorModal.js').then(({ SportsSelectorModal }) => {
              SportsSelectorModal.open(turf, (selectedSport) => {
                window.location.hash = `#/booking/${tId}/${selectedSport}`;
              });
            });
          }
          return;
        }

        const favBtn = e.target.closest('[data-action="toggle-fav"]');
        if (favBtn) {
          e.stopPropagation();
          const tId = favBtn.getAttribute('data-turf-id');
          const profile = store.get('userProfile');
          if (!profile) {
            toast.warning('Please log in to add favorites.');
            window.location.hash = '#/auth';
            return;
          }
          import('../../services/userService.js').then(({ userService }) => {
            userService.toggleFavorite(profile.uid, tId).then(isFav => {
              toast.success(isFav ? 'Added to favorites!' : 'Removed from favorites.');
              renderHtml();
            });
          });
          return;
        }

        const card = e.target.closest('.turf-card');
        if (card) {
          const tId = card.getAttribute('data-turf-id');
          window.location.hash = `#/turf/${tId}`;
        }
      });
    };

    const openFilterDrawer = () => {
      const drawerContent = `
        <div class="space-y-6 text-gray-900 dark:text-white">
          <!-- Location search -->
          <div class="space-y-2">
            <label class="text-xs font-extrabold uppercase tracking-wider text-gray-400">Search Location</label>
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3 flex items-center"><i data-lucide="search" class="w-3.5 h-3.5 text-gray-400"></i></span>
              <input type="text" id="filter-location-search" placeholder="Search a place..." class="w-full pl-9 pr-3 py-2.5 bg-gray-50 dark:bg-navy-light/50 border border-gray-100 dark:border-white/5 rounded-xl text-xs focus:border-turf-500 text-gray-900 dark:text-white"/>
              <div id="filter-loc-results" class="location-search-results hidden"></div>
            </div>
            ${store.get('userLat') ? `
              <button class="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 text-xs btn-press" id="filter-use-my-loc">
                <i data-lucide="locate" class="w-3.5 h-3.5 text-blue-500"></i>
                <span class="font-bold text-blue-700 dark:text-blue-400">Use my current location</span>
              </button>
            ` : ''}
          </div>

          <!-- Distance radius (only shown when location filter active) -->
          <div class="space-y-2" id="filter-radius-section" style="${activeFilters.radiusKm > 0 ? '' : 'display:none'}">
            <div class="flex justify-between items-center text-xs">
              <label class="font-extrabold uppercase tracking-wider text-gray-400">Within Distance</label>
              <span class="font-bold text-turf-500"><span id="label-radius">${activeFilters.radiusKm || 25}</span> km</span>
            </div>
            <input type="range" id="filter-radius-range" min="5" max="100" step="5" value="${activeFilters.radiusKm || 25}" class="w-full h-1.5 bg-gray-200 dark:bg-navy rounded-lg appearance-none cursor-pointer accent-turf-500"/>
          </div>

          <!-- District selection -->
          <div class="space-y-2">
            <label class="text-xs font-extrabold uppercase tracking-wider text-gray-400">Select District</label>
            <select id="filter-district" class="w-full px-3.5 py-3 bg-gray-50 dark:bg-navy-light/50 border border-gray-100 dark:border-white/5 rounded-xl text-xs focus:border-turf-500 text-gray-900 dark:text-white">
              <option value="">All Districts</option>
              ${DISTRICTS.map(d => `<option value="${d}" ${d === activeFilters.district ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>

          <!-- Price range slider -->
          <div class="space-y-2">
            <div class="flex justify-between items-center text-xs">
              <label class="font-extrabold uppercase tracking-wider text-gray-400">Max Budget</label>
              <span class="font-bold text-turf-500">₹<span id="label-max-price">${activeFilters.maxPrice}</span>/hr</span>
            </div>
            <input type="range" id="filter-price-range" min="300" max="3000" step="100" value="${activeFilters.maxPrice}" class="w-full h-1.5 bg-gray-200 dark:bg-navy rounded-lg appearance-none cursor-pointer accent-turf-500"/>
          </div>

          <!-- Minimum Rating -->
          <div class="space-y-2">
            <label class="text-xs font-extrabold uppercase tracking-wider text-gray-400">Minimum Rating</label>
            <div class="flex gap-2" id="filter-rating-options">
              ${[0, 3, 4, 4.5].map(stars => `
                <button class="flex-1 py-2 rounded-xl text-xs border font-extrabold transition-all btn-press
                  ${activeFilters.rating === stars 
                    ? 'border-turf-500 bg-turf-500/10 text-turf-500' 
                    : 'border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-navy-light'}" 
                  data-rating-val="${stars}">
                  ${stars === 0 ? 'All' : stars + '★+'}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Amenities checkboxes -->
          <div class="space-y-2">
            <label class="text-xs font-extrabold uppercase tracking-wider text-gray-400 block mb-2">Amenities</label>
            <div class="grid grid-cols-2 gap-3">
              ${Object.values(AMENITIES).map(a => {
                const checked = activeFilters.amenities.includes(a.key);
                return `
                  <label class="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" value="${a.key}" ${checked ? 'checked' : ''} class="w-4 h-4 rounded text-turf-500 bg-gray-50 dark:bg-navy border-gray-100 dark:border-white/5 focus:ring-0 focus:ring-offset-0" data-amenity-checkbox/>
                    <span class="text-gray-700 dark:text-gray-300 capitalize">${a.label}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Apply & Clear Buttons -->
          <div class="flex gap-4 pt-4 border-t border-gray-100 dark:border-white/5">
            <button class="flex-1 py-3.5 bg-gray-100 dark:bg-navy text-gray-900 dark:text-white font-extrabold rounded-xl btn-press text-xs tracking-wider" id="btn-reset-filters">Clear All</button>
            <button class="flex-1 py-3.5 bg-turf-500 text-navy font-extrabold rounded-xl shadow-lg shadow-turf-500/10 btn-press text-xs tracking-wider" id="btn-apply-filters">Apply Filters</button>
          </div>
        </div>
      `;

      Drawer.open({
        title: 'Filters',
        content: drawerContent
      });

      if (window.lucide) lucide.createIcons();

      // Location search in filter drawer
      const locSearch = document.getElementById('filter-location-search');
      const locResults = document.getElementById('filter-loc-results');
      const radiusSection = document.getElementById('filter-radius-section');

      if (locSearch && locResults) {
        locSearch.addEventListener('input', (e) => {
          const q = e.target.value.trim();
          clearTimeout(locationSearchTimer);
          if (q.length < 2) { locResults.classList.add('hidden'); return; }

          locationSearchTimer = setTimeout(async () => {
            const results = await locationService.searchLocations(q);
            locationSearchResults = results;

            if (results.length === 0) {
              locResults.innerHTML = `<div class="px-4 py-3 text-xs text-gray-500">No results</div>`;
            } else {
              locResults.innerHTML = results.map((r, i) => `
                <button class="w-full text-left px-4 py-3 text-xs hover:bg-gray-50 dark:hover:bg-navy-light/50 transition-colors border-b border-gray-50 dark:border-white/5 last:border-0 flex items-center gap-2" data-filter-loc="${i}">
                  <i data-lucide="map-pin" class="w-3.5 h-3.5 text-turf-500 flex-shrink-0"></i>
                  <span class="truncate">${r.displayName}</span>
                </button>
              `).join('');
            }
            locResults.classList.remove('hidden');
            if (window.lucide) lucide.createIcons({ nodes: [locResults] });
          }, 500);
        });

        locResults.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-filter-loc]');
          if (!btn) return;
          const idx = parseInt(btn.getAttribute('data-filter-loc'), 10);
          const loc = locationSearchResults[idx];
          if (!loc) return;

          activeFilters.locationLat = loc.lat;
          activeFilters.locationLng = loc.lng;
          activeFilters.radiusKm = 25;
          locSearch.value = loc.displayName;
          locResults.classList.add('hidden');
          if (radiusSection) radiusSection.style.display = '';
        });
      }

      // "Use my location" in filter
      const useMyLocBtn = document.getElementById('filter-use-my-loc');
      if (useMyLocBtn) {
        useMyLocBtn.onclick = () => {
          activeFilters.locationLat = store.get('userLat');
          activeFilters.locationLng = store.get('userLng');
          activeFilters.radiusKm = 25;
          if (locSearch) locSearch.value = store.get('locationName') || 'My Location';
          if (radiusSection) radiusSection.style.display = '';
        };
      }

      // Radius slider
      const radiusSlider = document.getElementById('filter-radius-range');
      if (radiusSlider) {
        radiusSlider.oninput = (e) => {
          document.getElementById('label-radius').textContent = e.target.value;
        };
      }

      // Price slider
      const priceSlider = document.getElementById('filter-price-range');
      if (priceSlider) {
        priceSlider.oninput = (e) => {
          document.getElementById('label-max-price').textContent = e.target.value;
        };
      }

      // Rating selector
      const ratingOptions = document.getElementById('filter-rating-options');
      let chosenRating = activeFilters.rating;
      if (ratingOptions) {
        ratingOptions.onclick = (e) => {
          const btn = e.target.closest('[data-rating-val]');
          if (btn) {
            chosenRating = parseFloat(btn.getAttribute('data-rating-val'));
            ratingOptions.querySelectorAll('[data-rating-val]').forEach(b => {
              b.classList.remove('border-turf-500', 'bg-turf-500/10', 'text-turf-500');
            });
            btn.classList.add('border-turf-500', 'bg-turf-500/10', 'text-turf-500');
          }
        };
      }

      // Reset inside drawer
      document.getElementById('btn-reset-filters').onclick = () => {
        activeFilters = { sport: '', district: '', minPrice: 0, maxPrice: 3000, rating: 0, amenities: [], locationLat: null, locationLng: null, radiusKm: 0 };
        sortBy = userLat ? 'distance' : 'relevance';
        Drawer.close();
        updateUrlParams();
        performSearch();
      };

      // Apply filters
      document.getElementById('btn-apply-filters').onclick = () => {
        const chosenDistrict = document.getElementById('filter-district').value;
        const chosenMaxPrice = parseInt(priceSlider.value, 10);
        const chosenRadius = radiusSlider ? parseInt(radiusSlider.value, 10) : 0;
        
        const chosenAmenities = [];
        document.querySelectorAll('[data-amenity-checkbox]:checked').forEach(cb => {
          chosenAmenities.push(cb.value);
        });

        activeFilters.district = chosenDistrict;
        activeFilters.maxPrice = chosenMaxPrice;
        activeFilters.rating = chosenRating;
        activeFilters.amenities = chosenAmenities;
        if (activeFilters.locationLat) {
          activeFilters.radiusKm = chosenRadius;
        }

        Drawer.close();
        updateUrlParams();
        performSearch();
      };
    };

    // Trigger initial search
    performSearch();

    return () => {
      clearTimeout(debounceTimer);
      clearTimeout(locationSearchTimer);
      if (ExplorePage._map) {
        try { ExplorePage._map.remove(); } catch {}
        ExplorePage._map = null;
      }
    };
  }
};

export default ExplorePage.render;
