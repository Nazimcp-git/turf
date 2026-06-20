// ─── Payment Service ──────────────────────────────────────────────────────────
import { dbUpdate, dbMultiUpdate, serverTimestamp } from '../config/firebase.js';
import { PAYMENT_STATUS, BOOKING_STATUS, SLOT_STATUS } from '../config/constants.js';

export const PAYMENT_CONFIG = {
  useSandboxMock: true, // Set to false to connect to your production backend
  razorpayKeyId: 'rzp_test_YOUR_KEY_HERE', // Replace with your real Razorpay Live/Test Key ID
  backendOrderUrl: '/api/payment/create-order', // Backend endpoint to create order with route split
  backendVerifyUrl: '/api/payment/verify-signature' // Backend endpoint to cryptographically verify signatures
};

export const paymentService = {
  /** Load Razorpay script dynamically if not present */
  async loadScript() {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  },

  /** Initialize Razorpay payment. Uses mock simulation if sandbox is enabled. */
  async initRazorpay(booking, ownerProfile = {}, { onSuccess, onFailure }) {
    if (PAYMENT_CONFIG.useSandboxMock) {
      console.log('[PaymentService] Sandbox mode enabled. Launching simulated checkout.');
      this._simulateCheckout(booking, ownerProfile, onSuccess, onFailure);
      return;
    }

    const isLoaded = await this.loadScript();
    if (!isLoaded) {
      onFailure(new Error('Failed to load Razorpay SDK. Please check your internet connection.'));
      return;
    }

    try {
      // 1. Call backend to create Order ID with Razorpay Route split transfer payload
      const response = await fetch(PAYMENT_CONFIG.backendOrderUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: booking.id,
          bookingNo: booking.bookingNo,
          amount: Math.round(Number(booking.pricing.advanceDue) * 100), // in paise
          platformFee: Math.round(Number(booking.pricing.platformFee) * 100),
          ownerAdvance: Math.round(Number(booking.pricing.ownerAdvance) * 100),
          ownerAccountId: ownerProfile.razorpayAccountId || 'acc_mock_owner_id'
        })
      });

      if (!response.ok) {
        throw new Error(`Backend order creation failed: ${response.statusText}`);
      }

      const orderData = await response.json();
      if (!orderData.orderId) {
        throw new Error('Backend failed to return a valid Razorpay Order ID.');
      }

      // 2. Open Razorpay checkout with Order ID
      const options = {
        key: PAYMENT_CONFIG.razorpayKeyId,
        amount: Math.round(Number(booking.pricing.advanceDue) * 100),
        currency: 'INR',
        name: 'TurfMate',
        description: `Advance Split Payout - ${booking.bookingNo}`,
        order_id: orderData.orderId,
        image: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=100&auto=format&fit=crop&q=60',
        prefill: {
          name: booking.playerName || '',
          email: booking.playerEmail || '',
          contact: booking.playerPhone || '',
        },
        theme: {
          color: '#00C47D', // TurfMate brand green
        },
        handler: async function (response) {
          // 3. Cryptographically verify payment signature on backend
          try {
            const verifyRes = await fetch(PAYMENT_CONFIG.backendVerifyUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature
              })
            });

            if (!verifyRes.ok) {
              throw new Error('Signature verification failed.');
            }

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              onSuccess({
                transactionId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                orderId: response.razorpay_order_id
              });
            } else {
              throw new Error('Invalid payment signature.');
            }
          } catch (verifyErr) {
            onFailure(new Error(`Signature verification failed: ${verifyErr.message}`));
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        onFailure(resp.error);
      });
      rzp.open();
    } catch (err) {
      console.error('Razorpay production initialization failed:', err);
      onFailure(err);
    }
  },

  async confirmPayment(booking, transactionId, method = 'upi') {
    const bookingId = booking.id;
    const updates = {};
    updates[`bookings/${bookingId}/paymentStatus`] = PAYMENT_STATUS.PAID;
    updates[`bookings/${bookingId}/status`] = BOOKING_STATUS.CONFIRMED;
    updates[`bookings/${bookingId}/paymentMethod`] = method;
    updates[`bookings/${bookingId}/transactionId`] = transactionId;
    updates[`bookings/${bookingId}/paidAmount`] = booking.pricing.advanceDue;
    updates[`bookings/${bookingId}/updatedAt`] = serverTimestamp();

    // Mark slots as BOOKED
    const { turfId, dateKey, sport, courtIndex, selectedSlots } = booking;
    selectedSlots.forEach(slotKey => {
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/status`] = SLOT_STATUS.BOOKED;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/bookedBy`] = booking.userId;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/bookingId`] = bookingId;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/lockedBy`] = null;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/lockExpires`] = null;
    });

    return dbMultiUpdate(updates);
  },

  /** Submit UTR for Owner P2P UPI Advance verification */
  async submitUpiAdvancePayment(booking, razorpayTxnId, utr) {
    const bookingId = booking.id;
    const updates = {};
    updates[`bookings/${bookingId}/status`] = BOOKING_STATUS.PENDING_APPROVAL;
    updates[`bookings/${bookingId}/paymentStatus`] = 'pending_approval';
    updates[`bookings/${bookingId}/paymentMethod`] = 'upi_advance';
    updates[`bookings/${bookingId}/transactionId`] = razorpayTxnId;
    updates[`bookings/${bookingId}/utr`] = utr;
    updates[`bookings/${bookingId}/paidAmount`] = booking.pricing.advanceDue;
    updates[`bookings/${bookingId}/updatedAt`] = serverTimestamp();

    // Mark slots as BOOKED to block them during verification
    const { turfId, dateKey, sport, courtIndex, selectedSlots } = booking;
    selectedSlots.forEach(slotKey => {
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/status`] = SLOT_STATUS.BOOKED;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/bookedBy`] = booking.userId;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/bookingId`] = bookingId;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/lockedBy`] = null;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/lockExpires`] = null;
    });

    return dbMultiUpdate(updates);
  },

  /** Mark booking as Pay-at-Venue */
  async markPayAtVenue(booking) {
    const bookingId = booking.id;
    const updates = {};
    updates[`bookings/${bookingId}/paymentStatus`] = PAYMENT_STATUS.PENDING;
    updates[`bookings/${bookingId}/status`] = BOOKING_STATUS.CONFIRMED;
    updates[`bookings/${bookingId}/paymentMethod`] = 'cash';
    updates[`bookings/${bookingId}/updatedAt`] = serverTimestamp();

    // Mark slots as BOOKED
    const { turfId, dateKey, sport, courtIndex, selectedSlots } = booking;
    selectedSlots.forEach(slotKey => {
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/status`] = SLOT_STATUS.BOOKED;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/bookedBy`] = booking.userId;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/bookingId`] = bookingId;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/lockedBy`] = null;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/lockExpires`] = null;
    });

    return dbMultiUpdate(updates);
  },

  /** Process mock refund */
  async processRefund(bookingId) {
    return dbUpdate(`bookings/${bookingId}`, {
      paymentStatus: PAYMENT_STATUS.REFUNDED,
      updatedAt: serverTimestamp()
    });
  },

  // ─── Private Helpers ────────────────────────────────────────────────────────

  _simulateCheckout(booking, ownerProfile = {}, onSuccess, onFailure) {
    // Renders a high-fidelity interactive mock bottom sheet modal for checkout
    const container = document.getElementById('modal-container');
    if (!container) return;

    container.classList.remove('pointer-events-none');
    
    const rpAccountId = ownerProfile.razorpayAccountId || 'acc_mock_owner_id';

    const modalHtml = `
      <div class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[99] flex items-end justify-center" id="mock-payment-overlay">
        <div class="w-full max-w-[480px] bg-white dark:bg-navy-light rounded-t-modal p-6 space-y-5 shadow-2xl animate-slide-up">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="text-xl">💳</span>
              <h3 class="text-base font-extrabold text-gray-900 dark:text-white">Simulated Payment</h3>
            </div>
            <button class="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10" id="close-mock-pay">
              <i data-lucide="x" class="w-5 h-5 text-gray-400"></i>
            </button>
          </div>

          <div class="bg-gray-50 dark:bg-navy/50 p-4 rounded-2xl border border-gray-100 dark:border-white/5 space-y-3">
            <div class="flex justify-between text-xs">
              <span class="text-gray-500">Booking No</span>
              <span class="font-bold text-gray-950 dark:text-white">${booking.bookingNo}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-gray-500">Sport</span>
              <span class="font-bold text-gray-950 dark:text-white capitalize">${booking.sport}</span>
            </div>
            <div class="flex justify-between items-baseline pt-2 border-t border-gray-200/50 dark:border-white/5">
              <span class="text-sm font-bold text-gray-950 dark:text-white">Amount Due</span>
              <span class="text-xl font-extrabold text-turf-500">₹${booking.pricing.advanceDue}</span>
            </div>
          </div>

          <!-- Razorpay Route Split visualizer -->
          <div class="p-4 rounded-2xl bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/15 space-y-2 text-[11px] font-semibold text-gray-500 dark:text-gray-400 animate-fade-in">
            <div class="flex items-center gap-1.5 text-blue-500 font-bold uppercase tracking-wider text-[9px] mb-1">
              <i data-lucide="split" class="w-3.5 h-3.5"></i> Razorpay Route Split Details
            </div>
            <div class="flex justify-between items-center">
              <span>Admin Account (Platform Fee):</span>
              <span class="font-bold text-gray-900 dark:text-white">₹${booking.pricing.platformFee}</span>
            </div>
            <div class="flex justify-between items-center">
              <span>Linked Owner Account (${rpAccountId}):</span>
              <span class="font-bold text-emerald-500">₹${booking.pricing.ownerAdvance}</span>
            </div>
          </div>

          <div class="space-y-3">
            <button class="w-full py-3.5 bg-turf-500 hover:bg-turf-600 text-white text-sm font-bold rounded-xl btn-press shadow-lg shadow-turf-500/20" id="btn-pay-success">
              Simulate Success Payment
            </button>
            <button class="w-full py-3.5 bg-red-500 hover:bg-red-600 text-white text-sm font-bold rounded-xl btn-press" id="btn-pay-fail">
              Simulate Failed Payment
            </button>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = modalHtml;
    
    // Refresh icons
    if (window.lucide) window.lucide.createIcons();

    const cleanup = () => {
      container.innerHTML = '';
      container.classList.add('pointer-events-none');
    };

    document.getElementById('close-mock-pay').onclick = () => {
      cleanup();
      onFailure(new Error('Payment cancelled by user.'));
    };

    document.getElementById('btn-pay-success').onclick = () => {
      cleanup();
      const mockTxn = 'pay_' + Math.random().toString(36).substring(2, 12).toUpperCase();
      onSuccess({
        transactionId: mockTxn,
        signature: 'mock_sig_' + Math.random().toString(36).substring(2, 8),
        orderId: 'order_' + Math.random().toString(36).substring(2, 8),
      });
    };

    document.getElementById('btn-pay-fail').onclick = () => {
      cleanup();
      onFailure(new Error('Simulated transaction failure.'));
    };
  }
};

export default paymentService;
