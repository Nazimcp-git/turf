// ─── Owner Bookings Ledger Page ──────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { EmptyState } from '../ui/EmptyState.js';
import { Confirm } from '../ui/Confirm.js';
import { toast } from '../../components/ui/Toast.js';

import { bookingService } from '../../services/bookingService.js';
import { paymentService } from '../../services/paymentService.js';
import { turfService } from '../../services/turfService.js';
import { store } from '../../store/store.js';
import { scannerService } from '../../services/scannerService.js';
import { BOOKING_STATUS_CONFIG, SPORTS } from '../../config/constants.js';

export const OwnerBookingsPage = {
  async render(container) {
    let loading = true;
    let bookings = [];
    let turfList = [];
    
    // Filters state
    let filterTurfId = '';
    let filterStatus = '';
    let filterSport = '';

    const profile = store.get('userProfile');

    const loadBookings = async () => {
      loading = true;
      renderHtml();

      try {
        turfList = await turfService.getTurfsByOwner(profile.uid);
        
        // Fetch bookings for all owner's turfs
        const promises = turfList.map(t => bookingService.getTurfBookings(t.id));
        const nested = await Promise.all(promises);
        bookings = nested.flat().sort((a, b) => b.createdAt - a.createdAt);
      } catch (err) {
        toast.error('Failed to load bookings ledger.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const getFilteredBookings = () => {
      return bookings.filter(b => {
        if (filterTurfId && b.turfId !== filterTurfId) return false;
        if (filterStatus && b.status !== filterStatus) return false;
        if (filterSport && b.sport !== filterSport) return false;
        return true;
      });
    };

    const handleConfirmCashPayment = (bookingId, amount) => {
      Confirm.show({
        title: 'Confirm Cash Payment?',
        message: `Verify you received ₹${amount} in cash at the venue.`,
        confirmText: 'Received Cash',
        onConfirm: async () => {
          loading = true;
          renderHtml();
          try {
            await paymentService.confirmPayment({ id: bookingId, pricing: { advanceDue: 0 }, selectedSlots: [] }, 'cash_venue_' + Date.now(), 'cash');
            toast.success('Payment recorded successfully!');
            await loadBookings();
          } catch (e) {
            toast.error('Failed to confirm cash payment.');
            loading = false;
            renderHtml();
          }
        }
      });
    };

    const handleCancelBooking = (bookingId) => {
      Confirm.show({
        title: 'Cancel Confirmed Booking?',
        message: 'Are you sure you want to cancel this booking and release the slots? Any refund of direct UPI payments must be done manually by you.',
        confirmText: 'Yes, Cancel',
        onConfirm: async () => {
          loading = true;
          renderHtml();
          try {
            await bookingService.cancelBooking(bookingId, 'Cancelled by turf venue owner');
            toast.success('Booking cancelled and slot released successfully.');
            await loadBookings();
          } catch (e) {
            toast.error('Failed to cancel booking.');
            loading = false;
            renderHtml();
          }
        }
      });
    };

    const handleMarkCompleted = (bookingId) => {
      Confirm.show({
        title: 'Complete Booking?',
        message: 'Mark this match slot session as successfully completed.',
        confirmText: 'Mark Completed',
        onConfirm: async () => {
          loading = true;
          renderHtml();
          try {
            await bookingService.markAsCompleted(bookingId);
            toast.success('Booking marked completed.');
            await loadBookings();
          } catch (e) {
            toast.error('Failed to update status.');
            loading = false;
            renderHtml();
          }
        }
      });
    };

    const renderHtml = () => {
      if (loading && bookings.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Fetching bookings ledger...' });
        return;
      }

      const filtered = getFilteredBookings();

      container.innerHTML = `
        <div id="owner-bookings-wrapper" class="space-y-4 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/owner/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">Bookings Ledger</h1>
            <div class="w-10"></div>
          </div>

          <!-- Filters Row -->
          <div class="px-4 grid grid-cols-3 gap-2.5 text-[10px] font-bold">
            <div class="space-y-1">
              <span class="text-gray-400 uppercase">Venue</span>
              <select id="filter-ledger-turf" class="w-full p-2 bg-white dark:bg-navy-light/45 border border-gray-100 dark:border-white/5 rounded-xl text-[10px]">
                <option value="">All Venues</option>
                ${turfList.map(t => `<option value="${t.id}" ${t.id === filterTurfId ? 'selected' : ''}>${t.name}</option>`).join('')}
              </select>
            </div>
            
            <div class="space-y-1">
              <span class="text-gray-400 uppercase">Status</span>
              <select id="filter-ledger-status" class="w-full p-2 bg-white dark:bg-navy-light/45 border border-gray-100 dark:border-white/5 rounded-xl text-[10px]">
                <option value="">All States</option>
                <option value="confirmed" ${filterStatus === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                <option value="completed" ${filterStatus === 'completed' ? 'selected' : ''}>Completed</option>
                <option value="cancelled" ${filterStatus === 'cancelled' ? 'selected' : ''}>Cancelled</option>
              </select>
            </div>

            <div class="space-y-1">
              <span class="text-gray-400 uppercase">Sport</span>
              <select id="filter-ledger-sport" class="w-full p-2 bg-white dark:bg-navy-light/45 border border-gray-100 dark:border-white/5 rounded-xl text-[10px]">
                <option value="">All Sports</option>
                ${Object.values(SPORTS).map(s => `<option value="${s.key}" ${s.key === filterSport ? 'selected' : ''}>${s.label}</option>`).join('')}
              </select>
            </div>
          </div>

          <!-- Ledger List -->
          <div class="px-4 space-y-4">
            ${filtered.length === 0 ? renderEmptyState() : renderList(filtered)}
          </div>
        </div>

        <!-- Floating QR Scanner Button -->
        <button class="fab animate-bounce-in" id="btn-owner-scan" title="Scan Ticket QR">
          <i data-lucide="scan-line" class="w-6 h-6"></i>
        </button>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderList = (list) => {
      return list.map(b => {
        const conf = BOOKING_STATUS_CONFIG[b.status] || { label: b.status, color: '#9CA3AF', bg: '#F3F4F6' };
        const isConfirmed = b.status === 'confirmed';

        return `
          <div class="p-4 bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-3xl space-y-3.5 shadow-sm">
            
            <div class="flex justify-between items-start">
              <div>
                <span class="text-[9px] font-bold text-gray-500 uppercase">${b.bookingNo}</span>
                <h3 class="text-xs font-extrabold truncate max-w-[160px] mt-0.5">${b.playerName}</h3>
                <span class="text-[10px] text-gray-400 capitalize block font-semibold">${b.sport} • ${b.groundName || `Court #${b.courtIndex + 1}`}</span>
              </div>
              <span class="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider" style="color:${conf.color};background:${conf.bg}">${conf.label}</span>
            </div>

            <div class="flex justify-between items-center text-[11px] font-semibold text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-navy/40 p-2.5 rounded-xl border border-gray-100 dark:border-white/5">
              <span>Date: ${b.dateKey}</span>
              <span>Slots: ${(b.selectedSlots || []).length}hr (${(b.selectedSlots || [])[0] || '—'} start)</span>
            </div>

            <div class="flex justify-between items-baseline pt-1">
              <div>
                <span class="text-[9px] text-gray-400 uppercase font-bold">Total Price</span>
                <span class="text-sm font-extrabold text-white block mt-0.5">₹${b.pricing.total}</span>
              </div>
              <div class="text-right">
                <span class="text-[9px] text-gray-400 uppercase font-bold">Advance Paid</span>
                <span class="text-sm font-extrabold text-turf-500 block mt-0.5">₹${(b.pricing.paidAmount || b.pricing.advanceDue) + (b.pricing.ownerAdvance || 0)}</span>
              </div>
            </div>

            <!-- Ledger Action CTA row -->
            ${isConfirmed ? `
              <div class="flex gap-2.5 pt-2 border-t border-gray-50 dark:border-white/5">
                <button class="flex-1 py-2.5 rounded-xl bg-turf-500 text-navy font-bold text-[10px] uppercase tracking-wider btn-press flex items-center justify-center gap-1" data-action="mark-complete" data-booking-id="${b.id}">
                  Complete Match (Collect ₹${b.pricing.balanceDue})
                </button>
                <button class="py-2.5 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-bold text-[10px] uppercase tracking-wider btn-press" data-action="cancel-booking" data-booking-id="${b.id}" title="Cancel Match">
                  Cancel
                </button>
              </div>
            ` : ''}

          </div>
        `;
      }).join('');
    };

    const renderEmptyState = () => EmptyState.render({
      type: 'no-bookings',
      title: 'Ledger Empty',
      desc: 'No bookings match your current filter parameters.'
    });

    const bindEvents = () => {
      // Scan button trigger
      const scanBtn = document.getElementById('btn-owner-scan');
      if (scanBtn) {
        scanBtn.onclick = () => {
          scannerService.openScanner(profile.uid, loadBookings);
        };
      }

      // Filter changes
      const tSelect = document.getElementById('filter-ledger-turf');
      if (tSelect) {
        tSelect.onchange = (e) => {
          filterTurfId = e.target.value;
          renderHtml();
        };
      }
      
      const sSelect = document.getElementById('filter-ledger-status');
      if (sSelect) {
        sSelect.onchange = (e) => {
          filterStatus = e.target.value;
          renderHtml();
        };
      }

      const spSelect = document.getElementById('filter-ledger-sport');
      if (spSelect) {
        spSelect.onchange = (e) => {
          filterSport = e.target.value;
          renderHtml();
        };
      }

      // Actions triggers
      const pageEl = container.querySelector('#owner-bookings-wrapper');
      if (pageEl) {
        pageEl.addEventListener('click', (e) => {
          const cashBtn = e.target.closest('[data-action="confirm-cash"]');
          if (cashBtn) {
            const bId = cashBtn.getAttribute('data-booking-id');
            const amt = cashBtn.getAttribute('data-amount');
            handleConfirmCashPayment(bId, amt);
            return;
          }

          const cancelBtn = e.target.closest('[data-action="cancel-booking"]');
          if (cancelBtn) {
            const bId = cancelBtn.getAttribute('data-booking-id');
            handleCancelBooking(bId);
            return;
          }

          const compBtn = e.target.closest('[data-action="mark-complete"]');
          if (compBtn) {
            const bId = compBtn.getAttribute('data-booking-id');
            handleMarkCompleted(bId);
            return;
          }
        });
      }
    };

    loadBookings();

    return () => {};
  }
};

export default OwnerBookingsPage.render;
