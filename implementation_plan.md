# TurfMate Kerala — Implementation Plan

> **BookMyShow for Sports Turfs in Kerala**
> Vanilla JS ES6+ · Tailwind CSS CDN · Firebase RTDB + Auth · ImageKit.io · Zero NPM

---

## User Review Required

> [!IMPORTANT]
> **Firebase & ImageKit Credentials:** I will scaffold the config files with placeholder values. You must provide your own:
> - Firebase project config (apiKey, authDomain, projectId, etc.)
> - ImageKit public key, URL endpoint, and authentication endpoint
> - Razorpay test key (for payment simulation)
>
> Without these, Auth, DB, image uploads, and payments will not function.

> [!WARNING]
> **Scope & Build Time:** This is a ~60-file, production-grade SPA. I will build it in **6 phases**, each self-contained and testable. The full build will take significant execution time. I recommend reviewing each phase before proceeding to the next.

> [!IMPORTANT]
> **Tailwind CSS Version:** The prompt specifies Tailwind CSS via CDN. I will use the **Tailwind CSS Play CDN** (`<script src="https://cdn.tailwindcss.com">`) which is v3.x and supports custom config inline. This is the standard approach for zero-npm Tailwind projects.

---

## Open Questions

1. **Demo/Seed Data:** Should I pre-populate Firebase with realistic Kerala turf data (e.g., "Greenfield Turf Kakkanad", "KickOff Arena Kozhikode") so the app has content on first load? Or will you add data manually through the Owner flow?

2. **Firebase Phone Auth:** Phone OTP requires Firebase Blaze plan + reCAPTCHA. Should I implement it fully (may fail without Blaze) or provide a mock OTP flow for development?

3. **ImageKit Auth Endpoint:** Secure ImageKit uploads require a server-side auth endpoint. Options:
   - **A)** Use Firebase Cloud Functions for the auth endpoint (requires Blaze plan)
   - **B)** Use unsigned/client-side uploads with public key only (less secure, fine for demo)
   - **C)** Mock image uploads with placeholder URLs for now

4. **Dark Mode Priority:** Should I implement the full light/dark/system theme toggle from Phase 1, or focus on light mode first and add dark mode as polish?

5. **Malayalam Language:** The profile mentions English/Malayalam toggle. Should I implement i18n infrastructure now, or defer to a future phase?

---

## Architecture Overview

```mermaid
graph TB
    subgraph "Browser (Single Page App)"
        HTML["index.html<br/>Single shell"]
        SW["sw.js<br/>Service Worker"]
        APP["app.js<br/>Entry point"]
        
        subgraph "Core Infrastructure"
            ROUTER["router.js<br/>Hash SPA Router"]
            STORE["store.js<br/>Reactive State"]
            FB["firebase.js<br/>Firebase Init"]
            IK["imagekit.js<br/>ImageKit Helper"]
            CONST["constants.js<br/>Enums & Config"]
        end
        
        subgraph "Services Layer"
            AUTH["authService"]
            TURF["turfService"]
            BOOK["bookingService"]
            SLOT["slotService"]
            USER["userService"]
            REV["reviewService"]
            NOTIF["notificationService"]
            PAY["paymentService"]
            ANALYTICS["analyticsService"]
            SEARCH["searchService"]
            IMG["imageService"]
        end
        
        subgraph "UI Components"
            NAV["BottomNav, TopBar"]
            MODAL["Toast, Modal, Drawer"]
            SKEL["Skeleton, Spinner"]
            CARDS["TurfCard, BookingCard"]
            BOOKING_UI["DateStrip, SlotGrid"]
            HOME_UI["HeroBanner, CategoryGrid"]
        end
        
        subgraph "Pages"
            CUST["Customer: Home, Explore,<br/>TurfDetail, Booking, Profile..."]
            OWN["Owner: Dashboard, TurfEditor,<br/>SlotManager, Analytics..."]
            ADM["Admin: Dashboard, Approvals,<br/>Users, Revenue..."]
        end
    end
    
    subgraph "External Services"
        FIREBASE["Firebase RTDB + Auth"]
        IMAGEKIT["ImageKit.io CDN"]
        LEAFLET["Leaflet.js Maps"]
        CHARTJS["Chart.js"]
        RAZORPAY["Razorpay Checkout"]
    end
    
    APP --> ROUTER --> STORE
    ROUTER --> CUST & OWN & ADM
    CUST & OWN & ADM --> NAV & MODAL & SKEL & CARDS & BOOKING_UI & HOME_UI
    CUST & OWN & ADM --> AUTH & TURF & BOOK & SLOT & USER & REV & NOTIF & PAY & ANALYTICS & SEARCH & IMG
    AUTH & TURF & BOOK & SLOT --> FIREBASE
    IMG --> IMAGEKIT
```

---

## Phase 1: Foundation & Infrastructure

> Goal: Get the app shell running — routing, state, Firebase connection, all CDN libs loaded, and the design system configured.

### Core Shell

#### [NEW] [index.html](file:///c:/Users/hp/Documents/nazim/turf/index.html)
- Single HTML file — the only HTML in the project
- Loads all CDN dependencies in `<head>`:
  - Tailwind CSS Play CDN with custom config (colors, fonts, border-radius)
  - Google Fonts (Inter 400, 500, 600, 700)
  - Lucide Icons CDN
  - Firebase SDK (v9 compat or v10 CDN modules)
  - Leaflet.js CSS + JS
  - Chart.js
  - QRCode.js
- `<body>` contains:
  - `<div id="app">` — main page container
  - `<div id="bottom-nav">` — sticky bottom nav
  - `<div id="toast-container">` — toast stack
  - `<div id="modal-container">` — modal/bottom-sheet overlay
  - `<div id="drawer-container">` — side drawer
  - `<div id="splash-container">` — splash screen
- Custom CSS in `<style>` block for:
  - Page transition animations (slide-left, slide-right, fade)
  - Shimmer skeleton keyframes
  - Toast enter/exit animations
  - Bottom sheet slide-up/down
  - Safe area insets for PWA
  - Custom scrollbar hiding for horizontal scrolls
  - Confetti animation keyframes

#### [NEW] [manifest.json](file:///c:/Users/hp/Documents/nazim/turf/manifest.json)
- PWA manifest with TurfMate branding
- `name`, `short_name`, `theme_color: #00C47D`, `background_color: #1A1A2E`
- `display: standalone`, `orientation: portrait`
- Icons: 192×192 and 512×512

#### [NEW] [sw.js](file:///c:/Users/hp/Documents/nazim/turf/sw.js)
- Cache-first strategy for static assets (CDN libs, fonts, icons)
- Network-first for API calls
- Offline shell: serve cached `index.html` when offline

---

### Config Layer

#### [NEW] [js/config/firebase.js](file:///c:/Users/hp/Documents/nazim/turf/js/config/firebase.js)
- Initialize Firebase app with config object (placeholder keys)
- Export `db` (Realtime Database ref), `auth` (Firebase Auth instance)
- Export helper: `dbRef(path)`, `dbSet`, `dbGet`, `dbPush`, `dbUpdate`, `dbRemove`, `dbListen`
- All Firebase RTDB operations wrapped as clean async functions

#### [NEW] [js/config/imagekit.js](file:///c:/Users/hp/Documents/nazim/turf/js/config/imagekit.js)
- ImageKit public key, URL endpoint constants
- `uploadToImageKit(file, folder)` — FormData upload
- `ikUrl(path, transforms)` — URL builder with transformations (width, height, format auto, quality)
- `ikThumb(url, w, h)` — shorthand for thumbnail transform

#### [NEW] [js/config/constants.js](file:///c:/Users/hp/Documents/nazim/turf/js/config/constants.js)
- `SPORTS` enum: `{ football: { label, icon, emoji }, cricket: {...}, ... }`
- `DISTRICTS` array: all 14 Kerala districts
- `AMENITIES` map: `{ parking: { label, icon }, ... }`
- `ROUTES` map: route name → hash path
- `BOOKING_STATUS`, `PAYMENT_STATUS`, `TURF_STATUS` enums
- `LOYALTY_TIERS` with thresholds and colors
- `DAYS_OF_WEEK` array
- `DEFAULT_OPERATING_HOURS`
- Brand colors, animation durations

---

### Router

#### [NEW] [js/router/router.js](file:///c:/Users/hp/Documents/nazim/turf/js/router/router.js)
- Hash-based SPA router (`window.addEventListener('hashchange', ...)`)
- Route table matching the spec (all ~30 routes)
- Dynamic parameter extraction: `/turf/:id` → `{ id: 'abc123' }`
- Query string parsing: `#/explore?sport=football` → `{ sport: 'football' }`
- **Route guards:**
  - Check `auth` flag → redirect to `#/auth` if not logged in
  - Check `role` flag → redirect to `#/home` if unauthorized
- **Page transitions:** CSS class-based slide animations
  - Forward navigation: slide-left
  - Back navigation: slide-right (maintain history stack)
- Lazy page loading: each route calls `import()` for the page module
- `router.navigate(path)`, `router.back()`, `router.replace(path)`
- Expose `router.params`, `router.query`, `router.currentRoute`

---

### Reactive Store

#### [NEW] [js/store/store.js](file:///c:/Users/hp/Documents/nazim/turf/js/store/store.js)
- Observer/pub-sub pattern for reactive state
- `store.get(key)`, `store.set(key, value)`, `store.subscribe(key, callback)`
- Proxy-based reactivity for nested objects
- Initial state as defined in spec (currentUser, userProfile, bookingDraft, theme, etc.)
- `store.reset(key)` to reset to initial value
- Persist certain keys to localStorage: `theme`, `selectedDistrict`, `recentSearches`
- `store.batch(updates)` for multiple state changes without multiple notifications

---

### Entry Point

#### [NEW] [js/app.js](file:///c:/Users/hp/Documents/nazim/turf/js/app.js)
- Boot sequence:
  1. Show splash screen
  2. Initialize Firebase
  3. Initialize store (load persisted state)
  4. Set up auth state listener (`onAuthStateChanged`)
  5. Initialize router
  6. Check onboarding status
  7. Route to appropriate initial page
- Register global error handler
- Register online/offline listeners
- Register service worker

---

### PWA Assets

#### [NEW] [assets/icons/icon-192.png](file:///c:/Users/hp/Documents/nazim/turf/assets/icons/icon-192.png)
#### [NEW] [assets/icons/icon-512.png](file:///c:/Users/hp/Documents/nazim/turf/assets/icons/icon-512.png)
- Generated via the image generation tool — TurfMate logo on green background

---

## Phase 2: Core UI Components

> Goal: Build all reusable UI primitives so pages can compose them without duplication.

### Navigation & Layout

#### [NEW] [js/components/ui/BottomNav.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/BottomNav.js)
- 4 tabs: Home 🏠, Explore 🔍, Bookings 📅, Profile 👤
- Active state with green indicator dot
- Badge system for unread counts (bookings, notifications)
- Hidden on auth/splash/onboarding/booking-flow pages
- Safe-area-inset-bottom padding for notched phones
- Role-aware: Owner sees "Dashboard" instead of "Bookings", Admin sees "Admin" tab

#### [NEW] [js/components/ui/TopBar.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/TopBar.js)
- Contextual header per page
- Variants: `home` (location + search + bell), `detail` (back + title + share), `simple` (back + title)
- Sticky top with blur backdrop

#### [NEW] [js/components/ui/Toast.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Toast.js)
- Stacked toast system (max 3 visible)
- Types: success ✅, error ❌, warning ⚠️, info ℹ️
- Auto-dismiss with animated progress bar
- Swipe-up to dismiss
- `Toast.show({ message, type, duration })`

#### [NEW] [js/components/ui/Modal.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Modal.js)
- Bottom-sheet style modal
- Slide-up animation, dark overlay, drag handle
- Configurable height (auto, half, full)
- Swipe-down to dismiss
- Focus trapping for accessibility
- `Modal.open({ title, content, actions })`, `Modal.close()`

#### [NEW] [js/components/ui/Drawer.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Drawer.js)
- Slide-from-right filter drawer
- Overlay + drawer panel
- Used by Explore page for full filter panel

#### [NEW] [js/components/ui/Skeleton.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Skeleton.js)
- Shimmer animation via CSS `@keyframes`
- Factory methods: `Skeleton.turfCard()`, `Skeleton.turfDetail()`, `Skeleton.bookingCard()`, `Skeleton.dashboardStats()`, `Skeleton.slotGrid()`
- Each returns an HTML string matching the shape of the real component

#### [NEW] [js/components/ui/Spinner.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Spinner.js)
- Centered loading spinner with TurfMate green
- Variants: inline, overlay, full-page

#### [NEW] [js/components/ui/Tabs.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Tabs.js)
- Horizontal scrollable tab bar
- Active tab underline indicator with slide animation
- `Tabs.render(tabs, activeIndex, onChange)`

#### [NEW] [js/components/ui/Badge.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Badge.js)
- Sport badges, status badges, category badges
- Color-coded per type

#### [NEW] [js/components/ui/Chip.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Chip.js)
- Filter chips with active/inactive states
- Dismissible (× button) variant

#### [NEW] [js/components/ui/Avatar.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Avatar.js)
- Image avatar with ImageKit URL
- Initials fallback (colored background based on name hash)
- Sizes: sm, md, lg

#### [NEW] [js/components/ui/RatingStars.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/RatingStars.js)
- Display mode: filled/half/empty stars
- Input mode: tap to rate (1-5)
- Uses Lucide star icons

#### [NEW] [js/components/ui/EmptyState.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/EmptyState.js)
- SVG illustration + title + subtitle + optional CTA button
- Presets: no-results, no-bookings, no-favorites, no-reviews, offline, error

#### [NEW] [js/components/ui/ImageUploader.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/ImageUploader.js)
- Drag & drop zone with dashed border
- Click to browse / camera capture on mobile
- File validation (type, size 5MB max)
- Upload progress bar per file
- Preview thumbnails with delete button
- Integrates with `imageService.js`

#### [NEW] [js/components/ui/Confirm.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/ui/Confirm.js)
- Confirmation bottom sheet
- Title, message, confirm button (destructive variant), cancel button
- `Confirm.show({ title, message, confirmText, onConfirm })`

---

### Turf Components

#### [NEW] [js/components/turf/TurfCard.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/turf/TurfCard.js)
- Vertical card: cover image (16:9, lazy loaded via ImageKit), favorite heart overlay
- Rating + review count, sport badges
- Turf name, location, price/hr, open/closed status
- "Book Now" CTA button
- Click navigates to `#/turf/:id`

#### [NEW] [js/components/turf/TurfCardHorizontal.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/turf/TurfCardHorizontal.js)
- Compact horizontal layout (thumbnail left, info right)
- Used in search results and "Book Again" section

#### [NEW] [js/components/turf/TurfGallery.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/turf/TurfGallery.js)
- Full-width swipeable image carousel
- Touch swipe + dot indicators
- Pinch-to-zoom on tap (fullscreen lightbox)

#### [NEW] [js/components/turf/TurfAmenities.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/turf/TurfAmenities.js)
- Grid of amenity icons with labels
- Green checkmark for available, gray for unavailable

#### [NEW] [js/components/turf/SportBadge.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/turf/SportBadge.js)
- Pill badge with sport emoji + label
- Color-coded per sport type

#### [NEW] [js/components/turf/TurfMap.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/turf/TurfMap.js)
- Leaflet.js mini-map for single turf location
- Custom green marker
- "Get Directions" link opens Google Maps

---

### Booking Components

#### [NEW] [js/components/booking/DateStrip.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/booking/DateStrip.js)
- Horizontal scrollable strip showing next 14 days
- Each cell: day name (Mon), date (15), month abbreviation
- Today highlighted, selected date has green active state
- Auto-scrolls to selected date

#### [NEW] [js/components/booking/SlotGrid.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/booking/SlotGrid.js)
- Grid of time slots (6 AM - 11 PM typically)
- Color-coded status: available (green), booked (gray), locked (yellow), selected (primary), blocked (dark)
- Tap to select; consecutive multi-select support
- Real-time Firebase listener updates slot colors live
- Shows lock countdown timer on locked slots

#### [NEW] [js/components/booking/DurationPicker.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/booking/DurationPicker.js)
- Quick pills: 1hr, 1.5hr, 2hr, Custom
- Shows calculated total based on duration × price

#### [NEW] [js/components/booking/SportSelector.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/booking/SportSelector.js)
- Card grid of available sports for a turf
- Each card: sport icon, name, price/hr, court count

#### [NEW] [js/components/booking/BookingSummary.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/booking/BookingSummary.js)
- Order summary card with all line items
- Base amount, discount, tax, total, advance due, balance

#### [NEW] [js/components/booking/BookingCard.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/booking/BookingCard.js)
- Booking list card with turf thumbnail, sport, date/time, amount, status
- Action buttons: View Ticket, Cancel

#### [NEW] [js/components/booking/BookingTicket.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/booking/BookingTicket.js)
- Full booking confirmation ticket with dashed borders
- QR code (via qrcode.js), booking number, all details
- Share and Add to Calendar buttons

---

### Home Components

#### [NEW] [js/components/home/HeroBanner.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/home/HeroBanner.js)
- Auto-sliding carousel (3s interval)
- Dot indicators, swipe support
- Loads from `banners` node in Firebase

#### [NEW] [js/components/home/CategoryGrid.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/home/CategoryGrid.js)
- Horizontal scrollable sport icons
- Tap navigates to `#/explore?sport=football`

#### [NEW] [js/components/home/NearbyTurfs.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/home/NearbyTurfs.js)
- Geolocation-based section
- Horizontal scroll of TurfCards
- "Allow location" prompt if not granted

#### [NEW] [js/components/home/FeaturedTurfs.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/home/FeaturedTurfs.js)
- Vertical list of featured turfs (`isFeatured: true`)

#### [NEW] [js/components/home/QuickBook.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/home/QuickBook.js)
- "Book Again" section for repeat customers
- Shows recently booked turfs

#### [NEW] [js/components/home/OfferStrip.js](file:///c:/Users/hp/Documents/nazim/turf/js/components/home/OfferStrip.js)
- Horizontal scrollable promotional offer pills/banners

---

## Phase 3: Services Layer + Auth & Onboarding Pages

> Goal: All Firebase data operations, auth flows, and the first screens users see.

### Services

#### [NEW] [js/services/authService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/authService.js)
- `loginEmail(email, password)` — Firebase email/password sign-in
- `loginGoogle()` — Google OAuth popup
- `loginPhone(phone)` — Phone OTP with reCAPTCHA
- `verifyOTP(confirmationResult, code)` — Verify phone OTP
- `register(userData)` — Create account + write user profile to RTDB
- `logout()` — Sign out + clear store
- `resetPassword(email)` — Password reset email
- `onAuthStateChange(callback)` — Wraps `onAuthStateChanged`
- `getCurrentUser()` — Current Firebase user

#### [NEW] [js/services/turfService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/turfService.js)
- `getAllTurfs(filters)` — Read from `search_index`, apply client-side filters
- `getTurfById(turfId)` — Full turf data from `turfs/$turfId`
- `getFeaturedTurfs()` — Filter by `isFeatured`
- `getTurfsByDistrict(district)` — Filter by district
- `getTurfsByOwner(ownerId)` — Read `owner_turfs/$ownerId` index
- `createTurf(turfData)` — Push to `turfs`, update `owner_turfs`, `search_index`
- `updateTurf(turfId, updates)` — Partial update
- `deleteTurf(turfId)` — Remove + cleanup indexes
- `incrementViewCount(turfId)` — Atomic increment
- `toggleFeatured(turfId)` — Admin toggle
- `updateTurfStatus(turfId, status)` — Admin approve/reject/suspend
- `listenToTurf(turfId, callback)` — Real-time listener

#### [NEW] [js/services/bookingService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/bookingService.js)
- `createBooking(bookingData)` — Generate booking number (TM-YYYYMMDD-XXXX), write to `bookings`, `user_bookings`, `turf_bookings`, update slot statuses
- `cancelBooking(bookingId, reason)` — Check cancellation policy, update status, release slots
- `getBookingById(bookingId)` — Read booking detail
- `getUserBookings(userId, status)` — Read from `user_bookings` index, fetch details
- `getTurfBookings(turfId, dateRange)` — Read from `turf_bookings` index
- `markAsCompleted(bookingId)` — Owner marks as completed
- `listenToUserBookings(userId, callback)` — Real-time

#### [NEW] [js/services/slotService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/slotService.js)
- `generateSlots(turfId, dateKey, sportKey, courtIndex)` — Generate slots from operating hours
- `getSlots(turfId, dateKey, sportKey, courtIndex)` — Read current slots
- `listenToSlots(turfId, dateKey, sportKey, courtIndex, callback)` — Real-time listener
- `lockSlots(turfId, dateKey, sportKey, courtIndex, slotKeys, userId)` — Write lock with 10-min TTL
- `releaseSlots(lockId)` — Remove lock, set slots back to available
- `blockSlot(turfId, dateKey, sportKey, courtIndex, slotKey, reason)` — Owner blocks
- `unblockSlot(...)` — Owner unblocks
- `checkAndCleanExpiredLocks()` — Periodic cleanup of expired locks

#### [NEW] [js/services/userService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/userService.js)
- `getUserProfile(uid)` — Read profile from `users/$uid/profile`
- `updateProfile(uid, updates)` — Update profile fields
- `toggleFavorite(uid, turfId)` — Add/remove from favorites
- `getFavorites(uid)` — Get all favorite turf IDs
- `addLoyaltyPoints(uid, points)` — Increment points, check tier upgrade
- `redeemPoints(uid, points)` — Deduct points
- `getAllUsers()` — Admin: read all user profiles
- `suspendUser(uid)` — Admin action

#### [NEW] [js/services/reviewService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/reviewService.js)
- `submitReview(turfId, reviewData)` — Push to `reviews/$turfId`, update turf stats
- `getReviews(turfId, limit)` — Paginated reviews
- `addOwnerReply(turfId, reviewId, reply)` — Owner reply
- `markHelpful(turfId, reviewId)` — Increment helpfulCount
- `recalculateTurfRating(turfId)` — Recompute average rating

#### [NEW] [js/services/notificationService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/notificationService.js)
- `sendNotification(uid, notifData)` — Push to `users/$uid/notifications`
- `getNotifications(uid)` — Read notifications
- `markAsRead(uid, notifId)` — Update isRead
- `markAllAsRead(uid)` — Bulk update
- `getUnreadCount(uid)` — Count unread
- `listenToNotifications(uid, callback)` — Real-time listener for live bell badge

#### [NEW] [js/services/paymentService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/paymentService.js)
- `initRazorpay(bookingData)` — Load Razorpay SDK, open checkout
- `confirmPayment(bookingId, transactionId)` — Update booking payment status
- `processRefund(bookingId)` — Mark as refunded (mock for now)
- `markPayAtVenue(bookingId)` — Set `paymentMethod: "cash"`, `paymentStatus: "pending"`

#### [NEW] [js/services/analyticsService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/analyticsService.js)
- `getOwnerDashboardStats(ownerId)` — Today's revenue, bookings, etc.
- `getRevenueTimeSeries(turfId, range)` — Daily/weekly/monthly revenue
- `getBookingsBySport(turfId)` — Sport breakdown for donut chart
- `getPeakHours(turfId)` — 7×24 heatmap data
- `getCourtUtilization(turfId)` — Utilization % per court
- `getTopCustomers(turfId)` — Most frequent bookers
- `getPlatformStats()` — Admin: total revenue, users, turfs, bookings

#### [NEW] [js/services/searchService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/searchService.js)
- `search(query, filters)` — Client-side text matching against `search_index`
- `applyFilters(turfs, filters)` — Filter pipeline: sport, price range, district, rating, amenities
- `sortResults(turfs, sortBy)` — Sort: relevance, price, rating, distance
- `addRecentSearch(uid, query)` — Store in user profile
- `getRecentSearches(uid)` — Read recent searches

#### [NEW] [js/services/imageService.js](file:///c:/Users/hp/Documents/nazim/turf/js/services/imageService.js)
- `upload(file, folder)` — Upload to ImageKit, return URL + fileId
- `deleteImage(fileId)` — Delete from ImageKit
- `getTransformedUrl(url, { w, h, q, f })` — Build transformation URL
- `getThumbnail(url, size)` — Shorthand for square thumbnail

---

### Pages (Phase 3)

#### [NEW] [js/pages/SplashPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/SplashPage.js)
- Full-screen dark bg with animated logo
- Ball bounce → logo morph animation (CSS keyframes)
- Tagline fade-in
- Auto-navigate after 2.5s based on onboarding status

#### [NEW] [js/pages/OnboardingPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/OnboardingPage.js)
- 3 swipeable slides with SVG illustrations
- Dot indicators, Next/Skip/Get Started buttons
- Sets `localStorage.turfmate_onboarded` on completion

#### [NEW] [js/pages/AuthPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/AuthPage.js)
- 3 tab views: Login, Register, Phone OTP
- Email + Password login with validation
- Google Sign-In button
- Registration form with Kerala district selector and role picker
- Phone OTP: 6-digit auto-advance input, 60s resend countdown
- Forgot Password flow
- Loading states on all buttons
- Error toast on auth failures

---

## Phase 4: Customer Pages

> Goal: Complete customer-facing experience — discovery, browsing, booking, and profile.

#### [NEW] [js/pages/customer/HomePage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/HomePage.js)
- Composes: TopBar (home variant), HeroBanner, CategoryGrid, NearbyTurfs, OfferStrip, FeaturedTurfs, QuickBook, BottomNav
- Location picker bottom sheet (14 Kerala districts + "Use My Location")
- Pull-to-refresh pattern
- Shimmer skeletons while data loads

#### [NEW] [js/pages/customer/ExplorePage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/ExplorePage.js)
- Auto-focus search bar
- Live search with 300ms debounce against `search_index`
- Filter chips (sport, price, district, rating)
- View toggle: Grid / List / Map
- Map view: Leaflet.js with turf markers and mini-card popups
- Result count + infinite scroll
- Filter drawer for advanced filters
- URL state sync: `#/explore?sport=football&district=Ernakulam`

#### [NEW] [js/pages/customer/TurfDetailPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/TurfDetailPage.js)
- Gallery, info header, tabs (Overview / Sports & Pricing / Reviews)
- Open/Closed indicator based on operating hours
- Call / WhatsApp / Directions buttons
- Amenities grid, operating hours table, cancellation policy
- Leaflet mini-map
- Sport cards with pricing
- Review breakdown + review cards
- Sticky bottom bar: "From ₹X/hr [Book a Slot →]"
- Share button (Web Share API + copy fallback)
- Favorite toggle
- View counter increment

#### [NEW] [js/pages/customer/BookingFlowPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/BookingFlowPage.js)
- Multi-step wizard with progress indicator
- Step 1: Date picker (DateStrip) + Court selector
- Step 2: Slot selection (SlotGrid) with real-time Firebase listener
- Step 3: Player details, promo code, loyalty points
- Step 4: Order summary (BookingSummary)
- Slot locking on selection (10-min TTL)
- Lock countdown timer visible to user
- Next/Back navigation between steps

#### [NEW] [js/pages/customer/PaymentPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/PaymentPage.js)
- Payment method selection (UPI, Card, Net Banking, Pay at Venue)
- Razorpay checkout integration
- Loading state during payment processing
- Error handling with retry option

#### [NEW] [js/pages/customer/BookingSuccessPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/BookingSuccessPage.js)
- Confetti animation (canvas)
- Green checkmark SVG animation
- BookingTicket with QR code
- Share Ticket, Add to Calendar (.ics download), View All Bookings, Home buttons

#### [NEW] [js/pages/customer/MyBookingsPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/MyBookingsPage.js)
- Tabs: Upcoming / Past / Cancelled
- BookingCard list with countdown timers on upcoming
- Cancel flow via Confirm bottom sheet
- Post-play review prompt on past bookings
- Empty states per tab

#### [NEW] [js/pages/customer/BookingDetailPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/BookingDetailPage.js)
- Full booking detail with BookingTicket
- Status timeline
- Cancel option (if policy allows)

#### [NEW] [js/pages/customer/ProfilePage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/ProfilePage.js)
- Avatar upload, name, phone, loyalty card
- Stats row, quick links, settings
- Theme toggle (light/dark/system)
- Logout with confirmation, Delete account (double confirm)

#### [NEW] [js/pages/customer/FavoritesPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/FavoritesPage.js)
- Grid of favorited TurfCards
- Remove favorite on heart toggle

#### [NEW] [js/pages/customer/NotificationsPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/NotificationsPage.js)
- Notification list grouped by date
- Unread indicator dots
- Tap to navigate to relevant page
- "Mark all as read" button

#### [NEW] [js/pages/customer/LoyaltyPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/LoyaltyPage.js)
- Tier progress bar (Bronze → Silver → Gold → Platinum)
- Points balance, earning history, redemption history
- Tier benefits explanation

#### [NEW] [js/pages/customer/ReviewPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/customer/ReviewPage.js)
- Star rating input
- Title and body text fields
- Tag selector (great_surface, good_lighting, etc.)
- Image upload (up to 3 photos)
- Submit review

---

## Phase 5: Owner Dashboard

> Goal: Complete turf owner management — turfs, slots, bookings, analytics.

#### [NEW] [js/pages/owner/OwnerDashboardPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/owner/OwnerDashboardPage.js)
- 4 stat cards (revenue, bookings today, pending, active turfs)
- Quick action buttons
- Today's bookings list (real-time)
- 7-day revenue bar chart (Chart.js)
- Court utilization bars

#### [NEW] [js/pages/owner/OwnerTurfsPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/owner/OwnerTurfsPage.js)
- List of owner's turfs with status badges
- + Add New Turf FAB
- Edit / Manage Slots / View Bookings per turf

#### [NEW] [js/pages/owner/TurfEditorPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/owner/TurfEditorPage.js)
- Multi-section accordion form
- Basic info, Sports & Pricing, Amenities, Operating Hours, Policies, Images
- ImageKit upload integration for cover + gallery
- Create (new) and Edit (existing) modes
- Form validation, save draft, submit for approval

#### [NEW] [js/pages/owner/SlotManagerPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/owner/SlotManagerPage.js)
- Sport + Court + Date selectors
- Slot grid with owner context menu (block/unblock/view booking)
- Bulk actions: Block all, Set holiday, Copy from last week
- Custom pricing override per slot

#### [NEW] [js/pages/owner/OwnerBookingsPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/owner/OwnerBookingsPage.js)
- All bookings across owner's turfs
- Date range filter, sport filter, status filter
- Accept cash payment action
- Mark as completed/no-show

#### [NEW] [js/pages/owner/OwnerAnalyticsPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/owner/OwnerAnalyticsPage.js)
- Revenue over time (line chart)
- Bookings by sport (donut)
- Peak hours heatmap (CSS grid)
- Court utilization (stacked bar)
- Cancellation rate, average booking value (trend lines)
- Top customers table

#### [NEW] [js/pages/owner/OwnerProfilePage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/owner/OwnerProfilePage.js)
- Owner-specific settings
- Bank/UPI details for payouts (display only, configured by admin)

---

## Phase 6: Admin Panel

> Goal: Platform-wide administration — approvals, user management, analytics, configuration.

#### [NEW] [js/pages/admin/AdminDashboardPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/admin/AdminDashboardPage.js)
- KPI cards (revenue, bookings, turfs, users, pending approvals)
- Alerts section (new submissions, flagged reviews, failed payments)
- Recent activity feed

#### [NEW] [js/pages/admin/TurfApprovalPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/admin/TurfApprovalPage.js)
- Queue list of pending turfs
- Preview panel with cover image and basic info
- Approve / Reject (with reason) / Request More Info actions
- Notification sent to owner on decision

#### [NEW] [js/pages/admin/AllTurfsPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/admin/AllTurfsPage.js)
- Searchable, filterable table of all turfs
- Status filters, district filters
- Actions: Feature/Unfeature, Suspend/Reinstate, View, Edit

#### [NEW] [js/pages/admin/AllUsersPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/admin/AllUsersPage.js)
- User management table
- Role filter, search by name/email
- Actions: View profile, Change role, Suspend/Reinstate

#### [NEW] [js/pages/admin/AllBookingsPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/admin/AllBookingsPage.js)
- Platform-wide booking ledger
- Date range, turf, status, payment status filters
- Export functionality (CSV download)

#### [NEW] [js/pages/admin/RevenueReportPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/admin/RevenueReportPage.js)
- Revenue charts: total, by district, by sport
- Commission earned
- Date range selector
- Chart.js visualizations

#### [NEW] [js/pages/admin/BannersPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/admin/BannersPage.js)
- CRUD for home page promotional banners
- Image upload, title, subtitle, CTA link, target district
- Active/Inactive toggle, ordering (drag to reorder)
- Date range for validity

#### [NEW] [js/pages/admin/AdminSettingsPage.js](file:///c:/Users/hp/Documents/nazim/turf/js/pages/admin/AdminSettingsPage.js)
- Platform config: commission %, GST %, loyalty settings
- Tier thresholds
- Save to `platform/config` node

---

## Verification Plan

### Automated Tests
- No test framework (zero npm). Manual verification only.
- Firebase security rules can be tested via the Firebase Emulator Suite if installed.

### Manual Verification

#### Phase 1 Verification
- Open `index.html` in browser via live server
- Confirm all CDN resources load (Tailwind, Firebase, Leaflet, etc.)
- Verify hash routing works: type `#/home`, `#/explore`, `#/auth` in URL bar
- Confirm route guards redirect unauthenticated users
- Verify store reactivity: open console, call `store.set('theme', 'dark')`
- Verify service worker registers (check DevTools → Application)

#### Phase 2 Verification
- Render each UI component in isolation on a test page
- Verify Toast stacking, auto-dismiss, swipe-to-dismiss
- Verify Modal slide-up, overlay, drag-to-dismiss
- Verify Skeleton shimmer animation
- Test BottomNav active states and badge updates
- Test all components on mobile viewport (375px width)

#### Phase 3 Verification
- Register a new user (email/password)
- Login with Google OAuth
- Verify user profile created in Firebase RTDB
- Login/Logout cycle preserves state correctly
- Splash → Onboarding → Auth flow works on first visit
- Subsequent visits skip splash/onboarding

#### Phase 4 Verification
- Browse turfs without login
- Search and filter turfs on Explore page
- View turf detail with all tabs
- Complete full booking flow (select date → slots → payment)
- Verify slots update in real-time (open two browser tabs)
- View booking ticket with QR code
- Cancel booking and verify slots released
- Submit review for completed booking
- Toggle favorites, verify persistence

#### Phase 5 Verification
- Login as owner, verify dashboard loads
- Create a new turf with all fields + image uploads
- Verify turf appears as "pending" in admin queue
- Manage slots: block, unblock, view bookings
- Verify analytics charts render with data
- Owner sees only their turfs' bookings

#### Phase 6 Verification
- Login as admin, verify full dashboard
- Approve a pending turf → verify it becomes active and appears in search
- Reject a turf → verify owner gets notification with reason
- Feature/Unfeature turfs → verify homepage updates
- Manage banners → verify home page carousel updates
- Update platform config → verify changes propagate

---

## File Count Summary

| Category | Count |
|----------|-------|
| Root files (HTML, manifest, SW) | 3 |
| Config (`js/config/`) | 3 |
| Router (`js/router/`) | 1 |
| Store (`js/store/`) | 1 |
| Entry point (`js/app.js`) | 1 |
| Services (`js/services/`) | 11 |
| UI Components (`js/components/ui/`) | 15 |
| Turf Components (`js/components/turf/`) | 6 |
| Booking Components (`js/components/booking/`) | 7 |
| Home Components (`js/components/home/`) | 6 |
| Customer Pages (`js/pages/customer/`) | 12 |
| Owner Pages (`js/pages/owner/`) | 7 |
| Admin Pages (`js/pages/admin/`) | 8 |
| Asset files | 2 |
| **Total** | **~83 files** |
