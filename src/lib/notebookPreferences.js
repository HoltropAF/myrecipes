export const MAX_FRIDGE_RECIPES = 6

export function readNotebook(scope) {
  try {
    const saved = JSON.parse(localStorage.getItem('mr-notebook-v1:' + scope))
    return {
      ingredients: typeof saved?.ingredients === 'string' ? saved.ingredients : '',
      heading: typeof saved?.heading === 'string' ? saved.heading : '',
      foodItems: Array.isArray(saved?.foodItems) ? saved.foodItems.filter(item => typeof item?.id === 'string' && typeof item?.title === 'string').slice(0, MAX_FRIDGE_RECIPES) : [],
      recipeIds: Array.isArray(saved?.recipeIds)
        ? [...new Set(saved.recipeIds.filter(id => typeof id === 'string'))].slice(0, MAX_FRIDGE_RECIPES)
        : [],
    }
  } catch {
    return { heading: '', ingredients: '', recipeIds: [], foodItems: [] }
  }
}

export function saveNotebook(scope, changes) {
  try {
    localStorage.setItem('mr-notebook-v1:' + scope, JSON.stringify({ ...readNotebook(scope), ...changes }))
    return true
  } catch {
    return false
  }
}

export function addRecipeToNotebook(scope, recipeId, replacementId) {
  const { recipeIds, foodItems } = readNotebook(scope)
  if (recipeIds.includes(recipeId)) return 'saved'
  const full = recipeIds.length + foodItems.length >= MAX_FRIDGE_RECIPES
  if (full && ![...recipeIds, ...foodItems.map(item => item.id)].includes(replacementId)) return 'full'

  const nextIds = full ? recipeIds.filter(id => id !== replacementId) : recipeIds
  const nextFoods = full ? foodItems.filter(item => item.id !== replacementId) : foodItems
  return saveNotebook(scope, { recipeIds: [...nextIds, recipeId], foodItems: nextFoods }) ? 'saved' : 'error'
}
