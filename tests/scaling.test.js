// Tests for the serving scaler: fractions, unit-aware rounding, non-numeric amounts.

import test from 'node:test'
import assert from 'node:assert/strict'
import { isScalable, roundForUnit, snapToFraction, formatFractional } from '../src/lib/scaling.js'

test('only finite numbers are scalable', () => {
  assert.equal(isScalable(2), true)
  assert.equal(isScalable('2.5'), true)
  for (const v of [null, undefined, '', 'to taste', NaN, true]) assert.equal(isScalable(v), false, String(v))
})

test('fractions are written the way a cook reads them', () => {
  assert.equal(formatFractional(0.5), '½')
  assert.equal(formatFractional(1.5), '1½')
  assert.equal(formatFractional(1 / 3), '⅓')
  assert.equal(formatFractional(2.75), '2¾')
  assert.equal(formatFractional(2), '2')
  assert.equal(formatFractional(2.37), '2.37')
})

test('weights and volumes round by size', () => {
  assert.equal(roundForUnit(503, 'g'), 500)
  assert.equal(roundForUnit(237, 'ml'), 235)
  assert.equal(roundForUnit(37.4, 'g'), 37)
  assert.equal(roundForUnit(3.7, 'g'), 3.5)
  assert.equal(roundForUnit(0.7312, 'kg'), 0.75)
})

test('spoons round to quarters, pieces to friendly fractions', () => {
  assert.equal(roundForUnit(1.4, 'tbsp'), 1.5)
  assert.equal(roundForUnit(0.1, 'tsp'), 0.125)
  assert.equal(snapToFraction(1.34), 1 + 1 / 3)
  assert.equal(snapToFraction(0.51), 0.5)
  assert.equal(snapToFraction(2.01), 2)
  assert.equal(snapToFraction(2.9), 2.9)
})

test('scaling doubles, halves and leaves non-numeric amounts alone', () => {
  const scaled = (amount, unit, from, to) => formatFractional(roundForUnit(amount * (to / from), unit))
  assert.equal(scaled(200, 'g', 4, 8), '400')
  assert.equal(scaled(1, 'tbsp', 4, 2), '½')
  assert.equal(scaled(3, '', 4, 2), '1½')
  assert.equal(scaled(1, '', 3, 1), '⅓')
  assert.equal(isScalable(null), false)
  assert.equal(isScalable('to taste'), false)
})
