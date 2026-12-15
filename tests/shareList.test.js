import test from 'node:test'
import assert from 'node:assert/strict'
import { buildShareText } from '../src/lib/shareList.js'

test('unchecked items are listed by aisle with amounts', () => {
  const text = buildShareText([
    { label: 'Produce', rows: [{ displayName: 'onions', amountLabel: '2' }, { displayName: 'garlic', amountLabel: ' ' }, { displayName: 'basil', checked: true }] },
    { label: 'Dairy', rows: [{ displayName: 'milk', amountLabel: '1 l' }] },
    { label: 'Empty', rows: [{ displayName: 'done', checked: true }] },
  ], 'My list')
  assert.equal(text, 'My list\n\nProduce\n- 2 onions\n- garlic\n\nDairy\n- 1 l milk')
})

test('nothing left to buy gives an empty string, and odd input is tolerated', () => {
  assert.equal(buildShareText([{ label: 'A', rows: [{ displayName: 'x', checked: true }] }]), '')
  assert.equal(buildShareText(null), '')
  assert.equal(buildShareText([{ rows: [{ displayName: 'salt' }] }]), 'Shopping list\n\n- salt')
})
