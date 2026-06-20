// ─── Slot Management Service ──────────────────────────────────────────────────
import { 
  dbGet, 
  dbSet, 
  dbUpdate, 
  dbListen, 
  dbMultiUpdate 
} from '../config/firebase.js';
import { SLOT_STATUS, PLATFORM_DEFAULTS } from '../config/constants.js';

export const slotService = {
  /** Get slots for a specific turf, date, sport, and court. Generates them if not present. */
  async getSlots(turfId, dateKey, sportKey, courtIndex = 0) {
    const path = `slots/${turfId}/${dateKey}/${sportKey}/${courtIndex}`;
    let slots = await dbGet(path);

    // If slots don't exist in the database, generate them based on operating hours
    if (!slots) {
      slots = await this.generateSlots(turfId, dateKey, sportKey, courtIndex);
      await dbSet(path, slots);
    } else {
      // Check for expired locks and clean them up
      slots = await this._cleanExpiredLocksInline(turfId, dateKey, sportKey, courtIndex, slots);
    }

    return slots;
  },

  /** Generate slot templates based on the turf's operating hours */
  async generateSlots(turfId, dateKey, sportKey, courtIndex = 0) {
    // 1. Fetch turf config
    const turf = await dbGet(`turfs/${turfId}`);
    if (!turf) throw new Error('Turf not found');

    // 2. Determine day of the week from dateKey (YYYY-MM-DD)
    const [y, m, d] = dateKey.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = days[date.getDay()];

    // Get operating hours for today
    const hours = turf.operatingHours?.[dayName] || { open: '06:00', close: '23:00', isClosed: false };
    const sportConfig = turf.sportsConfig?.[sportKey] || {};
    let basePrice = Number(sportConfig.pricePerHour || 800);
    if (sportConfig.grounds && sportConfig.grounds[courtIndex]) {
      basePrice = Number(sportConfig.grounds[courtIndex].pricePerHour || basePrice);
    }

    const generatedSlots = {};
    if (hours.isClosed) return generatedSlots;

    // Start generating slots hour-by-hour
    let [openHour, openMin] = hours.open.split(':').map(Number);
    const [closeHour, closeMin] = hours.close.split(':').map(Number);

    while (openHour < closeHour || (openHour === closeHour && openMin < closeMin)) {
      const nextHour = openHour + 1;
      const nextMin = openMin; // hourly slots standard

      if (nextHour > closeHour || (nextHour === closeHour && nextMin > closeMin)) {
        break; // Stop if next hour exceeds closing time
      }

      const startPad = String(openHour).padStart(2, '0');
      const startMinPad = String(openMin).padStart(2, '0');
      const endPad = String(nextHour).padStart(2, '0');
      const endMinPad = String(nextMin).padStart(2, '0');

      const slotKey = `${startPad}:${startMinPad}`;
      
      // Dynamic Pricing Rules: Time, Weekend, and Season
      let slotPrice = basePrice;
      const ground = sportConfig.grounds?.[courtIndex] || {};
      const rules = ground.pricingRules || {};

      // Check for custom hourly price overrides
      const customRules = rules.customTimePricing || [];
      const slotStartMin = openHour * 60 + openMin;
      const slotEndMin = nextHour * 60 + nextMin;
      
      let matchedCustomPrice = null;
      for (const cr of customRules) {
        if (!cr.start || !cr.end || cr.price == null || cr.price === '') continue;
        const [cStartHour, cStartMin] = cr.start.split(':').map(Number);
        const [cEndHour, cEndMin] = cr.end.split(':').map(Number);
        const ruleStartMin = cStartHour * 60 + cStartMin;
        const ruleEndMin = cEndHour * 60 + cEndMin;
        
        // Match if slot fits fully inside the rule's custom time range
        if (slotStartMin >= ruleStartMin && slotEndMin <= ruleEndMin) {
          matchedCustomPrice = Number(cr.price);
          break;
        }
      }

      if (matchedCustomPrice !== null) {
        slotPrice = matchedCustomPrice;
      } else {
        // Fallback to owner-configured rules only:
        
        // 1. Weekend Premium
        if (rules.weekendEnabled === true) {
          const isWeekend = dayName === 'saturday' || dayName === 'sunday';
          if (isWeekend) {
            const weekendPremium = rules.weekendPremium != null && rules.weekendPremium !== '' ? Number(rules.weekendPremium) : 100;
            slotPrice += weekendPremium;
          }
        }

        // 2. Peak Hour Premium
        if (rules.peakEnabled === true) {
          const peakPremium = rules.peakPremium != null && rules.peakPremium !== '' ? Number(rules.peakPremium) : 150;
          const peakStartHour = parseInt((rules.peakStart || '16:00').split(':')[0], 10);
          const peakEndHour = parseInt((rules.peakEnd || '22:00').split(':')[0], 10);
          const isPeakHour = openHour >= peakStartHour && openHour < peakEndHour;
          if (isPeakHour) {
            slotPrice += peakPremium;
          }
        }

        // 3. Off-Peak Hour Discount
        if (rules.offPeakEnabled === true) {
          const offPeakDiscount = rules.offPeakDiscount != null && rules.offPeakDiscount !== '' ? Number(rules.offPeakDiscount) : 100;
          const offPeakStartHour = parseInt((rules.offPeakStart || '11:00').split(':')[0], 10);
          const offPeakEndHour = parseInt((rules.offPeakEnd || '15:00').split(':')[0], 10);
          const isOffPeakHour = openHour >= offPeakStartHour && openHour < offPeakEndHour;
          if (isOffPeakHour) {
            slotPrice = Math.max(300, slotPrice - offPeakDiscount);
          }
        }

        // 4. Monsoon Adjustment (Kerala June-August)
        if (rules.monsoonEnabled === true) {
          const month = date.getMonth() + 1; // June = 6, July = 7, August = 8
          const isMonsoon = month >= 6 && month <= 8;
          if (isMonsoon) {
            const type = rules.monsoonType || 'discount';
            const pct = rules.monsoonValue != null && rules.monsoonValue !== '' ? Number(rules.monsoonValue) : 15;
            if (type === 'discount') {
              slotPrice = Math.max(300, Math.round(slotPrice * ((100 - pct) / 100)));
            } else if (type === 'premium') {
              slotPrice = Math.round(slotPrice * ((100 + pct) / 100));
            }
          }
        }
      }

      // Slot model
      generatedSlots[slotKey] = {
        key: slotKey,
        timeLabel: `${this._format12Hour(openHour, openMin)} - ${this._format12Hour(nextHour, nextMin)}`,
        status: SLOT_STATUS.AVAILABLE,
        price: slotPrice,
        lockedBy: null,
        lockExpires: null,
        bookingId: null,
        bookedBy: null
      };

      openHour = nextHour;
    }

    return generatedSlots;
  },

  /** Lock a slot list for a user for 10 minutes */
  async lockSlots(turfId, dateKey, sportKey, courtIndex, slotKeys, userId) {
    const now = Date.now();
    const expiry = now + PLATFORM_DEFAULTS.slotLockMinutes * 60 * 1000;
    const updates = {};

    // Check availability first
    const path = `slots/${turfId}/${dateKey}/${sportKey}/${courtIndex}`;
    const slots = await dbGet(path);
    if (!slots) throw new Error('Slots not generated yet.');

    for (const key of slotKeys) {
      const slot = slots[key];
      if (!slot) throw new Error(`Slot ${key} not found.`);
      
      // If locked but lock expired, we can override
      const isLocked = slot.status === SLOT_STATUS.LOCKED && slot.lockExpires && slot.lockExpires > now;
      if (slot.status === SLOT_STATUS.BOOKED || isLocked || slot.status === SLOT_STATUS.BLOCKED) {
        throw new Error(`Slot ${slot.timeLabel} is no longer available.`);
      }

      updates[`${path}/${key}/status`] = SLOT_STATUS.LOCKED;
      updates[`${path}/${key}/lockedBy`] = userId;
      updates[`${path}/${key}/lockExpires`] = expiry;
    }

    await dbMultiUpdate(updates);
    return true;
  },

  /** Unlock slots (release lock) */
  async releaseSlots(turfId, dateKey, sportKey, courtIndex, slotKeys) {
    const updates = {};
    const path = `slots/${turfId}/${dateKey}/${sportKey}/${courtIndex}`;

    slotKeys.forEach(key => {
      updates[`${path}/${key}/status`] = SLOT_STATUS.AVAILABLE;
      updates[`${path}/${key}/lockedBy`] = null;
      updates[`${path}/${key}/lockExpires`] = null;
    });

    await dbMultiUpdate(updates);
    return true;
  },

  /** Owner: Block specific slot */
  async blockSlot(turfId, dateKey, sportKey, courtIndex, slotKey, reason = 'Blocked by owner') {
    const path = `slots/${turfId}/${dateKey}/${sportKey}/${courtIndex}/${slotKey}`;
    return dbUpdate(path, {
      status: SLOT_STATUS.BLOCKED,
      blockReason: reason
    });
  },

  /** Owner: Unblock slot */
  async unblockSlot(turfId, dateKey, sportKey, courtIndex, slotKey) {
    const path = `slots/${turfId}/${dateKey}/${sportKey}/${courtIndex}/${slotKey}`;
    return dbUpdate(path, {
      status: SLOT_STATUS.AVAILABLE,
      blockReason: null
    });
  },

  /** Listen to slot status changes in real-time */
  listenToSlots(turfId, dateKey, sportKey, courtIndex = 0, callback) {
    const path = `slots/${turfId}/${dateKey}/${sportKey}/${courtIndex}`;
    return dbListen(path, (slots) => {
      if (!slots) {
        // If not found, fetch & trigger generation
        this.getSlots(turfId, dateKey, sportKey, courtIndex).then(newSlots => callback(newSlots));
      } else {
        // Inline check expired locks before pushing update
        const now = Date.now();
        let updated = false;
        const cleanedSlots = { ...slots };

        Object.keys(cleanedSlots).forEach(key => {
          const slot = cleanedSlots[key];
          if (slot.status === SLOT_STATUS.LOCKED && slot.lockExpires && slot.lockExpires < now) {
            cleanedSlots[key] = {
              ...slot,
              status: SLOT_STATUS.AVAILABLE,
              lockedBy: null,
              lockExpires: null
            };
            updated = true;
          }
        });

        if (updated) {
          dbSet(path, cleanedSlots);
        }
        callback(cleanedSlots);
      }
    });
  },

  // ─── Private Helpers ────────────────────────────────────────────────────────
  
  _format12Hour(hour, min) {
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 || 12;
    const mStr = String(min).padStart(2, '0');
    return `${h12}:${mStr} ${ampm}`;
  },

  async _cleanExpiredLocksInline(turfId, dateKey, sportKey, courtIndex, slots) {
    const now = Date.now();
    const updates = {};
    let hasUpdates = false;

    Object.keys(slots).forEach(key => {
      const slot = slots[key];
      if (slot.status === SLOT_STATUS.LOCKED && slot.lockExpires && slot.lockExpires < now) {
        updates[`slots/${turfId}/${dateKey}/${sportKey}/${courtIndex}/${key}/status`] = SLOT_STATUS.AVAILABLE;
        updates[`slots/${turfId}/${dateKey}/${sportKey}/${courtIndex}/${key}/lockedBy`] = null;
        updates[`slots/${turfId}/${dateKey}/${sportKey}/${courtIndex}/${key}/lockExpires`] = null;
        slots[key].status = SLOT_STATUS.AVAILABLE;
        slots[key].lockedBy = null;
        slots[key].lockExpires = null;
        hasUpdates = true;
      }
    });

    if (hasUpdates) {
      await dbMultiUpdate(updates);
    }
    return slots;
  }
};

export default slotService;
