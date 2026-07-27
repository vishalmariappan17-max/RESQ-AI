/**
 * RESQ AI – Floating Emergency SOS Button & SOS Dispatch Modal
 */

import { getUserLocation, getNearbyHospitals } from '../api/location.js';

let currentUserLocation = null;

export function initEmergencyModal() {
  const sosBtn = document.getElementById('floating-sos-btn');
  const heroSosTrigger = document.getElementById('hero-sos-trigger');
  const modal = document.getElementById('sos-modal');
  const closeModalBtn = document.getElementById('close-sos-modal');
  const copyCoordsBtn = document.getElementById('sos-copy-coords-btn');

  // Trigger SOS Modal on Floating Button or Hero Button click
  if (sosBtn) {
    sosBtn.addEventListener('click', () => openSosModal());
  }

  if (heroSosTrigger) {
    heroSosTrigger.addEventListener('click', () => openSosModal());
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => closeSosModal());
  }

  // Close modal when clicking backdrop
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeSosModal();
    });
  }

  // Copy SOS coordinates to clipboard
  if (copyCoordsBtn) {
    copyCoordsBtn.addEventListener('click', () => {
      if (!currentUserLocation) return;
      const sosMessage = `🚨 EMERGENCY SOS ALERT! I need urgent medical assistance. My Live GPS Location: https://maps.google.com/?q=${currentUserLocation.lat},${currentUserLocation.lng} (Lat: ${currentUserLocation.lat.toFixed(5)}, Lng: ${currentUserLocation.lng.toFixed(5)})`;
      
      navigator.clipboard.writeText(sosMessage).then(() => {
        copyCoordsBtn.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600"></i> Copied to Clipboard!`;
        if (window.lucide) window.lucide.createIcons();
        setTimeout(() => {
          copyCoordsBtn.innerHTML = `<i data-lucide="copy" class="w-3.5 h-3.5"></i> Copy SOS Link`;
          if (window.lucide) window.lucide.createIcons();
        }, 3000);
      });
    });
  }
}

export async function openSosModal() {
  const modal = document.getElementById('sos-modal');
  const locationDetails = document.getElementById('sos-location-details');
  const hospitalsList = document.getElementById('sos-hospitals-list');
  const countBadge = document.getElementById('sos-hospitals-count');

  if (!modal) return;
  modal.classList.remove('hidden');
  modal.style.display = 'flex';

  if (locationDetails) {
    locationDetails.innerHTML = `
      <div class="flex items-center gap-2 text-slate-600">
        <span class="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping"></span>
        <span>Acquiring high-accuracy GPS coordinates...</span>
      </div>
    `;
  }

  // Request user's location
  currentUserLocation = await getUserLocation();

  if (locationDetails) {
    if (currentUserLocation.isFallback) {
      locationDetails.innerHTML = `
        <div class="text-amber-800 font-medium text-xs">
          ⚠️ GPS permission pending/denied. Using Central Medical Emergency Zone:
        </div>
        <div class="text-slate-900 font-mono text-sm font-bold mt-1">
          Lat: ${currentUserLocation.lat.toFixed(4)}, Lng: ${currentUserLocation.lng.toFixed(4)}
        </div>
      `;
    } else {
      locationDetails.innerHTML = `
        <div class="text-emerald-700 font-bold text-xs flex items-center gap-1">
          <i data-lucide="check-circle" class="w-4 h-4"></i> Precise GPS Location Acquired
        </div>
        <div class="text-slate-900 font-mono text-sm font-bold mt-0.5">
          Lat: ${currentUserLocation.lat.toFixed(5)}, Lng: ${currentUserLocation.lng.toFixed(5)}
        </div>
      `;
    }
  }

  // Calculate nearby hospitals
  const hospitals = getNearbyHospitals(currentUserLocation.lat, currentUserLocation.lng);

  if (countBadge) {
    countBadge.innerText = `${hospitals.length} Found Within Radius`;
  }

  if (hospitalsList) {
    hospitalsList.innerHTML = hospitals.map(h => `
      <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-red-300 transition-colors">
        <div class="flex items-start justify-between gap-2 mb-1">
          <div>
            <h4 class="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              ${h.name}
            </h4>
            <div class="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
              <span>📍 ${h.distanceKm} km away</span>
              <span>•</span>
              <span class="text-amber-600 font-semibold">★ ${h.rating}</span>
            </div>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">24/7 Open</span>
        </div>

        <div class="text-xs text-slate-600 mb-3 line-clamp-1">${h.address}</div>

        <div class="grid grid-cols-2 gap-2">
          <a href="${h.directionsUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-outline text-xs py-2 justify-center font-bold">
            <i data-lucide="navigation" class="w-3.5 h-3.5 text-blue-600"></i> Directions
          </a>
          <a href="tel:${h.phone}" class="btn btn-danger text-xs py-2 justify-center font-bold">
            <i data-lucide="phone" class="w-3.5 h-3.5"></i> Call Now
          </a>
        </div>
      </div>
    `).join('');

    if (window.lucide) window.lucide.createIcons();
  }
}

export function closeSosModal() {
  const modal = document.getElementById('sos-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.style.display = 'none';
  }
}
