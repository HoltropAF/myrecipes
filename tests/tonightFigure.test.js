import test from 'node:test'
import assert from 'node:assert/strict'
import { FIGURES, nextFigure } from '../src/lib/tonightFigure.js'

test('tapping walks through the figures and comes back to the onigiri', () => {
  assert.equal(FIGURES[0], 'onigiri')
  let figure = 'onigiri'
  const seen = [figure]
  for (let i = 0; i < FIGURES.length; i++) { figure = nextFigure(figure); seen.push(figure) }
  assert.equal(seen.at(-1), 'onigiri')
  assert.equal(new Set(seen).size, FIGURES.length)
})
