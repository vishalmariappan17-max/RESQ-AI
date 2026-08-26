self.addEventListener('push', event => {
  if (!event.data) return;
  const data = event.data.json();
  event.waitUntil(self.registration.showNotification(data.title || 'RESQ AI Emergency Alert', {
    body: data.body || 'A registered emergency request needs your attention.',
    icon: new URL('./favicon.svg', self.registration.scope).href,
    badge: new URL('./favicon.svg', self.registration.scope).href,
    tag: data.tag || 'resq-emergency',
    data: { url: data.url || '#emergency-network' }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
    const target = new URL(event.notification.data?.url || '#emergency-network', self.registration.scope).href;
    const existing = clientList.find(client => 'focus' in client);
    if (existing) { existing.navigate(target); return existing.focus(); }
    return clients.openWindow(target);
  }));
});
