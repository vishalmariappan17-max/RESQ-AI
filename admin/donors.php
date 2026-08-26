<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/admin_common.php';
require_once __DIR__ . '/../backend/admin_layout.php';

admin_require_auth();
$pdo = admin_db();

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !empty($_POST['action'])) {
    admin_verify_csrf($_POST['csrf'] ?? null);
    $id = (int)($_POST['id'] ?? 0);
    $action = $_POST['action'];
    $donor = $pdo->prepare('SELECT user_id, profile_status FROM donors WHERE user_id = ? LIMIT 1');
    $donor->execute([$id]);
    $current = $donor->fetch();

    if (!$current) {
        $_SESSION['admin_flash'] = 'Donor not found.';
        admin_redirect('/admin/donors.php');
    }

    switch ($action) {
        case 'activate':
            $pdo->prepare('UPDATE users SET status = "ACTIVE" WHERE id = ?')->execute([$id]);
            $pdo->prepare('UPDATE donors SET profile_status = "ACTIVE" WHERE user_id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'activate_donor', 'donor', $id, 'Activated donor account.');
            break;
        case 'deactivate':
            $pdo->prepare('UPDATE users SET status = "DISABLED" WHERE id = ?')->execute([$id]);
            $pdo->prepare('UPDATE donors SET profile_status = "SUSPENDED" WHERE user_id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'deactivate_donor', 'donor', $id, 'Deactivated donor account.');
            break;
        case 'suspend':
            $pdo->prepare('UPDATE donors SET profile_status = "SUSPENDED" WHERE user_id = ?')->execute([$id]);
            $pdo->prepare('UPDATE users SET status = "DISABLED" WHERE id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'suspend_donor', 'donor', $id, 'Suspended donor account for review.');
            break;
        case 'delete':
            $pdo->prepare('DELETE FROM users WHERE id = ? AND role = "DONOR"')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'delete_donor', 'donor', $id, 'Deleted donor account.');
            break;
    }

    admin_redirect('/admin/donors.php');
}

$viewId = isset($_GET['view']) ? (int)$_GET['view'] : 0;
$selected = null;
if ($viewId > 0) {
    $selected = $pdo->prepare('SELECT u.id, u.email, u.status AS account_status, u.created_at, d.full_name, d.blood_group, d.age, d.city, d.locality, d.phone, d.available, d.profile_status, d.emergency_notifications, d.location_sharing FROM users u JOIN donors d ON d.user_id = u.id WHERE u.id = ? LIMIT 1');
    $selected->execute([$viewId]);
    $selected = $selected->fetch();
}

$rows = $pdo->query('SELECT u.id, d.full_name, d.blood_group, CONCAT(d.city, ", ", d.locality) AS location, d.available, d.profile_status, u.status AS account_status, u.created_at FROM users u JOIN donors d ON d.user_id = u.id ORDER BY u.created_at DESC')->fetchAll();

admin_layout_start('Donor Management', 'users');
?>
<div class="space-y-6">
  <?php if ($selected): ?>
    <div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs uppercase tracking-[0.2em] text-slate-500">Donor profile</div>
          <h3 class="mt-1 text-xl font-bold text-slate-900"><?php echo admin_escape($selected['full_name']); ?></h3>
        </div>
        <span class="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700"><?php echo admin_escape($selected['blood_group']); ?></span>
      </div>
      <div class="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-700">
        <div><span class="text-slate-500">Email:</span> <?php echo admin_escape($selected['email']); ?></div>
        <div><span class="text-slate-500">Phone:</span> <?php echo admin_escape($selected['phone']); ?></div>
        <div><span class="text-slate-500">Location:</span> <?php echo admin_escape($selected['city'] . ', ' . $selected['locality']); ?></div>
        <div><span class="text-slate-500">Availability:</span> <?php echo admin_escape($selected['available'] ? 'Available' : 'Unavailable'); ?></div>
        <div><span class="text-slate-500">Profile Status:</span> <?php echo admin_status_badge($selected['profile_status'] ?: 'ACTIVE'); ?></div>
        <div><span class="text-slate-500">Account Status:</span> <?php echo admin_status_badge($selected['account_status'] ?: 'ACTIVE'); ?></div>
      </div>
    </div>
  <?php endif; ?>

  <div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
    <div class="mb-4 flex items-center justify-between">
      <h3 class="text-lg font-bold text-slate-900">Donor directory</h3>
      <div class="text-sm text-slate-500"><?php echo count($rows); ?> records</div>
    </div>
    <?php if (!$rows): echo admin_table_empty('No donors found.'); else: ?>
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200 text-left">
          <thead class="bg-slate-50">
            <tr>
              <th class="px-3 py-3">ID</th>
              <th class="px-3 py-3">Name</th>
              <th class="px-3 py-3">Blood</th>
              <th class="px-3 py-3">Location</th>
              <th class="px-3 py-3">Availability</th>
              <th class="px-3 py-3">Status</th>
              <th class="px-3 py-3">Registered</th>
              <th class="px-3 py-3">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 bg-white">
            <?php foreach ($rows as $row): ?>
              <tr class="hover:bg-slate-50">
                <td class="px-3 py-3 text-sm font-medium text-slate-700"><?php echo admin_escape((string)$row['id']); ?></td>
                <td class="px-3 py-3 text-sm font-semibold text-slate-900"><?php echo admin_escape($row['full_name']); ?></td>
                <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['blood_group']); ?></td>
                <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['location']); ?></td>
                <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['available'] ? 'Available' : 'Unavailable'); ?></td>
                <td class="px-3 py-3"><?php echo admin_status_badge($row['profile_status'] ?: 'ACTIVE'); ?></td>
                <td class="px-3 py-3 text-sm text-slate-500"><?php echo admin_escape(admin_format_datetime($row['created_at'])); ?></td>
                <td class="px-3 py-3">
                  <div class="flex flex-wrap gap-2">
                    <a href="<?php echo admin_url('/admin/donors.php'); ?>?view=<?php echo (int)$row['id']; ?>" class="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700">View</a>
                    <form method="POST" class="inline-block">
                      <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                      <input type="hidden" name="action" value="activate">
                      <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                      <button type="submit" class="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">Activate</button>
                    </form>
                    <form method="POST" class="inline-block">
                      <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                      <input type="hidden" name="action" value="suspend">
                      <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                      <button type="submit" class="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">Suspend</button>
                    </form>
                    <form method="POST" class="inline-block">
                      <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                      <input type="hidden" name="action" value="deactivate">
                      <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                      <button type="submit" class="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700">Deactivate</button>
                    </form>
                  </div>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    <?php endif; ?>
  </div>
</div>
<?php admin_layout_end(); ?>
