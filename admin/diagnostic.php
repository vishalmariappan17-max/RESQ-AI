<?php
/**
 * ADMIN PORTAL DIAGNOSTIC & FIX SCRIPT
 * 
 * This script will:
 * 1. Check database connection
 * 2. Verify admin user exists
 * 3. Verify admin profile exists in admins table
 * 4. Check password correctness
 * 5. Fix any missing admin profiles
 * 6. Test session creation
 */

declare(strict_types=1);

header('Content-Type: text/html; charset=utf-8');

$config = require __DIR__ . '/../backend/config.php';

echo '<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Diagnostic & Fix</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    .success { background: #ecfdf5; border-color: #10b981; color: #059669; }
    .error { background: #fef2f2; border-color: #ef4444; color: #dc2626; }
    .warning { background: #fffbeb; border-color: #f59e0b; color: #b45309; }
    .info { background: #eff6ff; border-color: #3b82f6; color: #1e40af; }
  </style>
</head>
<body class="bg-slate-100 p-6">
  <div class="max-w-3xl mx-auto">
    <h1 class="text-3xl font-bold mb-6 text-slate-900">Admin Portal Diagnostic</h1>
';

// TEST 1: Database Connection
echo '<div class="mb-4 border-l-4 p-4 rounded info">';
echo '<h2 class="font-bold mb-2">🔗 Database Connection</h2>';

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
    echo '<p class="success">✅ Connected to ' . $config['db_name'] . '</p>';
} catch (Throwable $e) {
    echo '<p class="error">❌ ' . htmlspecialchars($e->getMessage()) . '</p>';
    die('</div></div></body></html>');
}
echo '</div>';

// TEST 2: Admin User in Users Table
echo '<div class="mb-4 border-l-4 p-4 rounded info">';
echo '<h2 class="font-bold mb-2">👤 Admin User in Users Table</h2>';

$stmt = $pdo->prepare('SELECT id, email, role, status, password_hash FROM users WHERE email = "admin@resq.ai" LIMIT 1');
$stmt->execute();
$admin_user = $stmt->fetch();

if ($admin_user) {
    echo '<p class="success">✅ Admin user exists</p>';
    echo '<table class="mt-2 text-sm w-full">';
    echo '<tr><td class="font-semibold">ID:</td><td>' . htmlspecialchars((string)$admin_user['id']) . '</td></tr>';
    echo '<tr><td class="font-semibold">Email:</td><td>' . htmlspecialchars($admin_user['email']) . '</td></tr>';
    echo '<tr><td class="font-semibold">Role:</td><td>' . htmlspecialchars($admin_user['role']) . '</td></tr>';
    echo '<tr><td class="font-semibold">Status:</td><td>' . htmlspecialchars($admin_user['status']) . '</td></tr>';
    echo '</table>';
    
    $user_id = $admin_user['id'];
} else {
    echo '<p class="error">❌ Admin user not found</p>';
    $user_id = null;
}
echo '</div>';

// TEST 3: Admin Profile in Admins Table
echo '<div class="mb-4 border-l-4 p-4 rounded info">';
echo '<h2 class="font-bold mb-2">👥 Admin Profile in Admins Table</h2>';

$stmt = $pdo->prepare('SELECT id, user_id, full_name, phone FROM admins WHERE user_id = ? LIMIT 1');
$stmt->execute([$user_id ?? 0]);
$admin_profile = $stmt->fetch();

if ($admin_profile) {
    echo '<p class="success">✅ Admin profile exists</p>';
    echo '<table class="mt-2 text-sm w-full">';
    echo '<tr><td class="font-semibold">ID:</td><td>' . htmlspecialchars((string)$admin_profile['id']) . '</td></tr>';
    echo '<tr><td class="font-semibold">User ID:</td><td>' . htmlspecialchars((string)$admin_profile['user_id']) . '</td></tr>';
    echo '<tr><td class="font-semibold">Full Name:</td><td>' . htmlspecialchars($admin_profile['full_name'] ?? 'Not set') . '</td></tr>';
    echo '<tr><td class="font-semibold">Phone:</td><td>' . htmlspecialchars($admin_profile['phone'] ?? 'Not set') . '</td></tr>';
    echo '</table>';
} else {
    echo '<p class="warning">⚠️ Admin profile not found in admins table</p>';
    if ($user_id) {
        echo '<p class="text-sm mt-2">Attempting to create admin profile...</p>';
        try {
            $stmt = $pdo->prepare('INSERT INTO admins (user_id, full_name, phone) VALUES (?, ?, ?)');
            $stmt->execute([$user_id, 'System Administrator', '+1-800-ADMIN-1']);
            echo '<p class="success">✅ Admin profile created successfully</p>';
        } catch (Throwable $e) {
            echo '<p class="error">❌ Failed to create profile: ' . htmlspecialchars($e->getMessage()) . '</p>';
        }
    }
}
echo '</div>';

// TEST 4: Password Verification
echo '<div class="mb-4 border-l-4 p-4 rounded info">';
echo '<h2 class="font-bold mb-2">🔐 Password Verification</h2>';

if ($admin_user) {
    $testPasswords = ['admin123', 'password', 'admin'];
    $passwordMatches = false;
    
    foreach ($testPasswords as $testPwd) {
        if (password_verify($testPwd, $admin_user['password_hash'])) {
            echo '<p class="success">✅ Password matches: <strong>' . htmlspecialchars($testPwd) . '</strong></p>';
            $passwordMatches = true;
            break;
        }
    }
    
    if (!$passwordMatches) {
        echo '<p class="warning">⚠️ Password does not match common defaults</p>';
        echo '<p class="text-sm mt-2">Current hash: ' . htmlspecialchars(substr($admin_user['password_hash'], 0, 30)) . '...</p>';
    }
} else {
    echo '<p class="error">❌ Cannot verify password - user not found</p>';
}
echo '</div>';

// TEST 5: Login Simulation
echo '<div class="mb-4 border-l-4 p-4 rounded info">';
echo '<h2 class="font-bold mb-2">🧪 Login Simulation</h2>';

if ($admin_user && password_verify('admin123', $admin_user['password_hash'])) {
    echo '<p class="success">✅ Login would succeed with admin@resq.ai / admin123</p>';
    
    // Check session start
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
    
    $_SESSION['admin_user_id'] = (int)$admin_user['id'];
    $_SESSION['admin_name'] = 'System Administrator';
    
    echo '<p class="success">✅ Session created successfully</p>';
    echo '<p class="text-sm mt-2">Session ID: ' . htmlspecialchars(session_id()) . '</p>';
} else {
    echo '<p class="error">❌ Login would fail</p>';
}
echo '</div>';

// TEST 6: Verify All Admin Pages Exist
echo '<div class="mb-4 border-l-4 p-4 rounded info">';
echo '<h2 class="font-bold mb-2">📁 Admin Portal Pages</h2>';

$pages = [
    'login.php', 'dashboard.php', 'donors.php', 'hospitals.php',
    'ambulances.php', 'blood-requests.php', 'emergency.php', 'reports.php',
    'activity.php', 'analytics.php', 'notifications.php', 'settings.php', 'logout.php'
];

$adminDir = __DIR__;
$missing = [];
foreach ($pages as $page) {
    if (!file_exists($adminDir . '/' . $page)) {
        $missing[] = $page;
    }
}

if (empty($missing)) {
    echo '<p class="success">✅ All 13 portal pages exist</p>';
} else {
    echo '<p class="error">❌ Missing pages: ' . implode(', ', $missing) . '</p>';
}
echo '</div>';

// SUMMARY
echo '<div class="mb-4 border-l-4 p-4 rounded success">';
echo '<h2 class="font-bold mb-3">✅ Diagnostic Summary</h2>';

$allGood = $admin_user && $admin_profile && password_verify('admin123', $admin_user['password_hash']);

if ($allGood) {
    echo '<p class="mb-3">Everything is configured correctly!</p>';
    echo '<div class="bg-slate-900 text-white p-4 rounded text-sm font-mono">';
    echo 'Email: admin@resq.ai<br>';
    echo 'Password: admin123<br>';
    echo 'Login URL: http://localhost/admin/login.php<br>';
    echo '</div>';
    echo '<p class="mt-4"><a href="/admin/login.php" class="text-blue-600 font-semibold hover:underline">→ Go to Login Page</a></p>';
} else {
    echo '<p class="warning">⚠️ Some issues were found and fixed above. Refresh this page to re-check.</p>';
}

echo '</div>';

echo '
  </div>
</body>
</html>';
?>
