// Data and matching for the Explore tab in Meal Prep: vegetables with their
// season, herbs that suit them, and cuisines. Texts live in i18nFun/explore.js.
// Everything here is pure, so it can be tested.

// `from` and `to` are months (1-12, may wrap past December) for vegetables grown
// in the Netherlands, stored ones included. Calendars differ by a month or so.
export const PRODUCE = [
  { key: 'pumpkin', from: 9, to: 12, herbs: ['sage', 'nutmeg', 'thyme', 'ginger', 'coriander'], match: /pompoen|pumpkin|butternut|hokkaido/, not: /pompoenpit|pumpkin (seed|spice)|zaad/ },
  { key: 'beet', from: 7, to: 3, herbs: ['dill', 'thyme', 'sage'], match: /\b(rode |gele )?biet(en|jes?)?\b|beetroot|\bbeets?\b/, not: /suikerbiet|sugar beet/ },
  { key: 'celeriac', from: 9, to: 4, herbs: ['thyme', 'parsley', 'nutmeg'], match: /knolselderij|celeriac/ },
  { key: 'kale', from: 10, to: 3, herbs: ['nutmeg', 'chilli'], match: /boerenkool|palmkool|\bkale\b|cavolo nero/ },
  { key: 'carrot', from: 9, to: 3, herbs: ['ginger', 'coriander', 'dill', 'thyme'], match: /wortel|peen\b|carrot/, not: /peterseliewortel|wortelpeterselie/ },
  { key: 'sprout', from: 10, to: 3, herbs: ['nutmeg', 'thyme'], match: /\bspruit(en|jes)\b|brussels? sprout/ },
  { key: 'leek', from: 8, to: 4, herbs: ['thyme', 'nutmeg', 'parsley', 'dill'], match: /\bprei(?!sel)|\bleeks?\b/ },
  { key: 'parsnip', from: 10, to: 3, herbs: ['thyme', 'rosemary', 'nutmeg'], match: /pastinaa?k|parsnip/ },
  { key: 'chicory', from: 10, to: 4, herbs: ['nutmeg', 'thyme'], match: /witlof|witloof|chicory|belgian endive/ },
  { key: 'lambs', from: 10, to: 3, herbs: ['parsley', 'dill'], match: /veldsla|lamb.?s lettuce|corn salad/ },
  { key: 'asparagus', from: 4, to: 6, herbs: ['parsley', 'nutmeg', 'dill'], match: /asperge|asparagus/ },
  { key: 'spinach', from: 4, to: 10, herbs: ['nutmeg', 'dill', 'basil'], match: /spinazie|spinach/ },
  { key: 'cauliflower', from: 6, to: 11, herbs: ['nutmeg', 'coriander', 'chilli'], match: /bloemkool|cauliflower/ },
  { key: 'tomato', from: 7, to: 10, herbs: ['basil', 'thyme', 'bay'], match: /tomaa?t|tomato/, not: /puree|paste|ketchup|passata|blokjes|blik|canned|tinned|zongedroogd|zontomaa?t|sun.?dried/ },
  { key: 'courgette', from: 6, to: 10, herbs: ['basil', 'mint', 'thyme'], match: /courgette|zucchini/ },
  { key: 'broccoli', from: 6, to: 11, herbs: ['chilli', 'nutmeg'], match: /broccoli/ },
]

export const HERBS = [
  { key: 'sage', match: /\bsalie|\bsage\b/ },
  { key: 'thyme', match: /tijm|\bthyme/ },
  { key: 'nutmeg', match: /muskaat|nutmeg/ },
  { key: 'ginger', match: /\bgember|\bginger/, not: /ginger ?(ale|beer)|gemberbier/ },
  { key: 'coriander', match: /koriander|coriander|cilantro|ketoembar/ },
  { key: 'dill', match: /\bdille?\b/ },
  { key: 'parsley', match: /peterselie|parsley/, not: /wortel|parsley root/ },
  { key: 'rosemary', match: /rozemarijn|rosemary/ },
  { key: 'basil', match: /basilicum|\bbasil\b/ },
  { key: 'mint', match: /\bmunt\b|\bmuntblaad|\bmint\b/ },
  { key: 'bay', match: /laurier|bay lea(f|ves)/ },
  { key: 'chilli', match: /chil(l)?i|(rode|spaanse) pepers?\b|cayenne|(serrano|arbol|ancho|guajillo) pepper/ },
]

// A recipe belongs to a cuisine through a tag ("Korean", "Koreaans"). Without
// such a tag, well-known dish names in the title decide, then the tagline.
export const CUISINES = [
  { key: 'korean', photo: '/demo/demo-rabokki.jpg', tag: /^(korean|koreaans)$/, dish: /rabokki|tteokbokki|bibimbap|bulgogi|kimchi|namul|japchae|\bkorea/, herbs: ['ginger', 'chilli'], produce: ['carrot', 'spinach'] },
  { key: 'indonesian', photo: '/demo/demo-rundvlees.jpg', tag: /^(indonesian|indonesisch|indisch)$/, dish: /\bnasi\b|\bbami\b|rendang|\bsate\b|\bgado|\bsambal|\bayam\b|rijsttafel|\bindonesi|\bindisch/, herbs: ['ginger', 'nutmeg', 'coriander', 'chilli', 'bay'], produce: ['carrot', 'cauliflower', 'spinach'] },
  { key: 'japanese', photo: '/demo/demo-gyoza.jpg', tag: /^(japanese|japans)$/, dish: /ramen|gyoza|okonomiyaki|sushi|\budon|\bsoba\b|teriyaki|katsu|onigiri|donburi|tempura|yakitori|\bmiso|\bjapan/, herbs: ['ginger', 'chilli'], produce: ['pumpkin', 'carrot', 'leek'] },
  { key: 'italian', photo: '/demo/demo-lasagne.jpg', tag: /^(italian|italiaans)$/, dish: /lasagn|risotto|\bpasta|spaghetti|tagliatelle|carbonara|bolognese|\bpizza|gnocchi|bruschetta|caprese|carpaccio|tiramisu|focaccia|minestrone|\bitalia/, herbs: ['basil', 'sage', 'rosemary', 'thyme', 'parsley', 'nutmeg', 'bay', 'chilli', 'mint'], produce: ['pumpkin', 'chicory', 'tomato', 'courgette'] },
  { key: 'mexican', photo: '/demo/demo-birriataco.jpg', tag: /^(mexican|mexicaans)$/, dish: /\btaco|birria|burrito|enchilada|quesadilla|guacamole|fajita|\bnacho|\bmexic/, herbs: ['coriander', 'chilli', 'bay'], produce: ['pumpkin', 'tomato'] },
  { key: 'dutch', photo: null, tag: /^(dutch|nederlands|hollands)$/, dish: /stamppot|hutspot|erwtensoep|\bsnert|hachee|boerenkool|zuurkool|pannenkoek|poffertje|kroket|bitterbal|oliebol|speculaas|appeltaart|\bnederlands|\bhollandse pot|\bdutch\b/, herbs: ['nutmeg', 'thyme', 'parsley', 'bay', 'dill'], produce: ['kale', 'parsnip', 'carrot', 'sprout', 'leek', 'chicory', 'asparagus'] },
]

const plain = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const byKey = list => new Map(list.map(item => [item.key, item]))
const PRODUCE_BY_KEY = byKey(PRODUCE)
const CUISINE_BY_KEY = byKey(CUISINES)

export const produceFor = key => PRODUCE_BY_KEY.get(key)
export const cuisineFor = key => CUISINE_BY_KEY.get(key)

/** Is this vegetable in season in `month` (1-12)? */
export function inSeason(item, month) {
  return item.from <= item.to
    ? month >= item.from && month <= item.to
    : month >= item.from || month <= item.to
}

export const produceInSeason = month => PRODUCE.filter(item => inSeason(item, month))
/** A month's vegetables, split into just started, in full season and nearly over. */
export function seasonGroups(month) {
  const items = produceInSeason(month)
  return [
    { key: 'ending', items: items.filter(item => item.to === month) },
    { key: 'starting', items: items.filter(item => item.from === month) },
    { key: 'full', items: items.filter(item => item.from !== month && item.to !== month) },
  ].filter(group => group.items.length)
}
export const produceWithHerb = herb => PRODUCE.filter(item => item.herbs.includes(herb))

function cuisineOf(recipe) {
  const tags = (recipe.tags || []).map(plain)
  const tagged = CUISINES.filter(cuisine => tags.some(tag => cuisine.tag.test(tag)))
  if (tagged.length) return tagged.map(cuisine => cuisine.key)
  const named = words => CUISINES.filter(cuisine => cuisine.dish.test(plain(words))).map(cuisine => cuisine.key)
  // The title wins: a tagline often compares ("a Japanese pannenkoek").
  const byTitle = named(recipe.title)
  return byTitle.length ? byTitle : named(recipe.tagline)
}

/** The vegetable, herb and cuisine keys that apply to one recipe. */
export function recipeKeys(recipe) {
  if (!recipe || recipe.category === 'Household') return { ingredients: new Set(), cuisines: [] }
  const names = (recipe.ingredients || []).flatMap(group => group?.items || []).map(item => plain(item?.name)).filter(Boolean)
  const ingredients = new Set([...PRODUCE, ...HERBS]
    .filter(entry => names.some(name => entry.match.test(name) && !entry.not?.test(name)))
    .map(entry => entry.key))
  return { ingredients, cuisines: cuisineOf(recipe) }
}

/** Map of vegetable, herb or cuisine key to the recipes that go with it. */
export function indexRecipes(recipes) {
  const index = new Map()
  for (const recipe of recipes || []) {
    const { ingredients, cuisines } = recipeKeys(recipe)
    for (const key of [...ingredients, ...cuisines]) {
      if (!index.has(key)) index.set(key, [])
      index.get(key).push(recipe)
    }
  }
  return index
}

/**
 * Up to three herbs that suit a vegetable in this recipe and are not in it yet.
 * For a recipe with a known cuisine only herbs from that cuisine are offered, so
 * a bowl of ramen is not told to add dill. Null when there is nothing to say.
 */
export function herbTip(recipe, month) {
  const { ingredients, cuisines } = recipeKeys(recipe)
  const used = PRODUCE.filter(item => ingredients.has(item.key))
    .sort((a, b) => inSeason(b, month) - inSeason(a, month))
  for (const item of used) {
    const herbs = item.herbs.filter(herb => !ingredients.has(herb)
      && (!cuisines.length || cuisines.some(key => CUISINE_BY_KEY.get(key).herbs.includes(herb))))
    if (herbs.length) return { produce: item.key, herbs: herbs.slice(0, 3) }
  }
  return null
}
