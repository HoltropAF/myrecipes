import test from 'node:test'
import assert from 'node:assert/strict'
import { peekOnItsOwn, PEEK_CHANCE } from '../src/lib/eggRules.js'

test('the gyoza peeks by itself rarely, and at most once a day', () => {
  const data = new Map()
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  assert.equal(peekOnItsOwn('2026-12-17', PEEK_CHANCE, storage), false)
  assert.equal(peekOnItsOwn('2026-12-17', 0, storage), true)
  assert.equal(peekOnItsOwn('2026-12-17', 0, storage), false)
  assert.equal(peekOnItsOwn('2026-12-18', 0, storage), true)
})
