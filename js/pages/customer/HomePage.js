// ─── Customer Home Page (Map-Centric) ────────────────────────────────────────
import { HeroBanner } from '../../components/home/HeroBanner.js';
import { CategoryGrid } from '../../components/home/CategoryGrid.js';
import { NearbyTurfs } from '../../components/home/NearbyTurfs.js';
import { FeaturedTurfs } from '../../components/home/FeaturedTurfs.js';
import { QuickBook } from '../../components/home/QuickBook.js';
import { OfferStrip } from '../../components/home/OfferStrip.js';
import { Modal } from '../../components/ui/Modal.js';
import { toast } from '../../components/ui/Toast.js';

import { turfService } from '../../services/turfService.js';
import { bookingService } from '../../services/bookingService.js';
import { locationService } from '../../services/locationService.js';
import { store } from '../../store/store.js';
import { DISTRICTS, SPORTS } from '../../config/constants.js';

export const HomePage = {
  _map: null,
  _markers: [],
  _userMarker: null,

  async render(container) {
    let loading = true;
    let locationGranted = store.get('userLat') !== null;
    let activeDistrict = store.get('selectedDistrict') || 'Ernakulam';
    let locationName = store.get('locationName') || activeDistrict;
    let featuredListings = [];
    let nearbyListings = [];
    let recentBookings = [];

    const loadData = async () => {
      loading = true;
      renderHtml();
      
      try {
        const userLat = store.get('userLat');
        const userLng = store.get('userLng');

        // Fetch nearby turfs (location-based) or district turfs (fallback)
        if (userLat && userLng) {
          nearbyListings = await turfService.getNearbyTurfs(userLat, userLng, { radiusKm: 50, limit: 8 });
        } else {
          const allInDistrict = await turfService.getAllTurfs({ district: activeDistrict });
          nearbyListings = allInDistrict.slice(0, 4);
        }

        // Fetch featured turfs
        featuredListings = await turfService.getAllTurfs({ isFeatured: true });
        // Attach distance to featured too
        if (userLat && userLng) {
          featuredListings = locationService.sortByDistance(featuredListings, userLat, userLng);
        }

        // Fetch user's recent bookings for quick rebook
        const profile = store.get('userProfile');
        if (profile) {
          recentBookings = await bookingService.getUserBookings(profile.uid);
        }
      } catch (err) {
        console.error('Home Page loading failed:', err);
        toast.error('Failed to load turf listings.');
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const renderHtml = () => {
      container.innerHTML = `
        <div class="space-y-6 pb-6">
          <!-- Header/TopBar (Custom home variant) -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 z-40 bg-surface-light dark:bg-surface-dark backdrop-blur-md bg-opacity-80 border-b border-gray-100 dark:border-white/5 pb-3">
            <div class="flex flex-col">
              <span class="text-[10px] uppercase font-bold tracking-widest text-gray-400">Your Location</span>
              <button class="flex items-center gap-1.5 text-sm font-extrabold text-gray-900 dark:text-white mt-0.5 btn-press" id="btn-select-location">
                <i data-lucide="map-pin" class="w-4 h-4 text-turf-500"></i>
                <span id="label-district" class="truncate max-w-[180px]">${locationName}</span>
                <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-gray-500"></i>
              </button>
            </div>
            
            <div class="flex items-center gap-2">
              <button onclick="window.location.hash='#/notifications'" class="p-2.5 rounded-xl bg-gray-50 dark:bg-navy-light/50 border border-gray-100 dark:border-white/5 relative btn-press">
                <i data-lucide="bell" class="w-5 h-5 text-gray-700 dark:text-gray-300"></i>
                ${store.get('unreadNotifCount') > 0 ? `
                  <span class="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
                ` : ''}
              </button>
            </div>
          </div>

          <!-- Hero Banners -->
          <div id="hero-banner-container"></div>

          <!-- Interactive Map Section -->
          <div class="px-4" id="home-map-section">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-base font-extrabold text-gray-900 dark:text-white">Explore on Map</h3>
              <button onclick="window.location.hash='#/explore'" class="text-xs font-semibold text-turf-500 btn-press flex items-center gap-1">
                <span>Full Map</span>
                <i data-lucide="expand" class="w-3 h-3"></i>
              </button>
            </div>
            <div id="home-map" class="rounded-2xl overflow-hidden border border-gray-100 dark:border-white/10 shadow-md" style="height: 240px; z-index: 1;"></div>
          </div>

          <!-- Sport Category Grid -->
          <div id="category-grid-container"></div>

          <!-- Special Offer Strip -->
          <div id="offer-strip-container"></div>

          <!-- Quick Book/Book Again -->
          <div id="quick-book-container"></div>

          <!-- Nearby Turfs Section -->
          <div id="nearby-turfs-container"></div>

          <!-- Featured Turfs Section -->
          <div id="featured-turfs-container"></div>
        </div>
      `;

      // Render Sub-components
      const bannerDiv = container.querySelector('#hero-banner-container');
      if (bannerDiv) {
        bannerDiv.innerHTML = HeroBanner.render(null);
        HeroBanner.init(bannerDiv);
      }

      const categoryDiv = container.querySelector('#category-grid-container');
      if (categoryDiv) {
        categoryDiv.innerHTML = CategoryGrid.render();
        CategoryGrid.attachEvents(categoryDiv, (sportKey) => {
          window.location.hash = `#/explore?sport=${sportKey}`;
        });
      }

      const offerDiv = container.querySelector('#offer-strip-container');
      if (offerDiv) {
        offerDiv.innerHTML = OfferStrip.render();
        OfferStrip.attachEvents(offerDiv);
      }

      const quickDiv = container.querySelector('#quick-book-container');
      if (quickDiv) {
        quickDiv.innerHTML = QuickBook.render(recentBookings, { loading });
      }

      const nearbyDiv = container.querySelector('#nearby-turfs-container');
      if (nearbyDiv) {
        nearbyDiv.innerHTML = NearbyTurfs.render(nearbyListings, { loading, locationGranted, locationName });
      }

      const featuredDiv = container.querySelector('#featured-turfs-container');
      if (featuredDiv) {
        featuredDiv.innerHTML = FeaturedTurfs.render(featuredListings, { loading });
      }

      // Initialize Lucide icons
      if (window.lucide) window.lucide.createIcons();

      // Bind events
      bindEvents();

      // Initialize map (after DOM ready)
      if (!loading) {
        setTimeout(() => initHomeMap(), 100);
      }
    };

    const initHomeMap = () => {
      const mapEl = container.querySelector('#home-map');
      if (!mapEl || !window.L) return;

      // Destroy old map if exists
      if (HomePage._map) {
        try { HomePage._map.remove(); } catch {}
        HomePage._map = null;
      }

      const userLat = store.get('userLat');
      const userLng = store.get('userLng');
      const centerLat = userLat || 10.0;
      const centerLng = userLng || 76.3;
      const zoom = userLat ? 11 : 8;

      HomePage._map = L.map(mapEl, {
        zoomControl: false,
        attributionControl: false,
        markerZoomAnimation: false
      }).setView([centerLat, centerLng], zoom);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
      }).addTo(HomePage._map);

      // User location marker (pulsing blue dot)
      if (userLat && userLng) {
        const userIcon = L.divIcon({
          className: 'bg-transparent border-0',
          html: `<div class="user-location-marker"></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        HomePage._userMarker = L.marker([userLat, userLng], { icon: userIcon, interactive: false }).addTo(HomePage._map);
      }

      // Turf markers
      const allTurfs = [...nearbyListings, ...featuredListings];
      const seen = new Set();
      HomePage._markers = [];

      allTurfs.forEach(turf => {
        if (seen.has(turf.id)) return;
        seen.add(turf.id);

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

        const marker = L.marker([tLat, tLng], { icon: markerIcon }).addTo(HomePage._map);

        const distText = turf.distance != null ? `<span class="text-turf-500 font-bold">${turf.distance < 1 ? Math.round(turf.distance * 1000) + 'm' : turf.distance.toFixed(1) + ' km'}</span>` : '';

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

        HomePage._markers.push(marker);
      });

      // Navigate to turf details when clicking popup card
      HomePage._map.on('popupopen', (e) => {
        const popupNode = e.popup.getElement();
        const popupCard = popupNode.querySelector('.turf-popup-card');
        if (popupCard) {
          popupCard.onclick = () => {
            const turfId = popupCard.getAttribute('data-turf-id');
            window.location.hash = `#/turf/${turfId}`;
          };
        }
      });

      // Fit map bounds to show all markers
      if (HomePage._markers.length > 0) {
        const allLatLngs = HomePage._markers.map(m => m.getLatLng());
        if (userLat && userLng) allLatLngs.push(L.latLng(userLat, userLng));
        const bounds = L.latLngBounds(allLatLngs);
        HomePage._map.fitBounds(bounds, { padding: [30, 30], maxZoom: 13 });
      }
    };

    const bindEvents = () => {
      // Allow location button inside Nearby component
      const allowLocBtn = container.querySelector('#btn-allow-location');
      if (allowLocBtn) {
        allowLocBtn.onclick = async () => {
          allowLocBtn.disabled = true;
          allowLocBtn.innerHTML = `<span class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span> <span>Locating...</span>`;
          try {
            const coords = await locationService.getCurrentPosition();
            await locationService.setUserLocation(coords.lat, coords.lng, 'gps');
            locationGranted = true;
            locationName = store.get('locationName') || 'Your Location';
            toast.success('Location access granted!');
            loadData();
          } catch {
            toast.error('Location permission denied.');
            allowLocBtn.disabled = false;
            allowLocBtn.innerHTML = `<i data-lucide="locate" class="w-3.5 h-3.5"></i> <span>Use My Location</span>`;
            if (window.lucide) lucide.createIcons({ nodes: [allowLocBtn] });
          }
        };
      }

      // Search location button inside Nearby component
      const searchLocBtn = container.querySelector('#btn-search-location');
      if (searchLocBtn) {
        searchLocBtn.onclick = () => openLocationPicker();
      }

      // Select Location Button
      const locBtn = document.getElementById('btn-select-location');
      if (locBtn) {
        locBtn.onclick = () => openLocationPicker();
      }

      // Turf Card clicks (details, favorites, booking)
      container.addEventListener('click', (e) => {
        const bookBtn = e.target.closest('[data-action="book"]');
        if (bookBtn) {
          e.stopPropagation();
          const tId = bookBtn.getAttribute('data-turf-id');
          const allListings = [...nearbyListings, ...featuredListings];
          const turf = allListings.find(t => t.id === tId);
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
              loadData();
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

    const openLocationPicker = () => {
      let searchTimeout = null;
      let searchResults = [];

      const modalContent = `
        <div class="space-y-4">
          <!-- Search bar -->
          <div class="relative">
            <span class="absolute inset-y-0 left-0 pl-3 flex items-center"><i data-lucide="search" class="w-4 h-4 text-gray-400"></i></span>
            <input type="text" id="loc-modal-search" placeholder="Search a place in Kerala..." 
              class="w-full pl-9 pr-3 py-3 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-400"/>
            <div id="loc-modal-results" class="location-search-results hidden"></div>
          </div>

          <!-- GPS Button -->
          <button class="w-full flex items-center gap-3 p-3.5 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 btn-press" id="loc-modal-gps">
            <div class="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <i data-lucide="locate" class="w-4.5 h-4.5 text-blue-500"></i>
            </div>
            <div class="text-left">
              <p class="text-xs font-bold text-blue-700 dark:text-blue-400">Use My Current Location</p>
              <p class="text-[10px] text-blue-500/70">GPS-based auto detection</p>
            </div>
          </button>

          <!-- District List -->
          <div>
            <p class="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-2">Or pick a district</p>
            <div class="grid grid-cols-2 gap-2 max-h-[250px] overflow-y-auto pr-1 no-scrollbar" id="district-picker-list">
              ${DISTRICTS.map(d => `
                <button class="py-3 px-4 text-xs font-bold rounded-xl border transition-all text-left flex items-center justify-between btn-press
                  ${d === activeDistrict 
                    ? 'border-turf-500 bg-turf-500/10 text-turf-500' 
                    : 'border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-navy-light text-gray-700 dark:text-gray-300'}" 
                  data-district-val="${d}">
                  <span>${d}</span>
                  ${d === activeDistrict ? '<span>●</span>' : ''}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;

      Modal.open({
        title: 'Choose Location',
        content: modalContent
      });

      if (window.lucide) lucide.createIcons();

      // GPS button
      const gpsBtn = document.getElementById('loc-modal-gps');
      if (gpsBtn) {
        gpsBtn.onclick = async () => {
          gpsBtn.disabled = true;
          gpsBtn.innerHTML = `<span class="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></span> <span class="text-xs font-bold text-blue-500">Locating...</span>`;
          try {
            const coords = await locationService.getCurrentPosition();
            await locationService.setUserLocation(coords.lat, coords.lng, 'gps');
            locationGranted = true;
            locationName = store.get('locationName') || 'Your Location';
            Modal.close();
            toast.success(`Location set: ${locationName}`);
            loadData();
          } catch {
            toast.error('Location permission denied.');
            gpsBtn.disabled = false;
            gpsBtn.innerHTML = `<div class="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center"><i data-lucide="locate" class="w-4.5 h-4.5 text-blue-500"></i></div><div class="text-left"><p class="text-xs font-bold text-blue-700 dark:text-blue-400">Use My Current Location</p><p class="text-[10px] text-blue-500/70">GPS-based auto detection</p></div>`;
            if (window.lucide) lucide.createIcons({ nodes: [gpsBtn] });
          }
        };
      }

      // Search input
      const searchInput = document.getElementById('loc-modal-search');
      const resultsEl = document.getElementById('loc-modal-results');
      if (searchInput && resultsEl) {
        searchInput.addEventListener('input', (e) => {
          const q = e.target.value.trim();
          clearTimeout(searchTimeout);
          if (q.length < 2) { resultsEl.classList.add('hidden'); return; }

          searchTimeout = setTimeout(async () => {
            const results = await locationService.searchLocations(q);
            searchResults = results;

            if (results.length === 0) {
              resultsEl.innerHTML = `<div class="px-4 py-3 text-xs text-gray-500">No results found</div>`;
            } else {
              resultsEl.innerHTML = results.map((r, i) => `
                <button class="w-full text-left px-4 py-3 text-xs hover:bg-gray-50 dark:hover:bg-navy-light/50 transition-colors border-b border-gray-50 dark:border-white/5 last:border-0 flex items-center gap-2" data-loc-result="${i}">
                  <i data-lucide="map-pin" class="w-3.5 h-3.5 text-turf-500 flex-shrink-0"></i>
                  <span class="text-gray-800 dark:text-gray-200 truncate">${r.displayName}</span>
                </button>
              `).join('');
            }
            resultsEl.classList.remove('hidden');
            if (window.lucide) lucide.createIcons({ nodes: [resultsEl] });
          }, 500);
        });

        resultsEl.addEventListener('click', async (e) => {
          const btn = e.target.closest('[data-loc-result]');
          if (!btn) return;
          const idx = parseInt(btn.getAttribute('data-loc-result'), 10);
          const loc = searchResults[idx];
          if (!loc) return;

          await locationService.setUserLocation(loc.lat, loc.lng, 'search');
          locationGranted = true;
          locationName = loc.displayName;
          store.set('locationName', locationName);
          activeDistrict = loc.district || activeDistrict;
          Modal.close();
          toast.success(`Location set: ${locationName}`);
          loadData();
        });
      }

      // District list
      const picker = document.getElementById('district-picker-list');
      if (picker) {
        picker.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-district-val]');
          if (btn) {
            const chosen = btn.getAttribute('data-district-val');
            store.set('selectedDistrict', chosen);
            store.set('locationName', chosen);
            activeDistrict = chosen;
            locationName = chosen;
            locationGranted = false; // District-based, not GPS
            store.batch({ userLat: null, userLng: null });
            Modal.close();
            loadData();
          }
        });
      }
    };

    // Initial fetch trigger
    loadData();

    return () => {
      // Cleanups
      if (HomePage._map) {
        try { HomePage._map.remove(); } catch {}
        HomePage._map = null;
      }
    };
  }
};

export default HomePage.render;
