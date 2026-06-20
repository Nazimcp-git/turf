// ─── Skeleton Shimmer Loaders ─────────────────────────────────────────────────
// Generates shimmer skeleton HTML matching real component shapes

export const Skeleton = {
  /** Single skeleton block */
  block(w = '100%', h = '1rem', rounded = '0.5rem', className = '') {
    return `<div class="skeleton ${className}" style="width:${w};height:${h};border-radius:${rounded};"></div>`;
  },

  /** Turf card skeleton */
  turfCard() {
    return `
      <div class="bg-white dark:bg-navy-light rounded-2xl overflow-hidden shadow-sm">
        <div class="skeleton w-full" style="height:180px;border-radius:0;"></div>
        <div class="p-4 space-y-3">
          <div class="flex gap-2">
            ${this.block('60px', '22px', '9999px')}
            ${this.block('60px', '22px', '9999px')}
          </div>
          ${this.block('75%', '18px')}
          ${this.block('50%', '14px')}
          <div class="flex justify-between items-center pt-1">
            ${this.block('80px', '16px')}
            ${this.block('90px', '36px', '0.75rem')}
          </div>
        </div>
      </div>
    `;
  },

  /** Horizontal turf card skeleton */
  turfCardHorizontal() {
    return `
      <div class="flex gap-3 bg-white dark:bg-navy-light rounded-2xl p-3 shadow-sm">
        <div class="skeleton flex-shrink-0" style="width:100px;height:100px;border-radius:0.75rem;"></div>
        <div class="flex-1 space-y-2 py-1">
          ${this.block('70%', '16px')}
          ${this.block('50%', '12px')}
          ${this.block('40%', '14px')}
          ${this.block('60px', '28px', '9999px')}
        </div>
      </div>
    `;
  },

  /** Turf detail page skeleton */
  turfDetail() {
    return `
      <div class="space-y-4">
        <div class="skeleton w-full" style="height:250px;border-radius:0;"></div>
        <div class="px-4 space-y-3">
          ${this.block('80%', '24px')}
          ${this.block('60%', '16px')}
          ${this.block('40%', '14px')}
          <div class="flex gap-3 pt-2">
            ${this.block('80px', '36px', '0.75rem')}
            ${this.block('80px', '36px', '0.75rem')}
            ${this.block('80px', '36px', '0.75rem')}
          </div>
          <div class="pt-4 space-y-2">
            ${this.block('100%', '14px')}
            ${this.block('100%', '14px')}
            ${this.block('60%', '14px')}
          </div>
        </div>
      </div>
    `;
  },

  /** Booking card skeleton */
  bookingCard() {
    return `
      <div class="flex gap-3 bg-white dark:bg-navy-light rounded-2xl p-4 shadow-sm">
        <div class="skeleton flex-shrink-0" style="width:64px;height:64px;border-radius:0.75rem;"></div>
        <div class="flex-1 space-y-2">
          ${this.block('70%', '16px')}
          ${this.block('50%', '12px')}
          ${this.block('40%', '12px')}
          <div class="flex gap-2 pt-1">
            ${this.block('70px', '28px', '0.5rem')}
            ${this.block('70px', '28px', '0.5rem')}
          </div>
        </div>
      </div>
    `;
  },

  /** Dashboard stats skeleton */
  dashboardStats(count = 4) {
    return `
      <div class="grid grid-cols-2 gap-3">
        ${Array(count).fill('').map(() => `
          <div class="bg-white dark:bg-navy-light rounded-2xl p-4 space-y-2">
            ${this.block('40%', '12px')}
            ${this.block('60%', '28px')}
          </div>
        `).join('')}
      </div>
    `;
  },

  /** Slot grid skeleton */
  slotGrid() {
    return `
      <div class="grid grid-cols-3 gap-2">
        ${Array(12).fill('').map(() => `
          <div class="skeleton" style="height:52px;border-radius:0.75rem;"></div>
        `).join('')}
      </div>
    `;
  },

  /** Banner skeleton */
  banner() {
    return `<div class="skeleton mx-4" style="height:160px;border-radius:1rem;"></div>`;
  },

  /** Category grid skeleton */
  categoryGrid() {
    return `
      <div class="flex gap-4 overflow-hidden px-4">
        ${Array(5).fill('').map(() => `
          <div class="flex flex-col items-center gap-2 flex-shrink-0">
            <div class="skeleton" style="width:56px;height:56px;border-radius:1rem;"></div>
            ${this.block('48px', '10px')}
          </div>
        `).join('')}
      </div>
    `;
  },

  /** List of items skeleton */
  list(count = 3, itemHeight = '72px') {
    return `
      <div class="space-y-3">
        ${Array(count).fill('').map(() => `
          <div class="skeleton" style="height:${itemHeight};border-radius:1rem;"></div>
        `).join('')}
      </div>
    `;
  },

  /** Profile page skeleton */
  profile() {
    return `
      <div class="space-y-4 px-4 pt-8">
        <div class="flex flex-col items-center gap-3">
          <div class="skeleton" style="width:80px;height:80px;border-radius:50%;"></div>
          ${this.block('120px', '20px')}
          ${this.block('160px', '14px')}
        </div>
        <div class="skeleton" style="height:100px;border-radius:1rem;"></div>
        <div class="grid grid-cols-4 gap-3">
          ${Array(4).fill('').map(() => `
            <div class="skeleton" style="height:60px;border-radius:0.75rem;"></div>
          `).join('')}
        </div>
        ${this.list(5, '52px')}
      </div>
    `;
  },
};

export default Skeleton;
