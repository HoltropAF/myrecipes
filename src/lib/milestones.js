// Milestones worth a small celebration, and the bookkeeping that makes each one
// show exactly once. State is a plain object kept on the device.

export const MILESTONES = Object.freeze({
  recipes: [1, 10, 25, 50, 100],
  collections: [1],
  // Weeks in a row with at least one cook.
  streak: [2, 4, 8, 12, 26, 52],
})

/**
 * Decide whether `count` reaches a milestone that has not been shown yet.
 * The first time a kind is seen, everything already behind the count is marked
 * as seen without celebrating: someone updating with 40 recipes should not get
 * a "25 recipes!" burst out of nowhere.
 * Returns { celebrate: number | null, state: nextState }.
 */
export function evaluateMilestone(state, kind, count) {
  const steps = MILESTONES[kind]
  const safeState = state && typeof state === 'object' ? state : {}
  if (!steps || !Number.isFinite(count)) return { celebrate: null, state: safeState }
  const seen = Array.isArray(safeState[kind]) ? safeState[kind] : null
  const reached = steps.filter(step => step <= count)
  if (seen === null) return { celebrate: null, state: { ...safeState, [kind]: reached } }
  const fresh = reached.filter(step => !seen.includes(step))
  if (fresh.length === 0) return { celebrate: null, state: safeState }
  return { celebrate: Math.max(...fresh), state: { ...safeState, [kind]: [...new Set([...seen, ...reached])] } }
}
