import test from 'node:test'
import assert from 'node:assert/strict'
import { collectBackup } from '../src/lib/collectBackup.js'

function database({ failAt, missingDictionary = false } = {}) {
  const recipes = Array.from({ length: 1_207 }, (_, index) => ({ id: index + 1, title: 'Recipe ' + index }))
  const offsets = []
  const client = {
    from(table) {
      let countRequested
      const query = {
        select(_columns, options) { countRequested = options?.count === 'exact'; return this },
        eq(key, value) { assert.deepEqual([key, value], ['user_id', 'owner']); return this },
        order() { return this },
        maybeSingle: async () => ({ data: { theme: 'dark' } }),
        async range(start, end) {
          if (table === 'my_ingredient_tags' && missingDictionary) return { error: { code: 'PGRST205' } }
          const data = table === 'recipes' ? recipes : []
          if (table === 'recipes') offsets.push(start)
          if (table === 'recipes' && start === failAt) return { error: { message: 'request failed' } }
          return { data: data.slice(start, Math.min(end + 1, start + 350)), count: countRequested ? data.length : null }
        },
      }
      return query
    },
  }
  return { client, offsets, recipes }
}

test('backup reads past a server row cap while retaining the v3 file shape', async () => {
  const { client, offsets, recipes } = database({ missingDictionary: true })
  const backup = await collectBackup(client, 'owner')
  assert.deepEqual(offsets, [0, 350, 700, 1050])
  assert.deepEqual(backup.recipes, recipes)
  assert.deepEqual(backup.my_ingredient_tags, [])
  assert.equal(backup.version, 3)
})

test('backup rejects a later page error instead of returning partial records', async () => {
  const { client } = database({ failAt: 350 })
  await assert.rejects(collectBackup(client, 'owner'), /Could not export recipes: request failed/)
})
