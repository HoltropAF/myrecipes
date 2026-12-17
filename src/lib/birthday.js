// The optional birthday: day and month are enough, the year is optional. Kept on
// this device only (see the privacy note in the docs). Pure helpers plus a thin
// storage layer that never throws.

const KEY = 'mr_birthday_v1'
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] // February allows the 29th

/** @returns {{ day: number, month: number, year: number|null } | null} null when invalid */
export function normalizeBirthday(raw, now = new Date()) {
  if (!raw || typeof raw !== 'object') return null
  const day = Number(raw.day), month = Number(raw.month)
  if (!Number.isInteger(month) || month < 1 || month > 12) return null
  if (!Number.isInteger(day) || day < 1 || day > DAYS_IN_MONTH[month - 1]) return null
  let year = null
  if (raw.year !== null && raw.year !== undefined && raw.year !== '') {
    year = Number(raw.year)
    if (!Number.isInteger(year) || year < 1900 || year > now.getFullYear()) return null
    // A year that makes the date impossible (29 Feb 2001) is a mistake.
    if (month === 2 && day === 29 && !(year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0))) return null
  }
  return { day, month, year }
}

const isLeap = year => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)

/** Is `date` the birthday? A 29 February birthday is celebrated on 28 February in other years. */
export function isBirthday(birthday, date = new Date()) {
  const b = normalizeBirthday(birthday, date)
  if (!b) return false
  const month = date.getMonth() + 1, day = date.getDate()
  if (b.month === 2 && b.day === 29 && !isLeap(date.getFullYear())) return month === 2 && day === 28
  return month === b.month && day === b.day
}

/** The age being turned today, or null when no year was given or it is not the birthday. */
export function ageToday(birthday, date = new Date()) {
  const b = normalizeBirthday(birthday, date)
  if (!b || b.year === null || !isBirthday(b, date)) return null
  return date.getFullYear() - b.year
}

export function loadBirthday() {
  try { return normalizeBirthday(JSON.parse(localStorage.getItem(KEY))) } catch { return null }
}
export function saveBirthday(birthday) {
  const clean = normalizeBirthday(birthday)
  try {
    if (clean) localStorage.setItem(KEY, JSON.stringify(clean))
    else localStorage.removeItem(KEY)
  } catch { /* storage disabled */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('mr-birthday-changed'))
  return clean
}
export function clearBirthday() { return saveBirthday(null) }

/** Local-only things that travel in a backup file: the birthday, and the Home page lists. */
export function readLocalPreferences(userId) {
  const birthday = loadBirthday()
  const notebook = userId ? readRawNotebook(userId) : null
  return { ...(birthday ? { birthday } : {}), ...(notebook ? { notebook } : {}) }
}

// The "In the fridge" / "Almost ready" lists and titles (see notebookPreferences.js).
function readRawNotebook(userId) {
  try {
    const raw = localStorage.getItem('mr-notebook-v1:' + userId)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

/** Restore from a backup without overwriting what this device already has. */
export function restoreLocalPreferences(local, userId) {
  if (typeof localStorage === 'undefined' || !local || typeof local !== 'object') return false
  let restored = false
  if (local.birthday && !loadBirthday()) restored = !!saveBirthday(local.birthday)
  if (userId && local.notebook && typeof local.notebook === 'object' && !readRawNotebook(userId)) {
    try { localStorage.setItem('mr-notebook-v1:' + userId, JSON.stringify(local.notebook)); restored = true } catch { /* storage off */ }
  }
  return restored
}
