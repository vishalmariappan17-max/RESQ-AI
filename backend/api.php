<?php
declare(strict_types=1);

session_start();
require_once __DIR__ . '/notifications.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) fail('Backend is not configured. Copy config.example.php to config.php and set the database values.', 503);
$config = require $configFile;
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && $origin === ($config['allowed_origin'] ?? '')) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

try {
    $pdo = new PDO(
        sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $config['db_host'], $config['db_name']),
        $config['db_user'],
        $config['db_password'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
    $action = $_GET['action'] ?? '';
    $input = json_decode(file_get_contents('php://input'), true) ?: [];
    route($pdo, $action, $input);
} catch (Throwable $error) {
    error_log($error->getMessage());
    fail('The Emergency Network could not complete this request.', 500);
}

function route(PDO $pdo, string $action, array $input): void {
    switch ($action) {
        case 'me': respond(['user' => current_user($pdo)]);
        case 'register_donor': register_donor($pdo, $input);
        case 'register_hospital': register_hospital($pdo, $input);
        case 'register_ambulance_driver': register_driver($pdo, $input);
        case 'login': login($pdo, $input);
        case 'logout': session_destroy(); respond(['message' => 'Signed out.']);
        case 'update_donor': update_donor($pdo, $input);
        case 'donor_location': donor_location($pdo, $input);
        case 'driver_status': driver_status($pdo, $input);
        case 'driver_location_sharing': driver_location_sharing($pdo, $input);
        case 'driver_location': driver_location($pdo, $input);
        case 'create_blood-request': create_blood_request($pdo, $input);
        case 'blood-request': create_blood_request($pdo, $input);
        case 'hospital_requests': hospital_requests($pdo);
        case 'blood_request_status': blood_request_status($pdo, $input);
        case 'donor_requests': donor_requests($pdo);
        case 'blood_response': blood_response($pdo, $input);
        case 'nearby_ambulances': nearby_ambulances($pdo, $input);
        case 'ambulance_request': ambulance_request($pdo, $input);
        case 'driver_requests': driver_requests($pdo);
        case 'ambulance_response': ambulance_response($pdo, $input);
        case 'subscribe_push': subscribe_push($pdo, $input);
        case 'admin_overview': admin_overview($pdo);
        case 'admin_accounts': admin_accounts($pdo);
        case 'admin_verify': admin_verify($pdo, $input);
        case 'admin_user_status': admin_user_status($pdo, $input);
        default: fail('Unknown Emergency Network action.', 404);
    }
}

function body_string(array $input, string $key, int $max = 255): string {
    $value = trim((string)($input[$key] ?? ''));
    if ($value === '' || strlen($value) > $max) fail("Invalid {$key}.", 422);
    return $value;
}
function body_email(array $input): string {
    $email = strtolower(body_string($input, 'email', 190));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Enter a valid email address.', 422);
    return $email;
}
function body_number(array $input, string $key, float $min, float $max): float {
    if (!isset($input[$key]) || !is_numeric($input[$key])) fail("Invalid {$key}.", 422);
    $value = (float)$input[$key];
    if ($value < $min || $value > $max) fail("Invalid {$key}.", 422);
    return $value;
}
function bool_value(array $input, string $key): int { return !empty($input[$key]) ? 1 : 0; }
function password_value(array $input): string {
    $password = (string)($input['password'] ?? '');
    if (strlen($password) < 10) fail('Passwords must contain at least 10 characters.', 422);
    return password_hash($password, PASSWORD_DEFAULT);
}
function create_user(PDO $pdo, string $role, array $input): int {
    $email = body_email($input);
    try {
        $stmt = $pdo->prepare('INSERT INTO users (role, email, password_hash) VALUES (?, ?, ?)');
        $stmt->execute([$role, $email, password_value($input)]);
        return (int)$pdo->lastInsertId();
    } catch (PDOException $error) {
        if ((int)$error->errorInfo[1] === 1062) fail('An account with this email or registration number already exists.', 409);
        throw $error;
    }
}
function register_donor(PDO $pdo, array $input): void {
    $age = (int)body_number($input, 'age', 18, 70);
    $groups = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
    $group = body_string($input, 'blood_group', 3);
    if (!in_array($group, $groups, true)) fail('Invalid blood group.', 422);
    $userId = create_user($pdo, 'DONOR', $input);
    $stmt = $pdo->prepare('INSERT INTO donors (user_id, full_name, age, blood_group, phone, city, locality, last_donation_date, available, emergency_notifications, location_sharing) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$userId, body_string($input, 'full_name', 120), $age, $group, body_string($input, 'phone', 30), body_string($input, 'city', 80), body_string($input, 'locality', 120), empty($input['last_donation_date']) ? null : $input['last_donation_date'], bool_value($input, 'availability'), bool_value($input, 'emergency_notifications'), bool_value($input, 'location_sharing')]);
    login_user($pdo, $userId);
}
function register_hospital(PDO $pdo, array $input): void {
    $userId = create_user($pdo, 'HOSPITAL', $input);
    $stmt = $pdo->prepare('INSERT INTO hospitals (user_id, hospital_name, registration_number, phone, address, city, latitude, longitude, emergency_contact) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$userId, body_string($input, 'hospital_name', 160), body_string($input, 'registration_number', 80), body_string($input, 'phone', 30), body_string($input, 'address', 240), body_string($input, 'city', 80), body_number($input, 'latitude', -90, 90), body_number($input, 'longitude', -180, 180), body_string($input, 'emergency_contact', 120)]);
    login_user($pdo, $userId);
}
function register_driver(PDO $pdo, array $input): void {
    $types = ['Basic Life Support','Advanced Life Support','Patient Transport','Other'];
    $type = body_string($input, 'ambulance_type', 40);
    if (!in_array($type, $types, true)) fail('Invalid ambulance type.', 422);
    $userId = create_user($pdo, 'AMBULANCE_DRIVER', $input);
    $stmt = $pdo->prepare('INSERT INTO ambulance_drivers (user_id, driver_name, phone, ambulance_number, ambulance_type, organization, city, location_sharing) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$userId, body_string($input, 'driver_name', 120), body_string($input, 'phone', 30), body_string($input, 'ambulance_number', 60), $type, body_string($input, 'organization', 160), body_string($input, 'city', 80), bool_value($input, 'location_sharing')]);
    login_user($pdo, $userId);
}
function login(PDO $pdo, array $input): void {
    $email = body_email($input);
    $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1'); $stmt->execute([$email]); $user = $stmt->fetch();
    if (!$user || !password_verify((string)($input['password'] ?? ''), $user['password_hash'])) fail('Invalid email or password.', 401);
    if ($user['status'] !== 'ACTIVE') fail('This account is not active.', 403);
    if (!empty($input['role']) && $input['role'] !== $user['role']) fail('This account belongs to a different portal.', 403);
    login_user($pdo, (int)$user['id']);
}
function login_user(PDO $pdo, int $userId): void {
    session_regenerate_id(true); $_SESSION['user_id'] = $userId;
    $pdo->prepare('UPDATE users SET last_login_at = NOW() WHERE id = ?')->execute([$userId]);
    respond(['user' => current_user($pdo)]);
}
function current_user(PDO $pdo): ?array {
    if (empty($_SESSION['user_id'])) return null;
    $stmt = $pdo->prepare('SELECT id, role, email, status FROM users WHERE id = ?'); $stmt->execute([(int)$_SESSION['user_id']]); $user = $stmt->fetch();
    if (!$user || $user['status'] !== 'ACTIVE') return null;
    $profile = null;
    $table = ['DONOR'=>'donors','HOSPITAL'=>'hospitals','AMBULANCE_DRIVER'=>'ambulance_drivers'][$user['role']] ?? null;
    if ($table) { $stmt = $pdo->prepare("SELECT * FROM {$table} WHERE user_id = ?"); $stmt->execute([$user['id']]); $profile = $stmt->fetch(); }
    $user['profile'] = $profile; return $user;
}
function require_role(PDO $pdo, array $roles): array {
    $user = current_user($pdo); if (!$user || !in_array($user['role'], $roles, true)) fail('You are not authorized for this operation.', 403); return $user;
}
function update_donor(PDO $pdo, array $input): void {
    $user = require_role($pdo, ['DONOR']); $fields = ['available','emergency_notifications','location_sharing']; $updates = []; $values = [];
    foreach ($fields as $field) if (array_key_exists($field, $input)) { $updates[] = "{$field} = ?"; $values[] = bool_value($input, $field); }
    if (!$updates) fail('No donor setting was supplied.', 422); $values[] = $user['id'];
    $pdo->prepare('UPDATE donors SET '.implode(', ', $updates).' WHERE user_id = ?')->execute($values); respond(['profile' => current_user($pdo)['profile']]);
}
function donor_location(PDO $pdo, array $input): void {
    $user = require_role($pdo, ['DONOR']); $lat = body_number($input, 'lat', -90, 90); $lng = body_number($input, 'lng', -180, 180);
    $stmt = $pdo->prepare('SELECT location_sharing FROM donors WHERE user_id = ?'); $stmt->execute([$user['id']]);
    if (!(int)$stmt->fetchColumn()) fail('Enable donor location sharing before sending a location.', 409);
    $pdo->prepare('INSERT INTO donor_locations (donor_user_id, latitude, longitude) VALUES (?, ?, ?)')->execute([$user['id'], $lat, $lng]); respond(['message' => 'Approximate donor location updated.']);
}
function driver_status(PDO $pdo, array $input): void {
    $user = require_role($pdo, ['AMBULANCE_DRIVER']); $status = body_string($input, 'availability', 20);
    if (!in_array($status, ['AVAILABLE','BUSY','OFFLINE'], true)) fail('Invalid driver status.', 422);
    $pdo->prepare('UPDATE ambulance_drivers SET availability = ?, online = ? WHERE user_id = ?')->execute([$status, $status === 'OFFLINE' ? 0 : 1, $user['id']]); respond(['profile' => current_user($pdo)['profile']]);
}
function driver_location_sharing(PDO $pdo, array $input): void {
    $user = require_role($pdo, ['AMBULANCE_DRIVER']); $enabled = bool_value($input, 'enabled');
    $pdo->prepare('UPDATE ambulance_drivers SET location_sharing = ? WHERE user_id = ?')->execute([$enabled, $user['id']]); respond(['profile' => current_user($pdo)['profile']]);
}
function driver_location(PDO $pdo, array $input): void {
    $user = require_role($pdo, ['AMBULANCE_DRIVER']); $lat = body_number($input, 'lat', -90, 90); $lng = body_number($input, 'lng', -180, 180);
    $stmt = $pdo->prepare('SELECT availability, location_sharing FROM ambulance_drivers WHERE user_id = ?'); $stmt->execute([$user['id']]); $driver = $stmt->fetch();
    if (!$driver['location_sharing'] || $driver['availability'] !== 'AVAILABLE') fail('Location updates require AVAILABLE status and location sharing.', 409);
    $pdo->prepare('INSERT INTO ambulance_locations (driver_user_id, latitude, longitude, availability) VALUES (?, ?, ?, ?)')->execute([$user['id'], $lat, $lng, $driver['availability']]); respond(['message' => 'Location updated.']);
}
function create_blood_request(PDO $pdo, array $input): void {
    $user = require_role($pdo, ['HOSPITAL']); $group = body_string($input, 'blood_group', 3); $urgency = body_string($input, 'urgency', 10);
    if (!in_array($group, ['A+','A-','B+','B-','AB+','AB-','O+','O-'], true) || !in_array($urgency, ['NORMAL','URGENT','CRITICAL'], true)) fail('Invalid blood request fields.', 422);
    $units = (int)body_number($input, 'units_required', 1, 99); $requiredBy = body_string($input, 'required_by', 30);
    $stmt = $pdo->prepare('INSERT INTO blood_requests (hospital_user_id, blood_group, units_required, urgency, required_by, description, contact_number) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$user['id'], $group, $units, $urgency, $requiredBy, body_string($input, 'description', 1000), body_string($input, 'contact_number', 30)]); $requestId = (int)$pdo->lastInsertId();
    $hospital = $user['profile']; $sql = 'SELECT d.user_id, ROUND(6371 * 2 * ASIN(SQRT(POW(SIN(RADIANS(dl.latitude - ?)/2),2) + COS(RADIANS(?)) * COS(RADIANS(dl.latitude)) * POW(SIN(RADIANS(dl.longitude - ?)/2),2))), 2) distance_km FROM donors d JOIN donor_locations dl ON dl.id = (SELECT dl2.id FROM donor_locations dl2 WHERE dl2.donor_user_id = d.user_id ORDER BY dl2.recorded_at DESC LIMIT 1) WHERE d.blood_group = ? AND d.available = 1 AND d.emergency_notifications = 1 AND d.location_sharing = 1';
    $stmt = $pdo->prepare($sql); $stmt->execute([$hospital['latitude'], $hospital['latitude'], $hospital['longitude'], $group]);
    $matchingDonors = [];
    foreach ($stmt as $donor) { $matchingDonors[] = (int)$donor['user_id']; $pdo->prepare('INSERT IGNORE INTO blood_request_notifications (blood_request_id, donor_user_id, distance_km, notified_at) VALUES (?, ?, ?, NOW())')->execute([$requestId, $donor['user_id'], $donor['distance_km']]); }
    $sent = dispatch_push_notifications($pdo, $matchingDonors, ['title' => "{$urgency} blood request", 'body' => "A nearby hospital needs {$group} blood. Tap to view details.", 'url' => '#emergency-network', 'tag' => "blood-request-{$requestId}"]);
    $message = $sent ? "Request created. {$sent} configured push notification(s) were sent; donors can also see it after signing in." : 'Request created. Eligible donors can see it after signing in. Push delivery is not configured on this server.';
    respond(['message' => $message, 'request_id' => $requestId]);
}
function hospital_requests(PDO $pdo): void {
    $user = require_role($pdo, ['HOSPITAL']); $stmt = $pdo->prepare('SELECT br.*, COUNT(brn.id) response_count FROM blood_requests br LEFT JOIN blood_request_notifications brn ON brn.blood_request_id = br.id WHERE br.hospital_user_id = ? GROUP BY br.id ORDER BY br.created_at DESC'); $stmt->execute([$user['id']]);
    $items = []; foreach ($stmt as $row) $items[] = ['id' => $row['id'], 'status' => $row['status'], 'title' => "{$row['urgency']} blood request: {$row['blood_group']}", 'summary' => "{$row['units_required']} units · {$row['status']} · {$row['response_count']} donor responses"]; respond(['items' => $items]);
}
function blood_request_status(PDO $pdo, array $input): void {
    $user = require_role($pdo, ['HOSPITAL']); $status = body_string($input, 'status', 20);
    if (!in_array($status, ['FULFILLED','CANCELLED'], true)) fail('Invalid blood request status.', 422);
    $stmt = $pdo->prepare('UPDATE blood_requests SET status = ? WHERE id = ? AND hospital_user_id = ? AND status = "ACTIVE"'); $stmt->execute([$status, body_number($input, 'id', 1, PHP_INT_MAX), $user['id']]);
    if (!$stmt->rowCount()) fail('The blood request is no longer active.', 409); respond(['message' => 'Blood request status updated.']);
}
function donor_requests(PDO $pdo): void {
    $user = require_role($pdo, ['DONOR']); $stmt = $pdo->prepare('SELECT brn.id, brn.blood_request_id, brn.distance_km, br.blood_group, br.units_required, br.urgency, br.required_by, h.hospital_name FROM blood_request_notifications brn JOIN blood_requests br ON br.id = brn.blood_request_id JOIN hospitals h ON h.user_id = br.hospital_user_id WHERE brn.donor_user_id = ? AND brn.response = "PENDING" AND br.status = "ACTIVE" ORDER BY FIELD(br.urgency, "CRITICAL", "URGENT", "NORMAL"), brn.distance_km'); $stmt->execute([$user['id']]); $items = []; foreach ($stmt as $row) $items[] = ['id' => $row['id'], 'title' => "🚨 {$row['urgency']} blood request · {$row['blood_group']}", 'summary' => "{$row['units_required']} units at {$row['hospital_name']} · Required by {$row['required_by']}", 'distance_km' => $row['distance_km']]; respond(['items' => $items]);
}
function blood_response(PDO $pdo, array $input): void { $user = require_role($pdo, ['DONOR']); $response = body_string($input, 'response', 20); if (!in_array($response, ['CAN_DONATE','NOT_AVAILABLE'], true)) fail('Invalid donor response.', 422); $stmt = $pdo->prepare('UPDATE blood_request_notifications SET response = ?, responded_at = NOW() WHERE id = ? AND donor_user_id = ?'); $stmt->execute([$response, body_number($input, 'id', 1, PHP_INT_MAX), $user['id']]); if (!$stmt->rowCount()) fail('This request is no longer available.', 409); respond(['message' => 'Response recorded.']); }
function nearby_ambulances(PDO $pdo, array $input): void {
    $lat = body_number($input, 'lat', -90, 90); $lng = body_number($input, 'lng', -180, 180);
    $sql = 'SELECT d.user_id id, d.ambulance_type, d.ambulance_number ambulance_label, d.availability, ROUND(6371 * 2 * ASIN(SQRT(POW(SIN(RADIANS(l.latitude - ?)/2),2) + COS(RADIANS(?)) * COS(RADIANS(l.latitude)) * POW(SIN(RADIANS(l.longitude - ?)/2),2))), 2) distance_km FROM ambulance_drivers d JOIN ambulance_locations l ON l.id = (SELECT l2.id FROM ambulance_locations l2 WHERE l2.driver_user_id = d.user_id ORDER BY l2.recorded_at DESC LIMIT 1) WHERE d.availability = "AVAILABLE" AND d.location_sharing = 1 ORDER BY distance_km LIMIT 20'; $stmt = $pdo->prepare($sql); $stmt->execute([$lat, $lat, $lng]); respond(['ambulances' => $stmt->fetchAll()]);
}
function ambulance_request(PDO $pdo, array $input): void { $lat = body_number($input, 'lat', -90, 90); $lng = body_number($input, 'lng', -180, 180); $driver = body_number($input, 'driver_id', 1, PHP_INT_MAX); $user = current_user($pdo); $stmt = $pdo->prepare('INSERT INTO ambulance_requests (requester_user_id, driver_user_id, latitude, longitude, description) VALUES (?, ?, ?, ?, ?)'); $stmt->execute([$user['id'] ?? null, $driver, $lat, $lng, body_string($input, 'description', 1000)]); respond(['message' => 'Ambulance request sent to the selected driver.', 'request_id' => $pdo->lastInsertId()]); }
function driver_requests(PDO $pdo): void { $user = require_role($pdo, ['AMBULANCE_DRIVER']); $stmt = $pdo->prepare('SELECT id, status, description, created_at FROM ambulance_requests WHERE driver_user_id = ? AND status IN ("PENDING", "ACCEPTED", "EN_ROUTE") ORDER BY created_at DESC'); $stmt->execute([$user['id']]); $items = []; foreach ($stmt as $row) $items[] = ['id' => $row['id'], 'title' => "Ambulance request · {$row['status']}", 'summary' => $row['description'] . ' · ' . $row['created_at']]; respond(['items' => $items]); }
function ambulance_response(PDO $pdo, array $input): void { $user = require_role($pdo, ['AMBULANCE_DRIVER']); $response = body_string($input, 'response', 20); $status = $response === 'ACCEPT' ? 'ACCEPTED' : 'CANCELLED'; $stmt = $pdo->prepare('UPDATE ambulance_requests SET status = ?, updated_at = NOW() WHERE id = ? AND driver_user_id = ? AND status = "PENDING"'); $stmt->execute([$status, body_number($input, 'id', 1, PHP_INT_MAX), $user['id']]); if (!$stmt->rowCount()) fail('This ambulance request is no longer pending.', 409); respond(['message' => 'Ambulance request status updated.']); }
function subscribe_push(PDO $pdo, array $input): void { $user = require_role($pdo, ['DONOR','HOSPITAL','AMBULANCE_DRIVER']); $subscription = $input['subscription'] ?? []; if (empty($subscription['endpoint']) || empty($subscription['keys']['p256dh']) || empty($subscription['keys']['auth'])) fail('Invalid push subscription.', 422); $stmt = $pdo->prepare('INSERT INTO notification_subscriptions (user_id, endpoint, p256dh, auth_key) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), p256dh = VALUES(p256dh), auth_key = VALUES(auth_key)'); $stmt->execute([$user['id'], $subscription['endpoint'], $subscription['keys']['p256dh'], $subscription['keys']['auth']]); respond(['message' => 'Push subscription saved.']); }
function admin_overview(PDO $pdo): void { require_role($pdo, ['ADMIN']); $counts = []; foreach (['donors','hospitals','ambulance_drivers','blood_requests','ambulance_requests'] as $table) { $counts[str_replace('ambulance_drivers','drivers',$table)] = (int)$pdo->query("SELECT COUNT(*) FROM {$table}")->fetchColumn(); } respond(['counts' => $counts]); }
function admin_accounts(PDO $pdo): void {
    require_role($pdo, ['ADMIN']);
    $accounts = [];
    foreach ($pdo->query('SELECT u.id, u.role, u.email, u.status, d.full_name name, d.profile_status verification FROM users u JOIN donors d ON d.user_id = u.id') as $row) $accounts[] = $row;
    foreach ($pdo->query('SELECT u.id, u.role, u.email, u.status, h.hospital_name name, h.verification_status verification FROM users u JOIN hospitals h ON h.user_id = u.id') as $row) $accounts[] = $row;
    foreach ($pdo->query('SELECT u.id, u.role, u.email, u.status, a.driver_name name, a.verification_status verification FROM users u JOIN ambulance_drivers a ON a.user_id = u.id') as $row) $accounts[] = $row;
    respond(['accounts' => $accounts]);
}
function admin_verify(PDO $pdo, array $input): void {
    require_role($pdo, ['ADMIN']); $userId = (int)body_number($input, 'user_id', 1, PHP_INT_MAX); $status = body_string($input, 'status', 20);
    if (!in_array($status, ['PENDING','VERIFIED','REJECTED'], true)) fail('Invalid verification status.', 422);
    $stmt = $pdo->prepare('UPDATE hospitals SET verification_status = ? WHERE user_id = ?'); $stmt->execute([$status, $userId]);
    if (!$stmt->rowCount()) { $stmt = $pdo->prepare('UPDATE ambulance_drivers SET verification_status = ? WHERE user_id = ?'); $stmt->execute([$status, $userId]); }
    if (!$stmt->rowCount()) fail('No verifiable account found.', 404); respond(['message' => 'Verification status updated.']);
}
function admin_user_status(PDO $pdo, array $input): void {
    require_role($pdo, ['ADMIN']); $status = body_string($input, 'status', 20); if (!in_array($status, ['ACTIVE','DISABLED'], true)) fail('Invalid account status.', 422);
    $stmt = $pdo->prepare('UPDATE users SET status = ? WHERE id = ? AND role <> "ADMIN"'); $stmt->execute([$status, body_number($input, 'user_id', 1, PHP_INT_MAX)]); if (!$stmt->rowCount()) fail('Account could not be updated.', 404); respond(['message' => 'Account status updated.']);
}
function respond(array $data): never { http_response_code(200); echo json_encode(['ok' => true] + $data); exit; }
function fail(string $message, int $status): never { http_response_code($status); echo json_encode(['ok' => false, 'message' => $message]); exit; }
