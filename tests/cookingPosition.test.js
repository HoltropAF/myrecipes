import test from 'node:test'
import assert from 'node:assert/strict'
import { readPosition, writePosition, POSITION_MAX_AGE_MS } from '../src/lib/cookingPosition.js'

test('a saved step comes back within six hours, and not after', () => {
  const store = writePosition({}, 'r1', 3, 1000)
  assert.equal(readPosition(store, 'r1', 8, 2000), 3)
  assert.equal(readPosition(store, 'r1', 8, 1000 + POSITION_MAX_AGE_MS + 1), 0)
})

test('out-of-range, missing or odd entries read as the first step', () => {
  const store = writePosition({}, 'r1', 5, 0)
  assert.equal(readPosition(store, 'r1', 5, 1), 0)
  assert.equal(readPosition(store, 'nope', 5, 1), 0)
  assert.equal(readPosition(null, 'r1', 5, 1), 0)
  assert.equal(readPosition({ r1: { index: 1.5, at: 0 } }, 'r1', 5, 1), 0)
})

test('writing the first step clears the entry and stale recipes are dropped', () => {
  let store = writePosition({}, 'a', 2, 0)
  store = writePosition(store, 'b', 4, POSITION_MAX_AGE_MS + 10)
  assert.deepEqual(Object.keys(store), ['b'])
  assert.deepEqual(writePosition(store, 'b', 0, POSITION_MAX_AGE_MS + 20), {})
})
