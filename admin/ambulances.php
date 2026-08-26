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

    switch ($action) {
        case 'approve':
            $pdo->prepare('UPDATE ambulance_drivers SET verification_status = "VERIFIED" WHERE user_id = ?')->execute([$id]);
            $pdo->prepare('UPDATE users SET status = "ACTIVE" WHERE id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'approve_driver', 'ambulance_driver', $id, 'Approved ambulance driver account.');
            break;
        case 'suspend':
            $pdo->prepare('UPDATE ambulance_drivers SET availability = "OFFLINE", verification_status = "SUSPENDED" WHERE user_id = ?')->execute([$id]);
            $pdo->prepare('UPDATE users SET status = "DISABLED" WHERE id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'suspend_driver', 'ambulance_driver', $id, 'Suspended ambulance driver.');
            break;
        case 'reactivate':
            $pdo->prepare('UPDATE ambulance_drivers SET availability = "AVAILABLE", verification_status = "VERIFIED" WHERE user_id = ?')->execute([$id]);
            $pdo->prepare('UPDATE users SET status = "ACTIVE" WHERE id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'reactivate_driver', 'ambulance_driver', $id, 'Reactivated ambulance driver.');
            break;
        case 'deactivate':
            $pdo->prepare('UPDATE ambulance_drivers SET availability = "OFFLINE", verification_status = "DEACTIVATED" WHERE user_id = ?')->execute([$id]);
            $pdo->prepare('UPDATE users SET status = "DISABLED" WHERE id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'deactivate_driver', 'ambulance_driver', $id, 'Deactivated ambulance driver.');
            break;
    }

    admin_redirect('/admin/ambulances.php');
}

$rows = $pdo->query('SELECT u.id, a.driver_name, a.ambulance_number, a.phone, a.city, a.availability, a.verification_status, u.status AS account_status, a.organization, a.ambulance_type, a.location_sharing, u.created_at FROM users u JOIN ambulance_drivers a ON a.user_id = u.id ORDER BY a.driver_name ASC')->fetchAll();

admin_layout_start('Ambulance Management', 'ambulance');
?>
<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
  <div class="mb-4 flex items-center justify-between">
    <h3 class="text-lg font-bold text-slate-900">Ambulance fleet</h3>
    <div class="text-sm text-slate-500"><?php echo count($rows); ?> records</div>
  </div>
  <?php if (!$rows): echo admin_table_empty('No ambulances are registered yet.'); else: ?>
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-slate-200 text-left">
        <thead class="bg-slate-50">
          <tr>
            <th class="px-3 py-3">Driver</th>
            <th class="px-3 py-3">Vehicle ID</th>
            <th class="px-3 py-3">Contact</th>
            <th class="px-3 py-3">Location</th>
            <th class="px-3 py-3">Availability</th>
            <th class="px-3 py-3">Status</th>
            <th class="px-3 py-3">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 bg-white">
          <?php foreach ($rows as $row): ?>
            <tr class="hover:bg-slate-50">
              <td class="px-3 py-3">
                <div class="font-semibold text-slate-900"><?php echo admin_escape($row['driver_name']); ?></div>
                <div class="text-xs text-slate-500"><?php echo admin_escape($row['organization']); ?></div>
              </td>
              <td class="px-3 py-3">
                <div class="font-medium text-slate-800"><?php echo admin_escape($row['ambulance_number']); ?></div>
                <div class="text-xs text-slate-500"><?php echo admin_escape($row['ambulance_type']); ?></div>
              </td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['phone']); ?></td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['city']); ?></td>
              <td class="px-3 py-3"><?php echo admin_status_badge($row['availability'] ?: 'OFFLINE'); ?></td>
              <td class="px-3 py-3"><?php echo admin_status_badge($row['verification_status'] ?: 'PENDING'); ?></td>
              <td class="px-3 py-3">
                <div class="flex flex-wrap gap-2">
                  <form method="POST" class="inline-block">
                    <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                    <input type="hidden" name="action" value="approve">
                    <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                    <button type="submit" class="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">Approve</button>
                  </form>
                  <form method="POST" class="inline-block">
                    <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                    <input type="hidden" name="action" value="reactivate">
                    <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                    <button type="submit" class="rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700">Reactivate</button>
                  </form>
                  <form method="POST" class="inline-block">
                    <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                    <input type="hidden" name="action" value="suspend">
                    <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                    <button type="submit" class="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">Suspend</button>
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
<?php admin_layout_end(); ?>
