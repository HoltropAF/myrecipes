// Tests for the Recipes tab's sorting, linked-recipe pinning and remembered choices.

import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSections, entryComparator, groupCategory, loadSortPrefs, saveSortPrefs, SORT_KEYS } from '../src/lib/recipeSort.js'

const r = (id, title, extra = {}) => ({ id, title, category: 'Main dishes', created_at: '2026-01-01T00:00:00Z', ...extra })
const memoryStorage = (initial = {}) => {
  const data = { ...initial }
  return { getItem: key => (key in data ? data[key] : null), setItem: (key, value) => { data[key] = value }, data }
}

const recipes = [
  r('a', 'Apple pie', { category: 'Desserts', created_at: '2026-03-01T00:00:00Z', total_minutes: 90 }),
  r('b', 'Burger', { created_at: '2026-01-01T00:00:00Z', total_minutes: 30, wishlist: true }),
  r('c', 'Chili', { created_at: '2026-02-01T00:00:00Z', group_id: 'g1', total_minutes: 60 }),
  r('d', 'Chili vegan', { category: 'Soups', created_at: '2026-04-01T00:00:00Z', group_id: 'g1', total_minutes: 20 }),
  r('e', 'Dumplings', { category: '', created_at: '2026-05-01T00:00:00Z' }),
  r('f', 'Egg curry', { group_id: 'g2', created_at: '2026-01-15T00:00:00Z' }),
]
const groups = [{ id: 'g1', name: 'Chili' }, { id: 'g2', name: 'Curry' }]
const cook = {
  a: { count: 1, lastCooked: '2026-06-01', up: 1, down: 0 },
  b: { count: 5, lastCooked: '2026-02-01', up: 1, down: 3 },
  d: { count: 2, lastCooked: '2026-07-01', up: 2, down: 0 },
}
const names = section => section.map(entry => (entry.group ? `[${entry.group.name}]` : entry.recipe.title))
const flat = (sortBy, opts = {}) => names(buildSections({
  visibleRecipes: recipes, allRecipes: recipes, recipeGroups: groups, sortBy, cookCounts: cook, showGrouped: false, ...opts,
}).sections[0][1])

test('every sort key is handled and ordering is stable for ties', () => {
  for (const key of SORT_KEYS.filter(key => key !== 'category')) assert.equal(flat(key).length, recipes.length, key)
  const tied = [r('x', 'Same'), r('y', 'Same')]
  const compare = entryComparator('recent', {})
  assert.ok(compare({ recipe: tied[0] }, { recipe: tied[1] }) < 0)
})

test('simple sorts on a flat list', () => {
  assert.deepEqual(flat('recent'), ['Dumplings', 'Chili vegan', 'Apple pie', 'Chili', 'Egg curry', 'Burger'])
  assert.deepEqual(flat('oldest').slice(0, 2), ['Burger', 'Egg curry'])
  assert.deepEqual(flat('name').slice(0, 3), ['Apple pie', 'Burger', 'Chili'])
  assert.deepEqual(flat('name-desc').slice(0, 2), ['Egg curry', 'Dumplings'])
  assert.deepEqual(flat('time').slice(0, 4), ['Chili vegan', 'Burger', 'Chili', 'Apple pie'])
  assert.deepEqual(flat('time').slice(-2), ['Dumplings', 'Egg curry'])
})

test('cook-based sorts put recipes with no history last, or first for "not cooked"', () => {
  assert.deepEqual(flat('last-cooked').slice(0, 3), ['Chili vegan', 'Apple pie', 'Burger'])
  assert.deepEqual(flat('not-cooked').slice(0, 3), ['Chili', 'Dumplings', 'Egg curry'])
  assert.deepEqual(flat('not-cooked').slice(-2), ['Apple pie', 'Chili vegan'])
  assert.deepEqual(flat('most-cooked').slice(0, 3), ['Burger', 'Chili vegan', 'Apple pie'])
  assert.deepEqual(flat('best-rated').slice(0, 3), ['Chili vegan', 'Apple pie', 'Burger'])
  assert.equal(flat('favourites')[0], 'Burger')
})

test('a linked set is one card ranked across all its members', () => {
  const grouped = flat('recent', { showGrouped: true })
  assert.deepEqual(grouped, ['Dumplings', '[Chili]', 'Apple pie', '[Curry]', 'Burger'])
  assert.deepEqual(flat('time', { showGrouped: true }).slice(0, 2), ['[Chili]', 'Burger'])
  // Named by the set, not by a member's title
  assert.deepEqual(flat('name', { showGrouped: true }).slice(0, 4), ['Apple pie', 'Burger', '[Chili]', '[Curry]'])
  assert.deepEqual(flat('last-cooked', { showGrouped: true }).slice(0, 2), ['[Chili]', 'Apple pie'])
})

test('linked first pins the cards above single recipes in a flat sort', () => {
  assert.deepEqual(flat('name', { showGrouped: true, linkedFirst: true }), ['[Chili]', '[Curry]', 'Apple pie', 'Burger', 'Dumplings'])
  assert.deepEqual(flat('name', { showGrouped: false, linkedFirst: true }).slice(0, 3), ['Apple pie', 'Burger', 'Chili'])
})

test('with the category sort, linked sets lead their own category only', () => {
  const { sections } = buildSections({ visibleRecipes: recipes, allRecipes: recipes, recipeGroups: groups, sortBy: 'category', cookCounts: cook, showGrouped: true, linkedFirst: true })
  const byCategory = Object.fromEntries(sections.map(([category, list]) => [category, names(list)]))
  assert.deepEqual(byCategory['Main dishes'], ['[Chili]', '[Curry]', 'Burger'])
  assert.deepEqual(byCategory.Desserts, ['Apple pie'])
  assert.deepEqual(byCategory[''], ['Dumplings'])
  assert.equal(sections.at(-1)[0], '', 'uncategorized comes last')
  const unpinned = buildSections({ visibleRecipes: recipes, allRecipes: recipes, recipeGroups: groups, sortBy: 'category', showGrouped: true })
  assert.deepEqual(names(unpinned.sections[1][1]), ['Burger', '[Chili]', '[Curry]'])
})

test('a set whose members sit in different categories is filed under the most common one', () => {
  assert.equal(groupCategory([r('1', 'x', { category: 'Soups' }), r('2', 'y', { category: 'Soups' }), r('3', 'z')]), 'Soups')
  assert.equal(groupCategory([r('1', 'x', { category: 'B' }), r('2', 'y', { category: 'A' })]), 'A', 'ties go alphabetically')
  assert.equal(groupCategory([r('1', 'x', { category: '' })]), '')
})

test('search and filters: a set shows when any member matches, and keeps all members', () => {
  const visible = recipes.filter(recipe => recipe.id === 'd')
  const { sections } = buildSections({ visibleRecipes: visible, allRecipes: recipes, recipeGroups: groups, sortBy: 'name', showGrouped: true, linkedFirst: true })
  const [entry] = sections[0][1]
  assert.equal(entry.group.id, 'g1')
  assert.equal(entry.members.length, 2)
  assert.equal(entry.matched, 1)
})

test('merge mode lists linked sets separately and leaves single recipes alone', () => {
  const result = buildSections({ visibleRecipes: recipes, allRecipes: recipes, recipeGroups: groups, sortBy: 'name', showGrouped: true, mergeMode: true })
  assert.deepEqual(result.existingGroups.map(({ group }) => group.id), ['g1', 'g2'])
  assert.ok(result.sections[0][1].every(entry => entry.recipe))
})

test('a group row that no longer exists leaves its recipes as singles', () => {
  const orphans = [r('p', 'Pasta', { group_id: 'gone' })]
  const { sections } = buildSections({ visibleRecipes: orphans, allRecipes: orphans, recipeGroups: [], sortBy: 'name', showGrouped: true, linkedFirst: true })
  assert.deepEqual(names(sections[0][1]), ['Pasta'])
})

test('an empty list gives no sections', () => {
  assert.deepEqual(buildSections({ visibleRecipes: [], allRecipes: [], sortBy: 'recent', showGrouped: true }).sections, [])
})

test('remembered choices default to "Linked first" off and ignore bad values', () => {
  assert.deepEqual(loadSortPrefs(memoryStorage()), { sortBy: 'recent', linkedFirst: false, groupedView: false })
  assert.equal(loadSortPrefs(memoryStorage({ mr_recipe_sort_v1: 'bogus' })).sortBy, 'recent')
  const storage = memoryStorage()
  saveSortPrefs({ sortBy: 'best-rated', linkedFirst: true, groupedView: true }, storage)
  assert.deepEqual(loadSortPrefs(storage), { sortBy: 'best-rated', linkedFirst: true, groupedView: true })
  const broken = { getItem() { throw new Error('denied') }, setItem() { throw new Error('denied') } }
  assert.equal(loadSortPrefs(broken).sortBy, 'recent')
  assert.doesNotThrow(() => saveSortPrefs({ sortBy: 'name' }, broken))
})
