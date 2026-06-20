// ─── Booking Confirmation Ticket ──────────────────────────────────────────────
import { SPORTS, BOOKING_STATUS } from '../../config/constants.js';

const formatTimeRange = (slots) => {
  if (!slots || !slots.length) return '';
  const sorted = [...slots].sort();
  const start = sorted[0];
  const last = sorted[sorted.length - 1];
  const [h, m] = last.split(':').map(Number);
  const endHour = h + 1;
  const end = `${String(endHour).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  
  const format12 = (t) => {
    const [hr, min] = t.split(':').map(Number);
    const ampm = hr >= 12 ? 'PM' : 'AM';
    const hr12 = hr % 12 || 12;
    return `${hr12}:${String(min).padStart(2, '0')} ${ampm}`;
  };
  
  return `${format12(start)} - ${format12(end)}`;
};

// Status strip configuration
const STATUS_STRIP = {
  [BOOKING_STATUS.CONFIRMED]:   { label: '✅ CONFIRMED',   bg: 'from-emerald-500 to-emerald-600', text: 'text-white' },
  [BOOKING_STATUS.COMPLETED]:   { label: '🏆 COMPLETED',   bg: 'from-blue-500 to-blue-600',      text: 'text-white' },
  [BOOKING_STATUS.CANCELLED]:   { label: '🗙 CANCELLED',    bg: 'from-red-500 to-red-600',        text: 'text-white' },
  [BOOKING_STATUS.NO_SHOW]:     { label: '⚠️ NO SHOW',     bg: 'from-gray-500 to-gray-600',      text: 'text-white' },
  [BOOKING_STATUS.PENDING_PAYMENT]:  { label: '⏳ PENDING',  bg: 'from-amber-500 to-amber-600',   text: 'text-navy' },
  [BOOKING_STATUS.PENDING_APPROVAL]: { label: '🔍 REVIEWING', bg: 'from-blue-400 to-blue-500',    text: 'text-white' },
};

export const BookingTicket = {
  render(booking) {
    if (!booking) return '';
    const dateObj = new Date(booking.dateKey);
    const dateStr = dateObj.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    const sportCfg = SPORTS[booking.sport] || {};
    const sportEmoji = sportCfg.emoji || '⚽';
    const sportLabel = sportCfg.label || booking.sport || '';
    const slots = booking.selectedSlots || [];
    const timeRange = formatTimeRange(slots);
    const totalPaid = booking.pricing?.total || 0;

    const statusKey = booking.status || 'pending_payment';
    const strip = STATUS_STRIP[statusKey] || STATUS_STRIP[BOOKING_STATUS.PENDING_PAYMENT];

    const isActive = statusKey === BOOKING_STATUS.CONFIRMED || statusKey === BOOKING_STATUS.COMPLETED;
    const showWatermark = isActive;

    return `
      <div class="bg-white dark:bg-navy-light rounded-3xl overflow-hidden shadow-xl border border-gray-100 dark:border-white/5 max-w-sm mx-auto relative">
        
        <!-- Diagonal Watermark Overlay -->
        ${showWatermark ? `
          <div class="absolute inset-0 z-[1] pointer-events-none overflow-hidden rounded-3xl">
            <div class="absolute inset-0 flex items-center justify-center" style="transform: rotate(-35deg);">
              <span class="text-[44px] font-black uppercase tracking-[0.25em] whitespace-nowrap select-none"
                    style="color: rgba(0, 196, 125, 0.04); text-shadow: none;">
                TURFMATE VERIFIED
              </span>
            </div>
          </div>
        ` : ''}

        <!-- Status Strip -->
        <div class="bg-gradient-to-r ${strip.bg} px-4 py-2 text-center relative z-[2]">
          <span class="text-[10px] font-extrabold ${strip.text} uppercase tracking-widest">${strip.label}</span>
        </div>

        <!-- Header -->
        <div class="bg-gradient-to-br from-turf-500 to-emerald-600 px-6 py-5 text-center text-white relative z-[2]">
          <div class="text-4xl mb-2">${sportEmoji}</div>
          <h3 class="text-lg font-extrabold">${booking.turfName}</h3>
          <p class="text-sm opacity-80 mt-1">${booking.locality || ''}, ${booking.district || ''}</p>
        </div>

        <!-- Dashed separator -->
        <div class="relative h-4 z-[2]">
          <div class="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-8 bg-gray-50 dark:bg-navy rounded-r-full"></div>
          <div class="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-8 bg-gray-50 dark:bg-navy rounded-l-full"></div>
          <div class="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-gray-200 dark:border-white/10"></div>
        </div>

        <!-- Details -->
        <div class="px-6 py-4 space-y-3 relative z-[2]">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Booking No</span>
              <p class="text-sm font-extrabold text-gray-900 dark:text-white mt-0.5">${booking.bookingNo || 'TM-000000'}</p>
            </div>
            <div class="text-right">
              <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Sport</span>
              <p class="text-sm font-bold text-gray-900 dark:text-white mt-0.5">${sportLabel}</p>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Date</span>
              <p class="text-sm font-bold text-gray-900 dark:text-white mt-0.5">${dateStr}</p>
            </div>
            <div class="text-right">
              <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Time</span>
              <p class="text-sm font-bold text-gray-900 dark:text-white mt-0.5">${timeRange}</p>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Court</span>
              <p class="text-sm font-bold text-gray-900 dark:text-white mt-0.5">${booking.groundName || `Court ${(booking.courtIndex || 0) + 1}`}</p>
            </div>
            <div class="text-right">
              <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Due at Venue</span>
              <p class="text-sm font-extrabold text-turf-500 mt-0.5">₹${booking.pricing?.balanceDue || 0}</p>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Advance Paid</span>
              <p class="text-sm font-bold text-gray-900 dark:text-white mt-0.5">₹${booking.pricing?.advanceDue || 0}</p>
            </div>
            <div class="text-right">
              <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Payment Method</span>
              <p class="text-sm font-bold text-gray-900 dark:text-white mt-0.5 capitalize">${(booking.paymentMethod || 'UPI').replace('_', ' ')}</p>
            </div>
          </div>
        </div>

        <!-- QR Code -->
        <div class="flex flex-col items-center py-4 border-t border-gray-100 dark:border-white/5 relative z-[2]">
          <canvas id="booking-qr-${booking.id}" class="w-24 h-24 bg-white rounded-xl p-1.5 shadow-inner"></canvas>
          <p class="text-[10px] text-gray-400 mt-2">Show at venue for verification</p>
        </div>

        <!-- Security Reference Footer -->
        <div class="px-6 py-3 bg-gray-50 dark:bg-navy-dark/50 border-t border-gray-100 dark:border-white/5 text-center relative z-[2]">
          ${booking.transactionId ? `
            <div class="flex items-center justify-center gap-1.5">
              <i data-lucide="lock" class="w-3 h-3 text-emerald-500"></i>
              <span class="text-[9px] text-gray-400 font-semibold">Secured Transaction: </span>
              <span class="text-[9px] font-mono font-bold text-emerald-500">${booking.transactionId}</span>
            </div>
          ` : `
            <div class="flex items-center justify-center gap-1.5">
              <i data-lucide="info" class="w-3 h-3 text-amber-500"></i>
              <span class="text-[9px] text-amber-500 font-semibold">Cash / Venue Payment — No online transaction recorded</span>
            </div>
          `}
        </div>

        <!-- Actions -->
        <div class="flex border-t border-gray-100 dark:border-white/5 relative z-[2]">
          <button type="button" class="flex-1 flex items-center justify-center gap-1.5 py-3.5 text-xs font-semibold text-turf-500 hover:bg-turf-500/5 transition-colors btn-press" data-action="share-ticket" id="btn-share-ticket">
            <i data-lucide="share-2" class="w-4 h-4"></i> Share
          </button>
          <div class="w-px bg-gray-100 dark:bg-white/5"></div>
          <button type="button" class="flex-1 flex items-center justify-center gap-1.5 py-3.5 text-xs font-semibold text-turf-500 hover:bg-turf-500/5 transition-colors btn-press" data-action="add-calendar" id="btn-add-calendar">
            <i data-lucide="calendar-plus" class="w-4 h-4"></i> Calendar
          </button>
        </div>
      </div>
    `;
  },

  initQR(bookingId, text) {
    if (!window.QRCode) return;
    const canvas = document.getElementById(`booking-qr-${bookingId}`);
    if (!canvas) return;
    window.QRCode.toCanvas(canvas, text || `turfmate://booking/${bookingId}`, {
      width: 96,
      margin: 1,
      color: {
        dark: '#1A1A2E',
        light: '#ffffff'
      }
    }, (err) => {
      if (err) console.error('[QR] Failed to render:', err);
    });
  }
};

export default BookingTicket;
