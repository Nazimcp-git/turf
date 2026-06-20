// ─── Owner Pricing Manager Page ──────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';
import { turfService } from '../../services/turfService.js';
import { store } from '../../store/store.js';
import { SPORTS } from '../../config/constants.js';

export const OwnerPricingPage = {
  async render(container, params) {
    const turfId = params.id;
    let loading = true;
    let turf = null;
    let selectedSports = {};

    const loadTurfData = async () => {
      loading = true;
      renderHtml();
      try {
        const t = await turfService.getTurfById(turfId);
        if (t) {
          turf = t;
          selectedSports = t.sportsConfig || {};
          // Ensure pricingRules and its toggles/arrays are fully initialized
          for (const sportData of Object.values(selectedSports)) {
            for (const ground of (sportData.grounds || [])) {
              if (!ground.pricingRules) {
                ground.pricingRules = {};
              }
              const pr = ground.pricingRules;
              if (pr.weekendEnabled === undefined) pr.weekendEnabled = (pr.weekendPremium && pr.weekendPremium !== '') ? true : false;
              if (pr.weekendPremium === undefined) pr.weekendPremium = 100;
              
              if (pr.peakEnabled === undefined) pr.peakEnabled = (pr.peakPremium && pr.peakPremium !== '') ? true : false;
              if (pr.peakPremium === undefined) pr.peakPremium = 150;
              if (pr.peakStart === undefined) pr.peakStart = '16:00';
              if (pr.peakEnd === undefined) pr.peakEnd = '22:00';
              
              if (pr.offPeakEnabled === undefined) pr.offPeakEnabled = false;
              if (pr.offPeakDiscount === undefined) pr.offPeakDiscount = 100;
              if (pr.offPeakStart === undefined) pr.offPeakStart = '11:00';
              if (pr.offPeakEnd === undefined) pr.offPeakEnd = '15:00';
              
              if (pr.monsoonEnabled === undefined) pr.monsoonEnabled = false;
              if (pr.monsoonType === undefined) pr.monsoonType = 'discount';
              if (pr.monsoonValue === undefined) pr.monsoonValue = 15;
              
              if (!pr.customTimePricing) pr.customTimePricing = [];
            }
          }
        }
      } catch (err) {
        toast.error('Failed to load turf pricing config.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const handleSave = async () => {
      loading = true;
      renderHtml();
      try {
        const finalSportsConfig = {};
        for (const [sportKey, sportData] of Object.entries(selectedSports)) {
          const grounds = sportData.grounds || [];
          const prices = grounds.map(g => Number(g.pricePerHour || 0)).filter(p => p > 0);
          const lowestPrice = prices.length > 0 ? Math.min(...prices) : 800;
          
          finalSportsConfig[sportKey] = {
            ...sportData,
            pricePerHour: lowestPrice,
            grounds: grounds.map(g => ({
              ...g,
              pricePerHour: Number(g.pricePerHour) || 800,
              pricingRules: {
                weekendEnabled: !!g.pricingRules?.weekendEnabled,
                weekendPremium: g.pricingRules?.weekendPremium !== '' && g.pricingRules?.weekendPremium != null ? Number(g.pricingRules.weekendPremium) : 100,

                peakEnabled: !!g.pricingRules?.peakEnabled,
                peakPremium: g.pricingRules?.peakPremium !== '' && g.pricingRules?.peakPremium != null ? Number(g.pricingRules.peakPremium) : 150,
                peakStart: g.pricingRules?.peakStart || '16:00',
                peakEnd: g.pricingRules?.peakEnd || '22:00',

                offPeakEnabled: !!g.pricingRules?.offPeakEnabled,
                offPeakDiscount: g.pricingRules?.offPeakDiscount !== '' && g.pricingRules?.offPeakDiscount != null ? Number(g.pricingRules.offPeakDiscount) : 100,
                offPeakStart: g.pricingRules?.offPeakStart || '11:00',
                offPeakEnd: g.pricingRules?.offPeakEnd || '15:00',

                monsoonEnabled: !!g.pricingRules?.monsoonEnabled,
                monsoonType: g.pricingRules?.monsoonType || 'discount',
                monsoonValue: g.pricingRules?.monsoonValue !== '' && g.pricingRules?.monsoonValue != null ? Number(g.pricingRules.monsoonValue) : 15,

                customTimePricing: (g.pricingRules?.customTimePricing || []).map(r => ({
                  start: r.start || '08:00',
                  end: r.end || '10:00',
                  price: r.price !== '' && r.price != null ? Number(r.price) : 800
                }))
              }
            }))
          };
        }

        await turfService.updateTurf(turfId, { sportsConfig: finalSportsConfig });
        toast.success('Pricing rules updated successfully!');
        window.history.back();
      } catch (err) {
        toast.error('Failed to save pricing configuration.');
        console.error(err);
        loading = false;
        renderHtml();
      }
    };

    const renderHtml = () => {
      if (loading && !turf) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading pricing editor...' });
        return;
      }

      const activeSports = Object.entries(selectedSports);

      container.innerHTML = `
        <div class="space-y-5 pb-28 text-gray-900 dark:text-white max-w-sm mx-auto animate-fade-in">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.history.back()">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">Quick Price Manager</h1>
            <div class="w-10"></div>
          </div>

          <div class="px-4 space-y-4">
            <!-- Alert message -->
            <div class="bg-turf-500/10 border border-turf-500/20 rounded-2xl p-3.5 flex gap-2.5 items-start">
              <i data-lucide="sparkles" class="w-4 h-4 text-turf-500 mt-0.5 flex-shrink-0"></i>
              <div class="space-y-0.5">
                <span class="text-[10px] font-extrabold uppercase tracking-wide text-turf-500">Fast Pricing Adjustments</span>
                <p class="text-[9px] text-gray-500 leading-normal">Instantly toggle dynamic rates or set exact overrides. Sibling fields will auto-unlock when toggled on.</p>
              </div>
            </div>

            ${activeSports.length === 0 ? `
              <div class="text-center py-12 text-gray-500">
                <i data-lucide="percent" class="w-12 h-12 mx-auto text-gray-350 mb-3"></i>
                <p class="text-xs font-bold">No active sports to price.</p>
                <p class="text-[10px] mt-1">Please enable sports in the turf listing editor first.</p>
              </div>
            ` : activeSports.map(([sportKey, sportData]) => {
              const sportInfo = SPORTS[sportKey] || { label: sportKey, emoji: '🏆' };
              const grounds = sportData.grounds || [];

              return `
                <div class="space-y-4">
                  <div class="flex items-center gap-2 border-b border-gray-150 dark:border-white/5 pb-2">
                    <span class="text-xs font-extrabold text-gray-700 dark:text-gray-300 capitalize">${sportInfo.emoji} ${sportInfo.label} Grounds Pricing</span>
                  </div>

                  <div class="space-y-4">
                    ${grounds.map((ground, gIdx) => `
                      <div class="bg-white dark:bg-navy-light/20 p-5 rounded-3xl border border-gray-100 dark:border-white/5 space-y-4 shadow-sm">
                        <!-- Ground Header -->
                        <div class="flex items-center justify-between border-b border-gray-150 dark:border-white/5 pb-3">
                          <div class="flex items-center gap-2">
                            <div class="w-7 h-7 rounded-xl bg-turf-500/10 text-turf-500 flex items-center justify-center text-xs font-extrabold">${gIdx + 1}</div>
                            <span class="text-xs font-bold">${ground.name || `Ground ${gIdx + 1}`}</span>
                          </div>
                          <span class="text-[9px] font-bold text-gray-400 uppercase tracking-wide">${ground.format || 'Standard'}</span>
                        </div>

                        <!-- Standard Base Price -->
                        <div class="space-y-1.5 p-3.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-2xl">
                          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Standard Price / Hour (₹)</label>
                          <input type="number" value="${ground.pricePerHour || 800}" min="100" step="50"
                                 class="w-full px-3 py-2 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-xl text-xs font-extrabold text-gray-900 dark:text-white"
                                 data-ground-price="${sportKey}" data-ground-idx="${gIdx}"/>
                        </div>

                        <!-- 1. Weekend Premium Pricing -->
                        <div class="p-3.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-2xl space-y-2">
                          <div class="flex items-center justify-between">
                            <div class="space-y-0.5">
                              <span class="text-xs font-bold flex items-center gap-1.5">📅 Weekend Premium</span>
                              <p class="text-[9px] text-gray-500">Extra charge for Sat & Sun slots.</p>
                            </div>
                            <label class="relative inline-flex items-center cursor-pointer">
                              <input type="checkbox" ${ground.pricingRules?.weekendEnabled ? 'checked' : ''} 
                                     class="sr-only peer" data-ground-rule-weekend-toggle="${sportKey}" data-ground-idx="${gIdx}"/>
                              <div class="w-8 h-4 bg-gray-200 dark:bg-navy-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-turf-500"></div>
                            </label>
                          </div>
                          
                          <div class="grid grid-cols-1 gap-2 pt-1 transition-opacity ${ground.pricingRules?.weekendEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}" id="weekend-fields-${sportKey}-${gIdx}">
                            <div class="space-y-1">
                              <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Premium Amount (₹)</span>
                              <input type="number" value="${ground.pricingRules?.weekendPremium || 100}" placeholder="e.g. 100" min="0" step="10" ${ground.pricingRules?.weekendEnabled ? '' : 'disabled'}
                                     class="w-full px-2.5 py-1.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white font-bold"
                                     data-ground-rule-weekend="${sportKey}" data-ground-idx="${gIdx}"/>
                            </div>
                          </div>
                        </div>

                        <!-- 2. Peak Hours Premium -->
                        <div class="p-3.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-2xl space-y-2">
                          <div class="flex items-center justify-between">
                            <div class="space-y-0.5">
                              <span class="text-xs font-bold flex items-center gap-1.5">🔥 Peak Hours Premium</span>
                              <p class="text-[9px] text-gray-500">Extra charge for high-demand periods.</p>
                            </div>
                            <label class="relative inline-flex items-center cursor-pointer">
                              <input type="checkbox" ${ground.pricingRules?.peakEnabled ? 'checked' : ''} 
                                     class="sr-only peer" data-ground-rule-peak-toggle="${sportKey}" data-ground-idx="${gIdx}"/>
                              <div class="w-8 h-4 bg-gray-200 dark:bg-navy-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-turf-500"></div>
                            </label>
                          </div>
                          
                          <div class="grid grid-cols-3 gap-2 pt-1 transition-opacity ${ground.pricingRules?.peakEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}" id="peak-fields-${sportKey}-${gIdx}">
                            <div class="space-y-1">
                              <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Starts</span>
                              <input type="time" value="${ground.pricingRules?.peakStart || '16:00'}" ${ground.pricingRules?.peakEnabled ? '' : 'disabled'}
                                     class="w-full px-2 py-1 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white"
                                     data-ground-rule-start="${sportKey}" data-ground-idx="${gIdx}"/>
                            </div>
                            <div class="space-y-1">
                              <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Ends</span>
                              <input type="time" value="${ground.pricingRules?.peakEnd || '22:00'}" ${ground.pricingRules?.peakEnabled ? '' : 'disabled'}
                                     class="w-full px-2 py-1 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white"
                                     data-ground-rule-end="${sportKey}" data-ground-idx="${gIdx}"/>
                            </div>
                            <div class="space-y-1">
                              <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Premium (₹)</span>
                              <input type="number" value="${ground.pricingRules?.peakPremium || 150}" placeholder="e.g. 150" min="0" step="10" ${ground.pricingRules?.peakEnabled ? '' : 'disabled'}
                                     class="w-full px-2 py-1.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white font-bold"
                                     data-ground-rule-peak="${sportKey}" data-ground-idx="${gIdx}"/>
                            </div>
                          </div>
                        </div>

                        <!-- 3. Off-Peak Discount -->
                        <div class="p-3.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-2xl space-y-2">
                          <div class="flex items-center justify-between">
                            <div class="space-y-0.5">
                              <span class="text-xs font-bold flex items-center gap-1.5">☀️ Off-Peak Discount</span>
                              <p class="text-[9px] text-gray-500">Provide mid-day discounts.</p>
                            </div>
                            <label class="relative inline-flex items-center cursor-pointer">
                              <input type="checkbox" ${ground.pricingRules?.offPeakEnabled ? 'checked' : ''} 
                                     class="sr-only peer" data-ground-rule-offpeak-toggle="${sportKey}" data-ground-idx="${gIdx}"/>
                              <div class="w-8 h-4 bg-gray-200 dark:bg-navy-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-turf-500"></div>
                            </label>
                          </div>
                          
                          <div class="grid grid-cols-3 gap-2 pt-1 transition-opacity ${ground.pricingRules?.offPeakEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}" id="offpeak-fields-${sportKey}-${gIdx}">
                            <div class="space-y-1">
                              <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Starts</span>
                              <input type="time" value="${ground.pricingRules?.offPeakStart || '11:00'}" ${ground.pricingRules?.offPeakEnabled ? '' : 'disabled'}
                                     class="w-full px-2 py-1 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white"
                                     data-ground-rule-offpeak-start="${sportKey}" data-ground-idx="${gIdx}"/>
                            </div>
                            <div class="space-y-1">
                              <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Ends</span>
                              <input type="time" value="${ground.pricingRules?.offPeakEnd || '15:00'}" ${ground.pricingRules?.offPeakEnabled ? '' : 'disabled'}
                                     class="w-full px-2 py-1 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white"
                                     data-ground-rule-offpeak-end="${sportKey}" data-ground-idx="${gIdx}"/>
                            </div>
                            <div class="space-y-1">
                              <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Discount (₹)</span>
                              <input type="number" value="${ground.pricingRules?.offPeakDiscount || 100}" placeholder="e.g. 100" min="0" step="10" ${ground.pricingRules?.offPeakEnabled ? '' : 'disabled'}
                                     class="w-full px-2 py-1.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white font-bold"
                                     data-ground-rule-offpeak-discount="${sportKey}" data-ground-idx="${gIdx}"/>
                            </div>
                          </div>
                        </div>

                        <!-- 4. Monsoon Season Adjustment -->
                        <div class="p-3.5 bg-gray-50 dark:bg-navy border border-gray-150 dark:border-white/5 rounded-2xl space-y-2">
                          <div class="flex items-center justify-between">
                            <div class="space-y-0.5">
                              <span class="text-xs font-bold flex items-center gap-1.5">🌧️ Monsoon Adjust (June-Aug)</span>
                              <p class="text-[9px] text-gray-500">Percentage adjustment during rainy months.</p>
                            </div>
                            <label class="relative inline-flex items-center cursor-pointer">
                              <input type="checkbox" ${ground.pricingRules?.monsoonEnabled ? 'checked' : ''} 
                                     class="sr-only peer" data-ground-rule-monsoon-toggle="${sportKey}" data-ground-idx="${gIdx}"/>
                              <div class="w-8 h-4 bg-gray-200 dark:bg-navy-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-turf-500"></div>
                            </label>
                          </div>
                          
                          <div class="grid grid-cols-2 gap-2.5 pt-1 transition-opacity ${ground.pricingRules?.monsoonEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}" id="monsoon-fields-${sportKey}-${gIdx}">
                            <div class="space-y-1">
                              <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Type</span>
                              <select ${ground.pricingRules?.monsoonEnabled ? '' : 'disabled'}
                                      class="w-full px-2 py-1 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white"
                                      data-ground-rule-monsoon-type="${sportKey}" data-ground-idx="${gIdx}">
                                <option value="discount" ${ground.pricingRules?.monsoonType === 'discount' ? 'selected' : ''}>Discount (%)</option>
                                <option value="premium" ${ground.pricingRules?.monsoonType === 'premium' ? 'selected' : ''}>Premium (%)</option>
                              </select>
                            </div>
                            <div class="space-y-1">
                              <span class="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Percentage (%)</span>
                              <input type="number" value="${ground.pricingRules?.monsoonValue || 15}" placeholder="e.g. 15" min="0" max="100" ${ground.pricingRules?.monsoonEnabled ? '' : 'disabled'}
                                     class="w-full px-2 py-1.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white font-bold"
                                     data-ground-rule-monsoon-value="${sportKey}" data-ground-idx="${gIdx}"/>
                            </div>
                          </div>
                        </div>

                        <!-- 5. Custom Price Overrides -->
                        <div class="mt-4 pt-3.5 border-t border-dashed border-gray-150 dark:border-white/5 space-y-3">
                          <div class="flex items-center justify-between">
                            <div class="space-y-0.5">
                              <label class="text-xs font-bold text-turf-500 flex items-center gap-1.5">⚡ Custom Slot Overrides</label>
                              <p class="text-[9px] text-gray-500 font-medium">Bypasses standard rules for specified times.</p>
                            </div>
                          </div>

                          <div class="space-y-2">
                            ${(ground.pricingRules?.customTimePricing || []).map((r, rIdx) => `
                              <div class="flex items-center gap-3 bg-gray-50 dark:bg-navy p-3 rounded-2xl border border-gray-150 dark:border-white/5 relative animate-fade-in">
                                <div class="grid grid-cols-3 gap-2 flex-1">
                                  <div class="space-y-1">
                                    <span class="text-[8px] text-gray-400 font-bold uppercase">Starts</span>
                                    <input type="time" value="${r.start || '08:00'}"
                                           class="w-full px-2.5 py-1.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white font-medium"
                                           data-custom-rate-start="${sportKey}" data-ground-idx="${gIdx}" data-rate-idx="${rIdx}"/>
                                  </div>
                                  <div class="space-y-1">
                                    <span class="text-[8px] text-gray-400 font-bold uppercase">Ends</span>
                                    <input type="time" value="${r.end || '10:00'}"
                                           class="w-full px-2.5 py-1.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white font-medium"
                                           data-custom-rate-end="${sportKey}" data-ground-idx="${gIdx}" data-rate-idx="${rIdx}"/>
                                  </div>
                                  <div class="space-y-1">
                                    <span class="text-[8px] text-gray-400 font-bold uppercase">Price (₹)</span>
                                    <input type="number" value="${r.price || ''}" placeholder="e.g. 900" min="100" step="50"
                                           class="w-full px-2.5 py-1.5 bg-white dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-lg text-[10px] text-gray-900 dark:text-white font-extrabold"
                                           data-custom-rate-price="${sportKey}" data-ground-idx="${gIdx}" data-rate-idx="${rIdx}"/>
                                  </div>
                                </div>
                                <button type="button" class="p-2 mt-4 rounded-xl text-red-400 hover:text-red-500 hover:bg-red-500/10 transition-colors btn-press"
                                        data-action="remove-custom-rate" data-sport="${sportKey}" data-ground-idx="${gIdx}" data-rate-idx="${rIdx}">
                                  <i data-lucide="trash-2" class="w-4.5 h-4.5"></i>
                                </button>
                              </div>
                            `).join('')}

                            <button type="button" class="w-full py-3 border-2 border-dashed border-turf-500/30 hover:border-turf-500 text-turf-500 hover:text-turf-600 font-bold text-xs rounded-2xl hover:bg-turf-500/5 btn-press flex items-center justify-center gap-1.5 transition-colors"
                                    data-action="add-custom-rate" data-sport="${sportKey}" data-ground-idx="${gIdx}">
                              <i data-lucide="plus" class="w-4 h-4"></i> Add Custom Price Slot
                            </button>
                          </div>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Save Pricing Action button Sticky -->
          <div class="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-navy border-t border-gray-100 dark:border-white/5 z-45 max-w-[480px] mx-auto shadow-2xl">
            <button class="w-full py-4 bg-turf-500 hover:bg-turf-600 text-navy font-extrabold rounded-xl text-xs tracking-wider shadow-lg shadow-turf-500/10 btn-press flex items-center justify-center gap-2" id="btn-save-pricing" ${loading ? 'disabled' : ''}>
              ${loading ? '<span class="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></span> Saving Rules...' : 'Save Pricing Settings'}
            </button>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      const saveBtn = document.getElementById('btn-save-pricing');
      if (saveBtn) {
        saveBtn.onclick = handleSave;
      }

      // Base Price Changes
      container.querySelectorAll('[data-ground-price]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-price');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricePerHour = Number(e.target.value) || 800;
          }
        };
      });

      // Toggles Bindings
      container.querySelectorAll('[data-ground-rule-weekend-toggle]').forEach(cb => {
        cb.onchange = (e) => {
          const sport = cb.getAttribute('data-ground-rule-weekend-toggle');
          const idx = parseInt(cb.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.weekendEnabled = e.target.checked;
            renderHtml();
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-peak-toggle]').forEach(cb => {
        cb.onchange = (e) => {
          const sport = cb.getAttribute('data-ground-rule-peak-toggle');
          const idx = parseInt(cb.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.peakEnabled = e.target.checked;
            renderHtml();
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-offpeak-toggle]').forEach(cb => {
        cb.onchange = (e) => {
          const sport = cb.getAttribute('data-ground-rule-offpeak-toggle');
          const idx = parseInt(cb.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.offPeakEnabled = e.target.checked;
            renderHtml();
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-monsoon-toggle]').forEach(cb => {
        cb.onchange = (e) => {
          const sport = cb.getAttribute('data-ground-rule-monsoon-toggle');
          const idx = parseInt(cb.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.monsoonEnabled = e.target.checked;
            renderHtml();
          }
        };
      });

      // Pricing inputs
      container.querySelectorAll('[data-ground-rule-weekend]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-weekend');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.weekendPremium = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-peak]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-peak');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.peakPremium = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-start]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-start');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.peakStart = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-end]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-end');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.peakEnd = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-offpeak-start]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-offpeak-start');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.offPeakStart = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-offpeak-end]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-offpeak-end');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.offPeakEnd = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-offpeak-discount]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-offpeak-discount');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.offPeakDiscount = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-monsoon-type]').forEach(select => {
        select.onchange = (e) => {
          const sport = select.getAttribute('data-ground-rule-monsoon-type');
          const idx = parseInt(select.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.monsoonType = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-ground-rule-monsoon-value]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-ground-rule-monsoon-value');
          const idx = parseInt(input.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[idx]) {
            selectedSports[sport].grounds[idx].pricingRules.monsoonValue = e.target.value;
          }
        };
      });

      // Custom slot rates list triggers
      container.querySelectorAll('[data-action="add-custom-rate"]').forEach(btn => {
        btn.onclick = () => {
          const sport = btn.getAttribute('data-sport');
          const gIdx = parseInt(btn.getAttribute('data-ground-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]) {
            const rules = selectedSports[sport].grounds[gIdx].pricingRules;
            if (!rules.customTimePricing) rules.customTimePricing = [];
            rules.customTimePricing.push({ start: '08:00', end: '10:00', price: 900 });
            renderHtml();
          }
        };
      });

      container.querySelectorAll('[data-action="remove-custom-rate"]').forEach(btn => {
        btn.onclick = () => {
          const sport = btn.getAttribute('data-sport');
          const gIdx = parseInt(btn.getAttribute('data-ground-idx'), 10);
          const rIdx = parseInt(btn.getAttribute('data-rate-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]?.pricingRules?.customTimePricing) {
            selectedSports[sport].grounds[gIdx].pricingRules.customTimePricing.splice(rIdx, 1);
            renderHtml();
          }
        };
      });

      container.querySelectorAll('[data-custom-rate-start]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-custom-rate-start');
          const gIdx = parseInt(input.getAttribute('data-ground-idx'), 10);
          const rIdx = parseInt(input.getAttribute('data-rate-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]?.pricingRules?.customTimePricing?.[rIdx]) {
            selectedSports[sport].grounds[gIdx].pricingRules.customTimePricing[rIdx].start = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-custom-rate-end]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-custom-rate-end');
          const gIdx = parseInt(input.getAttribute('data-ground-idx'), 10);
          const rIdx = parseInt(input.getAttribute('data-rate-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]?.pricingRules?.customTimePricing?.[rIdx]) {
            selectedSports[sport].grounds[gIdx].pricingRules.customTimePricing[rIdx].end = e.target.value;
          }
        };
      });

      container.querySelectorAll('[data-custom-rate-price]').forEach(input => {
        input.onchange = (e) => {
          const sport = input.getAttribute('data-custom-rate-price');
          const gIdx = parseInt(input.getAttribute('data-ground-idx'), 10);
          const rIdx = parseInt(input.getAttribute('data-rate-idx'), 10);
          if (selectedSports[sport]?.grounds?.[gIdx]?.pricingRules?.customTimePricing?.[rIdx]) {
            selectedSports[sport].grounds[gIdx].pricingRules.customTimePricing[rIdx].price = e.target.value;
          }
        };
      });
    };

    loadTurfData();
    return () => {};
  }
};

export default OwnerPricingPage.render;
