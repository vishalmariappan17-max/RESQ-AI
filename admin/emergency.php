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
    $allowed = ['PENDING','ASSIGNED','RESOLVED','CANCELLED'];
    if (in_array($status, $allowed, true)) {
        $pdo->prepare('UPDATE emergency_requests SET status = ?, updated_at = NOW() WHERE id = ?')->execute([$status, $id]);
        admin_log($pdo, (int)$_SESSION['admin_user_id'], 'update_emergency_request', 'emergency_request', $id, 'Updated emergency request status to ' . $status . '.');
    }
    admin_redirect('/admin/emergency.php');
}

$rows = $pdo->query('SELECT er.id, er.title, er.emergency_type, er.severity, er.status, er.created_at, u.email FROM emergency_requests er LEFT JOIN users u ON u.id = er.requester_user_id ORDER BY er.created_at DESC')->fetchAll();

admin_layout_start('Emergency Requests', 'alert-triangle');
?>
<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
  <div class="mb-4 flex items-center justify-between">
    <h3 class="text-lg font-bold text-slate-900">Emergency request monitor</h3>
    <div class="text-sm text-slate-500"><?php echo count($rows); ?> active records</div>
  </div>
  <?php if (!$rows): echo admin_table_empty('No emergency requests have been logged.'); else: ?>
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-slate-200 text-left">
        <thead class="bg-slate-50">
          <tr>
            <th class="px-3 py-3">Title</th>
            <th class="px-3 py-3">Type</th>
            <th class="px-3 py-3">Severity</th>
            <th class="px-3 py-3">Status</th>
            <th class="px-3 py-3">Created</th>
            <th class="px-3 py-3">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 bg-white">
          <?php foreach ($rows as $row): ?>
            <tr class="hover:bg-slate-50">
              <td class="px-3 py-3">
                <div class="font-semibold text-slate-900"><?php echo admin_escape($row['title']); ?></div>
                <div class="text-xs text-slate-500"><?php echo admin_escape($row['email'] ?? 'Anonymous'); ?></div>
              </td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['emergency_type']); ?></td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['severity']); ?></td>
              <td class="px-3 py-3"><?php echo admin_status_badge($row['status'] ?: 'PENDING'); ?></td>
              <td class="px-3 py-3 text-sm text-slate-500"><?php echo admin_escape(admin_format_datetime($row['created_at'])); ?></td>
              <td class="px-3 py-3">
                <form method="POST" class="flex flex-wrap gap-2">
                  <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                  <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                  <select name="status" class="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700">
                    <option value="PENDING">PENDING</option>
                    <option value="ASSIGNED">ASSIGNED</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CANCELLED">CANCELLED</option>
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
