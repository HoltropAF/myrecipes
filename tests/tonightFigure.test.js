import test from 'node:test'
import assert from 'node:assert/strict'
import { FIGURES, nextFigure, shownFigure } from '../src/lib/tonightFigure.js'

test('tapping walks through the figures and comes back to the onigiri', () => {
  assert.equal(FIGURES[0], 'onigiri')
  let figure = 'onigiri'
  const seen = [figure]
  for (let i = 0; i < FIGURES.length; i++) { figure = nextFigure(figure); seen.push(figure) }
  assert.equal(seen.at(-1), 'onigiri')
  assert.equal(new Set(seen).size, FIGURES.length)
})

test('a tap still counts after tonight is cooked', () => {
  const before = { art: 'tacos', item: 'r1' }
  assert.equal(shownFigure(before, 'r1', false), 'tacos')
  assert.equal(shownFigure(before, 'r1', true), 'onigiri') // ticked off: back to the default
  assert.equal(shownFigure({ art: 'gyoza', item: 'r1', cooked: true }, 'r1', true), 'gyoza')
  assert.equal(shownFigure(before, 'r2', false), 'onigiri')
  assert.equal(shownFigure(before, '', false, true), 'tacos') // plan still loading
})
