// Decides what a horizontal swipe on a recipe card means. Pure, so the
// thresholds can be tested without a touch screen.

export const SWIPE_COMMIT_PX = 80
export const SWIPE_AXIS_RATIO = 1.5 // must be clearly more sideways than vertical

/** @returns {'favourite'|'collection'|null} right swipe favourites, left swipe opens collections */
export function swipeIntent(dx, dy) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null
  if (Math.abs(dx) < SWIPE_COMMIT_PX) return null
  if (Math.abs(dx) < Math.abs(dy) * SWIPE_AXIS_RATIO) return null
  return dx > 0 ? 'favourite' : 'collection'
}

/** How far the card follows the finger: eased, and never more than 110px. */
export function dragOffset(dx) {
  if (!Number.isFinite(dx)) return 0
  const eased = Math.sign(dx) * Math.min(110, Math.abs(dx) * 0.7)
  return Math.round(eased)
}
