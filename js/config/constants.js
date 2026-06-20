// ─── TurfMate Constants ───────────────────────────────────────────────────────

// ─── Brand ────────────────────────────────────────────────────────────────────
export const BRAND = {
  name: 'TurfMate',
  tagline: 'Book. Play. Win.',
  colors: {
    primary: '#00C47D',
    primaryLight: '#00E68A',
    primaryDark: '#00A366',
    secondary: '#1A1A2E',
    accent: '#FF6B35',
    accentLight: '#FF8F66',
    surfaceLight: '#F0FFF8',
    surfaceDark: '#0F0F1A',
    textPrimary: '#1A1A2E',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',
    border: '#E5E7EB',
    borderDark: '#2D2D44',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
  radius: {
    card: '1rem',
    pill: '9999px',
    modal: '1.5rem',
    button: '0.75rem',
    input: '0.75rem',
  },
  animation: {
    fast: '150ms',
    normal: '250ms',
    slow: '400ms',
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
};

// ─── Sports ───────────────────────────────────────────────────────────────────
export const SPORTS = {
  football:    { key: 'football',    label: 'Football',    emoji: '⚽', icon: 'goal',         color: '#22C55E' },
  cricket:     { key: 'cricket',     label: 'Cricket',     emoji: '🏏', icon: 'circle-dot',   color: '#3B82F6' },
  badminton:   { key: 'badminton',   label: 'Badminton',   emoji: '🏸', icon: 'wind',         color: '#A855F7' },
  basketball:  { key: 'basketball',  label: 'Basketball',  emoji: '🏀', icon: 'target',       color: '#F97316' },
  volleyball:  { key: 'volleyball',  label: 'Volleyball',  emoji: '🏐', icon: 'circle',       color: '#EAB308' },
  tennis:      { key: 'tennis',      label: 'Tennis',      emoji: '🎾', icon: 'zap',          color: '#06B6D4' },
  box_cricket: { key: 'box_cricket', label: 'Box Cricket', emoji: '📦', icon: 'box',          color: '#EC4899' },
  kabaddi:     { key: 'kabaddi',     label: 'Kabaddi',     emoji: '🤼', icon: 'users',        color: '#EF4444' },
};

// ─── Ground Formats (per sport) ───────────────────────────────────────────────
export const GROUND_FORMATS = {
  football:    [
    { key: '5s',  label: '5-a-Side',  shortLabel: '5s',  players: 10 },
    { key: '7s',  label: '7-a-Side',  shortLabel: '7s',  players: 14 },
    { key: '9s',  label: '9-a-Side',  shortLabel: '9s',  players: 18 },
    { key: '11s', label: '11-a-Side', shortLabel: '11s', players: 22 },
  ],
  cricket:     [
    { key: 'box',        label: 'Box Cricket',    shortLabel: 'Box',  players: 12 },
    { key: 'pitch',      label: 'Open Pitch',     shortLabel: 'Pitch', players: 22 },
    { key: 'indoor_net', label: 'Indoor Net',     shortLabel: 'Net',   players: 4 },
  ],
  badminton:   [
    { key: 'singles', label: 'Singles Court', shortLabel: 'Singles', players: 2 },
    { key: 'doubles', label: 'Doubles Court', shortLabel: 'Doubles', players: 4 },
  ],
  basketball:  [
    { key: 'half', label: 'Half Court', shortLabel: 'Half', players: 6 },
    { key: 'full', label: 'Full Court', shortLabel: 'Full', players: 10 },
  ],
  volleyball:  [
    { key: 'indoor',  label: 'Indoor Court',  shortLabel: 'Indoor',  players: 12 },
    { key: 'outdoor', label: 'Outdoor Court', shortLabel: 'Outdoor', players: 12 },
  ],
  tennis:      [
    { key: 'singles', label: 'Singles Court', shortLabel: 'Singles', players: 2 },
    { key: 'doubles', label: 'Doubles Court', shortLabel: 'Doubles', players: 4 },
  ],
  box_cricket: [
    { key: 'standard', label: 'Standard Box', shortLabel: 'Std', players: 12 },
    { key: 'premium',  label: 'Premium Box',  shortLabel: 'Premium', players: 12 },
  ],
  kabaddi:     [
    { key: 'standard', label: 'Standard Mat', shortLabel: 'Std', players: 14 },
    { key: 'mini',     label: 'Mini Mat',     shortLabel: 'Mini', players: 10 },
  ],
};

// ─── Surface Types ────────────────────────────────────────────────────────────
export const SURFACE_TYPES = [
  { key: 'artificial',    label: 'Artificial Turf',  emoji: '🟢', description: 'Synthetic grass surface' },
  { key: 'natural_grass', label: 'Natural Grass',    emoji: '🌿', description: 'Real grass surface' },
  { key: 'hybrid',        label: 'Hybrid Turf',      emoji: '🌱', description: 'Natural + artificial mix' },
  { key: 'mat',           label: 'Mat / Carpet',     emoji: '🟫', description: 'Rubber or carpet mat' },
  { key: 'concrete',      label: 'Concrete / Hard',  emoji: '⬜', description: 'Hard concrete court' },
  { key: 'wooden',        label: 'Wooden Floor',     emoji: '🪵', description: 'Indoor wooden flooring' },
  { key: 'clay',          label: 'Clay / Red Soil',  emoji: '🟠', description: 'Clay or mud surface' },
  { key: 'sand',          label: 'Sand',             emoji: '🏖️', description: 'Beach sand surface' },
];

// ─── Roofing Types ────────────────────────────────────────────────────────────
export const ROOFING_TYPES = [
  { key: 'outdoor', label: 'Outdoor (Open)', emoji: '☀️', description: 'No roof, open sky' },
  { key: 'indoor',  label: 'Indoor',         emoji: '🏢', description: 'Fully enclosed facility' },
  { key: 'covered', label: 'Covered / Shed', emoji: '🏗️', description: 'Roof but open sides' },
];

// ─── Kerala Districts ─────────────────────────────────────────────────────────
export const DISTRICTS = [
  'Thiruvananthapuram',
  'Kollam',
  'Pathanamthitta',
  'Alappuzha',
  'Kottayam',
  'Idukki',
  'Ernakulam',
  'Thrissur',
  'Palakkad',
  'Malappuram',
  'Kozhikode',
  'Wayanad',
  'Kannur',
  'Kasaragod',
];

// ─── Amenities ────────────────────────────────────────────────────────────────
export const AMENITIES = {
  parking:         { key: 'parking',         label: 'Parking',          icon: 'car' },
  changingRoom:    { key: 'changingRoom',    label: 'Changing Room',    icon: 'shirt' },
  washroom:        { key: 'washroom',        label: 'Washroom',        icon: 'bath' },
  floodlights:     { key: 'floodlights',     label: 'Floodlights',     icon: 'sun' },
  drinking_water:  { key: 'drinking_water',  label: 'Drinking Water',  icon: 'droplets' },
  cafeteria:       { key: 'cafeteria',       label: 'Cafeteria',       icon: 'coffee' },
  wifi:            { key: 'wifi',            label: 'WiFi',            icon: 'wifi' },
  firstAid:        { key: 'firstAid',        label: 'First Aid',       icon: 'heart-pulse' },
  equipment_rental:{ key: 'equipment_rental',label: 'Equipment Rental', icon: 'package' },
  referee:         { key: 'referee',         label: 'Referee',         icon: 'shield-check' },
  shower:          { key: 'shower',          label: 'Shower',          icon: 'shower-head' },
  ac:              { key: 'ac',              label: 'Air Conditioned', icon: 'snowflake' },
};

// ─── Booking Status ───────────────────────────────────────────────────────────
export const BOOKING_STATUS = {
  PENDING_PAYMENT:  'pending_payment',
  PENDING_APPROVAL: 'pending_approval',
  CONFIRMED:        'confirmed',
  COMPLETED:        'completed',
  CANCELLED:        'cancelled',
  NO_SHOW:          'no_show',
};

export const BOOKING_STATUS_CONFIG = {
  pending_payment:  { label: 'Pending Payment', color: '#F59E0B', bg: '#FEF3C7', icon: 'clock' },
  pending_approval: { label: 'Pending Verification', color: '#3B82F6', bg: '#DBEAFE', icon: 'shield-alert' },
  confirmed:        { label: 'Confirmed',       color: '#10B981', bg: '#D1FAE5', icon: 'check-circle' },
  completed:        { label: 'Completed',       color: '#3B82F6', bg: '#DBEAFE', icon: 'trophy' },
  cancelled:        { label: 'Cancelled',       color: '#EF4444', bg: '#FEE2E2', icon: 'x-circle' },
  no_show:          { label: 'No Show',         color: '#6B7280', bg: '#F3F4F6', icon: 'alert-circle' },
};

// ─── Payment Status ───────────────────────────────────────────────────────────
export const PAYMENT_STATUS = {
  PENDING:  'pending',
  PARTIAL:  'partial',
  PAID:     'paid',
  REFUNDED: 'refunded',
};

// ─── Slot Status ──────────────────────────────────────────────────────────────
export const SLOT_STATUS = {
  AVAILABLE:   'available',
  BOOKED:      'booked',
  LOCKED:      'locked',
  BLOCKED:     'blocked',
  MAINTENANCE: 'maintenance',
};

export const SLOT_STATUS_CONFIG = {
  available:   { label: 'Available',    color: '#00C47D', bg: '#ECFDF5', textColor: '#065F46' },
  booked:      { label: 'Booked',       color: '#9CA3AF', bg: '#F3F4F6', textColor: '#6B7280' },
  locked:      { label: 'Locked',       color: '#F59E0B', bg: '#FEF3C7', textColor: '#92400E' },
  blocked:     { label: 'Blocked',      color: '#1A1A2E', bg: '#E5E7EB', textColor: '#374151' },
  maintenance: { label: 'Maintenance',  color: '#6366F1', bg: '#EEF2FF', textColor: '#4338CA' },
  selected:    { label: 'Selected',     color: '#00C47D', bg: '#00C47D', textColor: '#FFFFFF' },
};

// ─── Turf Status ──────────────────────────────────────────────────────────────
export const TURF_STATUS = {
  PENDING:   'pending',
  ACTIVE:    'active',
  SUSPENDED: 'suspended',
  REJECTED:  'rejected',
};

// ─── Loyalty ──────────────────────────────────────────────────────────────────
export const LOYALTY_TIERS = {
  bronze:   { label: 'Bronze',   color: '#CD7F32', bg: '#FDE68A', emoji: '🥉', threshold: 0 },
  silver:   { label: 'Silver',   color: '#C0C0C0', bg: '#E5E7EB', emoji: '🥈', threshold: 500 },
  gold:     { label: 'Gold',     color: '#FFD700', bg: '#FEF3C7', emoji: '🥇', threshold: 2000 },
  platinum: { label: 'Platinum', color: '#E5E4E2', bg: '#F3F4F6', emoji: '💎', threshold: 5000 },
};

// ─── User Roles ───────────────────────────────────────────────────────────────
export const ROLES = {
  CUSTOMER: 'customer',
  OWNER:    'owner',
  ADMIN:    'admin',
};

// ─── Days of Week ─────────────────────────────────────────────────────────────
export const DAYS_OF_WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export const DAY_LABELS = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu',
  friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};

// ─── Default Operating Hours ──────────────────────────────────────────────────
export const DEFAULT_OPERATING_HOURS = DAYS_OF_WEEK.reduce((acc, day) => {
  acc[day] = { open: '06:00', close: '23:00', isClosed: false };
  return acc;
}, {});

// ─── Review Tags ──────────────────────────────────────────────────────────────
export const REVIEW_TAGS = [
  { key: 'great_surface',   label: 'Great Surface',   emoji: '🌿' },
  { key: 'good_lighting',   label: 'Good Lighting',   emoji: '💡' },
  { key: 'clean_facility',  label: 'Clean Facility',  emoji: '✨' },
  { key: 'helpful_staff',   label: 'Helpful Staff',   emoji: '👍' },
  { key: 'good_value',      label: 'Good Value',      emoji: '💰' },
];

// ─── Notification Types ───────────────────────────────────────────────────────
export const NOTIFICATION_TYPES = {
  BOOKING_CONFIRM: 'booking_confirm',
  BOOKING_CANCEL:  'booking_cancel',
  REMINDER:        'reminder',
  OFFER:           'offer',
  SYSTEM:          'system',
};

// ─── Routes ───────────────────────────────────────────────────────────────────
export const ROUTES = {
  SPLASH:           '/',
  HOME:             '/home',
  EXPLORE:          '/explore',
  TURF_DETAIL:      '/turf/:id',
  BOOKING_FLOW:     '/booking/:turfId/:sport',
  PAYMENT:          '/payment/:bookingId',
  BOOKING_SUCCESS:  '/booking-success/:id',
  MY_BOOKINGS:      '/my-bookings',
  BOOKING_DETAIL:   '/booking/:id/detail',
  FAVORITES:        '/favorites',
  NOTIFICATIONS:    '/notifications',
  LOYALTY:          '/loyalty',
  PROFILE:          '/profile',
  REVIEW:           '/review/:bookingId',
  AUTH:             '/auth',
  // Owner
  OWNER_DASHBOARD:  '/owner/dashboard',
  OWNER_TURFS:      '/owner/turfs',
  OWNER_TURF_NEW:   '/owner/turf/new',
  OWNER_TURF_EDIT:  '/owner/turf/:id/edit',
  OWNER_SLOTS:      '/owner/slots/:turfId',
  OWNER_BOOKINGS:   '/owner/bookings',
  OWNER_ANALYTICS:  '/owner/analytics',
  OWNER_PROFILE:    '/owner/profile',
  // Admin
  ADMIN_DASHBOARD:  '/admin/dashboard',
  ADMIN_APPROVALS:  '/admin/approvals',
  ADMIN_TURFS:      '/admin/turfs',
  ADMIN_USERS:      '/admin/users',
  ADMIN_BOOKINGS:   '/admin/bookings',
  ADMIN_REVENUE:    '/admin/revenue',
  ADMIN_BANNERS:    '/admin/banners',
  ADMIN_SETTINGS:   '/admin/settings',
};

// ─── Platform Defaults ────────────────────────────────────────────────────────
export const PLATFORM_DEFAULTS = {
  commissionPercent: 0, // Deprecated: monetization model simplified to flat platform fee only
  taxPercent: 0,
  platformFee: 20, // Flat fee in INR per booking
  loyaltyPointsPerRupee: 0.1,    // 1 point per ₹10
  loyaltyRedemptionRate: 0.1,    // 100 points = ₹10
  maxTurfsPerOwner: 5,
  slotLockMinutes: 10,
  maxGalleryImages: 10,
  maxUploadSizeMB: 5,
  searchDebounceMs: 300,
  bannerAutoplayMs: 3000,
  toastDurationMs: 3000,
  advanceBookingDays: 14,
};
