// Finds recipes in the cookbook that match what someone is typing.
// Used for the suggestions under the fridge boxes on Home.

const plain = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

// Titles that start with the words come first, then titles that contain them.
// Recipes in `excludeIds` (already on the list) are left out.
export function matchRecipes(recipes, query, excludeIds = [], limit = 5) {
  const needle = plain(query)
  if (!needle) return []
  const skip = new Set(excludeIds)
  const starts = []
  const contains = []
  for (const recipe of recipes || []) {
    if (!recipe?.title || skip.has(recipe.id)) continue
    const title = plain(recipe.title)
    const at = title.indexOf(needle)
    if (at === 0) starts.push(recipe)
    else if (at > 0) contains.push(recipe)
  }
  return [...starts, ...contains].slice(0, limit)
}
