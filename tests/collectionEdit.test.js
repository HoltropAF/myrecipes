// Tests for the collection rename/delete rules.

import test from 'node:test'
import assert from 'node:assert/strict'
import { validateCollectionName, collectionChanges, collectionRecipeCount, isDopamineMenu, COLLECTION_NAME_MAX } from '../src/lib/collectionEdit.js'

const cols = [
  { id: '1', name: 'Dopamine Menu', emoji: '✨' },
  { id: '2', name: 'Weeknight', emoji: '📚' },
  { id: '3', name: 'For guests', emoji: '🎉' },
]

test('names are trimmed and checked', () => {
  assert.deepEqual(validateCollectionName('  Date   night ', cols, cols[1]), { ok: true, name: 'Date night', error: null })
  assert.equal(validateCollectionName('   ', cols, cols[1]).error, 'empty')
  assert.equal(validateCollectionName('x'.repeat(COLLECTION_NAME_MAX + 1), cols, cols[1]).error, 'tooLong')
  assert.equal(validateCollectionName('x'.repeat(COLLECTION_NAME_MAX), cols, cols[1]).ok, true)
})

test('a name already used by another collection is rejected, ignoring case', () => {
  assert.equal(validateCollectionName('for GUESTS', cols, cols[1]).error, 'duplicate')
  assert.equal(validateCollectionName('Weeknight', cols, cols[1]).ok, true, 'keeping its own name is fine')
  assert.equal(validateCollectionName('Weeknight ', cols, cols[1]).ok, true)
})

test('the Dopamine Menu keeps its name, because the shelf finds it by name', () => {
  assert.equal(isDopamineMenu(cols[0]), true)
  assert.equal(isDopamineMenu({ name: ' dopamine  MENU ' }), true)
  assert.equal(isDopamineMenu(cols[1]), false)
  assert.equal(validateCollectionName('Comfort food', cols, cols[0]).error, 'locked')
  assert.equal(validateCollectionName('Dopamine Menu', cols, cols[0]).ok, true)
})

test('only changed fields are saved', () => {
  assert.deepEqual(collectionChanges(cols[1], { name: ' Quick dinners ', emoji: '📚' }), { name: 'Quick dinners' })
  assert.deepEqual(collectionChanges(cols[1], { name: 'Weeknight', emoji: '🔥' }), { emoji: '🔥' })
  assert.deepEqual(collectionChanges(cols[1], { name: 'Weeknight', emoji: '📚' }), null)
  assert.deepEqual(collectionChanges(cols[1], { name: '  ', emoji: '📚' }), null)
})

test('recipe count for the delete confirmation', () => {
  assert.equal(collectionRecipeCount(cols[1], { 2: new Set(['a', 'b']) }), 2)
  assert.equal(collectionRecipeCount(cols[2], {}), 0)
})
