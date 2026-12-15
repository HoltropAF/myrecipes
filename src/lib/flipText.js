// The ingredient line on the back of a recipe card: names only, in order,
// de-duplicated, as one comma-separated sentence the card can clamp.

export function ingredientSummary(groups) {
  const seen = new Set()
  const names = []
  for (const group of Array.isArray(groups) ? groups : []) {
    for (const item of Array.isArray(group?.items) ? group.items : []) {
      const name = String(item?.name || '').trim()
      const key = name.toLowerCase()
      if (name && !seen.has(key)) { seen.add(key); names.push(name) }
    }
  }
  return names.join(', ')
}
