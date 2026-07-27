/**
 * RESQ AI – Geolocation Service & Nearby Hospital Locator
 */

// Default Fallback Center (Metropolitan Central Medical Zone)
export const DEFAULT_COORDS = {
  lat: 28.6139,
  lng: 77.2090,
  address: "Central Emergency Hub, Medical District"
};

/**
 * Curated Dataset of Nearby Emergency Hospitals & Ambulance Depots
 * Calculated relative to user's real or fallback coordinates
 */
export const SAMPLE_HOSPITALS = [
  {
    id: "hosp-1",
    name: "City Trauma Center & Emergency Care",
    type: "Level-1 Trauma & Emergency",
    address: "42 Healthcare Avenue, Medical Enclave",
    phone: "+1-800-555-0199",
    rating: 4.9,
    open24x7: true,
    icubeds: 24,
    ambulance: true,
    latOffset: 0.012,
    lngOffset: 0.008
  },
  {
    id: "hosp-2",
    name: "St. Jude Heart & Emergency Hospital",
    type: "Cardiac & General Emergency",
    address: "108 Life Line Road, Sector 5",
    phone: "+1-800-555-0144",
    rating: 4.8,
    open24x7: true,
    icubeds: 18,
    ambulance: true,
    latOffset: -0.015,
    lngOffset: 0.014
  },
  {
    id: "hosp-3",
    name: "Red Cross Emergency & Ambulance Depot",
    type: "Ambulance Hub & First-Aid Center",
    address: "89 Rescue Boulevard, North Zone",
    phone: "+1-800-555-0108",
    rating: 4.7,
    open24x7: true,
    icubeds: 10,
    ambulance: true,
    latOffset: 0.022,
    lngOffset: -0.018
  },
  {
    id: "hosp-4",
    name: "Apex Multi-Specialty Hospital & ICU",
    type: "Multi-Specialty Emergency",
    address: "215 Metro Bypass Road",
    phone: "+1-800-555-0177",
    rating: 4.6,
    open24x7: true,
    icubeds: 32,
    ambulance: true,
    latOffset: -0.028,
    lngOffset: -0.022
  },
  {
    id: "hosp-5",
    name: "Apollo Emergency Care Unit",
    type: "24/7 Casualty & Burns Unit",
    address: "76 Central Ring Road",
    phone: "+1-800-555-0112",
    rating: 4.9,
    open24x7: true,
    icubeds: 15,
    ambulance: true,
    latOffset: 0.035,
    lngOffset: 0.029
  }
];

/**
 * Calculate Haversine Distance between two lat/lng points in Kilometers
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of Earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10; // Round to 1 decimal place
}

/**
 * Get User Geolocation coordinates
 */
export function getUserLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.warn("Geolocation API not supported by browser. Using default center.");
      resolve({ ...DEFAULT_COORDS, isFallback: true });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          isFallback: false
        });
      },
      (error) => {
        console.warn("User denied geolocation or unavailable:", error.message);
        resolve({ ...DEFAULT_COORDS, isFallback: true });
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60000
      }
    );
  });
}

/**
 * Generate nearby hospitals list based on user position
 */
export function getNearbyHospitals(userLat, userLng) {
  const hospitals = SAMPLE_HOSPITALS.map((h) => {
    const lat = userLat + h.latOffset;
    const lng = userLng + h.lngOffset;
    const distanceKm = calculateDistanceKm(userLat, userLng, lat, lng);
    
    // Construct Google Maps directions link
    const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
    
    return {
      ...h,
      lat,
      lng,
      distanceKm,
      directionsUrl
    };
  });

  // Sort by nearest distance first
  return hospitals.sort((a, b) => a.distanceKm - b.distanceKm);
}
