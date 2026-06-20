// ─── Owner Turfs Page ────────────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { EmptyState } from '../ui/EmptyState.js';
import { toast } from '../../components/ui/Toast.js';

import { turfService } from '../../services/turfService.js';
import { store } from '../../store/store.js';

export const OwnerTurfsPage = {
  async render(container) {
    let loading = true;
    let turfs = [];
    const profile = store.get('userProfile');

    const loadOwnerTurfs = async () => {
      loading = true;
      renderHtml();
      try {
        turfs = await turfService.getTurfsByOwner(profile.uid);
      } catch (err) {
        toast.error('Failed to load your turf listings.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const renderHtml = () => {
      if (loading && turfs.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Fetching your turf listings...' });
        return;
      }

      container.innerHTML = `
        <div class="space-y-4 pb-24 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/owner/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">My Turf Venues</h1>
            <div class="w-10"></div>
          </div>

          <!-- Listings Area -->
          <div class="px-4 space-y-4">
            ${turfs.length === 0 ? renderEmptyState() : renderList()}
          </div>

          <!-- Floating Action Button (FAB) for adding new turf -->
          <button onclick="window.location.hash='#/owner/turf/new'" class="fab btn-press" title="Add New Venue">
            <i data-lucide="plus" class="w-6 h-6 text-white"></i>
          </button>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderList = () => {
      return turfs.map(t => {
        const isApproved = t.status === 'active';
        const isPending = t.status === 'pending';
        const isSuspended = t.status === 'suspended';
        
        let statusBadgeColor = 'bg-amber-500/10 text-amber-500 border border-amber-500/20';
        if (isApproved) statusBadgeColor = 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20';
        if (isSuspended) statusBadgeColor = 'bg-red-500/10 text-red-500 border border-red-500/20';

        return `
          <div class="bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between">
            <!-- Cover image + status overlay -->
            <div class="relative h-40 bg-gray-100 dark:bg-navy">
              <img src="${t.coverImage || 'data:image/svg+xml,<rect width=%22100%22 height=%22100%22 fill=%22%231a1a2e%22/>'}" class="w-full h-full object-cover"/>
              <div class="absolute top-3 right-3">
                <span class="px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider backdrop-blur-sm ${statusBadgeColor}">${t.status}</span>
              </div>
            </div>
            <!-- Info and CTAs -->
            <div class="p-4 space-y-3.5">
              <div>
                <h3 class="text-sm font-extrabold line-clamp-1">${t.name}</h3>
                <p class="text-xs text-gray-500 dark:text-gray-400 font-semibold truncate mt-0.5">${t.locality}, ${t.district}</p>
              </div>

              <!-- Inline Action controls -->
              <div class="grid grid-cols-2 gap-2 border-t border-gray-50 dark:border-white/5 pt-3">
                <button onclick="window.location.hash='#/owner/turf/${t.id}/edit'" class="py-2.5 rounded-xl bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 font-bold text-[10px] text-gray-700 dark:text-gray-300 btn-press flex items-center justify-center gap-1">
                  <i data-lucide="edit" class="w-3.5 h-3.5"></i> Edit
                </button>
                <button onclick="window.location.hash='#/owner/turf/${t.id}/pricing'" class="py-2.5 rounded-xl bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 font-bold text-[10px] text-gray-700 dark:text-gray-300 btn-press flex items-center justify-center gap-1">
                  <i data-lucide="percent" class="w-3.5 h-3.5 text-accent"></i> Pricing
                </button>
                <button onclick="window.location.hash='#/owner/slots/${t.id}'" class="py-2.5 rounded-xl bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 font-bold text-[10px] text-gray-700 dark:text-gray-300 btn-press flex items-center justify-center gap-1">
                  <i data-lucide="calendar" class="w-3.5 h-3.5 text-turf-500"></i> Slots
                </button>
                <button onclick="window.location.hash='#/owner/bookings?turfId=${t.id}'" class="py-2.5 rounded-xl bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 font-bold text-[10px] text-gray-700 dark:text-gray-300 btn-press flex items-center justify-center gap-1">
                  <i data-lucide="book-open" class="w-3.5 h-3.5 text-blue-500"></i> Ledger
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    };

    const renderEmptyState = () => EmptyState.render({
      type: 'no-results',
      title: 'No Turf Listings',
      desc: 'You have not listed any turfs yet. Click the + button below to submit your first turf listing for approval!'
    });

    const bindEvents = () => {
      // Dynamic controls
    };

    loadOwnerTurfs();

    return () => {};
  }
};

export default OwnerTurfsPage.render;
