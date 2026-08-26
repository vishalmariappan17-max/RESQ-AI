<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/admin_common.php';

if (admin_is_logged_in()) {
    admin_redirect('/admin/dashboard.php');
}

$error = $_SESSION['admin_error'] ?? null;
unset($_SESSION['admin_error']);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        $email = strtolower(trim((string)($_POST['email'] ?? '')));
        $password = (string)($_POST['password'] ?? '');

        if ($email === '' || $password === '') {
            throw new InvalidArgumentException('Email and password are required.');
        }

        $pdo = admin_db();
        $stmt = $pdo->prepare('SELECT u.*, a.full_name FROM users u LEFT JOIN admins a ON a.user_id = u.id WHERE u.email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, (string)$user['password_hash'])) {
            throw new InvalidArgumentException('Invalid email or password.');
        }

        if ($user['role'] !== 'ADMIN') {
            throw new InvalidArgumentException('This account does not have administrator access.');
        }

        if ($user['status'] !== 'ACTIVE') {
            throw new InvalidArgumentException('This administrator account is not active.');
        }

        $_SESSION['admin_user_id'] = (int)$user['id'];
        $_SESSION['admin_name'] = $user['full_name'] ?? explode('@', $user['email'])[0];
        $_SESSION['admin_csrf_token'] = bin2hex(random_bytes(32));

        // Ensure admin profile exists in admins table
        $fullName = $user['full_name'] ?? ucfirst((string)explode('@', $user['email'])[0]);
        try {
            $checkAdmin = $pdo->prepare('SELECT id FROM admins WHERE user_id = ? LIMIT 1');
            $checkAdmin->execute([(int)$user['id']]);
            $adminProfile = $checkAdmin->fetch();
            
            if (!$adminProfile) {
                // Create admin profile if it doesn't exist
                $insertAdmin = $pdo->prepare('INSERT INTO admins (user_id, full_name, phone) VALUES (?, ?, NULL)');
                $insertAdmin->execute([(int)$user['id'], $fullName]);
            } else if (!$user['full_name']) {
                // Update full name if empty
                $updateAdmin = $pdo->prepare('UPDATE admins SET full_name = ? WHERE user_id = ?');
                $updateAdmin->execute([$fullName, (int)$user['id']]);
            }
        } catch (Throwable $e) {
            // Log error but don't block login
            error_log('Admin profile creation error: ' . $e->getMessage());
        }

        $pdo->prepare('UPDATE users SET last_login_at = NOW() WHERE id = ?')->execute([$user['id']]);
        admin_log($pdo, (int)$user['id'], 'login', 'admin', (int)$user['id'], 'Administrator login successful.');

        admin_redirect('/admin/dashboard.php');
    } catch (Throwable $e) {
        $error = $e->getMessage();
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Login | RESQ AI</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-950 min-h-screen flex items-center justify-center p-6">
  <div class="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
    <div class="mb-8 text-center">
      <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-3xl">❤</div>
      <div class="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">RESQ AI</div>
      <h1 class="mt-3 text-3xl font-bold text-slate-900">Admin Access</h1>
      <p class="mt-2 text-sm text-slate-600">Secure control center for donors, hospitals, drivers and incident oversight.</p>
    </div>

    <?php if ($error): ?>
      <div class="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><?php echo admin_escape($error); ?></div>
    <?php endif; ?>

    <form method="POST" class="space-y-5" novalidate>
      <div>
        <label for="email" class="mb-2 block text-sm font-medium text-slate-700">Admin email</label>
        <input id="email" name="email" type="email" required class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="admin@resq.ai">
      </div>
      <div>
        <label for="password" class="mb-2 block text-sm font-medium text-slate-700">Password</label>
        <input id="password" name="password" type="password" required class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="Your secure password">
      </div>
      <button type="submit" class="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/10 transition hover:bg-blue-500">Sign in</button>
    </form>

    <div class="mt-6 text-center text-xs text-slate-500">
      Protected by PHP sessions and password hashing.
    </div>
  </div>
</body>
</html>
