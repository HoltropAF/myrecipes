// Tests for the cookbook that stays on this device.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createDeviceClient, starterWords, labelRecipes, DEVICE_USER } from '../src/lib/deviceStore.js'
import { collectBackup } from '../src/lib/collectBackup.js'
import { importBackup, parseBackup } from '../src/lib/importUtils.js'

const schema = readFileSync(new URL('../supabase-schema.sql', import.meta.url), 'utf8')

function memoryDb() {
  const tables = {}
  const key = row => row.collection_id ? row.collection_id + row.recipe_id : row.id || row.canonical_name || row.user_id
  return {
    async all(table) { return structuredClone(Object.values(tables[table] || {})) },
    async write(changes) {
      for (const { table, put = [], del = [] } of changes) {
        const rows = tables[table] ||= {}
        for (const row of put) rows[key(row)] = structuredClone(row)
        for (const row of del) delete rows[key(row)]
      }
    },
  }
}
const open = () => createDeviceClient({ db: memoryDb(), loadSchema: async () => schema, shrink: async () => 'data:image/jpeg;base64,AA' })
const pasta = { title: 'Pasta', ingredients: [{ items: [{ name: 'Gezouten boter' }, { name: 'gerookte zalm' }] }] }

test('the starter list has every word of the setup script', () => {
  const start = schema.indexOf('insert into ingredient_tags')
  const lines = schema.slice(start, schema.indexOf(') as v', start)).split('\n').filter(line => line.startsWith("('"))
  assert.ok(lines.length > 100)
  assert.equal(starterWords(schema).length, lines.length)
})

test('saves, finds, sorts, changes and counts like the database', async () => {
  const db = open()
  const { data } = await db.from('recipes').insert({ ...pasta, user_id: DEVICE_USER.id }).select().single()
  assert.ok(data.id && data.created_at)
  assert.equal(data.wishlist, false)
  await db.from('recipes').insert([{ title: 'Brood' }, { title: 'Appeltaart' }])
  const sorted = await db.from('recipes').select('title').order('title', { ascending: false })
  assert.deepEqual(sorted.data, [{ title: 'Pasta' }, { title: 'Brood' }, { title: 'Appeltaart' }])
  assert.equal((await db.from('recipes').update({ wishlist: true }).eq('id', data.id)).data, null)
  assert.equal((await db.from('recipes').select('wishlist').eq('id', data.id).maybeSingle()).data.wishlist, true)
  assert.equal((await db.from('recipes').select('*', { count: 'exact', head: true })).count, 3)
  assert.equal((await db.from('recipes').select('*').eq('id', 'x').maybeSingle()).data, null)
  assert.ok((await db.from('recipes').select('*').eq('id', 'x').single()).error)
  assert.equal((await db.from('recipes').insert({ ...data })).error.code, '23505')
})

test('two changes at the same moment are both kept', async () => {
  const db = open()
  const { data } = await db.from('recipes').insert(pasta).select().single()
  await Promise.all([db.from('recipes').update({ notes: 'a' }).eq('id', data.id), db.from('recipes').update({ tagline: 'b' }).eq('id', data.id)])
  const row = (await db.from('recipes').select('*').single()).data
  assert.deepEqual([row.notes, row.tagline], ['a', 'b'])
})

test('deleting a recipe takes its cooks and links along and keeps the shopping', async () => {
  const db = open()
  const { data: { id } } = await db.from('recipes').insert(pasta).select().single()
  const { data: shelf } = await db.from('collections').insert({ name: 'Weekdays' }).select().single()
  await db.from('collection_recipes').insert({ collection_id: shelf.id, recipe_id: id })
  await db.from('cook_log').insert({ recipe_id: id })
  await db.from('shopping_list').insert({ name: 'zalm', recipe_id: id })
  assert.equal((await db.from('shopping_list').select('recipe_id').not('recipe_id', 'is', null)).data.length, 1)
  assert.equal((await db.from('recipes').delete().eq('id', id).select('id').maybeSingle()).data.id, id)
  assert.deepEqual((await db.from('cook_log').select('*')).data, [])
  assert.deepEqual((await db.from('collection_recipes').select('*')).data, [])
  assert.equal((await db.from('shopping_list').select('*').single()).data.recipe_id, null)
})

test('works out allergen labels, whole words only, with your own words first', async () => {
  const db = open()
  await db.from('recipes').insert(pasta)
  const labels = async () => (await db.from('recipe_computed_tags').select('*').single()).data
  const first = await labels()
  assert.ok(first.allergen_tags.includes('fish') && first.allergen_tags.includes('dairy'))
  assert.deepEqual([first.is_vegan, first.is_vegetarian, first.is_pescatarian_or_better], [false, false, true])
  await db.from('my_ingredient_tags').upsert({ canonical_name: 'boter', tags: ['nuts'] })
  assert.ok(!(await labels()).allergen_tags.includes('dairy'))
  const [row] = labelRecipes([{ id: 1, ingredients: [{ items: [{ name: 'eggplant' }] }] }], [{ canonical_name: 'egg', tags: ['egg'] }])
  assert.deepEqual(row.allergen_tags, [])
  assert.equal(row.is_vegan, true)
})

test('searches the word list with special characters as they are', async () => {
  const db = open()
  await db.from('ingredient_tags').insert({ canonical_name: '100% cacao' })
  const find = async pattern => (await db.from('ingredient_tags').select('canonical_name').ilike('canonical_name', pattern).limit(5)).data
  assert.deepEqual(await find('100\\% CACAO'), [{ canonical_name: '100% cacao' }])
  assert.equal((await find('%a%')).length, 5)
})

test('a backup from this device can be restored somewhere else, photo included', async () => {
  const db = open()
  const photos = db.storage.from('recipe-photos')
  await photos.upload('a.jpg', {})
  await db.from('recipes').insert({ ...pasta, photo_url: photos.getPublicUrl('a.jpg').data.publicUrl })
  await db.from('user_preferences').upsert({ user_id: DEVICE_USER.id, language: 'nl' })
  const other = open()
  await importBackup(other, DEVICE_USER.id, parseBackup(JSON.stringify(await collectBackup(db, DEVICE_USER.id))))
  const { data } = await other.from('recipes').select('*').single()
  assert.equal(data.title, 'Pasta')
  assert.equal(data.photo_url, 'data:image/jpeg;base64,AA')
  assert.equal((await other.from('user_preferences').select('language').single()).data.language, 'nl')
})
