// ─── Customer Favorites Page ──────────────────────────────────────────────────
import { TurfCard } from '../../components/turf/TurfCard.js';
import { EmptyState } from '../ui/EmptyState.js';
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';

import { userService } from '../../services/userService.js';
import { turfService } from '../../services/turfService.js';
import { store } from '../../store/store.js';

export const FavoritesPage = {
  async render(container) {
    let loading = true;
    let favorites = [];
    const profile = store.get('userProfile');

    if (!profile) {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center h-screen gap-4 px-6 text-center text-gray-900 dark:text-white">
          <span class="text-6xl">🔒</span>
          <h2 class="text-lg font-bold">Sign In to View Favorites</h2>
          <button onclick="window.location.hash='#/auth'" class="px-6 py-3 bg-turf-500 text-navy font-bold rounded-xl btn-press">Sign In</button>
        </div>
      `;
      return;
    }

    const loadFavorites = async () => {
      loading = true;
      renderHtml();
      try {
        const favoriteIds = await userService.getFavorites(profile.uid);
        const promises = favoriteIds.map(id => turfService.getTurfById(id));
        const results = await Promise.all(promises);
        favorites = results.filter(Boolean);
      } catch (err) {
        toast.error('Failed to load favorites.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const handleRemove = async (turfId) => {
      try {
        await userService.toggleFavorite(profile.uid, turfId);
        toast.success('Removed from favorites.');
        // Update local list without full reload
        favorites = favorites.filter(t => t.id !== turfId);
        renderHtml();
      } catch (err) {
        toast.error('Update failed.');
      }
    };

    const renderHtml = () => {
      if (loading && favorites.length === 0) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Loading favorites...' });
        return;
      }

      container.innerHTML = `
        <div class="space-y-4 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto">
          <!-- Page Header -->
          <div class="px-4 pt-3 flex items-center justify-between sticky top-0 bg-surface-light dark:bg-surface-dark z-30 pb-2 border-b border-gray-100 dark:border-white/5">
            <h1 class="text-base font-extrabold">My Favorites</h1>
          </div>

          <!-- Content Grid -->
          <div class="px-4">
            ${favorites.length === 0 ? renderEmptyState() : renderGrid()}
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const renderGrid = () => `
      <div class="grid grid-cols-2 gap-4">
        ${favorites.map(t => TurfCard.render(t)).join('')}
      </div>
    `;

    const renderEmptyState = () => EmptyState.render({
      type: 'no-favorites',
      title: 'No Favorites Yet',
      desc: 'Tap the heart icon on any turf card to save it for easy access later.',
      cta: {
        label: 'Explore Turfs',
        onClick: () => window.location.hash = '#/explore'
      }
    });

    const bindEvents = () => {
      // Intercept clicks on heart toggle or navigate
      container.addEventListener('click', (e) => {
        const favBtn = e.target.closest('[data-action="toggle-fav"]');
        if (favBtn) {
          e.stopPropagation();
          const tId = favBtn.getAttribute('data-turf-id');
          handleRemove(tId);
          return;
        }

        const bookBtn = e.target.closest('[data-action="book"]');
        if (bookBtn) {
          e.stopPropagation();
          const tId = bookBtn.getAttribute('data-turf-id');
          const turf = favorites.find(t => t.id === tId);
          if (turf) {
            import('../../components/booking/SportsSelectorModal.js').then(({ SportsSelectorModal }) => {
              SportsSelectorModal.open(turf, (selectedSport) => {
                window.location.hash = `#/booking/${tId}/${selectedSport}`;
              });
            });
          }
          return;
        }

        const card = e.target.closest('.turf-card');
        if (card) {
          const tId = card.getAttribute('data-turf-id');
          window.location.hash = `#/turf/${tId}`;
        }
      });
    };

    loadFavorites();

    return () => {};
  }
};

export default FavoritesPage.render;
