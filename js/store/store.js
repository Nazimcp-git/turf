// ─── TurfMate Reactive Store ──────────────────────────────────────────────────
// Observer/pub-sub pattern for global state management. No Redux, no libraries.

const PERSIST_KEYS = ['theme', 'selectedDistrict', 'recentSearches', 'turfmate_onboarded', 'locationName', 'userLat', 'userLng'];
const STORAGE_PREFIX = 'turfmate_';

// ─── Initial State ────────────────────────────────────────────────────────────
function getInitialState() {
  return {
    // Auth
    currentUser: null,
    userProfile: null,
    isAuthLoading: true,
    isAuthenticated: false,

    // Location
    selectedDistrict: _loadPersisted('selectedDistrict') || null,
    userLat: _loadPersisted('userLat') ? parseFloat(_loadPersisted('userLat')) : null,
    userLng: _loadPersisted('userLng') ? parseFloat(_loadPersisted('userLng')) : null,
    locationName: _loadPersisted('locationName') || null,
    locationSource: null,  // 'gps' | 'search' | 'manual'

    // Booking flow
    bookingDraft: {
      turfId: null,
      turfData: null,
      sport: null,
      dateKey: null,
      courtIndex: 0,
      selectedSlots: [],
      durationMinutes: 0,
      playerCount: 2,
      teamName: '',
      specialRequests: '',
      offerCode: null,
      loyaltyPointsToRedeem: 0,
      pricing: null,
    },

    // UI
    theme: _loadPersisted('theme') || 'light',
    isOnline: navigator.onLine,
    activePage: null,
    previousPage: null,
    pageDirection: 'forward', // 'forward' | 'back'

    // Notifications
    notifications: [],
    unreadNotifCount: 0,
    upcomingBookingCount: 0,

    // App state
    turfmate_onboarded: _loadPersisted('turfmate_onboarded') === 'true',
    recentSearches: JSON.parse(_loadPersisted('recentSearches') || '[]'),

    // Cache
    turfCache: {},
    homeData: null,
    searchIndex: null,
  };
}

// ─── Store Implementation ─────────────────────────────────────────────────────
class Store {
  constructor() {
    this._state = getInitialState();
    this._subscribers = {};  // { key: [callback, ...] }
    this._globalSubs = [];   // callbacks called on ANY state change
  }

  /** Get a state value by key (supports dot notation: 'bookingDraft.sport') */
  get(key) {
    return key.split('.').reduce((obj, k) => obj?.[k], this._state);
  }

  /** Get entire state (shallow copy) */
  getState() {
    return { ...this._state };
  }

  /** Set a state value by key */
  set(key, value) {
    const keys = key.split('.');
    if (keys.length === 1) {
      const oldValue = this._state[key];
      this._state[key] = value;
      this._notify(key, value, oldValue);
    } else {
      // Nested key: traverse and set
      let current = this._state;
      for (let i = 0; i < keys.length - 1; i++) {
        if (current[keys[i]] === undefined) current[keys[i]] = {};
        current = current[keys[i]];
      }
      const lastKey = keys[keys.length - 1];
      const oldValue = current[lastKey];
      current[lastKey] = value;
      // Notify on both the full key path and the root key
      this._notify(key, value, oldValue);
      this._notify(keys[0], this._state[keys[0]], undefined);
    }

    // Persist if needed
    if (PERSIST_KEYS.includes(keys[0])) {
      this._persist(keys[0], this._state[keys[0]]);
    }
  }

  /** Batch multiple state updates (single notification cycle) */
  batch(updates) {
    const changedKeys = [];
    for (const [key, value] of Object.entries(updates)) {
      const oldValue = this._state[key];
      this._state[key] = value;
      changedKeys.push({ key, value, oldValue });

      if (PERSIST_KEYS.includes(key)) {
        this._persist(key, value);
      }
    }
    // Notify all at once
    changedKeys.forEach(({ key, value, oldValue }) => {
      this._notify(key, value, oldValue);
    });
  }

  /** Subscribe to changes on a specific key */
  subscribe(key, callback) {
    if (!this._subscribers[key]) this._subscribers[key] = [];
    this._subscribers[key].push(callback);

    // Return unsubscribe function
    return () => {
      this._subscribers[key] = this._subscribers[key].filter((cb) => cb !== callback);
    };
  }

  /** Subscribe to ALL state changes */
  onAny(callback) {
    this._globalSubs.push(callback);
    return () => {
      this._globalSubs = this._globalSubs.filter((cb) => cb !== callback);
    };
  }

  /** Reset a key to its initial value */
  reset(key) {
    const initial = getInitialState();
    if (key in initial) {
      this.set(key, initial[key]);
    }
  }

  /** Reset entire store */
  resetAll() {
    this._state = getInitialState();
    // Notify all subscribers
    Object.keys(this._subscribers).forEach((key) => {
      this._notify(key, this._state[key], undefined);
    });
  }

  // ─── Internal ─────────────────────────────────────────────────────────────

  _notify(key, newValue, oldValue) {
    // Key-specific subscribers
    const subs = this._subscribers[key];
    if (subs) {
      subs.forEach((cb) => {
        try { cb(newValue, oldValue, key); } catch (e) { console.error(`[Store] Subscriber error for "${key}":`, e); }
      });
    }
    // Global subscribers
    this._globalSubs.forEach((cb) => {
      try { cb(key, newValue, oldValue); } catch (e) { console.error('[Store] Global subscriber error:', e); }
    });
  }

  _persist(key, value) {
    try {
      const serialized = typeof value === 'object' ? JSON.stringify(value) : String(value);
      localStorage.setItem(STORAGE_PREFIX + key, serialized);
    } catch (e) {
      console.warn(`[Store] Failed to persist "${key}":`, e);
    }
  }
}

// ─── Persistence Helpers ──────────────────────────────────────────────────────

function _loadPersisted(key) {
  try {
    return localStorage.getItem(STORAGE_PREFIX + key);
  } catch {
    return null;
  }
}

// ─── Singleton Export ─────────────────────────────────────────────────────────
export const store = new Store();
export default store;
