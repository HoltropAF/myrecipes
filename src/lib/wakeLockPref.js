// Whether Cooking mode keeps the screen on. On by default, remembered on the device.

const KEY = 'mr_wakelock_v1'

export function wakeLockPreferred() {
  try { return localStorage.getItem(KEY) !== '0' } catch { return true }
}

export function saveWakeLockPreferred(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0') } catch { /* storage off: it resets next time */ }
}
