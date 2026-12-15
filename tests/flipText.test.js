import test from 'node:test'
import assert from 'node:assert/strict'
import { ingredientSummary } from '../src/lib/flipText.js'

test('ingredient names are joined in order without duplicates', () => {
  const groups = [{ items: [{ name: 'onion' }, { name: ' garlic ' }] }, { items: [{ name: 'Onion' }, { name: 'salt' }, { name: '' }] }]
  assert.equal(ingredientSummary(groups), 'onion, garlic, salt')
})

test('missing or odd groups give an empty string', () => {
  assert.equal(ingredientSummary(undefined), '')
  assert.equal(ingredientSummary([null, {}, { items: null }]), '')
})
