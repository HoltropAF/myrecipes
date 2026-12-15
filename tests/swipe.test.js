import test from 'node:test'
import assert from 'node:assert/strict'
import { swipeIntent, dragOffset } from '../src/lib/swipe.js'

test('a clear sideways swipe picks an action, a short or slanted one does nothing', () => {
  assert.equal(swipeIntent(120, 10), 'favourite')
  assert.equal(swipeIntent(-120, 10), 'collection')
  assert.equal(swipeIntent(60, 0), null)
  assert.equal(swipeIntent(120, 100), null)   // mostly a scroll
  assert.equal(swipeIntent(90, 70), null)
  assert.equal(swipeIntent(NaN, 0), null)
})

test('the card follows the finger, eased and capped', () => {
  assert.equal(dragOffset(0), 0)
  assert.equal(dragOffset(100), 70)
  assert.equal(dragOffset(-400), -110)
  assert.equal(dragOffset(undefined), 0)
})
