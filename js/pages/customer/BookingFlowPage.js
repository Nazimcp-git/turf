// ─── Customer Booking Flow Page ──────────────────────────────────────────────
import { DateStrip } from '../../components/booking/DateStrip.js';
import { SlotGrid } from '../../components/booking/SlotGrid.js';
import { BookingSummary } from '../../components/booking/BookingSummary.js';
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';
import { Confirm } from '../ui/Confirm.js';

import { turfService } from '../../services/turfService.js';
import { slotService } from '../../services/slotService.js';
import { bookingService } from '../../services/bookingService.js';
import { store } from '../../store/store.js';
import { SPORTS, PLATFORM_DEFAULTS, GROUND_FORMATS, SURFACE_TYPES, ROOFING_TYPES } from '../../config/constants.js';

export const BookingFlowPage = {
  async render(container, params) {
    const { turfId, sport } = params;
    let loading = true;
    let turf = null;
    let currentStep = 0; // 0: Date/Court, 1: Slots, 2: Player & Promo, 3: Summary
    let proceedingToPayment = false;

    // Selections state
    const today = new Date();
    const formatDateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    
    let selectedDateKey = formatDateKey(today);
    let selectedCourtIndex = 0;
    let slots = {};
    let selectedSlots = []; // array of slot keys e.g. ["07:00", "08:00"]
    
    // Player details
    const profile = store.get('userProfile') || {};
    let playerName = profile.name || '';
    let playerPhone = profile.phone || '';
    let playerEmail = profile.email || '';
    let teamName = '';
    let specialRequests = '';
    let couponCode = '';
    let couponDiscount = 0;
    let redeemLoyalty = false;
    let loyaltyDiscount = 0;

    // Timer lock state
    let lockTimer = null;
    let timeRemaining = PLATFORM_DEFAULTS.slotLockMinutes * 60; // 600s
    let slotListenerUnsub = null;
    let isInitialSlotsLoad = true;

    const loadTurf = async () => {
      loading = true;
      renderHtml();
      try {
        turf = await turfService.getTurfById(turfId);
        if (!turf) {
          toast.error('Turf not found.');
          window.location.hash = '#/home';
          return;
        }
        loading = false;
        renderHtml();
        setupSlotsListener();
      } catch (err) {
        toast.error('Failed to load turf pricing.');
        console.error(err);
        loading = false;
        renderHtml();
      }
    };

    const setupSlotsListener = () => {
      if (slotListenerUnsub) slotListenerUnsub();
      isInitialSlotsLoad = true;
      
      slotListenerUnsub = slotService.listenToSlots(turfId, selectedDateKey, sport, selectedCourtIndex, (updatedSlots) => {
        slots = updatedSlots || {};
        
        // Auto-recover slots currently locked by this user on page load/re-entry
        if (isInitialSlotsLoad && selectedSlots.length === 0) {
          const userLockedKeys = Object.keys(slots).filter(key => {
            const s = slots[key];
            return s && s.status === 'locked' && s.lockedBy === profile.uid;
          });
          if (userLockedKeys.length > 0) {
            selectedSlots = userLockedKeys;
          }
        }
        isInitialSlotsLoad = false;

        // Filter out selected slots that might have gotten booked or locked by others
        selectedSlots = selectedSlots.filter(key => {
          const s = slots[key];
          return s && (s.status === 'available' || (s.status === 'locked' && s.lockedBy === profile.uid));
        });
        renderHtml();
      });
    };

    const acquireSlotLock = async () => {
      loading = true;
      renderHtml();
      try {
        await slotService.lockSlots(turfId, selectedDateKey, sport, selectedCourtIndex, selectedSlots, profile.uid);
        startLockCountdown();
        currentStep = 2; // proceed
      } catch (err) {
        toast.error(err.message || 'Failed to lock selected slots.');
        selectedSlots = []; // reset selection
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const releaseSlotLock = async () => {
      if (selectedSlots.length > 0) {
        await slotService.releaseSlots(turfId, selectedDateKey, sport, selectedCourtIndex, selectedSlots);
      }
      stopLockCountdown();
    };

    const startLockCountdown = () => {
      stopLockCountdown();
      timeRemaining = PLATFORM_DEFAULTS.slotLockMinutes * 60;
      lockTimer = setInterval(() => {
        timeRemaining--;
        if (timeRemaining <= 0) {
          stopLockCountdown();
          toast.warning('Slot lock expired! Please select slots again.');
          // reset back to step 1
          selectedSlots = [];
          currentStep = 1;
          renderHtml();
        } else {
          // Update countdown display dynamically
          const display = document.getElementById('lock-countdown-label');
          if (display) {
            const m = Math.floor(timeRemaining / 60);
            const s = timeRemaining % 60;
            display.textContent = `${m}:${String(s).padStart(2, '0')}`;
          }
        }
      }, 1000);
    };

    const stopLockCountdown = () => {
      clearInterval(lockTimer);
      lockTimer = null;
    };

    const calculatePricing = () => {
      const sportConfig = turf?.sportsConfig?.[sport] || {};
      let basePrice = Number(sportConfig.pricePerHour || 800);
      if (sportConfig.grounds && sportConfig.grounds[selectedCourtIndex]) {
        basePrice = Number(sportConfig.grounds[selectedCourtIndex].pricePerHour || basePrice);
      }
      
      // Sum the exact dynamic prices of the selected slots
      let rawSubtotal = 0;
      selectedSlots.forEach(key => {
        const slotObj = slots[key];
        if (slotObj && slotObj.price != null) {
          rawSubtotal += slotObj.price;
        } else {
          rawSubtotal += basePrice;
        }
      });

      let discount = couponDiscount;
      if (redeemLoyalty) {
        const userPoints = profile.loyaltyPoints || 0;
        // 10 points = ₹1 redemption, capped at subtotal
        const maxRedeemPoints = Math.min(userPoints, rawSubtotal * 10);
        loyaltyDiscount = Math.round(maxRedeemPoints * PLATFORM_DEFAULTS.loyaltyRedemptionRate);
        discount += loyaltyDiscount;
      } else {
        loyaltyDiscount = 0;
      }

      const platformFee = PLATFORM_DEFAULTS.platformFee || 20;
      const discountedSubtotal = Math.max(0, rawSubtotal - discount);
      const taxAmount = Math.round(discountedSubtotal * (PLATFORM_DEFAULTS.taxPercent / 100));
      const totalAmount = discountedSubtotal + taxAmount;
      
      const ownerAdvance = Math.round(totalAmount * 0.20);
      const balanceAmount = totalAmount - ownerAdvance;
      const advanceDue = platformFee + ownerAdvance; // Online checkout is Platform Fee + 20% Turf Advance

      return {
        rawSubtotal,
        discount,
        couponDiscount,
        loyaltyDiscount,
        taxAmount,
        totalAmount,
        advanceDue,
        balanceAmount,
        ownerAdvance,
        platformFee
      };
    };

    const submitBookingDraft = async () => {
      loading = true;
      renderHtml();

      const pricing = calculatePricing();
      const bookingPayload = {
        userId: profile.uid,
        userName: profile.name || 'Customer',
        userEmail: profile.email || '',
        turfId,
        turfName: turf?.name || '',
        ownerId: turf?.ownerId || '',
        locality: turf?.locality || '',
        coverImage: turf?.coverImage || '',
        sport,
        dateKey: selectedDateKey,
        courtIndex: selectedCourtIndex,
        groundName: turf?.sportsConfig?.[sport]?.grounds?.[selectedCourtIndex]?.name || `Court ${selectedCourtIndex + 1}`,
        selectedSlots,
        playerName,
        playerPhone,
        playerEmail,
        teamName,
        specialRequests,
        couponApplied: couponCode || null,
        pricing: {
          subtotal: pricing.rawSubtotal,
          discount: pricing.discount,
          tax: pricing.taxAmount,
          total: pricing.totalAmount + pricing.platformFee,
          advanceDue: pricing.advanceDue,
          ownerAdvance: pricing.ownerAdvance,
          balanceDue: pricing.balanceAmount,
          platformFee: pricing.platformFee,
          paidAmount: 0 // Will update on payment page
        }
      };

      try {
        const created = await bookingService.createBooking(bookingPayload);
        // We have successfully created a booking! Proceed to payment page.
        // Make sure we stop countdown since booking handles slots booked
        stopLockCountdown();
        proceedingToPayment = true;
        window.location.hash = `#/payment/${created.id}`;
      } catch (err) {
        toast.error(err.message || 'Booking submission failed.');
        loading = false;
        renderHtml();
      }
    };

    const renderHtml = () => {
      if (!turf) {
        if (loading) {
          container.innerHTML = Spinner.render({ overlay: false, text: 'Preparing booking flow...' });
        }
        return;
      }

      const stepsHeaders = ['Date & Court', 'Time Slots', 'Checkout Info', 'Confirm Order'];

      container.innerHTML = `
        <div class="space-y-5 pb-24 text-gray-900 dark:text-white">
          <!-- Wizard Navigation Header -->
          <div class="px-4 pt-3 flex items-center justify-between border-b border-gray-100 dark:border-white/5 pb-3 sticky top-0 z-40 bg-surface-light dark:bg-surface-dark bg-opacity-90">
            <button type="button" class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" id="btn-wizard-back">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <div class="text-center">
              <h2 class="text-xs font-bold uppercase tracking-wider text-gray-400">Booking Wizard</h2>
              <p class="text-sm font-extrabold truncate max-w-[180px] mt-0.5">${turf.name}</p>
            </div>
            <div class="w-10"></div> <!-- spacing balance -->
          </div>

          <!-- Wizard Progress Steps -->
          <div class="px-4">
            <div class="flex items-center justify-between text-[10px] font-bold text-gray-400">
              ${stepsHeaders.map((h, i) => `
                <div class="flex flex-col items-center gap-1.5 flex-1 relative">
                  <div class="w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all
                    ${i === currentStep 
                      ? 'border-turf-500 text-turf-500 bg-turf-500/10 font-black' 
                      : i < currentStep 
                        ? 'border-turf-500 bg-turf-500 text-navy font-bold' 
                        : 'border-white/10 text-gray-600'}">
                    ${i < currentStep ? '✓' : i + 1}
                  </div>
                  <span class="text-[9px] ${i === currentStep ? 'text-turf-500 font-extrabold' : 'text-gray-500'}">${h}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Locked Slot Timer indicator -->
          ${currentStep >= 2 ? `
            <div class="mx-4 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/15 flex items-center justify-between text-xs text-amber-500 font-bold">
              <span class="flex items-center gap-1.5">
                <i data-lucide="clock" class="w-4 h-4"></i>
                Please complete booking before timer expires:
              </span>
              <span class="font-mono text-sm bg-amber-500 text-navy px-2 py-0.5 rounded-lg" id="lock-countdown-label">10:00</span>
            </div>
          ` : ''}

          <!-- Dynamic Steps Area -->
          <div class="px-4">
            ${currentStep === 0 ? renderStep0() : ''}
            ${currentStep === 1 ? renderStep1() : ''}
            ${currentStep === 2 ? renderStep2() : ''}
            ${currentStep === 3 ? renderStep3() : ''}
          </div>

          <!-- Sticky Wizard Navigation Controls -->
          <div class="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-navy border-t border-gray-100 dark:border-white/5 flex gap-4 z-40 max-w-[480px] mx-auto shadow-xl">
            ${currentStep > 0 ? `
              <button type="button" class="flex-1 py-3.5 bg-gray-50 dark:bg-navy-light text-gray-900 dark:text-white border border-gray-100 dark:border-white/5 font-extrabold rounded-xl text-xs tracking-wider btn-press" id="btn-flow-prev">
                Back
              </button>
            ` : ''}
            <button type="button" class="flex-[2] py-3.5 bg-turf-500 text-navy font-extrabold rounded-xl text-xs tracking-wider shadow-lg shadow-turf-500/15 btn-press" id="btn-flow-next" 
              ${isNextDisabled() ? 'disabled style="opacity: 0.5; pointer-events: none;"' : ''}>
              ${currentStep === 3 ? 'Confirm & Pay Advance' : 'Next Step'}
            </button>
          </div>
        </div>
      `;

      // Date strip binding
      if (currentStep === 0) {
        const stripContainer = container.querySelector('#date-strip-container');
        if (stripContainer) {
          stripContainer.innerHTML = DateStrip.render({ selectedDate: selectedDateKey });
          DateStrip.attachEvents(stripContainer, (dateKey) => {
            selectedDateKey = dateKey;
            setupSlotsListener();
            renderHtml();
          });
        }
      }

      // Slot grid binding
      if (currentStep === 1) {
        const gridContainer = container.querySelector('#slot-grid-container');
        if (gridContainer) {
          gridContainer.innerHTML = SlotGrid.render({ slots, selectedSlots });
          SlotGrid.attachEvents(gridContainer, (slotKey) => {
            if (selectedSlots.includes(slotKey)) {
              selectedSlots = selectedSlots.filter(s => s !== slotKey);
            } else {
              selectedSlots.push(slotKey);
            }
            renderHtml();
          });
        }
      }

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderStep0 = () => {
      const sportLabel = SPORTS[sport]?.label || 'Football';
      const sportConfig = turf.sportsConfig?.[sport] || { courts: 1 };
      const courtsCount = sportConfig.courts || 1;
      const grounds = sportConfig.grounds || [];

      return `
        <div class="space-y-6 animate-fade-in">
          <!-- Sport / Pricing details -->
          <div class="bg-gray-50 dark:bg-navy-light/50 border border-gray-100 dark:border-white/5 p-4 rounded-2xl flex items-center justify-between">
            <div>
              <h3 class="text-xs font-bold text-gray-500">Selected Sport</h3>
              <p class="text-sm font-extrabold mt-0.5 capitalize">${sportLabel}</p>
            </div>
            <span class="text-xs font-extrabold bg-turf-500/10 text-turf-500 px-3 py-1.5 rounded-xl border border-turf-500/20">
              ${grounds.length > 0 
                ? `Pitches start at ₹${Math.min(...grounds.map(g => g.pricePerHour || 800))}/hr`
                : `₹${sportConfig.pricePerHour || 800}/hr`
              }
            </span>
          </div>

          <!-- Date Selector strip -->
          <div class="space-y-2.5">
            <h3 class="text-xs font-bold text-gray-500 uppercase tracking-wide">1. Select Date</h3>
            <div id="date-strip-container"></div>
          </div>

          <!-- Court/Ground Selector -->
          <div class="space-y-3">
            <h3 class="text-xs font-bold text-gray-500 uppercase tracking-wide">2. Select Pitch / Ground</h3>
            <div class="space-y-3">
              ${grounds.length > 0 ? grounds.map((g, index) => {
                const formatObj = (GROUND_FORMATS[sport] || []).find(f => f.key === g.format) || { label: g.format || 'Standard' };
                const surfaceObj = SURFACE_TYPES.find(s => s.key === g.surface) || { label: 'Artificial', emoji: '🟢' };
                const roofingObj = ROOFING_TYPES.find(r => r.key === g.roofing) || { label: 'Outdoor', emoji: '☀️' };
                const isSelected = selectedCourtIndex === index;

                return `
                  <button type="button" class="w-full p-4 rounded-2xl border text-left flex items-start justify-between gap-4 transition-all btn-press
                    ${isSelected 
                      ? 'border-turf-500 bg-turf-500/10 text-navy dark:text-white ring-1 ring-turf-500' 
                      : 'border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-navy-light/40 text-gray-700 dark:text-gray-300'}"
                    data-court-select="${index}">
                    <div class="flex-1 min-w-0 space-y-1.5">
                      <div class="flex items-center gap-2">
                        <span class="text-xs font-extrabold text-gray-900 dark:text-white">${g.name || `Pitch #${index + 1}`}</span>
                        ${isSelected ? `<span class="bg-turf-500 text-navy text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase">Selected</span>` : ''}
                      </div>
                      
                      <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] text-gray-500 dark:text-gray-400 font-semibold">
                        <span class="flex items-center gap-1 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 px-2 py-0.5 rounded-lg">
                          🏆 ${formatObj.label}
                        </span>
                        <span class="flex items-center gap-1 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 px-2 py-0.5 rounded-lg">
                          ${surfaceObj.emoji} ${surfaceObj.label}
                        </span>
                        <span class="flex items-center gap-1 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 px-2 py-0.5 rounded-lg">
                          ${roofingObj.emoji} ${roofingObj.label}
                        </span>
                        ${g.length && g.width ? `
                          <span class="flex items-center gap-1 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 px-2 py-0.5 rounded-lg">
                            📏 ${g.length}m × ${g.width}m
                          </span>
                        ` : ''}
                      </div>
                    </div>
                    
                    <div class="text-right flex flex-col justify-between h-full min-h-[44px]">
                      <span class="text-xs font-black text-turf-500">₹${g.pricePerHour || 800}/hr</span>
                    </div>
                  </button>
                `;
              }).join('') : Array.from({ length: courtsCount }).map((_, index) => {
                const isSelected = selectedCourtIndex === index;
                return `
                  <button type="button" class="w-full p-4 rounded-2xl border text-left flex items-start justify-between gap-4 transition-all btn-press
                    ${isSelected 
                      ? 'border-turf-500 bg-turf-500/10 text-navy dark:text-white ring-1 ring-turf-500' 
                      : 'border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-navy-light/40 text-gray-700 dark:text-gray-300'}"
                    data-court-select="${index}">
                    <div>
                      <span class="text-xs font-bold text-gray-900 dark:text-white">Pitch #${index + 1}</span>
                      <span class="block text-[10px] text-gray-400 font-medium mt-1">Standard Turf Layout</span>
                    </div>
                    <span class="text-xs font-black text-turf-500">₹${sportConfig.pricePerHour || 800}/hr</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    };

    const renderStep1 = () => `
      <div class="space-y-5 animate-fade-in">
        <div class="flex justify-between items-baseline">
          <h3 class="text-xs font-bold text-gray-500 uppercase tracking-wide">Select Time Slots</h3>
          <span class="text-[10px] text-gray-400 font-semibold">${selectedSlots.length} slot(s) selected</span>
        </div>

        <div id="slot-grid-container"></div>

        <!-- Slot legend -->
        <div class="flex flex-wrap gap-x-4 gap-y-2 text-[10px] font-bold text-gray-500 bg-gray-50 dark:bg-navy-light/30 p-3.5 rounded-2xl border border-gray-100 dark:border-white/5 justify-center">
          <div class="flex items-center gap-1"><span class="w-3 h-3 rounded-md bg-white border border-gray-100 dark:bg-navy-light dark:border-white/10"></span> Available</div>
          <div class="flex items-center gap-1"><span class="w-3 h-3 rounded-md bg-turf-500"></span> Selected</div>
          <div class="flex items-center gap-1"><span class="w-3 h-3 rounded-md bg-gray-200 dark:bg-navy"></span> Booked</div>
          <div class="flex items-center gap-1"><span class="w-3 h-3 rounded-md bg-amber-500/25"></span> Locked</div>
        </div>
      </div>
    `;

    const renderStep2 = () => `
      <div class="space-y-5 animate-fade-in max-w-sm mx-auto">
        <h3 class="text-xs font-bold text-gray-500 uppercase tracking-wide">Player & Billing Details</h3>
        
        <!-- Player Details -->
        <div class="space-y-4 bg-gray-50 dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 p-4 rounded-2xl">
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Player Name</label>
            <input type="text" id="play-name" value="${playerName}" required placeholder="Your full name" class="w-full px-3.5 py-2.5 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white"/>
          </div>
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Phone Number</label>
            <input type="tel" id="play-phone" value="${playerPhone}" required placeholder="Contact phone" class="w-full px-3.5 py-2.5 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white"/>
          </div>
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Team Name (Optional)</label>
            <input type="text" id="team-name" value="${teamName}" placeholder="e.g. Kakkanad FC" class="w-full px-3.5 py-2.5 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white"/>
          </div>
        </div>

        <!-- Coupons & Discounts -->
        <div class="space-y-3 bg-gray-50 dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 p-4 rounded-2xl">
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Promo Code</label>
            <div class="flex gap-2">
              <input type="text" id="coupon-code" value="${couponCode}" placeholder="Enter Coupon (e.g. TURF50)" class="flex-1 px-3.5 py-2.5 bg-white dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white uppercase"/>
              <button type="button" class="px-4 bg-turf-500 text-navy font-bold rounded-xl text-xs btn-press" id="btn-apply-coupon">Apply</button>
            </div>
            ${couponDiscount > 0 ? `
              <p class="text-[10px] text-emerald-500 font-bold">✓ Promo code applied! Saved ₹${couponDiscount}</p>
            ` : ''}
          </div>

          <!-- Loyalty rewards checkbox -->
          ${profile.loyaltyPoints > 10 ? `
            <div class="flex items-center justify-between pt-3 border-t border-gray-200/50 dark:border-white/5">
              <div class="flex flex-col">
                <span class="text-[10px] text-gray-400 font-bold uppercase">Redeem Loyalty Points</span>
                <span class="text-[9px] text-gray-500 mt-0.5">Balance: ${profile.loyaltyPoints} points</span>
              </div>
              <input type="checkbox" id="check-loyalty" ${redeemLoyalty ? 'checked' : ''} class="w-4 h-4 rounded text-turf-500 border-gray-100 dark:border-white/5 bg-white dark:bg-navy focus:ring-0"/>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    const renderStep3 = () => {
      const pricing = calculatePricing();
      return `
        <div class="space-y-6 animate-fade-in max-w-sm mx-auto">
          <!-- Summary Header -->
          <div class="space-y-2 text-center">
            <h3 class="text-xs font-bold text-gray-500 uppercase tracking-wide">Review Order Summary</h3>
            <div class="flex justify-center gap-2 items-center text-xs">
              <span class="font-bold text-gray-750 dark:text-gray-300 capitalize">${sport}</span>
              <span class="text-gray-400">•</span>
              <span class="font-bold text-gray-750 dark:text-gray-300">${selectedDateKey}</span>
            </div>
          </div>

          <!-- Summary list -->
          <div class="space-y-4">
            ${BookingSummary.render({
              baseAmount: pricing.rawSubtotal,
              discount: pricing.couponDiscount,
              loyaltyDiscount: pricing.loyaltyDiscount,
              taxPercent: PLATFORM_DEFAULTS.taxPercent,
              platformFee: pricing.platformFee,
              ownerAdvance: pricing.ownerAdvance,
              balanceAmount: pricing.balanceAmount
            })}
          </div>

          <!-- Split payment banner note -->
          <div class="p-4 rounded-2xl bg-turf-500/5 dark:bg-turf-500/10 border border-turf-500/10 text-[10px] text-gray-500 dark:text-gray-400 font-semibold leading-relaxed space-y-2">
            <p>ℹ️ <b>Automated Split Payment:</b></p>
            <ul class="list-disc pl-3 space-y-1">
              <li><b>Pay Online Now:</b> ₹${pricing.advanceDue} (includes ₹${pricing.platformFee} Platform Fee + ₹${pricing.ownerAdvance} 20% Turf Advance)</li>
              <li><b>Pay at Venue:</b> ₹${pricing.balanceAmount} (remaining 80%)</li>
            </ul>
            <div class="mt-2.5 pt-2 border-t border-dashed border-gray-200/20 text-red-400 font-bold">
              ⚠️ <b>Cancellation Policy:</b> The platform fee and owner advance payment are 100% non-refundable in case of player cancellation or no-show. Bookings cannot be cancelled online after payment.
            </div>
          </div>
        </div>
      `;
    };;

    const isNextDisabled = () => {
      if (currentStep === 1 && selectedSlots.length === 0) return true;
      return false;
    };

    const bindEvents = () => {
      // Wizard Back button
      const wizBack = document.getElementById('btn-wizard-back');
      if (wizBack) {
        wizBack.onclick = () => {
          Confirm.show({
            title: 'Exit Booking?',
            message: 'Are you sure you want to cancel booking? Any locked slots will be released.',
            confirmText: 'Yes, Exit',
            onConfirm: () => {
              releaseSlotLock();
              window.history.back();
            }
          });
        };
      }

      // Sticky Bottom Navigation Buttons
      const nextBtn = document.getElementById('btn-flow-next');
      if (nextBtn) {
        nextBtn.onclick = () => {
          if (currentStep === 0) {
            currentStep = 1;
            renderHtml();
          } else if (currentStep === 1) {
            // Lock slots and proceed to Step 3
            acquireSlotLock();
          } else if (currentStep === 2) {
            const trimmedName = (playerName || '').trim();
            const trimmedPhone = (playerPhone || '').trim();
            if (!trimmedName) {
              toast.error('Please enter player name.');
              return;
            }
            if (!trimmedPhone) {
              toast.error('Please enter phone number.');
              return;
            }
            if (trimmedPhone.length < 10) {
              toast.error('Please enter a valid phone number (at least 10 digits).');
              return;
            }
            playerName = trimmedName;
            playerPhone = trimmedPhone;
            currentStep = 3;
            renderHtml();
          } else if (currentStep === 3) {
            submitBookingDraft();
          }
        };
      }

      const prevBtn = document.getElementById('btn-flow-prev');
      if (prevBtn) {
        prevBtn.onclick = () => {
          if (currentStep === 2) {
            // Release lock when navigating back to Slot Picker
            releaseSlotLock();
            currentStep = 1;
          } else {
            currentStep--;
          }
          renderHtml();
        };
      }

      // Step 0 Court Selection
      container.querySelectorAll('[data-court-select]').forEach(btn => {
        btn.onclick = () => {
          selectedCourtIndex = parseInt(btn.getAttribute('data-court-select'), 10);
          setupSlotsListener();
          renderHtml();
        };
      });

      // Step 2 inputs updating states dynamically
      const pName = document.getElementById('play-name');
      if (pName) {
        pName.oninput = (e) => playerName = e.target.value;
      }
      const pPhone = document.getElementById('play-phone');
      if (pPhone) {
        pPhone.oninput = (e) => playerPhone = e.target.value;
      }
      const tNameInput = document.getElementById('team-name');
      if (tNameInput) {
        tNameInput.oninput = (e) => teamName = e.target.value;
      }

      // Apply Coupon
      const couponBtn = document.getElementById('btn-apply-coupon');
      if (couponBtn) {
        couponBtn.onclick = () => {
          const inputVal = document.getElementById('coupon-code').value.toUpperCase().trim();
          if (!inputVal) {
            couponDiscount = 0;
            couponCode = '';
            toast.success('Coupon removed.');
            renderHtml();
            return;
          }

          // Simple coupon logic for mock
          if (inputVal === 'TURF50') {
            couponDiscount = 50;
            couponCode = 'TURF50';
            toast.success('Promo applied: ₹50 Off!');
          } else if (inputVal === 'MONSOON') {
            couponDiscount = 100;
            couponCode = 'MONSOON';
            toast.success('Promo applied: ₹100 Off!');
          } else {
            toast.error('Invalid coupon code.');
            couponDiscount = 0;
            couponCode = '';
          }
          renderHtml();
        };
      }

      // Loyalty Reward checkbox trigger
      const loyaltyCheck = document.getElementById('check-loyalty');
      if (loyaltyCheck) {
        loyaltyCheck.onchange = (e) => {
          redeemLoyalty = e.target.checked;
          renderHtml();
        };
      }
    };

    // Initialize flow
    loadTurf();

    return () => {
      // Release slot locks and unsub listeners on route exit
      if (!proceedingToPayment) {
        releaseSlotLock();
      }
      if (slotListenerUnsub) slotListenerUnsub();
    };
  }
};

export default BookingFlowPage.render;
