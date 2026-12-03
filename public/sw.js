const notificationTypes = {
  message: { body: 'Tu as reçu un nouveau message privé.', url: '/?messages=1' },
  friend: { body: 'Tu as reçu une demande d’ami.', url: '/notifications' },
  reward: { body: 'Des étoiles du mot du jour ont été créditées.', url: '/notifications' },
  test: { body: 'Notification de test reçue de Kikalmo.', url: '/notifications' },
};

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    'Kikalmo est hors connexion. Reviens en ligne et recharge cette page.',
    { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } },
  )));
});

self.addEventListener('push', event => {
  let payload;
  try { payload = event.data?.json(); } catch { return; }
  const type = payload?.type;
  if (!Object.hasOwn(notificationTypes, type)) return;
  const notification = notificationTypes[type];
  event.waitUntil(self.registration.showNotification('Kikalmo', {
    body: notification.body,
    icon: '/app-icon-192.png',
    badge: '/favicon-32.png',
    tag: 'kikalmo-' + type,
    ...(payload.silent === true ? { silent: true } : {}),
    data: { type },
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const type = event.notification.data?.type;
  const path = Object.hasOwn(notificationTypes, type) ? notificationTypes[type].url : '/notifications';
  const destination = new URL(path, self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => client.url === destination);
    if (existing) return existing.focus();
    return self.clients.openWindow(destination);
  })());
});
