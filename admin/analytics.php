<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/admin_common.php';
require_once __DIR__ . '/../backend/admin_layout.php';

admin_require_auth();
$pdo = admin_db();

$stats = [
    'donors' => (int)$pdo->query("SELECT COUNT(*) FROM donors")->fetchColumn(),
    'hospitals' => (int)$pdo->query("SELECT COUNT(*) FROM hospitals")->fetchColumn(),
    'ambulances' => (int)$pdo->query("SELECT COUNT(*) FROM ambulance_drivers")->fetchColumn(),
    'open_blood_requests' => (int)$pdo->query("SELECT COUNT(*) FROM blood_requests WHERE status IN ('PENDING','SEARCHING','DONORS_CONTACTED','PARTIALLY_FULFILLED')")->fetchColumn(),
    'fulfilled_requests' => (int)$pdo->query("SELECT COUNT(*) FROM blood_requests WHERE status = 'FULFILLED'")->fetchColumn(),
    'emergency_requests' => (int)$pdo->query("SELECT COUNT(*) FROM emergency_requests")->fetchColumn(),
    'reports' => (int)$pdo->query("SELECT COUNT(*) FROM reports")->fetchColumn(),
    'resolved_reports' => (int)$pdo->query("SELECT COUNT(*) FROM reports WHERE status = 'RESOLVED'")->fetchColumn(),
];

$bloodChart = $pdo->query("SELECT blood_group, COUNT(*) AS total FROM blood_requests GROUP BY blood_group ORDER BY total DESC LIMIT 8")->fetchAll();
$reportChart = $pdo->query("SELECT status, COUNT(*) AS total FROM reports GROUP BY status ORDER BY total DESC")->fetchAll();
$emergencyChart = $pdo->query("SELECT severity, COUNT(*) AS total FROM emergency_requests GROUP BY severity ORDER BY total DESC")->fetchAll();

admin_layout_start('Analytics', 'chart-column');
?>
<div class="space-y-6">
  <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
    <?php
    foreach ([
      ['Donors', $stats['donors']],
      ['Hospitals', $stats['hospitals']],
      ['Ambulances', $stats['ambulances']],
      ['Blood Requests', $stats['open_blood_requests']],
    ] as $item):
        [$label, $value] = $item;
        echo '<div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow"><div class="text-xs uppercase tracking-[0.18em] text-slate-500">' . admin_escape($label) . '</div><div class="mt-2 text-3xl font-bold text-slate-900">' . admin_escape((string)$value) . '</div></div>';
    endforeach;
    ?>
  </div>

  <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
    <div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
      <h3 class="mb-4 text-lg font-bold text-slate-900">Blood request groups</h3>
      <canvas id="bloodChart" height="180"></canvas>
    </div>
    <div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
      <h3 class="mb-4 text-lg font-bold text-slate-900">Report status split</h3>
      <canvas id="reportChart" height="180"></canvas>
    </div>
  </div>

  <div class="grid grid-cols-1 xl:grid-cols-1 gap-6">
    <div class="rounded-2xl border border-slate-200 bg-white p-5 card-shadow">
      <h3 class="mb-4 text-lg font-bold text-slate-900">Emergency severity overview</h3>
      <canvas id="emergencyChart" height="100"></canvas>
    </div>
  </div>
</div>
<script>
const bloodData = <?php echo json_encode(array_map(fn ($row) => ['label' => $row['blood_group'], 'value' => (int)$row['total']], $bloodChart)); ?>;
const reportData = <?php echo json_encode(array_map(fn ($row) => ['label' => $row['status'], 'value' => (int)$row['total']], $reportChart)); ?>;
const emergencyData = <?php echo json_encode(array_map(fn ($row) => ['label' => $row['severity'], 'value' => (int)$row['total']], $emergencyChart)); ?>;

new Chart(document.getElementById('bloodChart'), {
  type: 'bar',
  data: {
    labels: bloodData.map(item => item.label),
    datasets: [{ label: 'Requests', data: bloodData.map(item => item.value), backgroundColor: '#3b82f6' }]
  },
  options: { responsive: true, maintainAspectRatio: false }
});

new Chart(document.getElementById('reportChart'), {
  type: 'doughnut',
  data: {
    labels: reportData.map(item => item.label),
    datasets: [{ data: reportData.map(item => item.value), backgroundColor: ['#f59e0b', '#3b82f6', '#10b981', '#ef4444'] }]
  },
  options: { responsive: true, maintainAspectRatio: false }
});

new Chart(document.getElementById('emergencyChart'), {
  type: 'line',
  data: {
    labels: emergencyData.map(item => item.label),
    datasets: [{ label: 'Severity counts', data: emergencyData.map(item => item.value), borderColor: '#ef4444', fill: false, tension: 0.3 }]
  },
  options: { responsive: true, maintainAspectRatio: false }
});
</script>
<?php admin_layout_end(); ?>
