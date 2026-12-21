// Reads and writes the plain-text recipe template (docs/recipe-template.txt):
// parses filled-in templates into recipe rows, flags duplicates and saves them.

import { cleanSource } from './recipeSource.js'

const fields = {
  Name: 'title', 'Short description': 'tagline', Servings: 'servings',
  'Total time (minutes)': 'total_minutes', Category: 'category', Subcategory: 'subcategory',
  'Tags (separate with commas)': 'tags', 'Source (link or description)': 'source',
  'Fridge storage': 'fridge_storage', 'Freezer friendly (yes/no)': 'freezer_friendly',
  Reheating: 'reheat_instructions', 'Prep ahead': 'prep_ahead', 'Photo (link)': 'photo_url',
}

// Photos are links to where the picture already lives (usually the recipe's own
// website); only plain http(s) links are accepted.
const isPhotoLink = value => /^https?:\/\/\S+$/i.test(value)

// A photo can also be a file inside the .zip that came with the template, written
// as a relative path such as photos/bulgogi.jpg. Never a drive letter or a ..
const PHOTO_FILE = /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[^\s|:\\]+\.(?:jpe?g|png|webp|gif)$/i
export const normalizePhotoPath = value => String(value).trim().replace(/\\/g, '/').replace(/^(?:\.\/)+/, '').toLowerCase()
const isPhotoFile = value => PHOTO_FILE.test(value.replace(/^(?:\.\/)+/, ''))
const PHOTO_HELP = 'a web link starting with http:// or https://, or the path of a photo in the zip such as photos/dish.jpg'
const titleKey = title => title.trim().toLocaleLowerCase().replace(/\s+/g, ' ')

// Deliberately strict: an unrecognised line is reported, never silently discarded.
// `files` (optional) is the set of photo paths that came in the same .zip; without
// it, a recipe that points to a photo file is reported instead of silently losing it.
export function parseRecipeTemplate(text, { files } = {}) {
  if (text.length > 500000) throw new Error('Use a file smaller than 500 KB.')
  const recipes = []
  const errors = []
  let recipe = null, section = null, seen = new Set()
  const fail = (line, message) => errors.push(`Line ${line}: ${message}`)
  // Returns true when the photo file is usable; reports it otherwise.
  const checkFile = (n, path) => {
    if (!files) { fail(n, `The photo ${path} is a file. Upload the .zip that holds it, or use a web link.`); return false }
    if (!(files.has ? files.has(normalizePhotoPath(path)) : false)) { fail(n, `The photo ${path} is not in the zip.`); return false }
    return true
  }
  const groupFor = (key) => {
    if (!recipe[key].length) recipe[key].push({ group: null, items: [] })
    return recipe[key].at(-1)
  }
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim(), n = index + 1
    if (!line || line.startsWith('#')) return
    if (line === '--- RECIPE ---') {
      if (recipe) fail(n, 'Finish the previous recipe with --- END RECIPE ---.')
      recipe = { id: crypto.randomUUID(), title: '', tagline: null, servings: null, total_minutes: null,
        category: null, subcategory: null, tags: [], source: null, photo_url: null, ingredients: [], steps: [], notes: '', variants: [],
        fridge_storage: null, freezer_friendly: null, reheat_instructions: null, prep_ahead: null }
      section = null; seen = new Set()
      return
    }
    if (!recipe) { fail(n, 'Start with --- RECIPE --- (put instructions after #).'); return }
    if (line === '--- END RECIPE ---') {
      if (!recipe.title) fail(n, 'Name is required.')
      for (const key of ['ingredients', 'steps']) {
        recipe[key] = recipe[key].filter(g => g.items.length)
        if (!recipe[key].length) fail(n, `${recipe.title || 'Recipe'} needs ${key}.`)
      }
      recipes.push(recipe); recipe = null; section = null
      return
    }
    if (['INGREDIENTS', 'STEPS', 'NOTES', 'VARIATIONS (optional)'].includes(line)) {
      section = line
      return
    }
    if (!section) {
      const colon = line.indexOf(':')
      const label = line.slice(0, colon), value = line.slice(colon + 1).trim(), key = fields[label]
      if (colon < 0 || !key) { fail(n, 'Unknown field. Keep the labels from the template.'); return }
      if (seen.has(key)) fail(n, `The field ${label} occurs twice.`)
      seen.add(key)
      if (key === 'servings' || key === 'total_minutes') {
        if (value && (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 2147483647)) fail(n, `${label} must be a positive whole number.`)
        recipe[key] = value ? Number(value) : null
      } else if (key === 'freezer_friendly') {
        if (!value) recipe[key] = null
        else if (/^y(es)?$/i.test(value)) recipe[key] = true
        else if (/^n(o)?$/i.test(value)) recipe[key] = false
        else fail(n, `${label} must be yes, no, or left blank.`)
      } else if (key === 'photo_url') {
        if (value && isPhotoLink(value)) recipe[key] = value
        else if (value && isPhotoFile(value)) { if (checkFile(n, value)) recipe.photo_file = normalizePhotoPath(value) }
        else if (value) fail(n, `${label} must be ${PHOTO_HELP}, or blank.`)
      } else recipe[key] = key === 'tags' ? [...new Set(value.split(',').map(s => s.trim()).filter(Boolean))] : key === 'source' ? cleanSource(value) : value || null
      return
    }
    if (section === 'NOTES' || section === 'VARIATIONS (optional)') {
      if (section === 'VARIATIONS (optional)' && !seen.has('variationNotes')) {
        recipe.notes += '\n\nVariations:\n'; seen.add('variationNotes')
      }
      recipe.notes += (recipe.notes && !recipe.notes.endsWith('\n') ? '\n' : '') + line
      return
    }
    const key = section === 'INGREDIENTS' ? 'ingredients' : 'steps'
    if (/^\[.+\]$/.test(line)) { recipe[key].push({ group: line.slice(1, -1), items: [] }); return }
    if (key === 'ingredients') {
      const parts = line.split('|').map(s => s.trim())
      if (parts.length < 3 || parts.length > 4 || !parts[2]) { fail(n, 'Use amount | unit | ingredient | optional note.'); return }
      const [amount, unit, name, note] = parts
      if (amount && (!/^\d+(?:[.,]\d+)?$/.test(amount) || !Number.isFinite(Number(amount.replace(',', '.'))) || Number(amount.replace(',', '.')) <= 0)) {
        fail(n, 'Amount must be a positive number (for example 0.5), or blank.'); return
      }
      groupFor(key).items.push({ id: crypto.randomUUID(), amount: amount ? Number(amount.replace(',', '.')) : null, unit: unit || null, name, note: note || null })
    } else {
      const match = line.match(/^\d+[.)]\s*(.+)$/)
      if (!match) { fail(n, 'Write a numbered instruction, for example 1. Boil the water.'); return }
      // Optional step photo: "3. Fold the dough. | photo: https://..."
      const [content, photo] = match[1].split(/\s*\|\s*photo:\s*/i)
      const photoValue = photo === undefined ? undefined : photo.trim()
      if (photoValue !== undefined && !isPhotoLink(photoValue) && !isPhotoFile(photoValue)) { fail(n, `A step photo must be ${PHOTO_HELP}.`); return }
      const item = { id: crypto.randomUUID(), content: content.trim(), timer_seconds: null }
      if (photoValue && isPhotoLink(photoValue)) item.image_url = photoValue
      else if (photoValue && checkFile(n, photoValue)) item.image_file = normalizePhotoPath(photoValue)
      else if (photoValue) return
      groupFor(key).items.push(item)
    }
  })
  if (recipe) errors.push('Finish the last recipe with --- END RECIPE ---.')
  if (!recipes.length) errors.push('The file contains no complete recipes.')
  if (recipes.length > 100) errors.push('Import at most 100 recipes at a time.')
  return { recipes, errors }
}

export function markTemplateDuplicates(recipes, existing) {
  const titles = new Set(existing.map(r => titleKey(r.title || '')))
  return recipes.map(recipe => {
    const key = titleKey(recipe.title || '')
    const duplicate = titles.has(key)
    titles.add(key)
    return { recipe, duplicate }
  })
}

/** True when a recipe still points to a photo file from the zip (it has no web link yet). */
export const hasLocalPhotos = recipe => Boolean(recipe.photo_file || recipe.steps?.some(g => g.items.some(item => item.image_file)))

const PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }
const MAX_PHOTO_BYTES = 8 * 1024 * 1024

// Uploads the photos that came in the zip to the person's own folder in the
// photo bucket, once per file, and returns the public link for each path.
async function uploadZipPhotos(client, userId, recipes, files, uploaded) {
  const wanted = new Set()
  for (const r of recipes) {
    if (r.photo_file) wanted.add(r.photo_file)
    for (const g of r.steps) for (const item of g.items) if (item.image_file) wanted.add(item.image_file)
  }
  const links = new Map()
  let index = 0
  for (const path of wanted) {
    const file = files?.get(path)
    const ext = file && PHOTO_TYPES[file.type]
    if (!ext) throw new Error(`The photo ${path} is not a jpg, png, webp or gif picture.`)
    if (file.size > MAX_PHOTO_BYTES) throw new Error(`The photo ${path} is larger than 8 MB.`)
    const target = `${userId}/${Date.now()}-${index++}.${ext}`
    const { error } = await client.storage.from('recipe-photos').upload(target, file, { contentType: file.type, upsert: false })
    if (error) throw new Error(`Could not upload ${path}: ${error.message}`)
    uploaded.push(target)
    links.set(path, client.storage.from('recipe-photos').getPublicUrl(target).data.publicUrl)
  }
  return links
}

// `files` maps zip paths to picture files; only needed when recipes point to them.
export async function saveTemplateRecipes(client, recipes, files = null) {
  if (!recipes.length || recipes.length > 100) throw new Error('Choose between 1 and 100 recipes.')
  const { data, error: authError } = await client.auth.getUser()
  if (authError || !data?.user) throw new Error('Sign in before importing recipes.')
  const uploaded = []
  try {
    const links = await uploadZipPhotos(client, data.user.id, recipes, files, uploaded)
    const rows = recipes.map(({ photo_file: photoFile, ...r }) => ({
      ...r,
      user_id: data.user.id,
      ...(photoFile ? { photo_url: links.get(photoFile) } : {}),
      steps: r.steps.map(g => ({ ...g, items: g.items.map(({ image_file: imageFile, ...item }) => imageFile ? { ...item, image_url: links.get(imageFile) } : item) })),
    }))
    // A single insert is atomic. Stable preview IDs prevent a retry from creating copies.
    const { error } = await client.from('recipes').insert(rows)
    if (error) throw new Error(error.code === '23505'
      ? 'These recipes may already have been saved. Refresh your cookbook before trying again.'
      : `Could not import recipes: ${error.message}`)
  } catch (err) {
    // Do not leave pictures behind for recipes that were not saved.
    if (uploaded.length) { try { await client.storage.from('recipe-photos').remove(uploaded) } catch { /* best effort */ } }
    throw err
  }
  return recipes.length
}
