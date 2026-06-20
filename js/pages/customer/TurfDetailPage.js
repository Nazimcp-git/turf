// ─── Customer Turf Detail Page ────────────────────────────────────────────────
import { TurfGallery } from '../../components/turf/TurfGallery.js';
import { TurfAmenities } from '../../components/turf/TurfAmenities.js';
import { TurfMap } from '../../components/turf/TurfMap.js';
import { RatingStars } from '../ui/RatingStars.js';
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';

import { turfService } from '../../services/turfService.js';
import { userService } from '../../services/userService.js';
import { reviewService } from '../../services/reviewService.js';
import { store } from '../../store/store.js';
import { SPORTS, AMENITIES, GROUND_FORMATS, SURFACE_TYPES, ROOFING_TYPES } from '../../config/constants.js';

export const TurfDetailPage = {
  async render(container, params) {
    const turfId = params.id;
    let loading = true;
    let turf = null;
    let reviews = [];
    let activeTab = 'overview'; // 'overview' | 'sports' | 'reviews'
    let isFav = false;

    const loadData = async () => {
      loading = true;
      renderHtml();

      try {
        // Increment views
        await turfService.incrementViewCount(turfId);
        
        turf = await turfService.getTurfById(turfId);
        reviews = await reviewService.getReviews(turfId);
        
        const profile = store.get('userProfile');
        isFav = profile?.favorites?.[turfId] === true;
      } catch (err) {
        toast.error('Failed to load turf details.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
        if (activeTab === 'overview' && turf) {
          initMap();
        }
      }
    };

    const renderHtml = () => {
      if (loading) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading turf...' });
        return;
      }

      if (!turf) {
        container.innerHTML = `
          <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
            <span class="text-6xl">🔍</span>
            <h2 class="text-xl font-bold">Turf Not Found</h2>
            <button onclick="window.location.hash='#/home'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press text-xs">Back to Home</button>
          </div>
        `;
        return;
      }

      const images = turf.galleryImages && turf.galleryImages.length ? turf.galleryImages : [turf.coverImage];
      const lowestPrice = turf.lowestPrice || turf.pricePerHour || 0;

      container.innerHTML = `
        <div class="space-y-0 pb-28 text-gray-900 dark:text-white relative">
          <!-- Gallery Header -->
          <div class="relative w-full h-72">
            ${TurfGallery.render(images)}
            
            <!-- Sticky Overlays -->
            <button class="absolute top-4 left-4 p-2.5 rounded-full bg-black/45 backdrop-blur-md hover:bg-black/60 transition-all z-20 btn-press" id="btn-back">
              <i data-lucide="arrow-left" class="w-5 h-5 text-white"></i>
            </button>
            <div class="absolute top-4 right-4 flex gap-2.5 z-20">
              <button class="p-2.5 rounded-full bg-black/45 backdrop-blur-md hover:bg-black/60 transition-all btn-press" id="btn-share">
                <i data-lucide="share-2" class="w-5 h-5 text-white"></i>
              </button>
              <button class="p-2.5 rounded-full bg-black/45 backdrop-blur-md hover:bg-black/60 transition-all btn-press" id="btn-fav">
                <i data-lucide="heart" class="w-5 h-5 ${isFav ? 'text-red-500 fill-red-500' : 'text-white'}"></i>
              </button>
            </div>
          </div>

          <!-- Base Details -->
          <div class="px-4 py-5 bg-white dark:bg-navy-light/20 border-b border-gray-100 dark:border-white/5 space-y-3">
            <div class="flex items-start justify-between gap-3">
              <h1 class="text-lg font-extrabold leading-snug">${turf.name}</h1>
              <div class="flex items-center gap-1.5 text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-xl flex-shrink-0">
                <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-500"></i>
                <span class="text-xs font-extrabold">${(turf.rating || 0).toFixed(1)}</span>
              </div>
            </div>
            
            <div class="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
              <i data-lucide="map-pin" class="w-4 h-4 flex-shrink-0 text-turf-500"></i>
              <span class="text-xs font-semibold">${turf.locality || ''}, ${turf.district || ''}</span>
            </div>

            <!-- Call, Chat & Navigation quick tools -->
            <div class="grid grid-cols-3 gap-3 pt-2">
              <a href="tel:${turf.phone || '9876543210'}" class="flex flex-col items-center gap-1.5 py-3 rounded-2xl bg-gray-50 dark:bg-navy-light border border-gray-100 dark:border-white/5 btn-press text-[10px] font-bold text-gray-600 dark:text-gray-300">
                <i data-lucide="phone" class="w-4.5 h-4.5 text-turf-500"></i>
                <span>Call Turf</span>
              </a>
              <a href="https://wa.me/91${turf.phone || '9876543210'}" target="_blank" class="flex flex-col items-center gap-1.5 py-3 rounded-2xl bg-gray-50 dark:bg-navy-light border border-gray-100 dark:border-white/5 btn-press text-[10px] font-bold text-gray-600 dark:text-gray-300">
                <i data-lucide="message-square" class="w-4.5 h-4.5 text-emerald-500"></i>
                <span>WhatsApp</span>
              </a>
              <a href="https://www.google.com/maps/dir/?api=1&destination=${turf.latitude || '0'},${turf.longitude || '0'}" target="_blank" class="flex flex-col items-center gap-1.5 py-3 rounded-2xl bg-gray-50 dark:bg-navy-light border border-gray-100 dark:border-white/5 btn-press text-[10px] font-bold text-gray-600 dark:text-gray-300">
                <i data-lucide="navigation" class="w-4.5 h-4.5 text-blue-500"></i>
                <span>Directions</span>
              </a>
            </div>
          </div>

          <!-- Tabs menu -->
          <div class="flex border-b border-gray-100 dark:border-white/5 bg-white dark:bg-navy-light/20 sticky top-[61px] z-30">
            <button class="flex-1 py-3.5 text-xs font-bold transition-all border-b-2 btn-press ${activeTab === 'overview' ? 'border-turf-500 text-turf-500' : 'border-transparent text-gray-400 hover:text-white'}" data-detail-tab="overview">Overview</button>
            <button class="flex-1 py-3.5 text-xs font-bold transition-all border-b-2 btn-press ${activeTab === 'sports' ? 'border-turf-500 text-turf-500' : 'border-transparent text-gray-400 hover:text-white'}" data-detail-tab="sports">Sports & Pricing</button>
            <button class="flex-1 py-3.5 text-xs font-bold transition-all border-b-2 btn-press ${activeTab === 'reviews' ? 'border-turf-500 text-turf-500' : 'border-transparent text-gray-400 hover:text-white'}" data-detail-tab="reviews">Reviews (${reviews.length})</button>
          </div>

          <!-- Dynamic Tabs contents -->
          <div class="px-4 py-5">
            ${activeTab === 'overview' ? renderOverviewTab() : ''}
            ${activeTab === 'sports' ? renderSportsTab() : ''}
            ${activeTab === 'reviews' ? renderReviewsTab() : ''}
          </div>

          <!-- Sticky Bottom Book CTA Bar -->
          <div class="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-navy border-t border-gray-100 dark:border-white/5 flex items-center justify-between z-40 max-w-[480px] mx-auto shadow-xl">
            <div class="flex flex-col">
              <span class="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Hourly Price</span>
              <div class="flex items-baseline mt-0.5">
                <span class="text-xl font-extrabold text-turf-500">₹${lowestPrice}</span>
                <span class="text-xs text-gray-400 font-semibold ml-0.5">/hr</span>
              </div>
            </div>
            <button class="px-8 py-3.5 bg-turf-500 hover:bg-turf-600 text-navy font-extrabold rounded-xl text-xs tracking-wider shadow-lg shadow-turf-500/15 btn-press" id="btn-sticky-book">
              Book a Slot
            </button>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderOverviewTab = () => {
      const isClosed = !turfService._isOpen(turf);
      return `
        <div class="space-y-6">
          <!-- Status -->
          <div class="flex items-center gap-2 py-3 px-4 bg-gray-50 dark:bg-navy-light/50 border border-gray-100 dark:border-white/5 rounded-2xl">
            <span class="w-2 h-2 rounded-full ${isClosed ? 'bg-red-500 animate-pulse' : 'bg-emerald-500 animate-pulse'}"></span>
            <span class="text-xs font-bold">${isClosed ? 'Closed Now' : 'Open Now'}</span>
          </div>

          <!-- Description -->
          <div class="space-y-2">
            <h3 class="text-sm font-extrabold">About the Facility</h3>
            <p class="text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-semibold">${turf.description || 'Welcome to ' + turf.name + ', Kerala\'s premier sports venue offering top quality synthetic pitches for sports fans.'}</p>
          </div>

          <!-- Amenities -->
          <div class="space-y-3">
            <h3 class="text-sm font-extrabold">Amenities Available</h3>
            ${TurfAmenities.render(turf.amenities)}
          </div>

          <!-- Location & Map -->
          <div class="space-y-3">
            <h3 class="text-sm font-extrabold">Location Map</h3>
            <div id="leaflet-detail-map-wrapper">
              ${TurfMap.render(turf.latitude || 9.9816, turf.longitude || 76.2999, turf.name)}
            </div>
          </div>

          <!-- Rules & Policy -->
          <div class="space-y-3 bg-red-500/5 dark:bg-red-500/10 border border-red-500/10 rounded-2xl p-4">
            <h3 class="text-xs font-extrabold uppercase tracking-wide text-red-500 flex items-center gap-1.5">
              <i data-lucide="alert-circle" class="w-4 h-4"></i>
              Cancellation Policy
            </h3>
            <p class="text-[10px] text-gray-500 dark:text-gray-400 font-semibold leading-relaxed">
              Bookings can be cancelled up to 24 hours before slot starts for a 90% refund. Cancellations between 12-24 hours prior get 50% refund. Cancellations under 12 hours are non-refundable.
            </p>
          </div>
        </div>
      `;
    };

    const renderSportsTab = () => `
      <div class="space-y-4">
        <h3 class="text-sm font-extrabold">Select Sport & Pitch</h3>
        <div class="grid gap-3">
          ${Object.entries(turf.sportsConfig || {}).map(([key, config]) => {
            const sportDetails = SPORTS[key] || { label: key, emoji: '🏆', color: '#00c47d' };
            return `
              <div class="bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl p-4 flex flex-col gap-3.5 hover:border-turf-500/30 transition-all shadow-sm">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style="background:${sportDetails.color}15">
                      ${sportDetails.emoji}
                    </div>
                    <div>
                      <h4 class="text-sm font-bold capitalize">${sportDetails.label}</h4>
                      <p class="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">
                        ${config.grounds && config.grounds.length > 0 
                          ? `Pitches start at ₹${Math.min(...config.grounds.map(g => g.pricePerHour || 800))}/hr • ${config.grounds.length} Pitches`
                          : `₹${config.pricePerHour || 800}/hr • ${config.courts || 1} Pitches`
                        }
                      </p>
                    </div>
                  </div>
                  <button class="px-5 py-2 bg-turf-500 text-navy text-xs font-extrabold rounded-xl shadow-md btn-press" data-action="book-sport" data-sport-key="${key}">
                    Select
                  </button>
                </div>
                
                ${config.grounds && config.grounds.length > 0 ? `
                  <div class="border-t border-gray-50 dark:border-white/5 pt-3 space-y-2">
                    <p class="text-[10px] uppercase font-bold tracking-wider text-gray-400">Pitches & Ground Configuration</p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      ${config.grounds.map((g, idx) => {
                        const fmt = (GROUND_FORMATS[key] || []).find(f => f.key === g.format)?.shortLabel || g.format || 'Std';
                        const surf = SURFACE_TYPES.find(s => s.key === g.surface)?.label || 'Artificial';
                        const roof = ROOFING_TYPES.find(r => r.key === g.roofing)?.label || 'Outdoor';
                        return `
                          <div class="bg-gray-50 dark:bg-navy-light/20 p-2.5 rounded-xl border border-gray-100/50 dark:border-white/5 flex flex-col justify-between gap-1">
                            <div class="flex justify-between items-center gap-2">
                              <span class="text-[11px] font-extrabold text-gray-900 dark:text-white truncate">${g.name || `Pitch #${idx + 1}`}</span>
                              <span class="text-[10px] font-black text-turf-500">₹${g.pricePerHour}/hr</span>
                            </div>
                            <div class="flex flex-wrap gap-1 text-[9px] text-gray-400 font-semibold">
                              <span class="bg-white dark:bg-navy border border-gray-100 dark:border-white/5 px-1.5 py-0.5 rounded">${fmt}</span>
                              <span class="bg-white dark:bg-navy border border-gray-100 dark:border-white/5 px-1.5 py-0.5 rounded truncate max-w-[80px]">${surf}</span>
                              <span class="bg-white dark:bg-navy border border-gray-100 dark:border-white/5 px-1.5 py-0.5 rounded truncate max-w-[80px]">${roof}</span>
                            </div>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const renderReviewsTab = () => {
      if (!reviews.length) {
        return `
          <div class="text-center py-8 space-y-2">
            <span class="text-4xl">⭐</span>
            <h4 class="text-sm font-extrabold">No Reviews Yet</h4>
            <p class="text-xs text-gray-500 dark:text-gray-400">Be the first to review this turf after playing!</p>
          </div>
        `;
      }

      return `
        <div class="space-y-5">
          <div class="flex gap-4 items-center bg-gray-50 dark:bg-navy-light/50 border border-gray-100 dark:border-white/5 p-4 rounded-2xl justify-between">
            <div class="text-center space-y-1">
              <span class="text-3xl font-extrabold text-amber-500">${(turf.rating || 0).toFixed(1)}</span>
              <p class="text-[10px] text-gray-400 font-semibold">Average Rating</p>
            </div>
            <div class="flex-1 max-w-[180px] space-y-1">
              ${[5, 4, 3, 2, 1].map(stars => {
                const count = reviews.filter(r => Math.round(r.rating) === stars).length;
                const percent = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
                return `
                  <div class="flex items-center gap-2 text-[10px] text-gray-400">
                    <span class="w-2.5 font-bold">${stars}</span>
                    <div class="flex-1 h-1.5 bg-gray-200 dark:bg-navy rounded-full overflow-hidden">
                      <div class="h-full bg-amber-500 rounded-full" style="width:${percent}%"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="space-y-4">
            ${reviews.map(r => `
              <div class="border-b border-gray-50 dark:border-white/5 pb-4 space-y-2">
                <div class="flex justify-between items-start">
                  <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-full bg-turf-500/10 text-turf-500 font-bold flex items-center justify-center text-xs">
                      ${r.userName ? r.userName.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div>
                      <h5 class="text-xs font-bold">${r.userName || 'Anonymous'}</h5>
                      <span class="text-[9px] text-gray-500">${new Date(r.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div class="flex text-amber-500">
                    ${RatingStars.renderDisplayOnly ? RatingStars.renderDisplayOnly(r.rating) : Array(Math.round(r.rating)).fill('★').join('')}
                  </div>
                </div>
                <p class="text-xs text-gray-600 dark:text-gray-300 font-semibold leading-relaxed">${r.comment || ''}</p>
                
                ${r.reply ? `
                  <div class="bg-gray-50 dark:bg-navy p-3 rounded-xl border-l-2 border-turf-500 space-y-1 mt-2">
                    <h6 class="text-[10px] font-bold text-turf-500 uppercase tracking-wide">Owner Reply</h6>
                    <p class="text-[10px] text-gray-600 dark:text-gray-400 font-semibold leading-relaxed">${r.reply.text}</p>
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `;
    };

    const initMap = () => {
      const mapWrapper = document.getElementById('leaflet-detail-map-wrapper');
      if (mapWrapper) {
        TurfMap.init(mapWrapper, turf.latitude || 9.9816, turf.longitude || 76.2999, turf.name);
      }
    };

    const bindEvents = () => {
      // Back Button
      const backBtn = document.getElementById('btn-back');
      if (backBtn) {
        backBtn.onclick = () => window.history.back();
      }

      // Share Button
      const shareBtn = document.getElementById('btn-share');
      if (shareBtn) {
        shareBtn.onclick = () => {
          const shareData = {
            title: turf.name,
            text: `Check out ${turf.name} on TurfMate!`,
            url: window.location.href
          };
          if (navigator.share) {
            navigator.share(shareData);
          } else {
            navigator.clipboard.writeText(window.location.href).then(() => {
              toast.success('Link copied to clipboard!');
            });
          }
        };
      }

      // Favorite toggle
      const favBtn = document.getElementById('btn-fav');
      if (favBtn) {
        favBtn.onclick = async () => {
          const profile = store.get('userProfile');
          if (!profile) {
            toast.warning('Please log in to add favorites.');
            window.location.hash = '#/auth';
            return;
          }

          try {
            isFav = await userService.toggleFavorite(profile.uid, turfId);
            toast.success(isFav ? 'Added to favorites!' : 'Removed from favorites.');
            renderHtml();
          } catch (err) {
            toast.error('Favorite update failed.');
          }
        };
      }

      // Tab switcher clicks
      container.querySelectorAll('[data-detail-tab]').forEach(btn => {
        btn.onclick = () => {
          activeTab = btn.getAttribute('data-detail-tab');
          renderHtml();
          if (activeTab === 'overview') {
            initMap();
          }
        };
      });

      // Book sport selection
      container.querySelectorAll('[data-action="book-sport"]').forEach(btn => {
        btn.onclick = () => {
          const sportKey = btn.getAttribute('data-sport-key');
          window.location.hash = `#/booking/${turfId}/${sportKey}`;
        };
      });

      // Sticky bottom book click (scrolls to sports selection or forwards)
      const stickyBook = document.getElementById('btn-sticky-book');
      if (stickyBook) {
        stickyBook.onclick = () => {
          if (activeTab !== 'sports') {
            activeTab = 'sports';
            renderHtml();
          }
          window.scrollTo({
            top: container.querySelector('[data-action="book-sport"]')?.getBoundingClientRect().top + window.scrollY - 150,
            behavior: 'smooth'
          });
        };
      }
    };

    // Load detailed data
    loadData();

    return () => {};
  }
};

export default TurfDetailPage.render;
