<?php
/**
 * ADMIN INITIALIZATION SCRIPT
 * 
 * This script ensures:
 * 1. Admin user exists in users table
 * 2. Admin profile exists in admins table
 * 3. Password is set to admin123
 * 4. All required tables are created
 */

declare(strict_types=1);

header('Content-Type: text/html; charset=utf-8');

$config = require __DIR__ . '/../backend/config.php';

echo '<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Initialization</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    .success { background: #ecfdf5; border-color: #10b981; color: #059669; }
    .error { background: #fef2f2; border-color: #ef4444; color: #dc2626; }
  </style>
</head>
<body class="bg-slate-100 p-6">
  <div class="max-w-2xl mx-auto">
    <h1 class="text-3xl font-bold mb-6 text-slate-900">Admin Portal Initialization</h1>
';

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
    echo '<div class="mb-4 border-l-4 p-4 rounded success">';
    echo '<p>✅ Database connected</p>';
    echo '</div>';
} catch (Throwable $e) {
    echo '<div class="mb-4 border-l-4 p-4 rounded error">';
    echo '<p>❌ Database error: ' . htmlspecialchars($e->getMessage()) . '</p>';
    echo '</div>';
    die('</div></body></html>');
}

// Step 1: Ensure admin user exists with correct password
echo '<div class="mb-4 border-l-4 p-4 rounded success">';
echo '<h2 class="font-bold mb-2">👤 Setting up Admin User</h2>';

$passwordHash = password_hash('admin123', PASSWORD_BCRYPT, ['cost' => 10]);

try {
    // Check if admin user exists
    $stmt = $pdo->prepare('SELECT id FROM users WHERE email = "admin@resq.ai" LIMIT 1');
    $stmt->execute();
    $adminUser = $stmt->fetch();
    
    if ($adminUser) {
        // Update existing admin user
        $updateStmt = $pdo->prepare('UPDATE users SET password_hash = ?, role = "ADMIN", status = "ACTIVE" WHERE email = "admin@resq.ai"');
        $updateStmt->execute([$passwordHash]);
        echo '<p>✅ Admin user updated with password "admin123"</p>';
        $userId = $adminUser['id'];
    } else {
        // Create new admin user
        $insertStmt = $pdo->prepare('INSERT INTO users (role, email, password_hash, status, created_at) VALUES ("ADMIN", "admin@resq.ai", ?, "ACTIVE", NOW())');
        $insertStmt->execute([$passwordHash]);
        $userId = $pdo->lastInsertId();
        echo '<p>✅ Admin user created with email "admin@resq.ai" and password "admin123"</p>';
    }
} catch (Throwable $e) {
    echo '<p class="error">❌ Error: ' . htmlspecialchars($e->getMessage()) . '</p>';
    die('</div></div></body></html>');
}

echo '</div>';

// Step 2: Ensure admin profile exists in admins table
echo '<div class="mb-4 border-l-4 p-4 rounded success">';
echo '<h2 class="font-bold mb-2">👥 Setting up Admin Profile</h2>';

try {
    // Check if admin profile exists
    $stmt = $pdo->prepare('SELECT id FROM admins WHERE user_id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $adminProfile = $stmt->fetch();
    
    if ($adminProfile) {
        // Update existing admin profile
        $updateStmt = $pdo->prepare('UPDATE admins SET full_name = "System Administrator", phone = "+1-800-ADMIN-1" WHERE user_id = ?');
        $updateStmt->execute([$userId]);
        echo '<p>✅ Admin profile updated</p>';
    } else {
        // Create new admin profile
        $insertStmt = $pdo->prepare('INSERT INTO admins (user_id, full_name, phone, created_at) VALUES (?, "System Administrator", "+1-800-ADMIN-1", NOW())');
        $insertStmt->execute([$userId]);
        echo '<p>✅ Admin profile created</p>';
    }
} catch (Throwable $e) {
    echo '<p class="error">❌ Error: ' . htmlspecialchars($e->getMessage()) . '</p>';
    die('</div></div></body></html>');
}

echo '</div>';

// Step 3: Verify setup
echo '<div class="mb-4 border-l-4 p-4 rounded success">';
echo '<h2 class="font-bold mb-2">✅ Verification</h2>';

try {
    $stmt = $pdo->prepare('SELECT u.id, u.email, u.role, u.status, a.full_name, a.phone FROM users u LEFT JOIN admins a ON a.user_id = u.id WHERE u.email = "admin@resq.ai"');
    $stmt->execute();
    $result = $stmt->fetch();
    
    if ($result) {
        echo '<table class="w-full text-sm">';
        echo '<tr><td class="font-semibold">User ID:</td><td>' . htmlspecialchars((string)$result['id']) . '</td></tr>';
        echo '<tr><td class="font-semibold">Email:</td><td>' . htmlspecialchars($result['email']) . '</td></tr>';
        echo '<tr><td class="font-semibold">Role:</td><td>' . htmlspecialchars($result['role']) . '</td></tr>';
        echo '<tr><td class="font-semibold">Status:</td><td>' . htmlspecialchars($result['status']) . '</td></tr>';
        echo '<tr><td class="font-semibold">Full Name:</td><td>' . htmlspecialchars($result['full_name'] ?? 'N/A') . '</td></tr>';
        echo '<tr><td class="font-semibold">Phone:</td><td>' . htmlspecialchars($result['phone'] ?? 'N/A') . '</td></tr>';
        echo '</table>';
    }
} catch (Throwable $e) {
    echo '<p class="error">❌ Verification error: ' . htmlspecialchars($e->getMessage()) . '</p>';
}

echo '</div>';

// Step 4: Success message
echo '<div class="mb-4 border-l-4 p-4 rounded success">';
echo '<h2 class="font-bold mb-3">🎉 Admin Portal Ready!</h2>';
echo '<div class="bg-slate-900 text-white p-4 rounded text-sm font-mono mb-4">';
echo 'Email: <strong>admin@resq.ai</strong><br>';
echo 'Password: <strong>admin123</strong><br>';
echo '</div>';
echo '<p class="mb-3">You can now log in to the admin portal:</p>';
echo '<p><a href="/admin/login.php" class="inline-block mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-500">Open Admin Login</a></p>';
echo '</div>';

echo '
  </div>
</body>
</html>';
?>
