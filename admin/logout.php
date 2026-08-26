<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/admin_common.php';

try {
    $adminId = (int)($_SESSION['admin_user_id'] ?? 0);
    if ($adminId > 0) {
        $pdo = admin_db();
        admin_log($pdo, $adminId, 'logout', 'admin', $adminId, 'Administrator logout successful.');
    }
} catch (Throwable $error) {
    // ignore logging failures during logout
}

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
}
session_destroy();

admin_redirect('/admin/login.php');
