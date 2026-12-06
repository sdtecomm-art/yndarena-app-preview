// Yndarena service worker (v14). Receives push messages and opens the right screen when one is tapped.
// A push payload is JSON: { "title": "...", "body": "...", "route": "recipe", "params": { ... }, "tag": "..." }.
// It sends nothing by itself: a server with VAPID keys (web push) delivers the messages.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: 'Yndarena', body: event.data && event.data.text() }; }
  const title = data.title || 'Yndarena';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
    tag: data.tag || undefined,
    data: { route: data.route || 'home', params: data.params || {} },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { route, params } = event.notification.data || {};
  const url = new URL('./', self.registration.scope);
  if (route) url.hash = '#open=' + encodeURIComponent(JSON.stringify({ route, params: params || {} }));
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { await c.navigate(url.href).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url.href);
  })());
});
