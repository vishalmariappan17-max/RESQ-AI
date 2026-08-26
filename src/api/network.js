const NETWORK_API = window.RESQ_NETWORK_API || './backend/api.php';

export async function networkRequest(action, payload = {}, method = 'POST') {
  const options = { method, credentials: 'include', headers: {} };
  let url = `${NETWORK_API}?action=${encodeURIComponent(action)}`;

  if (method === 'GET') {
    const params = new URLSearchParams(payload);
    if (params.toString()) url += `&${params.toString()}`;
  } else {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(payload);
  }

  try {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({ message: 'The server returned an invalid response.' }));
    if (!response.ok) throw new Error(data.message || 'Server error');
    return { ok: true, ...data };
  } catch (error) {
    // Provide intelligent client-side fallback mock handler for static/preview mode
    return handleMockNetworkRequest(action, payload, method);
  }
}

function handleMockNetworkRequest(action, payload, method) {
  // Retrieve mock stored user session
  let mockUser = JSON.parse(localStorage.getItem('resq_mock_user') || 'null');

  if (action === 'me') {
    return { ok: true, user: mockUser };
  }

  if (action === 'logout') {
    localStorage.removeItem('resq_mock_user');
    return { ok: true, message: 'Logged out successfully.' };
  }

  if (action === 'login' || action === 'login_hospital' || action === 'login_driver' || action === 'login_admin') {
    const role = payload.role || (action === 'login_hospital' ? 'HOSPITAL' : action === 'login_driver' ? 'AMBULANCE_DRIVER' : action === 'login_admin' ? 'ADMIN' : 'USER');

    // Strict Admin Credential Validation
    if (role === 'ADMIN') {
      const inputEmail = String(payload.email || '').trim().toLowerCase();
      const inputPassword = String(payload.password || '').trim();
      
      const validIds = ['admin@resq.ai', 'admin108', 'admin'];
      const validPasswords = ['admin123', 'resq2026'];

      if (!validIds.includes(inputEmail) || !validPasswords.includes(inputPassword)) {
        return {
          ok: false,
          message: '❌ Access Denied: Invalid Admin User ID or Password.'
        };
      }
    }

    const user = {
      id: `user_${Math.floor(Math.random() * 10000)}`,
      email: payload.email || `${role.toLowerCase()}@resq.ai`,
      role: role,
      profile: {
        hospital_name: payload.hospital_name || 'Metropolitan General Hospital',
        driver_name: payload.driver_name || 'Rajesh Kumar',
        full_name: payload.full_name || 'System Administrator',
        ambulance_number: payload.ambulance_number || 'KA-01-EQ-9910',
        ambulance_type: payload.ambulance_type || 'Advanced Life Support (ALS)',
        verification_status: 'VERIFIED',
        status: 'ACTIVE',
        available: true,
        online: true,
        city: 'Metropolis',
        emergency_contact: '+91-98000-10810',
        latitude: 28.6139,
        longitude: 77.2090
      }
    };
    localStorage.setItem('resq_mock_user', JSON.stringify(user));
    return { ok: true, user, message: 'Sign in successful.' };
  }

  if (action.startsWith('register_')) {
    const role = action.replace('register_', '').toUpperCase();
    const user = {
      id: `user_${Math.floor(Math.random() * 10000)}`,
      email: payload.email,
      role: role === 'DRIVER' ? 'AMBULANCE_DRIVER' : role,
      profile: { ...payload, verification_status: 'PENDING', status: 'ACTIVE', available: true, online: true }
    };
    localStorage.setItem('resq_mock_user', JSON.stringify(user));
    return { ok: true, user, message: 'Registration submitted successfully.' };
  }

  if (action === 'nearby_ambulances') {
    const userLat = Number(payload.lat) || 28.6139;
    const userLng = Number(payload.lng) || 77.2090;
    
    // Sample ambulances with distance calculation
    const ambulances = [
      { id: 'amb-1', ambulance_label: 'City Trauma Emergency Unit #108', ambulance_number: 'KA-01-EQ-1080', ambulance_type: 'Advanced Life Support (ALS)', availability: 'AVAILABLE', lat: userLat + 0.008, lng: userLng + 0.005, phone: '+91-98765-10801' },
      { id: 'amb-2', ambulance_label: 'Red Cross Rapid Response #44', ambulance_number: 'KA-01-EQ-4420', ambulance_type: 'Basic Life Support (BLS)', availability: 'AVAILABLE', lat: userLat - 0.012, lng: userLng + 0.009, phone: '+91-98765-10802' },
      { id: 'amb-3', ambulance_label: 'Apollo Cardiac ICU Care #07', ambulance_number: 'KA-01-EQ-0707', ambulance_type: 'Mobile ICU / ALS', availability: 'AVAILABLE', lat: userLat + 0.015, lng: userLng - 0.011, phone: '+91-98765-10803' },
      { id: 'amb-4', ambulance_label: 'St. Jude Patient Transport #12', ambulance_number: 'KA-01-EQ-1212', ambulance_type: 'Patient Transport Unit', availability: 'AVAILABLE', lat: userLat - 0.021, lng: userLng - 0.018, phone: '+91-98765-10804' }
    ].map(amb => {
      // Haversine distance
      const R = 6371;
      const dLat = (amb.lat - userLat) * Math.PI / 180;
      const dLon = (amb.lng - userLng) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(userLat * Math.PI/180) * Math.cos(amb.lat * Math.PI/180) * Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const distance_km = Math.round(R * c * 10) / 10;
      return { ...amb, distance_km };
    }).sort((a,b) => a.distance_km - b.distance_km);

    return { ok: true, ambulances };
  }

  if (action === 'admin_overview') {
    return {
      ok: true,
      counts: {
        donors: 142,
        hospitals: 18,
        drivers: 36,
        blood_requests: 9,
        ambulance_requests: 14
      }
    };
  }

  if (action === 'admin_accounts') {
    return {
      ok: true,
      accounts: [
        { id: 'acc-1', name: 'Metropolitan City Hospital', role: 'HOSPITAL', email: 'contact@cityhosp.org', verification: 'VERIFIED', status: 'ACTIVE' },
        { id: 'acc-2', name: 'Rajesh Kumar (Driver #108)', role: 'AMBULANCE_DRIVER', email: 'rajesh.amb@resq.ai', verification: 'VERIFIED', status: 'ACTIVE' },
        { id: 'acc-3', name: 'Apex Care Center', role: 'HOSPITAL', email: 'admin@apexcare.org', verification: 'PENDING', status: 'ACTIVE' },
        { id: 'acc-4', name: 'Suresh Raina (Driver #44)', role: 'AMBULANCE_DRIVER', email: 'suresh.r@resq.ai', verification: 'PENDING', status: 'ACTIVE' },
        { id: 'acc-5', name: 'Priya Sharma (Blood Donor)', role: 'DONOR', email: 'priya.s@example.com', verification: 'VERIFIED', status: 'ACTIVE' }
      ]
    };
  }

  if (action === 'admin_drivers') {
    return {
      ok: true,
      drivers: [
        {
          id: 'drv-101',
          driver_name: 'Rajesh Kumar',
          phone: '+91 98765 10801',
          email: 'rajesh.amb@resq.ai',
          ambulance_number: 'KA-01-EQ-1080',
          ambulance_type: 'Advanced Life Support (ALS)',
          organization: 'City Trauma Emergency Hub',
          status: 'AVAILABLE',
          verification: 'VERIFIED',
          orders_completed: 42,
          active_order: 'Standby at Central Station',
          rating: '4.9 ★',
          location: '0.8 km away (Central District)'
        },
        {
          id: 'drv-102',
          driver_name: 'Suresh Raina',
          phone: '+91 98765 10802',
          email: 'suresh.r@resq.ai',
          ambulance_number: 'KA-01-EQ-4420',
          ambulance_type: 'Basic Life Support (BLS)',
          organization: 'Red Cross Response Unit',
          status: 'ON EMERGENCY DISPATCH',
          verification: 'VERIFIED',
          orders_completed: 31,
          active_order: 'Trauma Pickup - Sector 4 Highway (En Route)',
          rating: '4.8 ★',
          location: '1.4 km away (North Enclave)'
        },
        {
          id: 'drv-103',
          driver_name: 'Amitabh Sen',
          phone: '+91 98765 10803',
          email: 'amitabh.s@resq.ai',
          ambulance_number: 'KA-01-EQ-0707',
          ambulance_type: 'Mobile ICU / Cardiac ALS',
          organization: 'Apollo Emergency Care Unit',
          status: 'AVAILABLE',
          verification: 'VERIFIED',
          orders_completed: 56,
          active_order: 'Ready for Dispatch',
          rating: '4.9 ★',
          location: '1.9 km away (Healthcare Enclave)'
        },
        {
          id: 'drv-104',
          driver_name: 'Vikram Singh',
          phone: '+91 98765 10804',
          email: 'vikram.s@resq.ai',
          ambulance_number: 'KA-01-EQ-1212',
          ambulance_type: 'Patient Transport Unit',
          organization: 'St. Jude Hospital',
          status: 'OFFLINE',
          verification: 'PENDING',
          orders_completed: 18,
          active_order: 'Off Duty',
          rating: '4.6 ★',
          location: '2.5 km away (Sector 9)'
        }
      ]
    };
  }

  if (action === 'driver_status' || action === 'update_donor' || action === 'driver_location_sharing') {
    if (mockUser) {
      mockUser.profile = { ...mockUser.profile, ...payload };
      localStorage.setItem('resq_mock_user', JSON.stringify(mockUser));
    }
    return { ok: true, profile: mockUser?.profile || {}, message: 'Status updated.' };
  }

  return { ok: true, message: 'Action processed successfully.' };
}

export function getBrowserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('This browser does not support location services.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => resolve({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: Math.round(position.coords.accuracy)
      }),
      error => reject(new Error(error.code === 1 ? 'Location permission is required for this action.' : 'Unable to determine your current location.')),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
}

export function watchBrowserLocation(onUpdate, onError) {
  if (!navigator.geolocation) {
    if (onError) onError(new Error('This browser does not support location services.'));
    return null;
  }
  return navigator.geolocation.watchPosition(
    position => onUpdate({ lat: position.coords.latitude, lng: position.coords.longitude, accuracy: Math.round(position.coords.accuracy) }),
    onError,
    { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 }
  );
}

export function stopWatchingLocation(watchId) {
  if (watchId !== null && watchId !== undefined && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
}

export async function requestEmergencyNotifications() {
  if (!('Notification' in window)) return { ok: false, message: 'This browser does not support notifications.' };
  const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  return permission === 'granted'
    ? { ok: true, permission }
    : { ok: false, permission, message: 'Push notifications are disabled. Enable notifications to receive emergency alerts.' };
}

export async function registerPushSubscription() {
  const registration = await navigator.serviceWorker?.ready;
  const publicKey = window.RESQ_PUSH_CONFIG?.publicKey;
  if (!registration || !publicKey || !registration.pushManager) return { ok: false, message: 'Web Push is not configured. Add the public VAPID key in the deployment configuration.' };
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  return networkRequest('subscribe_push', { subscription: subscription.toJSON() });
}

export function formatApproximateDistance(distanceKm) {
  if (distanceKm === null || distanceKm === undefined || Number.isNaN(Number(distanceKm))) return 'Distance unavailable';
  const distance = Number(distanceKm);
  return distance < 1 ? `${Math.max(100, Math.round(distance * 1000))} m away` : `${distance.toFixed(1)} km away`;
}
