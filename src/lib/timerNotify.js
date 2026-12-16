// Optional "notify me when a timer ends". A web app can only show a notification
// while its page is still alive in the background; it cannot wake a locked phone
// by itself. So this is an opt-in extra, never something the timers rely on.

const KEY = 'mr_timer_notify_v1'

export function notificationsSupported() {
  return typeof Notification !== 'undefined'
}
export function notifyPermission() {
  return notificationsSupported() ? Notification.permission : 'unsupported'
}
export function notifyEnabled() {
  try { return localStorage.getItem(KEY) === '1' && notifyPermission() === 'granted' } catch { return false }
}

/** Asks the browser for permission (call from a tap). Resolves to true when enabled. */
export async function enableNotifications() {
  if (!notificationsSupported()) return false
  let permission = Notification.permission
  if (permission === 'default') permission = await Notification.requestPermission()
  const ok = permission === 'granted'
  try { if (ok) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY) } catch { /* ignore */ }
  return ok
}
export function disableNotifications() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}

/** Shows a notification when the page is hidden (the in-app banner covers the visible case). */
export async function notifyTimerDone(title, body) {
  if (!notifyEnabled() || typeof document === 'undefined' || !document.hidden) return
  try {
    const registration = await navigator.serviceWorker?.getRegistration?.()
    if (registration?.showNotification) await registration.showNotification(title, { body, tag: 'mr-timer', renotify: true })
    else new Notification(title, { body, tag: 'mr-timer' })
  } catch { /* a blocked or failing notification is never worth an error */ }
}
