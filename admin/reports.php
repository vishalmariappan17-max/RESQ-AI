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
    $notes = trim((string)($_POST['notes'] ?? ''));
    $allowed = ['PENDING','UNDER_REVIEW','INVESTIGATING','RESOLVED','DISMISSED'];
    if (!in_array($status, $allowed, true)) {
        $_SESSION['admin_flash'] = 'Invalid report status.';
        admin_redirect('/admin/reports.php');
    }

    $pdo->prepare('UPDATE reports SET status = ?, resolution_notes = ?, updated_at = NOW(), resolved_by_admin_id = ? WHERE id = ?')->execute([$status, $notes !== '' ? $notes : null, (int)$_SESSION['admin_user_id'], $id]);
    admin_log($pdo, (int)$_SESSION['admin_user_id'], 'update_report', 'report', $id, 'Updated report status to ' . $status . '.');
    admin_redirect('/admin/reports.php');
}

$rows = $pdo->query('SELECT r.id, r.reported_entity_type, r.reported_entity_id, r.reason, r.status, r.description, r.created_at, u.email AS reporter FROM reports r LEFT JOIN users u ON u.id = r.reporter_user_id ORDER BY r.created_at DESC')->fetchAll();

admin_layout_start('Reports', 'file-warning');
?>
<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
  <div class="mb-4 flex items-center justify-between">
    <h3 class="text-lg font-bold text-slate-900">Incident and report review</h3>
    <div class="text-sm text-slate-500"><?php echo count($rows); ?> reports</div>
  </div>
  <?php if (!$rows): echo admin_table_empty('No reports submitted yet.'); else: ?>
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-slate-200 text-left">
        <thead class="bg-slate-50">
          <tr>
            <th class="px-3 py-3">Report</th>
            <th class="px-3 py-3">Entity</th>
            <th class="px-3 py-3">Reason</th>
            <th class="px-3 py-3">Status</th>
            <th class="px-3 py-3">Submitted</th>
            <th class="px-3 py-3">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 bg-white">
          <?php foreach ($rows as $row): ?>
            <tr class="hover:bg-slate-50 align-top">
              <td class="px-3 py-3">
                <div class="font-semibold text-slate-900">#<?php echo admin_escape((string)$row['id']); ?></div>
                <div class="text-xs text-slate-500"><?php echo admin_escape($row['reporter'] ?? 'Anonymous'); ?></div>
              </td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['reported_entity_type']); ?><br/><span class="text-slate-500">#<?php echo admin_escape((string)$row['reported_entity_id']); ?></span></td>
              <td class="px-3 py-3 text-sm"><?php echo admin_escape($row['reason']); ?><br/><span class="text-slate-500"><?php echo admin_escape(mb_strimwidth($row['description'], 0, 80, '...')); ?></span></td>
              <td class="px-3 py-3"><?php echo admin_status_badge($row['status'] ?: 'PENDING'); ?></td>
              <td class="px-3 py-3 text-sm text-slate-500"><?php echo admin_escape(admin_format_datetime($row['created_at'])); ?></td>
              <td class="px-3 py-3">
                <form method="POST" class="space-y-2">
                  <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                  <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                  <select name="status" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700">
                    <option value="PENDING">PENDING</option>
                    <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                    <option value="INVESTIGATING">INVESTIGATING</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="DISMISSED">DISMISSED</option>
                  </select>
                  <textarea name="notes" rows="2" class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-700" placeholder="Add notes"></textarea>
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
