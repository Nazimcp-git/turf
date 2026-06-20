// ─── Customer Payment Page ───────────────────────────────────────────────────
import { paymentService, PAYMENT_CONFIG } from '../../services/paymentService.js';
import { bookingService } from '../../services/bookingService.js';
import { notificationService } from '../../services/notificationService.js';
import { userService } from '../../services/userService.js';
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';

export const PaymentPage = {
  async render(container, params) {
    const bookingId = params.bookingId;
    let loading = true;
    let booking = null;
    let ownerProfile = null;
    let selectedMethod = 'upi'; // 'upi' | 'card'

    const loadBooking = async () => {
      loading = true;
      renderHtml();
      try {
        booking = await bookingService.getBookingById(bookingId);
        if (!booking) {
          toast.error('Booking not found.');
          window.location.hash = '#/home';
          return;
        }
        ownerProfile = await userService.getUserProfile(booking.ownerId) || {};
      } catch (err) {
        toast.error('Failed to load order.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const processPayment = async () => {
      loading = true;
      renderHtml();

      // Online payment via Razorpay for combined advance + platform fee
      paymentService.initRazorpay(booking, ownerProfile, {
        onSuccess: async (result) => {
          try {
            await paymentService.confirmPayment(booking, result.transactionId, selectedMethod);
            
            // Award loyalty points based on the platform fee portion
            const pointsEarned = Math.round(Number(booking.pricing.platformFee) * 0.1);
            if (pointsEarned > 0) {
              await userService.addLoyaltyPoints(booking.userId, pointsEarned);
            }
            
            await completeBookingFlow(selectedMethod, result.transactionId);
          } catch (err) {
            toast.error('Payment verified but database update failed. Contact support.');
            loading = false;
            renderHtml();
          }
        },
        onFailure: (err) => {
          toast.error(err.message || 'Payment transaction failed.');
          loading = false;
          renderHtml();
        }
      });
    };

    const completeBookingFlow = async (method, txnId) => {
      // Send notification
      try {
        await notificationService.sendNotification(booking.userId, {
          title: 'Booking Confirmed! ⚽',
          message: `Your booking for ${booking.turfName} on ${booking.dateKey} is confirmed. Ref No: ${booking.bookingNo}`,
          type: 'booking_confirm',
          redirectUrl: `#/booking/${bookingId}/detail`
        });
      } catch (e) {
        console.warn('Failed to send confirmation notification:', e);
      }

      toast.success('Booking Confirmed successfully!');
      window.location.hash = `#/booking-success/${bookingId}`;
    };

    const renderHtml = () => {
      if (loading && !booking) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Fetching order summary...' });
        return;
      }

      // Check if owner has configured Razorpay Account ID in production mode
      const isMissingOwnerAccountId = !PAYMENT_CONFIG.useSandboxMock && 
        (!ownerProfile || !ownerProfile.razorpayAccountId || 
         ownerProfile.razorpayAccountId === 'acc_xxxxxx' || 
         ownerProfile.razorpayAccountId === 'acc_mock_owner_id');

      container.innerHTML = `
        <div class="space-y-6 pb-24 text-gray-900 dark:text-white max-w-sm mx-auto animate-fade-in">
          <!-- Header -->
          <div class="px-4 pt-3 flex items-center justify-between border-b border-gray-100 dark:border-white/5 pb-3">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.history.back()">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h2 class="text-sm font-extrabold">Complete Payment</h2>
            <div class="w-10"></div>
          </div>

          <!-- Price summary card -->
          <div class="px-4">
            <div class="bg-gray-50 dark:bg-navy-light/45 border border-gray-100 dark:border-white/5 p-5 rounded-3xl text-center space-y-2">
              <span class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Amount to Pay Now</span>
              <h1 class="text-3xl font-extrabold text-turf-500">₹${booking.pricing.advanceDue}</h1>
              <p class="text-[10px] text-gray-400 font-semibold px-4">Includes platform fee (₹${booking.pricing.platformFee}) and venue booking advance (₹${booking.pricing.ownerAdvance})</p>
            </div>
          </div>

          <!-- Warning banner if account not linked in production -->
          ${isMissingOwnerAccountId ? `
            <div class="px-4 animate-bounce-in">
              <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/15 text-xs text-amber-500 font-bold space-y-1">
                <div class="flex items-center gap-1.5">
                  <i data-lucide="alert-triangle" class="w-4 h-4 text-amber-500 animate-pulse-soft"></i>
                  <span>Online Booking Temporarily Blocked</span>
                </div>
                <p class="text-[10px] text-gray-500 dark:text-gray-400 font-medium leading-relaxed mt-1">
                  The venue owner has not completed their automated payout split registration yet. Live payments are restricted to protect payouts. Please contact the turf directly to book.
                </p>
              </div>
            </div>
          ` : ''}

          <!-- Select payment method -->
          <div class="px-4 space-y-3">
            <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wide">Select Payment Method</h3>
            
            <div class="grid gap-3">
              <!-- UPI option -->
              <button class="flex items-center justify-between p-4 bg-white dark:bg-navy-light/30 border rounded-2xl btn-press text-left transition-all
                ${selectedMethod === 'upi' ? 'border-turf-500 bg-turf-500/5' : 'border-gray-100 dark:border-white/5'}" data-pay-method="upi" ${isMissingOwnerAccountId ? 'disabled' : ''}>
                <div class="flex items-center gap-3">
                  <span class="text-lg">📱</span>
                  <div>
                    <h4 class="text-xs font-bold">UPI (GPay / PhonePe)</h4>
                    <p class="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">Pay instantly via any UPI app</p>
                  </div>
                </div>
                <div class="w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedMethod === 'upi' ? 'border-turf-500 bg-turf-500' : 'border-white/20'}">
                  ${selectedMethod === 'upi' ? '<div class="w-2.5 h-2.5 rounded-full bg-navy"></div>' : ''}
                </div>
              </button>

              <!-- Card option -->
              <button class="flex items-center justify-between p-4 bg-white dark:bg-navy-light/30 border rounded-2xl btn-press text-left transition-all
                ${selectedMethod === 'card' ? 'border-turf-500 bg-turf-500/5' : 'border-gray-100 dark:border-white/5'}" data-pay-method="card" ${isMissingOwnerAccountId ? 'disabled' : ''}>
                <div class="flex items-center gap-3">
                  <span class="text-lg">💳</span>
                  <div>
                    <h4 class="text-xs font-bold">Credit / Debit Card</h4>
                    <p class="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">Visa, Mastercard, RuPay, Maestro</p>
                  </div>
                </div>
                <div class="w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedMethod === 'card' ? 'border-turf-500 bg-turf-500' : 'border-white/20'}">
                  ${selectedMethod === 'card' ? '<div class="w-2.5 h-2.5 rounded-full bg-navy"></div>' : ''}
                </div>
              </button>
            </div>
          </div>

          <!-- Sticky payment action -->
          <div class="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-navy border-t border-gray-100 dark:border-white/5 z-40 max-w-[480px] mx-auto shadow-xl">
            <button class="w-full py-4 text-navy font-extrabold rounded-xl text-xs tracking-wider shadow-lg btn-press flex items-center justify-center gap-2
              ${isMissingOwnerAccountId ? 'bg-gray-200 dark:bg-navy-light cursor-not-allowed text-gray-400 opacity-60' : 'bg-turf-500 hover:bg-turf-600 shadow-turf-500/15'}" 
              id="btn-pay-now" 
              ${loading || isMissingOwnerAccountId ? 'disabled' : ''}>
              ${loading ? '<span class="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></span> Processing Transaction...' : isMissingOwnerAccountId ? 'Checkout Disabled' : `Pay Online ₹${booking.pricing.advanceDue}`}
            </button>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      // Select payment option clicks
      container.querySelectorAll('[data-pay-method]').forEach(btn => {
        btn.onclick = () => {
          selectedMethod = btn.getAttribute('data-pay-method');
          renderHtml();
        };
      });

      // Submit pay trigger
      const payBtn = document.getElementById('btn-pay-now');
      if (payBtn) {
        payBtn.onclick = processPayment;
      }
    };

    loadBooking();

    return () => {};
  }
};

export default PaymentPage.render;
