<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/admin_common.php';
require_once __DIR__ . '/../backend/admin_layout.php';

admin_require_auth();
$pdo = admin_db();

$rows = $pdo->query('SELECT al.id, al.action, al.target_type, al.target_id, al.description, al.timestamp, u.email FROM admin_logs al JOIN users u ON u.id = al.admin_id ORDER BY al.timestamp DESC LIMIT 200')->fetchAll();

admin_layout_start('Activity Log', 'activity');
?>
<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
  <div class="mb-4 flex items-center justify-between">
    <h3 class="text-lg font-bold text-slate-900">Administrative actions</h3>
    <div class="text-sm text-slate-500"><?php echo count($rows); ?> log entries</div>
  </div>
  <?php if (!$rows): echo admin_table_empty('No administrative activity recorded yet.'); else: ?>
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-slate-200 text-left">
        <thead class="bg-slate-50">
          <tr>
            <th class="px-3 py-3">Admin</th>
            <th class="px-3 py-3">Action</th>
            <th class="px-3 py-3">Target</th>
            <th class="px-3 py-3">Description</th>
            <th class="px-3 py-3">Timestamp</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 bg-white">
          <?php foreach ($rows as $row): ?>
            <tr class="hover:bg-slate-50 text-sm">
              <td class="px-3 py-3 text-slate-700"><?php echo admin_escape($row['email']); ?></td>
              <td class="px-3 py-3"><span class="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700"><?php echo admin_escape($row['action']); ?></span></td>
              <td class="px-3 py-3 text-slate-600"><?php echo admin_escape($row['target_type'] ?: '—'); ?> #<?php echo admin_escape((string)$row['target_id']); ?></td>
              <td class="px-3 py-3 text-slate-700"><?php echo admin_escape($row['description']); ?></td>
              <td class="px-3 py-3 text-slate-500"><?php echo admin_escape(admin_format_datetime($row['timestamp'])); ?></td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  <?php endif; ?>
</div>
<?php admin_layout_end(); ?>
