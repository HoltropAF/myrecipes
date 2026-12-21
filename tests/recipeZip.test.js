// Tests for importing a recipe zip: reading it, photo files in the template,
// refusing bad zips, and uploading the photos when saving.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readRecipeZip } from '../src/lib/recipeZip.js'
import { parseRecipeTemplate, saveTemplateRecipes, hasLocalPhotos } from '../src/lib/recipeTemplate.js'
import { buildZip } from '../scripts/zipWrite.mjs'

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40, 7)])
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(40, 3)])

const recipes = `--- RECIPE ---
Name: Bulgogi
Photo (link): photos/Bulgogi.JPG
INGREDIENTS
2 | cup | shaved beef
STEPS
1. Mix the sauce. | photo: photos/step1.png
2. Cook.
--- END RECIPE ---
--- RECIPE ---
Name: Eggs
Photo (link): https://example.com/eggs.jpg
INGREDIENTS
2 | | eggs
STEPS
1. Boil.
--- END RECIPE ---`

const zipFile = (entries, name = 'recipes.zip') => new File([buildZip(entries)], name)
const standard = () => zipFile([
  { name: 'recipes.txt', data: Buffer.from(recipes), deflate: true },
  { name: 'photos/Bulgogi.JPG', data: jpeg },
  { name: 'photos/step1.png', data: png },
])

test('a zip with recipes.txt and photos is read, deflated or stored', async () => {
  const { text, files } = await readRecipeZip(standard())
  assert.match(text, /Name: Bulgogi/)
  assert.deepEqual([...files.keys()].sort(), ['photos/bulgogi.jpg', 'photos/step1.png'])
  assert.equal(files.get('photos/bulgogi.jpg').type, 'image/jpeg')
  assert.equal(files.get('photos/step1.png').type, 'image/png')
})

test('a folder wrapped around everything is looked through, and junk is ignored', async () => {
  const { files } = await readRecipeZip(zipFile([
    { name: 'my recipes/recipes.txt', data: Buffer.from(recipes) },
    { name: 'my recipes/photos/Bulgogi.JPG', data: jpeg },
    { name: 'my recipes/photos/step1.png', data: png },
    { name: '__MACOSX/photos/._step1.png', data: png },
  ]))
  assert.equal(files.size, 2)
})

test('a file that only pretends to be a picture is left out and reported', async () => {
  const { files, skipped } = await readRecipeZip(zipFile([
    { name: 'recipes.txt', data: Buffer.from(recipes) },
    { name: 'photos/Bulgogi.JPG', data: Buffer.from('<svg onload="alert(1)"></svg>') },
  ]))
  assert.equal(files.size, 0)
  assert.match(skipped[0], /not a picture/)
})

test('bad zips are refused with a plain message', async () => {
  await assert.rejects(readRecipeZip(new File([Buffer.from('not a zip at all, just text')], 'x.zip')), /not a zip/)
  await assert.rejects(readRecipeZip(zipFile([{ name: 'photos/a.jpg', data: jpeg }])), /recipes\.txt/)
})

test('photo files must exist in the zip, and a plain upload without a zip says so', async () => {
  const { files } = await readRecipeZip(standard())
  const ok = parseRecipeTemplate(recipes, { files })
  assert.deepEqual(ok.errors, [])
  assert.equal(ok.recipes[0].photo_file, 'photos/bulgogi.jpg')
  assert.equal(ok.recipes[0].steps[0].items[0].image_file, 'photos/step1.png')
  assert.equal(ok.recipes[1].photo_url, 'https://example.com/eggs.jpg')
  assert.ok(hasLocalPhotos(ok.recipes[0]) && !hasLocalPhotos(ok.recipes[1]))
  assert.match(parseRecipeTemplate(recipes).errors[0], /Upload the \.zip/)
  files.delete('photos/step1.png')
  assert.match(parseRecipeTemplate(recipes, { files }).errors[0], /not in the zip/)
})

test('photo paths cannot climb out of the zip or name other places', () => {
  const files = new Map()
  for (const bad of ['../secret.jpg', '/etc/pic.jpg', 'C:\\pic.jpg', 'photos/a.svg', 'file:///x.jpg']) {
    assert.ok(parseRecipeTemplate(recipes.replace('photos/Bulgogi.JPG', bad), { files }).errors.length, bad)
  }
})

function fakeClient({ failInsert = false } = {}) {
  const calls = { uploads: [], removed: [], rows: null }
  return {
    calls,
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    storage: { from: () => ({
      upload: async (path, file, options) => { calls.uploads.push({ path, type: options.contentType }); return { error: null } },
      getPublicUrl: path => ({ data: { publicUrl: `https://files.test/${path}` } }),
      remove: async paths => { calls.removed.push(...paths); return { error: null } },
    }) },
    from: () => ({ insert: async rows => { calls.rows = rows; return { error: failInsert ? { message: 'nope' } : null } } }),
  }
}

test('saving uploads each photo once, swaps in its link and drops the temporary fields', async () => {
  const { files } = await readRecipeZip(standard())
  const { recipes: parsed } = parseRecipeTemplate(recipes, { files })
  const client = fakeClient()
  assert.equal(await saveTemplateRecipes(client, parsed, files), 2)
  assert.equal(client.calls.uploads.length, 2)
  assert.deepEqual(client.calls.uploads.map(u => u.type).sort(), ['image/jpeg', 'image/png'])
  const [first, second] = client.calls.rows
  assert.match(first.photo_url, /^https:\/\/files\.test\/u1\/.+\.jpg$/)
  assert.match(first.steps[0].items[0].image_url, /\.png$/)
  assert.equal('photo_file' in first, false)
  assert.equal('image_file' in first.steps[0].items[0], false)
  assert.equal(second.photo_url, 'https://example.com/eggs.jpg')
})

test('pictures are removed again when the recipes could not be saved', async () => {
  const { files } = await readRecipeZip(standard())
  const { recipes: parsed } = parseRecipeTemplate(recipes, { files })
  const client = fakeClient({ failInsert: true })
  await assert.rejects(saveTemplateRecipes(client, parsed, files), /Could not import/)
  assert.equal(client.calls.removed.length, 2)
})
