// Remembers which step you were on in a recipe, so leaving cooking mode (or
// reloading) and coming back puts you where you were. Pure functions over a
// plain object; the caller decides where that object is stored.

export const POSITION_MAX_AGE_MS = 6 * 60 * 60 * 1000

/** @returns {number} saved step index, or 0 when there is none or it is stale/out of range */
export function readPosition(store, recipeId, stepCount, now = Date.now()) {
  const entry = store && store[recipeId]
  if (!entry || typeof entry.index !== 'number' || typeof entry.at !== 'number') return 0
  if (now - entry.at > POSITION_MAX_AGE_MS) return 0
  if (!Number.isInteger(entry.index) || entry.index < 0 || entry.index >= stepCount) return 0
  return entry.index
}

/** Returns a new store with this recipe's position set, dropping stale entries. */
export function writePosition(store, recipeId, index, now = Date.now()) {
  const next = {}
  for (const [id, entry] of Object.entries(store || {})) {
    if (entry && now - entry.at <= POSITION_MAX_AGE_MS && id !== recipeId) next[id] = entry
  }
  if (index > 0) next[recipeId] = { index, at: now }
  return next
}
