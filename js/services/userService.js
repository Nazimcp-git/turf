// ─── User Profile & Loyalty Service ──────────────────────────────────────────
import { dbGet, dbSet, dbUpdate, dbTransaction } from '../config/firebase.js';
import { store } from '../store/store.js';

export const userService = {
  /** Fetch a user profile by UID */
  async getUserProfile(uid) {
    return dbGet(`users/${uid}/profile`);
  },

  /** Update user profile details */
  async updateProfile(uid, updates) {
    await dbUpdate(`users/${uid}/profile`, updates);
    
    // Sync to store if this is the active logged in user
    const currentProfile = store.get('userProfile');
    if (currentProfile && currentProfile.uid === uid) {
      store.set('userProfile', { ...currentProfile, ...updates });
    }
  },

  /** Toggle favorite status of a turf for a user */
  async toggleFavorite(uid, turfId) {
    const favoritesPath = `users/${uid}/profile/favorites/${turfId}`;
    const isFav = await dbGet(favoritesPath);

    if (isFav) {
      await dbUpdate(`users/${uid}/profile/favorites`, { [turfId]: null });
    } else {
      await dbUpdate(`users/${uid}/profile/favorites`, { [turfId]: true });
    }

    // Sync to store if it's the current user
    const currentProfile = store.get('userProfile');
    if (currentProfile && currentProfile.uid === uid) {
      const favorites = { ...(currentProfile.favorites || {}) };
      if (isFav) {
        delete favorites[turfId];
      } else {
        favorites[turfId] = true;
      }
      store.set('userProfile.favorites', favorites);
    }

    return !isFav; // Return new status (true if added, false if removed)
  },

  /** Retrieve all favorites for a user */
  async getFavorites(uid) {
    const favsMap = await dbGet(`users/${uid}/profile/favorites`) || {};
    return Object.keys(favsMap);
  },

  /** Add loyalty points atomically and check for tier upgrade */
  async addLoyaltyPoints(uid, points) {
    const profilePath = `users/${uid}/profile`;
    
    await dbTransaction(profilePath, (profile) => {
      if (!profile) return profile;
      
      const currentPoints = profile.loyaltyPoints || 0;
      profile.loyaltyPoints = currentPoints + Number(points);
      
      // Sync local store if active
      const currentProfile = store.get('userProfile');
      if (currentProfile && currentProfile.uid === uid) {
        setTimeout(() => {
          store.set('userProfile.loyaltyPoints', profile.loyaltyPoints);
        }, 0);
      }
      
      return profile;
    });
  },

  /** Redeem loyalty points atomically */
  async redeemPoints(uid, points) {
    const profilePath = `users/${uid}/profile`;
    
    await dbTransaction(profilePath, (profile) => {
      if (!profile) return profile;
      
      const currentPoints = profile.loyaltyPoints || 0;
      if (currentPoints < points) throw new Error('Insufficient points.');
      
      profile.loyaltyPoints = currentPoints - Number(points);
      
      const currentProfile = store.get('userProfile');
      if (currentProfile && currentProfile.uid === uid) {
        setTimeout(() => {
          store.set('userProfile.loyaltyPoints', profile.loyaltyPoints);
        }, 0);
      }
      
      return profile;
    });
  },

  /** Admin: Get all user profiles */
  async getAllUsers() {
    const users = await dbGet('users') || {};
    return Object.values(users).map(u => u.profile).filter(Boolean);
  },

  /** Admin: Toggle user active/suspension status */
  async suspendUser(uid, isSuspended) {
    return dbUpdate(`users/${uid}/profile`, { isSuspended });
  }
};

export default userService;
