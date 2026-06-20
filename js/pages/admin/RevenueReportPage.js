// ─── Admin Revenue Report Page ────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';
import { analyticsService } from '../../services/analyticsService.js';

export const RevenueReportPage = {
  async render(container) {
    let loading = true;
    let revenueData = null;
    let activeChart = null;
    let period = 'monthly';

    const loadData = async () => {
      loading = true;
      renderHtml();
      try {
        revenueData = await analyticsService.getRevenueReport(period);
      } catch (err) {
        toast.error('Failed to load revenue data.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const renderHtml = () => {
      if (loading && !revenueData) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Generating revenue report...' });
        return;
      }

      const data = revenueData || {};
      const totalRevenue = data.totalRevenue || 0;
      const platformFee = data.platformFee || 0;
      const ownerPayouts = data.ownerPayouts || 0;
      const breakdown = data.breakdown || [];

      container.innerHTML = `
        <div class="space-y-5 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/admin/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">Revenue Report</h1>
            <div class="w-10"></div>
          </div>

          <!-- Period Selector -->
          <div class="px-4 flex gap-2">
            ${['weekly', 'monthly', 'yearly'].map(p => {
              const isActive = period === p;
              return `<button class="flex-1 py-2 rounded-xl text-[10px] font-bold btn-press ${isActive ? 'bg-turf-500 text-navy' : 'bg-gray-100 dark:bg-navy-light/40 text-gray-600 dark:text-gray-400 border border-gray-100 dark:border-white/5'}" data-period="${p}">${p.charAt(0).toUpperCase() + p.slice(1)}</button>`;
            }).join('')}
          </div>

          <!-- Revenue KPIs -->
          <div class="px-4 grid grid-cols-3 gap-2.5">
            <div class="p-3.5 bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border border-emerald-500/15 rounded-2xl text-center">
              <p class="text-[8px] text-gray-500 font-bold uppercase tracking-wider mb-1">Total Revenue</p>
              <h2 class="text-base font-extrabold text-emerald-500">₹${totalRevenue.toLocaleString()}</h2>
            </div>
            <div class="p-3.5 bg-gradient-to-br from-blue-500/10 to-blue-500/5 border border-blue-500/15 rounded-2xl text-center">
              <p class="text-[8px] text-gray-500 font-bold uppercase tracking-wider mb-1">Platform Fee</p>
              <h2 class="text-base font-extrabold text-blue-500">₹${platformFee.toLocaleString()}</h2>
            </div>
            <div class="p-3.5 bg-gradient-to-br from-purple-500/10 to-purple-500/5 border border-purple-500/15 rounded-2xl text-center">
              <p class="text-[8px] text-gray-500 font-bold uppercase tracking-wider mb-1">Owner Payout</p>
              <h2 class="text-base font-extrabold text-purple-500">₹${ownerPayouts.toLocaleString()}</h2>
            </div>
          </div>

          <!-- Revenue Chart -->
          <div class="px-4">
            <div class="p-4 bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-2xl shadow-sm">
              <h3 class="text-xs font-bold mb-3 text-gray-400">Revenue Trend</h3>
              <div class="h-48">
                <canvas id="revenue-chart-canvas"></canvas>
              </div>
            </div>
          </div>

          <!-- Top Earning Turfs -->
          <div class="px-4 space-y-3">
            <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider">Top Earning Venues</h3>
            ${(data.topTurfs || []).length === 0 ? `
              <p class="text-[10px] text-gray-400 font-semibold">No data yet for this period.</p>
            ` : (data.topTurfs || []).map((t, i) => `
              <div class="flex items-center gap-3 p-3 bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl shadow-sm">
                <div class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${i === 0 ? 'bg-amber-500/15 text-amber-500' : i === 1 ? 'bg-gray-400/15 text-gray-400' : i === 2 ? 'bg-orange-500/15 text-orange-500' : 'bg-gray-200 dark:bg-navy text-gray-400'}">${i + 1}</div>
                <div class="flex-1 min-w-0">
                  <h4 class="text-xs font-bold truncate">${t.name}</h4>
                  <p class="text-[9px] text-gray-500 font-semibold">${t.bookingCount || 0} bookings</p>
                </div>
                <span class="text-xs font-extrabold text-turf-500">₹${(t.revenue || 0).toLocaleString()}</span>
              </div>
            `).join('')}
          </div>

          <!-- Transaction Breakdown -->
          <div class="px-4 space-y-3">
            <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider">Breakdown by District</h3>
            ${breakdown.length === 0 ? `<p class="text-[10px] text-gray-400 font-semibold">No data available.</p>` : `
              <div class="bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-2xl overflow-hidden shadow-sm">
                ${breakdown.map((d, i) => {
                  const maxRev = Math.max(...breakdown.map(x => x.revenue || 1));
                  const pct = ((d.revenue || 0) / maxRev * 100).toFixed(0);
                  return `
                    <div class="flex items-center gap-3 p-3.5 ${i < breakdown.length - 1 ? 'border-b border-gray-50 dark:border-white/3' : ''}">
                      <div class="flex-1 min-w-0">
                        <h4 class="text-[10px] font-bold">${d.district || d.label || 'Other'}</h4>
                        <div class="mt-1.5 h-1.5 bg-gray-100 dark:bg-navy rounded-full overflow-hidden">
                          <div class="h-full bg-turf-500 rounded-full transition-all duration-500" style="width:${pct}%"></div>
                        </div>
                      </div>
                      <span class="text-[10px] font-bold text-gray-700 dark:text-gray-300 flex-shrink-0">₹${(d.revenue || 0).toLocaleString()}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      renderChart(data);
      bindEvents();
    };

    const renderChart = (data) => {
      const canvas = document.getElementById('revenue-chart-canvas');
      if (!canvas || typeof Chart === 'undefined') return;
      if (activeChart) activeChart.destroy();

      const labels = (data.chartLabels || []).length > 0 ? data.chartLabels : ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      const values = (data.chartValues || []).length > 0 ? data.chartValues : [0, 0, 0, 0];
      const isDark = document.documentElement.classList.contains('dark');

      activeChart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Revenue (₹)',
            data: values,
            backgroundColor: isDark ? 'rgba(0, 196, 125, 0.35)' : 'rgba(0, 196, 125, 0.2)',
            borderColor: '#00C47D',
            borderWidth: 2,
            borderRadius: 8,
            borderSkipped: false
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false }, ticks: { font: { size: 9, weight: 'bold' }, color: '#9CA3AF' } },
            y: { grid: { color: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }, ticks: { font: { size: 9 }, color: '#9CA3AF', callback: v => '₹' + v.toLocaleString() } }
          }
        }
      });
    };

    const bindEvents = () => {
      container.querySelectorAll('[data-period]').forEach(btn => {
        btn.addEventListener('click', () => {
          period = btn.dataset.period;
          loadData();
        });
      });
    };

    loadData();
    return () => { if (activeChart) activeChart.destroy(); };
  }
};

export default RevenueReportPage.render;
