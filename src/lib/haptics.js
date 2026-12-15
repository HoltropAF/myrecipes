// Short vibration taps for tick, save, delete and favourite. Silently does
// nothing where the browser has no vibrate (iOS Safari), when the Haptics switch
// is off, and whenever Reduce Motion is on.

import { canPlayEffect } from './funPrefs'

const PATTERNS = {
  tick: 8,
  save: [12, 40, 12],
  delete: [24, 50, 24],
  favourite: [10, 30, 10],
}

export function haptic(kind = 'tick') {
  try {
    if (!canPlayEffect('haptic')) return
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
    navigator.vibrate(PATTERNS[kind] ?? PATTERNS.tick)
  } catch { /* a blocked or unsupported vibrate is never worth an error */ }
}
