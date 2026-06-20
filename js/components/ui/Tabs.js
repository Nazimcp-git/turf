// ─── Horizontal Tabs System ──────────────────────────────────────────────────
// Smooth scrollable tab controls with active underline transition indicator

export const Tabs = {
  /**
   * Render a horizontal scrollable tab control
   * @param {Object} options
   * @param {string} options.containerId - Selector or element ID to render into
   * @param {Array} options.tabs - [{ id, label, icon }]
   * @param {string|number} options.activeTabId - Active tab ID
   * @param {Function} options.onChange - (tabId) => void callback
   */
  render({ containerId, tabs, activeTabId, onChange }) {
    const container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
    if (!container) return;

    const uniqueId = `tabs-${Date.now()}`;
    
    container.className = 'w-full border-b border-gray-100 dark:border-white/5 bg-white dark:bg-navy sticky top-0 z-20';
    
    container.innerHTML = `
      <div class="flex overflow-x-auto no-scrollbar scroll-smooth relative px-4" id="${uniqueId}-scroll">
        <div class="flex gap-6 relative py-1 min-w-full">
          ${tabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            return `
              <button 
                class="flex items-center gap-1.5 py-3 text-sm font-semibold transition-all relative border-b-2 whitespace-nowrap btn-press
                  ${isActive 
                    ? 'text-turf-500 border-turf-500' 
                    : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 border-transparent'}"
                id="${uniqueId}-btn-${tab.id}"
                data-tab-id="${tab.id}"
              >
                ${tab.icon ? `<i data-lucide="${tab.icon}" class="w-4 h-4"></i>` : ''}
                <span>${tab.label}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    // Initialize Lucide icons
    if (window.lucide) {
      lucide.createIcons({ nodes: [container] });
    }

    // Attach click handlers
    tabs.forEach((tab) => {
      const btn = container.querySelector(`#${uniqueId}-btn-${tab.id}`);
      btn?.addEventListener('click', () => {
        if (tab.id !== activeTabId && onChange) {
          onChange(tab.id);
        }
      });
    });

    // Auto-scroll active tab into view
    setTimeout(() => {
      const activeBtn = container.querySelector(`#${uniqueId}-btn-${activeTabId}`);
      const scrollContainer = container.querySelector(`#${uniqueId}-scroll`);
      if (activeBtn && scrollContainer) {
        const activeRect = activeBtn.getBoundingClientRect();
        const containerRect = scrollContainer.getBoundingClientRect();
        
        // If active button is outside or partially outside the viewport, scroll it into view
        if (activeRect.left < containerRect.left || activeRect.right > containerRect.right) {
          scrollContainer.scrollLeft = (activeBtn.offsetLeft - 16); // padding offset
        }
      }
    }, 50);
  }
};

export default Tabs;
