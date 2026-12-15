// The harmless hidden things: the secret accent unlocked by tapping the version
// number, and the Konami sequence. Both only ever add; neither blocks normal use.

const KEY = 'mr_secret_theme_v1'

export function isSecretThemeUnlocked() {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}
export function unlockSecretTheme() {
  try { localStorage.setItem(KEY, '1') } catch { /* lasts until reload */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('mr-secret-unlocked'))
}

export const VERSION_TAPS_NEEDED = 7
export const VERSION_TAP_WINDOW_MS = 4000

/** Counts taps inside a rolling window; returns true on the tap that completes it. */
export function createTapCounter(needed = VERSION_TAPS_NEEDED, windowMs = VERSION_TAP_WINDOW_MS) {
  let count = 0, last = 0
  return now => {
    count = now - last > windowMs ? 1 : count + 1
    last = now
    if (count >= needed) { count = 0; return true }
    return false
  }
}

export const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

/** Feed keys one at a time; returns true when the whole sequence has just been typed. */
export function createSequenceMatcher(sequence = KONAMI) {
  let index = 0
  return key => {
    const wanted = sequence[index]
    const normalized = key.length === 1 ? key.toLowerCase() : key
    if (normalized === wanted) index += 1
    else index = normalized === sequence[0] ? 1 : 0
    if (index === sequence.length) { index = 0; return true }
    return false
  }
}

// Small messages from anywhere in the app (the secret unlock, the logo, the
// Konami sequence) to the one toast that shows them, without prop drilling.
export function announce(message) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('mr-announce', { detail: { message } }))
}
