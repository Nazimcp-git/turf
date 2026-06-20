// ─── Owner Profile Page ──────────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';
import { Confirm } from '../ui/Confirm.js';

import { userService } from '../../services/userService.js';
import { store } from '../../store/store.js';

export const OwnerProfilePage = {
  async render(container) {
    let loading = false;
    const profile = store.get('userProfile');
    const user = store.get('currentUser');

    let upiId = profile.upiId || '';
    let bankAccount = profile.bankAccount || '';
    let bankIfsc = profile.bankIfsc || '';
    let razorpayAccountId = profile.razorpayAccountId || '';

    const handleSavePayout = async () => {
      loading = true;
      renderHtml();

      try {
        await userService.updateProfile(user.uid, {
          upiId,
          bankAccount,
          bankIfsc,
          razorpayAccountId
        });
        toast.success('Payout details saved successfully!');
      } catch (e) {
        toast.error('Failed to update payout details.');
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const renderHtml = () => {
      container.innerHTML = `
        <div class="space-y-6 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto animate-fade-in">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/owner/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">Payout Settings</h1>
            <div class="w-10"></div>
          </div>

          <!-- Description Banner -->
          <div class="px-4">
            <div class="p-4 rounded-2xl bg-turf-500/5 dark:bg-turf-500/10 border border-turf-500/10 text-xs text-gray-500 dark:text-gray-400 font-semibold leading-relaxed">
              ℹ️ Configure your payout details here. These details will be used to route automated payments and process balances.
            </div>
          </div>

          <!-- Bank details Form -->
          <div class="px-4 space-y-4">
            <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider">Configure Venue Payout</h3>
            
            <div class="p-5 bg-white dark:bg-navy-light/20 border border-gray-100 dark:border-white/5 rounded-3xl space-y-4 shadow-sm">
              <div class="space-y-1.5">
                <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Razorpay Linked Account ID</label>
                <input type="text" id="payout-razorpay-account" value="${razorpayAccountId}" placeholder="e.g. acc_H1yU2o3p4q" class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white font-mono uppercase"/>
                <p class="text-[9px] text-gray-400 leading-normal mt-1">Configure this account to receive automated split payouts directly in your bank account via Razorpay Route.</p>
              </div>

              <div class="relative flex items-center justify-center my-2">
                <div class="absolute inset-0 border-t border-gray-100 dark:border-white/5"></div>
                <span class="relative px-3 text-[9px] uppercase font-bold tracking-widest text-gray-400 bg-white dark:bg-[#151525]">Or Direct UPI / Bank Details</span>
              </div>

              <div class="space-y-1.5">
                <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">UPI ID for Payout</label>
                <input type="text" id="payout-upi" value="${upiId}" placeholder="e.g. owner@okhdfc" class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white"/>
              </div>

              <div class="space-y-1.5">
                <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Account Number</label>
                <input type="text" id="payout-account" value="${bankAccount}" placeholder="12-digit account number" class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white"/>
              </div>

              <div class="space-y-1.5">
                <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">IFSC Code</label>
                <input type="text" id="payout-ifsc" value="${bankIfsc}" placeholder="e.g. HDFC0000234" class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white uppercase"/>
              </div>
            </div>
          </div>

          <!-- Switch to Customer View Link -->
          <div class="px-4">
            <button onclick="window.location.hash='#/profile'" class="w-full py-4 bg-gray-50 dark:bg-navy-light border border-gray-100 dark:border-white/5 font-extrabold rounded-2xl text-xs btn-press flex items-center justify-center gap-2">
              <i data-lucide="user" class="w-4 h-4 text-turf-500"></i> Go to Player Profile Settings
            </button>
          </div>

          <!-- Sticky Save -->
          <div class="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-navy border-t border-gray-100 dark:border-white/5 z-40 max-w-[480px] mx-auto shadow-xl">
            <button class="w-full py-4 bg-turf-500 hover:bg-turf-600 text-navy font-extrabold rounded-xl text-xs tracking-wider shadow-lg shadow-turf-500/10 btn-press flex items-center justify-center gap-2" id="btn-save-payout" ${loading ? 'disabled' : ''}>
              ${loading ? '<span class="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></span> Saving...' : 'Save Payout Details'}
            </button>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      // Inputs binding
      const upiIn = document.getElementById('payout-upi');
      if (upiIn) upiIn.oninput = (e) => upiId = e.target.value;

      const accIn = document.getElementById('payout-account');
      if (accIn) accIn.oninput = (e) => bankAccount = e.target.value;

      const ifscIn = document.getElementById('payout-ifsc');
      if (ifscIn) ifscIn.oninput = (e) => bankIfsc = e.target.value;

      const rpAccIn = document.getElementById('payout-razorpay-account');
      if (rpAccIn) rpAccIn.oninput = (e) => razorpayAccountId = e.target.value;

      // Submit
      const saveBtn = document.getElementById('btn-save-payout');
      if (saveBtn) saveBtn.onclick = handleSavePayout;
    };

    renderHtml();

    return () => {};
  }
};

export default OwnerProfilePage.render;
