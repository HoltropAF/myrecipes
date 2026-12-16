// Pure rules for the "Fun & motion" features. No window, no storage: the
// stateful side lives in funPrefs.js. Keeping the decisions here means one
// place says what may play when, and it can be tested without a browser.

export const FUN_DEFAULTS = Object.freeze({
  animations: true,
  haptics: true,
  celebrations: true,
  seasonal: true,
  // The app's own Reduce Motion switch. It adds to the system setting
  // (prefers-reduced-motion); it can never switch the system setting off.
  reduceMotion: false,
  // Seasons the user switched off one by one (the Seasonal switch still rules them all).
  seasonsOff: Object.freeze([]),
})

const FUN_KEYS = Object.freeze(Object.keys(FUN_DEFAULTS).filter(key => key !== 'seasonsOff'))

/** Keep only known boolean keys; anything missing or odd falls back to the default. */
export function normalizeFunPrefs(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const result = {}
  for (const key of FUN_KEYS) {
    result[key] = typeof source[key] === 'boolean' ? source[key] : FUN_DEFAULTS[key]
  }
  result.seasonsOff = Array.isArray(source.seasonsOff) ? [...new Set(source.seasonsOff.filter(name => typeof name === 'string'))] : []
  return result
}

function isReduced(prefs, systemReduced) {
  return Boolean(systemReduced || prefs?.reduceMotion)
}

/**
 * How UI animation should behave:
 *   'full' - movement and fades
 *   'fade' - Reduce Motion is on: every animation is a plain fade, no movement
 *   'off'  - the Animations switch is off
 */
export function animationMode(prefs, systemReduced) {
  if (!prefs?.animations) return 'off'
  return isReduced(prefs, systemReduced) ? 'fade' : 'full'
}

/**
 * Whether an effect may play. Reduce Motion silences every effect, whatever the
 * individual switches say: confetti, snow and haptic pulses all count as motion.
 */
export function canPlay(kind, prefs, systemReduced) {
  if (isReduced(prefs, systemReduced)) return false
  if (kind === 'haptic') return Boolean(prefs?.haptics)
  if (kind === 'celebration') return Boolean(prefs?.celebrations)
  if (kind === 'seasonal') return Boolean(prefs?.seasonal)
  return false
}
