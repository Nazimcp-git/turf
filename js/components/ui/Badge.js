// ─── Reusable Badge Component ────────────────────────────────────────────────
// Provides status, sport, tier, and general badges with appropriate colors

import { SPORTS, BOOKING_STATUS_CONFIG, SLOT_STATUS_CONFIG, LOYALTY_TIERS } from '../../config/constants.js';

export const Badge = {
  /**
   * Render badge HTML
   * @param {Object} options
   * @param {string} options.type - 'sport' | 'booking_status' | 'slot_status' | 'tier' | 'custom'
   * @param {string} options.value - The key value to lookup (e.g. 'football', 'confirmed')
   * @param {string} [options.customText] - Custom text (if custom type or to override)
   * @param {string} [options.className] - Additional classes
   * @returns {string} HTML string
   */
  render({ type, value, customText = '', className = '' }) {
    let text = customText;
    let style = '';
    let icon = '';
    let emoji = '';

    switch (type) {
      case 'sport': {
        const sport = SPORTS[value];
        if (sport) {
          text = sport.label;
          emoji = sport.emoji;
          style = `background-color: ${sport.color}15; color: ${sport.color}; border: 1px solid ${sport.color}30;`;
        } else {
          text = value;
          style = 'background-color: rgba(156, 163, 175, 0.1); color: rgb(107, 114, 128);';
        }
        break;
      }

      case 'booking_status': {
        const status = BOOKING_STATUS_CONFIG[value];
        if (status) {
          text = status.label;
          icon = status.icon;
          style = `background-color: ${status.bg}; color: ${status.color};`;
        } else {
          text = value;
          style = 'background-color: rgba(156, 163, 175, 0.1); color: rgb(107, 114, 128);';
        }
        break;
      }

      case 'slot_status': {
        const status = SLOT_STATUS_CONFIG[value];
        if (status) {
          text = status.label;
          style = `background-color: ${status.bg}; color: ${status.textColor};`;
        } else {
          text = value;
          style = 'background-color: rgba(156, 163, 175, 0.1); color: rgb(107, 114, 128);';
        }
        break;
      }

      case 'tier': {
        const tier = LOYALTY_TIERS[value];
        if (tier) {
          text = tier.label;
          emoji = tier.emoji;
          style = `background-color: ${tier.bg}; color: ${tier.color}; border: 1px solid ${tier.color}40;`;
        } else {
          text = value;
          style = 'background-color: rgba(156, 163, 175, 0.1); color: rgb(107, 114, 128);';
        }
        break;
      }

      case 'custom':
      default: {
        text = text || value || '';
        style = 'background-color: rgba(0, 196, 125, 0.1); color: #00C47D; border: 1px solid rgba(0, 196, 125, 0.2);';
        break;
      }
    }

    const iconHtml = icon ? `<i data-lucide="${icon}" class="w-3.5 h-3.5 inline-block mr-1 stroke-[2.5]"></i>` : '';
    const emojiHtml = emoji ? `<span class="mr-1 text-xs">${emoji}</span>` : '';

    return `
      <span 
        class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold select-none leading-none shadow-sm ${className}"
        style="${style}"
      >
        ${iconHtml}
        ${emojiHtml}
        <span>${text}</span>
      </span>
    `;
  }
};

export default Badge;
