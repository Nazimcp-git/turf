// ─── Customer Profile Page ───────────────────────────────────────────────────
import { Avatar } from '../../components/ui/Avatar.js';
import { Confirm } from '../ui/Confirm.js';
import { Modal } from '../ui/Modal.js';
import { toast } from '../../components/ui/Toast.js';
import { ImageUploader } from '../../components/ui/ImageUploader.js';

import { authService } from '../../services/authService.js';
import { userService } from '../../services/userService.js';
import { store } from '../../store/store.js';
import { LOYALTY_TIERS } from '../../config/constants.js';

export const ProfilePage = {
  async render(container) {
    const profile = store.get('userProfile');
    const user = store.get('currentUser');

    if (!profile) {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
          <span class="text-6xl">👤</span>
          <h2 class="text-lg font-bold">Please Login to view Profile</h2>
          <button onclick="window.location.hash='#/auth'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press">Sign In</button>
        </div>
      `;
      return;
    }

    const currentTheme = store.get('theme') || 'light';
    const loyaltyPoints = profile.loyaltyPoints || 0;
    
    // Determine loyalty tier
    let tierKey = 'bronze';
    if (loyaltyPoints >= LOYALTY_TIERS.platinum.threshold) tierKey = 'platinum';
    else if (loyaltyPoints >= LOYALTY_TIERS.gold.threshold) tierKey = 'gold';
    else if (loyaltyPoints >= LOYALTY_TIERS.silver.threshold) tierKey = 'silver';

    const tier = LOYALTY_TIERS[tierKey];

    const renderHtml = () => {
      container.innerHTML = `
        <div class="space-y-6 pb-24 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <h1 class="text-base font-extrabold">Profile Details</h1>
          </div>

          <!-- Avatar & Basic info section -->
          <div class="px-4 flex items-center gap-4">
            <div class="relative group cursor-pointer" id="avatar-trigger-upload">
              ${Avatar.render({ url: profile.avatar || '', name: profile.name, size: 'lg' })}
              <div class="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <i data-lucide="camera" class="w-5 h-5 text-white"></i>
              </div>
            </div>
            <div>
              <h2 class="text-base font-extrabold flex items-center gap-1.5">
                <span>${profile.name}</span>
                <span class="text-sm" title="${tier.label} Member">${tier.emoji}</span>
              </h2>
              <p class="text-xs text-gray-500 mt-0.5">${profile.email}</p>
              <p class="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-wide bg-gray-50 dark:bg-navy-light px-2.5 py-1 rounded-lg border border-gray-100 dark:border-white/5 inline-block">${profile.role}</p>
            </div>
          </div>

          <!-- Loyalty Card Design -->
          <div class="px-4">
            <div class="rounded-3xl p-5 bg-gradient-to-br from-navy-light to-navy border border-white/5 shadow-xl text-white relative overflow-hidden flex flex-col justify-between h-[150px]">
              <!-- Glow and card lines patterns -->
              <div class="absolute -right-8 -bottom-8 w-28 h-28 bg-turf-500/10 rounded-full blur-2xl"></div>
              
              <div class="flex justify-between items-start">
                <div class="flex flex-col">
                  <span class="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Loyalty Club</span>
                  <span class="text-sm font-extrabold text-turf-500 mt-0.5">${tier.label} Tier</span>
                </div>
                <span class="text-2xl">${tier.emoji}</span>
              </div>

              <div class="flex justify-between items-baseline pt-4">
                <div class="flex flex-col">
                  <span class="text-[9px] text-gray-500 font-bold uppercase">Balance Points</span>
                  <span class="text-2xl font-mono font-extrabold text-white mt-0.5">${loyaltyPoints}</span>
                </div>
                <!-- Mini progression bar to next tier -->
                ${renderTierProgression(loyaltyPoints, tierKey)}
              </div>
            </div>
          </div>

          <!-- Settings Option Links List -->
          <div class="px-4 space-y-2.5">
            <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider">General Settings</h3>
            
            <div class="bg-white dark:bg-navy-light/20 border border-gray-100 dark:border-white/5 rounded-3xl overflow-hidden divide-y divide-gray-100 dark:divide-white/5 shadow-sm">
              
              <!-- Edit Profile -->
              <button class="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors btn-press text-left text-xs font-bold" id="btn-edit-profile">
                <div class="flex items-center gap-3">
                  <i data-lucide="edit-3" class="w-4 h-4 text-turf-500"></i>
                  <span>Edit Profile Details</span>
                </div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-gray-500"></i>
              </button>

              <!-- Favorites Page -->
              <button class="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors btn-press text-left text-xs font-bold" onclick="window.location.hash='#/favorites'">
                <div class="flex items-center gap-3">
                  <i data-lucide="heart" class="w-4 h-4 text-red-500"></i>
                  <span>My Favorites Venues</span>
                </div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-gray-500"></i>
              </button>

              <!-- Theme Toggle -->
              <div class="flex items-center justify-between px-5 py-4 text-xs font-bold">
                <div class="flex items-center gap-3">
                  <i data-lucide="moon" class="w-4 h-4 text-purple-500"></i>
                  <span>Dark Mode Theme</span>
                </div>
                <button class="toggle-switch ${currentTheme === 'dark' ? 'active' : ''}" id="switch-theme"></button>
              </div>

              <!-- Switch Role Option if applicable -->
              ${profile.role !== 'customer' ? `
                <button class="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors btn-press text-left text-xs font-bold text-turf-500" 
                        onclick="window.location.hash='${profile.role === 'owner' ? '#/owner/dashboard' : '#/admin/dashboard'}'">
                  <div class="flex items-center gap-3">
                    <i data-lucide="shield" class="w-4 h-4 text-turf-500"></i>
                    <span>Go to Management Hub</span>
                  </div>
                  <i data-lucide="arrow-right" class="w-4 h-4 text-turf-500"></i>
                </button>
              ` : ''}

              <!-- Logout -->
              <button class="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors btn-press text-left text-xs font-bold text-amber-500" id="btn-profile-logout">
                <div class="flex items-center gap-3">
                  <i data-lucide="log-out" class="w-4 h-4 text-amber-500"></i>
                  <span>Logout Account</span>
                </div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-amber-500"></i>
              </button>

              <!-- Delete account (double confirm) -->
              <button class="w-full flex items-center justify-between px-5 py-4 hover:bg-red-500/5 transition-colors btn-press text-left text-xs font-bold text-red-500" id="btn-profile-delete">
                <div class="flex items-center gap-3">
                  <i data-lucide="trash-2" class="w-4 h-4 text-red-500"></i>
                  <span>Delete Profile Account</span>
                </div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-red-500"></i>
              </button>

            </div>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderTierProgression = (points, tierKey) => {
      const tiersArray = ['bronze', 'silver', 'gold', 'platinum'];
      const currentIdx = tiersArray.indexOf(tierKey);
      if (currentIdx === tiersArray.length - 1) {
        return `<span class="text-[9px] text-gray-500 font-bold uppercase">Max Tier Achieved</span>`;
      }
      
      const nextTierKey = tiersArray[currentIdx + 1];
      const nextTier = LOYALTY_TIERS[nextTierKey];
      const needed = nextTier.threshold - points;
      const progressPercent = Math.min(100, Math.round((points / nextTier.threshold) * 100));

      return `
        <div class="w-32 flex flex-col gap-1 items-end">
          <span class="text-[8px] text-gray-500 font-bold uppercase">${needed} points to ${nextTier.label}</span>
          <div class="w-full h-1 bg-white/10 rounded-full overflow-hidden">
            <div class="h-full bg-turf-500 rounded-full" style="width:${progressPercent}%"></div>
          </div>
        </div>
      `;
    };

    const bindEvents = () => {
      // Edit Profile Drawer / Modal Form
      const editBtn = document.getElementById('btn-edit-profile');
      if (editBtn) {
        editBtn.onclick = () => openEditProfileModal();
      }

      // Theme toggle
      const thSwitch = document.getElementById('switch-theme');
      if (thSwitch) {
        thSwitch.onclick = () => {
          const newTheme = currentTheme === 'light' ? 'dark' : 'light';
          store.set('theme', newTheme);
          // Redraw page to capture changes
          renderHtml();
        };
      }

      // Logout trigger
      const logBtn = document.getElementById('btn-profile-logout');
      if (logBtn) {
        logBtn.onclick = () => {
          Confirm.show({
            title: 'Logout?',
            message: 'Are you sure you want to sign out from TurfMate?',
            confirmText: 'Confirm Logout',
            onConfirm: async () => {
              await authService.logout();
              toast.success('Successfully logged out.');
              window.location.hash = '#/auth';
            }
          });
        };
      }

      // Delete account double-confirm trigger
      const delBtn = document.getElementById('btn-profile-delete');
      if (delBtn) {
        delBtn.onclick = () => {
          Confirm.show({
            title: 'Delete Account?',
            message: 'WARNING: This action is permanent! All your booking tickets and loyalty points will be lost.',
            confirmText: 'First Check - Delete',
            onConfirm: () => {
              // Second confirmation level
              setTimeout(() => {
                Confirm.show({
                  title: 'Confirm Permanently Delete?',
                  message: 'Are you absolutely sure? We cannot recover your data once deleted.',
                  confirmText: 'YES, DELETE NOW',
                  onConfirm: async () => {
                    try {
                      // Perform database removal first
                      await firebase.database().ref(`users/${user.uid}`).remove();
                      await user.delete();
                      store.resetAll();
                      toast.success('Your account has been deleted.');
                      window.location.hash = '#/auth';
                    } catch (e) {
                      toast.error('Re-authentication required. Please sign in again before deleting.');
                    }
                  }
                });
              }, 400);
            }
          });
        };
      }

      // Avatar upload click trigger
      const avTrig = document.getElementById('avatar-trigger-upload');
      if (avTrig) {
        avTrig.onclick = () => openAvatarUploadModal();
      }
    };

    const openEditProfileModal = () => {
      const modalHtml = `
        <div class="space-y-4 text-gray-900 dark:text-white">
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Display Name</label>
            <input type="text" id="edit-name" value="${profile.name}" class="w-full px-3.5 py-3 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs"/>
          </div>
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Mobile Phone</label>
            <input type="tel" id="edit-phone" value="${profile.phone}" class="w-full px-3.5 py-3 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-xl text-xs"/>
          </div>
          <button class="w-full py-3.5 bg-turf-500 text-navy font-bold rounded-xl text-xs btn-press" id="btn-save-profile">
            Save Details
          </button>
        </div>
      `;

      Modal.open({
        title: 'Edit Profile Info',
        content: modalHtml
      });

      document.getElementById('btn-save-profile').onclick = async () => {
        const newName = document.getElementById('edit-name').value;
        const newPhone = document.getElementById('edit-phone').value;
        
        if (!newName || !newPhone) {
          toast.warning('Both fields are required.');
          return;
        }

        try {
          await userService.updateProfile(user.uid, { name: newName, phone: newPhone });
          toast.success('Profile updated successfully!');
          Modal.close();
          // Reload page HTML
          renderHtml();
        } catch (e) {
          toast.error('Failed to update profile.');
        }
      };
    };

    const openAvatarUploadModal = () => {
      const modalHtml = `
        <div class="space-y-4 text-gray-900 dark:text-white" id="avatar-uploader-container"></div>
      `;

      Modal.open({
        title: 'Upload Profile Photo',
        content: modalHtml
      });

      const uploaderContainer = document.getElementById('avatar-uploader-container');
      if (uploaderContainer && window.ImageUploader) {
        uploaderContainer.innerHTML = ImageUploader.render();
        ImageUploader.attachEvents(uploaderContainer, async (uploadedFiles) => {
          if (uploadedFiles && uploadedFiles.length > 0) {
            const file = uploadedFiles[0];
            try {
              toast.info('Uploading avatar...');
              const { imageService } = await import('../../services/imageService.js');
              const uploaded = await imageService.upload(file, 'avatars');
              await userService.updateProfile(user.uid, { avatar: uploaded.url });
              toast.success('Profile avatar updated!');
              Modal.close();
              renderHtml();
            } catch (err) {
              toast.error(err.message || 'Avatar upload failed.');
            }
          }
        });
      }
    };

    renderHtml();

    return () => {};
  }
};

export default ProfilePage.render;
