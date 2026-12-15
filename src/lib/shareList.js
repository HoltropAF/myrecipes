// Turns the shopping list into plain text to share or copy: unchecked items only,
// grouped by aisle, one item per line.

/**
 * @param {{ label: string, rows: { displayName: string, amountLabel?: string, checked?: boolean }[] }[]} sections
 * @param {string} title
 * @returns {string} empty string when there is nothing left to buy
 */
export function buildShareText(sections, title = 'Shopping list') {
  const blocks = []
  for (const section of sections || []) {
    const lines = (section.rows || [])
      .filter(row => row && !row.checked && row.displayName)
      .map(row => `- ${[String(row.amountLabel || '').trim(), row.displayName].filter(Boolean).join(' ')}`)
    if (lines.length) blocks.push([section.label, ...lines].filter(Boolean).join('\n'))
  }
  return blocks.length ? [title, '', blocks.join('\n\n')].join('\n') : ''
}
