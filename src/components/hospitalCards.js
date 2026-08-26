/**
 * RESQ AI – Hospital & Ambulance Finder Component with Leaflet Map
 */

import { getUserLocation, getNearbyHospitals } from '../api/location.js';

let leafletMap = null;
let markersGroup = null;
let currentHospitals = [];
let userCoords = null;

export async function initHospitalSection() {
  const refreshBtn = document.getElementById('refresh-location-btn');
  const searchInput = document.getElementById('hospital-search-input');

  // Load initial location and render cards/map
  await loadAndRenderHospitals();

  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      refreshBtn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 text-blue-600 animate-spin"></i> Locating...`;
      if (window.lucide) window.lucide.createIcons();

      await loadAndRenderHospitals();

      refreshBtn.disabled = false;
      refreshBtn.innerHTML = `<i data-lucide="locate-fixed" class="w-4 h-4 text-blue-600"></i> Refresh My GPS`;
      if (window.lucide) window.lucide.createIcons();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase().trim();
      filterHospitals(query);
    });
  }
}

export async function refreshHospitals() {
  await loadAndRenderHospitals();
}

async function loadAndRenderHospitals() {
  const locationText = document.getElementById('user-location-text');
  
  userCoords = await getUserLocation();

  if (locationText) {
    if (userCoords.isFallback) {
      locationText.innerHTML = `<span class="text-amber-600">Central Medical District (GPS Fallback)</span>`;
    } else {
      locationText.innerHTML = `<span class="text-emerald-700">Live GPS: ${userCoords.lat.toFixed(4)}, ${userCoords.lng.toFixed(4)}</span>`;
    }
  }

  currentHospitals = getNearbyHospitals(userCoords.lat, userCoords.lng);

  renderHospitalCards(currentHospitals);
  renderHospitalMap(userCoords, currentHospitals);
}

function renderHospitalCards(hospitals) {
  const listContainer = document.getElementById('hospitals-list');
  if (!listContainer) return;

  if (hospitals.length === 0) {
    listContainer.innerHTML = `
      <div class="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
        <i data-lucide="search-x" class="w-10 h-10 mx-auto mb-2 text-slate-400"></i>
        <p class="font-semibold text-sm">No medical centers matched your search query.</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  listContainer.innerHTML = hospitals.map(h => `
    <div class="hospital-card bg-white rounded-xl p-4 border border-slate-200/90 hover:border-blue-300 transition-all shadow-sm">
      <div class="flex items-start justify-between gap-2 mb-2">
        <div>
          <h3 class="font-extrabold text-slate-900 text-base flex items-center gap-2">
            ${h.name}
          </h3>
          <p class="text-xs text-slate-500 mt-0.5">${h.type}</p>
        </div>
        <span class="hospital-badge-open shrink-0">24/7 OPEN</span>
      </div>

      <p class="text-xs text-slate-600 mb-3 flex items-center gap-1">
        <i data-lucide="map-pin" class="w-3.5 h-3.5 text-slate-400 shrink-0"></i>
        <span class="line-clamp-1">${h.address}</span>
      </p>

      <div class="flex items-center gap-4 text-xs font-semibold text-slate-700 mb-4 bg-slate-50 p-2.5 rounded-lg">
        <span class="text-blue-600 font-bold">📍 ${h.distanceKm} km away</span>
        <span class="text-amber-600 font-bold">★ ${h.rating}</span>
        <span class="text-emerald-700 font-bold">🚑 ${h.icubeds} ICU Beds</span>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <a href="${h.directionsUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-outline text-xs py-2 justify-center font-bold">
          <i data-lucide="navigation" class="w-3.5 h-3.5 text-blue-600"></i> Directions
        </a>
        <a href="tel:${h.phone}" class="btn btn-danger text-xs py-2 justify-center font-bold">
          <i data-lucide="phone" class="w-3.5 h-3.5"></i> Call Hospital
        </a>
      </div>
    </div>
  `).join('');

  if (window.lucide) window.lucide.createIcons();
}

function filterHospitals(query) {
  if (!query) {
    renderHospitalCards(currentHospitals);
    return;
  }
  const filtered = currentHospitals.filter(h => 
    h.name.toLowerCase().includes(query) || 
    h.address.toLowerCase().includes(query) ||
    h.type.toLowerCase().includes(query)
  );
  renderHospitalCards(filtered);
}

function renderHospitalMap(userPos, hospitals) {
  const mapElem = document.getElementById('hospital-map');
  if (!mapElem || typeof L === 'undefined') return;

  try {
    if (!leafletMap) {
      if (mapElem._leaflet_id) {
        mapElem._leaflet_id = null;
      }

      leafletMap = L.map('hospital-map', {
        zoomControl: true,
        scrollWheelZoom: false
      }).setView([userPos.lat, userPos.lng], 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(leafletMap);

      markersGroup = L.layerGroup().addTo(leafletMap);
    } else {
      leafletMap.setView([userPos.lat, userPos.lng], 13);
      if (markersGroup) {
        markersGroup.clearLayers();
      }
    }

    setTimeout(() => {
      if (leafletMap) leafletMap.invalidateSize();
    }, 200);

    // User position marker (Blue circle marker)
    const userMarker = L.circleMarker([userPos.lat, userPos.lng], {
      radius: 9,
      fillColor: "#0f62fe",
      color: "#ffffff",
      weight: 3,
      opacity: 1,
      fillOpacity: 0.9
    }).bindPopup(`<b>Your Location</b><br>Lat: ${userPos.lat.toFixed(4)}, Lng: ${userPos.lng.toFixed(4)}`);
    
    if (markersGroup) {
      markersGroup.addLayer(userMarker);
    }

    // Hospital Markers (Red markers)
    hospitals.forEach(h => {
      const marker = L.circleMarker([h.lat, h.lng], {
        radius: 8,
        fillColor: "#dc2626",
        color: "#ffffff",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.95
      }).bindPopup(`
        <div style="font-family: sans-serif; font-size: 12px;">
          <strong style="color: #0f172a; font-size: 13px;">${h.name}</strong><br>
          <span style="color: #0f62fe; font-weight: bold;">📍 ${h.distanceKm} km away</span> • Rating: ${h.rating} ★<br>
          <small style="color: #64748b;">${h.address}</small><br>
          <div style="margin-top: 6px;">
            <a href="${h.directionsUrl}" target="_blank" rel="noopener noreferrer" style="background: #0f62fe; color: #fff; padding: 4px 10px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">Get Directions</a>
          </div>
        </div>
      `);

      if (markersGroup) {
        markersGroup.addLayer(marker);
      }
    });
  } catch (err) {
    console.error("Leaflet Map Error:", err);
  }
}
