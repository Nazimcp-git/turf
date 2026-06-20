// ─── Admin Settings Page ──────────────────────────────────────────────────────
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';
import { Confirm } from '../ui/Confirm.js';
import { store } from '../../store/store.js';

const SETTINGS_REF = 'platformSettings';

const getSettingsRef = () => {
  const db = window.firebase?.database?.();
  return db ? db.ref(SETTINGS_REF) : null;
};

export const AdminSettingsPage = {
  async render(container) {
    let loading = true;
    let settings = {};

    const defaults = {
      platformName: 'TurfMate',
      supportEmail: 'support@turfmate.in',
      supportPhone: '+91-9876543210',
      platformFeePercent: 10,
      minBookingHours: 1,
      maxBookingHours: 4,
      cancellationWindowHrs: 2,
      loyaltyPointsPerBooking: 10,
      loyaltyRedeemThreshold: 100,
      enableOTPLogin: true,
      enableGoogleLogin: true,
      maintenanceMode: false,
      maintenanceMessage: 'TurfMate is undergoing maintenance. We\'ll be back shortly!',
      maxUploadSizeMB: 5,
      defaultDistrict: 'Ernakulam'
    };

    const loadSettings = async () => {
      loading = true;
      renderHtml();
      try {
        const ref = getSettingsRef();
        if (ref) {
          const snap = await ref.once('value');
          settings = { ...defaults, ...(snap.val() || {}) };
        } else {
          settings = { ...defaults };
        }
      } catch (err) {
        settings = { ...defaults };
        toast.error('Failed to load settings.');
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const saveSettings = async () => {
      try {
        const ref = getSettingsRef();
        if (ref) {
          await ref.set({ ...settings, updatedAt: Date.now() });
          toast.success('Settings saved successfully!');
        }
      } catch (e) {
        toast.error('Failed to save settings.');
      }
    };

    const renderHtml = () => {
      if (loading) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading settings...' });
        return;
      }

      container.innerHTML = `
        <div class="space-y-5 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.location.hash='#/admin/dashboard'">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h1 class="text-sm font-extrabold">Platform Settings</h1>
            <button class="p-2.5 rounded-xl bg-turf-500/10 text-turf-500 btn-press" data-action="save-all">
              <i data-lucide="save" class="w-5 h-5"></i>
            </button>
          </div>

          <!-- General -->
          ${renderSection('General', 'settings', [
            renderInput('platformName', 'Platform Name', settings.platformName, 'text'),
            renderInput('supportEmail', 'Support Email', settings.supportEmail, 'email'),
            renderInput('supportPhone', 'Support Phone', settings.supportPhone, 'tel'),
            renderInput('defaultDistrict', 'Default District', settings.defaultDistrict, 'text')
          ])}

          <!-- Booking Rules -->
          ${renderSection('Booking Rules', 'calendar', [
            renderInput('platformFeePercent', 'Platform Fee %', settings.platformFeePercent, 'number'),
            renderInput('minBookingHours', 'Min Booking Hours', settings.minBookingHours, 'number'),
            renderInput('maxBookingHours', 'Max Booking Hours', settings.maxBookingHours, 'number'),
            renderInput('cancellationWindowHrs', 'Free Cancel Window (hrs)', settings.cancellationWindowHrs, 'number')
          ])}

          <!-- Loyalty -->
          ${renderSection('Loyalty Program', 'gift', [
            renderInput('loyaltyPointsPerBooking', 'Points per Booking', settings.loyaltyPointsPerBooking, 'number'),
            renderInput('loyaltyRedeemThreshold', 'Redeem Threshold', settings.loyaltyRedeemThreshold, 'number')
          ])}

          <!-- Auth & Access -->
          ${renderSection('Authentication', 'shield', [
            renderToggle('enableOTPLogin', 'OTP Login', settings.enableOTPLogin),
            renderToggle('enableGoogleLogin', 'Google Login', settings.enableGoogleLogin),
            renderInput('maxUploadSizeMB', 'Max Upload Size (MB)', settings.maxUploadSizeMB, 'number')
          ])}

          <!-- Maintenance Mode -->
          ${renderSection('Maintenance', 'alert-triangle', [
            renderToggle('maintenanceMode', 'Maintenance Mode', settings.maintenanceMode),
            renderInput('maintenanceMessage', 'Maintenance Message', settings.maintenanceMessage, 'text')
          ])}

          <!-- Danger Zone -->
          <div class="px-4 space-y-3">
            <h3 class="text-xs font-bold text-red-500 uppercase tracking-wider flex items-center gap-2">
              <i data-lucide="alert-octagon" class="w-3.5 h-3.5"></i> Danger Zone
            </h3>
            <div class="p-4 bg-red-500/5 border border-red-500/15 rounded-2xl space-y-3">
              <button class="w-full py-3 bg-red-500/10 text-red-500 border border-red-500/20 font-bold rounded-xl text-xs btn-press" data-action="reset-defaults">
                ♻️ Reset All Settings to Defaults
              </button>
              <p class="text-[9px] text-gray-400 font-semibold text-center">This will revert all platform settings to factory defaults.</p>
            </div>
          </div>

          <!-- Save -->
          <div class="px-4">
            <button class="w-full py-3.5 bg-turf-500 text-navy font-extrabold rounded-2xl text-sm btn-press shadow-turf" data-action="save-all">
              💾 Save All Settings
            </button>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderSection = (title, icon, fields) => `
      <div class="px-4 space-y-3">
        <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
          <i data-lucide="${icon}" class="w-3.5 h-3.5"></i> ${title}
        </h3>
        <div class="p-4 bg-white dark:bg-navy-light/35 border border-gray-100 dark:border-white/5 rounded-2xl space-y-3 shadow-sm">
          ${fields.join('')}
        </div>
      </div>
    `;

    const renderInput = (key, label, value, type) => `
      <div>
        <label class="text-[9px] text-gray-500 font-bold uppercase tracking-wider">${label}</label>
        <input type="${type}" data-setting="${key}" value="${value || ''}" class="w-full mt-1 p-2.5 bg-gray-50 dark:bg-navy/30 border border-gray-100 dark:border-white/5 rounded-xl text-xs text-gray-900 dark:text-white font-semibold"/>
      </div>
    `;

    const renderToggle = (key, label, value) => `
      <div class="flex items-center justify-between py-1">
        <span class="text-[10px] font-bold text-gray-700 dark:text-gray-300">${label}</span>
        <button class="relative w-11 h-6 rounded-full transition-all ${value ? 'bg-turf-500' : 'bg-gray-300 dark:bg-navy-light'} btn-press" data-toggle="${key}" data-current="${value}">
          <span class="absolute top-0.5 ${value ? 'left-5.5' : 'left-0.5'} w-5 h-5 bg-white rounded-full shadow transition-all" style="${value ? 'transform:translateX(0)' : ''}"></span>
        </button>
      </div>
    `;

    const bindEvents = () => {
      container.querySelectorAll('[data-setting]').forEach(input => {
        input.addEventListener('change', (e) => {
          const key = e.target.dataset.setting;
          let val = e.target.value;
          if (e.target.type === 'number') val = parseFloat(val) || 0;
          settings[key] = val;
        });
      });

      container.querySelectorAll('[data-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.toggle;
          settings[key] = !settings[key];
          renderHtml();
        });
      });

      container.querySelectorAll('[data-action="save-all"]').forEach(btn => {
        btn.addEventListener('click', saveSettings);
      });

      container.querySelector('[data-action="reset-defaults"]')?.addEventListener('click', () => {
        Confirm.show({
          title: 'Reset to Defaults?',
          message: 'All platform settings will be reverted to factory defaults.',
          confirmText: 'Reset',
          onConfirm: async () => {
            settings = { ...defaults };
            await saveSettings();
            renderHtml();
          }
        });
      });
    };

    loadSettings();
    return () => {};
  }
};

export default AdminSettingsPage.render;
