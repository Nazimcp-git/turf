// ─── Admin All Turfs Page ─────────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { EmptyState } from '../ui/EmptyState.js';
import { Confirm } from '../ui/Confirm.js';
import { toast } from '../../components/ui/Toast.js';

import { turfService } from '../../services/turfService.js';
import { DISTRICTS, BOOKING_STATUS_CONFIG } from '../../config/constants.js';

export const AllTurfsPage = {
  async render(container) {
    let loading = true;
    let turfs = [];
    let filterStatus = '';
    let filterDistrict = '';
    let searchQuery = '';

    const loadTurfs = async () => {
      loading = true;
      renderHtml();
      try {
        turfs = await turfService.getAllTurfs({ showAllStatus: true });
      } catch (err) {
        toast.error('Failed to load turfs directory.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const getFiltered = () => {
      let result = [...turfs];
      if (filterStatus) result = result.filter(t => t.status === filterStatus);
      if (filterDistrict) result = result.filter(t => t.district === filterDistrict);
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        result = result.filter(t => t.name?.toLowerCase().includes(q) || t.locality?.toLowerCase().includes(q));
      }
      return result;
    };

    const handleToggleFeatured = async (turfId, currentVal) => {
      try {
        await turfService.toggleFeatured(turfId, !currentVal);
        toast.success(!currentVal ? 'Marked as featured!' : 'Removed from featured.');
        const idx = turfs.findIndex(t => t.id === turfId);
        if (idx !== -1) turfs[idx].isFeatured = !currentVal;
        renderHtml();
      } catch (e) {
        toast.error('Update failed.');
      }
    };

    const handleSuspend = (turfId, turfName) => {
      Confirm.show({
        title: 'Suspend Turf?',
        message: `"${turfName}" will be hidden from all customer searches.`,
        confirmText: 'Suspend',
        onConfirm: async () => {
          try {
            await turfService.updateTurfStatus(turfId, 'suspended');
            toast.success('Turf suspended.');
            await loadTurfs();
          } catch (e) {
            toast.error('Suspension failed.');
          }
        }
      });
    };

    const handleActivate = async (turfId) => {
      try {
        await turfService.updateTurfStatus(turfId, 'active');
        toast.success('Turf reactivated.');
        await loadTurfs();
      } catch (e) {
        toast.error('Activation failed.');
      }
    };

    const handleDelete = (turfId, turfName) => {
      Confirm.show({
        title: 'Delete Turf Permanently?',
        message: `"${turfName}" and all its data will be permanently removed.`,
        confirmText: 'Delete Forever',
        onConfirm: async () => {
          try {
            await turfService.deleteTurf(turfId);
            toast.success('Turf deleted.');
            await loadTurfs();
          } catch (e) {
            toast.error('Deletion failed.');
          }
        }
      });
    };

    const renderHtml = () => {
      if (loading && turfs.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading turfs directory...' });
        return;
      }

      const filtered = getFiltered();

      container.innerHTML = `
        <div class="space-y-4 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/admin/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">All Turfs (${turfs.length})</h1>
            <div class="w-10"></div>
          </div>

          <!-- Search + Filters -->
          <div class="px-4 space-y-3">
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="search" class="w-4 h-4 text-gray-500"></i></span>
              <input type="text" id="admin-turf-search" value="${searchQuery}" placeholder="Search by name or locality..." class="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-navy-light border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-500"/>
            </div>
            <div class="grid grid-cols-2 gap-2 text-[10px] font-bold">
              <select id="filter-at-status" class="p-2 bg-white dark:bg-navy-light/45 border border-gray-100 dark:border-white/5 rounded-xl">
                <option value="">All Status</option>
                <option value="active" ${filterStatus === 'active' ? 'selected' : ''}>Active</option>
                <option value="pending" ${filterStatus === 'pending' ? 'selected' : ''}>Pending</option>
                <option value="suspended" ${filterStatus === 'suspended' ? 'selected' : ''}>Suspended</option>
                <option value="rejected" ${filterStatus === 'rejected' ? 'selected' : ''}>Rejected</option>
              </select>
              <select id="filter-at-district" class="p-2 bg-white dark:bg-navy-light/45 border border-gray-100 dark:border-white/5 rounded-xl">
                <option value="">All Districts</option>
                ${DISTRICTS.map(d => `<option value="${d}" ${d === filterDistrict ? 'selected' : ''}>${d}</option>`).join('')}
              </select>
            </div>
          </div>

          <!-- Results -->
          <div class="px-4 space-y-3">
            ${filtered.length === 0 ? EmptyState.render({ type: 'no-results', title: 'No Turfs Found', desc: 'Adjust your filters.' }) : filtered.map(t => {
              const statusColors = { active: '#22C55E', pending: '#F59E0B', suspended: '#EF4444', rejected: '#6B7280' };
              const sc = statusColors[t.status] || '#9CA3AF';
              return `
                <div class="p-4 bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-2xl space-y-3 shadow-sm">
                  <div class="flex items-start justify-between">
                    <div class="flex items-center gap-3 min-w-0">
                      <img src="${t.coverImage || 'data:image/svg+xml,<rect width=%2264%22 height=%2264%22 fill=%22%231a1a2e%22/>'}" class="w-12 h-12 rounded-xl object-cover flex-shrink-0"/>
                      <div class="min-w-0">
                        <h4 class="text-xs font-bold truncate">${t.name}</h4>
                        <p class="text-[9px] text-gray-500 font-semibold truncate">${t.locality}, ${t.district}</p>
                      </div>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider border flex-shrink-0" style="color:${sc};border-color:${sc}30;background:${sc}10">${t.status}</span>
                  </div>
                  <div class="flex items-center justify-between text-[10px] text-gray-500 font-semibold">
                    <span>⭐ ${(t.rating || 0).toFixed(1)} (${t.reviewCount || 0})</span>
                    <span>₹${t.lowestPrice || 0}/hr</span>
                    <span>${t.isFeatured ? '🌟 Featured' : ''}</span>
                  </div>
                  <div class="flex gap-2 pt-2 border-t border-gray-50 dark:border-white/5 text-[9px] font-bold">
                    <button class="flex-1 py-2 rounded-xl border border-gray-100 dark:border-white/5 btn-press ${t.isFeatured ? 'text-amber-500' : 'text-gray-500'}" data-action="toggle-feat" data-id="${t.id}" data-current="${t.isFeatured}">
                      ${t.isFeatured ? '★ Unfeature' : '☆ Feature'}
                    </button>
                    ${t.status === 'active' ? `
                      <button class="flex-1 py-2 rounded-xl border border-red-500/20 text-red-500 btn-press" data-action="suspend" data-id="${t.id}" data-name="${t.name}">Suspend</button>
                    ` : t.status === 'suspended' ? `
                      <button class="flex-1 py-2 rounded-xl border border-turf-500/20 text-turf-500 btn-press" data-action="activate" data-id="${t.id}">Reactivate</button>
                    ` : ''}
                    <button class="py-2 px-3 rounded-xl border border-red-500/20 text-red-500 btn-press" data-action="delete" data-id="${t.id}" data-name="${t.name}">🗑</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      document.getElementById('admin-turf-search')?.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderHtml();
      });
      document.getElementById('filter-at-status')?.addEventListener('change', (e) => {
        filterStatus = e.target.value;
        renderHtml();
      });
      document.getElementById('filter-at-district')?.addEventListener('change', (e) => {
        filterDistrict = e.target.value;
        renderHtml();
      });

      container.addEventListener('click', (e) => {
        const feat = e.target.closest('[data-action="toggle-feat"]');
        if (feat) { handleToggleFeatured(feat.dataset.id, feat.dataset.current === 'true'); return; }
        const susp = e.target.closest('[data-action="suspend"]');
        if (susp) { handleSuspend(susp.dataset.id, susp.dataset.name); return; }
        const act = e.target.closest('[data-action="activate"]');
        if (act) { handleActivate(act.dataset.id); return; }
        const del = e.target.closest('[data-action="delete"]');
        if (del) { handleDelete(del.dataset.id, del.dataset.name); }
      });
    };

    loadTurfs();
    return () => {};
  }
};

export default AllTurfsPage.render;
