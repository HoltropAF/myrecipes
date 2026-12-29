// The cookbook on this device: the few Supabase calls the app makes, answered from
// the browser's own storage. Nothing here goes over the network.
//
// `db` keeps the rows: { all(table), write([{ table, put, del }]) }. The browser uses
// IndexedDB (openDeviceDb below), the tests a plain object.

export const DEVICE_USER = { id: '00000000-0000-4000-8000-000000000001', email: '' }

const KEYS = {
  recipes: ['id'], recipe_groups: ['id'], collections: ['id'], cook_log: ['id'], shopping_list: ['id'], meal_groups: ['id'],
  ingredient_tags: ['id'], collection_recipes: ['collection_id', 'recipe_id'], my_ingredient_tags: ['canonical_name'], user_preferences: ['user_id'],
}
const now = () => new Date().toISOString()
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-') }

// What the database fills in by itself; see supabase-schema.sql.
const DEFAULTS = {
  recipes: () => ({ tags: [], ingredients: [], steps: [], variants: [], group_id: null, photo_url: null, nutrition_is_estimate: true, wishlist: false, updated_at: now() }),
  cook_log: () => ({ cooked_date: today(), thumbs: null, notes: null }),
  shopping_list: () => ({ checked: false, recipe_id: null, amount: null, unit: null }),
  meal_groups: () => ({ recipe_ids: [], notes: null }),
  collections: () => ({ emoji: '📚', description: null }),
  ingredient_tags: () => ({ tags: [], substitutes: [], reviewed: false }),
  my_ingredient_tags: () => ({ tags: [] }),
  user_preferences: () => ({ unit_system: 'metric', theme: 'auto', language: 'en', recipe_view_mode: 'folders', recipe_search_mode: 'title', compact_mode: false }),
}

// What goes, or lets go, together with a deleted row.
const CASCADE = {
  recipes: [['cook_log', 'recipe_id', true], ['collection_recipes', 'recipe_id', true], ['shopping_list', 'recipe_id', false]],
  recipe_groups: [['recipes', 'group_id', false]],
  collections: [['collection_recipes', 'collection_id', true]],
}

const keyOf = (table, row) => JSON.stringify(KEYS[table].map(column => row[column]))
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function likePattern(pattern) {
  let out = ''
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '\\' && i + 1 < pattern.length) out += escapeRegExp(pattern[++i])
    else out += pattern[i] === '%' ? '.*' : pattern[i] === '_' ? '.' : escapeRegExp(pattern[i])
  }
  return new RegExp(`^${out}$`, 'is')
}

function compare(a, b) {
  if (a === b) return 0
  if (a == null) return 1
  if (b == null) return -1
  return a < b ? -1 : 1
}

/** The allergen labels of every recipe; the database does this in recompute_recipe_tags(). */
export function labelRecipes(recipes, words) {
  const patterns = words.filter(word => word.tags?.length).map(word => ({
    tags: word.tags,
    find: new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(word.canonical_name.toLowerCase())}(?![\\p{L}\\p{N}_])`, 'u'),
  }))
  return recipes.map(recipe => {
    const names = (recipe.ingredients || []).flatMap(group => (group.items || []).map(item => String(item.name || '').toLowerCase())).join('\n')
    const tags = [...new Set(patterns.filter(word => word.find.test(names)).flatMap(word => word.tags))].sort()
    const without = list => !list.some(tag => tags.includes(tag))
    return {
      recipe_id: recipe.id, allergen_tags: tags,
      is_vegan: without(['meat', 'fish', 'shellfish', 'dairy', 'egg']),
      is_vegetarian: without(['meat', 'fish', 'shellfish']),
      is_pescatarian_or_better: without(['meat']),
    }
  })
}

/** The starter list of ingredients, read from the same script that sets up a database. */
export function starterWords(schema) {
  const start = schema.indexOf('insert into ingredient_tags')
  const rows = schema.slice(start, schema.indexOf(') as v', start))
  return [...rows.matchAll(/^\('((?:[^']|'')*)', '\{([^}']*)\}', '((?:[^']|'')*)'\)/gm)].map(([, name, tags, substitutes]) => ({
    id: crypto.randomUUID(), canonical_name: name.replaceAll("''", "'"),
    tags: tags ? tags.split(',').map(tag => tag.replaceAll('"', '').trim()) : [],
    substitutes: JSON.parse(substitutes.replaceAll("''", "'")), reviewed: true, created_at: now(),
  }))
}

export function createDeviceClient({ db, loadSchema, shrink = null }) {
  // One at a time, so two changes in a row cannot undo each other.
  let queue = Promise.resolve()
  const inTurn = work => { const run = queue.then(work); queue = run.catch(() => {}); return run }

  async function rowsOf(table) {
    if (table === 'recipe_computed_tags') {
      const [recipes, shared, mine] = [await rowsOf('recipes'), await rowsOf('ingredient_tags'), await rowsOf('my_ingredient_tags')]
      const own = new Set(mine.map(word => word.canonical_name))
      return labelRecipes(recipes, [...mine, ...shared.filter(word => !own.has(word.canonical_name.toLowerCase()))])
    }
    if (!KEYS[table]) throw new Error(`${table} is not kept on this device`)
    const rows = await db.all(table)
    if (table !== 'ingredient_tags' || rows.length) return rows
    const words = starterWords(await loadSchema())
    await db.write([{ table, put: words }])
    return words
  }

  class Query {
    constructor(table) { this.table = table; this.action = 'select'; this.tests = []; this.sorts = [] }
    #where(test) { this.tests.push(test); return this }
    select(columns = '*', { count, head } = {}) { this.columns = columns; this.count = count; this.head = head; this.returning = true; return this }
    insert(values) { this.action = 'insert'; this.values = [values].flat(); return this }
    upsert(values, { ignoreDuplicates = false } = {}) { this.action = 'upsert'; this.values = [values].flat(); this.ignoreDuplicates = ignoreDuplicates; return this }
    update(patch) { this.action = 'update'; this.patch = patch; return this }
    delete() { this.action = 'delete'; return this }
    eq(column, value) { return this.#where(row => row[column] === value) }
    in(column, values) { return this.#where(row => values.includes(row[column])) }
    is(column, value) { return this.#where(row => (row[column] ?? null) === value) }
    not(column, operator, value) {
      if (operator !== 'is') throw new Error(`not ${operator} is not supported on this device`)
      return this.#where(row => (row[column] ?? null) !== value)
    }
    ilike(column, pattern) { const like = likePattern(pattern); return this.#where(row => like.test(row[column] ?? '')) }
    order(column, { ascending = true } = {}) { this.sorts.push([column, ascending ? 1 : -1]); return this }
    limit(count) { this.slice = [0, count]; return this }
    range(from, to) { this.slice = [from, to + 1]; return this }
    single() { this.one = 'single'; return this }
    maybeSingle() { this.one = 'maybe'; return this }

    then(resolve, reject) {
      return inTurn(() => this.#run()).catch(error => ({
        data: null, count: null, status: 400,
        error: { message: error?.name === 'QuotaExceededError' ? 'This device has no room left. Make a backup and free up some space.' : error?.message || String(error), code: error?.code || '' },
      })).then(resolve, reject)
    }

    async #change() {
      const { table } = this
      const existing = await rowsOf(table)
      if (this.action === 'insert' || this.action === 'upsert') {
        const known = new Map(existing.map(row => [keyOf(table, row), row]))
        const put = []
        for (const values of this.values) {
          const given = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined))
          const row = { ...(KEYS[table][0] === 'id' ? { id: crypto.randomUUID() } : {}), user_id: DEVICE_USER.id, created_at: now(), ...DEFAULTS[table]?.(), ...given }
          const key = keyOf(table, row)
          const old = known.get(key)
          if (old && this.action === 'insert') throw Object.assign(new Error('This is already saved.'), { code: '23505' })
          if (old && this.ignoreDuplicates) continue
          const next = old ? { ...old, ...given } : row
          known.set(key, next)
          put.push(next)
        }
        await db.write([{ table, put }])
        return put
      }
      const matches = existing.filter(row => this.tests.every(test => test(row)))
      if (this.action === 'update') {
        const put = matches.map(row => ({ ...row, ...this.patch }))
        await db.write([{ table, put }])
        return put
      }
      const changes = [{ table, del: matches }]
      const gone = new Set(matches.map(row => row.id))
      for (const [other, column, remove] of matches.length ? CASCADE[table] || [] : []) {
        const linked = (await rowsOf(other)).filter(row => gone.has(row[column]))
        changes.push(remove ? { table: other, del: linked } : { table: other, put: linked.map(row => ({ ...row, [column]: null })) })
      }
      await db.write(changes)
      return matches
    }

    async #run() {
      let rows = this.action === 'select' ? (await rowsOf(this.table)).filter(row => this.tests.every(test => test(row))) : await this.#change()
      const count = this.count ? rows.length : null
      if (this.action !== 'select' && !this.returning) return { data: null, error: null, count: null, status: 204 }
      if (this.head) return { data: null, error: null, count, status: 200 }
      if (this.sorts.length) rows = [...rows].sort((a, b) => this.sorts.reduce((result, [column, way]) => result || way * compare(a[column], b[column]), 0))
      if (this.slice) rows = rows.slice(...this.slice)
      if (this.columns && this.columns !== '*') {
        const columns = this.columns.split(',').map(column => column.trim())
        rows = rows.map(row => Object.fromEntries(columns.map(column => [column, row[column] ?? null])))
      }
      if (!this.one) return { data: rows, error: null, count, status: 200 }
      if (rows.length === 1 || (this.one === 'maybe' && !rows.length)) return { data: rows[0] ?? null, error: null, count, status: 200 }
      return { data: null, error: { code: 'PGRST116', message: 'Expected one row' }, count: null, status: 406 }
    }
  }

  // A picture lives inside its recipe, so it is also in the backup.
  const pictures = new Map()
  const bucket = {
    async upload(path, file) {
      try { pictures.set(path, await (shrink || readAsAddress)(file)); return { data: { path }, error: null } }
      catch (error) { return { data: null, error } }
    },
    getPublicUrl: path => ({ data: { publicUrl: pictures.get(path) || '' } }),
    async remove(paths) { for (const path of paths) pictures.delete(path); return { data: [], error: null } },
  }

  return {
    from: table => new Query(table),
    rpc: async name => ({ data: name === 'can_edit_dictionary', error: null }),
    storage: { from: () => bucket },
  }
}

function readAsAddress(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/** Large photos are made smaller, so a whole cookbook fits on a phone. */
export async function shrinkPhoto(file, longest = 1400) {
  try {
    const picture = await createImageBitmap(file)
    const scale = Math.min(1, longest / Math.max(picture.width, picture.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(picture.width * scale)
    canvas.height = Math.round(picture.height * scale)
    const context = canvas.getContext('2d')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(picture, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.85)
  } catch {
    return readAsAddress(file)
  }
}

/** The browser's own database. Opened on first use. */
export function openDeviceDb(name = 'myrecipes-device') {
  let opening
  const open = () => opening ||= new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1)
    request.onupgradeneeded = () => { for (const [table, keyPath] of Object.entries(KEYS)) request.result.createObjectStore(table, { keyPath }) }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => { opening = null; reject(request.error) }
  })
  return {
    async all(table) {
      const db = await open()
      return new Promise((resolve, reject) => {
        const request = db.transaction(table).objectStore(table).getAll()
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    },
    async write(changes) {
      const db = await open()
      return new Promise((resolve, reject) => {
        const work = db.transaction(changes.map(change => change.table), 'readwrite')
        work.oncomplete = () => resolve()
        work.onerror = work.onabort = () => reject(work.error)
        for (const { table, put = [], del = [] } of changes) {
          const store = work.objectStore(table)
          for (const row of put) store.put(row)
          for (const row of del) store.delete(KEYS[table].map(column => row[column]))
        }
      })
    },
  }
}
