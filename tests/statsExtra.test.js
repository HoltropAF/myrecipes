import test from 'node:test'
import assert from 'node:assert/strict'
import { weekdayCounts, busiestWeekday, weekendShare, cookedVsSaved, topIngredients, isPantryStaple } from '../src/lib/statsExtra.js'

test('cooks are counted per weekday, Monday first', () => {
  // 2026-12-14 Mon, 12-19 Sat, 12-20 Sun, 12-12 Sat
  const counts = weekdayCounts(['2026-12-14', '2026-12-19', '2026-12-12', '2026-12-20', 'junk', null])
  assert.deepEqual(counts, [1, 0, 0, 0, 0, 2, 1])
  assert.equal(busiestWeekday(counts), 5)
  assert.equal(weekendShare(counts), 75)
  assert.equal(busiestWeekday([0, 0, 0, 0, 0, 0, 0]), -1)
  assert.equal(weekendShare([0, 0, 0, 0, 0, 0, 0]), 0)
})

test('cooked vs saved counts distinct cooked recipes among the saved ones', () => {
  const recipes = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  assert.deepEqual(cookedVsSaved(recipes, [{ recipe_id: 'a' }, { recipe_id: 'a' }, { recipe_id: 'zzz' }]), { cooked: 1, total: 3 })
  assert.deepEqual(cookedVsSaved([], null), { cooked: 0, total: 0 })
})

test('pantry staples are recognised in Dutch and English, real ingredients are not', () => {
  for (const name of ['ui', 'Uien', 'knoflook', 'olijfolie', 'zout', 'extra virgin olive oil', 'garlic cloves', 'butter', 'peper', 'water']) assert.equal(isPantryStaple(name), true, name)
  for (const name of ['tomaat', 'kokosmelk', 'eieren', 'pindaboter', 'courgette', 'paprika']) assert.equal(isPantryStaple(name), false, name)
})

test('ingredients you use most leave the staples out and count each cook once', () => {
  const recipes = [
    { id: 'r1', ingredients: [{ items: [{ name: 'tomaat' }, { name: 'ui' }, { name: 'zout' }, { name: 'tomaat' }] }] },
    { id: 'r2', ingredients: [{ items: [{ name: 'tomaat' }, { name: 'eieren' }, { name: 'knoflook' }] }] },
  ]
  const log = [{ recipe_id: 'r1' }, { recipe_id: 'r1' }, { recipe_id: 'r2' }, { recipe_id: 'gone' }]
  assert.deepEqual(topIngredients(recipes, log), [{ name: 'tomaat', count: 3 }, { name: 'eieren', count: 1 }])
})
