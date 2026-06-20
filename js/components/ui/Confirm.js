// ─── Confirmation Sheet Helper ────────────────────────────────────────────────
// Wraps the modal bottom-sheet to provide quick confirmation flows

import { Modal } from './Modal.js';

export const Confirm = {
  /**
   * Show a confirmation sheet dialog
   * @param {Object} options
   * @param {string} options.title - Header text
   * @param {string} options.message - Clarifying message body
   * @param {string} [options.confirmText="Confirm"] - Text on positive action button
   * @param {string} [options.cancelText="Cancel"] - Text on close/cancel button
   * @param {string} [options.confirmVariant="primary"] - Button variant: 'primary' | 'danger'
   * @param {Function} options.onConfirm - Callback when user taps confirm
   * @param {Function} [options.onCancel] - Callback when user cancels
   */
  show({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', confirmVariant = 'primary', onConfirm, onCancel = null }) {
    const contentHtml = `
      <div class="py-2">
        <p class="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">${message}</p>
      </div>
    `;

    return Modal.open({
      title,
      content: contentHtml,
      actions: [
        {
          label: cancelText,
          variant: 'secondary',
          onClick: () => {
            if (onCancel) onCancel();
          }
        },
        {
          label: confirmText,
          variant: confirmVariant,
          onClick: () => {
            if (onConfirm) onConfirm();
          }
        }
      ],
      dismissible: true,
      onClose: () => {
        // If modal was dismissed via backdrop/drag swipe without clicking action, trigger cancel
        if (onCancel) onCancel();
      }
    });
  }
};

export default Confirm;
