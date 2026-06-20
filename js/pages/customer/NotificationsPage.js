// ─── Customer Notifications Page ──────────────────────────────────────────────
import { EmptyState } from '../ui/EmptyState.js';
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';

import { notificationService } from '../../services/notificationService.js';
import { store } from '../../store/store.js';

export const NotificationsPage = {
  async render(container) {
    let loading = true;
    let notifications = [];
    const profile = store.get('userProfile');

    if (!profile) {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
          <span class="text-6xl">🔒</span>
          <h2 class="text-lg font-bold">Please Login to view Notifications</h2>
          <button onclick="window.location.hash='#/auth'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press">Sign In</button>
        </div>
      `;
      return;
    }

    const loadNotifications = async () => {
      loading = true;
      renderHtml();
      try {
        notifications = await notificationService.getNotifications(profile.uid);
      } catch (err) {
        toast.error('Failed to load notifications list.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const handleMarkAllRead = async () => {
      try {
        await notificationService.markAllAsRead(profile.uid);
        toast.success('All marked as read.');
        loadNotifications();
      } catch (e) {
        toast.error('Operation failed.');
      }
    };

    const handleNotificationClick = async (notif) => {
      if (!notif.isRead) {
        await notificationService.markAsRead(profile.uid, notif.id);
      }
      if (notif.redirectUrl) {
        window.location.hash = notif.redirectUrl;
      } else {
        loadNotifications();
      }
    };

    const groupNotifications = (list) => {
      const now = new Date();
      const todayStr = now.toLocaleDateString();
      
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const yesterdayStr = yesterday.toLocaleDateString();

      const groups = {
        today: [],
        yesterday: [],
        older: []
      };

      list.forEach(n => {
        const notifDate = new Date(n.createdAt).toLocaleDateString();
        if (notifDate === todayStr) {
          groups.today.push(n);
        } else if (notifDate === yesterdayStr) {
          groups.yesterday.push(n);
        } else {
          groups.older.push(n);
        }
      });

      return groups;
    };

    const renderHtml = () => {
      if (loading && notifications.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading alerts...' });
        return;
      }

      const groups = groupNotifications(notifications);
      const hasUnread = notifications.some(n => !n.isRead);

      container.innerHTML = `
        <div class="space-y-4 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <h1 class="text-base font-extrabold">Notifications</h1>
            ${hasUnread ? `
              <button class="text-xs font-bold text-turf-500 hover:underline btn-press" id="btn-mark-all-read">Mark all read</button>
            ` : ''}
          </div>

          <!-- Content List -->
          <div class="px-4 space-y-6">
            ${notifications.length === 0 ? renderEmptyState() : `
              ${groups.today.length ? renderGroupSection('Today', groups.today) : ''}
              ${groups.yesterday.length ? renderGroupSection('Yesterday', groups.yesterday) : ''}
              ${groups.older.length ? renderGroupSection('Older', groups.older) : ''}
            `}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderGroupSection = (title, list) => `
      <div class="space-y-3">
        <h3 class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">${title}</h3>
        <div class="space-y-2.5">
          ${list.map(n => `
            <div class="flex gap-3.5 p-4 bg-white dark:bg-navy-light/30 border ${n.isRead ? 'border-gray-100 dark:border-white/5' : 'border-turf-500/20 bg-turf-500/5'} rounded-2xl cursor-pointer hover:border-turf-500/30 transition-all btn-press" data-notif-id="${n.id}">
              <div class="w-10 h-10 rounded-xl bg-navy flex items-center justify-center text-lg flex-shrink-0">
                ${n.type === 'booking_confirm' ? '⚽' : n.type === 'booking_cancel' ? '❌' : '🔔'}
              </div>
              <div class="flex-1 min-w-0 space-y-0.5">
                <div class="flex items-center justify-between gap-2">
                  <h4 class="text-xs font-bold truncate ${n.isRead ? 'text-gray-900 dark:text-white' : 'text-turf-500'}">${n.title}</h4>
                  ${!n.isRead ? `<span class="w-1.5 h-1.5 bg-turf-500 rounded-full flex-shrink-0"></span>` : ''}
                </div>
                <p class="text-[10px] text-gray-500 dark:text-gray-400 font-semibold leading-relaxed line-clamp-2">${n.message}</p>
                <span class="text-[8px] text-gray-500 font-bold block pt-1">${new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const renderEmptyState = () => EmptyState.render({
      type: 'no-results',
      title: 'Inbox Empty',
      desc: 'No new notifications! Any confirmations, offers, or reminders will be cataloged here.'
    });

    const bindEvents = () => {
      // Mark all read click
      const markBtn = document.getElementById('btn-mark-all-read');
      if (markBtn) {
        markBtn.onclick = handleMarkAllRead;
      }

      // Notification cards clicks
      container.querySelectorAll('[data-notif-id]').forEach(card => {
        card.onclick = () => {
          const id = card.getAttribute('data-notif-id');
          const notif = notifications.find(n => n.id === id);
          if (notif) {
            handleNotificationClick(notif);
          }
        };
      });
    };

    loadNotifications();

    return () => {};
  }
};

export default NotificationsPage.render;
