import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanSource, describeSource, SOURCE_MAX } from '../src/lib/recipeSource.js'
import { parseRecipeTemplate } from '../src/lib/recipeTemplate.js'

test('a link shows as its site name and stays a link', () => {
  const shown = describeSource('https://www.cafemaddy.com/blog/r0iv3pxd8hn3zt09a2px1vl0w36cax?rq=Bulgogi')
  assert.equal(shown.label, 'cafemaddy.com')
  assert.equal(shown.href, 'https://www.cafemaddy.com/blog/r0iv3pxd8hn3zt09a2px1vl0w36cax?rq=Bulgogi')
  assert.equal(describeSource('https://www.instagram.com/reel/DhIxSoYT0is/').label, 'instagram.com')
})

test('words are shown as they are and are not links', () => {
  assert.deepEqual(describeSource("  Oma's cookbook  "), { label: "Oma's cookbook", href: null })
  assert.deepEqual(describeSource('javascript:alert(1)'), { label: 'javascript:alert(1)', href: null })
  assert.deepEqual(describeSource('https://'), { label: 'https://', href: null })
})

test('empty sources show and save as nothing', () => {
  assert.equal(describeSource(''), null)
  assert.equal(describeSource(null), null)
  assert.equal(cleanSource('   '), null)
  assert.equal(cleanSource(undefined), null)
})

test('a very long source is cut at the limit', () => {
  const long = 'https://example.com/' + 'a'.repeat(1000)
  assert.equal(cleanSource(long).length, SOURCE_MAX)
  assert.equal(describeSource(long).label, 'example.com')
})

test('the import cuts a very long source too', () => {
  const text = `--- RECIPE ---
Name: Test
Source (link or description): https://example.com/${'b'.repeat(900)}
INGREDIENTS
2 | | egg
STEPS
1. Boil it.
--- END RECIPE ---
`
  const { recipes } = parseRecipeTemplate(text)
  assert.equal(recipes[0].source.length, SOURCE_MAX)
})

test('words after a link do not break it', () => {
  const shown = describeSource('https://www.cafemaddy.com/blog/r0iv3pxd8hn3zt09a2px1vl0w36cax (Cafe Maddy)')
  assert.equal(shown.label, 'cafemaddy.com')
  assert.equal(shown.href, 'https://www.cafemaddy.com/blog/r0iv3pxd8hn3zt09a2px1vl0w36cax')
  assert.equal(describeSource('https://www.instagram.com/reel/DhIxSoYT0is/ (@foodeanie, 19 December 2026)').href, 'https://www.instagram.com/reel/DhIxSoYT0is/')
  assert.equal(describeSource('Saved from https://example.com/pasta.').href, 'https://example.com/pasta')
})
