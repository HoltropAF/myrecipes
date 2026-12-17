// Tests for the pure rules behind "Fun & motion": what may play, season
// windows, milestone bookkeeping and streak maths.

import test from 'node:test'
import assert from 'node:assert/strict'
import { FUN_DEFAULTS, normalizeFunPrefs, animationMode, canPlay } from '../src/lib/funRules.js'
import { isInSeason, activeSeasons } from '../src/lib/seasons.js'
import { evaluateMilestone } from '../src/lib/milestones.js'
import { weeklyStreak } from '../src/lib/streak.js'

const on = { ...FUN_DEFAULTS }

test('defaults turn every switch on and the app Reduce Motion off', () => {
  assert.deepEqual(normalizeFunPrefs(undefined), FUN_DEFAULTS)
  assert.deepEqual(normalizeFunPrefs({ haptics: false, junk: 1, animations: 'yes' }), { ...FUN_DEFAULTS, haptics: false })
})

test('animation mode: full, fade under Reduce Motion (either source), off when switched off', () => {
  assert.equal(animationMode(on, false), 'full')
  assert.equal(animationMode(on, true), 'fade')
  assert.equal(animationMode({ ...on, reduceMotion: true }, false), 'fade')
  assert.equal(animationMode({ ...on, animations: false }, false), 'off')
  assert.equal(animationMode({ ...on, animations: false }, true), 'off')
})

test('Reduce Motion silences haptics, confetti and seasonal effects', () => {
  for (const kind of ['haptic', 'celebration', 'seasonal']) {
    assert.equal(canPlay(kind, on, false), true, kind)
    assert.equal(canPlay(kind, on, true), false, kind + ' with system reduce')
    assert.equal(canPlay(kind, { ...on, reduceMotion: true }, false), false, kind + ' with app reduce')
  }
})

test('each switch gates only its own effect', () => {
  assert.equal(canPlay('haptic', { ...on, haptics: false }, false), false)
  assert.equal(canPlay('celebration', { ...on, haptics: false }, false), true)
  assert.equal(canPlay('celebration', { ...on, celebrations: false }, false), false)
  assert.equal(canPlay('seasonal', { ...on, seasonal: false }, false), false)
  assert.equal(canPlay('unknown', on, false), false)
})

test('snow window runs 1 December to 31 January, across New Year', () => {
  const d = (y, m, day) => new Date(y, m - 1, day, 12)
  assert.equal(isInSeason('snow', d(2026, 11, 30)), false)
  assert.equal(isInSeason('snow', d(2026, 12, 1)), true)
  assert.equal(isInSeason('snow', d(2026, 12, 31)), true)
  assert.equal(isInSeason('snow', d(2027, 1, 1)), true)
  assert.equal(isInSeason('snow', d(2027, 1, 31)), true)
  assert.equal(isInSeason('snow', d(2027, 2, 1)), false)
  assert.equal(isInSeason('snow', d(2027, 7, 4)), false)
  assert.equal(isInSeason('nope', d(2026, 12, 15)), false)
  assert.equal(isInSeason('snow', new Date('x')), false)
  assert.deepEqual(activeSeasons(d(2026, 12, 15)), ['snow'])
  assert.deepEqual(activeSeasons(d(2026, 3, 10)), [])
})

test('milestones: first sight only records, later crossings celebrate once', () => {
  let r = evaluateMilestone({}, 'recipes', 40)
  assert.equal(r.celebrate, null)
  assert.deepEqual(r.state.recipes, [1, 10, 25])
  r = evaluateMilestone(r.state, 'recipes', 49)
  assert.equal(r.celebrate, null)
  r = evaluateMilestone(r.state, 'recipes', 50)
  assert.equal(r.celebrate, 50)
  r = evaluateMilestone(r.state, 'recipes', 50)
  assert.equal(r.celebrate, null)
})

test('milestones: a brand new cookbook celebrates the first recipe, and skipping ahead celebrates the highest', () => {
  let r = evaluateMilestone(null, 'recipes', 0)
  assert.equal(r.celebrate, null)
  r = evaluateMilestone(r.state, 'recipes', 1)
  assert.equal(r.celebrate, 1)
  r = evaluateMilestone(r.state, 'recipes', 30) // import added many at once
  assert.equal(r.celebrate, 25)
  assert.deepEqual(evaluateMilestone(r.state, 'recipes', 30).celebrate, null)
  assert.equal(evaluateMilestone({}, 'bogus', 3).celebrate, null)
  assert.equal(evaluateMilestone({}, 'recipes', NaN).celebrate, null)
})

test('weekly streak counts consecutive Monday-Sunday weeks', () => {
  // 2026-12-15 is a Tuesday; its week starts Monday 2026-12-14.
  const today = '2026-12-15'
  assert.deepEqual(weeklyStreak([], today), { streak: 0, best: 0, thisWeekDone: false, atRisk: false })
  assert.equal(weeklyStreak(['2026-12-14'], today).streak, 1)
  const three = ['2026-12-15', '2026-12-08', '2026-11-30', '2026-11-30']
  assert.deepEqual(weeklyStreak(three, today), { streak: 3, best: 3, thisWeekDone: true, atRisk: false })
})

test('weekly streak survives an open week but breaks after a missed one', () => {
  const today = '2026-12-15'
  const lastTwo = weeklyStreak(['2026-12-10', '2026-12-03'], today)
  assert.equal(lastTwo.streak, 2)
  assert.equal(lastTwo.atRisk, true)
  const gap = weeklyStreak(['2026-11-26', '2026-12-15'], today)
  assert.equal(gap.streak, 1)
  assert.equal(weeklyStreak(['2026-11-26'], today).streak, 0)
})

test('weekly streak: Sunday and Monday fall in different weeks, best is remembered, junk is ignored', () => {
  const today = '2026-12-20' // Sunday
  assert.equal(weeklyStreak(['2026-12-20', '2026-12-13'], today).streak, 2)
  assert.equal(weeklyStreak(['2026-12-13', '2026-12-14'], '2026-12-14').streak, 2) // Sun then Mon
  const old = ['2026-01-05', '2026-01-12', '2026-01-19', '2026-01-26']
  const r = weeklyStreak([...old, '2026-12-15', 'not-a-date', null, '2027-01-01'], '2026-12-15')
  assert.equal(r.streak, 1)
  assert.equal(r.best, 4)
})

import { createTapCounter, createSequenceMatcher, KONAMI } from '../src/lib/secrets.js'

test('seven quick taps unlock; a slow tap restarts the count', () => {
  const tap = createTapCounter(7, 4000)
  const results = [0, 500, 1000, 1500, 2000, 2500].map(tap)
  assert.equal(results.some(Boolean), false)
  assert.equal(tap(3000), true)
  const slow = createTapCounter(3, 1000)
  assert.equal(slow(0), false)
  assert.equal(slow(500), false)
  assert.equal(slow(5000), false) // too slow, starts again
  assert.equal(slow(5200), false)
  assert.equal(slow(5400), true)
})

test('the Konami sequence completes only in order, and forgives a fumble', () => {
  const match = createSequenceMatcher()
  assert.equal(KONAMI.map(match).filter(Boolean).length, 1)
  const fumble = createSequenceMatcher()
  const keys = ['ArrowUp', 'ArrowUp', 'x', ...KONAMI]
  assert.equal(keys.map(fumble).filter(Boolean).length, 1)
  const wrong = createSequenceMatcher()
  assert.equal(['ArrowUp', 'ArrowDown', 'b', 'a'].map(wrong).some(Boolean), false)
  assert.equal(['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'B', 'A'].map(createSequenceMatcher()).some(Boolean), true)
})

import { recentWeeks } from '../src/lib/streak.js'

test('recent weeks lists eight Mondays, oldest first, with cooked weeks marked', () => {
  const weeks = recentWeeks(['2026-12-15', '2026-12-01', '2026-10-27'], '2026-12-15', 8)
  assert.equal(weeks.length, 8)
  assert.equal(weeks.at(-1).weekStart, '2026-12-14')
  assert.equal(weeks.at(-1).current, true)
  assert.deepEqual(weeks.map(w => w.cooked), [true, false, false, false, false, true, false, true])
  assert.deepEqual(recentWeeks([], 'nope'), [])
})
