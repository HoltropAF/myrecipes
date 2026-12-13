// Rules for renaming and deleting a user's collections ("Dopamine Menu",
// "Weeknight", …), kept free of React so they can be tested.

export const COLLECTION_NAME_MAX = 40

// The Home/Recipes "Dopamine Menu" shelf finds its collection by this name
// (in both languages), so that one collection keeps its name. Its emoji can
// still be changed.
const DOPAMINE_MENU_NAME = 'dopamine menu'

const normalise = value => String(value ?? '').replace(/\s+/g, ' ').trim()
const same = (a, b) => normalise(a).toLowerCase() === normalise(b).toLowerCase()

export function isDopamineMenu(collection) {
  return same(collection?.name, DOPAMINE_MENU_NAME)
}

/**
 * Checks a new collection name.
 * Returns { ok, name, error } where error is null, 'empty', 'tooLong',
 * 'duplicate' or 'locked' (the Dopamine Menu keeps its name).
 */
export function validateCollectionName(rawName, collections = [], current = null) {
  const name = normalise(rawName)
  if (!name) return { ok: false, name, error: 'empty' }
  if (name.length > COLLECTION_NAME_MAX) return { ok: false, name, error: 'tooLong' }
  if (current && isDopamineMenu(current) && !same(name, current.name)) return { ok: false, name, error: 'locked' }
  if (collections.some(other => other.id !== current?.id && same(other.name, name))) return { ok: false, name, error: 'duplicate' }
  return { ok: true, name, error: null }
}

/** The fields that actually changed, or null when there is nothing to save. */
export function collectionChanges(collection, { name, emoji }) {
  const patch = {}
  const cleanName = normalise(name)
  if (cleanName && cleanName !== collection.name) patch.name = cleanName
  if (emoji && emoji !== collection.emoji) patch.emoji = emoji
  return Object.keys(patch).length ? patch : null
}

/** How many recipes sit in a collection, for the delete confirmation. */
export function collectionRecipeCount(collection, collectionRecipeMap = {}) {
  return (collectionRecipeMap[collection.id] || new Set()).size
}
