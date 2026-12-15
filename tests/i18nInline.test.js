// Every t('inline.…') used in the app has an English and a Dutch text, and
// neither language has leftover keys nobody uses.

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const srcDir = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : /\.jsx?$/.test(entry.name) ? [path.join(dir, entry.name)] : [])
}

const i18n = fs.readFileSync(path.join(srcDir, 'lib/i18n.js'), 'utf8').replace(/\r\n/g, '\n')
const blocks = [...i18n.matchAll(/^ {2}inline: \{\n([\s\S]*?)^ {2}\},$/gm)].map(match => match[1])
const keysOf = block => [...block.matchAll(/^ {4}([a-z0-9_]+): /gm)].map(match => match[1])

test('there is one inline block per language with identical keys', () => {
  assert.equal(blocks.length, 2)
  assert.deepEqual(keysOf(blocks[0]).sort(), keysOf(blocks[1]).sort())
})

test('every inline key used in the app exists, and every key is used', () => {
  const used = new Set()
  for (const file of walk(srcDir)) {
    if (file.endsWith('i18n.js')) continue
    for (const match of fs.readFileSync(file, 'utf8').matchAll(/t\('inline\.([a-z0-9_]+)'\)/g)) used.add(match[1])
  }
  const defined = new Set(keysOf(blocks[0]))
  assert.deepEqual([...used].filter(key => !defined.has(key)), [], 'used but not defined')
  assert.deepEqual([...defined].filter(key => !used.has(key)), [], 'defined but not used')
})
