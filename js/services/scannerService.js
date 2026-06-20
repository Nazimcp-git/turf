// ─── QR Code Scanner & Verification Service ────────────────────────────────────
import { bookingService } from './bookingService.js';
import { turfService } from './turfService.js';
import { toast } from '../components/ui/Toast.js';
import { BOOKING_STATUS, PAYMENT_STATUS } from '../config/constants.js';
import { dbUpdate } from '../config/firebase.js';

// ─── Verdict Types ────────────────────────────────────────────────────────────
const VERDICT = {
  VALID:              'valid',
  FAKE:               'fake',
  EXPIRED:            'expired',
  CANCELLED:          'cancelled',
  WRONG_VENUE:        'wrong_venue',
  ALREADY_CHECKED_IN: 'already_checked_in',
};

const VERDICT_CONFIG = {
  [VERDICT.VALID]: {
    icon: 'shield-check',
    emoji: '✅',
    label: 'Valid Booking',
    sublabel: 'This ticket is authentic and confirmed.',
    color: '#10B981',
    bgGlow: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
    animation: 'animate-bounce-in',
  },
  [VERDICT.FAKE]: {
    icon: 'shield-x',
    emoji: '🚫',
    label: 'Not Found',
    sublabel: 'This booking ID does not exist in our system.',
    color: '#EF4444',
    bgGlow: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
    animation: 'animate-bounce-in',
  },
  [VERDICT.EXPIRED]: {
    icon: 'clock',
    emoji: '⏰',
    label: 'Expired Booking',
    sublabel: 'The match date/time for this booking has already passed.',
    color: '#F59E0B',
    bgGlow: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
    animation: 'animate-bounce-in',
  },
  [VERDICT.CANCELLED]: {
    icon: 'x-circle',
    emoji: '🗙',
    label: 'Cancelled Booking',
    sublabel: 'This booking has been cancelled and is no longer valid.',
    color: '#EF4444',
    bgGlow: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
    animation: 'animate-bounce-in',
  },
  [VERDICT.WRONG_VENUE]: {
    icon: 'alert-triangle',
    emoji: '⚠️',
    label: 'Wrong Venue',
    sublabel: 'This booking belongs to a different turf. Access denied.',
    color: '#F97316',
    bgGlow: 'rgba(249, 115, 22, 0.15)',
    borderColor: 'rgba(249, 115, 22, 0.3)',
    animation: 'animate-bounce-in',
  },
  [VERDICT.ALREADY_CHECKED_IN]: {
    icon: 'check-circle-2',
    emoji: '🔁',
    label: 'Already Checked In',
    sublabel: 'This ticket has already been used for check-in.',
    color: '#3B82F6',
    bgGlow: 'rgba(59, 130, 246, 0.15)',
    borderColor: 'rgba(59, 130, 246, 0.3)',
    animation: 'animate-bounce-in',
  },
};

export const scannerService = {
  /** Open the QR Scanner camera overlay */
  async openScanner(ownerId, onCompletedCallback = null, { isAdminMode = false } = {}) {
    const modalContainer = document.getElementById('modal-container');
    if (!modalContainer) return;

    modalContainer.classList.remove('pointer-events-none');
    modalContainer.innerHTML = `
      <div class="fixed inset-0 bg-black/85 backdrop-blur-md z-[99] flex flex-col justify-between text-white" id="scanner-overlay">
        <!-- Header -->
        <div class="p-4 flex items-center justify-between border-b border-white/10 bg-navy-dark/80">
          <h3 class="text-sm font-extrabold flex items-center gap-1.5">
            <i data-lucide="scan-face" class="text-turf-500 w-5 h-5"></i> 
            ${isAdminMode ? 'Admin Ticket Verifier' : 'Ticket Scanner'}
          </h3>
          <button class="p-2 rounded-full hover:bg-white/10" id="close-scanner">
            <i data-lucide="x" class="w-5 h-5 text-gray-400"></i>
          </button>
        </div>

        <!-- Camera Feed view -->
        <div class="flex-1 flex flex-col items-center justify-center p-4 relative">
          <div id="qr-reader" class="w-72 h-72 border-2 border-turf-500 rounded-3xl overflow-hidden bg-black shadow-2xl relative">
            <!-- Scan laser animation overlay -->
            <div class="absolute inset-x-0 h-1 bg-turf-500/80 shadow-lg shadow-turf-500 top-0" style="animation: scanLaser 2s infinite linear;"></div>
          </div>
          <p class="text-[10px] text-gray-400 mt-4 text-center">Place the ticket QR code inside the frame to scan.</p>
        </div>

        <!-- Manual search fallback -->
        <div class="p-6 space-y-4 bg-navy-dark/95 border-t border-white/10 pb-8 safe-b">
          <div class="space-y-1.5">
            <label class="text-[9px] font-bold uppercase tracking-wider text-gray-400">Or Verify Manually</label>
            <div class="flex gap-2">
              <input type="text" id="manual-booking-search" placeholder="Enter Booking No. (e.g. TM-XXXXXXXX-XXXX)" class="flex-1 px-3.5 py-2.5 bg-navy-light border border-white/5 rounded-xl text-xs text-white uppercase placeholder-gray-500"/>
              <button class="px-4 bg-turf-500 text-navy font-bold rounded-xl text-xs btn-press" id="btn-manual-verify">Verify</button>
            </div>
          </div>
        </div>
      </div>

      <style>
        @keyframes scanLaser {
          0%   { top: 0%; }
          50%  { top: 100%; }
          100% { top: 0%; }
        }
      </style>
    `;

    if (window.lucide) window.lucide.createIcons();

    let html5QrCode = null;

    const cleanup = () => {
      if (html5QrCode) {
        try {
          html5QrCode.stop().catch(err => console.warn('Html5Qrcode stop error:', err));
        } catch (e) {}
      }
      modalContainer.innerHTML = '';
      modalContainer.classList.add('pointer-events-none');
    };

    document.getElementById('close-scanner').onclick = cleanup;

    // Shared handler for both QR scan and manual input
    const handleInput = (text) => {
      cleanup();
      if (isAdminMode) {
        this.verifyBookingForAdmin(text, onCompletedCallback);
      } else {
        this.handleVerifyAction(text, ownerId, onCompletedCallback);
      }
    };

    // Start Camera Scanning
    if (window.Html5Qrcode) {
      setTimeout(() => {
        try {
          html5QrCode = new window.Html5Qrcode("qr-reader");
          html5QrCode.start(
            { facingMode: "environment" },
            {
              fps: 10,
              qrbox: { width: 220, height: 220 }
            },
            (decodedText) => {
              // Success!
              handleInput(decodedText);
            },
            () => {} // error callback (silent)
          ).catch((err) => {
            console.warn('[Scanner] Camera start failed:', err);
            // Hide scanner frame box if camera fails
            const readerEl = document.getElementById('qr-reader');
            if (readerEl) {
              readerEl.innerHTML = `
                <div class="flex flex-col items-center justify-center h-full p-4 text-center text-xs text-gray-500">
                  <span>📷</span>
                  <p class="mt-1 font-semibold">Camera unavailable</p>
                  <p class="text-[9px] text-gray-600 mt-0.5">Please use the manual search below.</p>
                </div>
              `;
            }
          });
        } catch (err) {
          console.error('[Scanner] Initialization failed:', err);
        }
      }, 500);
    }

    // Manual Verify Click
    document.getElementById('btn-manual-verify').onclick = () => {
      const inputVal = document.getElementById('manual-booking-search').value.trim();
      if (!inputVal) {
        toast.error('Please enter a booking number.');
        return;
      }
      handleInput(inputVal);
    };
  },

  // ─── Compute Verification Verdict ───────────────────────────────────────────

  /** Compute a verification verdict for owner-scoped checks */
  async computeVerdict(searchText, ownerId) {
    // 1. Resolve booking ID/No.
    let bookingId = searchText;
    if (searchText.startsWith('turfmate://booking/')) {
      bookingId = searchText.replace('turfmate://booking/', '');
    }

    // 2. Fetch booking
    let booking = await bookingService.getBookingById(bookingId);

    // 3. Fallback: Search by bookingNo across owner's turfs
    if (!booking && ownerId) {
      const ownerTurfs = await turfService.getTurfsByOwner(ownerId);
      const promises = ownerTurfs.map(t => bookingService.getTurfBookings(t.id));
      const nestedBookings = await Promise.all(promises);
      const allBookings = nestedBookings.flat();
      
      booking = allBookings.find(b => 
        b.bookingNo?.toUpperCase() === bookingId.toUpperCase().trim() || 
        b.id === bookingId
      );
    }

    // 4. Fallback for admin: search all bookings
    if (!booking && !ownerId) {
      const allBookings = await bookingService.getAllBookings();
      booking = allBookings.find(b =>
        b.bookingNo?.toUpperCase() === bookingId.toUpperCase().trim() ||
        b.id === bookingId
      );
    }

    // NOT FOUND
    if (!booking) {
      return { verdict: VERDICT.FAKE, booking: null };
    }

    // WRONG VENUE (only for owner mode)
    if (ownerId && booking.ownerId !== ownerId) {
      return { verdict: VERDICT.WRONG_VENUE, booking };
    }

    // CANCELLED
    if (booking.status === BOOKING_STATUS.CANCELLED) {
      return { verdict: VERDICT.CANCELLED, booking };
    }

    // ALREADY CHECKED IN
    if (booking.status === BOOKING_STATUS.COMPLETED) {
      return { verdict: VERDICT.ALREADY_CHECKED_IN, booking };
    }

    // EXPIRED (date/time has passed)
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const timeNowStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const slots = booking.selectedSlots || [];
    const lastSlot = slots.length > 0 ? [...slots].sort().pop() : '23:00';
    // Add 1 hour buffer after the last slot ends
    const [lastH] = lastSlot.split(':').map(Number);
    const endTimeStr = `${String(lastH + 1).padStart(2, '0')}:00`;

    const isPastDate = booking.dateKey < todayStr;
    const isTodayPastSlot = booking.dateKey === todayStr && endTimeStr <= timeNowStr;

    if (isPastDate || isTodayPastSlot) {
      return { verdict: VERDICT.EXPIRED, booking };
    }

    // VALID
    return { verdict: VERDICT.VALID, booking };
  },

  // ─── Owner Verify Action ────────────────────────────────────────────────────

  /** Find the booking, compute verdict, and show animated result */
  async handleVerifyAction(searchText, ownerId, onCompletedCallback) {
    toast.show({ type: 'loading', message: 'Verifying booking details...' });

    try {
      const result = await this.computeVerdict(searchText, ownerId);
      toast.dismiss();
      showVerdictOverlay(result.verdict, result.booking, onCompletedCallback);
    } catch (err) {
      toast.error('Verification query failed.');
      console.error(err);
    }
  },

  // ─── Admin Verify Action (No Owner Restriction) ────────────────────────────

  /** Admin-level verification — works for any booking across all turfs */
  async verifyBookingForAdmin(searchText, onCompletedCallback) {
    toast.show({ type: 'loading', message: 'Verifying booking across all turfs...' });

    try {
      const result = await this.computeVerdict(searchText, null);
      toast.dismiss();
      showVerdictOverlay(result.verdict, result.booking, onCompletedCallback, { isAdminMode: true });
    } catch (err) {
      toast.error('Admin verification query failed.');
      console.error(err);
    }
  }
};

// ─── Phase 1: Animated Verdict Overlay ────────────────────────────────────────

const showVerdictOverlay = (verdict, booking, onCompletedCallback, { isAdminMode = false } = {}) => {
  const modalContainer = document.getElementById('modal-container');
  if (!modalContainer) return;

  modalContainer.classList.remove('pointer-events-none');

  const cfg = VERDICT_CONFIG[verdict];

  modalContainer.innerHTML = `
    <div class="fixed inset-0 bg-black/80 backdrop-blur-md z-[99] flex items-center justify-center" id="verdict-overlay">
      <div class="w-full max-w-[340px] mx-auto text-center space-y-6 px-6 ${cfg.animation}">
        <!-- Animated shield/icon -->
        <div class="relative mx-auto w-28 h-28 flex items-center justify-center">
          <!-- Outer glow ring -->
          <div class="absolute inset-0 rounded-full animate-ping opacity-30" style="background: ${cfg.bgGlow}; border: 2px solid ${cfg.borderColor};"></div>
          <!-- Inner circle -->
          <div class="relative w-24 h-24 rounded-full flex items-center justify-center shadow-2xl border-4" 
               style="background: ${cfg.bgGlow}; border-color: ${cfg.borderColor};">
            <i data-lucide="${cfg.icon}" class="w-12 h-12" style="color: ${cfg.color};"></i>
          </div>
        </div>

        <!-- Label -->
        <div>
          <h2 class="text-2xl font-extrabold text-white tracking-tight">${cfg.label}</h2>
          <p class="text-xs text-gray-400 font-medium mt-2 leading-relaxed px-4">${cfg.sublabel}</p>
        </div>

        ${booking ? `
          <!-- Mini booking summary -->
          <div class="p-4 rounded-2xl text-left text-xs space-y-2" style="background: ${cfg.bgGlow}; border: 1px solid ${cfg.borderColor};">
            <div class="flex justify-between">
              <span class="text-gray-400 font-semibold">Booking No</span>
              <span class="font-extrabold text-white">${booking.bookingNo || '—'}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400 font-semibold">Player</span>
              <span class="font-bold text-white">${booking.playerName || '—'}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400 font-semibold">Date & Time</span>
              <span class="font-bold text-white">${booking.dateKey || '—'} · ${(booking.selectedSlots || [])[0] || '—'}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400 font-semibold">Sport</span>
              <span class="font-bold text-white capitalize">${booking.sport || '—'}</span>
            </div>
            ${booking.transactionId ? `
              <div class="flex justify-between pt-1 border-t border-white/5">
                <span class="text-gray-400 font-semibold">Transaction ID</span>
                <span class="font-mono text-[10px] text-gray-300">${booking.transactionId}</span>
              </div>
            ` : `
              <div class="flex justify-between pt-1 border-t border-white/5">
                <span class="text-gray-400 font-semibold">Payment</span>
                <span class="text-amber-400 font-bold text-[10px]">No online payment recorded</span>
              </div>
            `}
          </div>
        ` : ''}

        <!-- Actions -->
        <div class="space-y-3 pt-2">
          ${verdict === VERDICT.VALID ? `
            <button class="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-extrabold rounded-xl btn-press shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2" id="btn-verdict-action">
              <i data-lucide="check-circle" class="w-5 h-5"></i> 
              ${booking && booking.pricing && booking.pricing.balanceDue > 0 && booking.paymentStatus !== PAYMENT_STATUS.PAID 
                ? `Collect Cash ₹${booking.pricing.balanceDue} & Check In` 
                : 'Confirm Check-In'}
            </button>
          ` : ''}
          <button class="w-full py-3 text-gray-400 hover:text-white text-xs font-bold rounded-xl btn-press transition-colors" id="btn-verdict-dismiss">
            ${verdict === VERDICT.VALID ? 'Cancel' : 'Dismiss'}
          </button>
        </div>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();

  const closeOverlay = () => {
    modalContainer.innerHTML = '';
    modalContainer.classList.add('pointer-events-none');
  };

  document.getElementById('btn-verdict-dismiss').onclick = closeOverlay;

  // Check-in action (only for VALID verdict)
  const actionBtn = document.getElementById('btn-verdict-action');
  if (actionBtn && booking) {
    actionBtn.onclick = async () => {
      closeOverlay();
      toast.show({ type: 'loading', message: 'Updating check-in status...' });
      try {
        const isPaid = booking.paymentStatus === PAYMENT_STATUS.PAID;
        const pricing = booking.pricing || {};

        // Mark check-in
        await bookingService.markAsCompleted(booking.id);

        // Record payment confirmation for cash bookings
        if (!isPaid) {
          await dbUpdate(`bookings/${booking.id}`, {
            paymentStatus: PAYMENT_STATUS.PAID,
            paidAmount: pricing.total, // Full amount collected
            paymentMethod: 'cash'
          });
        }

        toast.success('Check-in confirmed successfully! 🎉');
        if (onCompletedCallback) onCompletedCallback();
      } catch (e) {
        toast.error('Check-in failed.');
        console.error(e);
      }
    };
  }
};

export default scannerService;
