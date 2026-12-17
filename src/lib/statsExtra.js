// Extra statistics for the Stats screen, all from data the app already stores:
// the cook log (dates, recipe ids) and the recipes themselves.

import { normalizeName } from './ingredientParser.js'

/** Pantry staples that would top every list and say nothing. Dutch and English. */
export const PANTRY_WORDS = new Set([
  'zout', 'peper', 'olie', 'olijfolie', 'zonnebloemolie', 'boter', 'bloem', 'suiker', 'water', 'ui', 'uien', 'knoflook', 'look',
  'salt', 'pepper', 'oil', 'butter', 'flour', 'sugar', 'onion', 'onions', 'garlic', 'olive',
])

export function isPantryStaple(name) {
  const words = normalizeName(String(name || '')).split(/[^a-zà-ÿ]+/i).filter(Boolean)
  return words.some(word => PANTRY_WORDS.has(word))
}

const DAY = 86400000
function dayNumber(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : null
}

/** Cooks per weekday, Monday first: [mon, tue, ..., sun]. */
export function weekdayCounts(dates) {
  const counts = [0, 0, 0, 0, 0, 0, 0]
  for (const date of dates || []) {
    const day = dayNumber(date)
    if (day !== null) counts[(((day + 3) % 7) + 7) % 7] += 1 // 1970-01-01 was a Thursday
  }
  return counts
}

/** Index (0 = Monday) of the busiest weekday, or -1 when there are no cooks. Ties go to the earlier day. */
export function busiestWeekday(counts) {
  const max = Math.max(0, ...counts)
  return max === 0 ? -1 : counts.indexOf(max)
}

/** Share of cooks that fall on Saturday or Sunday, as a whole percentage. */
export function weekendShare(counts) {
  const total = counts.reduce((a, b) => a + b, 0)
  return total === 0 ? 0 : Math.round(((counts[5] + counts[6]) / total) * 100)
}

/** { cooked, total }: recipes cooked at least once vs all recipes. */
export function cookedVsSaved(recipes, cookLog) {
  const ids = new Set((recipes || []).map(recipe => recipe.id))
  const cooked = new Set((cookLog || []).map(entry => entry.recipe_id).filter(id => ids.has(id)))
  return { cooked: cooked.size, total: ids.size }
}

/**
 * Ingredients you use most: each cook counts a recipe's ingredients once. Pantry
 * staples (onion, garlic, oil, salt...) are left out, since they would top every list.
 * @returns {{ name: string, count: number }[]}
 */
export function topIngredients(recipes, cookLog, limit = 6) {
  const byId = new Map((recipes || []).map(recipe => [recipe.id, recipe]))
  const counts = new Map()
  for (const entry of cookLog || []) {
    const recipe = byId.get(entry.recipe_id)
    if (!recipe) continue
    const names = new Set()
    for (const group of Array.isArray(recipe.ingredients) ? recipe.ingredients : []) {
      for (const item of Array.isArray(group?.items) ? group.items : []) {
        const name = normalizeName(String(item?.name || '')).trim()
        if (name && !isPantryStaple(name)) names.add(name)
      }
    }
    for (const name of names) counts.set(name, (counts.get(name) || 0) + 1)
  }
  return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, limit)
}
