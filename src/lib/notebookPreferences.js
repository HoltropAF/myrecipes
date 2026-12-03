export const MAX_FRIDGE_RECIPES = 6

export function readNotebook(scope) {
  try {
    const saved = JSON.parse(localStorage.getItem('mr-notebook-v1:' + scope))
    return {
      heading: typeof saved?.heading === 'string' ? saved.heading : '',
      foodItems: Array.isArray(saved?.foodItems) ? saved.foodItems.filter(item => typeof item?.id === 'string' && typeof item?.title === 'string').slice(0, MAX_FRIDGE_RECIPES) : [],
      recipeIds: Array.isArray(saved?.recipeIds)
        ? [...new Set(saved.recipeIds.filter(id => typeof id === 'string'))].slice(0, MAX_FRIDGE_RECIPES)
        : [],
    }
  } catch {
    return { heading: '', recipeIds: [], foodItems: [] }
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
