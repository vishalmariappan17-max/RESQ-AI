<?php

declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function admin_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $configFile = __DIR__ . '/config.php';
    if (!is_file($configFile)) {
        throw new RuntimeException('Missing backend/config.php. Copy backend/config.example.php to backend/config.php and configure the database connection.');
    }

    $config = require $configFile;
    $pdo = new PDO(
        sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $config['db_host'], $config['db_name']),
        $config['db_user'],
        $config['db_password'],
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );

    return $pdo;
}

function admin_is_logged_in(): bool
{
    return !empty($_SESSION['admin_user_id']);
}

function admin_require_auth(): array
{
    $adminId = (int)($_SESSION['admin_user_id'] ?? 0);
    if ($adminId <= 0) {
        admin_redirect('/admin/login.php');
    }

    try {
        $pdo = admin_db();
        $stmt = $pdo->prepare('SELECT u.id, u.email, u.status, u.role, a.id as admin_id, a.full_name, a.phone FROM users u LEFT JOIN admins a ON a.user_id = u.id WHERE u.id = ? AND u.role = "ADMIN" LIMIT 1');
        $stmt->execute([$adminId]);
        $admin = $stmt->fetch();
    } catch (Throwable $error) {
        $_SESSION['admin_error'] = 'Database connection error.';
        admin_redirect('/admin/login.php');
    }

    if (!$admin || $admin['status'] !== 'ACTIVE') {
        session_destroy();
        admin_redirect('/admin/login.php');
    }

    $_SESSION['admin_user_id'] = (int)$admin['id'];
    $_SESSION['admin_name'] = $admin['full_name'] ?? explode('@', $admin['email'])[0];

    return $admin;
}

function admin_current_user(): ?array
{
    if (!admin_is_logged_in()) {
        return null;
    }

    try {
        $pdo = admin_db();
        $stmt = $pdo->prepare('SELECT u.id, u.email, u.status, u.role, a.id as admin_id, a.full_name FROM users u LEFT JOIN admins a ON a.user_id = u.id WHERE u.id = ? AND u.role = "ADMIN" LIMIT 1');
        $stmt->execute([(int)$_SESSION['admin_user_id']]);
        $user = $stmt->fetch();
    } catch (Throwable $error) {
        return null;
    }

    return $user && $user['status'] === 'ACTIVE' ? $user : null;
}

function admin_csrf_token(): string
{
    if (empty($_SESSION['admin_csrf_token'])) {
        $_SESSION['admin_csrf_token'] = bin2hex(random_bytes(32));
    }

    return $_SESSION['admin_csrf_token'];
}

function admin_verify_csrf(?string $token): void
{
    $expected = $_SESSION['admin_csrf_token'] ?? '';
    if ($token === null || !hash_equals($expected, (string)$token)) {
        throw new InvalidArgumentException('Invalid CSRF token. Please retry the action.');
    }
}

function admin_log(PDO $pdo, int $adminId, string $action, string $targetType, ?int $targetId, string $description): void
{
    $stmt = $pdo->prepare('INSERT INTO admin_logs (admin_id, action, target_type, target_id, description) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$adminId, $action, $targetType, $targetId, $description]);
}

function admin_base_path(): string
{
    $script = $_SERVER['SCRIPT_NAME'] ?? '/admin/login.php';
    $base = preg_replace('#/admin/.*$#', '', $script);
    if ($base === '' || $base === '/admin') {
        return '';
    }
    return rtrim($base, '/');
}

function admin_url(string $path): string
{
    $base = admin_base_path();
    $path = ltrim($path, '/');
    $prefix = $base === '' ? '' : $base;
    return $prefix . '/' . $path;
}

function admin_redirect(string $path): void
{
    $full = admin_url($path);
    header('Location: ' . $full);
    exit;
}

function admin_status_badge(string $status, ?string $context = null): string
{
    $status = strtoupper((string)$status);
    $palette = [
        'ACTIVE' => 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        'APPROVED' => 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        'VERIFIED' => 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        'AVAILABLE' => 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        'PENDING' => 'bg-amber-100 text-amber-700 border border-amber-200',
        'UNDER_REVIEW' => 'bg-amber-100 text-amber-700 border border-amber-200',
        'SEARCHING' => 'bg-blue-100 text-blue-700 border border-blue-200',
        'DONORS_CONTACTED' => 'bg-blue-100 text-blue-700 border border-blue-200',
        'PARTIALLY_FULFILLED' => 'bg-violet-100 text-violet-700 border border-violet-200',
        'RESOLVED' => 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        'REJECTED' => 'bg-red-100 text-red-700 border border-red-200',
        'SUSPENDED' => 'bg-orange-100 text-orange-700 border border-orange-200',
        'DEACTIVATED' => 'bg-slate-200 text-slate-700 border border-slate-300',
        'DISMISSED' => 'bg-slate-200 text-slate-700 border border-slate-300',
        'OFFLINE' => 'bg-slate-200 text-slate-700 border border-slate-300',
        'BUSY' => 'bg-yellow-100 text-yellow-700 border border-yellow-200',
        'ON_CALL' => 'bg-orange-100 text-orange-700 border border-orange-200',
        'CANCELLED' => 'bg-red-100 text-red-700 border border-red-200',
        'EXPIRED' => 'bg-slate-200 text-slate-700 border border-slate-300',
        'DECLINED' => 'bg-red-100 text-red-700 border border-red-200',
        'FULFILLED' => 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        'SENT' => 'bg-cyan-100 text-cyan-700 border border-cyan-200',
        'ACCEPTED' => 'bg-emerald-100 text-emerald-700 border border-emerald-200',
        'INACTIVE' => 'bg-slate-200 text-slate-700 border border-slate-300',
        'DEFAULT' => 'bg-slate-100 text-slate-700 border border-slate-200',
    ];

    $className = $palette[$status] ?? $palette['DEFAULT'];
    return '<span class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ' . $className . '">' . htmlspecialchars($status) . '</span>';
}

function admin_escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function admin_format_datetime(?string $value): string
{
    if (!$value) {
        return '—';
    }

    $date = new DateTimeImmutable($value);
    return $date->format('d M Y, H:i');
}

function admin_table_empty(string $message): string
{
    return '<div class="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">' . admin_escape($message) . '</div>';
}
