// ─── Booking Service ─────────────────────────────────────────────────────────
import { 
  dbGet, 
  dbSet, 
  dbUpdate, 
  dbMultiUpdate, 
  dbListen, 
  generateKey, 
  serverTimestamp 
} from '../config/firebase.js';
import { slotService } from './slotService.js';
import { BOOKING_STATUS, PAYMENT_STATUS, SLOT_STATUS } from '../config/constants.js';

export const bookingService = {
  /** Create a new booking and update the database atomically */
  async createBooking(bookingData) {
    const bookingId = generateKey('bookings');
    
    // Generate readable booking number: TM-YYYYMMDD-XXXX (last 4 of unique ID)
    const dateObj = new Date();
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const bookingNo = `TM-${year}${month}${day}-${bookingId.slice(-4).toUpperCase()}`;

    const newBooking = {
      ...bookingData,
      id: bookingId,
      bookingNo,
      status: BOOKING_STATUS.PENDING_PAYMENT,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    const updates = {};
    // 1. Save detailed booking object
    updates[`bookings/${bookingId}`] = newBooking;
    
    // 2. Index under user profile
    updates[`user_bookings/${bookingData.userId}/${bookingId}`] = true;
    
    // 3. Index under turf listings
    updates[`turf_bookings/${bookingData.turfId}/${bookingId}`] = true;

    // Slots remain locked (LOCKED) until payment is confirmed or venue payment is selected.

    await dbMultiUpdate(updates);
    return newBooking;
  },

  /** Cancel a booking and release its slots */
  async cancelBooking(bookingId, reason = 'Cancelled by user') {
    const booking = await this.getBookingById(bookingId);
    if (!booking) throw new Error('Booking not found');

    const cancelReason = (typeof reason === 'object' && reason.adminForce)
      ? 'Cancelled by administrator'
      : (typeof reason === 'string' ? reason : 'Cancelled');

    const updates = {};
    // 1. Update booking status
    updates[`bookings/${bookingId}/status`] = BOOKING_STATUS.CANCELLED;
    updates[`bookings/${bookingId}/cancelReason`] = cancelReason;
    updates[`bookings/${bookingId}/paymentStatus`] = PAYMENT_STATUS.REFUNDED;
    updates[`bookings/${bookingId}/updatedAt`] = serverTimestamp();

    // 2. Release slots back to available
    const { turfId, dateKey, sport, courtIndex, selectedSlots } = booking;
    selectedSlots.forEach(slotKey => {
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/status`] = SLOT_STATUS.AVAILABLE;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/bookedBy`] = null;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/bookingId`] = null;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/lockedBy`] = null;
      updates[`slots/${turfId}/${dateKey}/${sport}/${courtIndex}/${slotKey}/lockExpires`] = null;
    });

    await dbMultiUpdate(updates);
    return true;
  },

  /** Fetch a single booking by ID */
  async getBookingById(bookingId) {
    return dbGet(`bookings/${bookingId}`);
  },

  /** Fetch all bookings */
  async getAllBookings() {
    const bookingsData = await dbGet('bookings') || {};
    return Object.values(bookingsData);
  },

  /** Fetch bookings for a specific user, filtered by status */
  async getUserBookings(userId, statusFilter = null) {
    const userBookingsIndex = await dbGet(`user_bookings/${userId}`) || {};
    const bookingIds = Object.keys(userBookingsIndex);
    
    const promises = bookingIds.map(id => this.getBookingById(id));
    const bookings = await Promise.all(promises);
    
    // Sort by date/time (newest first)
    const validBookings = bookings.filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);

    if (statusFilter) {
      return validBookings.filter(b => b.status === statusFilter);
    }
    // By default, exclude pending_payment draft bookings
    return validBookings.filter(b => b.status !== BOOKING_STATUS.PENDING_PAYMENT);
  },

  /** Fetch all bookings for a single turf */
  async getTurfBookings(turfId) {
    const turfBookingsIndex = await dbGet(`turf_bookings/${turfId}`) || {};
    const bookingIds = Object.keys(turfBookingsIndex);

    const promises = bookingIds.map(id => this.getBookingById(id));
    const bookings = await Promise.all(promises);
    return bookings
      .filter(Boolean)
      .filter(b => b.status !== BOOKING_STATUS.PENDING_PAYMENT)
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  /** Mark booking as completed */
  async markAsCompleted(bookingId) {
    return dbUpdate(`bookings/${bookingId}`, {
      status: BOOKING_STATUS.COMPLETED,
      updatedAt: serverTimestamp()
    });
  },

  /** Real-time subscription to user's bookings */
  listenToUserBookings(userId, callback) {
    return dbListen(`user_bookings/${userId}`, async (userBookingsIndex) => {
      if (!userBookingsIndex) {
        callback([]);
        return;
      }
      const bookingIds = Object.keys(userBookingsIndex);
      const promises = bookingIds.map(id => this.getBookingById(id));
      const bookings = await Promise.all(promises);
      callback(
        bookings
          .filter(Boolean)
          .filter(b => b.status !== BOOKING_STATUS.PENDING_PAYMENT)
          .sort((a, b) => b.createdAt - a.createdAt)
      );
    });
  }
};

export default bookingService;
