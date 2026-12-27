// Seasons, recipe matching and herb suggestions behind the Explore tab.

import test from 'node:test'
import assert from 'node:assert/strict'
import { CUISINES, HERBS, PRODUCE, herbTip, indexRecipes, inSeason, produceFor, produceInSeason, recipeKeys, seasonGroups } from '../src/lib/explore.js'
import texts from '../src/lib/i18nFun/explore.js'

const recipe = (title, names, extra = {}) => ({ id: title, title, ingredients: [{ group: null, items: names.map(name => ({ name })) }], ...extra })
const found = (...names) => [...recipeKeys(recipe('x', names)).ingredients]

test('a season can run past New Year', () => {
  const kale = produceFor('kale')
  assert.deepEqual([9, 10, 12, 1, 3, 4].map(month => inSeason(kale, month)), [false, true, true, true, true, false])
  const asparagus = produceFor('asparagus')
  assert.deepEqual([3, 4, 6, 7].map(month => inSeason(asparagus, month)), [false, true, true, false])
})

test('every month has something in season', () => {
  for (let month = 1; month <= 12; month++) assert.ok(PRODUCE.some(item => inSeason(item, month)), `month ${month}`)
})

test('season groups hold every vegetable of the month exactly once', () => {
  for (let month = 1; month <= 12; month++) {
    const keys = seasonGroups(month).flatMap(group => group.items.map(item => item.key))
    assert.deepEqual(keys.sort(), produceInSeason(month).map(item => item.key).sort())
  }
  assert.deepEqual(seasonGroups(12)[0], { key: 'ending', items: [produceFor('pumpkin')] })
})

test('ingredients are recognised in Dutch and English', () => {
  assert.deepEqual(found('middelgrote pompoen', 'verse koriander'), ['pumpkin', 'coriander'])
  assert.deepEqual(found('winterpeen'), ['carrot'])
  assert.deepEqual(found('gekookte rode bieten', 'verse salie'), ['beet', 'sage'])
  assert.deepEqual(found('Brussels sprouts', 'fresh thyme'), ['sprout', 'thyme'])
})

test('lookalikes and preserved vegetables do not count', () => {
  assert.deepEqual(found('Italian sausage', 'ginger ale', 'pompoenpitten', 'preiselbeeren', 'peterseliewortel'), [])
  assert.deepEqual(found('tomatenblokjes uit blik', 'tomatenpuree', 'sun dried tomatoes chopped', 'zongedroogde tomaten'), [])
  assert.deepEqual([...recipeKeys(recipe('Cleaner', ['Fresh rosemary sprigs'], { category: 'Household' })).ingredients], [])
})

test('a tag decides the cuisine, otherwise the dish name does', () => {
  assert.deepEqual(recipeKeys(recipe('Gyoza', [])).cuisines, ['japanese'])
  assert.deepEqual(recipeKeys(recipe('Gyoza', [], { tags: ['Koreaans'] })).cuisines, ['korean'])
  assert.deepEqual(recipeKeys(recipe('Okonomiyaki', [], { tagline: 'Japanse pannenkoek' })).cuisines, ['japanese'])
  assert.deepEqual(recipeKeys(recipe('Borrelhap', [], { tagline: 'Italiaans recept' })).cuisines, ['italian'])
  assert.deepEqual(recipeKeys(recipe('Kip saté', [])).cuisines, ['indonesian'])
  assert.deepEqual(recipeKeys(recipe('Quiche lorraine', [], { tags: ['freezes well'] })).cuisines, [])
})

test('recipes are indexed by vegetable, herb and cuisine', () => {
  const lasagne = recipe('Lasagne speciaal', ['rode biet', 'salie'])
  const index = indexRecipes([lasagne, recipe('Toast', ['brood'])])
  assert.deepEqual([...index.keys()], ['beet', 'sage', 'italian'])
  assert.deepEqual(index.get('sage'), [lasagne])
  assert.equal(indexRecipes(null).size, 0)
})

test('the herb tip leaves out what is in the recipe and what does not fit its cuisine', () => {
  assert.deepEqual(herbTip(recipe('Pompoencurry', ['pompoen', 'gember', 'koriander']), 12), { produce: 'pumpkin', herbs: ['sage', 'nutmeg', 'thyme'] })
  assert.equal(herbTip(recipe('Snelle ramenbowl', ['winterpeen', 'gember']), 12), null)
  assert.equal(herbTip(recipe('Toast', ['brood']), 12), null)
  assert.equal(herbTip(recipe('Soep', ['courgette', 'prei']), 12).produce, 'leek')
})

test('both languages have a text for every key, and all links between lists exist', () => {
  const herbs = new Set(HERBS.map(herb => herb.key))
  for (const lang of ['en', 'nl']) {
    for (const { key } of PRODUCE) assert.equal(texts[lang].produce[key]?.length, 3, `${lang} ${key}`)
    for (const { key } of HERBS) assert.ok(texts[lang].herb[key], `${lang} ${key}`)
    for (const { key } of CUISINES) assert.deepEqual(Object.keys(texts[lang].cuisine[key]).sort(), ['flavours', 'fun', 'history', 'name', 'teaser'])
  }
  assert.deepEqual(Object.keys(texts.en), Object.keys(texts.nl))
  for (const entry of [...PRODUCE, ...CUISINES]) for (const herb of entry.herbs) assert.ok(herbs.has(herb), herb)
  for (const cuisine of CUISINES) {
    for (const key of cuisine.produce) assert.ok(produceFor(key), key)
    // The hint tells people which tag to use, so that tag has to work.
    for (const lang of ['en', 'nl']) assert.match(texts[lang].cuisine[cuisine.key].name.toLowerCase(), cuisine.tag)
  }
})
