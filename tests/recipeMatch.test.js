import test from 'node:test'
import assert from 'node:assert/strict'
import { matchRecipes } from '../src/lib/recipeMatch.js'

const recipes = [
  { id: 'a', title: 'Chili con Carne' },
  { id: 'b', title: 'Vegetarian chili' },
  { id: 'c', title: 'Chili Con Queso' },
  { id: 'd', title: 'Crème brûlée' },
  { id: 'e', title: 'Tiramisu' },
]

test('titles that start with the typed words come first', () => {
  assert.deepEqual(matchRecipes(recipes, 'chili').map(r => r.id), ['a', 'c', 'b'])
})

test('capitals and accents do not matter', () => {
  assert.deepEqual(matchRecipes(recipes, 'CREME').map(r => r.id), ['d'])
  assert.deepEqual(matchRecipes(recipes, '  tira ').map(r => r.id), ['e'])
})

test('recipes already on the list are left out', () => {
  assert.deepEqual(matchRecipes(recipes, 'chili', ['a', 'b']).map(r => r.id), ['c'])
})

test('nothing typed, or nothing found, gives no suggestions', () => {
  assert.deepEqual(matchRecipes(recipes, ''), [])
  assert.deepEqual(matchRecipes(recipes, '   '), [])
  assert.deepEqual(matchRecipes(recipes, 'pizza'), [])
  assert.deepEqual(matchRecipes(null, 'chili'), [])
})

test('at most five suggestions', () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ id: String(i), title: 'Pasta ' + i }))
  assert.equal(matchRecipes(many, 'pasta').length, 5)
})
