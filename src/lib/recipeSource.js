// Where a recipe came from: a web link, or a few words ("Oma", "Canva").
// Kept short on purpose, so one long link can never stretch a screen.

export const SOURCE_MAX = 300

// What gets saved: trimmed, capped, and null when there is nothing left.
export function cleanSource(value) {
  const text = String(value ?? '').trim().slice(0, SOURCE_MAX).trim()
  return text || null
}

// What gets shown: a web link becomes its site name (no https://, no www.,
// nothing after the first slash) and stays tappable. Anything else is plain text.
export function describeSource(value) {
  const text = cleanSource(value)
  if (!text) return null
  // The first web address in the text is the link, even when words follow it,
  // like "https://example.com/pasta (Example Kitchen)".
  const found = text.match(/https?:\/\/[^\s]+/i)
  if (found) {
    try {
      const url = new URL(found[0].replace(/[)\].,;]+$/, ''))
      const label = url.hostname.replace(/^www\./i, '')
      if (label) return { label, href: url.href }
    } catch { /* not a real link: fall through and show the text */ }
  }
  return { label: text, href: null }
}
