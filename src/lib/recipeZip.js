// Reads a recipe .zip: one recipes.txt plus the pictures it points to. Small and
// strict on purpose: no password zips, no zip64, and hard limits on how much a
// file may unpack to, so a hostile zip cannot fill the phone's memory.
// The browser (and Node 22) unpack with DecompressionStream, so there is no library.

import { normalizePhotoPath } from './recipeTemplate.js'

export const ZIP_MAX_BYTES = 40 * 1024 * 1024
const MAX_ENTRIES = 400
const MAX_TOTAL = 80 * 1024 * 1024
const MAX_TEXT = 500000
const MAX_PHOTO = 8 * 1024 * 1024

// Pictures are recognised by what is inside the file, never by its name.
export function sniffImageType(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return 'image/gif'
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp'
  return null
}

async function inflate(bytes, limit) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const chunks = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.length
    if (total > limit) { await reader.cancel(); throw new Error('The zip holds a file that is bigger than it says. It was not opened.') }
    chunks.push(value)
  }
  const out = new Uint8Array(total)
  let at = 0
  for (const chunk of chunks) { out.set(chunk, at); at += chunk.length }
  return out
}

function listEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('This is not a zip file.')
  const count = view.getUint16(eocd + 10, true)
  let at = view.getUint32(eocd + 16, true)
  if (count === 0xffff || at === 0xffffffff) throw new Error('This zip is too large or uses a format that is not supported.')
  if (count > MAX_ENTRIES) throw new Error(`The zip holds more than ${MAX_ENTRIES} files.`)
  const decoder = new TextDecoder()
  const entries = []
  for (let n = 0; n < count; n++) {
    if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) throw new Error('This zip file is damaged.')
    const flags = view.getUint16(at + 8, true), method = view.getUint16(at + 10, true)
    const packed = view.getUint32(at + 20, true), size = view.getUint32(at + 24, true)
    const nameLength = view.getUint16(at + 28, true), extraLength = view.getUint16(at + 30, true), commentLength = view.getUint16(at + 32, true)
    const offset = view.getUint32(at + 42, true)
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength))
    at += 46 + nameLength + extraLength + commentLength
    if (name.endsWith('/')) continue
    if (flags & 1) throw new Error('Zips with a password are not supported.')
    if (method !== 0 && method !== 8) throw new Error('This zip uses a compression that is not supported.')
    if (packed === 0xffffffff || size === 0xffffffff) throw new Error('This zip is too large or uses a format that is not supported.')
    entries.push({ name, method, packed, size, offset })
  }
  return { entries, view }
}

async function entryBytes(bytes, view, entry) {
  const at = entry.offset
  if (at + 30 > bytes.length || view.getUint32(at, true) !== 0x04034b50) throw new Error('This zip file is damaged.')
  const start = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true)
  if (start + entry.packed > bytes.length) throw new Error('This zip file is damaged.')
  const data = bytes.subarray(start, start + entry.packed)
  if (entry.method === 0) return data.slice()
  return inflate(data, entry.size)
}

// Names inside the zip: forward slashes, no leading ./, and a single wrapping
// folder (what "compress this folder" makes) is looked through.
function cleanNames(entries) {
  const names = entries.map(e => e.name.replace(/\\/g, '/').replace(/^(?:\.\/)+/, ''))
  const tops = new Set(names.map(n => n.split('/')[0]))
  const wrapped = tops.size === 1 && names.every(n => n.includes('/'))
  return names.map(n => (wrapped ? n.slice(n.indexOf('/') + 1) : n))
}

/**
 * Reads recipes.txt and its pictures out of a zip File.
 * Returns { text, files, skipped }: `files` maps a normalised path (photos/dish.jpg)
 * to a File of the picture; `skipped` lists files that were left out and why.
 */
export async function readRecipeZip(file) {
  if (file.size > ZIP_MAX_BYTES) throw new Error('Use a zip smaller than 40 MB.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const listed = listEntries(bytes), view = listed.view
  // Mac zips carry a __MACOSX folder of leftovers next to the real one.
  const entries = listed.entries.filter(e => !/^(?:\.\/)*__macosx\//i.test(e.name))
  const names = cleanNames(entries)
  const declared = entries.reduce((sum, e) => sum + e.size, 0)
  if (declared > MAX_TOTAL) throw new Error('The zip unpacks to more than 80 MB. It was not opened.')
  const textIndex = names.findIndex(n => n.toLowerCase() === 'recipes.txt')
  const textCandidates = names.filter(n => /\.txt$/i.test(n) && !n.includes('/'))
  const chosen = textIndex >= 0 ? textIndex : textCandidates.length === 1 ? names.indexOf(textCandidates[0]) : -1
  if (chosen < 0) throw new Error('Put one recipes.txt at the top of the zip.')
  if (entries[chosen].size > MAX_TEXT) throw new Error('Use a file smaller than 500 KB.')
  const text = new TextDecoder().decode(await entryBytes(bytes, view, entries[chosen]))
  const files = new Map()
  const skipped = []
  for (let i = 0; i < entries.length; i++) {
    if (i === chosen || !/\.(jpe?g|png|webp|gif)$/i.test(names[i]) || /(^|\/)(__macosx|\.)/i.test(names[i])) continue
    if (entries[i].size > MAX_PHOTO) { skipped.push(`${names[i]} is larger than 8 MB`); continue }
    const data = await entryBytes(bytes, view, entries[i])
    const type = sniffImageType(data)
    if (!type) { skipped.push(`${names[i]} is not a picture`); continue }
    files.set(normalizePhotoPath(names[i]), new File([data], names[i].split('/').pop(), { type }))
  }
  return { text, files, skipped }
}
