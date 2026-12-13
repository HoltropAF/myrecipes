const rules = [
  ['onigiri', ['onigiri', 'omusubi', 'japanese rice balls'], [
    [['short grain rice', 'sushi rice'], ['nori'], ['umeboshi', 'furikake']],
  ]],
  ['gyoza', ['gyoza', 'potstickers', 'japanese dumplings'], [
    [['gyoza wrappers', 'potsticker wrappers'], ['cabbage', 'garlic chives']],
    [['dumpling wrappers'], ['cabbage'], ['ground pork', 'ground chicken']],
  ]],
  ['tacos', ['tacos', 'taco', 'al pastor'], [
    [['corn tortillas', 'flour tortillas'], ['pork'], ['pineapple', 'achiote']],
    [['corn tortillas'], ['lime'], ['cilantro', 'coriander leaves'], ['fish', 'beans', 'beef', 'chicken']],
  ]],
  ['pasta', ['farfalle', 'bow tie pasta', 'pesto pasta'], [
    [['pasta', 'farfalle'], ['pesto']],
    [['pasta', 'farfalle'], ['basil'], ['parmesan'], ['pine nuts']],
  ]],
  ['rolls', ['fresh spring rolls', 'summer rolls', 'goi cuon', 'fresh rolls'], [
    [['rice paper'], ['rice vermicelli'], ['shrimp', 'prawns', 'tofu'], ['mint', 'lettuce']],
  ]],
  ['focaccia', ['caprese focaccia', 'focaccia sandwich', 'caprese sandwich'], [
    [['focaccia'], ['tomato', 'tomatoes'], ['mozzarella']],
    [['bread'], ['tomato', 'tomatoes'], ['mozzarella'], ['basil']],
  ]],
  ['pancakes', ['pancakes', 'pancake'], [
    [['pancake mix'], ['blueberries', 'maple syrup']],
    [['flour'], ['eggs', 'egg'], ['baking powder'], ['blueberries', 'maple syrup']],
  ]],
  ['bramble', ['blackberry bramble', 'bramble cocktail'], [
    [['gin'], ['lemon juice'], ['blackberries', 'creme de mure']],
  ]],
]

const normalize = value => ' ' + (value || '').normalize('NFD')
  .replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' '

export function recipeArt(recipe) {
  const title = normalize(recipe?.title)
  const named = rules.filter(([, names]) => names.some(name => title.includes(normalize(name))))
  if (named.length === 1) return named[0][0]

  const ingredients = (recipe?.ingredients || []).flatMap(group =>
    (group?.items || []).map(item => normalize(item?.name))
  )
  const ranked = (named.length ? named : rules).map(([art, , combinations]) => ({
    art,
    score: Math.max(0, ...combinations.filter(combination => combination.every(alternatives =>
      alternatives.some(term => ingredients.some(ingredient => ingredient.includes(normalize(term))))
    )).map(combination => combination.length)),
  })).sort((a, b) => b.score - a.score)
  return ranked[0]?.score > (ranked[1]?.score || 0) ? ranked[0].art : 'onigiri'
}
