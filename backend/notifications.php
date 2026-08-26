<?php

use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

function dispatch_push_notifications(PDO $pdo, array $userIds, array $payload): int {
    $autoload = __DIR__ . '/vendor/autoload.php';
    $vapid = [
        'subject' => getenv('RESQ_VAPID_SUBJECT'),
        'publicKey' => getenv('RESQ_VAPID_PUBLIC_KEY'),
        'privateKey' => getenv('RESQ_VAPID_PRIVATE_KEY')
    ];
    if (!$userIds || !is_file($autoload) || !$vapid['subject'] || !$vapid['publicKey'] || !$vapid['privateKey']) return 0;
    require_once $autoload;
    $webPush = new WebPush(['VAPID' => ['subject' => $vapid['subject'], 'publicKey' => $vapid['publicKey'], 'privateKey' => $vapid['privateKey']]], ['TTL' => 300]);
    $placeholders = implode(',', array_fill(0, count($userIds), '?'));
    $stmt = $pdo->prepare("SELECT endpoint, p256dh, auth_key FROM notification_subscriptions WHERE user_id IN ({$placeholders})");
    $stmt->execute($userIds);
    $queued = 0;
    foreach ($stmt as $subscription) {
        $webPush->queueNotification(new Subscription($subscription['endpoint'], $subscription['p256dh'], $subscription['auth_key']), json_encode($payload));
        $queued++;
    }
    foreach ($webPush->flush() as $report) {
        if (!$report->isSuccess()) error_log('RESQ push failed: ' . $report->getReason());
    }
    return $queued;
}
