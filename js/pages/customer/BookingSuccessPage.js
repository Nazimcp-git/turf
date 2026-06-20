// ─── Customer Booking Success Page ───────────────────────────────────────────
import { BookingTicket } from '../../components/booking/BookingTicket.js';
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';
import { bookingService } from '../../services/bookingService.js';

export const BookingSuccessPage = {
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
        toast.error('Failed to load order confirmation.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
        if (booking) {
          triggerConfetti();
          generateQRCode();
        }
      }
    };

    const triggerConfetti = () => {
      // Confetti canvas animation
      const count = 80;
      const colors = ['#00C47D', '#FF6B35', '#3B82F6', '#F59E0B', '#EAB308'];
      
      for (let i = 0; i < count; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = `${Math.random() * 100}vw`;
        piece.style.background = colors[Math.floor(Math.random() * colors.length)];
        piece.style.transform = `scale(${Math.random() * 0.8 + 0.4})`;
        piece.style.animationDelay = `${Math.random() * 1.5}s`;
        piece.style.animationDuration = `${Math.random() * 2 + 1}s`;
        document.body.appendChild(piece);
        
        // Cleanup after animation finishes
        setTimeout(() => piece.remove(), 3500);
      }
    };

    const generateQRCode = () => {
      if (booking) {
        BookingTicket.initQR(booking.id, booking.bookingNo);
      }
    };

    const downloadICSFile = () => {
      if (!booking) return;

      const dateStr = booking.dateKey.replace(/-/g, '');
      const slotsList = booking.selectedSlots || [];
      const firstSlot = slotsList[0] || '06:00';
      const lastSlot = slotsList[slotsList.length - 1] || '07:00';
      
      const startHour = firstSlot.replace(':', '');
      const endHour = lastSlot.replace(':', '');

      const title = `Match at ${booking.turfName}`;
      const description = `Sport: ${booking.sport}. Pitches: ${booking.groundName || `Court #${booking.courtIndex + 1}`}. Ref No: ${booking.bookingNo}`;
      
      const icsTemplate = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
SUMMARY:${title}
DESCRIPTION:${description}
DTSTART:${dateStr}T${startHour}00
DTEND:${dateStr}T${endHour}00
END:VEVENT
END:VCALENDAR`;

      const blob = new Blob([icsTemplate], { type: 'text/calendar;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `match-${booking.bookingNo}.ics`;
      link.click();
      toast.success('Calendar file downloaded!');
    };

    const renderHtml = () => {
      if (loading && !booking) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Confirming booking...' });
        return;
      }

      if (!booking) {
        container.innerHTML = `
          <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
            <span class="text-6xl">😕</span>
            <h2 class="text-xl font-bold">Booking Not Found</h2>
            <button onclick="window.location.hash='#/home'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press">Home</button>
          </div>
        `;
        return;
      }

      if (booking.status === 'pending_payment') {
        container.innerHTML = `
          <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white max-w-sm mx-auto">
            <span class="text-6xl">⚠️</span>
            <h2 class="text-xl font-bold">Payment Unconfirmed</h2>
            <p class="text-xs text-gray-400 mt-2">This booking draft is pending payment. It is not confirmed yet.</p>
            <button onclick="window.location.hash='#/payment/${booking.id}'" class="w-full mt-6 py-3.5 bg-turf-500 text-navy font-bold rounded-xl btn-press">Go to Payment Page</button>
            <button onclick="window.location.hash='#/home'" class="w-full py-3.5 bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-white font-bold rounded-xl btn-press mt-2">Go Home</button>
          </div>
        `;
        return;
      }

      container.innerHTML = `
        <div class="space-y-6 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          
          <!-- Animation Success Header -->
          <div class="text-center pt-8 space-y-2">
            <div class="w-16 h-16 bg-turf-500/10 text-turf-500 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-turf-500/10 animate-bounce-in">
              <i data-lucide="check-circle" class="w-10 h-10"></i>
            </div>
            <h1 class="text-xl font-extrabold tracking-tight">Booking Successful!</h1>
            <p class="text-xs text-gray-500 dark:text-gray-400 font-semibold">Ready to hit the pitch? Share with your team!</p>
          </div>

          <!-- Interactive Dash-Border Confirmation Ticket -->
          <div class="px-4">
            ${BookingTicket.render(booking)}
          </div>

          <!-- Bottom Control actions -->
          <div class="px-4 space-y-3">
            <button class="w-full py-4 bg-turf-500 hover:bg-turf-600 text-navy font-extrabold rounded-xl text-xs tracking-wider shadow-lg shadow-turf-500/15 btn-press" id="btn-success-calendar">
              Add to Calendar (.ics)
            </button>
            
            <div class="grid grid-cols-2 gap-3">
              <button class="py-3.5 bg-gray-50 dark:bg-navy-light text-gray-900 dark:text-white border border-gray-100 dark:border-white/5 font-extrabold rounded-xl text-xs btn-press" onclick="window.location.hash='#/my-bookings'">
                My Bookings
              </button>
              <button class="py-3.5 bg-gray-50 dark:bg-navy-light text-gray-900 dark:text-white border border-gray-100 dark:border-white/5 font-extrabold rounded-xl text-xs btn-press" onclick="window.location.hash='#/home'">
                Explore More
              </button>
            </div>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      // Calendar download hook
      const calBtn = document.getElementById('btn-success-calendar');
      if (calBtn) {
        calBtn.onclick = downloadICSFile;
      }
      
      // Share ticket click
      const shareBtn = document.getElementById('btn-share-ticket');
      if (shareBtn) {
        shareBtn.onclick = () => {
          const slotsList = booking.selectedSlots || [];
          const shareText = `Hey team, pitch is booked! ⚽\nVenue: ${booking.turfName}\nDate: ${booking.dateKey}\nSlots: ${slotsList.join(', ')}\nRef: ${booking.bookingNo}`;
          if (navigator.share) {
            navigator.share({
              title: 'Booking Confirmed',
              text: shareText
            });
          } else {
            navigator.clipboard.writeText(shareText).then(() => {
              toast.success('Ticket details copied for sharing!');
            });
          }
        };
      }
    };

    loadBooking();

    return () => {};
  }
};

export default BookingSuccessPage.render;
