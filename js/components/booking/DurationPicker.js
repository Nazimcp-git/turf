// ─── Duration Picker ──────────────────────────────────────────────────────────

export const DurationPicker = {
  render({ selected = 60, pricePerHour = 0, className = '' } = {}) {
    const options = [
      { label: '1 hr', value: 60 },
      { label: '1.5 hr', value: 90 },
      { label: '2 hr', value: 120 },
      { label: '3 hr', value: 180 },
    ];

    return `
      <div class="space-y-3 ${className}">
        <div class="flex gap-2">
          ${options.map(opt => `
            <button class="flex-1 py-3 rounded-xl text-sm font-bold transition-all btn-press border
              ${selected === opt.value
                ? 'bg-turf-500 text-white border-turf-500 shadow-md shadow-turf-500/20'
                : 'bg-gray-50 dark:bg-navy-light text-gray-600 dark:text-gray-400 border-gray-100 dark:border-white/5 hover:border-turf-500/50'}"
              data-duration="${opt.value}">${opt.label}</button>
          `).join('')}
        </div>
        ${pricePerHour > 0 ? `
        <div class="flex items-center justify-between px-1">
          <span class="text-xs text-gray-500 dark:text-gray-400">Estimated cost</span>
          <span class="text-lg font-extrabold text-turf-500">₹${Math.round(pricePerHour * selected / 60)}</span>
        </div>` : ''}
      </div>
    `;
  },

  attachEvents(container, onSelect) {
    if (!container) return;
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-duration]');
      if (btn && onSelect) onSelect(parseInt(btn.getAttribute('data-duration'), 10));
    });
  }
};

export default DurationPicker;
