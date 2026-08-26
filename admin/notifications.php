<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/admin_common.php';
require_once __DIR__ . '/../backend/admin_layout.php';

admin_require_auth();
$pdo = admin_db();

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !empty($_POST['action']) && $_POST['action'] === 'mark_read') {
    admin_verify_csrf($_POST['csrf'] ?? null);
    $id = (int)($_POST['id'] ?? 0);
    $pdo->prepare('UPDATE notifications SET is_read = 1 WHERE id = ?')->execute([$id]);
    admin_redirect('/admin/notifications.php');
}

$rows = $pdo->query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100')->fetchAll();
admin_layout_start('Notifications', 'bell');
?>
<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
  <div class="mb-4 flex items-center justify-between">
    <h3 class="text-lg font-bold text-slate-900">System notifications</h3>
    <div class="text-sm text-slate-500"><?php echo count($rows); ?> entries</div>
  </div>
  <?php if (!$rows): echo admin_table_empty('No notifications are available.'); else: ?>
    <div class="space-y-3">
      <?php foreach ($rows as $row): ?>
        <div class="rounded-xl border border-slate-200 p-3 <?php echo (int)$row['is_read'] ? 'bg-slate-50' : 'bg-blue-50 border-blue-200'; ?>">
          <div class="flex items-center justify-between gap-3">
            <div>
              <div class="font-semibold text-slate-900"><?php echo admin_escape($row['title']); ?></div>
              <div class="mt-1 text-sm text-slate-700"><?php echo admin_escape($row['message']); ?></div>
            </div>
            <?php if (!$row['is_read']): ?>
              <form method="POST" class="inline-block">
                <input type="hidden" name="csrf" value="<?php echo admin_escape(admin_csrf_token()); ?>">
                <input type="hidden" name="action" value="mark_read">
                <input type="hidden" name="id" value="<?php echo (int)$row['id']; ?>">
                <button type="submit" class="rounded-lg bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white">Mark read</button>
              </form>
            <?php endif; ?>
          </div>
          <div class="mt-2 text-[11px] text-slate-500"><?php echo admin_escape(admin_format_datetime($row['created_at'])); ?> • User #<?php echo admin_escape((string)$row['user_id']); ?></div>
        </div>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</div>
<?php admin_layout_end(); ?>
