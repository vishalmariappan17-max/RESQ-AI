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
            $pdo->prepare('UPDATE hospitals SET verification_status = "APPROVED" WHERE user_id = ?')->execute([$id]);
            $pdo->prepare('UPDATE users SET status = "ACTIVE" WHERE id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'approve_hospital', 'hospital', $id, 'Approved hospital registration.');
            break;
        case 'reject':
            $pdo->prepare('UPDATE hospitals SET verification_status = "REJECTED" WHERE user_id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'reject_hospital', 'hospital', $id, 'Rejected hospital registration.');
            break;
        case 'suspend':
            $pdo->prepare('UPDATE hospitals SET verification_status = "SUSPENDED" WHERE user_id = ?')->execute([$id]);
            $pdo->prepare('UPDATE users SET status = "DISABLED" WHERE id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'suspend_hospital', 'hospital', $id, 'Suspended hospital account.');
            break;
        case 'reactivate':
            $pdo->prepare('UPDATE hospitals SET verification_status = "APPROVED" WHERE user_id = ?')->execute([$id]);
            $pdo->prepare('UPDATE users SET status = "ACTIVE" WHERE id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'reactivate_hospital', 'hospital', $id, 'Reactivated hospital account.');
            break;
        case 'deactivate':
            $pdo->prepare('UPDATE hospitals SET verification_status = "DEACTIVATED" WHERE user_id = ?')->execute([$id]);
            $pdo->prepare('UPDATE users SET status = "DISABLED" WHERE id = ?')->execute([$id]);
            admin_log($pdo, (int)$_SESSION['admin_user_id'], 'deactivate_hospital', 'hospital', $id, 'Deactivated hospital account.');
            break;
    }

    admin_redirect('/admin/hospitals.php');
}

$rows = $pdo->query('SELECT u.id, h.hospital_name, h.registration_number, u.email, h.phone, CONCAT(h.city, ", ", h.address) AS location, u.status AS account_status, h.verification_status, h.created_at FROM users u JOIN hospitals h ON h.user_id = u.id ORDER BY h.registration_number ASC')->fetchAll();

admin_layout_start('Hospital Management', 'building2');
?>
<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
  <div class="mb-4 flex items-center justify-between">
    <h3 class="text-lg font-bold text-slate-900">Hospital accounts</h3>
    <div class="text-sm text-slate-500"><?php echo count($rows); ?> records</div>
  </div>
  <?php if (!$rows): echo admin_table_empty('No hospitals registered yet.'); else: ?>
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-slate-200 text-left">
        <thead class="bg-slate-50">
          <tr>
            <th class="px-3 py-3">Hospital</th>
            <th class="px-3 py-3">Registration ID</th>
            <th class="px-3 py-3">Contact</th>
            <th class="px-3 py-3">Location</th>
            <th class="px-3 py-3">Account</th>
            <th class="px-3 py-3">Verification</th>
            <th class="px-3 py-3">Created</th>
            <th class="px-3 py-3">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 bg-white">
          <?php foreach ($rows as $row): ?>
            <tr class="hover:bg-slate-50">
              <td class="px-3 py-3">
                <div class="font-semibold text-slate-900"><?php echo admin_escape($row['hospital_name']); ?></div>
                <div class="text-xs text-slate-500"><?php echo admin_escape($row['email']); ?></div>
              </td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['registration_number']); ?></td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['phone']); ?></td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['location']); ?></td>
              <td class="px-3 py-3"><?php echo admin_status_badge($row['account_status'] ?: 'ACTIVE'); ?></td>
              <td class="px-3 py-3"><?php echo admin_status_badge($row['verification_status'] ?: 'PENDING'); ?></td>
              <td class="px-3 py-3 text-sm text-slate-500"><?php echo admin_escape(admin_format_datetime($row['created_at'])); ?></td>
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
                    <input type="hidden" name="action" value="reject">
                    <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                    <button type="submit" class="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700">Reject</button>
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
