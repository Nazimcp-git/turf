// ─── Booking Summary Card ─────────────────────────────────────────────────────

export const BookingSummary = {
  render(pricing = {}) {
    const { 
      baseAmount = 0, 
      discount = 0, 
      loyaltyDiscount = 0, 
      taxPercent = 18, 
      platformFee = 0, 
      ownerAdvance = 0, 
      balanceAmount = 0 
    } = pricing;
    const subtotal = baseAmount - discount - loyaltyDiscount;
    const tax = Math.round(subtotal * taxPercent / 100);
    const total = subtotal + tax + platformFee;
    const advance = pricing.advanceAmount || total;

    const line = (label, amount, highlight = false, negative = false) => `
      <div class="flex justify-between items-center py-1.5">
        <span class="text-sm ${highlight ? 'font-bold text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}">${label}</span>
        <span class="text-sm font-semibold ${negative ? 'text-emerald-500' : highlight ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}">${negative ? '- ' : ''}₹${Math.abs(amount)}</span>
      </div>
    `;

    return `
      <div class="bg-gray-50 dark:bg-navy-light/50 rounded-2xl p-5 border border-gray-100 dark:border-white/5">
        <h4 class="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
          <i data-lucide="receipt" class="w-4 h-4 text-turf-500"></i> Order Summary
        </h4>
        <div class="space-y-0.5">
          ${line('Base Amount', baseAmount)}
          ${discount > 0 ? line('Promo Discount', discount, false, true) : ''}
          ${loyaltyDiscount > 0 ? line('Loyalty Points', loyaltyDiscount, false, true) : ''}
          ${tax > 0 ? line(`GST (${taxPercent}%)`, tax) : ''}
          ${platformFee > 0 ? line('Platform Fee', platformFee) : ''}
        </div>
        <div class="border-t border-dashed border-gray-200 dark:border-white/10 mt-3 pt-3">
          ${line('Total', total, true)}
          ${ownerAdvance > 0 ? `
          <div class="mt-2 px-3.5 py-3 bg-navy/20 dark:bg-navy/40 border border-gray-100 dark:border-white/5 rounded-xl space-y-2 text-xs">
            <div class="flex justify-between items-center text-[10px] uppercase font-bold text-gray-400">Payment Breakdown</div>
            <div class="flex justify-between items-center py-0.5">
              <span class="text-gray-500 dark:text-gray-400 flex items-center gap-1.5"><i data-lucide="smartphone" class="w-3.5 h-3.5 text-blue-400"></i> Platform Fee (Online):</span>
              <span class="font-bold text-gray-900 dark:text-white">₹${platformFee}</span>
            </div>
            <div class="flex justify-between items-center py-0.5">
              <span class="text-gray-500 dark:text-gray-400 flex items-center gap-1.5"><i data-lucide="qr-code" class="w-3.5 h-3.5 text-turf-500"></i> Owner Advance (UPI):</span>
              <span class="font-bold text-turf-500">₹${ownerAdvance}</span>
            </div>
            <div class="flex justify-between items-center py-0.5">
              <span class="text-gray-500 dark:text-gray-400 flex items-center gap-1.5"><i data-lucide="map-pin" class="w-3.5 h-3.5 text-orange-400"></i> Due at Venue (Cash):</span>
              <span class="font-bold text-gray-900 dark:text-white">₹${balanceAmount}</span>
            </div>
          </div>
          ` : `
          ${advance < total ? `
          <div class="mt-2 px-3 py-2 bg-turf-500/10 rounded-xl">
            ${line('Pay Now (Advance)', advance, true)}
            ${line('Pay at Venue', total - advance)}
          </div>` : ''}
          `}
        </div>
      </div>
    `;
  }
};

export default BookingSummary;
