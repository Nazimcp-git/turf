// ─── Booking List Card ────────────────────────────────────────────────────────
import { BOOKING_STATUS_CONFIG, SPORTS } from '../../config/constants.js';
import { ikThumb } from '../../config/imagekit.js';
import { Badge } from '../ui/Badge.js';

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

export const BookingCard = {
  render(booking) {
    if (!booking) return '';
    const statusCfg = BOOKING_STATUS_CONFIG[booking.status] || {};
    const thumbUrl = booking.coverImage ? ikThumb(booking.coverImage, 120) : '';
    const dateObj = new Date(booking.dateKey);
    const dateStr = dateObj.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    
    const slots = booking.selectedSlots || [];
    const timeStr = formatTimeRange(slots);
    
    // Check if date/time has passed
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const timeNowStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const isPastDate = booking.dateKey < todayStr;
    const isTodayPastSlot = booking.dateKey === todayStr && (slots[slots.length - 1] || '23:00') <= timeNowStr;
    const isPast = isPastDate || isTodayPastSlot;

    const isUpcoming = booking.status === 'confirmed' && !isPast;
    const isPendingApproval = booking.status === 'pending_approval' && !isPast;
    const isCompleted = booking.status === 'completed' || (booking.status === 'confirmed' && isPast);
    const isCancelled = booking.status === 'cancelled';

    const sportCfg = SPORTS[booking.sport] || {};
    const sportEmoji = sportCfg.emoji || '⚽';
    const sportLabel = sportCfg.label || booking.sport || '';

    // Countdown for upcoming
    let countdownHtml = '';
    if (isUpcoming) {
      const firstSlot = slots[0] || '06:00';
      const [yr, mo, dy] = booking.dateKey.split('-').map(Number);
      const [hr, mn] = firstSlot.split(':').map(Number);
      const slotTime = new Date(yr, mo - 1, dy, hr, mn).getTime();
      const diff = slotTime - now.getTime();
      let label = '';
      if (diff <= 0) {
        label = 'Match Started / Passed';
      } else {
        const days = Math.floor(diff / (24 * 3600 * 1000));
        const hours = Math.floor((diff % (24 * 3600 * 1000)) / (3600 * 1000));
        const minutes = Math.floor((diff % (3600 * 1000)) / (60 * 1000));
        label = days > 0 ? `Starts in ${days}d ${hours}h` : `Starts in ${hours}h ${minutes}m`;
      }
      countdownHtml = `<div class="text-[10px] font-bold text-turf-500 mt-1" data-booking-countdown data-booking-date="${booking.dateKey}" data-booking-slot="${firstSlot}">${label}</div>`;
    }

    const totalPaid = booking.pricing?.total || 0;

    return `
      <div class="bg-white dark:bg-navy-light rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm overflow-hidden cursor-pointer hover:shadow-md transition-all btn-press" data-booking-id="${booking.id}">
        <div class="flex gap-3 p-4">
          <div class="w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden bg-gray-100 dark:bg-navy">
            ${thumbUrl ? `<img src="${thumbUrl}" alt="${booking.turfName}" class="w-full h-full object-cover"/>` : '<div class="w-full h-full flex items-center justify-center text-2xl">⚽</div>'}
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <h4 class="text-sm font-bold text-gray-900 dark:text-white truncate">${booking.turfName || 'Turf'}</h4>
              ${Badge.render({ type: 'booking_status', value: booking.status })}
            </div>
            <div class="flex items-center gap-1.5 mt-1.5 text-gray-500 dark:text-gray-400">
              <i data-lucide="calendar" class="w-3 h-3"></i>
              <span class="text-xs">${dateStr}</span>
              <span class="text-gray-300 dark:text-gray-600">·</span>
              <i data-lucide="clock" class="w-3 h-3"></i>
              <span class="text-xs">${timeStr}</span>
            </div>
            <div class="flex items-center gap-2 mt-1.5 flex-wrap">
              <span class="text-xs font-semibold text-gray-700 dark:text-gray-300">${sportEmoji} ${sportLabel}</span>
              <span class="text-gray-300 dark:text-gray-600">·</span>
              <span class="text-xs font-semibold text-gray-650 dark:text-gray-400">${booking.groundName || `Court #${(booking.courtIndex || 0) + 1}`}</span>
              <span class="text-gray-300 dark:text-gray-600">·</span>
              <span class="text-xs font-bold text-turf-500">₹${totalPaid}</span>
            </div>
            ${countdownHtml}
          </div>
        </div>
        ${isUpcoming || isPendingApproval ? `
        <div class="flex border-t border-gray-50 dark:border-white/5">
          <button class="flex-1 py-2.5 text-xs font-semibold text-turf-500 hover:bg-turf-500/5 transition-colors btn-press" data-action="view-ticket" data-booking-id="${booking.id}">
            <i data-lucide="ticket" class="w-3.5 h-3.5 inline mr-1"></i>View Ticket
          </button>
        </div>` : ''}
        ${isCompleted ? `
        <div class="flex border-t border-gray-50 dark:border-white/5">
          <button class="flex-1 py-2.5 text-xs font-semibold text-turf-500 hover:bg-turf-500/5 transition-colors btn-press" data-action="view-ticket" data-booking-id="${booking.id}">
            <i data-lucide="ticket" class="w-3.5 h-3.5 inline mr-1"></i>View Ticket
          </button>
          <div class="w-px bg-gray-50 dark:bg-white/5"></div>
          <button class="flex-1 py-2.5 text-xs font-semibold text-turf-500 hover:bg-turf-500/5 transition-colors btn-press" data-action="write-review" data-booking-id="${booking.id}">
            <i data-lucide="star" class="w-3.5 h-3.5 inline mr-1"></i>Rate & Review
          </button>
        </div>` : ''}
      </div>
    `;
  }
};

export default BookingCard;
