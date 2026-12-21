// Packs a folder into the zip that Import recipe takes, after checking it:
//   <folder>/recipes.txt          one block per recipe
//   <folder>/photos/<name>.jpg    the pictures the recipes point to (jpg, png, webp, gif)
// node scripts/pack-recipe-zip.mjs <folder> [output.zip]

import { readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { parseRecipeTemplate, normalizePhotoPath } from '../src/lib/recipeTemplate.js'
import { sniffImageType } from '../src/lib/recipeZip.js'
import { buildZip } from './zipWrite.mjs'
import { completenessWarnings } from '../src/lib/recipeChecks.js'

try {
  const folder = process.argv[2]
  if (!folder) throw new Error('Usage: node scripts/pack-recipe-zip.mjs <folder> [output.zip]')
  const out = resolve(process.argv[3] || `${resolve(folder)}.zip`)
  const text = await readFile(join(folder, 'recipes.txt'), 'utf8')
  let names = []
  try { names = await readdir(join(folder, 'photos')) } catch { /* no photos folder: all photos are web links */ }
  const files = [{ name: 'recipes.txt', data: Buffer.from(text, 'utf8'), deflate: true }]
  const known = new Set()
  for (const name of names.filter(n => /\.(jpe?g|png|webp|gif)$/i.test(n))) {
    const data = await readFile(join(folder, 'photos', name))
    if (!sniffImageType(data)) throw new Error(`photos/${name} is not a real picture. Download it again.`)
    if (data.length > 8 * 1024 * 1024) throw new Error(`photos/${name} is larger than 8 MB.`)
    files.push({ name: `photos/${name}`, data, deflate: false })
    known.add(normalizePhotoPath(`photos/${name}`))
  }
  const { recipes, errors } = parseRecipeTemplate(text, { files: known })
  if (errors.length) throw new Error(errors.join('\n'))
  const gaps = completenessWarnings(recipes)
  if (gaps.length) console.warn(`Not complete yet (it still imports, but fix these first):\n- ${gaps.join('\n- ')}`)
  await writeFile(out, buildZip(files))
  console.log(`Packed ${recipes.length} recipe(s) and ${files.length - 1} photo(s) into ${basename(out)}.`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
