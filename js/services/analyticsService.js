// ─── Analytics & Reports Service ──────────────────────────────────────────────
import { dbGet } from '../config/firebase.js';
import { turfService } from './turfService.js';
import { bookingService } from './bookingService.js';
import { BOOKING_STATUS } from '../config/constants.js';

export const analyticsService = {
  /** Fetch dashboard stats for an owner across all their turfs */
  async getOwnerDashboardStats(ownerId) {
    const turfs = await turfService.getTurfsByOwner(ownerId);
    const turfIds = turfs.map(t => t.id);

    // Get all bookings across these turfs
    const bookingPromises = turfIds.map(id => bookingService.getTurfBookings(id));
    const allBookingsNested = await Promise.all(bookingPromises);
    const bookings = allBookingsNested.flat();

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    let totalRevenue = 0;
    let todayRevenue = 0;
    let totalBookingsCount = bookings.length;
    let todayBookingsCount = 0;
    let pendingApprovalsCount = turfs.filter(t => t.status === 'pending').length;

    bookings.forEach(b => {
      const isConfirmedOrCompleted = b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.COMPLETED;
      if (!isConfirmedOrCompleted) return;

      const revenue = Number(b.pricing?.paidAmount || b.pricing?.advanceDue || 0);
      totalRevenue += revenue;

      if (b.dateKey === todayStr) {
        todayBookingsCount++;
        todayRevenue += revenue;
      }
    });

    return {
      revenue: {
        total: totalRevenue,
        today: todayRevenue
      },
      bookings: {
        total: totalBookingsCount,
        today: todayBookingsCount
      },
      activeTurfs: turfs.filter(t => t.status === 'active').length,
      pendingTurfs: pendingApprovalsCount,
      recentBookings: bookings.slice(0, 5) // Return top 5 recent bookings
    };
  },

  /** Get daily revenue stats for a turf over a range (e.g. 7 days) */
  async getRevenueTimeSeries(ownerId, daysRange = 7) {
    const turfs = await turfService.getTurfsByOwner(ownerId);
    const turfIds = turfs.map(t => t.id);
    const bookingPromises = turfIds.map(id => bookingService.getTurfBookings(id));
    const bookings = (await Promise.all(bookingPromises)).flat();

    const data = {};
    for (let i = daysRange - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      data[dateStr] = 0;
    }

    bookings.forEach(b => {
      const isConfirmedOrCompleted = b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.COMPLETED;
      if (isConfirmedOrCompleted && data[b.dateKey] !== undefined) {
        data[b.dateKey] += Number(b.pricing?.paidAmount || b.pricing?.advanceDue || 0);
      }
    });

    return {
      labels: Object.keys(data).map(k => k.split('-').slice(1).join('/')), // MM/DD
      values: Object.values(data)
    };
  },

  /** Get breakdown of bookings by sport type */
  async getBookingsBySport(ownerId) {
    const turfs = await turfService.getTurfsByOwner(ownerId);
    const turfIds = turfs.map(t => t.id);
    const bookingPromises = turfIds.map(id => bookingService.getTurfBookings(id));
    const bookings = (await Promise.all(bookingPromises)).flat();

    const breakdown = {};
    bookings.forEach(b => {
      if (b.status !== BOOKING_STATUS.CANCELLED) {
        breakdown[b.sport] = (breakdown[b.sport] || 0) + 1;
      }
    });

    return {
      labels: Object.keys(breakdown).map(s => s.charAt(0).toUpperCase() + s.slice(1)),
      values: Object.values(breakdown)
    };
  },

  /** Get peak hours distribution data (24-hour slots frequency) */
  async getPeakHours(ownerId) {
    const turfs = await turfService.getTurfsByOwner(ownerId);
    const turfIds = turfs.map(t => t.id);
    const bookingPromises = turfIds.map(id => bookingService.getTurfBookings(id));
    const bookings = (await Promise.all(bookingPromises)).flat();

    const hourlyCounts = Array(24).fill(0);
    bookings.forEach(b => {
      if (b.status === BOOKING_STATUS.CANCELLED) return;
      
      (b.selectedSlots || []).forEach(slotKey => {
        const hour = parseInt(slotKey.split(':')[0], 10);
        if (!isNaN(hour) && hour >= 0 && hour < 24) {
          hourlyCounts[hour]++;
        }
      });
    });

    const labels = Array.from({ length: 24 }, (_, i) => {
      const suffix = i >= 12 ? 'PM' : 'AM';
      const h12 = i % 12 || 12;
      return `${h12}${suffix}`;
    });

    return {
      labels,
      values: hourlyCounts
    };
  },

  /** Get platform stats for admin dashboard */
  async getPlatformStats() {
    const searchIndex = await dbGet('search_index') || {};
    const turfs = Object.values(searchIndex);

    const users = await dbGet('users') || {};
    const userProfiles = Object.values(users).map(u => u.profile).filter(Boolean);

    const bookingsMap = await dbGet('bookings') || {};
    const bookings = Object.values(bookingsMap);

    let totalRevenue = 0;
    bookings.forEach(b => {
      if (b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.COMPLETED) {
        totalRevenue += Number(b.pricing?.paidAmount || b.pricing?.advanceDue || 0);
      }
    });

    return {
      totalRevenue,
      totalBookings: bookings.length,
      totalTurfs: turfs.length,
      totalUsers: userProfiles.length,
      pendingApprovals: turfs.filter(t => t.status === 'pending').length
    };
  }
};

export default analyticsService;
