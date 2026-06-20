// ─── Admin Dashboard Page ────────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';
import { analyticsService } from '../../services/analyticsService.js';
import { store } from '../../store/store.js';

export const AdminDashboardPage = {
  async render(container) {
    let loading = true;
    let stats = null;
    let activeChart = null;
    const profile = store.get('userProfile');

    if (!profile || profile.role !== 'admin') {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
          <span class="text-6xl">🛡️</span>
          <h2 class="text-lg font-bold">Admin Access Required</h2>
          <p class="text-xs text-gray-500">Only platform administrators can access this panel.</p>
          <button onclick="window.location.hash='#/home'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press">Go Home</button>
        </div>
      `;
      return;
    }

    const loadData = async () => {
      loading = true;
      renderHtml();
      try {
        stats = await analyticsService.getPlatformStats();
      } catch (err) {
        toast.error('Failed to load platform metrics.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const renderHtml = () => {
      if (loading && !stats) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading admin dashboard...' });
        return;
      }

      container.innerHTML = `
        <div class="space-y-6 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <div>
              <h1 class="text-base font-extrabold">Admin Panel</h1>
              <p class="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">TurfMate Platform</p>
            </div>
            <button onclick="window.location.hash='#/profile'" class="p-2.5 rounded-xl bg-gray-50 dark:bg-navy-light/50 border border-gray-100 dark:border-white/5 btn-press">
              <i data-lucide="user" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
          </div>

          <!-- Platform KPIs -->
          <div class="px-4 grid grid-cols-2 gap-3">
            ${renderKpiCard('Total Revenue', '₹' + (stats?.totalRevenue || 0).toLocaleString(), 'trending-up', '#00C47D')}
            ${renderKpiCard('Total Bookings', stats?.totalBookings || 0, 'calendar', '#3B82F6')}
            ${renderKpiCard('Registered Turfs', stats?.totalTurfs || 0, 'map-pin', '#A855F7')}
            ${renderKpiCard('Platform Users', stats?.totalUsers || 0, 'users', '#F97316')}
          </div>

          <!-- Pending Approvals Alert -->
          ${stats?.pendingApprovals > 0 ? `
            <div class="px-4">
              <button onclick="window.location.hash='#/admin/approvals'" class="w-full p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-between btn-press">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                    <i data-lucide="alert-triangle" class="w-5 h-5 text-amber-500"></i>
                  </div>
                  <div class="text-left">
                    <h3 class="text-xs font-bold text-amber-500">${stats.pendingApprovals} Pending Approval(s)</h3>
                    <p class="text-[10px] text-gray-500 font-semibold mt-0.5">New turf listings require your review</p>
                  </div>
                </div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-amber-500"></i>
              </button>
            </div>
          ` : ''}

          <!-- Quick Actions Grid -->
          <div class="px-4 space-y-3">
            <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider">Management</h3>
            <div class="grid grid-cols-2 gap-3">
              ${renderActionCard('Turf Approvals', 'shield-check', '#/admin/approvals', '#22C55E')}
              ${renderActionCard('All Turfs', 'map', '#/admin/turfs', '#3B82F6')}
              ${renderActionCard('All Users', 'users', '#/admin/users', '#A855F7')}
              ${renderActionCard('All Bookings', 'book-open', '#/admin/bookings', '#F97316')}
              ${renderActionCard('Revenue Report', 'bar-chart-3', '#/admin/revenue', '#EAB308')}
              ${renderActionCard('Banner Manager', 'image', '#/admin/banners', '#EC4899')}
              ${renderActionCard('Platform Settings', 'settings', '#/admin/settings', '#6B7280')}
              ${renderActionCard('Switch to Player', 'arrow-right', '#/home', '#00C47D')}
            </div>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
    };

    const renderKpiCard = (label, value, icon, color) => `
      <div class="p-4 bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl space-y-2 shadow-sm">
        <div class="flex items-center justify-between">
          <span class="text-[9px] text-gray-500 font-bold uppercase tracking-wider">${label}</span>
          <i data-lucide="${icon}" class="w-4 h-4" style="color:${color}"></i>
        </div>
        <h2 class="text-xl font-extrabold" style="color:${color}">${value}</h2>
      </div>
    `;

    const renderActionCard = (label, icon, route, color) => `
      <button onclick="window.location.hash='${route}'" class="p-4 bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl flex flex-col items-center gap-2.5 btn-press shadow-sm hover:border-opacity-50 transition-all" style="--hover-border:${color}">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center" style="background:${color}15">
          <i data-lucide="${icon}" class="w-5 h-5" style="color:${color}"></i>
        </div>
        <span class="text-[10px] font-bold text-gray-700 dark:text-gray-300">${label}</span>
      </button>
    `;

    loadData();
    return () => { if (activeChart) activeChart.destroy(); };
  }
};

export default AdminDashboardPage.render;
