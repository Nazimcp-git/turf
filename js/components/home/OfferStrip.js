// ─── Offer & Coupon Strip ─────────────────────────────────────────────────────
import { toast } from '../ui/Toast.js';

export const OfferStrip = {
  render(offers) {
    // Default fallback offers if none provided
    const displayOffers = (offers && offers.length) ? offers : [
      { id: '1', code: 'TURF50', title: 'Get ₹50 Off First Booking', desc: 'Valid on all sports booking above ₹500', color: 'from-emerald-500 to-teal-600' },
      { id: '2', code: 'MONSOON', title: 'Flat 15% Off Rain Sessions', desc: 'Play in the rain and save 15% automatically', color: 'from-blue-500 to-indigo-600' },
      { id: '3', code: 'NIGHTOWL', title: 'Flat ₹100 Off Night Slots', desc: 'Valid on slots starting after 10:00 PM', color: 'from-purple-600 to-navy-light' }
    ];

    return `
      <div class="px-4">
        <h3 class="text-base font-extrabold text-gray-900 dark:text-white mb-3">Special Offers</h3>
        <div class="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
          ${displayOffers.map(offer => `
            <div class="min-w-[280px] w-[280px] p-4 rounded-2xl bg-gradient-to-br ${offer.color} text-white shadow-sm flex flex-col justify-between h-[120px] relative overflow-hidden" data-coupon-card="${offer.code}">
              <!-- Background patterns -->
              <div class="absolute -right-6 -bottom-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none"></div>
              <div class="absolute -left-6 -top-6 w-20 h-20 bg-black/10 rounded-full blur-lg pointer-events-none"></div>
              
              <div>
                <h4 class="text-xs font-extrabold uppercase tracking-wide opacity-90">${offer.title}</h4>
                <p class="text-[10px] opacity-75 mt-1 line-clamp-2 leading-relaxed">${offer.desc}</p>
              </div>
              <div class="flex items-center justify-between mt-3 pt-2 border-t border-white/10">
                <span class="text-xs font-mono font-bold bg-white/20 px-2.5 py-1 rounded-lg border border-white/20">${offer.code}</span>
                <button class="text-[10px] font-extrabold bg-white text-gray-950 px-3 py-1.5 rounded-xl btn-press" data-copy-code="${offer.code}">Copy</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  attachEvents(container) {
    if (!container) return;
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-copy-code]');
      if (btn) {
        const code = btn.getAttribute('data-copy-code');
        navigator.clipboard.writeText(code).then(() => {
          toast.success(`Coupon code "${code}" copied to clipboard!`);
        }).catch(() => {
          toast.error('Failed to copy coupon code.');
        });
      }
    });
  }
};

export default OfferStrip;
