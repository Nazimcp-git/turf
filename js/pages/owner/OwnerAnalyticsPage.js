// ─── Owner Analytics Page ────────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';

import { analyticsService } from '../../services/analyticsService.js';
import { store } from '../../store/store.js';

export const OwnerAnalyticsPage = {
  async render(container) {
    let loading = true;
    let revenueData = null;
    let sportData = null;
    let peakData = null;

    let charts = [];

    const profile = store.get('userProfile');

    const loadAnalytics = async () => {
      loading = true;
      renderHtml();
      try {
        revenueData = await analyticsService.getRevenueTimeSeries(profile.uid, 7);
        sportData = await analyticsService.getBookingsBySport(profile.uid);
        peakData = await analyticsService.getPeakHours(profile.uid);
      } catch (err) {
        toast.error('Failed to aggregate analytics.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
        if (revenueData && sportData && peakData) {
          initCharts();
        }
      }
    };

    const initCharts = () => {
      // Clear previous charts
      charts.forEach(c => c.destroy());
      charts = [];

      const config = {
        color: '#9CA3AF',
        gridColor: 'rgba(255, 255, 255, 0.05)'
      };

      // 1. Revenue Line Chart
      const revCtx = document.getElementById('analytics-revenue-chart');
      if (revCtx && window.Chart) {
        const c1 = new window.Chart(revCtx, {
          type: 'line',
          data: {
            labels: revenueData.labels,
            datasets: [{
              label: 'Revenue',
              data: revenueData.values,
              borderColor: '#00C47D',
              backgroundColor: 'rgba(0, 196, 125, 0.1)',
              fill: true,
              tension: 0.3,
              borderWidth: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: { grid: { color: config.gridColor }, ticks: { color: config.color, font: { size: 9 } } },
              x: { grid: { display: false }, ticks: { color: config.color, font: { size: 9 } } }
            }
          }
        });
        charts.push(c1);
      }

      // 2. Bookings by Sport Doughnut
      const sportCtx = document.getElementById('analytics-sport-chart');
      if (sportCtx && window.Chart) {
        const c2 = new window.Chart(sportCtx, {
          type: 'doughnut',
          data: {
            labels: sportData.labels,
            datasets: [{
              data: sportData.values,
              backgroundColor: ['#22C55E', '#3B82F6', '#A855F7', '#F97316', '#EAB308'],
              borderWidth: 0
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'right',
                labels: { color: '#9CA3AF', font: { size: 9 } }
              }
            }
          }
        });
        charts.push(c2);
      }

      // 3. Peak Hours Bar
      const peakCtx = document.getElementById('analytics-peak-chart');
      if (peakCtx && window.Chart) {
        const c3 = new window.Chart(peakCtx, {
          type: 'bar',
          data: {
            labels: peakData.labels.slice(6, 22), // 6 AM to 10 PM
            datasets: [{
              label: 'Bookings Count',
              data: peakData.values.slice(6, 22),
              backgroundColor: '#3B82F6',
              borderRadius: 4
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: { grid: { color: config.gridColor }, ticks: { color: config.color, font: { size: 9 }, stepSize: 1 } },
              x: { grid: { display: false }, ticks: { color: config.color, font: { size: 9 } } }
            }
          }
        });
        charts.push(c3);
      }
    };

    const renderHtml = () => {
      if (loading && !revenueData) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Running reports aggregates...' });
        return;
      }

      container.innerHTML = `
        <div class="space-y-6 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto animate-fade-in">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.history.back()">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">Analytics Suite</h1>
            <div class="w-10"></div>
          </div>

          <!-- Section 1: Revenue Line -->
          <div class="px-4">
            <div class="bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 p-4 rounded-3xl space-y-3.5 shadow-sm">
              <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wide">Revenue Trend</h3>
              <div class="h-44 w-full">
                <canvas id="analytics-revenue-chart"></canvas>
              </div>
            </div>
          </div>

          <!-- Section 2: Sport Share Doughnut -->
          <div class="px-4">
            <div class="bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 p-4 rounded-3xl space-y-3.5 shadow-sm">
              <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wide">Sports Distribution</h3>
              <div class="h-44 w-full">
                <canvas id="analytics-sport-chart"></canvas>
              </div>
            </div>
          </div>

          <!-- Section 3: Peak Hours Bar -->
          <div class="px-4">
            <div class="bg-white dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 p-4 rounded-3xl space-y-3.5 shadow-sm">
              <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wide">Peak Slot Hours</h3>
              <div class="h-44 w-full">
                <canvas id="analytics-peak-chart"></canvas>
              </div>
            </div>
          </div>

        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
    };

    loadAnalytics();

    return () => {
      charts.forEach(c => c.destroy());
    };
  }
};

export default OwnerAnalyticsPage.render;
