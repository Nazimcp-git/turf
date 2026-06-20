// ─── User Avatar Component ────────────────────────────────────────────────────
// Displays a user/owner profile image, or initials with a hashed color background

import { ikThumb } from '../../config/imagekit.js';

export const Avatar = {
  /**
   * Render avatar HTML
   * @param {Object} options
   * @param {string} [options.photoURL] - URL to user image
   * @param {string} [options.name="User"] - User displayName (for initials)
   * @param {string} [options.size="md"] - 'sm' (8) | 'md' (12) | 'lg' (16) | 'xl' (24)
   * @param {string} [options.className=""] - Extra Tailwind classes
   * @returns {string} HTML string
   */
  render({ photoURL, name = 'User', size = 'md', className = '' }) {
    const initials = this.getInitials(name);
    const bgColor = this.hashColor(name);

    const sizeClasses = {
      sm: 'w-8 h-8 text-xs',
      md: 'w-12 h-12 text-sm',
      lg: 'w-16 h-16 text-lg',
      xl: 'w-24 h-24 text-2xl',
    }[size] || 'w-12 h-12 text-sm';

    if (photoURL) {
      let thumbUrl = photoURL;
      if (photoURL.includes('imagekit.io')) {
        const thumbSize = { sm: 64, md: 128, lg: 256, xl: 512 }[size] || 128;
        thumbUrl = ikThumb(photoURL, thumbSize);
      }

      return `
        <div class="relative flex-shrink-0 select-none ${sizeClasses} ${className}">
          <img 
            src="${thumbUrl}" 
            alt="${name}" 
            class="w-full h-full rounded-full object-cover border border-gray-100 dark:border-white/10"
            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
          />
          <div 
            class="hidden absolute inset-0 rounded-full flex items-center justify-center font-bold text-white uppercase shadow-inner"
            style="background-color: ${bgColor}"
          >
            ${initials}
          </div>
        </div>
      `;
    }

    return `
      <div 
        class="flex-shrink-0 select-none rounded-full flex items-center justify-center font-bold text-white uppercase shadow-inner ${sizeClasses} ${className}"
        style="background-color: ${bgColor}"
        title="${name}"
      >
        ${initials}
      </div>
    `;
  },

  /** Get initials from display name */
  getInitials(name) {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  },

  /** Generate stable hash color from name */
  hashColor(name) {
    if (!name) return '#00C47D'; // Default primary brand color
    
    // Stable string hashing
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }

    // A list of harmonious darkish color options to keep text readable
    const colors = [
      '#00C47D', // TurfMate Primary
      '#FF6B35', // TurfMate Accent
      '#3B82F6', // Blue
      '#10B981', // Emerald
      '#8B5CF6', // Purple
      '#EC4899', // Pink
      '#F43F5E', // Rose
      '#06B6D4', // Cyan
      '#F97316', // Orange
      '#14B8A6', // Teal
    ];

    const idx = Math.abs(hash) % colors.length;
    return colors[idx];
  }
};

export default Avatar;
