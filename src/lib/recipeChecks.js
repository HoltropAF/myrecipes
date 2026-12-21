// Looks for gaps in recipes that were read from a template or zip. Gaps are not
// errors (the app still imports the recipe), but an import that leaves the Info tab
// empty or amounts blank is a poor import, so the command line tools list them.

import { CATEGORY_ICONS } from './categories.js'

export const KNOWN_CATEGORIES = Object.keys(CATEGORY_ICONS).filter(name => name !== 'Household')

export function completenessWarnings(recipes) {
  const warnings = []
  for (const recipe of recipes || []) {
    const name = recipe.title || 'A recipe'
    const warn = message => warnings.push(`${name}: ${message}`)
    if (!recipe.servings) warn('no servings. Fill it in; if the source has none, estimate it and say so in NOTES.')
    if (!recipe.total_minutes) warn('no total time. Fill it in; if the source has none, estimate it and say so in NOTES.')
    if (!recipe.category) warn(`no category. Use one of: ${KNOWN_CATEGORIES.join(', ')}.`)
    else if (!KNOWN_CATEGORIES.includes(recipe.category)) warn(`category "${recipe.category}" is not one the app uses. Use one of: ${KNOWN_CATEGORIES.join(', ')}.`)
    if (!recipe.photo_url && !recipe.photo_file) warn('no picture.')
    if (recipe.source && !/^https?:\/\/\S+$/i.test(recipe.source) && /https?:\/\//i.test(recipe.source)) {
      warn('the source has words after the link. Keep just the link.')
    }
    const blank = (recipe.ingredients || []).flatMap(group => group.items || [])
      .filter(item => item.amount == null && item.unit)
    if (blank.length) warn(`${blank.length} ingredient(s) have a unit but no amount (${blank.slice(0, 3).map(item => item.name).join(', ')}${blank.length > 3 ? ', …' : ''}). Fill the amount in; if the source has none, estimate it and mark it "estimated" in the ingredient note.`)
  }
  return warnings
}
