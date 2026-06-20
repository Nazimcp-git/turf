// ─── Admin All Users Page ─────────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { EmptyState } from '../ui/EmptyState.js';
import { Confirm } from '../ui/Confirm.js';
import { toast } from '../../components/ui/Toast.js';

import { userService } from '../../services/userService.js';

export const AllUsersPage = {
  async render(container) {
    let loading = true;
    let users = [];
    let filterRole = '';
    let searchQuery = '';
    let page = 0;
    const PER_PAGE = 20;

    const loadUsers = async () => {
      loading = true;
      renderHtml();
      try {
        users = await userService.getAllUsers();
      } catch (err) {
        toast.error('Failed to load users.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const getFiltered = () => {
      let result = [...users];
      if (filterRole) result = result.filter(u => u.role === filterRole);
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        result = result.filter(u => (u.name || '').toLowerCase().includes(q) || (u.phone || '').includes(q) || (u.email || '').toLowerCase().includes(q));
      }
      return result;
    };

    const handleChangeRole = (userId, newRole) => {
      Confirm.show({
        title: `Change role to ${newRole}?`,
        message: `This user will gain ${newRole}-level permissions.`,
        confirmText: 'Confirm',
        onConfirm: async () => {
          try {
            await userService.updateUserRole(userId, newRole);
            toast.success(`Role updated to ${newRole}.`);
            const idx = users.findIndex(u => u.id === userId);
            if (idx !== -1) users[idx].role = newRole;
            renderHtml();
          } catch (e) {
            toast.error('Role update failed.');
          }
        }
      });
    };

    const handleBan = (userId, userName) => {
      Confirm.show({
        title: 'Ban User?',
        message: `"${userName}" will be banned from the platform.`,
        confirmText: 'Ban User',
        onConfirm: async () => {
          try {
            await userService.banUser(userId, true);
            toast.success('User banned.');
            const idx = users.findIndex(u => u.id === userId);
            if (idx !== -1) users[idx].isBanned = true;
            renderHtml();
          } catch (e) {
            toast.error('Ban failed.');
          }
        }
      });
    };

    const handleUnban = async (userId) => {
      try {
        await userService.banUser(userId, false);
        toast.success('User unbanned.');
        const idx = users.findIndex(u => u.id === userId);
        if (idx !== -1) users[idx].isBanned = false;
        renderHtml();
      } catch (e) {
        toast.error('Unban failed.');
      }
    };

    const renderHtml = () => {
      if (loading && users.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading users...' });
        return;
      }

      const filtered = getFiltered();
      const paginated = filtered.slice(0, (page + 1) * PER_PAGE);
      const hasMore = paginated.length < filtered.length;
      const roleCounts = { all: users.length, customer: 0, owner: 0, admin: 0 };
      users.forEach(u => { if (roleCounts[u.role] !== undefined) roleCounts[u.role]++; });

      container.innerHTML = `
        <div class="space-y-4 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/admin/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">All Users (${users.length})</h1>
            <div class="w-10"></div>
          </div>

          <!-- Search -->
          <div class="px-4">
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="search" class="w-4 h-4 text-gray-500"></i></span>
              <input type="text" id="admin-user-search" value="${searchQuery}" placeholder="Search by name, phone or email..." class="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-navy-light border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-500"/>
            </div>
          </div>

          <!-- Role Filter Chips -->
          <div class="px-4 flex gap-2 overflow-x-auto scrollbar-none">
            ${['', 'customer', 'owner', 'admin'].map(r => {
              const label = r === '' ? 'All' : r.charAt(0).toUpperCase() + r.slice(1);
              const count = r === '' ? roleCounts.all : roleCounts[r];
              const isActive = filterRole === r;
              return `<button class="px-3 py-1.5 rounded-full text-[10px] font-bold btn-press flex-shrink-0 whitespace-nowrap ${isActive ? 'bg-turf-500 text-navy' : 'bg-gray-100 dark:bg-navy-light/40 text-gray-600 dark:text-gray-400 border border-gray-100 dark:border-white/5'}" data-role-filter="${r}">${label} (${count})</button>`;
            }).join('')}
          </div>

          <!-- Users List -->
          <div class="px-4 space-y-2">
            ${paginated.length === 0 ? EmptyState.render({ type: 'no-results', title: 'No Users Found', desc: 'Adjust your search or filter.' }) : paginated.map(u => {
              const roleColors = { admin: '#EF4444', owner: '#A855F7', customer: '#3B82F6' };
              const rc = roleColors[u.role] || '#9CA3AF';
              const initials = (u.name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
              return `
                <div class="p-3.5 bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-2xl shadow-sm">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs text-white flex-shrink-0" style="background:${rc}">
                      ${u.photoURL ? `<img src="${u.photoURL}" class="w-full h-full rounded-xl object-cover"/>` : initials}
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center gap-2">
                        <h4 class="text-xs font-bold truncate">${u.name || 'Unknown'}</h4>
                        ${u.isBanned ? '<span class="px-1.5 py-0.5 bg-red-500/10 text-red-500 text-[8px] font-bold rounded-full">BANNED</span>' : ''}
                      </div>
                      <p class="text-[9px] text-gray-500 font-semibold truncate">${u.phone || u.email || '—'}</p>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[8px] font-bold uppercase border flex-shrink-0" style="color:${rc};border-color:${rc}30;background:${rc}10">${u.role}</span>
                  </div>
                  <div class="flex gap-2 mt-3 pt-2 border-t border-gray-50 dark:border-white/5 text-[9px] font-bold">
                    <select class="flex-1 py-1.5 bg-gray-50 dark:bg-navy/30 border border-gray-100 dark:border-white/5 rounded-xl text-[9px] font-bold text-gray-600 dark:text-gray-300" data-action="role-change" data-id="${u.id}">
                      <option value="" disabled selected>Change role</option>
                      ${['customer', 'owner', 'admin'].filter(r => r !== u.role).map(r => `<option value="${r}">${r.charAt(0).toUpperCase() + r.slice(1)}</option>`).join('')}
                    </select>
                    ${u.isBanned ? `
                      <button class="py-1.5 px-3 rounded-xl bg-turf-500/10 text-turf-500 btn-press" data-action="unban" data-id="${u.id}">Unban</button>
                    ` : `
                      <button class="py-1.5 px-3 rounded-xl bg-red-500/10 text-red-500 btn-press" data-action="ban" data-id="${u.id}" data-name="${u.name || 'user'}">Ban</button>
                    `}
                  </div>
                </div>
              `;
            }).join('')}
            ${hasMore ? `
              <button class="w-full py-3 mt-2 bg-gray-50 dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl text-[10px] font-bold text-turf-500 btn-press" data-action="load-more">Load More</button>
            ` : ''}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      document.getElementById('admin-user-search')?.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        page = 0;
        renderHtml();
      });

      container.querySelectorAll('[data-role-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
          filterRole = btn.dataset.roleFilter;
          page = 0;
          renderHtml();
        });
      });

      container.querySelectorAll('[data-action="role-change"]').forEach(sel => {
        sel.addEventListener('change', (e) => {
          handleChangeRole(sel.dataset.id, e.target.value);
        });
      });

      container.addEventListener('click', (e) => {
        const ban = e.target.closest('[data-action="ban"]');
        if (ban) { handleBan(ban.dataset.id, ban.dataset.name); return; }
        const unban = e.target.closest('[data-action="unban"]');
        if (unban) { handleUnban(unban.dataset.id); return; }
        const more = e.target.closest('[data-action="load-more"]');
        if (more) { page++; renderHtml(); }
      });
    };

    loadUsers();
    return () => {};
  }
};

export default AllUsersPage.render;
