// Data and matching for the Explore tab in Meal Prep: vegetables and fruit with
// their season, herbs that suit them, and cuisines. What it says about each of
// them is in exploreContent.js.
// Everything here is pure, so it can be tested.

// `from` and `to` are months (1-12, may wrap past December) for produce grown
// in the Netherlands, stored ones included. Calendars differ by a month or so.
// A name is matched together with its unit ("paprika [tl]"), which tells the
// vegetable from the powder and fresh corn from a tin.
const POWDER = /poeder|powder|smoked|gerookte?|pimenton|\[(tl|el|tsp|tbsp|theelepel|eetlepel|snufje)/

export const PRODUCE = [
  { key: 'pumpkin', from: 9, to: 12, herbs: ['sage', 'nutmeg', 'thyme', 'cinnamon', 'ginger', 'coriander'], match: /pompoen|pumpkin|butternut|hokkaido/, not: /pompoenpit|pumpkin (seed|spice)|zaad/ },
  { key: 'beet', from: 7, to: 3, herbs: ['dill', 'thyme', 'cumin', 'sage'], match: /\b(rode |gele )?biet(en|jes?)?\b|beetroot|\bbeets?\b/, not: /suikerbiet|sugar beet/ },
  { key: 'celeriac', from: 9, to: 4, herbs: ['thyme', 'parsley', 'nutmeg', 'chives'], match: /knolselderij|celeriac/ },
  { key: 'kale', from: 10, to: 3, herbs: ['nutmeg', 'chilli', 'paprika'], match: /boerenkool|palmkool|\bkale\b|cavolo nero/ },
  { key: 'carrot', from: 9, to: 3, herbs: ['cumin', 'ginger', 'coriander', 'dill', 'thyme'], match: /wortel|peen\b|carrot/, not: /peterseliewortel|wortelpeterselie/ },
  { key: 'sprout', from: 10, to: 3, herbs: ['nutmeg', 'thyme', 'chilli'], match: /\bspruit(en|jes)\b|brussels? sprout/ },
  { key: 'leek', from: 8, to: 4, herbs: ['thyme', 'nutmeg', 'parsley', 'tarragon', 'dill'], match: /\bprei(?!sel)|\bleeks?\b/ },
  { key: 'parsnip', from: 10, to: 3, herbs: ['thyme', 'rosemary', 'nutmeg', 'cumin'], match: /pastinaa?k|parsnip/ },
  { key: 'chicory', from: 10, to: 4, herbs: ['nutmeg', 'thyme', 'chives'], match: /witlof|witloof|chicory|belgian endive/ },
  { key: 'lambs', from: 10, to: 3, herbs: ['chives', 'parsley', 'dill'], match: /veldsla|lamb.?s lettuce|corn salad/ },
  { key: 'redcabbage', from: 9, to: 3, herbs: ['cloves', 'cinnamon', 'bay', 'staranise'], match: /rode ?kool|red cabbage/ },
  { key: 'cabbage', from: 9, to: 3, herbs: ['cumin', 'dill', 'chilli', 'ginger'], match: /witte ?kool|spitskool|savooie|chinese kool|\bkool\b|cabbage/, not: /rode ?kool|red cabbage/ },
  { key: 'jartichoke', from: 11, to: 3, herbs: ['thyme', 'rosemary', 'parsley'], match: /aardpe(er|ren)|jerusalem artichoke|topinamb/ },
  { key: 'asparagus', from: 4, to: 6, herbs: ['chives', 'parsley', 'nutmeg', 'tarragon', 'dill'], match: /asperge|asparagus/ },
  { key: 'spinach', from: 4, to: 10, herbs: ['nutmeg', 'dill', 'cumin', 'basil'], match: /spinazie|spinach/ },
  { key: 'radish', from: 4, to: 10, herbs: ['chives', 'dill', 'mint'], match: /radijs|radish/ },
  { key: 'peas', from: 6, to: 7, herbs: ['mint', 'tarragon', 'basil'], match: /doperw|sugar ?snap|peultjes|\bpeas\b/, not: /chick ?peas|split peas/ },
  { key: 'broadbeans', from: 5, to: 7, herbs: ['mint', 'thyme', 'parsley'], match: /tuinbo(on|nen)|broad beans?|fava/ },
  { key: 'cauliflower', from: 6, to: 11, herbs: ['cumin', 'turmeric', 'nutmeg', 'coriander', 'chilli'], match: /bloemkool|cauliflower/ },
  { key: 'broccoli', from: 6, to: 11, herbs: ['chilli', 'nutmeg', 'ginger'], match: /broccoli/ },
  { key: 'courgette', from: 6, to: 10, herbs: ['basil', 'mint', 'thyme', 'oregano'], match: /courgette|zucchini/ },
  { key: 'endive', from: 6, to: 10, herbs: ['nutmeg', 'chives'], match: /andijvie|\bendive|escarole/, not: /belgian/ },
  { key: 'fennel', from: 6, to: 10, herbs: ['dill', 'thyme', 'saffron'], match: /venkel|fennel/, not: /zaad|seed/ },
  { key: 'kohlrabi', from: 6, to: 10, herbs: ['dill', 'chives', 'nutmeg'], match: /koolrabi|kohlrabi/ },
  { key: 'greenbeans', from: 7, to: 9, herbs: ['oregano', 'thyme', 'chilli'], match: /sperziebo|haricots? vert|snijbo|green beans?|french beans?/ },
  { key: 'cucumber', from: 6, to: 9, herbs: ['dill', 'mint', 'coriander'], match: /komkommer|cucumber/ },
  { key: 'tomato', from: 7, to: 10, herbs: ['basil', 'oregano', 'thyme'], match: /tomaa?t|tomato/, not: /puree|paste|ketchup|passata|blokjes|blik|canned|tinned|zongedroogd|zontomaa?t|sun.?dried/ },
  { key: 'pepper', from: 7, to: 10, herbs: ['oregano', 'cumin', 'basil', 'thyme'], match: /paprika|bell pepper|(red|green|yellow) peppers?\b/, not: POWDER },
  { key: 'aubergine', from: 7, to: 10, herbs: ['cumin', 'oregano', 'mint', 'basil'], match: /aubergine|eggplant/ },
  { key: 'corn', from: 8, to: 10, herbs: ['coriander', 'chilli', 'paprika'], match: /\bmais(kol(f|ven))?\b|sweet ?corn|corn on the cob|corn kernels/, not: /tortilla|zetmeel|chips|\[blik|\[can/ },
  { key: 'rhubarb', fruit: true, from: 4, to: 6, herbs: ['ginger', 'cinnamon', 'cardamom'], match: /rabarber|rhubarb/ },
  { key: 'strawberry', fruit: true, from: 6, to: 8, herbs: ['basil', 'mint'], match: /aardbei|strawberr/ },
  { key: 'cherry', fruit: true, from: 6, to: 7, herbs: ['cinnamon', 'staranise'], match: /\bkers(en)?\b|\bcherr(y|ies)\b/, not: /tomat|brandy/ },
  { key: 'raspberry', fruit: true, from: 6, to: 9, herbs: ['mint'], match: /frambo[oz]|raspberr/, not: /azijn|vinegar/ },
  { key: 'blueberry', fruit: true, from: 7, to: 9, herbs: ['cinnamon', 'mint'], match: /blauwe bes|bosbes|blueberr/ },
  { key: 'plum', fruit: true, from: 7, to: 9, herbs: ['cinnamon', 'staranise', 'cardamom'], match: /\bpruim|\bplums?\b/, not: /tomat|gedroogd|sauce/ },
  { key: 'apple', fruit: true, from: 9, to: 3, herbs: ['cinnamon', 'cloves', 'cardamom'], match: /\bappel(s|tjes?)?\b|\bapples?\b/, not: /azijn|sap|stroop|cider|vinegar|juice|sauce/ },
  { key: 'pear', fruit: true, from: 9, to: 3, herbs: ['cinnamon', 'staranise', 'ginger', 'cardamom'], match: /\bpe(er|ren)\b|\bpears?\b/ },
]

export const HERBS = [
  { key: 'sage', match: /\bsalie|\bsage\b/ },
  { key: 'thyme', match: /tijm|\bthyme/ },
  { key: 'rosemary', match: /rozemarijn|rosemary/ },
  { key: 'parsley', match: /peterselie|parsley/, not: /wortel|parsley root/ },
  { key: 'basil', match: /basilicum|\bbasil\b/ },
  { key: 'mint', match: /\bmunt\b|\bmuntblaad|\bmint\b/ },
  { key: 'coriander', match: /koriander|coriander|cilantro|ketoembar/ },
  { key: 'dill', match: /\bdille?\b/ },
  { key: 'chives', match: /bieslook|\bchives?\b/ },
  { key: 'tarragon', match: /\bdragon\b|tarragon/ },
  { key: 'oregano', match: /oregano/ },
  { key: 'bay', match: /laurier|bay lea(f|ves)/ },
  { key: 'lemongrass', match: /citroengras|lemon ?grass|\bsereh/ },
  { key: 'nutmeg', spice: true, match: /muskaat|nutmeg/ },
  { key: 'ginger', spice: true, match: /\bgember|\bginger/, not: /ginger ?(ale|beer)|gemberbier/ },
  { key: 'chilli', spice: true, match: /chil(l)?i|(rode|spaanse) pepers?\b|cayenne|(serrano|arbol|ancho|guajillo) pepper/ },
  { key: 'cumin', spice: true, match: /\bkomijn|\bcumin|djinten/ },
  { key: 'cinnamon', spice: true, match: /kaneel|cinnamon/ },
  { key: 'turmeric', spice: true, match: /kurkuma|turmeric|koenjit/ },
  { key: 'paprika', spice: true, match: /paprika.*(poeder|powder|\[(tl|el|tsp|tbsp|theelepel|eetlepel|snufje))|(smoked|gerookte?) paprika|pimenton/ },
  { key: 'cloves', spice: true, match: /kruidnagel|\bcloves\b/, not: /garlic|knoflook/ },
  { key: 'cardamom', spice: true, match: /kardemom|cardamom/ },
  { key: 'staranise', spice: true, match: /steranijs|star anise/ },
  { key: 'saffron', spice: true, match: /saffraan|saffron/ },
]

// A recipe belongs to a cuisine through a tag ("Korean", "Koreaans"). Without
// such a tag, well-known dish names in the title decide, then the tagline.
export const CUISINES = [
  { key: 'chinese', photo: null, tag: /^(chinese|chinees)$/, dish: /chow mein|tjap tjoy|chop suey|mapo|kung pao|gong bao|dim sum|wonton|wantan|jiaozi|char siu|babi pangang|\bbao\b|\bchinees|\bchinese/, herbs: ['ginger', 'chilli', 'staranise', 'cinnamon', 'coriander'], produce: ['cabbage', 'broccoli', 'greenbeans', 'aubergine', 'cucumber'] },
  { key: 'dutch', photo: null, tag: /^(dutch|nederlands|hollands)$/, dish: /stamppot|hutspot|erwtensoep|\bsnert|hachee|boerenkool|zuurkool|pannenkoek|poffertje|kroket|bitterbal|oliebol|speculaas|appeltaart|\bnederlands|\bhollandse pot|\bdutch\b/, herbs: ['nutmeg', 'cloves', 'bay', 'thyme', 'parsley', 'chives', 'dill', 'cinnamon'], produce: ['kale', 'parsnip', 'carrot', 'sprout', 'leek', 'chicory', 'redcabbage', 'endive', 'asparagus', 'broadbeans', 'rhubarb', 'apple', 'pear'] },
  { key: 'french', photo: '/demo/demo-quiche.jpg', tag: /^(french|frans)$/, dish: /quiche|ratatouille|bourguignon|coq au vin|cassoulet|gratin|\bcrepes?\b|croque|bouillabaisse|tarte tatin|flammkuchen|\bfranse?\b|\bfrench\b(?! (toast|fries))/, herbs: ['thyme', 'tarragon', 'parsley', 'chives', 'bay', 'rosemary', 'nutmeg'], produce: ['leek', 'celeriac', 'chicory', 'asparagus', 'courgette', 'aubergine', 'greenbeans', 'tomato', 'apple', 'pear', 'cherry'] },
  { key: 'greek', photo: '/demo/demo-spanakopita.jpg', tag: /^(greek|grieks)$/, dish: /spanakopita|moussaka|souvlaki|tzatziki|\bgyros|pastitsio|\bgriek|\bgreek/, herbs: ['oregano', 'dill', 'mint', 'cinnamon', 'thyme', 'bay', 'parsley'], produce: ['spinach', 'aubergine', 'cucumber', 'tomato', 'courgette', 'pepper', 'broadbeans'] },
  { key: 'indian', photo: '/demo/demo-naanbrood.jpg', tag: /^(indian|indiaas)$/, dish: /tikka|masala|\bdah?l\b|\bnaan|biryani|vindaloo|\bkorma|tandoori|samosa|palak|paneer|butter chicken|\bindiaa?s|\bindian/, herbs: ['cumin', 'turmeric', 'coriander', 'cardamom', 'ginger', 'cinnamon', 'cloves', 'chilli', 'mint', 'bay'], produce: ['cauliflower', 'spinach', 'carrot', 'cabbage', 'peas', 'aubergine'] },
  { key: 'indonesian', photo: '/demo/demo-rundvlees.jpg', tag: /^(indonesian|indonesisch|indisch)$/, dish: /\bnasi\b|\bbami\b|rendang|\bsate\b|\bgado|\bsambal|\bayam\b|rijsttafel|\bindonesi|\bindisch/, herbs: ['lemongrass', 'ginger', 'turmeric', 'nutmeg', 'coriander', 'cumin', 'chilli', 'cloves', 'cinnamon', 'bay'], produce: ['cabbage', 'carrot', 'greenbeans', 'cauliflower', 'spinach', 'cucumber'] },
  { key: 'italian', photo: '/demo/demo-lasagne.jpg', tag: /^(italian|italiaans)$/, dish: /lasagn|risotto|\bpasta|spaghetti|tagliatelle|carbonara|bolognese|\bpizza|gnocchi|bruschetta|caprese|carpaccio|tiramisu|focaccia|minestrone|\bitalia/, herbs: ['basil', 'sage', 'rosemary', 'oregano', 'thyme', 'parsley', 'nutmeg', 'bay', 'chilli', 'mint', 'saffron'], produce: ['pumpkin', 'chicory', 'kale', 'celeriac', 'fennel', 'tomato', 'courgette', 'aubergine', 'pepper', 'broadbeans'] },
  { key: 'japanese', photo: '/demo/demo-gyoza.jpg', tag: /^(japanese|japans)$/, dish: /ramen|gyoza|okonomiyaki|sushi|\budon|\bsoba\b|teriyaki|katsu|onigiri|donburi|tempura|yakitori|\bmiso|\bjapan/, herbs: ['ginger', 'chilli'], produce: ['pumpkin', 'cabbage', 'carrot', 'leek', 'aubergine', 'cucumber', 'radish'] },
  { key: 'korean', photo: '/demo/demo-rabokki.jpg', tag: /^(korean|koreaans)$/, dish: /rabokki|tteokbokki|bibimbap|bulgogi|kimchi|namul|japchae|\bkorea/, herbs: ['ginger', 'chilli'], produce: ['cabbage', 'carrot', 'spinach', 'cucumber', 'radish', 'pear'] },
  { key: 'mexican', photo: '/demo/demo-birriataco.jpg', tag: /^(mexican|mexicaans)$/, dish: /\btaco|birria|burrito|enchilada|quesadilla|guacamole|fajita|\bnacho|\bmexic/, herbs: ['coriander', 'chilli', 'cumin', 'oregano', 'cinnamon', 'bay', 'cloves'], produce: ['pumpkin', 'cabbage', 'tomato', 'corn', 'pepper', 'radish'] },
  { key: 'maghreb', photo: '/demo/demo-shakshuka.jpg', tag: /^(north african|noord-afrikaans|moroccan|marokkaans|tunisian|tunesisch)$/, dish: /shakshuka|tajine|tagine|\bcouscous|harira|merguez|chermoula|\bmarokk|\bmorocc|\btunes|\btunis/, herbs: ['cumin', 'cinnamon', 'ginger', 'turmeric', 'paprika', 'saffron', 'coriander', 'parsley', 'mint', 'chilli'], produce: ['carrot', 'pumpkin', 'beet', 'pepper', 'courgette', 'tomato', 'aubergine'] },
  { key: 'spanish', photo: null, tag: /^(spanish|spaans)$/, dish: /paella|gazpacho|patatas bravas|\btapas|churros|albondigas|croquetas|tortilla de patatas|\bspaanse?\b(?! pepers?)|\bspanish/, herbs: ['paprika', 'saffron', 'parsley', 'bay', 'thyme', 'rosemary', 'oregano'], produce: ['leek', 'kale', 'tomato', 'pepper', 'greenbeans', 'spinach', 'asparagus'] },
  { key: 'surinamese', photo: null, tag: /^(surinamese|surinaams)$/, dish: /\broti\b|\bpom\b|\bsaoto|\bbara\b|\bmoksi|tjauw min|\bsurin/, herbs: ['cumin', 'turmeric', 'coriander', 'chilli', 'ginger', 'cloves'], produce: ['cabbage', 'greenbeans', 'cucumber', 'aubergine', 'spinach'] },
  { key: 'thai', photo: '/demo/demo-thaicurry.jpg', tag: /^(thai|thais)$/, dish: /\bthaise?\b|\bthai\b|tom (yum|kha)|massaman|som tam|pad kra pao/, herbs: ['lemongrass', 'basil', 'coriander', 'chilli', 'ginger', 'mint', 'turmeric'], produce: ['cabbage', 'broccoli', 'greenbeans', 'aubergine', 'cucumber', 'corn', 'pepper'] },
  { key: 'vietnamese', photo: '/demo/demo-springrolls.jpg', tag: /^(vietnamese|vietnamees)$/, dish: /\bpho\b|banh mi|summer rolls?|bun cha|\bvietnam/, herbs: ['mint', 'coriander', 'basil', 'staranise', 'lemongrass', 'ginger', 'chilli', 'cinnamon', 'dill'], produce: ['carrot', 'cabbage', 'cucumber', 'radish', 'kohlrabi'] },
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
/** A month's vegetables, split into just started, in full season and nearly over, then the fruit. */
export function seasonGroups(month) {
  const all = produceInSeason(month), items = all.filter(item => !item.fruit)
  return [
    { key: 'ending', items: items.filter(item => item.to === month) },
    { key: 'starting', items: items.filter(item => item.from === month) },
    { key: 'full', items: items.filter(item => item.from !== month && item.to !== month) },
    { key: 'fruit', items: all.filter(item => item.fruit) },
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
  const names = (recipe.ingredients || []).flatMap(group => group?.items || []).filter(item => item?.name).map(item => plain(item.unit ? `${item.name} [${item.unit}]` : item.name))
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
