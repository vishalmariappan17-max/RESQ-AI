<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/admin_common.php';
require_once __DIR__ . '/../backend/admin_layout.php';

admin_require_auth();
$pdo = admin_db();

$counts = [
    'donors' => (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'DONOR'")->fetchColumn(),
    'donor_active' => (int)$pdo->query("SELECT COUNT(*) FROM donors WHERE available = 1")->fetchColumn(),
    'hospitals' => (int)$pdo->query("SELECT COUNT(*) FROM hospitals")->fetchColumn(),
    'verified_hospitals' => (int)$pdo->query("SELECT COUNT(*) FROM hospitals WHERE verification_status = 'APPROVED'")->fetchColumn(),
    'ambulances' => (int)$pdo->query("SELECT COUNT(*) FROM ambulance_drivers")->fetchColumn(),
    'available_ambulances' => (int)$pdo->query("SELECT COUNT(*) FROM ambulance_drivers WHERE availability = 'AVAILABLE'")->fetchColumn(),
    'blood_requests' => (int)$pdo->query("SELECT COUNT(*) FROM blood_requests WHERE status IN ('PENDING','SEARCHING','DONORS_CONTACTED','PARTIALLY_FULFILLED')")->fetchColumn(),
    'emergency_requests' => (int)$pdo->query("SELECT COUNT(*) FROM emergency_requests WHERE status IN ('PENDING','ASSIGNED')")->fetchColumn(),
    'reports_pending' => (int)$pdo->query("SELECT COUNT(*) FROM reports WHERE status IN ('PENDING','UNDER_REVIEW','INVESTIGATING')")->fetchColumn(),
    'reports_resolved' => (int)$pdo->query("SELECT COUNT(*) FROM reports WHERE status = 'RESOLVED'")->fetchColumn(),
];

$recentDonors = $pdo->query("SELECT u.id, d.full_name, d.blood_group, d.city, u.created_at FROM users u JOIN donors d ON d.user_id = u.id ORDER BY u.created_at DESC LIMIT 5")->fetchAll();
$recentHospitals = $pdo->query("SELECT h.user_id, h.hospital_name, h.verification_status, h.created_at FROM hospitals h ORDER BY h.created_at DESC LIMIT 5")->fetchAll();
$recentRequests = $pdo->query("SELECT br.id, br.blood_group, br.status, br.created_at, h.hospital_name FROM blood_requests br JOIN hospitals h ON h.user_id = br.hospital_user_id ORDER BY br.created_at DESC LIMIT 5")->fetchAll();
$recentReports = $pdo->query("SELECT r.id, r.reason, r.status, r.created_at, COALESCE(u.email, 'Anonymous') AS reporter FROM reports r LEFT JOIN users u ON u.id = r.reporter_user_id ORDER BY r.created_at DESC LIMIT 5")->fetchAll();
$recentActivity = $pdo->query("SELECT al.id, al.action, al.description, al.timestamp, u.email FROM admin_logs al JOIN users u ON u.id = al.admin_id ORDER BY al.timestamp DESC LIMIT 6")->fetchAll();

admin_layout_start('Dashboard', 'dashboard');
?>
<div class="space-y-6">
  <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
    <?php
    $cards = [
      ['Total Donors', $counts['donors'], 'text-blue-600', 'Users', 'Donors'],
      ['Verified Hospitals', $counts['verified_hospitals'], 'text-emerald-600', 'Facility', 'Hospitals'],
      ['Available Ambulances', $counts['available_ambulances'], 'text-amber-600', 'Vehicles', 'Ambulances'],
      ['Active Requests', $counts['blood_requests'] + $counts['emergency_requests'], 'text-rose-600', 'Alerts', 'Requests'],
    ];
    foreach ($cards as $card):
        [$label, $value, $color, $icon, $group] = $card;
        echo '<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">';
        echo '<div class="flex items-center justify-between"><div><p class="text-xs uppercase tracking-[0.18em] text-slate-500">' . admin_escape($group) . '</p><h3 class="mt-2 text-3xl font-bold text-slate-900">' . admin_escape((string)$value) . '</h3></div><div class="rounded-xl bg-slate-100 p-3 ' . admin_escape($color) . '">' . admin_escape($icon) . '</div></div>';
        echo '<div class="mt-4 text-sm font-medium text-slate-600">' . admin_escape($label) . '</div>';
        echo '</div>';
    endforeach;
    ?>
  </div>

  <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
    <div class="xl:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
      <div class="mb-4 flex items-center justify-between">
        <h3 class="text-lg font-bold text-slate-900">Recent registrations</h3>
        <a href="<?php echo admin_url('/admin/donors.php'); ?>" class="text-sm font-semibold text-blue-600">View all</a>
      </div>
      <div class="space-y-3">
        <?php if (!$recentDonors): echo admin_table_empty('No donor registrations yet.'); else: foreach ($recentDonors as $row): ?>
          <div class="flex items-center justify-between rounded-xl border border-slate-200 p-3">
            <div>
              <div class="font-semibold text-slate-900"><?php echo admin_escape($row['full_name']); ?></div>
              <div class="text-xs text-slate-500"><?php echo admin_escape($row['blood_group']); ?> • <?php echo admin_escape($row['city']); ?></div>
            </div>
            <div class="text-right text-xs text-slate-500">
              <div><?php echo admin_escape($row['id']); ?></div>
              <div><?php echo admin_escape(date('d M Y', strtotime($row['created_at']))); ?></div>
            </div>
          </div>
        <?php endforeach; endif; ?>
      </div>
    </div>

    <div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
      <div class="mb-4 flex items-center justify-between">
        <h3 class="text-lg font-bold text-slate-900">Activity</h3>
        <a href="<?php echo admin_url('/admin/activity.php'); ?>" class="text-sm font-semibold text-blue-600">Full log</a>
      </div>
      <div class="space-y-3">
        <?php if (!$recentActivity): echo admin_table_empty('No admin activity yet.'); else: foreach ($recentActivity as $row): ?>
          <div class="rounded-xl border border-slate-200 p-3">
            <div class="text-xs uppercase tracking-[0.15em] text-slate-500"><?php echo admin_escape($row['action']); ?></div>
            <div class="mt-1 text-sm text-slate-800"><?php echo admin_escape($row['description']); ?></div>
            <div class="mt-2 text-[11px] text-slate-500"><?php echo admin_escape(admin_format_datetime($row['timestamp'])); ?></div>
          </div>
        <?php endforeach; endif; ?>
      </div>
    </div>
  </div>

  <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
    <div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
      <div class="mb-4 flex items-center justify-between">
        <h3 class="text-lg font-bold text-slate-900">Recent blood requests</h3>
        <a href="<?php echo admin_url('/admin/blood-requests.php'); ?>" class="text-sm font-semibold text-blue-600">Manage</a>
      </div>
      <div class="space-y-3">
        <?php if (!$recentRequests): echo admin_table_empty('No recent blood requests.'); else: foreach ($recentRequests as $row): ?>
          <div class="flex items-center justify-between rounded-xl border border-slate-200 p-3">
            <div>
              <div class="font-semibold text-slate-900"><?php echo admin_escape($row['blood_group']); ?></div>
              <div class="text-xs text-slate-500"><?php echo admin_escape($row['hospital_name']); ?></div>
            </div>
            <div class="text-right text-xs text-slate-500">
              <div><?php echo admin_escape($row['status']); ?></div>
              <div><?php echo admin_escape(date('d M Y', strtotime($row['created_at']))); ?></div>
            </div>
          </div>
        <?php endforeach; endif; ?>
      </div>
    </div>

    <div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
      <div class="mb-4 flex items-center justify-between">
        <h3 class="text-lg font-bold text-slate-900">Recent reports</h3>
        <a href="<?php echo admin_url('/admin/reports.php'); ?>" class="text-sm font-semibold text-blue-600">Investigate</a>
      </div>
      <div class="space-y-3">
        <?php if (!$recentReports): echo admin_table_empty('No recent reports.'); else: foreach ($recentReports as $row): ?>
          <div class="rounded-xl border border-slate-200 p-3">
            <div class="flex items-center justify-between gap-2">
              <div class="font-semibold text-slate-900"><?php echo admin_escape($row['reason']); ?></div>
              <span class="inline-flex rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-700"><?php echo admin_escape($row['status']); ?></span>
            </div>
            <div class="mt-1 text-xs text-slate-500"><?php echo admin_escape($row['reporter']); ?> • <?php echo admin_escape(date('d M Y', strtotime($row['created_at']))); ?></div>
          </div>
        <?php endforeach; endif; ?>
      </div>
    </div>
  </div>
</div>
<?php admin_layout_end(); ?>
