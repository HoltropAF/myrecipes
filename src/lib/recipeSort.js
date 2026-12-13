// Sorting and grouping for the Recipes tab, kept free of React so it can be tested.
//
// A list entry is either a single recipe ({ recipe }) or a set of linked
// recipes shown as one card ({ group, members, matched }). A linked set is
// ranked as a whole: its sort key is computed across all of its members, so a
// set never splits up and moves as one card.

export const SORT_KEYS = [
  'recent', 'oldest', 'name', 'name-desc', 'category',
  'last-cooked', 'not-cooked', 'most-cooked', 'best-rated', 'favourites', 'time',
]
export const DEFAULT_SORT = 'recent'

const SORT_STORAGE_KEY = 'mr_recipe_sort_v1'
const LINKED_FIRST_STORAGE_KEY = 'mr_recipes_linked_first_v1'
const GROUPED_STORAGE_KEY = 'mr_recipes_grouped_v1'

export function isSortKey(value) {
  return SORT_KEYS.includes(value)
}

const collator = (a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: 'base', numeric: true })
const time = value => { const n = new Date(value).getTime(); return Number.isFinite(n) ? n : 0 }
const stat = (cookCounts, recipe) => cookCounts?.[recipe.id] || {}

/** The category a linked set is filed under: its members' most common one. */
export function groupCategory(members) {
  const counts = new Map()
  for (const recipe of members) {
    const category = recipe.category?.trim()
    if (category) counts.set(category, (counts.get(category) || 0) + 1)
  }
  return [...counts].sort(([first, countFirst], [second, countSecond]) =>
    countSecond - countFirst || collator(first, second)
  )[0]?.[0] || ''
}

function members(entry) {
  return entry.group ? entry.members : [entry.recipe]
}

function entryName(entry) {
  return entry.group ? entry.group.name || '' : entry.recipe.title || ''
}

function entryId(entry) {
  return entry.group ? entry.group.id : entry.recipe.id
}

// Each key returns a number (smaller sorts first) or null when the entry has
// no value for it. Nulls always sort last, whatever the direction.
const KEYS = {
  recent: (entry) => -Math.max(...members(entry).map(r => time(r.created_at))),
  oldest: (entry) => Math.min(...members(entry).map(r => time(r.created_at))),
  'last-cooked': (entry, cook) => {
    const dates = members(entry).map(r => stat(cook, r).lastCooked).filter(Boolean).sort()
    return dates.length ? -time(dates[dates.length - 1]) : null
  },
  // Never cooked first, then the longest ago.
  'not-cooked': (entry, cook) => {
    const dates = members(entry).map(r => stat(cook, r).lastCooked).filter(Boolean).sort()
    return dates.length ? time(dates[dates.length - 1]) : Number.NEGATIVE_INFINITY
  },
  'most-cooked': (entry, cook) => {
    const total = members(entry).reduce((sum, r) => sum + (stat(cook, r).count || 0), 0)
    return total ? -total : null
  },
  'best-rated': (entry, cook) => {
    const rated = members(entry).filter(r => (stat(cook, r).up || 0) + (stat(cook, r).down || 0) > 0)
    if (!rated.length) return null
    return -rated.reduce((sum, r) => sum + (stat(cook, r).up || 0) - (stat(cook, r).down || 0), 0)
  },
  favourites: (entry) => (members(entry).some(r => r.wishlist) ? 0 : 1),
  time: (entry) => {
    const minutes = members(entry).map(r => r.total_minutes).filter(m => Number.isFinite(m) && m > 0)
    return minutes.length ? Math.min(...minutes) : null
  },
}

/** Comparator for list entries under the given sort key. Ties fall back to name, then id. */
export function entryComparator(sortBy, cookCounts) {
  const keyOf = KEYS[sortBy]
  return (a, b) => {
    if (keyOf) {
      const first = keyOf(a, cookCounts)
      const second = keyOf(b, cookCounts)
      if (first !== second) {
        if (first === null) return 1
        if (second === null) return -1
        return first < second ? -1 : 1
      }
    }
    const byName = collator(entryName(a), entryName(b)) * (sortBy === 'name-desc' ? -1 : 1)
    return byName || collator(entryId(a), entryId(b))
  }
}

/**
 * Turns the filtered recipes into the sections the list renders.
 *
 * - `visibleRecipes`: recipes that passed search, filters and collection.
 * - `allRecipes`: every recipe, so a linked card always lists all its members.
 * - `recipeGroups`: the linked sets.
 * - `showGrouped`: collapse linked recipes into one card each.
 * - `linkedFirst`: put those cards before single recipes, within the whole list
 *   or, when sorting by category, within each category.
 * - `mergeMode`: linked sets are listed separately in `existingGroups`.
 *
 * Returns { sections: [[category, entries]], existingGroups }. Outside the
 * category sort there is a single section with the empty category.
 */
export function buildSections({ visibleRecipes, allRecipes, recipeGroups = [], sortBy, cookCounts, showGrouped, linkedFirst = false, mergeMode = false }) {
  const groupById = new Map(recipeGroups.map(group => [group.id, group]))
  const membersByGroup = new Map()
  for (const recipe of allRecipes) {
    if (!recipe.group_id) continue
    const list = membersByGroup.get(recipe.group_id) || []
    list.push(recipe)
    membersByGroup.set(recipe.group_id, list)
  }
  const visibleCount = new Map()
  for (const recipe of visibleRecipes) {
    if (recipe.group_id) visibleCount.set(recipe.group_id, (visibleCount.get(recipe.group_id) || 0) + 1)
  }

  const seen = new Set()
  const entries = []
  const existingGroups = []
  for (const recipe of visibleRecipes) {
    const group = showGrouped ? groupById.get(recipe.group_id) : null
    if (!group) { entries.push({ recipe }); continue }
    if (seen.has(group.id)) continue
    seen.add(group.id)
    const groupMembers = membersByGroup.get(group.id) || []
    if (mergeMode) { existingGroups.push({ group, members: groupMembers }); continue }
    entries.push({ group, members: groupMembers, matched: visibleCount.get(group.id) || 0 })
  }

  const compare = entryComparator(sortBy === 'category' ? 'name' : sortBy, cookCounts)
  const byCategory = new Map()
  for (const entry of entries) {
    const category = sortBy !== 'category' ? ''
      : entry.group ? groupCategory(entry.members) : entry.recipe.category?.trim() || ''
    const list = byCategory.get(category) || []
    list.push(entry)
    byCategory.set(category, list)
  }

  const sections = [...byCategory]
    .sort(([first], [second]) => Number(!first) - Number(!second) || collator(first, second))
    .map(([category, list]) => {
      list.sort(compare)
      if (linkedFirst && showGrouped) {
        list = [...list.filter(entry => entry.group), ...list.filter(entry => !entry.group)]
      }
      return [category, list]
    })
  return { sections, existingGroups }
}

// ---- remembered choices (device-local, like the palette and Home icon) ----

function readStorage(storage, key) {
  try { return storage.getItem(key) } catch { return null }
}
function writeStorage(storage, key, value) {
  try { storage.setItem(key, value) } catch { /* storage unavailable: choice just isn't remembered */ }
}
const defaultStorage = () => (typeof localStorage === 'undefined' ? { getItem: () => null, setItem: () => {} } : localStorage)

export function loadSortPrefs(storage = defaultStorage()) {
  const sort = readStorage(storage, SORT_STORAGE_KEY)
  return {
    sortBy: isSortKey(sort) ? sort : DEFAULT_SORT,
    linkedFirst: readStorage(storage, LINKED_FIRST_STORAGE_KEY) === 'true',
    groupedView: readStorage(storage, GROUPED_STORAGE_KEY) === 'true',
  }
}

export function saveSortPrefs({ sortBy, linkedFirst, groupedView }, storage = defaultStorage()) {
  if (sortBy !== undefined) writeStorage(storage, SORT_STORAGE_KEY, isSortKey(sortBy) ? sortBy : DEFAULT_SORT)
  if (linkedFirst !== undefined) writeStorage(storage, LINKED_FIRST_STORAGE_KEY, String(!!linkedFirst))
  if (groupedView !== undefined) writeStorage(storage, GROUPED_STORAGE_KEY, String(!!groupedView))
}
