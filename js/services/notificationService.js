// ─── Notification Service ────────────────────────────────────────────────────
import { dbGet, dbSet, dbUpdate, dbListen, generateKey } from '../config/firebase.js';
import { store } from '../store/store.js';

export const notificationService = {
  /** Send a new notification to a specific user */
  async sendNotification(uid, { title, message, type = 'system', redirectUrl = '' }) {
    const notifId = generateKey(`users/${uid}/notifications`);
    const notification = {
      id: notifId,
      title,
      message,
      type,
      redirectUrl,
      isRead: false,
      createdAt: firebase.database.ServerValue.TIMESTAMP
    };

    await dbSet(`users/${uid}/notifications/${notifId}`, notification);
    return notifId;
  },

  /** Fetch notifications for a user */
  async getNotifications(uid) {
    const notifMap = await dbGet(`users/${uid}/notifications`) || {};
    return Object.values(notifMap).sort((a, b) => b.createdAt - a.createdAt);
  },

  /** Mark a single notification as read */
  async markAsRead(uid, notifId) {
    return dbUpdate(`users/${uid}/notifications/${notifId}`, { isRead: true });
  },

  /** Mark all notifications for a user as read */
  async markAllAsRead(uid) {
    const notifMap = await dbGet(`users/${uid}/notifications`) || {};
    const updates = {};
    Object.keys(notifMap).forEach(id => {
      updates[`users/${uid}/notifications/${id}/isRead`] = true;
    });
    if (Object.keys(updates).length > 0) {
      await dbUpdate('/', updates);
    }
  },

  /** Real-time subscription to notifications */
  listenToNotifications(uid, callback) {
    return dbListen(`users/${uid}/notifications`, (notifMap) => {
      const list = Object.values(notifMap || {}).sort((a, b) => b.createdAt - a.createdAt);
      const unreadCount = list.filter(n => !n.isRead).length;

      // Update store state directly
      store.batch({
        notifications: list,
        unreadNotifCount: unreadCount
      });

      if (callback) callback(list, unreadCount);
    });
  }
};

export default notificationService;
