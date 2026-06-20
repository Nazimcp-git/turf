// ─── Owner Slot Manager Page ──────────────────────────────────────────────────
import { DateStrip } from '../../components/booking/DateStrip.js';
import { SlotGrid } from '../../components/booking/SlotGrid.js';
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';
import { Confirm } from '../ui/Confirm.js';

import { turfService } from '../../services/turfService.js';
import { slotService } from '../../services/slotService.js';
import { bookingService } from '../../services/bookingService.js';
import { store } from '../../store/store.js';
import { DAYS_OF_WEEK, SPORTS } from '../../config/constants.js';

export const SlotManagerPage = {
  async render(container, params) {
    const turfId = params.turfId;
    let loading = true;
    let turf = null;
    let sportsList = [];
    let activeSport = '';
    let selectedCourtIndex = 0;

    const today = new Date();
    const formatDateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let selectedDateKey = formatDateKey(today);

    let slots = {};
    let selectedSlots = [];
    let slotListenerUnsub = null;

    const loadTurfData = async () => {
      loading = true;
      renderHtml();
      try {
        turf = await turfService.getTurfById(turfId);
        if (turf) {
          sportsList = Object.keys(turf.sportsConfig || {});
          activeSport = sportsList[0] || 'football';
        }
      } catch (err) {
        toast.error('Failed to load turf pricing details.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
        setupSlotsListener();
      }
    };

    const setupSlotsListener = () => {
      if (slotListenerUnsub) slotListenerUnsub();
      
      slotListenerUnsub = slotService.listenToSlots(turfId, selectedDateKey, activeSport, selectedCourtIndex, (updatedSlots) => {
        slots = updatedSlots || {};
        selectedSlots = []; // reset selection
        renderHtml();
      });
    };

    const handleBlockSelected = () => {
      if (selectedSlots.length === 0) return;
      Confirm.show({
        title: 'Block Selected Slots?',
        message: 'This will prevent players from booking these slots online.',
        confirmText: 'Block Slots',
        onConfirm: async () => {
          loading = true;
          renderHtml();
          try {
            const promises = selectedSlots.map(key => 
              slotService.blockSlot(turfId, selectedDateKey, activeSport, selectedCourtIndex, key, 'Blocked by venue manager')
            );
            await Promise.all(promises);
            toast.success('Slots blocked successfully!');
          } catch (e) {
            toast.error('Failed to block slots.');
          } finally {
            loading = false;
            setupSlotsListener();
          }
        }
      });
    };

    const handleUnblockSelected = () => {
      if (selectedSlots.length === 0) return;
      Confirm.show({
        title: 'Release Blocked Slots?',
        message: 'Make these slots available for online booking again.',
        confirmText: 'Make Available',
        onConfirm: async () => {
          loading = true;
          renderHtml();
          try {
            const promises = selectedSlots.map(key => 
              slotService.unblockSlot(turfId, selectedDateKey, activeSport, selectedCourtIndex, key)
            );
            await Promise.all(promises);
            toast.success('Slots released successfully!');
          } catch (e) {
            toast.error('Failed to release slots.');
          } finally {
            loading = false;
            setupSlotsListener();
          }
        }
      });
    };

    const renderHtml = () => {
      if (loading && !turf) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Fetching slot configs...' });
        return;
      }

      const sportConfig = turf.sportsConfig?.[activeSport] || { courts: 1 };
      const courtsCount = sportConfig.courts || 1;

      container.innerHTML = `
        <div class="space-y-5 pb-24 text-gray-900 dark:text-white max-w-sm mx-auto animate-fade-in">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/owner/turf/${turfId}/pricing'" title="Edit Prices">
              <i data-lucide="percent" class="w-5 h-5 text-accent"></i>
            </button>

          <!-- Select Sport & Court Row -->
          <div class="px-4 grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <span class="text-[9px] text-gray-400 font-bold uppercase">Select Sport</span>
              <select id="select-manager-sport" class="w-full px-3.5 py-2.5 bg-white dark:bg-navy-light/45 border border-gray-100 dark:border-white/5 rounded-xl text-xs">
                ${sportsList.map(s => `<option value="${s}" ${s === activeSport ? 'selected' : ''}>${SPORTS[s]?.label || s}</option>`).join('')}
              </select>
            </div>
            
            <div class="space-y-1">
              <span class="text-[9px] text-gray-400 font-bold uppercase">Select Pitch</span>
              <select id="select-manager-court" class="w-full px-3.5 py-2.5 bg-white dark:bg-navy-light/45 border border-gray-100 dark:border-white/5 rounded-xl text-xs">
                ${Array.from({ length: courtsCount }).map((_, idx) => `<option value="${idx}" ${idx === selectedCourtIndex ? 'selected' : ''}>Court #${idx + 1}</option>`).join('')}
              </select>
            </div>
          </div>

          <!-- DateStrip selector -->
          <div class="px-4 space-y-2">
            <span class="text-[9px] text-gray-400 font-bold uppercase">Select Date</span>
            <div id="manager-date-strip"></div>
          </div>

          <!-- The Slots grid -->
          <div class="px-4 space-y-3">
            <div class="flex items-baseline justify-between">
              <span class="text-[9px] text-gray-400 font-bold uppercase">Time Slots Layout</span>
              <span class="text-[10px] text-gray-400 font-semibold">${selectedSlots.length} selected</span>
            </div>
            <div id="manager-slot-grid-container"></div>
          </div>

          <!-- Bulk Actions Sticky Panel -->
          <div class="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-navy border-t border-gray-100 dark:border-white/5 z-40 max-w-[480px] mx-auto shadow-xl flex gap-3">
            ${selectedSlots.length > 0 ? `
              <button class="flex-1 py-3.5 bg-red-500 hover:bg-red-600 text-white font-extrabold rounded-xl text-xs btn-press" id="btn-block-slots">
                Block Slots
              </button>
              <button class="flex-1 py-3.5 bg-turf-500 hover:bg-turf-600 text-navy font-extrabold rounded-xl text-xs btn-press" id="btn-unblock-slots">
                Release Slots
              </button>
            ` : `
              <div class="w-full text-center text-xs text-gray-500 font-semibold py-2">
                💡 Tap slots on grid to manage blocks or details.
              </div>
            `}
          </div>
        </div>
      `;

      // Render strip
      const strip = container.querySelector('#manager-date-strip');
      if (strip) {
        strip.innerHTML = DateStrip.render({ selectedDate: selectedDateKey });
        DateStrip.attachEvents(strip, (dateKey) => {
          selectedDateKey = dateKey;
          setupSlotsListener();
          renderHtml();
        });
      }

      // Render grid
      const grid = container.querySelector('#manager-slot-grid-container');
      if (grid) {
        grid.innerHTML = SlotGrid.render({ slots, selectedSlots });
        SlotGrid.attachEvents(grid, (slotKey) => {
          if (selectedSlots.includes(slotKey)) {
            selectedSlots = selectedSlots.filter(s => s !== slotKey);
          } else {
            selectedSlots.push(slotKey);
          }
          renderHtml();
        });
      }

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      // Sport select changes
      const sportSelect = document.getElementById('select-manager-sport');
      if (sportSelect) {
        sportSelect.onchange = (e) => {
          activeSport = e.target.value;
          selectedCourtIndex = 0; // reset court
          setupSlotsListener();
          renderHtml();
        };
      }

      // Court select changes
      const courtSelect = document.getElementById('select-manager-court');
      if (courtSelect) {
        courtSelect.onchange = (e) => {
          selectedCourtIndex = parseInt(e.target.value, 10);
          setupSlotsListener();
          renderHtml();
        };
      }

      // Block/Unblock buttons
      const blockBtn = document.getElementById('btn-block-slots');
      if (blockBtn) blockBtn.onclick = handleBlockSelected;

      const unblockBtn = document.getElementById('btn-unblock-slots');
      if (unblockBtn) unblockBtn.onclick = handleUnblockSelected;
    };

    loadTurfData();

    return () => {
      if (slotListenerUnsub) slotListenerUnsub();
    };
  }
};

export default SlotManagerPage.render;
