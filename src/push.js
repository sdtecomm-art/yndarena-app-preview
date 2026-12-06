// Device side of notifications. Works the same on iPhone (iOS 16.4+, only once the app is added to the Home
// Screen) and on Android/Samsung (Chrome or Samsung Internet). Real pushes need a server with VAPID keys
// (web push) or APNs/FCM (native app); until then this only asks permission and shows a test notification.

export function pushSupport() {
  if (typeof window === 'undefined') return { ok: false, why: 'none' };
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    return { ok: false, why: ios && !standalone ? 'ios-install' : 'unsupported', ios, standalone };
  }
  return { ok: true, ios, standalone, permission: Notification.permission };
}

export async function askPermission() {
  const s = pushSupport();
  if (!s.ok) return s.why === 'ios-install' ? 'ios-install' : 'unsupported';
  try { return await Notification.requestPermission(); } catch (e) { return 'denied'; }
}

export async function showTest(title, body, route) {
  if (!('serviceWorker' in navigator) || Notification.permission !== 'granted') return false;
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) { new Notification(title, { body, icon: './icons/icon-192.png' }); return true; }
  await reg.showNotification(title, { body, icon: './icons/icon-192.png', badge: './icons/badge-96.png', tag: 'ynd-test', data: { route } });
  return true;
}

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
