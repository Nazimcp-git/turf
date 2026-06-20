// ─── Customer Booking Detail Page ─────────────────────────────────────────────
import { BookingTicket } from '../../components/booking/BookingTicket.js';
import { Spinner } from '../ui/Spinner.js';
import { Confirm } from '../ui/Confirm.js';
import { toast } from '../../components/ui/Toast.js';

import { bookingService } from '../../services/bookingService.js';
import { BOOKING_STATUS_CONFIG } from '../../config/constants.js';

export const BookingDetailPage = {
  async render(container, params) {
    const bookingId = params.id;
    let loading = true;
    let booking = null;

    const loadBooking = async () => {
      loading = true;
      renderHtml();
      try {
        booking = await bookingService.getBookingById(bookingId);
      } catch (err) {
        toast.error('Failed to load booking details.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
        generateQRCode();
      }
    };

    const generateQRCode = () => {
      if (booking) {
        BookingTicket.initQR(booking.id, booking.bookingNo);
      }
    };

    const renderHtml = () => {
      if (loading && !booking) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Fetching ticket details...' });
        return;
      }

      if (!booking) {
        container.innerHTML = `
          <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
            <span class="text-6xl">🔍</span>
            <h2 class="text-xl font-bold">Booking Not Found</h2>
            <button onclick="window.location.hash='#/my-bookings'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press">My Bookings</button>
          </div>
        `;
        return;
      }

      if (booking.status === 'pending_payment') {
        container.innerHTML = `
          <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white max-w-sm mx-auto">
            <span class="text-6xl">⚠️</span>
            <h2 class="text-xl font-bold">Payment Pending</h2>
            <p class="text-xs text-gray-400 mt-2">This booking draft is not confirmed because payment was not completed.</p>
            <button onclick="window.location.hash='#/payment/${booking.id}'" class="w-full mt-6 py-3.5 bg-turf-500 text-navy font-bold rounded-xl btn-press">Complete Payment Now</button>
            <button onclick="window.location.hash='#/my-bookings'" class="w-full py-3.5 bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-white font-bold rounded-xl btn-press mt-2">Go to My Bookings</button>
          </div>
        `;
        return;
      }

      container.innerHTML = `
        <div class="space-y-6 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto animate-fade-in">
          <!-- Header -->
          <div class="px-4 pt-3 flex items-center justify-between border-b border-gray-100 dark:border-white/5 pb-3">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.history.back()">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h2 class="text-sm font-extrabold">Booking Details</h2>
            <div class="w-10"></div>
          </div>

          <!-- Status Banner -->
          <div class="px-4">
            ${renderTimeline()}
          </div>

          <!-- The Ticket -->
          <div class="px-4">
            ${BookingTicket.render(booking)}
          </div>

          <!-- Action buttons / Policy Note -->
          <div class="px-4 space-y-4">
            ${booking.status === 'confirmed' ? `
              <div class="p-4 bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/15 rounded-2xl text-[10px] text-gray-500 dark:text-gray-400 font-semibold leading-relaxed space-y-1">
                <span class="flex items-center gap-1.5 text-amber-500 font-bold uppercase tracking-wider text-[9px]">
                  <i data-lucide="info" class="w-4 h-4"></i> Cancellation Policy
                </span>
                <p>Online cancellations are not allowed once payment is processed. The platform fee and owner advance payment are non-refundable. To request a cancellation or slot change, please contact the turf venue owner directly.</p>
              </div>
            ` : ''}
            
            ${booking.status === 'completed' ? `
              <button class="w-full py-4 bg-turf-500 text-navy font-extrabold rounded-xl text-xs tracking-wider btn-press" onclick="window.location.hash='#/review/${booking.id}'">
                Rate & Review Venue
              </button>
            ` : ''}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderTimeline = () => {
      const status = booking.status;
      
      const steps = [
        { key: 'pending_payment', label: 'Draft' },
        { key: 'confirmed', label: 'Confirmed' },
        { key: 'completed', label: 'Completed' }
      ];

      // If cancelled, swap last node
      if (status === 'cancelled') {
        steps[1] = { key: 'cancelled', label: 'Cancelled' };
        steps.splice(2, 1);
      }

      let activeIndex = steps.findIndex(s => s.key === status);
      if (activeIndex === -1 && status === 'confirmed') activeIndex = 1;
      if (status === 'completed') activeIndex = 2;

      return `
        <div class="bg-gray-50 dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl p-4">
          <div class="flex items-center justify-between">
            ${steps.map((step, index) => {
              const isDone = index <= activeIndex;
              const isCurrent = index === activeIndex;
              return `
                <div class="flex flex-col items-center flex-1 relative">
                  <!-- Connection line -->
                  ${index < steps.length - 1 ? `
                    <div class="absolute top-3 left-[50%] right-[-50%] h-0.5 
                      ${index < activeIndex ? 'bg-turf-500' : 'bg-gray-200 dark:bg-white/10'}"></div>
                  ` : ''}
                  <div class="w-6.5 h-6.5 rounded-full flex items-center justify-center border-2 text-[10px] font-bold z-10 transition-all
                    ${isCurrent 
                      ? 'border-turf-500 text-turf-500 bg-turf-500/10 scale-110 font-black' 
                      : isDone 
                        ? 'border-turf-500 bg-turf-500 text-navy' 
                        : 'border-white/10 text-gray-500 bg-navy'}">
                    ${isDone && !isCurrent ? '✓' : index + 1}
                  </div>
                  <span class="text-[9px] mt-1.5 font-bold ${isCurrent ? 'text-turf-500 font-extrabold' : 'text-gray-400'}">${step.label}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    };

    const bindEvents = () => {
      // Share ticket click
      const shareBtn = document.getElementById('btn-share-ticket');
      if (shareBtn) {
        shareBtn.onclick = () => {
          const slotsList = booking.selectedSlots || [];
          const shareText = `Match is booked! ⚽\nVenue: ${booking.turfName}\nDate: ${booking.dateKey}\nSlots: ${slotsList.join(', ')}\nRef: ${booking.bookingNo}`;
          if (navigator.share) {
            navigator.share({
              title: 'Booking Confirmed',
              text: shareText
            });
          } else {
            navigator.clipboard.writeText(shareText).then(() => {
              toast.success('Ticket copied to clipboard!');
            });
          }
        };
      }
    };

    loadBooking();

    return () => {};
  }
};

export default BookingDetailPage.render;
