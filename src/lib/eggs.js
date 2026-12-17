// The little gyoza surprises. Anything can ask for one; EggStage draws it over
// the page without ever catching a tap. Nothing plays when motion or
// celebrations are off.

import { canPlayEffect, getMotionMode } from './funPrefs.js'

export const EGG_EVENT = 'mr-egg'

export function eggsAllowed() {
  return getMotionMode() === 'full' && canPlayEffect('celebration')
}

/** kind: 'thief' | 'highfive' | 'peek'. Returns whether it plays. */
export function playEgg(kind, detail = {}) {
  if (typeof window === 'undefined' || !eggsAllowed()) return false
  window.dispatchEvent(new CustomEvent(EGG_EVENT, { detail: { ...detail, kind } }))
  return true
}
