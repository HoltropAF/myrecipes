// Checks a filled-in recipe template, or a zip with recipes.txt and a photos folder,
// from the command line:
// node scripts/validate-recipe-import.mjs <file.txt | file.zip>

import { readFile } from 'node:fs/promises'
import { parseRecipeTemplate } from '../src/lib/recipeTemplate.js'
import { readRecipeZip, ZIP_MAX_BYTES } from '../src/lib/recipeZip.js'
import { completenessWarnings } from '../src/lib/recipeChecks.js'

try {
  const file = process.argv[2]
  if (!file) throw new Error('Usage: node scripts/validate-recipe-import.mjs <file.txt | file.zip>')
  const buffer = await readFile(file)
  let result, photoCount = 0
  if (/\.zip$/i.test(file)) {
    if (buffer.length > ZIP_MAX_BYTES) throw new Error('Use a zip smaller than 40 MB.')
    const { text, files, skipped } = await readRecipeZip(new File([buffer], 'recipes.zip'))
    for (const note of skipped) console.warn(`Left out: ${note}`)
    result = parseRecipeTemplate(text, { files })
    photoCount = files.size
  } else {
    if (buffer.length > 500000) throw new Error('Use a file smaller than 500 KB.')
    result = parseRecipeTemplate(buffer.toString('utf8'))
  }
  if (result.errors.length) throw new Error(result.errors.join('\n'))
  const gaps = completenessWarnings(result.recipes)
  if (gaps.length) console.warn(`Not complete yet (the app would still import it):\n- ${gaps.join('\n- ')}`)
  console.log(`Valid: ${result.recipes.length} recipe(s)${photoCount ? `, ${photoCount} photo(s) in the zip` : ''}.`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
