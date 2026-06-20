// ─── Customer Loyalty Page ───────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { store } from '../../store/store.js';
import { LOYALTY_TIERS } from '../../config/constants.js';

export const LoyaltyPage = {
  async render(container) {
    const profile = store.get('userProfile');

    if (!profile) {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
          <span class="text-6xl">💎</span>
          <h2 class="text-lg font-bold">Log In to View Loyalty Program</h2>
          <button onclick="window.location.hash='#/auth'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press">Sign In</button>
        </div>
      `;
      return;
    }

    const points = profile.loyaltyPoints || 0;
    
    // Determine current tier
    let tierKey = 'bronze';
    if (points >= LOYALTY_TIERS.platinum.threshold) tierKey = 'platinum';
    else if (points >= LOYALTY_TIERS.gold.threshold) tierKey = 'gold';
    else if (points >= LOYALTY_TIERS.silver.threshold) tierKey = 'silver';

    const currentTier = LOYALTY_TIERS[tierKey];

    const renderHtml = () => {
      container.innerHTML = `
        <div class="space-y-6 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <h1 class="text-base font-extrabold">Loyalty Program</h1>
          </div>

          <!-- Loyalty Card details -->
          <div class="px-4">
            <div class="rounded-3xl p-6 bg-gradient-to-br from-navy-light to-navy border border-white/5 shadow-xl text-white space-y-6 relative overflow-hidden">
              <div class="absolute -right-8 -bottom-8 w-32 h-32 bg-turf-500/10 rounded-full blur-2xl"></div>
              
              <div class="flex justify-between items-start">
                <div class="flex flex-col">
                  <span class="text-[10px] text-gray-400 font-bold uppercase tracking-wider">MEMBER CARD</span>
                  <span class="text-lg font-extrabold text-turf-500 mt-0.5">${currentTier.label} Member</span>
                </div>
                <span class="text-3xl">${currentTier.emoji}</span>
              </div>

              <div class="flex justify-between items-baseline pt-4">
                <div class="flex flex-col">
                  <span class="text-[9px] text-gray-500 font-bold uppercase">Balance Points</span>
                  <span class="text-3xl font-mono font-extrabold text-white mt-0.5">${points}</span>
                </div>
                <div class="text-[10px] font-bold text-gray-400">
                  ₹${Math.round(points * 0.1)} Cashback Value
                </div>
              </div>
            </div>
          </div>

          <!-- Tier Progress meter details -->
          <div class="px-4">
            <div class="bg-white dark:bg-navy-light/20 border border-gray-100 dark:border-white/5 p-5 rounded-3xl space-y-4 shadow-sm">
              <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wide">Club Tier Progression</h3>
              
              <div class="space-y-2">
                <div class="flex justify-between items-center text-xs font-bold">
                  <span>Bronze</span>
                  <span>Silver</span>
                  <span>Gold</span>
                  <span>Platinum</span>
                </div>
                <!-- Continuous line meter -->
                <div class="relative w-full h-2.5 bg-gray-100 dark:bg-navy rounded-full overflow-hidden border border-gray-100 dark:border-white/5">
                  <div class="h-full bg-gradient-to-r from-emerald-500 to-turf-500 rounded-full" style="width: ${getProgressPercentage(points)}%"></div>
                </div>
              </div>
              
              ${renderNextTierTips(points, tierKey)}
            </div>
          </div>

          <!-- Perks Details Accordion -->
          <div class="px-4 space-y-3">
            <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider">Perks & Benefits</h3>
            
            <div class="grid gap-3">
              ${Object.entries(LOYALTY_TIERS).map(([key, t]) => {
                const isActive = key === tierKey;
                return `
                  <div class="p-4 rounded-2xl border transition-all flex items-center justify-between
                    ${isActive 
                      ? 'border-turf-500 bg-turf-500/5 dark:bg-turf-500/10' 
                      : 'border-gray-100 dark:border-white/5 bg-white dark:bg-navy-light/25 opacity-75'}">
                    <div class="flex items-center gap-3">
                      <span class="text-2xl">${t.emoji}</span>
                      <div>
                        <h4 class="text-xs font-bold">${t.label} Tier</h4>
                        <p class="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">Threshold: ${t.threshold} points</p>
                      </div>
                    </div>
                    <div class="text-right">
                      <span class="text-[10px] font-bold text-turf-500">${getTierPerks(key)}</span>
                      ${isActive ? `<span class="text-[8px] bg-turf-500 text-navy font-bold px-2 py-0.5 rounded-full block mt-1 uppercase text-center">Active</span>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
    };

    const getProgressPercentage = (pts) => {
      const maxLimit = LOYALTY_TIERS.platinum.threshold; // 5000
      return Math.min(100, Math.round((pts / maxLimit) * 100));
    };

    const renderNextTierTips = (pts, currentKey) => {
      const tiers = ['bronze', 'silver', 'gold', 'platinum'];
      const idx = tiers.indexOf(currentKey);
      if (idx === tiers.length - 1) {
        return `<p class="text-[10px] text-emerald-500 font-bold text-center">🏆 You are on the highest Platinum tier! Enjoy maximum perks.</p>`;
      }
      
      const nextKey = tiers[idx + 1];
      const nextTier = LOYALTY_TIERS[nextKey];
      const diff = nextTier.threshold - pts;

      return `
        <p class="text-[10px] text-gray-500 dark:text-gray-400 font-semibold leading-relaxed">
          Book matches and play to earn more points. You only need <b>${diff} more points</b> to upgrade to the <b>${nextTier.label} Club</b> and unlock bigger cashback benefits!
        </p>
      `;
    };

    const getTierPerks = (key) => {
      if (key === 'bronze') return '1x Points';
      if (key === 'silver') return '1.2x Points + 5% Coupon';
      if (key === 'gold') return '1.5x Points + 10% Coupon';
      return '2x Points + 15% Coupon';
    };

    renderHtml();

    return () => {};
  }
};

export default LoyaltyPage.render;
