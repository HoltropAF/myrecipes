import test from 'node:test'
import assert from 'node:assert/strict'
import { filterPool, pickOne, rollFrames, frameDelays, facetOptions } from '../src/lib/surprise.js'

const recipes = [
  { id: 'a', title: 'A', category: 'Main dishes', tags: ['quick'], wishlist: true },
  { id: 'b', title: 'B', category: 'Desserts', tags: [] },
  { id: 'c', title: 'C', category: 'Main dishes', tags: ['quick', 'veg'] },
  { id: 'h', title: 'Soap', category: 'Household' },
]
const map = { dopamine: new Set(['b', 'c']) }

test('filters combine and household items never enter the draw', () => {
  assert.deepEqual(filterPool(recipes).map(r => r.id), ['a', 'b', 'c'])
  assert.deepEqual(filterPool(recipes, { collectionId: 'dopamine' }, map).map(r => r.id), ['b', 'c'])
  assert.deepEqual(filterPool(recipes, { collectionId: 'dopamine', category: 'Main dishes' }, map).map(r => r.id), ['c'])
  assert.deepEqual(filterPool(recipes, { tag: 'quick' }).map(r => r.id), ['a', 'c'])
  assert.deepEqual(filterPool(recipes, { favouritesOnly: true }).map(r => r.id), ['a'])
  assert.deepEqual(filterPool(recipes, { collectionId: 'missing' }, map), [])
  assert.deepEqual(filterPool(null), [])
})

test('a reroll avoids the previous pick unless it is the only recipe', () => {
  const pool = filterPool(recipes)
  for (let i = 0; i < 30; i++) assert.notEqual(pickOne(pool, 'a').id, 'a')
  assert.equal(pickOne([recipes[0]], 'a').id, 'a')
  assert.equal(pickOne([], null), null)
  assert.equal(pickOne(pool, null, () => 0).id, 'a')
  assert.equal(pickOne(pool, null, () => 0.999).id, 'c')
})

test('the roll ends on the winner and never repeats a title back to back', () => {
  const pool = filterPool(recipes)
  const frames = rollFrames(pool, pool[1], 12)
  assert.equal(frames.length, 12)
  assert.equal(frames.at(-1).id, 'b')
  for (let i = 1; i < frames.length - 1; i++) assert.notEqual(frames[i].id, frames[i - 1].id)
  assert.deepEqual(rollFrames(pool, null), [])
  assert.equal(rollFrames([recipes[0]], recipes[0], 3).length, 3)
})

test('frame delays start quick and slow down', () => {
  const delays = frameDelays(12)
  assert.ok(delays[0] < delays.at(-1))
  assert.deepEqual([...delays].sort((x, y) => x - y), delays)
})

test('facet options are distinct and sorted', () => {
  assert.deepEqual(facetOptions(recipes), { categories: ['Desserts', 'Main dishes'], tags: ['quick', 'veg'] })
})
