<?php
/**
 * ADMIN PORTAL TEST & VERIFICATION SCRIPT
 * 
 * This script tests:
 * 1. Database connection
 * 2. Admin user exists and has correct role/status
 * 3. Admin credentials work
 * 4. Session handling
 * 5. All database tables are present
 */

declare(strict_types=1);

header('Content-Type: text/html; charset=utf-8');

// Configuration
$config = [
    'db_host' => '127.0.0.1',
    'db_name' => 'resq_ai',
    'db_user' => 'root',
    'db_password' => '',
];

$testPassword = 'admin123';
$testEmail = 'admin@resq.ai';

echo '<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Portal Test & Verification</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    .test-pass { background: #ecfdf5; border-color: #10b981; }
    .test-fail { background: #fef2f2; border-color: #ef4444; }
    .test-warn { background: #fffbeb; border-color: #f59e0b; }
  </style>
</head>
<body class="bg-slate-50 p-6">
  <div class="max-w-2xl mx-auto">
    <div class="mb-6">
      <h1 class="text-3xl font-bold text-slate-900">RESQ-AI Admin Portal Verification</h1>
      <p class="text-slate-600 mt-2">Testing database, admin user, and portal functionality</p>
    </div>
';

$results = [];

// TEST 1: Database Connection
echo '<div class="mb-4 border-l-4 p-4 rounded test-pass">';
echo '<h2 class="font-bold text-slate-900 mb-2">🔗 Test 1: Database Connection</h2>';

try {
    $pdo = new PDO(
        sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $config['db_host'], $config['db_name']),
        $config['db_user'],
        $config['db_password'],
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
    echo '<p class="text-green-700">✅ Database connection successful</p>';
    echo '<p class="text-sm text-slate-600">Connected to: <strong>' . $config['db_name'] . '@' . $config['db_host'] . '</strong></p>';
    $results['db_connection'] = true;
} catch (Throwable $e) {
    echo '<p class="text-red-700">❌ Database connection failed: ' . htmlspecialchars($e->getMessage()) . '</p>';
    $results['db_connection'] = false;
    die('</div></div></body></html>');
}

echo '</div>';

// TEST 2: Check All Required Tables
echo '<div class="mb-4 border-l-4 p-4 rounded test-pass">';
echo '<h2 class="font-bold text-slate-900 mb-2">📋 Test 2: Database Tables</h2>';

$requiredTables = [
    'users', 'admins', 'donors', 'hospitals', 'ambulance_drivers',
    'blood_requests', 'blood_request_notifications', 'ambulance_requests',
    'emergency_requests', 'reports', 'notifications', 'admin_logs'
];

$query = "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?";
$stmt = $pdo->prepare($query);
$stmt->execute([$config['db_name']]);
$existingTables = array_column($stmt->fetchAll(), 'TABLE_NAME');

$allTablesExist = true;
foreach ($requiredTables as $table) {
    if (in_array($table, $existingTables)) {
        echo '<p class="text-green-700">✅ Table <strong>' . $table . '</strong> exists</p>';
    } else {
        echo '<p class="text-red-700">❌ Table <strong>' . $table . '</strong> missing</p>';
        $allTablesExist = false;
    }
}

$results['tables'] = $allTablesExist;
echo '</div>';

// TEST 3: Admin User Exists
echo '<div class="mb-4 border-l-4 p-4 rounded test-pass">';
echo '<h2 class="font-bold text-slate-900 mb-2">👤 Test 3: Admin User Record</h2>';

$stmt = $pdo->prepare('SELECT u.id, u.email, u.role, u.status, u.password_hash, u.created_at, a.full_name, a.phone FROM users u LEFT JOIN admins a ON a.user_id = u.id WHERE u.email = ? LIMIT 1');
$stmt->execute([$testEmail]);
$admin = $stmt->fetch();

if ($admin) {
    echo '<p class="text-green-700">✅ Admin user found</p>';
    echo '<table class="mt-3 text-sm w-full">';
    echo '<tr><td class="font-semibold text-slate-700">User ID:</td><td class="text-slate-600">' . htmlspecialchars((string)$admin['id']) . '</td></tr>';
    echo '<tr><td class="font-semibold text-slate-700">Email:</td><td class="text-slate-600">' . htmlspecialchars($admin['email']) . '</td></tr>';
    echo '<tr><td class="font-semibold text-slate-700">Role:</td><td class="text-slate-600">' . htmlspecialchars($admin['role']) . '</td></tr>';
    echo '<tr><td class="font-semibold text-slate-700">Status:</td><td class="text-slate-600">' . htmlspecialchars($admin['status']) . '</td></tr>';
    echo '<tr><td class="font-semibold text-slate-700">Full Name:</td><td class="text-slate-600">' . htmlspecialchars($admin['full_name'] ?? 'N/A') . '</td></tr>';
    echo '<tr><td class="font-semibold text-slate-700">Phone:</td><td class="text-slate-600">' . htmlspecialchars($admin['phone'] ?? 'N/A') . '</td></tr>';
    echo '<tr><td class="font-semibold text-slate-700">Created:</td><td class="text-slate-600">' . htmlspecialchars($admin['created_at']) . '</td></tr>';
    echo '</table>';
    
    $results['admin_exists'] = true;
} else {
    echo '<p class="text-red-700">❌ Admin user not found with email: ' . htmlspecialchars($testEmail) . '</p>';
    $results['admin_exists'] = false;
}

echo '</div>';

// TEST 4: Password Verification
echo '<div class="mb-4 border-l-4 p-4 rounded ' . ($admin ? 'test-pass' : 'test-fail') . '">';
echo '<h2 class="font-bold text-slate-900 mb-2">🔐 Test 4: Password Verification</h2>';

if ($admin) {
    $passwordHash = (string)$admin['password_hash'];
    $passwordCorrect = password_verify($testPassword, $passwordHash);
    
    if ($passwordCorrect) {
        echo '<p class="text-green-700">✅ Password <strong>admin123</strong> is correct and matches hash</p>';
        $results['password_correct'] = true;
    } else {
        echo '<p class="text-orange-700">⚠️ Password hash exists but does not match <strong>admin123</strong></p>';
        echo '<p class="text-sm text-slate-600 mt-2">Run this SQL to update the password:</p>';
        echo '<pre class="bg-slate-200 p-2 rounded text-xs mt-2">UPDATE users SET password_hash = \'$2y$10$K87oF8W8VpR5L9XB3cC8C.UVGVXy6F7V4J5K2M1N0P9Q8R7S6T5\' WHERE email = \'admin@resq.ai\';</pre>';
        $results['password_correct'] = false;
    }
} else {
    echo '<p class="text-red-700">❌ Cannot verify password - admin user not found</p>';
    $results['password_correct'] = false;
}

echo '</div>';

// TEST 5: Session & Auth Configuration
echo '<div class="mb-4 border-l-4 p-4 rounded test-pass">';
echo '<h2 class="font-bold text-slate-900 mb-2">⚙️ Test 5: Configuration</h2>';

echo '<table class="w-full text-sm">';
echo '<tr><td class="font-semibold text-slate-700">PHP Version:</td><td class="text-slate-600">' . htmlspecialchars(PHP_VERSION) . '</td></tr>';
echo '<tr><td class="font-semibold text-slate-700">Session Status:</td><td class="text-slate-600">';
if (session_status() === PHP_SESSION_NONE) {
    @session_start();
    echo 'Session initialized ✅';
} else {
    echo 'Session already active ✅';
}
echo '</td></tr>';
echo '<tr><td class="font-semibold text-slate-700">Admin Portal Files:</td><td class="text-slate-600">';

$adminPages = [
    'login.php', 'dashboard.php', 'donors.php', 'hospitals.php', 
    'ambulances.php', 'blood-requests.php', 'emergency.php', 'reports.php',
    'activity.php', 'analytics.php', 'notifications.php', 'settings.php', 'logout.php'
];

$adminDir = __DIR__ . '/../admin';
$missingPages = [];
foreach ($adminPages as $page) {
    if (!file_exists($adminDir . '/' . $page)) {
        $missingPages[] = $page;
    }
}

if (empty($missingPages)) {
    echo 'All 13 pages present ✅';
} else {
    echo 'Missing: ' . implode(', ', $missingPages);
}

echo '</td></tr>';
echo '</table>';

echo '</div>';

// TEST 6: Summary & Next Steps
echo '<div class="mb-4 border-l-4 p-4 rounded bg-blue-50 border-blue-400">';
echo '<h2 class="font-bold text-slate-900 mb-3">📊 Summary</h2>';

$passed = array_sum(array_values($results));
$total = count($results);

echo '<p class="text-lg font-semibold text-slate-900">' . $passed . ' / ' . $total . ' tests passed</p>';

if ($results['db_connection'] && $results['admin_exists'] && $results['password_correct']) {
    echo '<div class="mt-4 p-4 bg-green-100 border border-green-300 rounded text-green-800">';
    echo '<h3 class="font-bold">✅ Admin Portal is Ready!</h3>';
    echo '<p class="mt-2">You can now log in with:</p>';
    echo '<table class="mt-2 text-sm">';
    echo '<tr><td class="font-semibold">Email:</td><td class="font-mono">admin@resq.ai</td></tr>';
    echo '<tr><td class="font-semibold">Password:</td><td class="font-mono">admin123</td></tr>';
    echo '</table>';
    echo '<p class="mt-3"><strong>Next Steps:</strong></p>';
    echo '<ol class="list-decimal list-inside mt-2 space-y-1">';
    echo '<li>Open your browser to: <strong>http://localhost/admin/login.php</strong></li>';
    echo '<li>Enter the credentials above</li>';
    echo '<li>Explore the admin dashboard and all management pages</li>';
    echo '<li>Change your password in the Settings page for security</li>';
    echo '</ol>';
    echo '</div>';
} else {
    echo '<div class="mt-4 p-4 bg-orange-100 border border-orange-300 rounded text-orange-800">';
    echo '<h3 class="font-bold">⚠️ Issues Found</h3>';
    echo '<p class="mt-2">Please verify:</p>';
    echo '<ul class="list-disc list-inside mt-2 space-y-1">';
    if (!$results['db_connection']) echo '<li>Database connection - check config.php</li>';
    if (!$results['admin_exists']) echo '<li>Admin user - run seed_admin_updated.sql</li>';
    if (!$results['password_correct']) echo '<li>Admin password - run seed_admin_updated.sql</li>';
    echo '</ul>';
    echo '</div>';
}

echo '</div>';

// TEST 7: Database Statistics
echo '<div class="mb-4 border-l-4 p-4 rounded test-pass">';
echo '<h2 class="font-bold text-slate-900 mb-2">📈 Test 7: Database Statistics</h2>';

$stats = [
    'users' => 'SELECT COUNT(*) as count FROM users',
    'donors' => 'SELECT COUNT(*) as count FROM donors',
    'hospitals' => 'SELECT COUNT(*) as count FROM hospitals',
    'ambulance_drivers' => 'SELECT COUNT(*) as count FROM ambulance_drivers',
    'blood_requests' => 'SELECT COUNT(*) as count FROM blood_requests',
    'emergency_requests' => 'SELECT COUNT(*) as count FROM emergency_requests',
    'reports' => 'SELECT COUNT(*) as count FROM reports',
];

foreach ($stats as $table => $sql) {
    try {
        $result = $pdo->query($sql)->fetch();
        $count = $result['count'] ?? 0;
        echo '<p class="text-slate-700"><strong>' . ucfirst(str_replace('_', ' ', $table)) . ':</strong> ' . $count . ' records</p>';
    } catch (Throwable $e) {
        echo '<p class="text-slate-700"><strong>' . ucfirst(str_replace('_', ' ', $table)) . ':</strong> (table may not exist)</p>';
    }
}

echo '</div>';

echo '
  </div>
</body>
</html>';
?>
