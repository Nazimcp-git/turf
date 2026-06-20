// ─── Admin Turf Approval Page ─────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { EmptyState } from '../ui/EmptyState.js';
import { Confirm } from '../ui/Confirm.js';
import { toast } from '../../components/ui/Toast.js';

import { turfService } from '../../services/turfService.js';
import { notificationService } from '../../services/notificationService.js';
import { store } from '../../store/store.js';

export const TurfApprovalPage = {
  async render(container) {
    let loading = true;
    let pendingTurfs = [];

    const loadPending = async () => {
      loading = true;
      renderHtml();
      try {
        const all = await turfService.getAllTurfs({ status: 'pending' });
        pendingTurfs = all;
      } catch (err) {
        toast.error('Failed to load pending turfs.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const handleApprove = (turfId, turfName, ownerId) => {
      Confirm.show({
        title: 'Approve Listing?',
        message: `"${turfName}" will become visible to all customers on the platform.`,
        confirmText: 'Approve & Publish',
        onConfirm: async () => {
          loading = true;
          renderHtml();
          try {
            await turfService.updateTurfStatus(turfId, 'active');
            await notificationService.sendNotification(ownerId, {
              title: '✅ Turf Approved!',
              message: `Your listing "${turfName}" is now live and accepting bookings.`,
              type: 'system'
            });
            toast.success(`"${turfName}" approved and published!`);
            await loadPending();
          } catch (e) {
            toast.error('Approval failed.');
            loading = false;
            renderHtml();
          }
        }
      });
    };

    const handleReject = (turfId, turfName, ownerId) => {
      Confirm.show({
        title: 'Reject Listing?',
        message: `"${turfName}" will be rejected. The owner will be notified.`,
        confirmText: 'Reject Listing',
        onConfirm: async () => {
          loading = true;
          renderHtml();
          try {
            await turfService.updateTurfStatus(turfId, 'rejected');
            await notificationService.sendNotification(ownerId, {
              title: '❌ Turf Rejected',
              message: `Your listing "${turfName}" was not approved. Please update and resubmit.`,
              type: 'system'
            });
            toast.success(`"${turfName}" rejected.`);
            await loadPending();
          } catch (e) {
            toast.error('Rejection failed.');
            loading = false;
            renderHtml();
          }
        }
      });
    };

    const renderHtml = () => {
      if (loading && pendingTurfs.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading pending approvals...' });
        return;
      }

      container.innerHTML = `
        <div class="space-y-4 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/admin/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">Turf Approvals</h1>
            <span class="px-2.5 py-1 bg-amber-500/10 text-amber-500 rounded-full text-[10px] font-bold">${pendingTurfs.length} pending</span>
          </div>

          <!-- Pending List -->
          <div class="px-4 space-y-4">
            ${pendingTurfs.length === 0 ? EmptyState.render({
              type: 'no-results',
              title: 'No Pending Approvals',
              desc: 'All turf listings have been reviewed. Check back later!'
            }) : pendingTurfs.map(t => `
              <div class="bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-3xl overflow-hidden shadow-sm">
                <!-- Cover -->
                <div class="relative h-36 bg-gray-100 dark:bg-navy">
                  <img src="${t.coverImage || 'data:image/svg+xml,<rect width=%22400%22 height=%22225%22 fill=%22%231a1a2e%22/>'}" class="w-full h-full object-cover"/>
                  <span class="absolute top-3 right-3 px-2.5 py-1 bg-amber-500 text-navy rounded-full text-[9px] font-bold uppercase">Pending Review</span>
                </div>
                <!-- Details -->
                <div class="p-4 space-y-3">
                  <div>
                    <h3 class="text-sm font-extrabold">${t.name}</h3>
                    <p class="text-[10px] text-gray-500 font-semibold mt-0.5 flex items-center gap-1">
                      <i data-lucide="map-pin" class="w-3 h-3 text-turf-500"></i>
                      ${t.locality || ''}, ${t.district || ''}
                    </p>
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    ${(t.sports || []).map(s => `
                      <span class="px-2 py-0.5 bg-turf-500/10 text-turf-500 rounded-full text-[9px] font-bold capitalize">${s}</span>
                    `).join('')}
                  </div>
                  <div class="text-[10px] text-gray-400 font-semibold">
                    Owner ID: <span class="text-gray-600 dark:text-gray-300 font-mono">${t.ownerId?.slice(0, 12)}...</span>
                  </div>
                  <!-- Actions -->
                  <div class="flex gap-3 pt-2 border-t border-gray-50 dark:border-white/5">
                    <button class="flex-1 py-3 bg-turf-500 text-navy font-extrabold rounded-xl text-xs btn-press" data-action="approve" data-id="${t.id}" data-name="${t.name}" data-owner="${t.ownerId}">
                      ✅ Approve
                    </button>
                    <button class="flex-1 py-3 bg-red-500/10 text-red-500 border border-red-500/20 font-extrabold rounded-xl text-xs btn-press" data-action="reject" data-id="${t.id}" data-name="${t.name}" data-owner="${t.ownerId}">
                      ❌ Reject
                    </button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      container.addEventListener('click', (e) => {
        const approveBtn = e.target.closest('[data-action="approve"]');
        if (approveBtn) {
          handleApprove(approveBtn.dataset.id, approveBtn.dataset.name, approveBtn.dataset.owner);
          return;
        }
        const rejectBtn = e.target.closest('[data-action="reject"]');
        if (rejectBtn) {
          handleReject(rejectBtn.dataset.id, rejectBtn.dataset.name, rejectBtn.dataset.owner);
        }
      });
    };

    loadPending();
    return () => {};
  }
};

export default TurfApprovalPage.render;
