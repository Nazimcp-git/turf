// ─── Owner Dashboard Page ────────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';

import { analyticsService } from '../../services/analyticsService.js';
import { store } from '../../store/store.js';
import { scannerService } from '../../services/scannerService.js';
import { turfService } from '../../services/turfService.js';
import { Modal } from '../../components/ui/Modal.js';

export const OwnerDashboardPage = {
  async render(container) {
    let loading = true;
    let stats = null;
    let chartData = null;
    let activeChart = null;
    let ownerTurfs = [];

    const profile = store.get('userProfile');

    if (!profile || (profile.role !== 'owner' && profile.role !== 'admin')) {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
          <span class="text-6xl">🔒</span>
          <h2 class="text-lg font-bold">Access Denied</h2>
          <p class="text-xs text-gray-500">Only turf owners can access this management dashboard.</p>
          <button onclick="window.location.hash='#/home'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press">Go Home</button>
        </div>
      `;
      return;
    }

    const loadDashboard = async () => {
      loading = true;
      renderHtml();

      try {
        stats = await analyticsService.getOwnerDashboardStats(profile.uid);
        chartData = await analyticsService.getRevenueTimeSeries(profile.uid, 7);
        ownerTurfs = await turfService.getTurfsByOwner(profile.uid);
      } catch (err) {
        toast.error('Failed to load dashboard metrics.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
        if (chartData) {
          initChart();
        }
      }
    };

    const showTurfSelector = () => {
      if (ownerTurfs.length === 0) {
        toast.warning("You don't have any turfs listed yet.");
        return;
      }
      if (ownerTurfs.length === 1) {
        window.location.hash = `#/owner/turf/${ownerTurfs[0].id}/pricing`;
        return;
      }

      const content = document.createElement('div');
      content.className = 'space-y-2.5 pb-4';
      content.innerHTML = `
        <p class="text-xs text-gray-500 font-semibold mb-2">Select a turf venue to edit its pricing plan:</p>
        ${ownerTurfs.map(t => `
          <button data-turf-id="${t.id}"
                  class="w-full flex items-center justify-between p-3.5 bg-gray-50 dark:bg-navy-light/35 border border-gray-150 dark:border-white/5 rounded-2xl text-left btn-press hover:bg-gray-100 dark:hover:bg-navy-light/50 transition-colors">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 dark:bg-navy flex-shrink-0">
                <img src="${t.coverImage || 'data:image/svg+xml,<rect width="100" height="100" fill="#1a1a2e"/>'}" class="w-full h-full object-cover"/>
              </div>
              <div>
                <h4 class="text-xs font-bold text-gray-900 dark:text-white">${t.name}</h4>
                <p class="text-[9px] text-gray-500 mt-0.5 truncate max-w-[180px]">${t.locality}, ${t.district}</p>
              </div>
            </div>
            <i data-lucide="chevron-right" class="w-4 h-4 text-gray-400"></i>
          </button>
        `).join('')}
      `;

      const modalId = Modal.open({
        title: 'Choose Turf Venue',
        content,
        dismissible: true
      });

      content.querySelectorAll('[data-turf-id]').forEach(btn => {
        btn.onclick = () => {
          const turfId = btn.getAttribute('data-turf-id');
          Modal.close(modalId);
          window.location.hash = `#/owner/turf/${turfId}/pricing`;
        };
      });
    };

    const initChart = () => {
      const ctx = document.getElementById('owner-revenue-chart');
      if (!ctx || !window.Chart) return;

      if (activeChart) activeChart.destroy();

      activeChart = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels: chartData.labels,
          datasets: [{
            label: 'Revenue (₹)',
            data: chartData.values,
            backgroundColor: '#00C47D',
            borderRadius: 6,
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: { color: '#9CA3AF', font: { size: 9 } }
            },
            x: {
              grid: { display: false },
              ticks: { color: '#9CA3AF', font: { size: 9 } }
            }
          }
        }
      });
    };

    const renderHtml = () => {
      if (loading && !stats) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Fetching metrics...' });
        return;
      }

      container.innerHTML = `
        <div class="space-y-6 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <h1 class="text-base font-extrabold">Owner Dashboard</h1>
            <button onclick="window.location.hash='#/owner/turfs'" class="p-2.5 bg-turf-500/10 text-turf-500 rounded-xl font-bold text-xs btn-press">My Turfs</button>
          </div>

          <!-- KPI Cards Grid -->
          <div class="px-4 grid grid-cols-2 gap-3.5">
            <div class="p-4 bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl space-y-1 shadow-sm">
              <span class="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Revenue (Today)</span>
              <h2 class="text-xl font-extrabold text-turf-500">₹${stats.revenue.today}</h2>
              <span class="text-[8px] text-gray-400 font-semibold block">Total: ₹${stats.revenue.total}</span>
            </div>

            <div class="p-4 bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl space-y-1 shadow-sm">
              <span class="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Bookings (Today)</span>
              <h2 class="text-xl font-extrabold text-white">${stats.bookings.today}</h2>
              <span class="text-[8px] text-gray-400 font-semibold block">Total: ${stats.bookings.total}</span>
            </div>
          </div>

          <!-- Quick Action triggers -->
          <div class="px-4 grid grid-cols-4 gap-2">
            <button onclick="window.location.hash='#/owner/turf/new'" class="py-2.5 px-2 bg-turf-500 text-navy font-bold rounded-xl text-[9px] shadow-lg shadow-turf-500/10 btn-press flex flex-col items-center justify-center gap-1">
              <i data-lucide="plus" class="w-4 h-4"></i> Add Turf
            </button>
            <button id="btn-quick-pricing" class="py-2.5 px-2 bg-gray-50 dark:bg-navy-light border border-gray-100 dark:border-white/5 text-gray-700 dark:text-gray-250 font-bold rounded-xl text-[9px] btn-press flex flex-col items-center justify-center gap-1">
              <i data-lucide="percent" class="w-4 h-4 text-accent"></i> Pricing
            </button>
            <button onclick="window.location.hash='#/owner/bookings'" class="py-2.5 px-2 bg-gray-50 dark:bg-navy-light border border-gray-100 dark:border-white/5 text-gray-700 dark:text-gray-250 font-bold rounded-xl text-[9px] btn-press flex flex-col items-center justify-center gap-1">
              <i data-lucide="calendar" class="w-4 h-4"></i> Bookings
            </button>
            <button onclick="window.location.hash='#/owner/analytics'" class="py-2.5 px-2 bg-gray-50 dark:bg-navy-light border border-gray-100 dark:border-white/5 text-gray-700 dark:text-gray-250 font-bold rounded-xl text-[9px] btn-press flex flex-col items-center justify-center gap-1">
              <i data-lucide="bar-chart-2" class="w-4 h-4 text-turf-500"></i> Analytics
            </button>
          </div>

          <!-- Revenue Trend Chart -->
          <div class="px-4">
            <div class="bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 p-4 rounded-3xl space-y-3 shadow-sm">
              <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wide">Revenue Trend (Last 7 Days)</h3>
              <div class="h-44 w-full">
                <canvas id="owner-revenue-chart"></canvas>
              </div>
            </div>
          </div>

          <!-- Recent Bookings ledger -->
          <div class="px-4 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider">Recent Activity</h3>
              <button onclick="window.location.hash='#/owner/bookings'" class="text-[10px] font-bold text-turf-500 hover:underline btn-press">See All</button>
            </div>

            <div class="space-y-2.5">
              ${stats.recentBookings.length === 0 ? `
                <div class="text-center py-6 bg-gray-50 dark:bg-navy-light/10 border border-gray-100 dark:border-white/5 rounded-2xl">
                  <span class="text-2xl">📅</span>
                  <p class="text-xs text-gray-500 dark:text-gray-400 font-semibold mt-1">No bookings recorded yet.</p>
                </div>
              ` : stats.recentBookings.map(b => `
                <div class="p-3 bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-2xl flex items-center justify-between text-xs btn-press" onclick="window.location.hash='#/booking/${b.id}/detail'">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-navy flex items-center justify-center text-lg">⚽</div>
                    <div>
                      <h4 class="font-bold truncate max-w-[120px]">${b.playerName}</h4>
                      <p class="text-[9px] text-gray-500 mt-0.5">${b.dateKey} • ${(b.selectedSlots || [])[0] || '—'}</p>
                    </div>
                  </div>
                  <div class="text-right space-y-1">
                    <span class="font-bold text-turf-500">₹${b.pricing.total}</span>
                    <span class="block text-[8px] px-2 py-0.5 rounded-full capitalize text-center text-navy font-bold bg-turf-500">${b.status}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

        </div>

        <!-- Floating QR Scanner Button -->
        <button class="fab animate-bounce-in" id="btn-owner-scan" title="Scan Ticket QR">
          <i data-lucide="scan-line" class="w-6 h-6"></i>
        </button>
      `;

      if (window.lucide) window.lucide.createIcons();

      const quickPricingBtn = document.getElementById('btn-quick-pricing');
      if (quickPricingBtn) {
        quickPricingBtn.onclick = () => {
          showTurfSelector();
        };
      }

      const scanBtn = document.getElementById('btn-owner-scan');
      if (scanBtn) {
        scanBtn.onclick = () => {
          scannerService.openScanner(profile.uid, loadDashboard);
        };
      }
    };

    loadDashboard();

    return () => {
      if (activeChart) activeChart.destroy();
    };
  }
};

export default OwnerDashboardPage.render;
