// Which seasonal effects are on right now, as a hook and as a plain function.
// A preview (for testing) comes from ?season=<name> in the address, remembered
// for the tab; ?season=off clears it. The Settings preview picker (shown once the
// secret accent is found) sets the same value.

import { useState, useEffect, useSyncExternalStore } from 'react'
import { useFunPrefs, getFunPrefs, isSystemReduced } from './funPrefs'
import { seasonsToShow, PREVIEWABLE } from './seasons.js'
import { canPlay } from './funRules.js'
import { loadBirthday, isBirthday } from './birthday'

const KEY = 'mr_season_preview_v1'
const listeners = new Set()

function readPreview() {
  try {
    const query = new URLSearchParams(location.search).get('season')
    if (query === 'off') sessionStorage.removeItem(KEY)
    else if (query && PREVIEWABLE.includes(query)) sessionStorage.setItem(KEY, query)
    const saved = sessionStorage.getItem(KEY)
    return PREVIEWABLE.includes(saved) ? saved : null
  } catch { return null }
}

let preview = readPreview()

export function getPreview() { return preview }
export function setPreview(name) {
  preview = PREVIEWABLE.includes(name) ? name : null
  try { if (preview) sessionStorage.setItem(KEY, preview); else sessionStorage.removeItem(KEY) } catch { /* ignore */ }
  listeners.forEach(listener => listener())
}
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener) }

/** Active seasons for the current moment (empty under Reduce Motion or with Seasonal off). */
export function useActiveSeasons() {
  const { prefs, systemReduced } = useFunPrefs()
  const current = useSyncExternalStore(subscribe, getPreview, getPreview)
  return seasonsToShow({ prefs, systemReduced, preview: current })
}

/** True on the user's birthday (or in the birthday preview), unless Celebrations or motion are off. */
export function useBirthdayToday() {
  const { prefs, systemReduced } = useFunPrefs()
  const current = useSyncExternalStore(subscribe, getPreview, getPreview)
  const [birthday, setBirthday] = useState(loadBirthday)
  useEffect(() => {
    const onChange = () => setBirthday(loadBirthday())
    window.addEventListener('mr-birthday-changed', onChange)
    return () => window.removeEventListener('mr-birthday-changed', onChange)
  }, [])
  return canPlay('celebration', prefs, systemReduced) && (current === 'birthday' || isBirthday(birthday, new Date()))
}

/** Same answer without a hook, for event handlers. */
export function isSeasonActiveNow(name) {
  return seasonsToShow({ prefs: getFunPrefs(), systemReduced: isSystemReduced(), preview }).includes(name)
}
export const isPreviewing = () => preview !== null
