// Serving scaler maths. Pure functions: nothing here touches the saved recipe,
// it only decides how a scaled amount is rounded and written down.

const GLYPHS = [[1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾']]

const METRIC_SMALL = new Set(['g', 'gr', 'gram', 'ml', 'milliliter', 'millilitre'])
const METRIC_BIG = new Set(['kg', 'kilo', 'l', 'liter', 'litre', 'dl', 'cl'])
const SPOONS = new Set(['tsp', 'teaspoon', 'tbsp', 'tablespoon', 'tl', 'el', 'cup', 'cups', 'koffielepel', 'eetlepel', 'theelepel', 'kopje'])

/** An amount is scalable when it is a finite number. '', null, 'to taste' and NaN are not. */
export function isScalable(amount) {
  if (amount === null || amount === undefined || amount === '' || typeof amount === 'boolean') return false
  return Number.isFinite(typeof amount === 'number' ? amount : Number(amount))
}

const roundTo = (value, step) => Math.round(value / step) * step

/** Round a scaled amount the way a cook would measure it, by unit family. */
export function roundForUnit(amount, unit = '') {
  const u = String(unit || '').trim().toLowerCase().replace(/\.$/, '')
  if (METRIC_SMALL.has(u)) {
    if (amount >= 500) return roundTo(amount, 10)
    if (amount >= 100) return roundTo(amount, 5)
    if (amount >= 10) return Math.round(amount)
    return roundTo(amount, 0.5)
  }
  if (METRIC_BIG.has(u)) return roundTo(amount, 0.05)
  if (SPOONS.has(u)) return amount < 0.25 ? roundTo(amount, 0.125) : roundTo(amount, 0.25)
  // Pieces and unitless amounts: halves and quarters read naturally, thirds too.
  return snapToFraction(amount)
}

/** Snap to the nearest of 1/4, 1/3, 1/2, 2/3, 3/4 (and whole) when within 0.04; otherwise keep two decimals. */
export function snapToFraction(amount) {
  const whole = Math.floor(amount + 1e-9)
  const rest = amount - whole
  if (rest < 0.04) return whole
  if (rest > 0.96) return whole + 1
  for (const [fraction] of GLYPHS) {
    if (fraction !== 1 / 8 && Math.abs(rest - fraction) <= 0.04) return whole + fraction
  }
  return Math.round(amount * 100) / 100
}

/** Write an amount with vulgar fractions: 1.5 -> "1½", 0.333 -> "⅓", 2 -> "2", 2.37 -> "2.37". */
export function formatFractional(amount) {
  if (!Number.isFinite(amount)) return ''
  const whole = Math.floor(amount + 1e-9)
  const rest = amount - whole
  if (rest < 1e-6) return String(whole)
  const match = GLYPHS.find(([fraction]) => Math.abs(rest - fraction) < 1e-4)
  if (match) return (whole > 0 ? String(whole) : '') + match[1]
  return String(Math.round(amount * 100) / 100)
}

/**
 * Scaled display for one ingredient.
 * @returns {{ amount: number|null, text: string, scaled: boolean }}
 *   Non-numeric amounts come back untouched (scaled: false).
 */
export function scaleForDisplay(amount, unit, fromServings, toServings) {
  if (!isScalable(amount) || !fromServings || !toServings || fromServings === toServings) {
    return { amount: isScalable(amount) ? Number(amount) : null, text: isScalable(amount) ? formatFractional(Number(amount)) : '', scaled: false }
  }
  const raw = Number(amount) * (toServings / fromServings)
  const rounded = roundForUnit(raw, unit)
  return { amount: rounded, text: formatFractional(rounded), scaled: true }
}
