// Small helpers for reading which day(s) a planned recipe is assigned to,
// coping with both the old one-date and the newer several-days format.

// Older plans contain one date string per recipe. New plans can hold several days.
export function assignmentDates(value) {
  const values = Array.isArray(value) ? value : [value]
  return [...new Set(values.filter(day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)))].sort()
}

export function mealOnDay(assignments, recipeId, day) {
  const dates = assignmentDates(assignments[recipeId])
  const index = dates.indexOf(day)
  return index < 0 ? null : { leftover: index > 0, cookDate: dates[0] }
}

export function readDayNotes(notes) {
  if (typeof notes !== 'string' || !notes.startsWith('myrecipes-week-v1:')) return {}
  try {
    const value = JSON.parse(notes.slice('myrecipes-week-v1:'.length)).dayNotes
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).filter(([day, text]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && typeof text === 'string' && text.trim()).map(([day, text]) => [day, text.trim()]))
  } catch { return {} }
}

export const WEEK_PREFIX = 'myrecipes-week-v1:'
export const dateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (date, amount) => { const d = new Date(date); d.setDate(d.getDate() + amount); return d }
export const startOfWeek = (date = new Date()) => { const d = new Date(date); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() || 7) + 1); return d }
export const weekName = start => `Week of ${dateKey(start)}`
export const isPlannerWeek = group => group?.notes?.startsWith(WEEK_PREFIX)
export const readAssignments = notes => {
  if (!notes?.startsWith(WEEK_PREFIX)) return {}
  try { return JSON.parse(notes.slice(WEEK_PREFIX.length))?.assignments || {} } catch { return {} }
}
