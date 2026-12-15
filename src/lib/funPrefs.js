// The "Fun & motion" switches, kept on this device (no database column: these
// are about how this screen feels, not about the cookbook). One place applies
// them: the data-motion attribute on <html> drives every CSS animation, and
// canPlayEffect() gates every scripted effect (confetti, snow, haptics).

import { useSyncExternalStore } from 'react'
import { FUN_DEFAULTS, normalizeFunPrefs, animationMode, canPlay } from './funRules'

const KEY = 'mr_fun_v1'
const listeners = new Set()
let prefs = load()
let systemReduced = readSystemReduced()

function load() {
  try { return normalizeFunPrefs(JSON.parse(localStorage.getItem(KEY))) } catch { return { ...FUN_DEFAULTS } }
}

function readSystemReduced() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}

// Snapshot identity must only change when something changed, or React loops.
let snapshot = { prefs, systemReduced }

function publish() {
  snapshot = { prefs, systemReduced }
  applyMotionAttribute()
  listeners.forEach(listener => listener())
}

export function getFunPrefs() { return prefs }
export function isSystemReduced() { return systemReduced }
export function getMotionMode() { return animationMode(prefs, systemReduced) }
export function canPlayEffect(kind) { return canPlay(kind, prefs, systemReduced) }

export function setFunPrefs(change) {
  prefs = normalizeFunPrefs({ ...prefs, ...change })
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* storage disabled: lasts until reload */ }
  publish()
}

export function applyMotionAttribute() {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-motion', getMotionMode())
}

/** Call once at startup: sets the attribute and follows the system setting. */
export function initMotion() {
  applyMotionAttribute()
  try {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => { systemReduced = query.matches; publish() }
    query.addEventListener('change', onChange)
  } catch { /* very old browser: the CSS media query still applies */ }
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** { prefs, systemReduced, mode } for components that show the switches. */
export function useFunPrefs() {
  const current = useSyncExternalStore(subscribe, () => snapshot, () => snapshot)
  return { prefs: current.prefs, systemReduced: current.systemReduced, mode: animationMode(current.prefs, current.systemReduced) }
}
