// Cooking streak maths: how many weeks in a row had at least one cook.
// Weeks run Monday to Sunday. Dates are 'YYYY-MM-DD' strings and are handled as
// calendar days in UTC, so daylight saving never moves a cook into another week.

const DAY = 86400000

function dayNumber(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate || ''))
  if (!match) return null
  const value = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isFinite(value) ? Math.floor(value / DAY) : null
}

/** Day number of the Monday that starts the week containing `day`. */
function weekStart(day) {
  // 1970-01-01 (day 0) was a Thursday, so Monday-based weekday = (day + 3) % 7.
  return day - (((day + 3) % 7) + 7) % 7
}

export function localISODate(date = new Date()) {
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * @param {string[]} dates cook dates, any order, duplicates fine
 * @param {string} today   'YYYY-MM-DD'
 * @returns {{ streak: number, best: number, thisWeekDone: boolean, atRisk: boolean }}
 *   streak       consecutive cooked weeks ending this week, or last week while this one is still open
 *   thisWeekDone a cook has been logged this week
 *   atRisk       streak exists but this week has no cook yet
 */
export function weeklyStreak(dates, today) {
  const todayDay = dayNumber(today)
  const weeks = new Set()
  for (const date of dates || []) {
    const day = dayNumber(date)
    if (day !== null && (todayDay === null || day <= todayDay)) weeks.add(weekStart(day))
  }
  if (todayDay === null || weeks.size === 0) return { streak: 0, best: 0, thisWeekDone: false, atRisk: false }

  const thisWeek = weekStart(todayDay)
  const thisWeekDone = weeks.has(thisWeek)
  let cursor = thisWeekDone ? thisWeek : thisWeek - 7
  let streak = 0
  while (weeks.has(cursor)) { streak += 1; cursor -= 7 }

  const sorted = [...weeks].sort((a, b) => a - b)
  let best = 1, run = 1
  for (let i = 1; i < sorted.length; i++) {
    run = sorted[i] - sorted[i - 1] === 7 ? run + 1 : 1
    if (run > best) best = run
  }
  return { streak, best: Math.max(best, streak), thisWeekDone, atRisk: streak > 0 && !thisWeekDone }
}

/**
 * The last `count` weeks, oldest first, each marked cooked or not, for the little
 * dot row under the streak. Week starts are Monday 'YYYY-MM-DD' strings.
 */
export function recentWeeks(dates, today, count = 8) {
  const todayDay = dayNumber(today)
  if (todayDay === null) return []
  const cooked = new Set()
  for (const date of dates || []) {
    const day = dayNumber(date)
    if (day !== null && day <= todayDay) cooked.add(weekStart(day))
  }
  const thisWeek = weekStart(todayDay)
  const out = []
  for (let i = count - 1; i >= 0; i--) {
    const start = thisWeek - i * 7
    out.push({ weekStart: new Date(start * DAY).toISOString().slice(0, 10), cooked: cooked.has(start), current: i === 0 })
  }
  return out
}
