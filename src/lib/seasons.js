// Date windows for seasonal touches. Only snow is approved today; adding a
// season later is one more line in SEASONS plus the effect that uses it.
// Months are 1-12. A window whose end is before its start wraps over New Year.

export const SEASONS = Object.freeze({
  snow: { start: [12, 1], end: [1, 6] },
})

const dayValue = (month, day) => month * 100 + day

/** True when `date` (local time) falls inside the named season's window. */
export function isInSeason(name, date = new Date()) {
  const season = SEASONS[name]
  if (!season || !(date instanceof Date) || Number.isNaN(date.getTime())) return false
  const today = dayValue(date.getMonth() + 1, date.getDate())
  const start = dayValue(...season.start)
  const end = dayValue(...season.end)
  return start <= end ? today >= start && today <= end : today >= start || today <= end
}

export function activeSeasons(date = new Date()) {
  return Object.keys(SEASONS).filter(name => isInSeason(name, date))
}
