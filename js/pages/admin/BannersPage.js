// ─── Admin Banners Manager Page ───────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { EmptyState } from '../ui/EmptyState.js';
import { Confirm } from '../ui/Confirm.js';
import { toast } from '../../components/ui/Toast.js';
import { store } from '../../store/store.js';

// Banner data is stored at RTDB /banners
const BANNERS_REF = 'banners';

const getBannersRef = () => {
  const db = window.firebase?.database?.();
  return db ? db.ref(BANNERS_REF) : null;
};

export const BannersPage = {
  async render(container) {
    let loading = true;
    let banners = [];
    let editingId = null;

    const loadBanners = async () => {
      loading = true;
      renderHtml();
      try {
        const ref = getBannersRef();
        if (ref) {
          const snap = await ref.once('value');
          const data = snap.val() || {};
          banners = Object.entries(data).map(([id, b]) => ({ id, ...b })).sort((a, b) => (a.order || 0) - (b.order || 0));
        }
      } catch (err) {
        toast.error('Failed to load banners.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const saveBanner = async (formData) => {
      try {
        const ref = getBannersRef();
        if (!ref) throw new Error('No DB');
        const id = formData.id || ref.push().key;
        const payload = {
          title: formData.title || '',
          subtitle: formData.subtitle || '',
          imageUrl: formData.imageUrl || '',
          link: formData.link || '',
          isActive: formData.isActive !== false,
          order: parseInt(formData.order) || 0,
          bgColor: formData.bgColor || '#00C47D',
          updatedAt: Date.now()
        };
        await ref.child(id).set(payload);
        toast.success(editingId ? 'Banner updated!' : 'Banner created!');
        editingId = null;
        await loadBanners();
      } catch (e) {
        toast.error('Save failed.');
      }
    };

    const handleDelete = (bannerId, bannerTitle) => {
      Confirm.show({
        title: 'Delete Banner?',
        message: `"${bannerTitle}" will be permanently removed.`,
        confirmText: 'Delete',
        onConfirm: async () => {
          try {
            const ref = getBannersRef();
            if (ref) await ref.child(bannerId).remove();
            toast.success('Banner deleted.');
            await loadBanners();
          } catch (e) {
            toast.error('Deletion failed.');
          }
        }
      });
    };

    const handleToggleActive = async (bannerId, currentActive) => {
      try {
        const ref = getBannersRef();
        if (ref) await ref.child(bannerId).update({ isActive: !currentActive });
        toast.success(!currentActive ? 'Banner activated.' : 'Banner deactivated.');
        const idx = banners.findIndex(b => b.id === bannerId);
        if (idx !== -1) banners[idx].isActive = !currentActive;
        renderHtml();
      } catch (e) {
        toast.error('Update failed.');
      }
    };

    const renderHtml = () => {
      if (loading && banners.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading banners...' });
        return;
      }

      const editBanner = editingId ? banners.find(b => b.id === editingId) : null;

      container.innerHTML = `
        <div class="space-y-5 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/admin/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">Banner Manager</h1>
            <button class="p-2.5 rounded-xl bg-turf-500/10 btn-press" data-action="new-banner">
              <i data-lucide="plus" class="w-5 h-5 text-turf-500"></i>
            </button>
          </div>

          <!-- Banner Form (create/edit) -->
          <div id="banner-form" class="px-4 ${(!editingId && !document.getElementById('banner-form')?.classList.contains('show-form')) ? 'hidden' : ''}" style="display:${editingId !== null ? 'block' : 'none'}">
            <div class="p-4 bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-2xl space-y-3 shadow-sm">
              <h3 class="text-xs font-bold text-turf-500">${editBanner ? '✏️ Edit Banner' : '➕ New Banner'}</h3>
              <input type="text" id="bf-title" value="${editBanner?.title || ''}" placeholder="Banner title" class="w-full p-2.5 bg-gray-50 dark:bg-navy/30 border border-gray-100 dark:border-white/5 rounded-xl text-xs"/>
              <input type="text" id="bf-subtitle" value="${editBanner?.subtitle || ''}" placeholder="Subtitle / tagline" class="w-full p-2.5 bg-gray-50 dark:bg-navy/30 border border-gray-100 dark:border-white/5 rounded-xl text-xs"/>
              <input type="url" id="bf-image" value="${editBanner?.imageUrl || ''}" placeholder="Image URL" class="w-full p-2.5 bg-gray-50 dark:bg-navy/30 border border-gray-100 dark:border-white/5 rounded-xl text-xs"/>
              <input type="text" id="bf-link" value="${editBanner?.link || ''}" placeholder="Target link (e.g. #/explore)" class="w-full p-2.5 bg-gray-50 dark:bg-navy/30 border border-gray-100 dark:border-white/5 rounded-xl text-xs"/>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="text-[9px] text-gray-500 font-bold">BG Color</label>
                  <input type="color" id="bf-bgcolor" value="${editBanner?.bgColor || '#00C47D'}" class="w-full h-9 rounded-xl border border-gray-100 dark:border-white/5 cursor-pointer"/>
                </div>
                <div>
                  <label class="text-[9px] text-gray-500 font-bold">Sort Order</label>
                  <input type="number" id="bf-order" value="${editBanner?.order || 0}" class="w-full p-2.5 bg-gray-50 dark:bg-navy/30 border border-gray-100 dark:border-white/5 rounded-xl text-xs"/>
                </div>
              </div>
              <div class="flex gap-2 pt-1">
                <button class="flex-1 py-2.5 bg-turf-500 text-navy font-extrabold rounded-xl text-xs btn-press" data-action="save-banner">${editBanner ? 'Update' : 'Create'}</button>
                <button class="py-2.5 px-4 bg-gray-100 dark:bg-navy-light/40 text-gray-600 dark:text-gray-300 font-bold rounded-xl text-xs btn-press" data-action="cancel-form">Cancel</button>
              </div>
            </div>
          </div>

          <!-- Banners List -->
          <div class="px-4 space-y-3">
            ${banners.length === 0 ? EmptyState.render({ type: 'empty', title: 'No Banners Yet', desc: 'Create your first promotional banner for the home page.' }) : banners.map(b => `
              <div class="bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-2xl overflow-hidden shadow-sm ${b.isActive ? '' : 'opacity-50'}">
                <div class="h-24 relative" style="background:${b.bgColor || '#00C47D'}">
                  ${b.imageUrl ? `<img src="${b.imageUrl}" class="w-full h-full object-cover"/>` : ''}
                  <div class="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
                  <div class="absolute bottom-2 left-3 right-3">
                    <h4 class="text-xs font-extrabold text-white drop-shadow">${b.title || 'Untitled'}</h4>
                    ${b.subtitle ? `<p class="text-[9px] text-white/80 font-semibold">${b.subtitle}</p>` : ''}
                  </div>
                  <span class="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[8px] font-bold ${b.isActive ? 'bg-turf-500 text-navy' : 'bg-gray-500 text-white'}">${b.isActive ? 'ACTIVE' : 'INACTIVE'}</span>
                </div>
                <div class="p-3 flex items-center justify-between text-[9px] font-bold">
                  <span class="text-gray-500">Order: ${b.order || 0}</span>
                  <div class="flex gap-2">
                    <button class="px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-navy/30 btn-press text-gray-600 dark:text-gray-300" data-action="toggle-active" data-id="${b.id}" data-current="${b.isActive}">
                      ${b.isActive ? '🔴 Deactivate' : '🟢 Activate'}
                    </button>
                    <button class="px-2.5 py-1.5 rounded-lg bg-blue-500/10 text-blue-500 btn-press" data-action="edit-banner" data-id="${b.id}">✏️ Edit</button>
                    <button class="px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-500 btn-press" data-action="del-banner" data-id="${b.id}" data-title="${b.title}">🗑</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      container.addEventListener('click', (e) => {
        const newBtn = e.target.closest('[data-action="new-banner"]');
        if (newBtn) {
          editingId = null;
          const form = document.getElementById('banner-form');
          if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
          renderHtml();
          return;
        }
        const saveBtn = e.target.closest('[data-action="save-banner"]');
        if (saveBtn) {
          saveBanner({
            id: editingId,
            title: document.getElementById('bf-title')?.value,
            subtitle: document.getElementById('bf-subtitle')?.value,
            imageUrl: document.getElementById('bf-image')?.value,
            link: document.getElementById('bf-link')?.value,
            bgColor: document.getElementById('bf-bgcolor')?.value,
            order: document.getElementById('bf-order')?.value
          });
          return;
        }
        const cancelBtn = e.target.closest('[data-action="cancel-form"]');
        if (cancelBtn) { editingId = null; renderHtml(); return; }
        const editBtn = e.target.closest('[data-action="edit-banner"]');
        if (editBtn) { editingId = editBtn.dataset.id; renderHtml(); return; }
        const toggleBtn = e.target.closest('[data-action="toggle-active"]');
        if (toggleBtn) { handleToggleActive(toggleBtn.dataset.id, toggleBtn.dataset.current === 'true'); return; }
        const delBtn = e.target.closest('[data-action="del-banner"]');
        if (delBtn) { handleDelete(delBtn.dataset.id, delBtn.dataset.title); }
      });
    };

    loadBanners();
    return () => {};
  }
};

export default BannersPage.render;
