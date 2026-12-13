const PAGE_SIZE = 500
const TABLES = ['recipes', 'cook_log', 'shopping_list', 'meal_groups', 'collections', 'collection_recipes', 'recipe_groups']

async function readAllRows(supabase, table, userId) {
  const collectionLinks = table === 'collection_recipes'
  const personalWords = table === 'my_ingredient_tags'
  const rows = []
  let expected = 0
  do {
    let query = supabase.from(table).select(
      personalWords ? 'canonical_name, tags' : '*',
      rows.length === 0 ? { count: 'exact' } : undefined,
    )
    if (collectionLinks) query = query.order('collection_id').order('recipe_id')
    else query = query.eq('user_id', userId).order(personalWords ? 'canonical_name' : 'id')
    const { data, count, error } = await query.range(rows.length, rows.length + PAGE_SIZE - 1)
    if (error) {
      if (personalWords && rows.length === 0 && ['42P01', 'PGRST205'].includes(error.code)) return []
      throw new Error('Could not export ' + table + ': ' + error.message)
    }
    if (rows.length === 0) {
      if (!Number.isInteger(count)) throw new Error('Could not verify the number of rows in ' + table)
      expected = count
    }
    if (!data.length && rows.length < expected) throw new Error('Rows changed during export of ' + table + '. Try again.')
    // A configured server cap can make any page shorter than PAGE_SIZE.
    rows.push(...data)
  } while (rows.length < expected)
  return rows
}

export async function collectBackup(supabase, userId) {
  if (!userId) throw new Error('Sign in before exporting your backup.')
  const tables = [...TABLES, 'my_ingredient_tags']
  const [results, preferences] = await Promise.all([
    Promise.all(tables.map(table => readAllRows(supabase, table, userId))),
    supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
  ])
  if (preferences.error) throw new Error('Could not export preferences: ' + preferences.error.message)

  return {
    exported_at: new Date().toISOString(),
    app: 'myrecipes',
    version: 3,
    ...Object.fromEntries(tables.map((table, index) => [table, results[index]])),
    preferences: preferences.data || null,
  }
}
