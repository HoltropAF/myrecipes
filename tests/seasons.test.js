import test from 'node:test'
import assert from 'node:assert/strict'
import { easterSunday, shroveTuesday, kingsDay, isInSeason, activeSeasons, seasonsToShow, SEASON_GROUPS, SEASON_NAMES } from '../src/lib/seasons.js'
import { FUN_DEFAULTS, normalizeFunPrefs } from '../src/lib/funRules.js'
import { normalizeBirthday, isBirthday, ageToday } from '../src/lib/birthday.js'

const d = (y, m, day) => new Date(y, m - 1, day, 12)

test('Easter and Pancake Day are computed, not hard-coded', () => {
  assert.deepEqual(easterSunday(2024), { month: 3, day: 31 })
  assert.deepEqual(easterSunday(2025), { month: 4, day: 20 })
  assert.deepEqual(easterSunday(2026), { month: 4, day: 5 })
  assert.deepEqual(easterSunday(2027), { month: 3, day: 28 })
  assert.deepEqual(shroveTuesday(2026), { month: 2, day: 17 })
  assert.deepEqual(shroveTuesday(2025), { month: 3, day: 4 })
  assert.deepEqual(shroveTuesday(2024), { month: 2, day: 13 })
})

test("King's Day moves to the 26th when the 27th is a Sunday", () => {
  assert.deepEqual(kingsDay(2026), { month: 4, day: 27 })
  assert.deepEqual(kingsDay(2025), { month: 4, day: 26 })
  assert.equal(isInSeason('kingsday', d(2025, 4, 26)), true)
  assert.equal(isInSeason('kingsday', d(2025, 4, 27)), false)
})

test('each season has its own window', () => {
  assert.equal(isInSeason('snow', d(2027, 1, 31)), true)
  assert.equal(isInSeason('snow', d(2027, 2, 1)), false)
  assert.equal(isInSeason('newyear', d(2027, 1, 1)), true)
  assert.equal(isInSeason('newyear', d(2027, 1, 2)), false)
  assert.equal(isInSeason('valentine', d(2026, 2, 8)), true)
  assert.equal(isInSeason('valentine', d(2026, 2, 15)), false)
  assert.equal(isInSeason('halloween', d(2026, 10, 24)), false)
  assert.equal(isInSeason('halloween', d(2026, 10, 25)), true)
  assert.equal(isInSeason('halloween', d(2026, 10, 31)), true)
  assert.equal(isInSeason('halloween', d(2026, 11, 1)), false)
  assert.equal(isInSeason('sinterklaas', d(2026, 12, 5)), true)
  assert.equal(isInSeason('sinterklaas', d(2026, 12, 6)), false)
  // Easter 2026 is 5 April: the week before through Easter Monday.
  assert.equal(isInSeason('easter', d(2026, 3, 29)), true)
  assert.equal(isInSeason('easter', d(2026, 3, 28)), false)
  assert.equal(isInSeason('easter', d(2026, 4, 6)), true)
  assert.equal(isInSeason('easter', d(2026, 4, 7)), false)
  // Pancake Day 2026 is 17 February; the window starts the Saturday before.
  assert.equal(isInSeason('pancake', d(2026, 2, 14)), true)
  assert.equal(isInSeason('pancake', d(2026, 2, 17)), true)
  assert.equal(isInSeason('pancake', d(2026, 2, 18)), false)
  assert.equal(isInSeason('pancake', d(2026, 2, 13)), false)
  assert.deepEqual(activeSeasons(d(2026, 12, 5)), ['snow', 'sinterklaas', 'pepernoten'])
  assert.deepEqual(activeSeasons(d(2026, 3, 10)), [])
})

test('food seasons have their own windows', () => {
  assert.equal(isInSeason('oliebollen', d(2026, 12, 25)), false)
  assert.equal(isInSeason('oliebollen', d(2026, 12, 26)), true)
  assert.equal(isInSeason('oliebollen', d(2026, 12, 31)), true)
  assert.equal(isInSeason('pepernoten', d(2026, 11, 13)), false)
  assert.equal(isInSeason('pepernoten', d(2026, 11, 14)), true)
  assert.equal(isInSeason('pepernoten', d(2026, 12, 5)), true)
  assert.equal(isInSeason('pepernoten', d(2026, 12, 6)), false)
  assert.equal(isInSeason('pumpkin', d(2026, 9, 1)), true)
  assert.equal(isInSeason('pumpkin', d(2026, 10, 24)), true)
  assert.equal(isInSeason('pumpkin', d(2026, 10, 25)), false)
  assert.equal(isInSeason('bbq', d(2026, 5, 31)), false)
  assert.equal(isInSeason('bbq', d(2026, 6, 1)), true)
  assert.equal(isInSeason('bbq', d(2026, 8, 31)), true)
  assert.equal(isInSeason('bbq', d(2026, 9, 1)), false)
  assert.equal(isInSeason('asparagus', d(2026, 4, 14)), false)
  assert.equal(isInSeason('asparagus', d(2026, 4, 15)), true)
  assert.equal(isInSeason('asparagus', d(2026, 6, 24)), true)
  assert.equal(isInSeason('asparagus', d(2026, 6, 25)), false)
})

test('every season is in exactly one group of the Settings list', () => {
  const listed = SEASON_GROUPS.flatMap(([, names]) => names)
  assert.deepEqual([...listed].sort(), [...SEASON_NAMES].sort())
  assert.equal(new Set(listed).size, listed.length)
})

test('a season switched off on its own does not show, the others do; a preview still previews', () => {
  const prefs = { ...FUN_DEFAULTS, seasonsOff: ['snow'] }
  assert.deepEqual(seasonsToShow({ prefs, date: d(2026, 12, 5) }), ['sinterklaas', 'pepernoten'])
  assert.deepEqual(seasonsToShow({ prefs, date: d(2026, 12, 15), preview: 'snow' }), ['snow'])
  assert.deepEqual(normalizeFunPrefs({ seasonsOff: ['snow', 3, 'snow', 'bbq'] }).seasonsOff, ['snow', 'bbq'])
  assert.deepEqual(normalizeFunPrefs({}).seasonsOff, [])
})

test('seasons only show with Seasonal on and Reduce Motion off; a preview overrides the calendar', () => {
  const date = d(2026, 3, 10)
  assert.deepEqual(seasonsToShow({ prefs: FUN_DEFAULTS, date }), [])
  assert.deepEqual(seasonsToShow({ prefs: FUN_DEFAULTS, date, preview: 'halloween' }), ['halloween'])
  assert.deepEqual(seasonsToShow({ prefs: FUN_DEFAULTS, date, preview: 'birthday' }), ['birthday'])
  assert.deepEqual(seasonsToShow({ prefs: FUN_DEFAULTS, date, preview: 'nonsense' }), [])
  assert.deepEqual(seasonsToShow({ prefs: { ...FUN_DEFAULTS, seasonal: false }, date, preview: 'snow' }), [])
  assert.deepEqual(seasonsToShow({ prefs: FUN_DEFAULTS, systemReduced: true, date, preview: 'snow' }), [])
  assert.deepEqual(seasonsToShow({ prefs: { ...FUN_DEFAULTS, reduceMotion: true }, date: d(2026, 12, 15) }), [])
  assert.deepEqual(seasonsToShow({ prefs: FUN_DEFAULTS, date: d(2026, 12, 15) }), ['snow'])
})

test('a birthday needs a real day and month; the year is optional', () => {
  assert.deepEqual(normalizeBirthday({ day: '5', month: '3' }), { day: 5, month: 3, year: null })
  assert.deepEqual(normalizeBirthday({ day: 29, month: 2, year: 2000 }), { day: 29, month: 2, year: 2000 })
  for (const bad of [null, {}, { day: 31, month: 4 }, { day: 0, month: 1 }, { day: 1, month: 13 }, { day: 29, month: 2, year: 2001 }, { day: 1, month: 1, year: 1800 }, { day: 1, month: 1, year: 3000 }]) {
    assert.equal(normalizeBirthday(bad), null, JSON.stringify(bad))
  }
})

test('birthday detection, 29 February and age', () => {
  const b = { day: 14, month: 3, year: 1990 }
  assert.equal(isBirthday(b, d(2026, 3, 14)), true)
  assert.equal(isBirthday(b, d(2026, 3, 15)), false)
  assert.equal(ageToday(b, d(2026, 3, 14)), 36)
  assert.equal(ageToday({ day: 14, month: 3 }, d(2026, 3, 14)), null)
  const leap = { day: 29, month: 2 }
  assert.equal(isBirthday(leap, d(2027, 2, 28)), true)
  assert.equal(isBirthday(leap, d(2028, 2, 28)), false)
  assert.equal(isBirthday(leap, d(2028, 2, 29)), true)
  assert.equal(isBirthday(null, d(2026, 3, 14)), false)
})

import { readLocalPreferences, restoreLocalPreferences, loadBirthday, saveBirthday, clearBirthday } from '../src/lib/birthday.js'

function fakeStorage() {
  const store = new Map()
  globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
}

test('the birthday travels in a backup, restores only onto a device without one, and clears', () => {
  fakeStorage()
  try {
    assert.deepEqual(readLocalPreferences(), {})
    assert.equal(restoreLocalPreferences({ birthday: { day: 3, month: 4, year: 1999 } }), true)
    assert.deepEqual(readLocalPreferences(), { birthday: { day: 3, month: 4, year: 1999 } })
    assert.equal(restoreLocalPreferences({ birthday: { day: 9, month: 9 } }), false) // never overwrites
    assert.deepEqual(loadBirthday(), { day: 3, month: 4, year: 1999 })
    clearBirthday()
    assert.equal(loadBirthday(), null)
    assert.equal(restoreLocalPreferences({ birthday: { day: 31, month: 2 } }), false) // invalid is ignored
    assert.equal(saveBirthday({ day: 1, month: 1, year: 'abc' }), null)
    assert.equal(restoreLocalPreferences(undefined), false)
  } finally { delete globalThis.localStorage }
})

test('the Home lists travel in a backup and restore only onto a device without them', () => {
  fakeStorage()
  try {
    localStorage.setItem('mr-notebook-v1:u1', JSON.stringify({ foodItems: [{ id: 'x', title: 'pizza' }] }))
    const local = readLocalPreferences('u1')
    assert.equal(local.notebook.foodItems[0].title, 'pizza')
    assert.equal(restoreLocalPreferences(local, 'u1'), false) // already there
    assert.equal(restoreLocalPreferences(local, 'u2'), true)
    assert.equal(JSON.parse(localStorage.getItem('mr-notebook-v1:u2')).foodItems[0].title, 'pizza')
    assert.deepEqual(readLocalPreferences(undefined), {})
  } finally { delete globalThis.localStorage }
})
