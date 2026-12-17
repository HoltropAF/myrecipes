// Tag vocabularies: meal types, diets and allergen labels,
// matched with Dutch and English patterns.

export const ALLERGEN_LABELS = {
  meat: 'Meat', fish: 'Fish', shellfish: 'Shellfish',
  dairy: 'Dairy', gluten: 'Gluten', egg: 'Egg', nuts: 'Nuts',
}

export const DIET_TAGS = [
  { key: 'vegan', label: 'Vegan', field: 'is_vegan' },
  { key: 'vegetarian', label: 'Vegetarian', field: 'is_vegetarian' },
  { key: 'pescatarian', label: 'Pescatarian', field: 'is_pescatarian_or_better' },
]

// Meal-type buckets, inferred from category/subcategory naming already in use.
export const MEAL_TYPES = [
  { key: 'breakfast', label: 'Breakfast', match: (r) => /breakfast|brunch/i.test(r.category || '') },
  { key: 'lunch', label: 'Lunch', match: (r) => /soup|salad|sandwich/i.test(`${r.category} ${r.subcategory}`) },
  { key: 'dinner', label: 'Dinner', match: (r) => /main dish/i.test(r.category || '') },
  { key: 'side', label: 'Side', match: (r) => /side/i.test(r.category || '') },
  { key: 'dessert', label: 'Dessert', match: (r) => /dessert|baking/i.test(r.category || '') },
  { key: 'snack', label: 'Snack', match: (r) => /appetizer|snack/i.test(r.category || '') },
  { key: 'drink', label: 'Drink', match: (r) => /drink/i.test(r.category || '') },
]
