// ─── Firebase Configuration & Helpers ─────────────────────────────────────────
// Using Firebase compat SDK loaded via CDN in index.html
// Replace these values with your Firebase project config

const firebaseConfig = {
  apiKey: "AIzaSyAbVhM8vO9C7ZkBMkvigwiT1mJNUhKs5n4",
  authDomain: "spyapp-44a5e.firebaseapp.com",
  databaseURL: "https://spyapp-44a5e-default-rtdb.firebaseio.com",
  projectId: "spyapp-44a5e",
  storageBucket: "spyapp-44a5e.firebasestorage.app",
  messagingSenderId: "585872041306",
  appId: "1:585872041306:web:38d6d1eac8263503dc3f63",
  measurementId: "G-EBP1K1S7RD"
};

// ─── Initialize Firebase ──────────────────────────────────────────────────────
let app, auth, db;

export function initFirebase() {
  if (!window.firebase) {
    console.error('[Firebase] SDK not loaded. Ensure firebase scripts are in index.html');
    return;
  }
  if (!firebase.apps.length) {
    app = firebase.initializeApp(firebaseConfig);
  } else {
    app = firebase.app();
  }
  auth = firebase.auth();
  db   = firebase.database();

  // Enable persistence for offline support
  firebase.database().goOnline();

  console.log('[Firebase] Initialized');
  return { app, auth, db };
}

// ─── Auth Exports ─────────────────────────────────────────────────────────────
export function getAuth() {
  return auth || firebase.auth();
}

export function getDb() {
  return db || firebase.database();
}

// ─── Database Helpers ─────────────────────────────────────────────────────────

/** Get a database reference at path */
export function dbRef(path) {
  return getDb().ref(path);
}

/** Read data once at path */
export async function dbGet(path) {
  try {
    const snapshot = await dbRef(path).once('value');
    const val = snapshot.val();
    if (val === null || (typeof val === 'object' && Object.keys(val).length === 0)) {
      return getMockData(path);
    }
    return val;
  } catch (err) {
    console.warn(`[Firebase] dbGet failed for "${path}", falling back to mock data:`, err.message);
    return getMockData(path);
  }
}

/** Set data at path (overwrites) */
export async function dbSet(path, data) {
  return dbRef(path).set(data);
}

/** Push new child at path, return the generated key */
export async function dbPush(path, data) {
  const ref = dbRef(path).push();
  await ref.set(data);
  return ref.key;
}

/** Update specific children at path (merge) */
export async function dbUpdate(path, updates) {
  return dbRef(path).update(updates);
}

/** Remove data at path */
export async function dbRemove(path) {
  return dbRef(path).remove();
}

/** Listen to data changes at path */
export function dbListen(path, callback, eventType = 'value') {
  const ref = dbRef(path);
  ref.on(eventType, (snapshot) => {
    callback(snapshot.val(), snapshot.key);
  });
  // Return unsubscribe function
  return () => ref.off(eventType);
}

/** Listen to child events */
export function dbListenChild(path, callbacks = {}) {
  const ref = dbRef(path);
  const unsubs = [];

  if (callbacks.added) {
    ref.on('child_added', (snap) => callbacks.added(snap.val(), snap.key));
    unsubs.push(() => ref.off('child_added'));
  }
  if (callbacks.changed) {
    ref.on('child_changed', (snap) => callbacks.changed(snap.val(), snap.key));
    unsubs.push(() => ref.off('child_changed'));
  }
  if (callbacks.removed) {
    ref.on('child_removed', (snap) => callbacks.removed(snap.val(), snap.key));
    unsubs.push(() => ref.off('child_removed'));
  }

  return () => unsubs.forEach((fn) => fn());
}

/** Run a transaction at path */
export async function dbTransaction(path, updateFn) {
  return dbRef(path).transaction(updateFn);
}

/** Multi-path atomic update */
export async function dbMultiUpdate(updates) {
  return getDb().ref().update(updates);
}

/** Query helpers */
export function dbQuery(path) {
  return {
    ref: dbRef(path),
    orderByChild(child) { this.ref = this.ref.orderByChild(child); return this; },
    equalTo(value)       { this.ref = this.ref.equalTo(value); return this; },
    limitToFirst(n)      { this.ref = this.ref.limitToFirst(n); return this; },
    limitToLast(n)       { this.ref = this.ref.limitToLast(n); return this; },
    startAt(value)       { this.ref = this.ref.startAt(value); return this; },
    endAt(value)         { this.ref = this.ref.endAt(value); return this; },
    async get() {
      const snap = await this.ref.once('value');
      return snap.val();
    },
    listen(callback) {
      this.ref.on('value', (snap) => callback(snap.val()));
      return () => this.ref.off('value');
    }
  };
}

/** Generate a unique push key without writing */
export function generateKey(path = '/') {
  return dbRef(path).push().key;
}

/** Server timestamp placeholder */
export function serverTimestamp() {
  return firebase.database.ServerValue.TIMESTAMP;
}

/** Increment value atomically */
export function incrementValue(delta = 1) {
  return firebase.database.ServerValue.increment(delta);
}

/** onDisconnect handler for cleanup */
export function onDisconnect(path) {
  return dbRef(path).onDisconnect();
}

// ─── Local Mock Fallback Data ──────────────────────────────────────────────────
const MOCK_DB = {
  "search_index": {
    "turf_1": {
      id: "turf_1",
      name: "Greenfield Turf Kakkanad",
      ownerId: "owner_kerala_1",
      district: "Ernakulam",
      locality: "Kakkanad",
      latitude: 10.0159,
      longitude: 76.3419,
      coverImage: "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&q=80&w=600",
      lowestPrice: 800,
      rating: 4.8,
      reviewCount: 42,
      sports: ["football", "cricket"],
      amenities: ["parking", "washroom", "drinking-water", "lights", "change-room"],
      status: "active",
      isFeatured: true
    },
    "turf_2": {
      id: "turf_2",
      name: "KickOff Arena Kozhikode",
      ownerId: "owner_kerala_1",
      district: "Kozhikode",
      locality: "Mavoor Road",
      latitude: 11.2588,
      longitude: 75.7804,
      coverImage: "https://images.unsplash.com/photo-1459865264687-595d652de67e?auto=format&fit=crop&q=80&w=600",
      lowestPrice: 900,
      rating: 4.6,
      reviewCount: 28,
      sports: ["football"],
      amenities: ["parking", "drinking-water", "lights"],
      status: "active",
      isFeatured: true
    },
    "turf_3": {
      id: "turf_3",
      name: "Spike & Smash Trivandrum",
      ownerId: "owner_kerala_2",
      district: "Thiruvananthapuram",
      locality: "Kazhakkoottam",
      latitude: 8.5569,
      longitude: 76.8769,
      coverImage: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&q=80&w=600",
      lowestPrice: 400,
      rating: 4.5,
      reviewCount: 15,
      sports: ["badminton"],
      amenities: ["washroom", "drinking-water", "lights", "refreshments"],
      status: "active",
      isFeatured: false
    },
    "turf_4": {
      id: "turf_4",
      name: "Champion Arena Thrissur",
      ownerId: "owner_kerala_2",
      district: "Thrissur",
      locality: "Swaraj Round",
      latitude: 10.5276,
      longitude: 76.2144,
      coverImage: "https://images.unsplash.com/photo-1518063319789-7217e6706b04?auto=format&fit=crop&q=80&w=600",
      lowestPrice: 1000,
      rating: 4.7,
      reviewCount: 31,
      sports: ["football", "cricket"],
      amenities: ["parking", "washroom", "drinking-water", "lights", "change-room", "refreshments"],
      status: "active",
      isFeatured: false
    }
  },
  "turfs": {
    "turf_1": {
      id: "turf_1",
      name: "Greenfield Turf Kakkanad",
      ownerId: "owner_kerala_1",
      district: "Ernakulam",
      locality: "Kakkanad",
      latitude: 10.0159,
      longitude: 76.3419,
      coverImage: "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&q=80&w=600",
      images: [
        "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&q=80&w=600",
        "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=600"
      ],
      rating: 4.8,
      reviewCount: 42,
      lowestPrice: 800,
      sports: ["football", "cricket"],
      sportsConfig: {
        football: { name: "Football 7s", pricePerHour: 1200, courtsCount: 1 },
        cricket: { name: "Indoor Cricket Box", pricePerHour: 800, courtsCount: 1 }
      },
      amenities: ["parking", "washroom", "drinking-water", "lights", "change-room"],
      status: "active",
      isFeatured: true,
      views: 184
    },
    "turf_2": {
      id: "turf_2",
      name: "KickOff Arena Kozhikode",
      ownerId: "owner_kerala_1",
      district: "Kozhikode",
      locality: "Mavoor Road",
      latitude: 11.2588,
      longitude: 75.7804,
      coverImage: "https://images.unsplash.com/photo-1459865264687-595d652de67e?auto=format&fit=crop&q=80&w=600",
      images: [
        "https://images.unsplash.com/photo-1459865264687-595d652de67e?auto=format&fit=crop&q=80&w=600",
        "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?auto=format&fit=crop&q=80&w=600"
      ],
      rating: 4.6,
      reviewCount: 28,
      lowestPrice: 900,
      sports: ["football"],
      sportsConfig: {
        football: { name: "Premium Football 5s", pricePerHour: 900, courtsCount: 2 }
      },
      amenities: ["parking", "drinking-water", "lights"],
      status: "active",
      isFeatured: true,
      views: 112
    },
    "turf_3": {
      id: "turf_3",
      name: "Spike & Smash Trivandrum",
      ownerId: "owner_kerala_2",
      district: "Thiruvananthapuram",
      locality: "Kazhakkoottam",
      latitude: 8.5569,
      longitude: 76.8769,
      coverImage: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&q=80&w=600",
      images: [
        "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&q=80&w=600"
      ],
      rating: 4.5,
      reviewCount: 15,
      lowestPrice: 400,
      sports: ["badminton"],
      sportsConfig: {
        badminton: { name: "Wooden Badminton Court", pricePerHour: 400, courtsCount: 3 }
      },
      amenities: ["washroom", "drinking-water", "lights", "refreshments"],
      status: "active",
      isFeatured: false,
      views: 94
    },
    "turf_4": {
      id: "turf_4",
      name: "Champion Arena Thrissur",
      ownerId: "owner_kerala_2",
      district: "Thrissur",
      locality: "Swaraj Round",
      latitude: 10.5276,
      longitude: 76.2144,
      coverImage: "https://images.unsplash.com/photo-1518063319789-7217e6706b04?auto=format&fit=crop&q=80&w=600",
      images: [
        "https://images.unsplash.com/photo-1518063319789-7217e6706b04?auto=format&fit=crop&q=80&w=600"
      ],
      rating: 4.7,
      reviewCount: 31,
      lowestPrice: 1000,
      sports: ["football", "cricket"],
      sportsConfig: {
        football: { name: "Premium Turf 7s", pricePerHour: 1400, courtsCount: 1 },
        cricket: { name: "Cricket Box Cage", pricePerHour: 1000, courtsCount: 1 }
      },
      amenities: ["parking", "washroom", "drinking-water", "lights", "change-room", "refreshments"],
      status: "active",
      isFeatured: false,
      views: 125
    }
  },
  "banners": {
    "banner_1": {
      title: "Book Your Next Game",
      subtitle: "Find the best turfs near you in Kerala",
      imageUrl: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=600",
      link: "#/explore",
      bgColor: "#00C47D",
      order: 0,
      isActive: true
    },
    "banner_2": {
      title: "Monsoon Play Offers",
      subtitle: "Save flat 15% on booking rainy day slots",
      imageUrl: "https://images.unsplash.com/photo-1518063319789-7217e6706b04?auto=format&fit=crop&q=80&w=600",
      link: "#/explore?sport=football",
      bgColor: "#3B82F6",
      order: 1,
      isActive: true
    }
  },
  "platformSettings": {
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
  },
  "owner_turfs": {
    "owner_kerala_1": {
      "turf_1": true,
      "turf_2": true
    },
    "owner_kerala_2": {
      "turf_3": true,
      "turf_4": true
    }
  }
};

function getMockData(path) {
  const parts = path.split('/');
  let current = MOCK_DB;
  for (const part of parts) {
    if (!current || typeof current !== 'object') return null;
    current = current[part];
  }
  return current;
}
