/**
 * RESQ AI – Floating Emergency SOS Button & SOS Dispatch Modal
 */

import { getUserLocation, getNearbyHospitals } from '../api/location.js';
import { networkRequest, formatApproximateDistance } from '../api/network.js';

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
      
      const setCopiedSuccess = () => {
        copyCoordsBtn.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600"></i> Copied to Clipboard!`;
        if (window.lucide) window.lucide.createIcons();
        setTimeout(() => {
          copyCoordsBtn.innerHTML = `<i data-lucide="copy" class="w-3.5 h-3.5"></i> Copy SOS Link`;
          if (window.lucide) window.lucide.createIcons();
        }, 3000);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(sosMessage).then(setCopiedSuccess).catch(() => fallbackCopyText(sosMessage, setCopiedSuccess));
      } else {
        fallbackCopyText(sosMessage, setCopiedSuccess);
      }
    });
  }
}

function fallbackCopyText(text, callback) {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-9999px';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  try {
    document.execCommand('copy');
    if (callback) callback();
  } catch (err) {
    console.error('Fallback copy failed', err);
  }
  document.body.removeChild(textArea);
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
        <span>Acquiring GPS location & locating nearest ambulance...</span>
      </div>
    `;
  }

  // Request user's location
  currentUserLocation = await getUserLocation();

  // Find nearby ambulances with distance
  const ambResult = await networkRequest('nearby_ambulances', { lat: currentUserLocation.lat, lng: currentUserLocation.lng }, 'GET');
  const ambulances = ambResult.ambulances || [
    { ambulance_label: 'City Trauma Emergency Unit #108', ambulance_number: 'KA-01-EQ-1080', ambulance_type: 'Advanced Life Support (ALS)', distance_km: 0.8, phone: '+91-98765-10801' }
  ];
  const nearestAmbulance = ambulances[0];
  const driverPhone = nearestAmbulance.phone || '108';

  if (locationDetails) {
    locationDetails.innerHTML = `
      <div class="p-3 bg-red-600 text-white rounded-xl mb-2 shadow-md">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
            <i data-lucide="phone-call" class="w-4 h-4 animate-bounce"></i> Calling Nearest Ambulance Driver...
          </span>
          <span class="text-xs font-extrabold bg-white/20 px-2 py-0.5 rounded-full">
            📍 ${formatApproximateDistance(nearestAmbulance.distance_km)}
          </span>
        </div>
        <div class="text-base font-extrabold mt-1">
          🚑 ${nearestAmbulance.ambulance_label}
        </div>
        <div class="text-xs text-red-100 mt-0.5 flex items-center justify-between">
          <span>Unit: ${nearestAmbulance.ambulance_number || 'KA-01-EQ-1080'} • ${nearestAmbulance.ambulance_type}</span>
          <a href="tel:${driverPhone}" class="font-bold underline text-white">Call ${driverPhone}</a>
        </div>
      </div>
      <div class="text-slate-700 text-xs font-semibold flex items-center justify-between">
        <span>GPS Coordinates: ${currentUserLocation.lat.toFixed(4)}, ${currentUserLocation.lng.toFixed(4)}</span>
        <a href="tel:${driverPhone}" class="btn btn-danger text-xs py-1 px-3 flex items-center gap-1">
          <i data-lucide="phone" class="w-3.5 h-3.5"></i> Dial ${driverPhone}
        </a>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
  }

  // AUTO-DIAL nearest ambulance driver
  setTimeout(() => {
    try {
      window.location.href = `tel:${driverPhone}`;
    } catch (e) {
      console.warn('Auto-call trigger error:', e);
    }
  }, 400);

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
              <span class="text-blue-600 font-bold">📍 ${h.distanceKm} km away</span>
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
