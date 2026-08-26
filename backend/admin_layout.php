<?php

declare(strict_types=1);

function admin_layout_start(string $title, string $currentPage): void
{
    $user = admin_current_user();
    $name = $user['full_name'] ?? $_SESSION['admin_name'] ?? 'Administrator';
    ?>
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title><?php echo admin_escape($title); ?> | RESQ AI Admin</title>
      <script src="https://cdn.tailwindcss.com"></script>
      <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
      <style>
        body { background: #f8fafc; }
        .sidebar { background: linear-gradient(180deg, #0f172a 0%, #111827 100%); }
        .sidebar a.active { background: rgba(59,130,246,0.18); border-color: rgba(96,165,250,0.5); color: #dbeafe; }
        .sidebar a { border: 1px solid transparent; }
        .content-shell { min-height: calc(100vh - 96px); }
        .card-shadow { box-shadow: 0 12px 25px rgba(15, 23, 42, 0.08); }
        table th { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
      </style>
    </head>
    <body class="text-slate-800 antialiased">
      <div class="min-h-screen flex bg-slate-100">
        <aside class="sidebar text-slate-200 w-full max-w-[280px] min-h-screen p-5 hidden md:flex md:flex-col">
          <div class="mb-8 flex items-center gap-3 px-2">
            <div class="h-11 w-11 rounded-2xl bg-blue-500/20 border border-blue-300/40 flex items-center justify-center">
              <span class="text-xl">❤</span>
            </div>
            <div>
              <div class="text-xs uppercase tracking-[0.2em] text-blue-200">RESQ</div>
              <div class="text-lg font-bold text-white">Admin Portal</div>
            </div>
          </div>

          <nav class="space-y-2 text-sm">
            <?php
            $items = [
                ['dashboard', 'Dashboard', admin_url('/admin/dashboard.php')],
                ['users', 'Donors', admin_url('/admin/donors.php')],
                ['building2', 'Hospitals', admin_url('/admin/hospitals.php')],
                ['ambulance', 'Ambulance Drivers', admin_url('/admin/ambulances.php')],
                ['droplets', 'Blood Requests', admin_url('/admin/blood-requests.php')],
                ['alert-triangle', 'Emergency Requests', admin_url('/admin/emergency.php')],
                ['file-warning', 'Reports', admin_url('/admin/reports.php')],
                ['bell', 'Notifications', admin_url('/admin/notifications.php')],
                ['chart-column', 'Analytics', admin_url('/admin/analytics.php')],
                ['activity', 'Activity Log', admin_url('/admin/activity.php')],
                ['settings', 'Settings', admin_url('/admin/settings.php')],
                ['log-out', 'Logout', admin_url('/admin/logout.php')],
            ];
            foreach ($items as $item) {
                [$key, $label, $url] = $item;
                $active = $currentPage === $key ? 'active' : '';
                echo '<a href="' . htmlspecialchars($url, ENT_QUOTES, 'UTF-8') . '" class="' . $active . ' rounded-xl px-3 py-2.5 flex items-center gap-3 text-slate-200 hover:bg-slate-700/70 hover:text-white border border-transparent transition-all">';
                echo '<span class="text-base">' . htmlspecialchars($key, ENT_QUOTES, 'UTF-8') . '</span>';
                echo '<span>' . htmlspecialchars($label, ENT_QUOTES, 'UTF-8') . '</span>';
                echo '</a>';
            }
            ?>
          </nav>

          <div class="mt-auto rounded-2xl bg-slate-800/80 border border-slate-700 p-4">
            <div class="text-xs uppercase tracking-[0.2em] text-slate-400">Signed in</div>
            <div class="mt-2 font-semibold text-white"><?php echo admin_escape($name); ?></div>
            <div class="text-xs text-slate-400">Administrator</div>
          </div>
        </aside>

        <div class="flex-1">
          <header class="bg-white border-b border-slate-200/90 shadow-sm">
            <div class="px-5 py-4 flex items-center justify-between gap-4">
              <div>
                <div class="text-xs uppercase tracking-[0.18em] text-slate-500">Operations</div>
                <h1 class="text-2xl font-bold text-slate-900"><?php echo admin_escape($title); ?></h1>
              </div>
              <div class="flex items-center gap-3">
                <a href="<?php echo admin_url('/admin/dashboard.php'); ?>" class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Overview</a>
                <a href="<?php echo admin_url('/admin/logout.php'); ?>" class="inline-flex items-center gap-2 rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500">Logout</a>
              </div>
            </div>
          </header>
          <main class="p-5 md:p-7">
            <div class="content-shell">
    <?php
}

function admin_layout_end(): void
{
    ?>
            </div>
          </main>
        </div>
      </div>
    </body>
    </html>
    <?php
}
