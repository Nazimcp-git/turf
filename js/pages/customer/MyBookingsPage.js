// ─── Customer My Bookings Page ────────────────────────────────────────────────
import { BookingCard } from '../../components/booking/BookingCard.js';
import { EmptyState } from '../ui/EmptyState.js';
import { Spinner } from '../ui/Spinner.js';
import { Confirm } from '../ui/Confirm.js';
import { toast } from '../../components/ui/Toast.js';

import { bookingService } from '../../services/bookingService.js';
import { store } from '../../store/store.js';

export const MyBookingsPage = {
  async render(container) {
    let loading = true;
    let activeTab = 'upcoming'; // 'upcoming' | 'past' | 'cancelled'
    let bookings = [];
    let intervalTimer = null;
    const profile = store.get('userProfile');

    if (!profile) {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
          <span class="text-6xl">🔒</span>
          <h2 class="text-lg font-bold">Sign In to View Bookings</h2>
          <button onclick="window.location.hash='#/auth'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press">Sign In</button>
        </div>
      `;
      return;
    }

    const loadBookings = async () => {
      loading = true;
      renderHtml();
      try {
        bookings = await bookingService.getUserBookings(profile.uid);
      } catch (err) {
        toast.error('Failed to load bookings list.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
        startCountdowns();
      }
    };

    const startCountdowns = () => {
      clearInterval(intervalTimer);
      intervalTimer = setInterval(() => {
        const now = Date.now();
        container.querySelectorAll('[data-booking-countdown]').forEach(el => {
          const bookingDate = el.getAttribute('data-booking-date');
          const firstSlot = el.getAttribute('data-booking-slot');
          if (!bookingDate || !firstSlot) return;

          // Compute slot start date object
          const [yr, mo, dy] = bookingDate.split('-').map(Number);
          const [hr, mn] = firstSlot.split(':').map(Number);
          const slotTime = new Date(yr, mo - 1, dy, hr, mn).getTime();

          const diff = slotTime - now;
          if (diff <= 0) {
            el.textContent = 'Match Started / Passed';
          } else {
            const days = Math.floor(diff / (24 * 3600 * 1000));
            const hours = Math.floor((diff % (24 * 3600 * 1000)) / (3600 * 1000));
            const minutes = Math.floor((diff % (3600 * 1000)) / (60 * 1000));
            el.textContent = days > 0 ? `Starts in ${days}d ${hours}h` : `Starts in ${hours}h ${minutes}m`;
          }
        });
      }, 30000); // update every 30s
    };

    const getFilteredBookings = () => {
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      return bookings.filter(b => {
        if (b.status === 'cancelled') {
          return activeTab === 'cancelled';
        }
        
        // Check if date has passed or is today but older hour
        const isPastDate = b.dateKey < todayStr;
        const slotsList = Array.isArray(b.selectedSlots) ? b.selectedSlots : [];
        const isTodayPastSlot = b.dateKey === todayStr && (slotsList[slotsList.length - 1] || '23:00') <= timeStr;
        const isPast = isPastDate || isTodayPastSlot;

        if (activeTab === 'upcoming') {
          return !isPast && b.status !== 'cancelled';
        } else {
          return isPast && b.status !== 'cancelled';
        }
      });
    };

    const handleCancel = async (bookingId) => {
      Confirm.show({
        title: 'Cancel Booking?',
        message: 'This will release all reserved time slots. Refunds are subject to the cancellation policy.',
        confirmText: 'Yes, Cancel',
        onConfirm: async () => {
          loading = true;
          renderHtml();
          try {
            await bookingService.cancelBooking(bookingId, 'Cancelled by player');
            toast.success('Booking cancelled successfully.');
            // Reload list
            bookings = await bookingService.getUserBookings(profile.uid);
          } catch (err) {
            toast.error(err.message || 'Cancellation failed.');
          } finally {
            loading = false;
            renderHtml();
          }
        }
      });
    };

    const renderHtml = () => {
      if (loading && bookings.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading bookings ledger...' });
        return;
      }

      const filtered = getFilteredBookings();

      container.innerHTML = `
        <div id="bookings-page-wrapper" class="space-y-4 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2">
            <h1 class="text-base font-extrabold">My Bookings</h1>
          </div>

          <!-- Sticky Tabs menu -->
          <div class="flex border-b border-gray-100 dark:border-white/5 sticky top-[51px] z-30 bg-surface-light dark:bg-surface-dark">
            <button class="flex-1 py-3 text-xs font-bold transition-all border-b-2 btn-press ${activeTab === 'upcoming' ? 'border-turf-500 text-turf-500' : 'border-transparent text-gray-400'}" data-booking-tab="upcoming">Upcoming</button>
            <button class="flex-1 py-3 text-xs font-bold transition-all border-b-2 btn-press ${activeTab === 'past' ? 'border-turf-500 text-turf-500' : 'border-transparent text-gray-400'}" data-booking-tab="past">Past Matches</button>
            <button class="flex-1 py-3 text-xs font-bold transition-all border-b-2 btn-press ${activeTab === 'cancelled' ? 'border-turf-500 text-turf-500' : 'border-transparent text-gray-400'}" data-booking-tab="cancelled">Cancelled</button>
          </div>

          <!-- Bookings list -->
          <div class="px-4 space-y-4">
            ${filtered.length === 0 ? renderEmptyState() : renderList(filtered)}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderList = (list) => {
      return list.map(b => BookingCard.render(b)).join('');
    };

    const renderEmptyState = () => {
      const configs = {
        upcoming: {
          title: 'No Upcoming Matches',
          desc: 'Explore nearby turfs and book your next game today!'
        },
        past: {
          title: 'No Match History',
          desc: 'Once you book and play a match, history details will appear here.'
        },
        cancelled: {
          title: 'No Cancelled Bookings',
          desc: 'Any bookings you cancel will be cataloged in this section.'
        }
      };

      return EmptyState.render({
        type: 'no-bookings',
        title: configs[activeTab].title,
        desc: configs[activeTab].desc,
        cta: activeTab === 'upcoming' ? {
          label: 'Find a Turf',
          onClick: () => window.location.hash = '#/explore'
        } : null
      });
    };

    const bindEvents = () => {
      // Tab switches
      container.querySelectorAll('[data-booking-tab]').forEach(btn => {
        btn.onclick = () => {
          activeTab = btn.getAttribute('data-booking-tab');
          renderHtml();
        };
      });

      // Actions delegator
      const pageEl = container.querySelector('#bookings-page-wrapper');
      if (pageEl) {
        pageEl.addEventListener('click', (e) => {
          const cancelBtn = e.target.closest('[data-action="cancel-booking"]');
          if (cancelBtn) {
            const bId = cancelBtn.getAttribute('data-booking-id');
            handleCancel(bId);
            return;
          }

          const ticketBtn = e.target.closest('[data-action="view-ticket"]');
          if (ticketBtn) {
            const bId = ticketBtn.getAttribute('data-booking-id');
            window.location.hash = `#/booking/${bId}/detail`;
            return;
          }

          const reviewBtn = e.target.closest('[data-action="write-review"]');
          if (reviewBtn) {
            const bId = reviewBtn.getAttribute('data-booking-id');
            window.location.hash = `#/review/${bId}`;
            return;
          }

          const cardEl = e.target.closest('[data-booking-id]');
          if (cardEl) {
            const bId = cardEl.getAttribute('data-booking-id');
            window.location.hash = `#/booking/${bId}/detail`;
            return;
          }
        });
      }
    };

    loadBookings();

    return () => {
      clearInterval(intervalTimer);
    };
  }
};

export default MyBookingsPage.render;
