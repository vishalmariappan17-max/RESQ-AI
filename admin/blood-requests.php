<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/admin_common.php';
require_once __DIR__ . '/../backend/admin_layout.php';

admin_require_auth();
$pdo = admin_db();

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !empty($_POST['action'])) {
    admin_verify_csrf($_POST['csrf'] ?? null);
    $id = (int)($_POST['id'] ?? 0);
    $status = $_POST['status'] ?? '';
    $allowed = ['PENDING','SEARCHING','DONORS_CONTACTED','PARTIALLY_FULFILLED','FULFILLED','CANCELLED','EXPIRED'];
    if (!in_array($status, $allowed, true)) {
        $_SESSION['admin_flash'] = 'Invalid status.';
        admin_redirect('/admin/blood-requests.php');
    }
    $pdo->prepare('UPDATE blood_requests SET status = ?, status_updated_at = NOW() WHERE id = ?')->execute([$status, $id]);
    admin_log($pdo, (int)$_SESSION['admin_user_id'], 'update_blood_request', 'blood_request', $id, 'Updated blood request status to ' . $status . '.');
    admin_redirect('/admin/blood-requests.php');
}

$rows = $pdo->query('SELECT br.id, br.blood_group, br.units_required, br.urgency, br.status, br.required_by, br.created_at, h.hospital_name, u.email FROM blood_requests br JOIN hospitals h ON h.user_id = br.hospital_user_id JOIN users u ON u.id = br.hospital_user_id ORDER BY br.created_at DESC')->fetchAll();

admin_layout_start('Blood Requests', 'droplets');
?>
<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
  <div class="mb-4 flex items-center justify-between">
    <h3 class="text-lg font-bold text-slate-900">Blood request management</h3>
    <div class="text-sm text-slate-500"><?php echo count($rows); ?> requests</div>
  </div>
  <?php if (!$rows): echo admin_table_empty('No blood requests found.'); else: ?>
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-slate-200 text-left">
        <thead class="bg-slate-50">
          <tr>
            <th class="px-3 py-3">Request</th>
            <th class="px-3 py-3">Hospital</th>
            <th class="px-3 py-3">Urgency</th>
            <th class="px-3 py-3">Units</th>
            <th class="px-3 py-3">Status</th>
            <th class="px-3 py-3">Required by</th>
            <th class="px-3 py-3">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 bg-white">
          <?php foreach ($rows as $row): ?>
            <tr class="hover:bg-slate-50">
              <td class="px-3 py-3">
                <div class="font-semibold text-slate-900"><?php echo admin_escape($row['blood_group']); ?></div>
                <div class="text-xs text-slate-500">#<?php echo admin_escape((string)$row['id']); ?></div>
              </td>
              <td class="px-3 py-3 text-sm">
                <div class="font-medium text-slate-800"><?php echo admin_escape($row['hospital_name']); ?></div>
                <div class="text-xs text-slate-500"><?php echo admin_escape($row['email']); ?></div>
              </td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['urgency']); ?></td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape((string)$row['units_required']); ?></td>
              <td class="px-3 py-3"><?php echo admin_status_badge($row['status'] ?: 'PENDING'); ?></td>
              <td class="px-3 py-3 text-sm text-slate-500"><?php echo admin_escape(admin_format_datetime($row['required_by'])); ?></td>
              <td class="px-3 py-3">
                <form method="POST" class="flex flex-wrap gap-2">
                  <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                  <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                  <select name="status" class="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700">
                    <option value="PENDING">PENDING</option>
                    <option value="SEARCHING">SEARCHING</option>
                    <option value="DONORS_CONTACTED">DONORS_CONTACTED</option>
                    <option value="PARTIALLY_FULFILLED">PARTIALLY_FULFILLED</option>
                    <option value="FULFILLED">FULFILLED</option>
                    <option value="CANCELLED">CANCELLED</option>
                    <option value="EXPIRED">EXPIRED</option>
                  </select>
                  <button type="submit" name="action" value="update" class="rounded-lg bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white">Update</button>
                </form>
              </td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  <?php endif; ?>
</div>
<?php admin_layout_end(); ?>
