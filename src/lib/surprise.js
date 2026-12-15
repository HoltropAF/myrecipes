// "Surprise me": which recipes are in the draw, and how the slot-machine roll
// plays out. Pure, with the random source injectable so it can be tested.

const NON_FOOD = new Set(['Household'])

/**
 * The pool to draw from.
 * @param {object[]} recipes
 * @param {{ collectionId?: string, category?: string, tag?: string, favouritesOnly?: boolean }} filters
 * @param {Record<string, Set<string>>} collectionRecipeMap collection id -> recipe ids
 */
export function filterPool(recipes, filters = {}, collectionRecipeMap = {}) {
  const members = filters.collectionId ? collectionRecipeMap[filters.collectionId] : null
  return (recipes || []).filter(recipe => {
    if (!recipe || NON_FOOD.has(recipe.category)) return false
    if (filters.collectionId && !(members && members.has(recipe.id))) return false
    if (filters.category && recipe.category !== filters.category) return false
    if (filters.tag && !(Array.isArray(recipe.tags) && recipe.tags.includes(filters.tag))) return false
    if (filters.favouritesOnly && !recipe.wishlist) return false
    return true
  })
}

/** Pick one at random; on a reroll avoid the previous pick unless it is the only choice. */
export function pickOne(pool, excludeId = null, random = Math.random) {
  if (!pool || pool.length === 0) return null
  const choices = pool.length > 1 && excludeId ? pool.filter(recipe => recipe.id !== excludeId) : pool
  return choices[Math.floor(random() * choices.length)]
}

/**
 * The titles that flash past before the result lands: `frames` of them, ending on
 * the winner, never the same title twice in a row when there is a choice.
 */
export function rollFrames(pool, winner, frames = 12, random = Math.random) {
  if (!winner) return []
  const out = []
  let last = null
  for (let i = 0; i < frames - 1; i++) {
    const options = pool.length > 1 ? pool.filter(recipe => recipe.id !== last) : pool
    const pick = options[Math.floor(random() * options.length)]
    out.push(pick)
    last = pick.id
  }
  out.push(winner)
  return out
}

/** Pauses between frames in ms: quick at first, slowing to a stop. */
export function frameDelays(frames) {
  return Array.from({ length: frames }, (_, i) => Math.round(60 + (i / Math.max(1, frames - 1)) ** 2 * 220))
}

/** Distinct, sorted values for the filter menus. */
export function facetOptions(recipes) {
  const categories = new Set(), tags = new Set()
  for (const recipe of recipes || []) {
    if (recipe?.category && !NON_FOOD.has(recipe.category)) categories.add(recipe.category)
    for (const tag of Array.isArray(recipe?.tags) ? recipe.tags : []) if (typeof tag === 'string' && tag) tags.add(tag)
  }
  return { categories: [...categories].sort(), tags: [...tags].sort() }
}
