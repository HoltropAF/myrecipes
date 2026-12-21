import test from 'node:test'
import assert from 'node:assert/strict'
import { completenessWarnings } from '../src/lib/recipeChecks.js'
import { parseRecipeTemplate } from '../src/lib/recipeTemplate.js'

const complete = `--- RECIPE ---
Name: Eggs
Servings: 2
Total time (minutes): 10
Category: Main dishes
Source (link or description): https://example.com/eggs
Photo (link): https://example.com/eggs.jpg
INGREDIENTS
4 | | eggs
1 | tbsp | oil
STEPS
1. Cook.
--- END RECIPE ---
`

test('a complete recipe has no warnings', () => {
  assert.deepEqual(completenessWarnings(parseRecipeTemplate(complete).recipes), [])
})

test('an empty Info page, an odd category and blank amounts are reported', () => {
  const text = `--- RECIPE ---
Name: Curry
Category: Dinner
Source (link or description): https://example.com/curry (a blog)
INGREDIENTS
| tbsp | soy sauce
| | pak choi | to serve
2 | | chicken thighs
STEPS
1. Cook.
--- END RECIPE ---
`
  const warnings = completenessWarnings(parseRecipeTemplate(text).recipes)
  const all = warnings.join('\n')
  assert.match(all, /Curry: no servings/)
  assert.match(all, /Curry: no total time/)
  assert.match(all, /category "Dinner" is not one the app uses/)
  assert.match(all, /no picture/)
  assert.match(all, /words after the link/)
  assert.match(all, /1 ingredient\(s\) have a unit but no amount \(soy sauce\)/)
})

test('free-text sources and amount-less items like "to serve" are fine', () => {
  const text = complete.replace('https://example.com/eggs\n', "Oma's cookbook\n").replace('1 | tbsp | oil', '| | salt | to taste')
  assert.deepEqual(completenessWarnings(parseRecipeTemplate(text).recipes), [])
})
