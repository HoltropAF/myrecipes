// Date windows for seasonal touches. Each season has its own window; the movable
// ones (Easter, Pancake Day) are computed from the year, never hard-coded.
// Months are 1-12. Everything here is local time and pure, so it can be tested.

import { canPlay } from './funRules.js'

const DAY_MS = 86400000
const utcDay = (year, month, day) => Date.UTC(year, month - 1, day) / DAY_MS
const dayOf = date => utcDay(date.getFullYear(), date.getMonth() + 1, date.getDate())
const dayValue = (month, day) => month * 100 + day

/** Easter Sunday (Gregorian), as { month, day } - the anonymous Gregorian algorithm. */
export function easterSunday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1
  return { month, day }
}

/** Shrove Tuesday (Pancake Day) is 47 days before Easter Sunday. */
export function shroveTuesday(year) {
  const easter = easterSunday(year)
  const date = new Date(Date.UTC(year, easter.month - 1, easter.day) - 47 * DAY_MS)
  return { month: date.getUTCMonth() + 1, day: date.getUTCDate() }
}

/** King's Day is 27 April, or 26 April when the 27th is a Sunday. */
export function kingsDay(year) {
  return { month: 4, day: new Date(Date.UTC(year, 3, 27)).getUTCDay() === 0 ? 26 : 27 }
}

const inRange = (today, year, anchor, from, to) => {
  const at = utcDay(year, anchor.month, anchor.day)
  return today >= at + from && today <= at + to
}

const SEASON_TESTS = {
  // 1 Dec to 31 Jan, across New Year.
  snow: date => { const v = dayValue(date.getMonth() + 1, date.getDate()); return v >= 1201 || v <= 131 },
  newyear: date => date.getMonth() === 0 && date.getDate() === 1,
  valentine: date => date.getMonth() === 1 && date.getDate() >= 8 && date.getDate() <= 14,
  halloween: date => date.getMonth() === 9 && date.getDate() >= 25,
  // The week before Easter Sunday up to Easter Monday.
  easter: date => inRange(dayOf(date), date.getFullYear(), easterSunday(date.getFullYear()), -7, 1),
  // The Saturday before Shrove Tuesday up to the day itself.
  pancake: date => inRange(dayOf(date), date.getFullYear(), shroveTuesday(date.getFullYear()), -3, 0),
  kingsday: date => { const k = kingsDay(date.getFullYear()); return date.getMonth() + 1 === k.month && date.getDate() === k.day },
  sinterklaas: date => date.getMonth() === 11 && date.getDate() === 5,
  // Food seasons.
  oliebollen: date => date.getMonth() === 11 && date.getDate() >= 26,
  // The three weeks before Sinterklaas: 14 Nov to 5 Dec.
  pepernoten: date => { const v = dayValue(date.getMonth() + 1, date.getDate()); return v >= 1114 && v <= 1205 },
  // Pumpkin season runs up to Halloween week.
  pumpkin: date => { const v = dayValue(date.getMonth() + 1, date.getDate()); return v >= 901 && v <= 1024 },
  bbq: date => date.getMonth() >= 5 && date.getMonth() <= 7,
  asparagus: date => { const v = dayValue(date.getMonth() + 1, date.getDate()); return v >= 415 && v <= 624 },
}

/** Seasons by time of year for the Settings list, in calendar order within each group. */
export const SEASON_GROUPS = Object.freeze([
  ['winter', ['pepernoten', 'sinterklaas', 'oliebollen', 'newyear', 'snow']],
  ['spring', ['valentine', 'pancake', 'easter', 'kingsday', 'asparagus']],
  ['summer', ['bbq']],
  ['autumn', ['pumpkin', 'halloween']],
])

export const SEASON_NAMES = Object.freeze(Object.keys(SEASON_TESTS))

/** True when `date` (local time) falls inside the named season's window. */
export function isInSeason(name, date = new Date()) {
  const test = SEASON_TESTS[name]
  if (!test || !(date instanceof Date) || Number.isNaN(date.getTime())) return false
  return test(date)
}

export function activeSeasons(date = new Date()) {
  return SEASON_NAMES.filter(name => isInSeason(name, date))
}

/** Names a person may preview (the seasons plus the birthday effects). */
export const PREVIEWABLE = Object.freeze([...SEASON_NAMES, 'birthday'])

/**
 * Which seasonal effects may run right now. Nothing runs unless the Seasonal
 * switch is on and Reduce Motion is off. A preview (for testing) replaces the
 * calendar with that one season.
 */
export function seasonsToShow({ prefs, systemReduced = false, date = new Date(), preview = null }) {
  if (!canPlay('seasonal', prefs, systemReduced)) return []
  if (preview && PREVIEWABLE.includes(preview)) return [preview]
  const off = Array.isArray(prefs?.seasonsOff) ? prefs.seasonsOff : []
  return activeSeasons(date).filter(name => !off.includes(name))
}
