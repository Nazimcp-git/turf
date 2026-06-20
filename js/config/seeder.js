import { dbGet, dbSet } from './firebase.js';

const SEED_TURFS = {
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
      football: {
        pricePerHour: 1200,
        courts: 1,
        courtsCount: 1,
        grounds: [
          { name: "Main Arena 7s", format: "7s", surface: "artificial", roofing: "outdoor", length: 50, width: 30, pricePerHour: 1200 }
        ]
      },
      cricket: {
        pricePerHour: 800,
        courts: 1,
        courtsCount: 1,
        grounds: [
          { name: "Indoor Box A", format: "box", surface: "mat", roofing: "indoor", length: 25, width: 12, pricePerHour: 800 }
        ]
      }
    },
    amenities: ["parking", "washroom", "drinking-water", "lights", "change-room"],
    status: "active",
    isFeatured: true,
    views: 184,
    createdAt: Date.now() - 30 * 24 * 3600 * 1000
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
      football: {
        pricePerHour: 900,
        courts: 2,
        courtsCount: 2,
        grounds: [
          { name: "Red Field 5s", format: "5s", surface: "artificial", roofing: "outdoor", length: 30, width: 20, pricePerHour: 900 },
          { name: "Blue Field 5s", format: "5s", surface: "artificial", roofing: "outdoor", length: 30, width: 20, pricePerHour: 950 }
        ]
      }
    },
    amenities: ["parking", "drinking-water", "lights"],
    status: "active",
    isFeatured: true,
    views: 112,
    createdAt: Date.now() - 15 * 24 * 3600 * 1000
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
    lowestPrice: 350,
    sports: ["badminton"],
    sportsConfig: {
      badminton: {
        pricePerHour: 350,
        courts: 3,
        courtsCount: 3,
        grounds: [
          { name: "Court A", format: "doubles", surface: "wooden", roofing: "indoor", length: 13.4, width: 6.1, pricePerHour: 400 },
          { name: "Court B", format: "doubles", surface: "wooden", roofing: "indoor", length: 13.4, width: 6.1, pricePerHour: 400 },
          { name: "Court C (Singles)", format: "singles", surface: "wooden", roofing: "indoor", length: 13.4, width: 5.18, pricePerHour: 350 }
        ]
      }
    },
    amenities: ["washroom", "drinking-water", "lights", "refreshments"],
    status: "active",
    isFeatured: false,
    views: 94,
    createdAt: Date.now() - 10 * 24 * 3600 * 1000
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
      football: {
        pricePerHour: 1400,
        courts: 1,
        courtsCount: 1,
        grounds: [
          { name: "Championship Ground", format: "7s", surface: "hybrid", roofing: "outdoor", length: 55, width: 35, pricePerHour: 1400 }
        ]
      },
      cricket: {
        pricePerHour: 1000,
        courts: 1,
        courtsCount: 1,
        grounds: [
          { name: "Practice Net", format: "indoor_net", surface: "concrete", roofing: "covered", length: 20, width: 8, pricePerHour: 1000 }
        ]
      }
    },
    amenities: ["parking", "washroom", "drinking-water", "lights", "change-room", "refreshments"],
    status: "active",
    isFeatured: false,
    views: 125,
    createdAt: Date.now() - 20 * 24 * 3600 * 1000
  }
};

const SEED_SEARCH_INDEX = {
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
};

const SEED_BANNERS = {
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
};

const SEED_SETTINGS = {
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

export async function seedDatabaseIfNeeded() {
  try {
    const existingIndex = await dbGet('search_index');
    if (!existingIndex || Object.keys(existingIndex).length === 0) {
      console.log('[Seed] Database is empty. Seeding sample Kerala turf data...');
      
      // Seed turfs
      await dbSet('turfs', SEED_TURFS);
      
      // Seed search index
      await dbSet('search_index', SEED_SEARCH_INDEX);
      
      // Seed owner turfs mapping
      await dbSet('owner_turfs/owner_kerala_1/turf_1', true);
      await dbSet('owner_turfs/owner_kerala_1/turf_2', true);
      await dbSet('owner_turfs/owner_kerala_2/turf_3', true);
      await dbSet('owner_turfs/owner_kerala_2/turf_4', true);
      
      // Seed promo banners
      await dbSet('banners', SEED_BANNERS);

      // Seed settings
      await dbSet('platformSettings', SEED_SETTINGS);
      
      console.log('[Seed] Seeding completed successfully! 🎉');
    } else {
      console.log('[Seed] Database contains data, skipping seed.');
    }
  } catch (err) {
    console.error('[Seed] Error seeding database:', err);
  }
}
