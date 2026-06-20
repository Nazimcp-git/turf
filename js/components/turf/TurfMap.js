// ─── Leaflet Mini-Map for Turf Location ───────────────────────────────────────

export const TurfMap = {
  render(lat, lng, turfName = 'Turf') {
    const id = `map-${Date.now()}`;
    return `
      <div class="rounded-2xl overflow-hidden border border-gray-100 dark:border-white/5 shadow-sm">
        <div id="${id}" class="w-full h-48 bg-gray-100 dark:bg-navy"></div>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" target="_blank" rel="noopener" class="flex items-center justify-center gap-2 py-3 text-sm font-semibold text-turf-500 hover:text-turf-600 transition-colors bg-white dark:bg-navy-light border-t border-gray-100 dark:border-white/5 btn-press">
          <i data-lucide="navigation" class="w-4 h-4"></i>
          <span>Get Directions</span>
        </a>
      </div>
    `;
  },

  init(containerEl, lat, lng, turfName = 'Turf') {
    if (!containerEl || !window.L) return;
    const mapDiv = containerEl.querySelector('[id^="map-"]');
    if (!mapDiv) return;

    const map = L.map(mapDiv.id, {
      scrollWheelZoom: false,
      zoomControl: false,
      attributionControl: false,
    }).setView([lat, lng], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    const greenIcon = L.divIcon({
      className: 'custom-marker',
      html: '<div style="width:32px;height:32px;background:#00C47D;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,196,125,0.4);display:flex;align-items:center;justify-content:center;"><svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3" fill="#00C47D"/></svg></div>',
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    });

    L.marker([lat, lng], { icon: greenIcon }).addTo(map).bindPopup(`<b>${turfName}</b>`);
    setTimeout(() => map.invalidateSize(), 200);
  }
};

export default TurfMap;
