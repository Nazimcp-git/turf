// ─── Admin All Bookings Page ──────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { EmptyState } from '../ui/EmptyState.js';
import { toast } from '../../components/ui/Toast.js';

import { bookingService } from '../../services/bookingService.js';
import { scannerService } from '../../services/scannerService.js';

// ─── Trust Level Computation ──────────────────────────────────────────────────
function computeTrustLevel(booking) {
  // 🔴 Suspicious cases
  if (!booking.userId) {
    return { level: 'suspicious', label: 'No User', color: '#EF4444', icon: '🔴' };
  }
  if (booking.status === 'completed' && booking.paymentStatus !== 'paid') {
    return { level: 'suspicious', label: 'Unpaid Complete', color: '#EF4444', icon: '🔴' };
  }
  if (booking.status === 'confirmed' && !booking.transactionId && booking.paymentMethod !== 'cash') {
    return { level: 'suspicious', label: 'No Txn ID', color: '#EF4444', icon: '🔴' };
  }

  // 🟢 Verified — has a valid transaction ID and payment confirmed
  if (booking.transactionId && booking.paymentStatus === 'paid') {
    return { level: 'verified', label: 'Verified', color: '#10B981', icon: '🟢' };
  }

  // 🟡 Unverified — no transaction ID yet (pay-at-venue, draft, pending)
  return { level: 'unverified', label: 'Unverified', color: '#F59E0B', icon: '🟡' };
}

export const AllBookingsPage = {
  async render(container) {
    let loading = true;
    let bookings = [];
    let filterStatus = '';
    let searchQuery = '';
    let page = 0;
    const PER_PAGE = 15;

    const loadBookings = async () => {
      loading = true;
      renderHtml();
      try {
        bookings = await bookingService.getAllBookings();
        bookings.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      } catch (err) {
        toast.error('Failed to load bookings.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const getFiltered = () => {
      let result = [...bookings];
      if (filterStatus) result = result.filter(b => b.status === filterStatus);
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        result = result.filter(b =>
          (b.turfName || '').toLowerCase().includes(q) ||
          (b.userName || '').toLowerCase().includes(q) ||
          (b.playerName || '').toLowerCase().includes(q) ||
          (b.bookingNo || '').toLowerCase().includes(q) ||
          (b.id || '').toLowerCase().includes(q)
        );
      }
      return result;
    };

    const handleForceCancel = async (bookingId) => {
      try {
        await bookingService.cancelBooking(bookingId, { adminForce: true });
        toast.success('Booking force-cancelled.');
        await loadBookings();
      } catch (e) {
        toast.error('Cancellation failed.');
      }
    };

    const renderHtml = () => {
      if (loading && bookings.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading all bookings...' });
        return;
      }

      const filtered = getFiltered();
      const paginated = filtered.slice(0, (page + 1) * PER_PAGE);
      const hasMore = paginated.length < filtered.length;

      const statusCounts = {};
      bookings.forEach(b => { statusCounts[b.status] = (statusCounts[b.status] || 0) + 1; });

      // Trust level stats
      let verifiedCount = 0, unverifiedCount = 0, suspiciousCount = 0;
      bookings.forEach(b => {
        const trust = computeTrustLevel(b);
        if (trust.level === 'verified') verifiedCount++;
        else if (trust.level === 'suspicious') suspiciousCount++;
        else unverifiedCount++;
      });

      container.innerHTML = `
        <div id="admin-bookings-wrapper" class="space-y-4 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Header with Verify button -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/admin/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">All Bookings (${bookings.length})</h1>
            <button class="p-2.5 bg-turf-500/10 text-turf-500 rounded-xl font-bold text-[10px] btn-press flex items-center gap-1" id="btn-admin-verify-ticket">
              <i data-lucide="scan-line" class="w-4 h-4"></i> Verify
            </button>
          </div>

          <!-- Trust Level Summary Bar -->
          <div class="px-4">
            <div class="grid grid-cols-3 gap-2">
              <div class="p-2.5 bg-emerald-500/5 border border-emerald-500/10 rounded-xl text-center">
                <span class="text-[9px] text-emerald-500 font-bold uppercase tracking-wider block">🟢 Verified</span>
                <span class="text-sm font-extrabold text-emerald-500">${verifiedCount}</span>
              </div>
              <div class="p-2.5 bg-amber-500/5 border border-amber-500/10 rounded-xl text-center">
                <span class="text-[9px] text-amber-500 font-bold uppercase tracking-wider block">🟡 Unverified</span>
                <span class="text-sm font-extrabold text-amber-500">${unverifiedCount}</span>
              </div>
              <div class="p-2.5 bg-red-500/5 border border-red-500/10 rounded-xl text-center">
                <span class="text-[9px] text-red-500 font-bold uppercase tracking-wider block">🔴 Suspicious</span>
                <span class="text-sm font-extrabold text-red-500">${suspiciousCount}</span>
              </div>
            </div>
          </div>

          <!-- Search -->
          <div class="px-4">
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="search" class="w-4 h-4 text-gray-500"></i></span>
              <input type="text" id="admin-bk-search" value="${searchQuery}" placeholder="Search booking No, ID, turf, player..." class="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-navy-light border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-500"/>
            </div>
          </div>

          <!-- Status Filter Pills -->
          <div class="px-4 flex gap-2 overflow-x-auto scrollbar-none">
            ${['', 'confirmed', 'completed', 'cancelled', 'pending'].map(s => {
              const label = s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1);
              const count = s === '' ? bookings.length : (statusCounts[s] || 0);
              const isActive = filterStatus === s;
              const colors = { confirmed: '#22C55E', completed: '#3B82F6', cancelled: '#EF4444', pending: '#F59E0B' };
              const color = isActive && s ? colors[s] : undefined;
              return `<button class="px-3 py-1.5 rounded-full text-[10px] font-bold btn-press flex-shrink-0 whitespace-nowrap ${isActive ? (s ? '' : 'bg-turf-500 text-navy') : 'bg-gray-100 dark:bg-navy-light/40 text-gray-600 dark:text-gray-400 border border-gray-100 dark:border-white/5'}" ${isActive && s ? `style="background:${color}15;color:${color};border:1px solid ${color}30"` : ''} data-bk-filter="${s}">${label} (${count})</button>`;
            }).join('')}
          </div>

          <!-- Booking Rows -->
          <div class="px-4 space-y-2">
            ${paginated.length === 0 ? EmptyState.render({ type: 'no-results', title: 'No Bookings Found', desc: 'Adjust your filters.' }) : paginated.map(b => {
              const statusColors = { confirmed: '#22C55E', completed: '#3B82F6', cancelled: '#EF4444', pending: '#F59E0B', pending_payment: '#6B7280' };
              const sc = statusColors[b.status] || '#9CA3AF';
              const dt = b.dateKey ? new Date(b.dateKey).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
              const trust = computeTrustLevel(b);
              const slots = b.selectedSlots || [];
              const timeSlot = slots.length > 0 ? slots[0] : '—';

              return `
                <div class="p-3.5 bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-2xl shadow-sm space-y-2.5">
                  <!-- Row 1: Turf name + Status + Trust -->
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0 flex-1">
                      <h4 class="text-xs font-bold truncate">${b.turfName || 'Unknown Turf'}</h4>
                      <p class="text-[9px] text-gray-500 font-semibold mt-0.5 font-mono">${b.bookingNo || b.id?.slice(0, 12) || '—'}</p>
                    </div>
                    <div class="flex items-center gap-1.5 flex-shrink-0">
                      <!-- Trust badge -->
                      <span class="px-1.5 py-0.5 rounded-full text-[7px] font-extrabold uppercase border" 
                            style="color:${trust.color};border-color:${trust.color}30;background:${trust.color}10"
                            title="${trust.label}">
                        ${trust.icon} ${trust.label}
                      </span>
                      <!-- Status badge -->
                      <span class="px-2 py-0.5 rounded-full text-[8px] font-bold uppercase border flex-shrink-0" style="color:${sc};border-color:${sc}30;background:${sc}10">${b.status}</span>
                    </div>
                  </div>

                  <!-- Row 2: Player info + Date/Time -->
                  <div class="grid grid-cols-2 gap-2 text-[10px]">
                    <div>
                      <span class="text-gray-500 font-semibold block">Player</span>
                      <span class="font-bold text-gray-900 dark:text-white truncate block">${b.playerName || b.userName || '—'}</span>
                      <span class="text-gray-400 font-mono text-[9px]">${b.playerPhone || '—'}</span>
                    </div>
                    <div class="text-right">
                      <span class="text-gray-500 font-semibold block">Date & Time</span>
                      <span class="font-bold text-gray-900 dark:text-white">${dt}</span>
                      <span class="text-gray-400 text-[9px] block">${timeSlot}</span>
                    </div>
                  </div>

                  <!-- Row 3: Price + Transaction -->
                  <div class="flex items-center justify-between text-[10px] pt-1.5 border-t border-gray-50 dark:border-white/5">
                    <div>
                      <span class="text-gray-500 font-semibold">Total: </span>
                      <span class="font-bold text-gray-900 dark:text-white">₹${b.pricing?.total || 0}</span>
                      ${b.transactionId ? `<span class="ml-1.5 text-[8px] px-1.5 py-0.5 bg-emerald-500/10 text-emerald-500 rounded-full font-bold">TXN ✓</span>` : `<span class="ml-1.5 text-[8px] px-1.5 py-0.5 bg-amber-500/10 text-amber-500 rounded-full font-bold">No TXN</span>`}
                    </div>
                    <span class="text-xs font-bold text-turf-500">₹${b.pricing?.advanceDue || 0} adv</span>
                  </div>

                  ${b.status === 'confirmed' ? `
                    <button class="w-full py-2 mt-1 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl text-[9px] font-bold btn-press" data-action="force-cancel" data-id="${b.id}">Force Cancel</button>
                  ` : ''}
                </div>
              `;
            }).join('')}
            ${hasMore ? `<button class="w-full py-3 mt-2 bg-gray-50 dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl text-[10px] font-bold text-turf-500 btn-press" data-action="load-more">Load More</button>` : ''}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      document.getElementById('admin-bk-search')?.addEventListener('input', (e) => {
        searchQuery = e.target.value; page = 0; renderHtml();
      });
      container.querySelectorAll('[data-bk-filter]').forEach(btn => {
        btn.addEventListener('click', () => { filterStatus = btn.dataset.bkFilter; page = 0; renderHtml(); });
      });

      // Admin Verify Ticket button → opens scanner in admin mode
      const verifyBtn = document.getElementById('btn-admin-verify-ticket');
      if (verifyBtn) {
        verifyBtn.onclick = () => {
          scannerService.openScanner(null, loadBookings, { isAdminMode: true });
        };
      }

      const pageEl = container.querySelector('#admin-bookings-wrapper');
      if (pageEl) {
        pageEl.addEventListener('click', (e) => {
          const fc = e.target.closest('[data-action="force-cancel"]');
          if (fc) handleForceCancel(fc.dataset.id);
          const lm = e.target.closest('[data-action="load-more"]');
          if (lm) { page++; renderHtml(); }
        });
      }
    };

    loadBookings();
    return () => {};
  }
};

export default AllBookingsPage.render;
