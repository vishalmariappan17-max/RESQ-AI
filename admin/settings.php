<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/admin_common.php';
require_once __DIR__ . '/../backend/admin_layout.php';

admin_require_auth();
$pdo = admin_db();

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !empty($_POST['action'])) {
    admin_verify_csrf($_POST['csrf'] ?? null);
    $name = trim((string)($_POST['full_name'] ?? ''));
    $phone = trim((string)($_POST['phone'] ?? ''));
    $password = (string)($_POST['password'] ?? '');

    $adminId = (int)$_SESSION['admin_user_id'];
    if ($name !== '') {
        $pdo->prepare('UPDATE admins SET full_name = ?, phone = ? WHERE user_id = ?')->execute([$name, $phone !== '' ? $phone : null, $adminId]);
    }

    if ($password !== '' && strlen($password) >= 10) {
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ? AND role = "ADMIN"')->execute([$hash, $adminId]);
        admin_log($pdo, $adminId, 'update_password', 'admin', $adminId, 'Updated admin password.');
    }

    admin_log($pdo, $adminId, 'update_admin_profile', 'admin', $adminId, 'Updated administrator profile details.');
    admin_redirect('/admin/settings.php');
}

$admin = admin_current_user();
$profile = $pdo->prepare('SELECT full_name, phone FROM admins WHERE user_id = ? LIMIT 1');
$profile->execute([(int)$_SESSION['admin_user_id']]);
$profile = $profile->fetch();

admin_layout_start('Settings', 'settings');
?>
<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
  <h3 class="text-lg font-bold text-slate-900">Administrator settings</h3>
  <div class="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
    <form method="POST" class="space-y-4">
      <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700">Full name</label>
        <input name="full_name" value="<?php echo admin_escape($profile['full_name'] ?? $admin['full_name'] ?? ''); ?>" class="w-full rounded-xl border border-slate-300 px-3 py-2.5">
      </div>
      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700">Phone</label>
        <input name="phone" value="<?php echo admin_escape($profile['phone'] ?? ''); ?>" class="w-full rounded-xl border border-slate-300 px-3 py-2.5">
      </div>
      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700">New password</label>
        <input name="password" type="password" minlength="10" class="w-full rounded-xl border border-slate-300 px-3 py-2.5" placeholder="Leave empty to keep current password">
      </div>
      <button type="submit" name="action" value="save" class="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Save settings</button>
    </form>
    <div class="rounded-2xl bg-slate-50 p-4 border border-slate-200">
      <h4 class="text-sm font-bold uppercase tracking-[0.15em] text-slate-500">Security notes</h4>
      <ul class="mt-4 space-y-3 text-sm text-slate-700">
        <li>• Passwords are stored with <strong>password_hash()</strong>.</li>
        <li>• Every sensitive action requires CSRF validation.</li>
        <li>• Admin actions are logged in the activity feed.</li>
        <li>• Access is limited to authenticated administrators only.</li>
      </ul>
    </div>
  </div>
</div>
<?php admin_layout_end(); ?>
