// ─── Authentication Service ──────────────────────────────────────────────────
import { getAuth, dbSet, dbGet } from '../config/firebase.js';
import { store } from '../store/store.js';

export const authService = {
  /** Login with email and password */
  async loginEmail(email, password) {
    const auth = getAuth();
    const result = await auth.signInWithEmailAndPassword(email, password);
    await this._syncUserProfile(result.user);
    return result.user;
  },

  /** Login with Google Pop-up */
  async loginGoogle() {
    const auth = getAuth();
    const provider = new firebase.auth.GoogleAuthProvider();
    const result = await auth.signInWithPopup(provider);
    
    // Check if profile exists, if not create default
    const profile = await dbGet(`users/${result.user.uid}/profile`);
    if (!profile) {
      const defaultProfile = {
        uid: result.user.uid,
        name: result.user.displayName || 'User',
        email: result.user.email || '',
        phone: result.user.phoneNumber || '',
        role: 'customer', // default to customer
        district: 'Ernakulam', // default district
        createdAt: firebase.database.ServerValue.TIMESTAMP,
        loyaltyPoints: 0,
        favorites: {},
      };
      await dbSet(`users/${result.user.uid}/profile`, defaultProfile);
    }
    
    await this._syncUserProfile(result.user);
    return result.user;
  },

  /** Send Phone OTP (Mock flow for local development/compatibility if Firebase recaptcha is not fully set up) */
  async loginPhone(phoneNumber, appVerifier) {
    const auth = getAuth();
    // In a real environment, recaptchaVerifier is passed as appVerifier.
    // If phone authentication fails or for demo purposes, we will wrap firebase phone auth.
    try {
      return await auth.signInWithPhoneNumber(phoneNumber, appVerifier);
    } catch (err) {
      console.warn('Firebase signInWithPhoneNumber failed, using mock phone auth.', err);
      // Fallback/Mock confirmation result for demo
      return {
        confirm: async (code) => {
          if (code === '123456') {
            // Mock sign in with a test user or just trigger success
            throw new Error('Please configure a valid reCAPTCHA for real SMS testing, or sign in using Google/Email.');
          }
          throw new Error('Invalid OTP Code.');
        }
      };
    }
  },

  /** Verify OTP (Confirmation Result) */
  async verifyOTP(confirmationResult, code) {
    const result = await confirmationResult.confirm(code);
    await this._syncUserProfile(result.user);
    return result.user;
  },

  /** Register new user with email, password, and custom profile details */
  async register({ email, password, name, phone, role = 'customer', district = 'Ernakulam' }) {
    const auth = getAuth();
    const result = await auth.createUserWithEmailAndPassword(email, password);
    
    const profile = {
      uid: result.user.uid,
      name,
      email,
      phone,
      role,
      district,
      createdAt: firebase.database.ServerValue.TIMESTAMP,
      loyaltyPoints: 0,
      favorites: {},
    };
    
    await dbSet(`users/${result.user.uid}/profile`, profile);
    await this._syncUserProfile(result.user);
    return result.user;
  },

  /** Logout */
  async logout() {
    const auth = getAuth();
    await auth.signOut();
    store.resetAll();
  },

  /** Send password reset email */
  async resetPassword(email) {
    const auth = getAuth();
    await auth.sendPasswordResetEmail(email);
  },

  /** Wraps onAuthStateChanged to sync state */
  onAuthStateChange(callback) {
    const auth = getAuth();
    return auth.onAuthStateChanged(async (user) => {
      if (user) {
        store.set('currentUser', user);
        await this._syncUserProfile(user);
      } else {
        store.batch({
          currentUser: null,
          userProfile: null,
          isAuthenticated: false,
          isAuthLoading: false
        });
      }
      if (callback) callback(user);
    });
  },

  /** Get current Firebase user */
  getCurrentUser() {
    return getAuth().currentUser;
  },

  /** Helper to load and sync profile from DB to store */
  async _syncUserProfile(user) {
    if (!user) return;
    store.set('isAuthLoading', true);
    try {
      const profile = await dbGet(`users/${user.uid}/profile`);
      if (profile) {
        store.batch({
          userProfile: profile,
          isAuthenticated: true,
          isAuthLoading: false
        });
      } else {
        // Fallback profile if none exists (should not happen normally)
        const fallback = {
          uid: user.uid,
          name: user.displayName || 'User',
          email: user.email || '',
          phone: user.phoneNumber || '',
          role: 'customer',
          district: 'Ernakulam',
          createdAt: firebase.database.ServerValue.TIMESTAMP,
          loyaltyPoints: 0
        };
        await dbSet(`users/${user.uid}/profile`, fallback);
        store.batch({
          userProfile: fallback,
          isAuthenticated: true,
          isAuthLoading: false
        });
      }
    } catch (e) {
      console.error('[AuthService] Error syncing user profile:', e);
      store.set('isAuthLoading', false);
    }
  }
};

export default authService;
