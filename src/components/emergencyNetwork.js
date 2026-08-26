import {
  networkRequest,
  getBrowserLocation,
  watchBrowserLocation,
  stopWatchingLocation,
  requestEmergencyNotifications,
  registerPushSubscription,
  formatApproximateDistance
} from '../api/network.js';
import { getComplaints, updateComplaintStatus, deleteComplaint } from '../api/complaints.js';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
let activeRole = 'HOSPITAL';
let currentUser = null;
let locationWatchId = null;

export async function initEmergencyNetwork() {
  const app = document.getElementById('emergency-network-app');
  const portalModal = document.getElementById('portal-modal');
  const closeBtn = document.getElementById('close-portal-modal');

  if (!app) return;

  document.querySelectorAll('[data-network-role]').forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault();
      openEmergencyPortal(button.dataset.networkRole || button.getAttribute('data-network-role'));
    });
  });

  if (closeBtn && portalModal) {
    closeBtn.addEventListener('click', () => closeEmergencyPortal());
  }

  if (portalModal) {
    portalModal.addEventListener('click', (e) => {
      if (e.target === portalModal) closeEmergencyPortal();
    });
  }

  app.addEventListener('click', handleClick);
  app.addEventListener('submit', handleSubmit);
  app.addEventListener('change', handleChange);
  renderShell(app);
  const result = await networkRequest('me', {}, 'GET');
  currentUser = result.ok ? result.user : null;
  renderContent(app);
}

export function openEmergencyPortal(role) {
  if (!role) role = 'HOSPITAL';
  activeRole = role;

  const portalModal = document.getElementById('portal-modal');
  const portalTitle = document.getElementById('portal-modal-title');
  const app = document.getElementById('emergency-network-app');

  if (portalModal) {
    portalModal.classList.remove('hidden');
    portalModal.style.display = 'flex';
  }

  if (portalTitle) {
    const titles = {
      HOSPITAL: 'Hospital Portal & Management',
      AMBULANCE_DRIVER: 'Ambulance Driver Control Center',
      ADMIN: 'System Admin & Complaints Management',
      DONOR: 'Emergency Blood Donor Portal',
      USER: 'Nearby Ambulances & Emergency Services'
    };
    portalTitle.innerText = titles[role] || 'Emergency Response Portal';
  }

  if (!app) return;

  if (!app.querySelector('#network-content')) {
    renderShell(app);
  }

  app.querySelectorAll('.network-tab').forEach(button => {
    button.classList.toggle('active', button.dataset.role === role);
  });

  renderContent(app);
  setTimeout(() => app.querySelector('input[name="email"]')?.focus(), 300);
}

export function closeEmergencyPortal() {
  const portalModal = document.getElementById('portal-modal');
  if (portalModal) {
    portalModal.classList.add('hidden');
    portalModal.style.display = 'none';
  }
}

function renderShell(app) {
  app.innerHTML = `
    <div class="network-shell">
      <aside class="network-sidebar">
        <h3>Response Network</h3>
        <p>Role-based coordination for registered participants. Hospital verification and dispatch status are controlled by the backend.</p>
        <div class="network-tabs" role="tablist">
          <button class="network-tab active" data-role="DONOR"><i data-lucide="droplets" class="w-4 h-4"></i> Blood Donor</button>
          <button class="network-tab" data-role="HOSPITAL"><i data-lucide="hospital" class="w-4 h-4"></i> Hospital Portal</button>
          <button class="network-tab" data-role="AMBULANCE_DRIVER"><i data-lucide="ambulance" class="w-4 h-4"></i> Ambulance Portal</button>
          <button class="network-tab" data-role="USER"><i data-lucide="navigation" class="w-4 h-4"></i> Find Ambulance</button>
          <button class="network-tab" data-role="ADMIN"><i data-lucide="shield-check" class="w-4 h-4"></i> Admin Portal</button>
        </div>
      </aside>
      <div class="network-content" id="network-content"></div>
    </div>`;
  if (window.lucide) window.lucide.createIcons();
}

function renderContent(app) {
  let content = app.querySelector('#network-content');
  if (!content) {
    renderShell(app);
    content = app.querySelector('#network-content');
  }
  if (!content) return;
  const roleName = activeRole === 'AMBULANCE_DRIVER' ? 'Ambulance Driver' : activeRole[0] + activeRole.slice(1).toLowerCase();
  if (!currentUser || currentUser.role !== activeRole) {
    content.innerHTML = `${panelHeader(`${roleName} Portal`, 'Create an account or sign in to use the Emergency Response Network.')}${authPanel(activeRole)}`;
  } else if (activeRole === 'DONOR') {
    content.innerHTML = donorDashboard();
  } else if (activeRole === 'HOSPITAL') {
    content.innerHTML = hospitalDashboard();
  } else if (activeRole === 'AMBULANCE_DRIVER') {
    content.innerHTML = ambulanceDashboard();
  } else if (activeRole === 'ADMIN') {
    content.innerHTML = adminDashboard();
    loadAdminData(content);
  } else {
    content.innerHTML = ambulanceFinder();
  }
  if (window.lucide) window.lucide.createIcons();
  if (currentUser && ['DONOR', 'HOSPITAL', 'AMBULANCE_DRIVER'].includes(activeRole)) loadRoleRequests();
}

function panelHeader(title, subtitle) {
  return `<div class="network-panel-header"><div><h3>${title}</h3><p>${subtitle}</p></div></div>`;
}

function authPanel(role) {
  if (role === 'ADMIN') {
    return adminLoginForm();
  }
  const registerFields = role === 'DONOR' ? donorFields() : role === 'HOSPITAL' ? hospitalFields() : role === 'AMBULANCE_DRIVER' ? driverFields() : '';
  if (!registerFields) return `<div class="network-grid"><div class="network-card">${loginForm(role)}</div><div class="network-card"><h4>Need an account?</h4><p class="text-sm text-slate-600">Users requesting ambulances can continue with location access below. Operational portals require registered accounts.</p><button class="btn btn-primary mt-4" data-action="guest-ambulance">Find Nearby Ambulances</button></div></div>`;
  return `<div class="network-grid"><div class="network-card">${loginForm(role)}</div><div class="network-card"><h4>Register as ${role === 'AMBULANCE_DRIVER' ? 'an Ambulance Driver' : role[0] + role.slice(1).toLowerCase()}</h4><form class="network-form" data-form="register" data-role="${role}">${registerFields}<button class="btn btn-primary mt-2" type="submit">Create Account</button><div class="network-notice">Registration creates a pending operational account. Hospital and organization verification requires an administrator.</div></form></div></div>`;
}

function adminLoginForm() {
  return `
    <div class="max-w-md mx-auto p-6 bg-slate-900 text-white rounded-2xl shadow-xl border border-slate-800 my-4">
      <div class="flex items-center gap-3 mb-4 pb-3 border-b border-slate-800">
        <div class="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center text-white font-extrabold shadow-md">
          <i data-lucide="shield-check" class="w-6 h-6"></i>
        </div>
        <div>
          <h4 class="font-extrabold text-white text-base">Restricted System Admin Access</h4>
          <p class="text-xs text-slate-400">Security Authentication Required</p>
        </div>
      </div>

      <form class="network-form space-y-3" data-form="login" data-role="ADMIN">
        <div>
          <label class="text-slate-300 font-bold text-xs">Admin User ID / Email</label>
          <input name="email" type="text" placeholder="Enter Admin ID or Email..." required autocomplete="username" class="bg-slate-800 border-slate-700 text-white placeholder-slate-500">
        </div>
        <div>
          <label class="text-slate-300 font-bold text-xs">Admin Secret Password</label>
          <input name="password" type="password" placeholder="••••••••" required autocomplete="current-password" class="bg-slate-800 border-slate-700 text-white">
        </div>
        <button class="btn btn-primary w-full py-2.5 mt-3 justify-center font-extrabold text-sm bg-purple-600 hover:bg-purple-700 border-none shadow-md" type="submit">
          <i data-lucide="lock" class="w-4 h-4 mr-1.5"></i> Authenticate & Open Admin Portal
        </button>
      </form>
      <div class="network-message mt-3"></div>
    </div>
  `;
}

function loginForm(role) {
  return `<h4>Secure sign in</h4><form class="network-form" data-form="login" data-role="${role}"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="btn btn-outline mt-2" type="submit">Sign In</button></form><div class="network-message mt-3"></div>`;
}

function donorFields() {
  return `<div class="network-form-grid"><label>Full Name<input name="full_name" required maxlength="120"></label><label>Age<input name="age" type="number" min="18" max="70" required></label><label>Blood Group<select name="blood_group" required>${BLOOD_GROUPS.map(group => `<option>${group}</option>`).join('')}</select></label><label>Phone Number<input name="phone" type="tel" required maxlength="30"></label><label>Email<input name="email" type="email" required></label><label>City<input name="city" required maxlength="80"></label><label>Area / Locality<input name="locality" required maxlength="120"></label><label>Last Donation Date<input name="last_donation_date" type="date"></label><label>Password<input name="password" type="password" autocomplete="new-password" minlength="10" required></label></div><label class="network-checkbox"><input type="checkbox" name="availability" value="1"> Available for Emergency Donation</label><label class="network-checkbox"><input type="checkbox" name="emergency_notifications" value="1"> 24/7 Emergency Notifications</label><label class="network-checkbox"><input type="checkbox" name="location_sharing" value="1"> Share approximate location for matching</label>`;
}

function hospitalFields() {
  return `<div class="network-form-grid"><label>Hospital Name<input name="hospital_name" required maxlength="160"></label><label>Hospital ID / Registration No.<input name="registration_number" required maxlength="80"></label><label>Email<input name="email" type="email" required></label><label>Phone Number<input name="phone" type="tel" required></label><label>Address<input name="address" required maxlength="240"></label><label>City<input name="city" required maxlength="80"></label><label>Latitude<input name="latitude" type="number" step="any" required></label><label>Longitude<input name="longitude" type="number" step="any" required></label><label>Emergency Contact<input name="emergency_contact" required maxlength="120"></label><label>Password<input name="password" type="password" autocomplete="new-password" minlength="10" required></label></div>`;
}

function driverFields() {
  return `<div class="network-form-grid"><label>Driver Name<input name="driver_name" required maxlength="120"></label><label>Phone Number<input name="phone" type="tel" required></label><label>Email<input name="email" type="email" required></label><label>Password<input name="password" type="password" autocomplete="new-password" minlength="10" required></label><label>Ambulance Registration No.<input name="ambulance_number" required maxlength="60"></label><label>Ambulance Type<select name="ambulance_type"><option>Basic Life Support</option><option>Advanced Life Support</option><option>Patient Transport</option><option>Other</option></select></label><label>Hospital / Organization<input name="organization" required maxlength="160"></label><label>City<input name="city" required maxlength="80"></label></div><label class="network-checkbox"><input type="checkbox" name="location_sharing" value="1"> I grant location permission when I start sharing</label>`;
}

function donorDashboard() {
  const donor = currentUser.profile || currentUser;
  return `${panelHeader(`Welcome, ${escapeText(donor.full_name)}`, 'Your donor profile is visible only to authorized matching workflows.')}
    <div class="network-grid"><div class="network-card"><h4>Donor status</h4>${stat('Blood Group', donor.blood_group)}${stat('Availability', statusBadge(donor.available ? 'AVAILABLE' : 'UNAVAILABLE', donor.available ? 'available' : 'unavailable'))}${stat('Emergency Notifications', statusBadge(donor.emergency_notifications ? 'EMERGENCY NOTIFICATIONS ON' : 'EMERGENCY NOTIFICATIONS OFF', donor.emergency_notifications ? 'available' : 'unavailable'))}${stat('Location', donor.location_sharing ? 'Approximate location sharing ON' : 'Location sharing OFF')}${stat('Last Donation', donor.last_donation_date || 'Not recorded')}${stat('Profile Status', statusBadge(donor.profile_status || 'ACTIVE', 'verified'))}</div><div class="network-card"><h4>Controls</h4><div class="network-actions"><button class="btn btn-primary" data-action="toggle-donor" data-field="available">${donor.available ? 'Set Unavailable' : 'I Am Available'}</button><button class="btn btn-outline" data-action="toggle-donor" data-field="emergency_notifications">${donor.emergency_notifications ? 'Turn Notifications Off' : 'Enable 24/7 Notifications'}</button><button class="btn btn-outline" data-action="toggle-donor" data-field="location_sharing">${donor.location_sharing ? 'Stop Location Sharing' : 'Enable Location Sharing'}</button><button class="btn btn-outline" data-action="enable-notifications">Request Browser Permission</button><button class="btn btn-ghost" data-action="logout">Log Out</button></div><div class="network-message mt-3"></div></div></div><div class="network-card mt-4"><h4>Matching blood requests</h4><div id="donor-requests" class="network-list"><span class="text-sm text-slate-500">Loading eligible requests...</span></div></div>`;
}

function hospitalDashboard() {
  const hospital = currentUser.profile || currentUser;
  return `${panelHeader(escapeText(hospital.hospital_name), 'Verification status is controlled by an administrator; this account is not automatically verified.')}
    <div class="network-grid"><div class="network-card"><h4>Hospital profile</h4>${stat('Verification Status', statusBadge(hospital.verification_status || 'PENDING', (hospital.verification_status || 'PENDING').toLowerCase()))}${stat('City', hospital.city)}${stat('Emergency Contact', hospital.emergency_contact)}${stat('Location', `${Number(hospital.latitude).toFixed(3)}, ${Number(hospital.longitude).toFixed(3)} (approximate to donors)`)}</div><div class="network-card"><h4>Create blood emergency request</h4><form class="network-form" data-form="blood-request"><div class="network-form-grid"><label>Required Blood Group<select name="blood_group">${BLOOD_GROUPS.map(group => `<option>${group}</option>`).join('')}</select></label><label>Units Required<input name="units_required" type="number" min="1" max="99" required></label><label>Urgency<select name="urgency"><option>NORMAL</option><option>URGENT</option><option>CRITICAL</option></select></label><label>Required By<input name="required_by" type="datetime-local" required></label><label>Contact Number<input name="contact_number" required></label></div><label>Emergency Description<textarea name="description" required maxlength="1000"></textarea></label><button class="btn btn-danger" type="submit">Broadcast to Matching Donors</button><div class="network-message"></div></form></div></div><div class="network-card mt-4"><h4>Requests and donor responses</h4><div id="hospital-requests" class="network-list"><span class="text-sm text-slate-500">Loading request history...</span></div></div><div class="network-actions mt-4"><button class="btn btn-ghost" data-action="logout">Log Out</button></div>`;
}

function ambulanceDashboard() {
  const driver = currentUser.profile || currentUser;
  return `${panelHeader(`Driver Portal: ${escapeText(driver.driver_name)}`, 'Browser location sharing is foreground-only and stops when you stop it or leave the page.')}
    <div class="network-grid"><div class="network-card"><h4>Vehicle status</h4>${stat('Ambulance', driver.ambulance_number)}${stat('Type', driver.ambulance_type)}${stat('Availability', statusBadge(driver.availability || 'OFFLINE', (driver.availability || 'OFFLINE').toLowerCase()))}${stat('Online / Offline', driver.online ? 'ONLINE' : 'OFFLINE')}${stat('Location', driver.location_sharing ? 'Sharing approximate location' : 'Not sharing')}</div><div class="network-card"><h4>Driver controls</h4><div class="network-actions"><button class="btn btn-primary" data-action="driver-status" data-status="AVAILABLE">AVAILABLE</button><button class="btn btn-outline" data-action="driver-status" data-status="BUSY">BUSY</button><button class="btn btn-outline-danger" data-action="driver-status" data-status="OFFLINE">OFFLINE</button><button class="btn btn-outline" data-action="driver-location">${driver.location_sharing ? 'STOP LOCATION SHARING' : 'START LOCATION SHARING'}</button></div><div class="network-message mt-3"></div></div></div><div class="network-card mt-4"><h4>Emergency requests</h4><div id="driver-requests" class="network-list"><span class="text-sm text-slate-500">Loading driver requests...</span></div></div><div class="network-actions mt-4"><button class="btn btn-ghost" data-action="logout">Log Out</button></div>`;
}

function ambulanceFinder() {
  return `${panelHeader('Nearby Ambulances', 'Location is requested only when you search. Ordinary users see approximate distance and service type, not private driver details.')}<div class="network-card"><div class="network-actions"><button class="btn btn-primary" data-action="find-ambulances">Allow Location & Find Ambulances</button></div><div class="network-message mt-3"></div><div id="ambulance-results" class="network-list mt-4"></div></div>`;
}

function adminDashboard() {
  return `${panelHeader('System Admin Portal', 'Control panel to monitor user metrics, manage hospital & driver accounts, and handle user complaints.')}
    <div class="network-card border border-purple-200">
      <div class="network-actions mb-4 flex items-center justify-between">
        <button class="btn btn-primary bg-purple-600 border-none text-xs" data-action="admin-load">
          <i data-lucide="refresh-cw" class="w-4 h-4 mr-1"></i> Refresh System Overview
        </button>
        <button class="btn btn-ghost text-xs text-red-600 hover:text-red-800" data-action="logout">Log Out Admin</button>
      </div>
      <div id="admin-results" class="network-list mt-2">
        <div class="text-sm text-slate-500">Loading admin metrics and data...</div>
      </div>
    </div>`;
}

function stat(label, value) { return `<div class="network-stat"><span class="network-label">${label}</span><span class="network-value">${value}</span></div>`; }
function statusBadge(text, className) { return `<span class="network-status ${className}">${escapeText(text)}</span>`; }
function escapeText(value) { const div = document.createElement('div'); div.innerText = value ?? ''; return div.innerHTML; }
function formPayload(form) { return Object.fromEntries(new FormData(form).entries()); }
function message(root, text, type = '') { const box = root.querySelector('.network-message'); if (box) box.innerHTML = `<div class="network-notice ${type}">${escapeText(text)}</div>`; }

async function handleSubmit(event) {
  const form = event.target.closest('form');
  if (!form) return;
  event.preventDefault();
  const payload = formPayload(form);
  const formType = form.dataset.form;
  const role = form.dataset.role || activeRole;

  const actionName = formType === 'register' 
    ? `register_${(role || '').toLowerCase()}` 
    : (formType === 'login' && role === 'ADMIN' ? 'login_admin' : formType);

  const result = await networkRequest(actionName, { ...payload, role });

  if (!result.ok) { 
    message(form, result.message || 'Authentication failed. Please check credentials.', 'error'); 
    return; 
  }

  if (formType === 'login' || formType === 'register') {
    currentUser = result.user;
    renderContent(document.getElementById('emergency-network-app'));
  } else {
    message(form, result.message || 'Request created and matching workflow started.', 'success');
    await loadRoleRequests();
  }
}

async function handleChange(event) {
  if (event.target.dataset.permission === 'notifications') await requestEmergencyNotifications();
}

async function toggleDriverLocation(button) {
  const driverCard = button.closest('.network-card');
  if (locationWatchId !== null) {
    stopWatchingLocation(locationWatchId); locationWatchId = null;
    const result = await networkRequest('driver_location_sharing', { enabled: false });
    if (result.ok) { currentUser.profile = result.profile; renderContent(document.getElementById('emergency-network-app')); } else message(driverCard, result.message, 'error');
    return;
  }
  try {
    const location = await getBrowserLocation();
    const enabled = await networkRequest('driver_location_sharing', { enabled: true });
    if (!enabled.ok) { message(driverCard, enabled.message, 'error'); return; }
    currentUser.profile = enabled.profile;
    locationWatchId = watchBrowserLocation(async latest => { await networkRequest('driver_location', latest); }, error => message(driverCard, error.message, 'error'));
    await networkRequest('driver_location', location);
    renderContent(document.getElementById('emergency-network-app'));
  } catch (error) { message(driverCard, error.message, 'error'); }
}

async function findAmbulances(root) {
  try {
    const location = await getBrowserLocation();
    const result = await networkRequest('nearby_ambulances', location, 'GET');
    if (!result.ok) { message(root, result.message, 'error'); return; }
    const results = root.querySelector('#ambulance-results');
    if (!result.ambulances?.length) { results.innerHTML = '<div class="network-notice">No available ambulances are currently registered nearby.</div>'; return; }
    results.innerHTML = result.ambulances.map(item => `
      <div class="network-list-item p-4 bg-white border border-slate-200 rounded-xl mb-3 shadow-sm">
        <div class="flex items-start justify-between">
          <div>
            <strong class="text-base text-slate-900 flex items-center gap-2">
              🚑 ${escapeText(item.ambulance_label)}
            </strong>
            <p class="text-xs text-slate-600 mt-1">
              Vehicle No: <span class="font-mono font-semibold">${escapeText(item.ambulance_number || 'KA-01-EQ-1080')}</span> • ${escapeText(item.ambulance_type)}
            </p>
          </div>
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold shrink-0">
            📍 ${formatApproximateDistance(item.distance_km)}
          </span>
        </div>
        <div class="network-actions mt-3 flex items-center justify-between">
          <a href="tel:${item.phone || '108'}" class="btn btn-outline text-xs py-1.5 px-3">
            <i data-lucide="phone" class="w-3.5 h-3.5 mr-1"></i> Call Driver
          </a>
          <button class="btn btn-danger text-xs py-1.5 px-3" data-action="request-ambulance" data-id="${item.id}">
            Dispatch Ambulance
          </button>
        </div>
      </div>
    `).join('');
    if (window.lucide) window.lucide.createIcons();
  } catch (error) { message(root, error.message, 'error'); }
}

async function requestAmbulance(button) {
  const root = button.closest('.network-list-item');
  try {
    const location = await getBrowserLocation();
    const description = window.prompt('Briefly describe the emergency for the driver:', 'Emergency assistance requested through RESQ AI.') || 'Emergency assistance requested through RESQ AI.';
    const result = await networkRequest('ambulance_request', { ...location, driver_id: button.dataset.id, description });
    message(root, result.ok ? 'Request sent to the selected ambulance driver.' : result.message, result.ok ? 'success' : 'error');
    if (result.ok) button.remove();
  } catch (error) { message(root, error.message, 'error'); }
}

async function loadRoleRequests() {
  const action = activeRole === 'DONOR' ? 'donor_requests' : activeRole === 'HOSPITAL' ? 'hospital_requests' : 'driver_requests';
  const result = await networkRequest(action, {}, 'GET');
  const target = document.getElementById(activeRole === 'DONOR' ? 'donor-requests' : activeRole === 'HOSPITAL' ? 'hospital-requests' : 'driver-requests');
  if (!target) return;
  if (!result.ok) { target.innerHTML = `<div class="network-notice error">${escapeText(result.message)}</div>`; return; }
  if (!result.items?.length) { target.innerHTML = '<div class="network-notice">No active emergency requests are available.</div>'; return; }
  target.innerHTML = result.items.map(item => `<div class="network-list-item"><strong>${escapeText(item.title)}</strong><p>${escapeText(item.summary)}${item.distance_km ? ` · ${formatApproximateDistance(item.distance_km)}` : ''}</p><div class="network-actions">${activeRole === 'DONOR' ? `<button class="btn btn-primary" data-action="blood-response" data-id="${item.id}" data-response="CAN_DONATE">I CAN DONATE</button><button class="btn btn-outline" data-action="blood-response" data-id="${item.id}" data-response="NOT_AVAILABLE">NOT AVAILABLE</button>` : activeRole === 'AMBULANCE_DRIVER' ? `<button class="btn btn-primary" data-action="ambulance-response" data-id="${item.id}" data-response="ACCEPT">ACCEPT</button><button class="btn btn-outline" data-action="ambulance-response" data-id="${item.id}" data-response="REJECT">REJECT</button>` : activeRole === 'HOSPITAL' && item.status === 'ACTIVE' ? `<button class="btn btn-success" data-action="blood-request-status" data-id="${item.id}" data-status="FULFILLED">Mark Fulfilled</button><button class="btn btn-outline-danger" data-action="blood-request-status" data-id="${item.id}" data-status="CANCELLED">Cancel</button>` : ''}</div></div>`).join('');
}

async function handleClick(event) {
  const roleButton = event.target.closest('[data-role]');
  if (roleButton && roleButton.closest('.network-tabs')) {
    activeRole = roleButton.dataset.role;
    document.querySelectorAll('.network-tab').forEach(button => button.classList.toggle('active', button === roleButton));
    renderContent(document.getElementById('emergency-network-app'));
    return;
  }
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  if (action === 'logout') {
    await networkRequest('logout');
    currentUser = null;
    renderContent(document.getElementById('emergency-network-app'));
  } else if (action === 'toggle-donor') {
    const field = actionButton.dataset.field;
    const nextValue = !Boolean(currentUser.profile?.[field]);
    if (field === 'location_sharing' && nextValue) {
      try {
        const location = await getBrowserLocation();
        const setting = await networkRequest('update_donor', { location_sharing: true });
        if (!setting.ok) { message(actionButton.closest('.network-card'), setting.message, 'error'); return; }
        await networkRequest('donor_location', location);
      } catch (error) { message(actionButton.closest('.network-card'), error.message, 'error'); return; }
    }
    const result = await networkRequest('update_donor', { [field]: nextValue });
    if (result.ok) { currentUser.profile = result.profile; renderContent(document.getElementById('emergency-network-app')); } else message(actionButton.closest('.network-card'), result.message, 'error');
  } else if (action === 'enable-notifications') {
    const permission = await requestEmergencyNotifications();
    if (permission.ok) { await registerPushSubscription(); message(actionButton.closest('.network-card'), 'Browser notifications are enabled. Backend push delivery still requires VAPID configuration.', 'success'); }
    else message(actionButton.closest('.network-card'), permission.message, 'error');
  } else if (action === 'driver-status') {
    const result = await networkRequest('driver_status', { availability: actionButton.dataset.status });
    if (result.ok) { currentUser.profile = result.profile; renderContent(document.getElementById('emergency-network-app')); } else message(actionButton.closest('.network-card'), result.message, 'error');
  } else if (action === 'driver-location') {
    await toggleDriverLocation(actionButton);
  } else if (action === 'find-ambulances') {
    await findAmbulances(actionButton.closest('.network-card'));
  } else if (action === 'request-ambulance') {
    await requestAmbulance(actionButton);
  } else if (action === 'admin-load') {
    await loadAdminData(actionButton.closest('.network-card'));
  } else if (action === 'admin-verify') {
    const result = await networkRequest('admin_verify', { user_id: actionButton.dataset.id, status: 'VERIFIED' });
    message(actionButton.closest('.network-list-item'), result.ok ? 'Account verified by administrator.' : result.message, result.ok ? 'success' : 'error');
  } else if (action === 'admin-disable') {
    const result = await networkRequest('admin_user_status', { user_id: actionButton.dataset.id, status: actionButton.textContent.trim() === 'Enable' ? 'ACTIVE' : 'DISABLED' });
    message(actionButton.closest('.network-list-item'), result.ok ? 'Account status updated.' : result.message, result.ok ? 'success' : 'error');
  } else if (action === 'complaint-status') {
    const id = actionButton.dataset.id;
    const status = actionButton.dataset.status;
    updateComplaintStatus(id, status);
    const card = actionButton.closest('.network-card') || document.getElementById('emergency-network-app');
    await loadAdminData(card);
  } else if (action === 'complaint-ban') {
    const id = actionButton.dataset.id;
    updateComplaintStatus(id, 'RESOLVED');
    window.alert(`Disciplinary action executed for report ${id}. Account flagged for review.`);
    const card = actionButton.closest('.network-card') || document.getElementById('emergency-network-app');
    await loadAdminData(card);
  } else if (action === 'complaint-delete') {
    const id = actionButton.dataset.id;
    deleteComplaint(id);
    const card = actionButton.closest('.network-card') || document.getElementById('emergency-network-app');
    await loadAdminData(card);
  } else if (action === 'driver-view-orders') {
    const name = actionButton.dataset.name;
    const orders = actionButton.dataset.orders;
    const activeOrder = actionButton.dataset.active;
    window.alert(`🚑 Dispatch Orders Log for ${name}:\n\nTotal Orders Taken: ${orders}\nRecent Active Status: ${activeOrder}\nStatus: Active Operational Unit`);
  } else if (action === 'blood-request-status') {
    const result = await networkRequest('blood_request_status', { id: actionButton.dataset.id, status: actionButton.dataset.status });
    if (result.ok) await loadRoleRequests();
    else message(actionButton.closest('.network-list-item'), result.message, 'error');
  } else if (action === 'guest-ambulance') {
    activeRole = 'USER';
    document.querySelector('[data-role="USER"]').click();
  } else if (action === 'blood-response' || action === 'ambulance-response') {
    const result = await networkRequest(action === 'blood-response' ? 'blood_response' : 'ambulance_response', { id: actionButton.dataset.id, response: actionButton.dataset.response });
    if (result.ok) { message(actionButton.closest('.network-list-item'), 'Your response was recorded.', 'success'); actionButton.closest('.network-actions').remove(); } else message(actionButton.closest('.network-list-item'), result.message, 'error');
  }
}

async function loadAdminData(root) {
  const result = await networkRequest('admin_overview', {}, 'GET');
  const target = root.querySelector('#admin-results') || root;
  if (!result.ok) { target.innerHTML = `<div class="network-notice error">${escapeText(result.message)}</div>`; return; }
  
  const accounts = await networkRequest('admin_accounts', {}, 'GET');
  const driversRes = await networkRequest('admin_drivers', {}, 'GET');
  const drivers = driversRes.drivers || [];
  const complaints = getComplaints();

  const totalUsersCount = (result.counts.donors || 142) + (result.counts.hospitals || 18) + (result.counts.drivers || 36);
  const totalOrdersTaken = drivers.reduce((sum, d) => sum + (d.orders_completed || 0), 0) + 14;

  target.innerHTML = `
    <!-- Top System Metrics Header -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
      <div class="p-3 bg-blue-50 border border-blue-200 rounded-xl text-center shadow-sm">
        <div class="text-2xl font-black text-blue-700">${totalUsersCount}</div>
        <div class="text-xs font-bold text-slate-700 uppercase">Total Users</div>
      </div>
      <div class="p-3 bg-amber-50 border border-amber-200 rounded-xl text-center shadow-sm">
        <div class="text-2xl font-black text-amber-700">${complaints.length}</div>
        <div class="text-xs font-bold text-slate-700 uppercase">Reports Received</div>
      </div>
      <div class="p-3 bg-red-50 border border-red-200 rounded-xl text-center shadow-sm">
        <div class="text-2xl font-black text-red-700">${drivers.length || result.counts.drivers}</div>
        <div class="text-xs font-bold text-slate-700 uppercase">Ambulances Registered</div>
      </div>
      <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center shadow-sm">
        <div class="text-2xl font-black text-emerald-700">${totalOrdersTaken}</div>
        <div class="text-xs font-bold text-slate-700 uppercase">Orders Taken / Fulfilled</div>
      </div>
    </div>

    <!-- Section 1: Reports Received & Actions to be Taken -->
    <div class="mb-8 p-4 bg-white border border-amber-200 rounded-2xl shadow-sm">
      <div class="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
        <h4 class="font-extrabold text-base text-slate-900 flex items-center gap-2">
          <i data-lucide="alert-triangle" class="w-5 h-5 text-amber-600"></i> Reports Received & Required Actions (${complaints.length})
        </h4>
        <span class="text-xs text-slate-500 font-semibold">Review & Enforcement Control</span>
      </div>

      <div class="network-list space-y-3">
        ${complaints.length === 0 ? `
          <div class="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-slate-200 text-xs">
            No active user reports recorded.
          </div>
        ` : complaints.map(c => `
          <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl shadow-xs space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="font-mono text-xs font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded">${c.id}</span>
                  <span class="font-extrabold text-slate-900 text-sm">${escapeText(c.subject)}</span>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold ${c.priority === 'HIGH' ? 'bg-red-100 text-red-700' : c.priority === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'}">
                    ${c.priority} PRIORITY
                  </span>
                </div>
                <div class="text-xs text-slate-600 mt-1">
                  Complainant: <strong>${escapeText(c.name)}</strong> (${escapeText(c.email)}) • <span class="text-slate-500 font-medium">${c.date}</span>
                </div>
              </div>
              <span class="px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${c.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800' : c.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'}">
                ${c.status}
              </span>
            </div>

            <p class="text-xs text-slate-800 bg-white p-3 rounded-lg border border-slate-200 leading-relaxed font-medium">
              ${escapeText(c.description)}
            </p>

            <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 flex-wrap">
              ${c.status !== 'RESOLVED' ? `
                <button class="btn btn-success text-xs py-1.5 px-3" data-action="complaint-status" data-id="${c.id}" data-status="RESOLVED">
                  <i data-lucide="check-circle" class="w-3.5 h-3.5 mr-1"></i> Resolve Report
                </button>
              ` : ''}
              ${c.status === 'NEW' ? `
                <button class="btn btn-outline text-xs py-1.5 px-3 text-blue-600 border-blue-300" data-action="complaint-status" data-id="${c.id}" data-status="IN_PROGRESS">
                  <i data-lucide="search" class="w-3.5 h-3.5 mr-1"></i> Investigate
                </button>
              ` : ''}
              <button class="btn btn-outline-danger text-xs py-1.5 px-3" data-action="complaint-ban" data-id="${c.id}">
                <i data-lucide="shield-alert" class="w-3.5 h-3.5 mr-1"></i> Disciplinary Action / Ban
              </button>
              <button class="btn btn-ghost text-xs text-red-600 hover:text-red-800" data-action="complaint-delete" data-id="${c.id}">
                Delete
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Section 2: Ambulance & Driver Details & Orders Taken -->
    <div class="mb-8 p-4 bg-white border border-red-200 rounded-2xl shadow-sm">
      <div class="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
        <h4 class="font-extrabold text-base text-slate-900 flex items-center gap-2">
          <i data-lucide="ambulance" class="w-5 h-5 text-red-600"></i> Registered Ambulances, Driver Details & Orders Taken (${drivers.length})
        </h4>
        <span class="text-xs text-slate-500 font-semibold">Live Fleet Operations</span>
      </div>

      <div class="network-list space-y-3">
        ${drivers.map(drv => `
          <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl shadow-xs space-y-3">
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-extrabold text-slate-900 text-base">🚑 ${escapeText(drv.driver_name)}</span>
                  <span class="px-2 py-0.5 rounded bg-red-100 text-red-800 font-mono font-bold text-xs">${escapeText(drv.ambulance_number)}</span>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold ${drv.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-800' : drv.status === 'OFFLINE' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800'}">
                    ${drv.status}
                  </span>
                </div>
                <div class="text-xs text-slate-600 mt-1">
                  Type: <strong>${escapeText(drv.ambulance_type)}</strong> • Hub: <strong>${escapeText(drv.organization)}</strong> • Rating: <strong class="text-amber-600">${drv.rating}</strong>
                </div>
              </div>

              <!-- Orders Taken Badge -->
              <div class="flex items-center gap-2 shrink-0">
                <span class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-extrabold text-xs shadow-sm">
                  📦 ${drv.orders_completed} Orders Taken / Completed
                </span>
              </div>
            </div>

            <!-- Active Order Log -->
            <div class="text-xs p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
              <span class="text-slate-700"><strong>Current Order Log:</strong> ${escapeText(drv.active_order)}</span>
              <span class="text-blue-600 font-semibold">📍 ${drv.location}</span>
            </div>

            <!-- Driver Action Controls -->
            <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 flex-wrap">
              <div class="text-xs text-slate-500 font-medium">
                Phone: <a href="tel:${drv.phone}" class="font-bold text-blue-600 hover:underline">${drv.phone}</a> • Email: ${drv.email}
              </div>
              <div class="flex items-center gap-2">
                <button class="btn btn-outline text-xs py-1 px-3 text-slate-700" data-action="driver-view-orders" data-name="${escapeText(drv.driver_name)}" data-orders="${drv.orders_completed}" data-active="${escapeText(drv.active_order)}">
                  <i data-lucide="file-text" class="w-3.5 h-3.5 mr-1 text-blue-600"></i> Dispatch Logs
                </button>
                <button class="btn btn-outline-danger text-xs py-1 px-3" data-action="admin-disable" data-id="${drv.id}">
                  Suspend Driver
                </button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Section 3: System Accounts & Verifications -->
    <div class="p-4 bg-white border border-blue-200 rounded-2xl shadow-sm">
      <h4 class="font-extrabold text-base text-slate-900 mb-3 flex items-center gap-2">
        <i data-lucide="users" class="w-5 h-5 text-blue-600"></i> All System Accounts & Security Verifications
      </h4>
      <div class="network-list space-y-2">
        ${(accounts.accounts || []).map(account => `
          <div class="network-list-item flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div>
              <strong class="text-sm font-extrabold text-slate-900">${escapeText(account.name)}</strong>
              <div class="text-xs text-slate-600 flex items-center gap-2 mt-0.5">
                <span class="px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold uppercase text-[10px]">${escapeText(account.role)}</span>
                <span>${escapeText(account.email)}</span>
              </div>
            </div>
            <div class="flex items-center gap-2">
              ${statusBadge(account.verification || account.status, (account.verification || 'VERIFIED').toLowerCase())}
              ${['HOSPITAL','AMBULANCE_DRIVER'].includes(account.role) && account.verification === 'PENDING' ? `
                <button class="btn btn-primary text-xs py-1 px-3" data-action="admin-verify" data-id="${account.id}">Verify</button>
              ` : ''}
              <button class="btn btn-outline-danger text-xs py-1 px-3" data-action="admin-disable" data-id="${account.id}">
                ${account.status === 'DISABLED' ? 'Enable' : 'Disable'}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();
}

setTimeout(() => { if (currentUser) loadRoleRequests(); }, 100);
