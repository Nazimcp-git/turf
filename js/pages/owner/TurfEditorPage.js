// ─── Owner Turf Editor Page ──────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { ImageUploader } from '../../components/ui/ImageUploader.js';
import { LocationPicker } from '../../components/ui/LocationPicker.js';
import { toast } from '../../components/ui/Toast.js';

import { turfService } from '../../services/turfService.js';
import { imageService } from '../../services/imageService.js';
import { store } from '../../store/store.js';
import { DISTRICTS, SPORTS, AMENITIES, DAYS_OF_WEEK, GROUND_FORMATS, SURFACE_TYPES, ROOFING_TYPES } from '../../config/constants.js';

// ─── Helper: create a default ground object for a sport ──────────────────────
function createDefaultGround(sportKey, index = 0) {
  const formats = GROUND_FORMATS[sportKey] || [{ key: 'standard', label: 'Standard' }];
  return {
    name: `Ground ${index + 1}`,
    format: formats[0]?.key || 'standard',
    surface: 'artificial',
    roofing: 'outdoor',
    length: '',
    width: '',
    pricePerHour: 800,
    pricingRules: {
      weekendEnabled: false,
      weekendPremium: 100,
      peakEnabled: false,
      peakPremium: 150,
      peakStart: '16:00',
      peakEnd: '22:00',
      offPeakEnabled: false,
      offPeakDiscount: 100,
      offPeakStart: '11:00',
      offPeakEnd: '15:00',
      monsoonEnabled: false,
      monsoonType: 'discount',
      monsoonValue: 15,
      customTimePricing: []
    }
  };
}

// ─── Helper: migrate old sportsConfig to include grounds[] ───────────────────
function migrateSportsConfig(config) {
  const migrated = {};
  for (const [sport, data] of Object.entries(config)) {
    if (data.grounds && Array.isArray(data.grounds) && data.grounds.length > 0) {
      // Already has grounds — keep as-is
      migrated[sport] = { ...data };
    } else {
      // Old format — create a single ground from top-level fields
      const courtsCount = data.courts || data.courtsCount || 1;
      const grounds = [];
      for (let i = 0; i < courtsCount; i++) {
        grounds.push({
          name: data.name || `Ground ${i + 1}`,
          format: guessFormatFromName(data.name, sport),
          surface: 'artificial',
          roofing: 'outdoor',
          length: '',
          width: '',
          pricePerHour: data.pricePerHour || 800,
          pricingRules: {
            weekendEnabled: false,
            weekendPremium: 100,
            peakEnabled: false,
            peakPremium: 150,
            peakStart: '16:00',
            peakEnd: '22:00',
            offPeakEnabled: false,
            offPeakDiscount: 100,
            offPeakStart: '11:00',
            offPeakEnd: '15:00',
            monsoonEnabled: false,
            monsoonType: 'discount',
            monsoonValue: 15,
            customTimePricing: []
          }
        });
      }
      migrated[sport] = {
        ...data,
        grounds,
      };
    }
  }
  return migrated;
}

function guessFormatFromName(name, sport) {
  if (!name) {
    const formats = GROUND_FORMATS[sport];
    return formats ? formats[0].key : 'standard';
  }
  const lower = (name || '').toLowerCase();
  if (lower.includes('11')) return '11s';
  if (lower.includes('9')) return '9s';
  if (lower.includes('7')) return '7s';
  if (lower.includes('5')) return '5s';
  if (lower.includes('box')) return 'box';
  if (lower.includes('net')) return 'indoor_net';
  if (lower.includes('doubles')) return 'doubles';
  if (lower.includes('singles')) return 'singles';
  if (lower.includes('half')) return 'half';
  if (lower.includes('full')) return 'full';
  const formats = GROUND_FORMATS[sport];
  return formats ? formats[0].key : 'standard';
}

export const TurfEditorPage = {
  async render(container, params) {
    const turfId = params.id; // undefined if 'new'
    const isEditMode = !!turfId;
    let loading = isEditMode;
    const profile = store.get('userProfile');

    // Form state variables
    let name = '';
    let phone = '';
    let locality = '';
    let district = 'Ernakulam';
    let latitude = 9.9816;
    let longitude = 76.2999;
    let description = '';
    
    // Sports config state: { football: { pricePerHour: 800, courts: 1, grounds: [...] } }
    let selectedSports = {};
    
    // Amenities checklist: ['parking', 'washroom']
    let selectedAmenities = [];
    
    // Operating hours
    let operatingHours = DAYS_OF_WEEK.reduce((acc, day) => {
      acc[day] = { open: '06:00', close: '22:00', isClosed: false };
      return acc;
    }, {});

    // Uploaded images state
    let coverImage = '';
    let galleryImages = [];
    let uploadCoverFile = null;
    let uploadGalleryFiles = [];

    // Current Accordion Tab
    let activeSection = 'basic'; // 'basic' | 'sports' | 'amenities' | 'hours' | 'images'

    const loadTurfData = async () => {
      if (!isEditMode) {
        renderHtml();
        return;
      }
      loading = true;
      renderHtml();

      try {
        const t = await turfService.getTurfById(turfId);
        if (t) {
          name = t.name || '';
          phone = t.phone || '';
          locality = t.locality || '';
          district = t.district || 'Ernakulam';
          latitude = t.latitude || 9.9816;
          longitude = t.longitude || 76.2999;
          description = t.description || '';
          selectedSports = migrateSportsConfig(t.sportsConfig || {});
          for (const sportData of Object.values(selectedSports)) {
            for (const ground of (sportData.grounds || [])) {
              if (!ground.pricingRules) {
                ground.pricingRules = {};
              }
              const pr = ground.pricingRules;
              if (pr.weekendEnabled === undefined) pr.weekendEnabled = (pr.weekendPremium && pr.weekendPremium !== '') ? true : false;
              if (pr.weekendPremium === undefined) pr.weekendPremium = 100;
              
              if (pr.peakEnabled === undefined) pr.peakEnabled = (pr.peakPremium && pr.peakPremium !== '') ? true : false;
              if (pr.peakPremium === undefined) pr.peakPremium = 150;
              if (pr.peakStart === undefined) pr.peakStart = '16:00';
              if (pr.peakEnd === undefined) pr.peakEnd = '22:00';
              
              if (pr.offPeakEnabled === undefined) pr.offPeakEnabled = false;
              if (pr.offPeakDiscount === undefined) pr.offPeakDiscount = 100;
              if (pr.offPeakStart === undefined) pr.offPeakStart = '11:00';
              if (pr.offPeakEnd === undefined) pr.offPeakEnd = '15:00';
              
              if (pr.monsoonEnabled === undefined) pr.monsoonEnabled = false;
              if (pr.monsoonType === undefined) pr.monsoonType = 'discount';
              if (pr.monsoonValue === undefined) pr.monsoonValue = 15;
              
              if (!pr.customTimePricing) pr.customTimePricing = [];
            }
          }
          selectedAmenities = t.amenities || [];
          operatingHours = t.operatingHours || operatingHours;
          coverImage = t.coverImage || '';
          galleryImages = t.galleryImages || [];
        }
      } catch (err) {
        toast.error('Failed to load turf info.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const handleSave = async () => {
      if (!name || !phone || !locality) {
        toast.warning('Please fill in Name, Phone, and Locality.');
        activeSection = 'basic';
        renderHtml();
        return;
      }

      if (Object.keys(selectedSports).length === 0) {
        toast.warning('Please configure at least one sport.');
        activeSection = 'sports';
        renderHtml();
        return;
      }

      // Validate: each enabled sport must have at least 1 ground
      for (const [sportKey, sportData] of Object.entries(selectedSports)) {
        if (!sportData.grounds || sportData.grounds.length === 0) {
          toast.warning(`Please add at least one ground for ${SPORTS[sportKey]?.label || sportKey}.`);
          activeSection = 'sports';
          renderHtml();
          return;
        }
        for (let i = 0; i < sportData.grounds.length; i++) {
          const g = sportData.grounds[i];
          if (!g.name?.trim()) {
            toast.warning(`Please name Ground ${i + 1} for ${SPORTS[sportKey]?.label || sportKey}.`);
            activeSection = 'sports';
            renderHtml();
            return;
          }
          if (!g.pricePerHour || g.pricePerHour <= 0) {
            toast.warning(`Please set a valid price for "${g.name}" in ${SPORTS[sportKey]?.label || sportKey}.`);
            activeSection = 'sports';
            renderHtml();
            return;
          }
        }
      }

      loading = true;
      renderHtml();

      try {
        // 1. Upload Cover image if selected
        if (uploadCoverFile) {
          const coverRes = await imageService.upload(uploadCoverFile, 'covers');
          coverImage = coverRes.url;
        }

        // 2. Upload Gallery images if selected
        if (uploadGalleryFiles.length > 0) {
          const uploadPromises = uploadGalleryFiles.map(file => imageService.upload(file, 'gallery'));
          const results = await Promise.all(uploadPromises);
          galleryImages = [...galleryImages, ...results.map(r => r.url)];
        }

        // Prepare sportsConfig for save — ensure courts count is synced
        const finalSportsConfig = {};
        for (const [sportKey, sportData] of Object.entries(selectedSports)) {
          const grounds = sportData.grounds || [];
          // Derive top-level pricePerHour from first ground or lowest price
          const prices = grounds.map(g => Number(g.pricePerHour || 0)).filter(p => p > 0);
          const lowestPrice = prices.length > 0 ? Math.min(...prices) : 800;
          
          finalSportsConfig[sportKey] = {
            pricePerHour: lowestPrice,
            courts: grounds.length,
            courtsCount: grounds.length,
            grounds: grounds.map(g => ({
              name: g.name?.trim() || 'Ground',
              format: g.format || 'standard',
              surface: g.surface || 'artificial',
              roofing: g.roofing || 'outdoor',
              length: g.length ? Number(g.length) : null,
              width: g.width ? Number(g.width) : null,
              pricePerHour: Number(g.pricePerHour) || 800,
              pricingRules: {
                weekendEnabled: !!g.pricingRules?.weekendEnabled,
                weekendPremium: g.pricingRules?.weekendPremium !== '' && g.pricingRules?.weekendPremium != null ? Number(g.pricingRules.weekendPremium) : 100,

                peakEnabled: !!g.pricingRules?.peakEnabled,
                peakPremium: g.pricingRules?.peakPremium !== '' && g.pricingRules?.peakPremium != null ? Number(g.pricingRules.peakPremium) : 150,
                peakStart: g.pricingRules?.peakStart || '16:00',
                peakEnd: g.pricingRules?.peakEnd || '22:00',

                offPeakEnabled: !!g.pricingRules?.offPeakEnabled,
                offPeakDiscount: g.pricingRules?.offPeakDiscount !== '' && g.pricingRules?.offPeakDiscount != null ? Number(g.pricingRules.offPeakDiscount) : 100,
                offPeakStart: g.pricingRules?.offPeakStart || '11:00',
                offPeakEnd: g.pricingRules?.offPeakEnd || '15:00',

                monsoonEnabled: !!g.pricingRules?.monsoonEnabled,
                monsoonType: g.pricingRules?.monsoonType || 'discount',
                monsoonValue: g.pricingRules?.monsoonValue !== '' && g.pricingRules?.monsoonValue != null ? Number(g.pricingRules.monsoonValue) : 15,

                customTimePricing: (g.pricingRules?.customTimePricing || []).map(r => ({
                  start: r.start || '08:00',
                  end: r.end || '10:00',
                  price: r.price !== '' && r.price != null ? Number(r.price) : 800
                }))
              }
            })),
          };
        }

        const payload = {
          name,
          phone,
          locality,
          district,
          latitude: Number(latitude),
          longitude: Number(longitude),
          description,
          sportsConfig: finalSportsConfig,
          amenities: selectedAmenities,
          operatingHours,
          coverImage,
          galleryImages
        };

        if (isEditMode) {
          await turfService.updateTurf(turfId, payload);
          toast.success('Turf details updated successfully!');
        } else {
          await turfService.createTurf(profile.uid, payload);
          toast.success('Turf listed successfully! Sent to admin approval.');
        }

        window.location.hash = '#/owner/turfs';
      } catch (err) {
        toast.error(err.message || 'Failed to save turf details.');
        loading = false;
        renderHtml();
      }
    };

    const renderHtml = () => {
      if (loading && !name && isEditMode) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading editor...' });
        return;
      }

      container.innerHTML = `
        <div class="space-y-5 pb-24 text-gray-900 dark:text-white max-w-sm mx-auto animate-fade-in">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.history.back()">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">${isEditMode ? 'Edit Turf Venue' : 'Create Turf Venue'}</h1>
            <div class="w-10"></div>
          </div>

          <!-- Form Accordion items -->
          <div class="px-4 space-y-4">
            
            <!-- Section 1: Basic Info -->
            ${renderAccordionItem('basic', 'Basic Info', 'user', renderBasicSectionHtml())}

            <!-- Section 2: Sports & Grounds Config -->
            ${renderAccordionItem('sports', 'Sports & Grounds', 'activity', renderSportsSectionHtml())}

            <!-- Section 2.5: Dynamic Pricing Rules -->
            ${renderAccordionItem('pricing', 'Dynamic Pricing Rules', 'percent', renderPricingSectionHtml())}

            <!-- Section 3: Amenities checklist -->
            ${renderAccordionItem('amenities', 'Amenities', 'heart-pulse', renderAmenitiesSectionHtml())}

            <!-- Section 4: Operating Hours -->
            ${renderAccordionItem('hours', 'Operating Hours', 'clock', renderHoursSectionHtml())}

            <!-- Section 5: Media Uploads -->
            ${renderAccordionItem('images', 'Covers & Gallery', 'image', renderImagesSectionHtml())}

          </div>

          <!-- Bottom Sticky Actions -->
          <div class="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-navy border-t border-gray-100 dark:border-white/5 z-40 max-w-[480px] mx-auto shadow-xl">
            <button class="w-full py-4 bg-turf-500 hover:bg-turf-600 text-navy font-extrabold rounded-xl text-xs tracking-wider shadow-lg shadow-turf-500/10 btn-press flex items-center justify-center gap-2" id="btn-save-turf" ${loading ? 'disabled' : ''}>
              ${loading ? '<span class="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></span> Saving changes...' : isEditMode ? 'Update Turf details' : 'Submit Turf for Approval'}
            </button>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderAccordionItem = (key, title, icon, contentHtml) => {
      const isOpen = activeSection === key;
      return `
        <div class="bg-white dark:bg-navy-light/25 border ${isOpen ? 'border-turf-500/30' : 'border-gray-100 dark:border-white/5'} rounded-3xl overflow-hidden shadow-sm">
          <button class="w-full flex items-center justify-between p-5 text-left text-xs font-bold text-gray-900 dark:text-white" data-accordion-trigger="${key}">
            <div class="flex items-center gap-3">
              <i data-lucide="${icon}" class="w-4.5 h-4.5 text-turf-500"></i>
              <span>${title}</span>
            </div>
            <i data-lucide="${isOpen ? 'chevron-up' : 'chevron-down'}" class="w-4 h-4 text-gray-500"></i>
          </button>
          ${isOpen ? `
            <div class="p-5 border-t border-gray-50 dark:border-white/5 space-y-4 animate-fade-in bg-white dark:bg-navy-light/10">
              ${contentHtml}
            </div>
          ` : ''}
        </div>
      `;
    };

    const renderBasicSectionHtml = () => `
      <div class="space-y-4">
        <div class="space-y-1.5">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Turf Name</label>
          <input type="text" id="turf-name" value="${name}" placeholder="e.g. KickOff Arena Kakkanad" class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white"/>
        </div>
        <div class="space-y-1.5">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Contact Phone</label>
          <input type="tel" id="turf-phone" value="${phone}" placeholder="Owner mobile number" class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white"/>
        </div>
        <div class="space-y-1.5">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Turf Location</label>
          <p class="text-[9px] text-gray-500">Click on the map, search, or use GPS to set your turf location</p>
          <div id="turf-location-picker"></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">District</label>
            <select id="turf-district" class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white">
              ${DISTRICTS.map(d => `<option value="${d}" ${d === district ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Locality</label>
            <input type="text" id="turf-locality" value="${locality}" placeholder="Kakkanad / Aluva" class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white"/>
          </div>
        </div>
        <div class="space-y-1.5">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Description</label>
          <textarea id="turf-description" rows="3" placeholder="Facilities, turf quality details..." class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white resize-none">${description}</textarea>
        </div>
      </div>
    `;

    // ─── Sports & Grounds Section ─────────────────────────────────────────────
    const renderSportsSectionHtml = () => `
      <div class="space-y-4">
        <p class="text-[9px] text-gray-500 font-semibold">Enable sports offered at your venue, then configure each ground/pitch with format, surface, dimensions, and pricing.</p>
        ${Object.values(SPORTS).map(s => {
          const config = selectedSports[s.key];
          const isEnabled = !!config;
          const grounds = config?.grounds || [];
          const sportFormats = GROUND_FORMATS[s.key] || [{ key: 'standard', label: 'Standard', shortLabel: 'Std' }];

          return `
            <div class="bg-gray-50 dark:bg-navy rounded-2xl border border-gray-100 dark:border-white/5 overflow-hidden">
              <!-- Sport Toggle Header -->
              <div class="p-3 flex items-center justify-between">
                <label class="flex items-center gap-2 text-xs font-bold cursor-pointer capitalize">
                  <input type="checkbox" value="${s.key}" ${isEnabled ? 'checked' : ''} class="w-4 h-4 rounded text-turf-500 bg-white dark:bg-navy border-gray-100 dark:border-white/5 focus:ring-0" data-sport-checkbox/>
                  <span>${s.emoji} ${s.label}</span>
                </label>
                ${isEnabled ? `
                  <span class="text-[9px] font-bold text-turf-500 bg-turf-500/10 px-2 py-0.5 rounded-full">${grounds.length} Ground${grounds.length !== 1 ? 's' : ''}</span>
                ` : ''}
              </div>
              
              ${isEnabled ? `
                <div class="border-t border-gray-100 dark:border-white/5 animate-fade-in">
                  <!-- Ground Cards -->
                  <div class="p-3 space-y-3">
                    ${grounds.map((ground, gIdx) => `
                      <div class="bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/10 rounded-2xl p-3.5 space-y-3 relative">
                        <!-- Ground Header -->
                        <div class="flex items-center justify-between">
                          <div class="flex items-center gap-2">
                            <div class="w-7 h-7 rounded-lg bg-turf-500/10 flex items-center justify-center text-turf-500 text-xs font-extrabold">${gIdx + 1}</div>
                            <input type="text" value="${ground.name || ''}" placeholder="Ground name" 
                                   class="px-2.5 py-1.5 bg-transparent border-b border-gray-200 dark:border-white/10 text-xs font-bold text-gray-900 dark:text-white w-32 focus:border-turf-500 transition-colors"
                                   data-ground-name="${s.key}" data-ground-idx="${gIdx}"/>
                          </div>
                          ${grounds.length > 1 ? `
                            <button class="p-1.5 rounded-lg hover:bg-red-500/10 text-red-400 hover:text-red-500 transition-colors btn-press" 
                                    data-action="remove-ground" data-sport="${s.key}" data-idx="${gIdx}" title="Remove this ground">
                              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            </button>
                          ` : ''}
                        </div>

                        <!-- Config Row 1: Format + Surface -->
                        <div class="grid grid-cols-2 gap-2.5">
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-500 font-bold uppercase tracking-wider">Format / Size</span>
                            <select class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[11px] text-gray-900 dark:text-white font-semibold"
                                    data-ground-format="${s.key}" data-ground-idx="${gIdx}">
                              ${sportFormats.map(f => `<option value="${f.key}" ${ground.format === f.key ? 'selected' : ''}>${f.label}</option>`).join('')}
                            </select>
                          </div>
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-500 font-bold uppercase tracking-wider">Surface Type</span>
                            <select class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[11px] text-gray-900 dark:text-white font-semibold"
                                    data-ground-surface="${s.key}" data-ground-idx="${gIdx}">
                              ${SURFACE_TYPES.map(st => `<option value="${st.key}" ${ground.surface === st.key ? 'selected' : ''}>${st.emoji} ${st.label}</option>`).join('')}
                            </select>
                          </div>
                        </div>

                        <!-- Config Row 2: Roofing + Price -->
                        <div class="grid grid-cols-2 gap-2.5">
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-500 font-bold uppercase tracking-wider">Roofing</span>
                            <select class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[11px] text-gray-900 dark:text-white font-semibold"
                                    data-ground-roofing="${s.key}" data-ground-idx="${gIdx}">
                              ${ROOFING_TYPES.map(rt => `<option value="${rt.key}" ${ground.roofing === rt.key ? 'selected' : ''}>${rt.emoji} ${rt.label}</option>`).join('')}
                            </select>
                          </div>
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-500 font-bold uppercase tracking-wider">Price / Hour (₹)</span>
                            <input type="number" value="${ground.pricePerHour || 800}" min="100" step="50"
                                   class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[11px] text-gray-900 dark:text-white font-bold"
                                   data-ground-price="${s.key}" data-ground-idx="${gIdx}"/>
                          </div>
                        </div>

                        <!-- Config Row 3: Dimensions (optional) -->
                        <div class="grid grid-cols-2 gap-2.5">
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-500 font-bold uppercase tracking-wider">Length (m) <span class="text-gray-600">optional</span></span>
                            <input type="number" value="${ground.length || ''}" placeholder="e.g. 60" min="1"
                                   class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[11px] text-gray-900 dark:text-white"
                                   data-ground-length="${s.key}" data-ground-idx="${gIdx}"/>
                          </div>
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-500 font-bold uppercase tracking-wider">Width (m) <span class="text-gray-600">optional</span></span>
                            <input type="number" value="${ground.width || ''}" placeholder="e.g. 40" min="1"
                                   class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[11px] text-gray-900 dark:text-white"
                                   data-ground-width="${s.key}" data-ground-idx="${gIdx}"/>
                          </div>
                        </div>
                      </div>
                    `).join('')}

                    <!-- Add Ground Button -->
                    <button class="w-full py-2.5 border-2 border-dashed border-turf-500/30 text-turf-500 font-bold text-[10px] rounded-xl hover:bg-turf-500/5 btn-press flex items-center justify-center gap-1.5 transition-colors"
                            data-action="add-ground" data-sport="${s.key}">
                      <i data-lucide="plus" class="w-3.5 h-3.5"></i> Add Another Ground
                    </button>
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;

    const renderPricingSectionHtml = () => {
      const activeSports = Object.entries(selectedSports);
      if (activeSports.length === 0) {
        return `
          <div class="text-center py-8 text-gray-500 dark:text-gray-400">
            <div class="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center mx-auto mb-3 animate-pulse">
              <i data-lucide="percent" class="w-6 h-6 text-gray-400 dark:text-gray-600"></i>
            </div>
            <p class="text-xs font-extrabold text-gray-700 dark:text-gray-300">No Active Sports Configured</p>
            <p class="text-[10px] mt-1 text-gray-500 max-w-[220px] mx-auto leading-relaxed">Enable at least one sport and add grounds in the "Sports & Grounds" section first.</p>
          </div>
        `;
      }

      return `
        <div class="space-y-4">
          <!-- Info box -->
          <div class="bg-blue-50/50 dark:bg-blue-950/10 border border-blue-100/50 dark:border-blue-900/30 rounded-2xl p-3.5 flex gap-3 items-start animate-fade-in">
            <i data-lucide="info" class="w-4.5 h-4.5 text-blue-500 flex-shrink-0 mt-0.5"></i>
            <div class="space-y-0.5">
              <h4 class="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">Dynamic Pricing Configuration</h4>
              <p class="text-[10px] text-gray-600 dark:text-gray-400 leading-normal">Configure custom rules for weekends, peak times, off-peak times, or rainy seasons. Only rules that you switch ON will apply.</p>
            </div>
          </div>

          ${activeSports.map(([sportKey, sportData]) => {
            const sportInfo = SPORTS[sportKey] || { label: sportKey, emoji: '🏆' };
            const grounds = sportData.grounds || [];
            if (grounds.length === 0) return '';

            return `
              <div class="space-y-3.5">
                <div class="flex items-center gap-2 border-b border-gray-150 dark:border-white/5 pb-2">
                  <span class="text-xs font-bold text-gray-700 dark:text-gray-300 capitalize">${sportInfo.emoji} ${sportInfo.label} Grounds Pricing</span>
                </div>
                
                <div class="space-y-4">
                  ${grounds.map((ground, gIdx) => `
                    <div class="bg-gray-50 dark:bg-navy rounded-3xl p-5 border border-gray-100 dark:border-white/5 space-y-4 animate-fade-in">
                      <!-- Ground Title Header -->
                      <div class="flex items-center justify-between border-b border-gray-200 dark:border-white/5 pb-3">
                        <div class="flex items-center gap-2">
                          <div class="w-7 h-7 rounded-xl bg-turf-500/10 text-turf-500 flex items-center justify-center text-[11px] font-extrabold">${gIdx + 1}</div>
                          <span class="text-xs font-bold text-gray-800 dark:text-white">${ground.name || `Ground ${gIdx + 1}`}</span>
                        </div>
                        <span class="text-[10px] font-bold text-gray-500 bg-gray-100 dark:bg-white/5 px-2.5 py-1 rounded-lg">${ground.format || 'Standard'} • ₹${ground.pricePerHour || 800}/hr</span>
                      </div>

                      <!-- 1. Weekend Premium Pricing -->
                      <div class="p-3.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-2xl space-y-2">
                        <div class="flex items-center justify-between">
                          <div class="space-y-0.5">
                            <span class="text-xs font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                              📅 Weekend Premium Pricing
                            </span>
                            <p class="text-[9px] text-gray-500">Add an extra premium to Saturday & Sunday bookings.</p>
                          </div>
                          <label class="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" ${ground.pricingRules?.weekendEnabled ? 'checked' : ''} 
                                   class="sr-only peer" data-ground-rule-weekend-toggle="${sportKey}" data-ground-idx="${gIdx}"/>
                            <div class="w-8 h-4 bg-gray-200 dark:bg-navy-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-turf-500"></div>
                          </label>
                        </div>
                        
                        <div class="grid grid-cols-1 gap-2 pt-1 transition-opacity ${ground.pricingRules?.weekendEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}" id="weekend-fields-${sportKey}-${gIdx}">
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Premium Amount (₹)</span>
                            <input type="number" value="${ground.pricingRules?.weekendPremium || 100}" placeholder="e.g. 100" min="0" step="10" ${ground.pricingRules?.weekendEnabled ? '' : 'disabled'}
                                   class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white font-bold"
                                   data-ground-rule-weekend="${sportKey}" data-ground-idx="${gIdx}"/>
                          </div>
                        </div>
                      </div>

                      <!-- 2. Peak Hours Premium -->
                      <div class="p-3.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-2xl space-y-2">
                        <div class="flex items-center justify-between">
                          <div class="space-y-0.5">
                            <span class="text-xs font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                              🔥 Peak Hours Premium
                            </span>
                            <p class="text-[9px] text-gray-500">Charge more during high-demand hours.</p>
                          </div>
                          <label class="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" ${ground.pricingRules?.peakEnabled ? 'checked' : ''} 
                                   class="sr-only peer" data-ground-rule-peak-toggle="${sportKey}" data-ground-idx="${gIdx}"/>
                            <div class="w-8 h-4 bg-gray-200 dark:bg-navy-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-turf-500"></div>
                          </label>
                        </div>
                        
                        <div class="grid grid-cols-3 gap-2 pt-1 transition-opacity ${ground.pricingRules?.peakEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}" id="peak-fields-${sportKey}-${gIdx}">
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Starts</span>
                            <input type="time" value="${ground.pricingRules?.peakStart || '16:00'}" ${ground.pricingRules?.peakEnabled ? '' : 'disabled'}
                                   class="w-full px-2 py-1 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white"
                                   data-ground-rule-start="${sportKey}" data-ground-idx="${gIdx}"/>
                          </div>
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Ends</span>
                            <input type="time" value="${ground.pricingRules?.peakEnd || '22:00'}" ${ground.pricingRules?.peakEnabled ? '' : 'disabled'}
                                   class="w-full px-2 py-1 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white"
                                   data-ground-rule-end="${sportKey}" data-ground-idx="${gIdx}"/>
                          </div>
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Premium (₹)</span>
                            <input type="number" value="${ground.pricingRules?.peakPremium || 150}" placeholder="e.g. 150" min="0" step="10" ${ground.pricingRules?.peakEnabled ? '' : 'disabled'}
                                   class="w-full px-2 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white font-bold"
                                   data-ground-rule-peak="${sportKey}" data-ground-idx="${gIdx}"/>
                          </div>
                        </div>
                      </div>

                      <!-- 3. Off-Peak Discount -->
                      <div class="p-3.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-2xl space-y-2">
                        <div class="flex items-center justify-between">
                          <div class="space-y-0.5">
                            <span class="text-xs font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                              ☀️ Off-Peak Discount
                            </span>
                            <p class="text-[9px] text-gray-500">Provide mid-day discounts during low-occupancy hours.</p>
                          </div>
                          <label class="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" ${ground.pricingRules?.offPeakEnabled ? 'checked' : ''} 
                                   class="sr-only peer" data-ground-rule-offpeak-toggle="${sportKey}" data-ground-idx="${gIdx}"/>
                            <div class="w-8 h-4 bg-gray-200 dark:bg-navy-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-turf-500"></div>
                          </label>
                        </div>
                        
                        <div class="grid grid-cols-3 gap-2 pt-1 transition-opacity ${ground.pricingRules?.offPeakEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}" id="offpeak-fields-${sportKey}-${gIdx}">
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Starts</span>
                            <input type="time" value="${ground.pricingRules?.offPeakStart || '11:00'}" ${ground.pricingRules?.offPeakEnabled ? '' : 'disabled'}
                                   class="w-full px-2 py-1 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white"
                                   data-ground-rule-offpeak-start="${sportKey}" data-ground-idx="${gIdx}"/>
                          </div>
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Ends</span>
                            <input type="time" value="${ground.pricingRules?.offPeakEnd || '15:00'}" ${ground.pricingRules?.offPeakEnabled ? '' : 'disabled'}
                                   class="w-full px-2 py-1 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white"
                                   data-ground-rule-offpeak-end="${sportKey}" data-ground-idx="${gIdx}"/>
                          </div>
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Discount (₹)</span>
                            <input type="number" value="${ground.pricingRules?.offPeakDiscount || 100}" placeholder="e.g. 100" min="0" step="10" ${ground.pricingRules?.offPeakEnabled ? '' : 'disabled'}
                                   class="w-full px-2 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white font-bold"
                                   data-ground-rule-offpeak-discount="${sportKey}" data-ground-idx="${gIdx}"/>
                          </div>
                        </div>
                      </div>

                      <!-- 4. Monsoon Season Adjustment -->
                      <div class="p-3.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-2xl space-y-2">
                        <div class="flex items-center justify-between">
                          <div class="space-y-0.5">
                            <span class="text-xs font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                              🌧️ Monsoon Adjustment (June - Aug)
                            </span>
                            <p class="text-[9px] text-gray-500">Apply percentage discount/premium during rainy months.</p>
                          </div>
                          <label class="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" ${ground.pricingRules?.monsoonEnabled ? 'checked' : ''} 
                                   class="sr-only peer" data-ground-rule-monsoon-toggle="${sportKey}" data-ground-idx="${gIdx}"/>
                            <div class="w-8 h-4 bg-gray-200 dark:bg-navy-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-turf-500"></div>
                          </label>
                        </div>
                        
                        <div class="grid grid-cols-2 gap-2.5 pt-1 transition-opacity ${ground.pricingRules?.monsoonEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}" id="monsoon-fields-${sportKey}-${gIdx}">
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Adjustment Type</span>
                            <select ${ground.pricingRules?.monsoonEnabled ? '' : 'disabled'}
                                    class="w-full px-2 py-1 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white"
                                    data-ground-rule-monsoon-type="${sportKey}" data-ground-idx="${gIdx}">
                              <option value="discount" ${ground.pricingRules?.monsoonType === 'discount' ? 'selected' : ''}>Discount (%)</option>
                              <option value="premium" ${ground.pricingRules?.monsoonType === 'premium' ? 'selected' : ''}>Premium (%)</option>
                            </select>
                          </div>
                          <div class="space-y-1">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Percentage (%)</span>
                            <input type="number" value="${ground.pricingRules?.monsoonValue || 15}" placeholder="e.g. 15" min="0" max="100" ${ground.pricingRules?.monsoonEnabled ? '' : 'disabled'}
                                   class="w-full px-2 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white font-bold"
                                   data-ground-rule-monsoon-value="${sportKey}" data-ground-idx="${gIdx}"/>
                          </div>
                        </div>
                      </div>

                      <!-- 5. Custom Hourly Rates Override -->
                      <div class="mt-4 pt-3.5 border-t border-dashed border-gray-150 dark:border-white/5 space-y-3">
                        <div class="flex items-center justify-between">
                          <div class="space-y-0.5">
                            <label class="text-xs font-bold text-turf-500 flex items-center gap-1.5">
                              ⚡ Custom Time Slot Pricing
                            </label>
                            <p class="text-[9px] text-gray-500">Directly set custom pricing for specific times. Overrides all standard premiums.</p>
                          </div>
                        </div>

                        <div class="space-y-2">
                          ${(ground.pricingRules?.customTimePricing || []).map((r, rIdx) => `
                            <div class="flex items-center gap-3 bg-white dark:bg-navy-light/5 p-3 rounded-2xl border border-gray-100 dark:border-white/5 relative animate-fade-in">
                              <div class="grid grid-cols-3 gap-2 flex-1">
                                <div class="space-y-1">
                                  <span class="text-[8px] text-gray-400 font-bold uppercase">Start Time</span>
                                  <input type="time" value="${r.start || '08:00'}"
                                         class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white font-medium"
                                         data-custom-rate-start="${sportKey}" data-ground-idx="${gIdx}" data-rate-idx="${rIdx}"/>
                                </div>
                                <div class="space-y-1">
                                  <span class="text-[8px] text-gray-400 font-bold uppercase">End Time</span>
                                  <input type="time" value="${r.end || '10:00'}"
                                         class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white font-medium"
                                         data-custom-rate-end="${sportKey}" data-ground-idx="${gIdx}" data-rate-idx="${rIdx}"/>
                                </div>
                                <div class="space-y-1">
                                  <span class="text-[8px] text-gray-400 font-bold uppercase">Price (₹)</span>
                                  <input type="number" value="${r.price || ''}" placeholder="e.g. 900" min="100" step="50"
                                         class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-white font-extrabold"
                                         data-custom-rate-price="${sportKey}" data-ground-idx="${gIdx}" data-rate-idx="${rIdx}"/>
                                </div>
                              </div>
                              <button type="button" class="p-2 mt-4 rounded-xl text-red-400 hover:text-red-500 hover:bg-red-500/10 transition-colors btn-press"
                                      data-action="remove-custom-rate" data-sport="${sportKey}" data-ground-idx="${gIdx}" data-rate-idx="${rIdx}" title="Remove override">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                              </button>
                            </div>
                          `).join('')}

                          <button type="button" class="w-full py-3 border-2 border-dashed border-turf-500/30 hover:border-turf-500 text-turf-500 hover:text-turf-600 font-bold text-xs rounded-2xl hover:bg-turf-500/5 btn-press flex items-center justify-center gap-1.5 transition-colors"
                                  data-action="add-custom-rate" data-sport="${sportKey}" data-ground-idx="${gIdx}">
                            <i data-lucide="plus" class="w-4 h-4"></i> Add Custom Price Slot
                          </button>
                        </div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    };

    const renderAmenitiesSectionHtml = () => `
      <div class="grid grid-cols-2 gap-3">
        ${Object.values(AMENITIES).map(a => {
          const isChecked = selectedAmenities.includes(a.key);
          return `
            <label class="flex items-center gap-2.5 p-3 rounded-xl border border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-navy cursor-pointer">
              <input type="checkbox" value="${a.key}" ${isChecked ? 'checked' : ''} class="w-4 h-4 rounded text-turf-500 bg-white dark:bg-navy border-gray-100 dark:border-white/5 focus:ring-0" data-amenity-checkbox-item/>
              <span class="text-[11px] font-semibold text-gray-700 dark:text-gray-300 capitalize">${a.label}</span>
            </label>
          `;
        }).join('')}
      </div>
    `;

    const renderHoursSectionHtml = () => `
      <div class="space-y-3.5 max-h-[350px] overflow-y-auto pr-1 no-scrollbar">
        ${DAYS_OF_WEEK.map(day => {
          const hrs = operatingHours[day] || { open: '06:00', close: '22:00', isClosed: false };
          return `
            <div class="p-3 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-2xl space-y-2 text-xs flex justify-between items-center gap-4">
              <span class="font-bold capitalize min-w-[70px]">${day.slice(0, 3)}</span>
              
              <div class="flex items-center gap-2 flex-1 justify-end ${hrs.isClosed ? 'opacity-30 pointer-events-none' : ''}">
                <input type="time" value="${hrs.open}" class="p-1 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-xs" data-hour-open="${day}"/>
                <span>to</span>
                <input type="time" value="${hrs.close}" class="p-1 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 rounded-lg text-xs" data-hour-close="${day}"/>
              </div>

              <label class="flex items-center gap-1.5 font-bold cursor-pointer text-[10px] text-gray-500">
                <input type="checkbox" ${hrs.isClosed ? 'checked' : ''} class="w-3.5 h-3.5 rounded text-turf-500 bg-white dark:bg-navy border-gray-100 dark:border-white/5 focus:ring-0" data-hour-closed-check="${day}"/>
                <span>Closed</span>
              </label>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const renderImagesSectionHtml = () => `
      <div class="space-y-4">
        <!-- Cover image slot -->
        <div class="space-y-2">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Cover image (16:9)</label>
          ${coverImage ? `
            <div class="relative rounded-2xl overflow-hidden aspect-video group">
              <img src="${coverImage}" class="w-full h-full object-cover"/>
              <button class="absolute top-2 right-2 p-1.5 bg-red-500 rounded-full text-white btn-press" id="btn-remove-cover">
                <i data-lucide="trash" class="w-4 h-4"></i>
              </button>
            </div>
          ` : `
            <div id="cover-uploader-slot"></div>
          `}
        </div>

        <!-- Gallery images list -->
        <div class="space-y-2">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Gallery image list (Max 5)</label>
          ${galleryImages.length > 0 ? `
            <div class="grid grid-cols-3 gap-2 pb-2">
              ${galleryImages.map((img, idx) => `
                <div class="relative rounded-xl overflow-hidden aspect-square">
                  <img src="${img}" class="w-full h-full object-cover"/>
                  <button class="absolute top-1 right-1 p-1 bg-red-500 rounded-full text-white btn-press" data-action="remove-gallery" data-idx="${idx}">
                    <i data-lucide="x" class="w-3 h-3"></i>
                  </button>
                </div>
              `).join('')}
            </div>
          ` : ''}
          
          ${galleryImages.length < 5 ? `
            <div id="gallery-uploader-slot"></div>
          ` : ''}
        </div>
      </div>
    `;

    const bindEvents = () => {
      // Save trigger
      const saveBtn = document.getElementById('btn-save-turf');
      if (saveBtn) {
        saveBtn.onclick = handleSave;
      }

      // Accordion item headers trigger
      container.querySelectorAll('[data-accordion-trigger]').forEach(btn => {
        btn.onclick = () => {
          const key = btn.getAttribute('data-accordion-trigger');
          activeSection = activeSection === key ? '' : key;
          renderHtml();
        };
      });

      // Bind Basic Input details
      const tName = document.getElementById('turf-name');
      if (tName) tName.oninput = (e) => name = e.target.value;
      const tPhone = document.getElementById('turf-phone');
      if (tPhone) tPhone.oninput = (e) => phone = e.target.value;
      const tLocality = document.getElementById('turf-locality');
      if (tLocality) tLocality.oninput = (e) => locality = e.target.value;
      const tDist = document.getElementById('turf-district');
      if (tDist) tDist.onchange = (e) => district = e.target.value;
      const tLat = document.getElementById('turf-lat');
      if (tLat) tLat.oninput = (e) => latitude = e.target.value;
      const tLng = document.getElementById('turf-lng');
      if (tLng) tLng.oninput = (e) => longitude = e.target.value;
      const tDesc = document.getElementById('turf-description');
      if (tDesc) tDesc.oninput = (e) => description = e.target.value;

      // Initialize Location Picker map
      const pickerContainer = document.getElementById('turf-location-picker');
      if (pickerContainer && activeSection === 'basic') {
        pickerContainer.innerHTML = LocationPicker.render({
          lat: latitude,
          lng: longitude,
          id: 'turf-loc',
          height: 200,
          showSearch: true,
          showGPS: true
        });
        if (window.lucide) lucide.createIcons({ nodes: [pickerContainer] });
        setTimeout(() => {
          LocationPicker.init(pickerContainer, {
            id: 'turf-loc',
            lat: latitude,
            lng: longitude,
            onChange: (loc) => {
              latitude = loc.lat;
              longitude = loc.lng;
              // Auto-fill locality and district
              if (loc.locality) {
                locality = loc.locality;
                const localityInput = document.getElementById('turf-locality');
                if (localityInput) localityInput.value = locality;
              }
              if (loc.district) {
                // Find matching district in our list
                const matchedDistrict = DISTRICTS.find(d => 
                  d.toLowerCase() === loc.district.toLowerCase() || 
                  loc.district.toLowerCase().includes(d.toLowerCase())
                );
                if (matchedDistrict) {
                  district = matchedDistrict;
                  const districtSelect = document.getElementById('turf-district');
                  if (districtSelect) districtSelect.value = district;
                }
              }
            }
          });
        }, 200);
      }

      // ─── Sports Toggle ──────────────────────────────────────────────────────
      container.querySelectorAll('[data-sport-checkbox]').forEach(cb => {
        cb.onchange = (e) => {
          const key = e.target.value;
          if (e.target.checked) {
            // Enable sport with one default ground
            selectedSports[key] = {
              pricePerHour: 800,
              courts: 1,
              grounds: [createDefaultGround(key, 0)]
            };
          } else {
            delete selectedSports[key];
          }
          renderHtml();
        };
      });

      // ─── Ground Field Bindings (inline, no re-render) ───────────────────────

      // Ground Name
      container.querySelectorAll('[data-ground-name]').forEach(input => {
        input.oninput = (e) => {
          const sport = input.getAttribute('data-ground-name');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].name = e.target.value;
          }
        };
      });

      // Ground Format
      container.querySelectorAll('[data-ground-format]').forEach(select => {
        select.onchange = (e) => {
          const sport = select.getAttribute('data-ground-format');
          const idx = parseInt(select.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].format = e.target.value;
          }
        };
      });

      // Ground Surface
      container.querySelectorAll('[data-ground-surface]').forEach(select => {
        select.onchange = (e) => {
          const sport = select.getAttribute('data-ground-surface');
          const idx = parseInt(select.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].surface = e.target.value;
          }
        };
      });

      // Ground Roofing
      container.querySelectorAll('[data-ground-roofing]').forEach(select => {
        select.onchange = (e) => {
          const sport = select.getAttribute('data-ground-roofing');
          const idx = parseInt(select.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].roofing = e.target.value;
          }
        };
      });

      // Ground Price
      container.querySelectorAll('[data-ground-price]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-price');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricePerHour = Number(e.target.value) || 800;
          }
        };
      });

      // Ground Length
      container.querySelectorAll('[data-ground-length]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-length');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].length = e.target.value;
          }
        };
      });

      // Ground Width
      container.querySelectorAll('[data-ground-width]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-width');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].width = e.target.value;
          }
        };
      });



      // Weekend Enable toggle
      container.querySelectorAll('[data-ground-rule-weekend-toggle]').forEach(cb => {
        cb.onchange = (e) => {
          const sport = cb.getAttribute('data-ground-rule-weekend-toggle');
          const idx = parseInt(cb.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.weekendEnabled = e.target.checked;
            renderHtml();
          }
        };
      });

      // Peak Enable toggle
      container.querySelectorAll('[data-ground-rule-peak-toggle]').forEach(cb => {
        cb.onchange = (e) => {
          const sport = cb.getAttribute('data-ground-rule-peak-toggle');
          const idx = parseInt(cb.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.peakEnabled = e.target.checked;
            renderHtml();
          }
        };
      });

      // Off-Peak Enable toggle
      container.querySelectorAll('[data-ground-rule-offpeak-toggle]').forEach(cb => {
        cb.onchange = (e) => {
          const sport = cb.getAttribute('data-ground-rule-offpeak-toggle');
          const idx = parseInt(cb.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.offPeakEnabled = e.target.checked;
            renderHtml();
          }
        };
      });

      // Monsoon Enable toggle
      container.querySelectorAll('[data-ground-rule-monsoon-toggle]').forEach(cb => {
        cb.onchange = (e) => {
          const sport = cb.getAttribute('data-ground-rule-monsoon-toggle');
          const idx = parseInt(cb.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.monsoonEnabled = e.target.checked;
            renderHtml();
          }
        };
      });

      // Weekend Premium Input
      container.querySelectorAll('[data-ground-rule-weekend]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-weekend');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.weekendPremium = e.target.value;
          }
        };
      });

      // Peak Hour Premium Input
      container.querySelectorAll('[data-ground-rule-peak]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-peak');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.peakPremium = e.target.value;
          }
        };
      });

      // Peak Start Time
      container.querySelectorAll('[data-ground-rule-start]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-start');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.peakStart = e.target.value;
          }
        };
      });

      // Peak End Time
      container.querySelectorAll('[data-ground-rule-end]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-end');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.peakEnd = e.target.value;
          }
        };
      });

      // Off-peak start time
      container.querySelectorAll('[data-ground-rule-offpeak-start]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-offpeak-start');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.offPeakStart = e.target.value;
          }
        };
      });

      // Off-peak end time
      container.querySelectorAll('[data-ground-rule-offpeak-end]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-offpeak-end');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.offPeakEnd = e.target.value;
          }
        };
      });

      // Off-peak discount
      container.querySelectorAll('[data-ground-rule-offpeak-discount]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-offpeak-discount');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.offPeakDiscount = e.target.value;
          }
        };
      });

      // Monsoon adjustment type
      container.querySelectorAll('[data-ground-rule-monsoon-type]').forEach(select => {
        select.onchange = (e) => {
          const sport = select.getAttribute('data-ground-rule-monsoon-type');
          const idx = parseInt(select.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.monsoonType = e.target.value;
          }
        };
      });

      // Monsoon adjustment percentage value
      container.querySelectorAll('[data-ground-rule-monsoon-value]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-monsoon-value');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.monsoonValue = e.target.value;
          }
        };
      });

      // Add custom time pricing rule
      container.querySelectorAll('[data-action="add-custom-rate"]').forEach(btn => {
        btn.onclick = () => {
          const sport = btn.getAttribute('data-sport');
          const gIdx = parseInt(btn.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]) {
            const rules = selectedSports[sport].grounds[gIdx].pricingRules;
            if (!rules.customTimePricing) rules.customTimePricing = [];
            rules.customTimePricing.push({ start: '08:00', end: '10:00', price: 900 });
            renderHtml();
          }
        };
      });

      // Remove custom time pricing rule
      container.querySelectorAll('[data-action="remove-custom-rate"]').forEach(btn => {
        btn.onclick = () => {
          const sport = btn.getAttribute('data-sport');
          const gIdx = parseInt(btn.getAttribute('data-ground-idx'), 10);
          const rIdx = parseInt(btn.getAttribute('data-rate-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]?.pricingRules?.customTimePricing) {
            selectedSports[sport].grounds[gIdx].pricingRules.customTimePricing.splice(rIdx, 1);
            renderHtml();
          }
        };
      });

      // Bind custom rate changes: start time
      container.querySelectorAll('[data-custom-rate-start]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-custom-rate-start');
          const gIdx = parseInt(input.getAttribute('data-ground-idx'), 10);
          const rIdx = parseInt(input.getAttribute('data-rate-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]?.pricingRules?.customTimePricing?.[rIdx]) {
            selectedSports[sport].grounds[gIdx].pricingRules.customTimePricing[rIdx].start = e.target.value;
          }
        };
      });

      // Bind custom rate changes: end time
      container.querySelectorAll('[data-custom-rate-end]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-custom-rate-end');
          const gIdx = parseInt(input.getAttribute('data-ground-idx'), 10);
          const rIdx = parseInt(input.getAttribute('data-rate-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]?.pricingRules?.customTimePricing?.[rIdx]) {
            selectedSports[sport].grounds[gIdx].pricingRules.customTimePricing[rIdx].end = e.target.value;
          }
        };
      });

      // Bind custom rate changes: price
      container.querySelectorAll('[data-custom-rate-price]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-custom-rate-price');
          const gIdx = parseInt(input.getAttribute('data-ground-idx'), 10);
          const rIdx = parseInt(input.getAttribute('data-rate-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]?.pricingRules?.customTimePricing?.[rIdx]) {
            selectedSports[sport].grounds[gIdx].pricingRules.customTimePricing[rIdx].price = e.target.value;
          }
        };
      });

      // ─── Add / Remove Ground Actions ────────────────────────────────────────

      container.querySelectorAll('[data-action="add-ground"]').forEach(btn => {
        btn.onclick = () => {
          const sport = btn.getAttribute('data-sport');
          if (selectedSports[sport]) {
            const idx = selectedSports[sport].grounds.length;
            selectedSports[sport].grounds.push(createDefaultGround(sport, idx));
            renderHtml();
          }
        };
      });

      container.querySelectorAll('[data-action="remove-ground"]').forEach(btn => {
        btn.onclick = () => {
          const sport = btn.getAttribute('data-sport');
          const idx = parseInt(btn.getAttribute('data-idx'), 10);
          if (selectedSports[sport]?.grounds?.length > 1) {
            selectedSports[sport].grounds.splice(idx, 1);
            renderHtml();
          }
        };
      });

      // ─── Amenities ─────────────────────────────────────────────────────────
      container.querySelectorAll('[data-amenity-checkbox-item]').forEach(cb => {
        cb.onchange = (e) => {
          const val = e.target.value;
          if (e.target.checked) {
            selectedAmenities.push(val);
          } else {
            selectedAmenities = selectedAmenities.filter(k => k !== val);
          }
        };
      });

      // ─── Operating Hours ────────────────────────────────────────────────────
      container.querySelectorAll('[data-hour-open]').forEach(input => {
        input.onchange = (e) => {
          const day = input.getAttribute('data-hour-open');
          if (operatingHours[day]) operatingHours[day].open = e.target.value;
        };
      });
      container.querySelectorAll('[data-hour-close]').forEach(input => {
        input.onchange = (e) => {
          const day = input.getAttribute('data-hour-close');
          if (operatingHours[day]) operatingHours[day].close = e.target.value;
        };
      });
      container.querySelectorAll('[data-hour-closed-check]').forEach(cb => {
        cb.onchange = (e) => {
          const day = cb.getAttribute('data-hour-closed-check');
          if (operatingHours[day]) {
            operatingHours[day].isClosed = e.target.checked;
          }
          renderHtml();
        };
      });

      // ─── Media Uploads ──────────────────────────────────────────────────────
      const removeCoverBtn = document.getElementById('btn-remove-cover');
      if (removeCoverBtn) {
        removeCoverBtn.onclick = () => {
          coverImage = '';
          uploadCoverFile = null;
          renderHtml();
        };
      }

      container.querySelectorAll('[data-action="remove-gallery"]').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.getAttribute('data-idx'), 10);
          galleryImages.splice(idx, 1);
          renderHtml();
        };
      });

      // Initialize Image Uploader components
      const coverUploader = document.getElementById('cover-uploader-slot');
      if (coverUploader && window.ImageUploader) {
        coverUploader.innerHTML = ImageUploader.render();
        ImageUploader.attachEvents(coverUploader, (files) => {
          uploadCoverFile = files[0];
          // Pre-show thumbnail locally
          const reader = new FileReader();
          reader.onload = (e) => {
            coverImage = e.target.result;
            renderHtml();
          };
          reader.readAsDataURL(files[0]);
        });
      }

      const galleryUploader = document.getElementById('gallery-uploader-slot');
      if (galleryUploader && window.ImageUploader) {
        galleryUploader.innerHTML = ImageUploader.render();
        ImageUploader.attachEvents(galleryUploader, (files) => {
          uploadGalleryFiles = files;
        });
      }
    };

    // Load existing turf info if editing
    loadTurfData();

    return () => {};
  }
};

export default TurfEditorPage.render;
