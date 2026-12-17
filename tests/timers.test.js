import test from 'node:test'
import assert from 'node:assert/strict'
import { startTimer, toggleTimer, addTimeTo, dismissTimer, dueIds, markRang, sortedBySoonest, runningCount, remainingOf, restoreTimers, TIMER_KEEP_MS } from '../src/lib/timerLogic.js'

const T0 = 1_000_000

test('a started timer counts down from its end timestamp, not from ticks', () => {
  const s = startTimer({}, 'a', 'Pasta', 600, T0)
  assert.equal(remainingOf(s.a, T0), 600)
  assert.equal(remainingOf(s.a, T0 + 125_000), 475) // phone slept for two minutes: still right
  assert.equal(remainingOf(s.a, T0 + 999_000), 0)
  assert.deepEqual(startTimer(s, 'b', 'x', 0, T0), s)
})

test('pause, resume and add a minute', () => {
  let s = startTimer({}, 'a', 'Pasta', 600, T0)
  s = toggleTimer(s, 'a', T0 + 100_000)
  assert.equal(s.a.running, false)
  assert.equal(remainingOf(s.a), 500)
  s = addTimeTo(s, 'a', 60)
  assert.equal(remainingOf(s.a), 560)
  s = toggleTimer(s, 'a', T0 + 200_000)
  assert.equal(remainingOf(s.a, T0 + 200_000), 560)
  s = addTimeTo(s, 'a', 60)
  assert.equal(remainingOf(s.a, T0 + 200_000), 620)
})

test('due timers ring once, then stay finished until restarted or dismissed', () => {
  let s = startTimer(startTimer({}, 'a', 'Rice', 60, T0), 'b', 'Sauce', 300, T0)
  assert.deepEqual(dueIds(s, T0 + 30_000), [])
  assert.deepEqual(dueIds(s, T0 + 61_000), ['a'])
  s = markRang(s, ['a'])
  assert.deepEqual(dueIds(s, T0 + 62_000), [])
  assert.equal(s.a.rang, true)
  s = toggleTimer(s, 'a', T0 + 70_000) // restart from full duration
  assert.equal(remainingOf(s.a, T0 + 70_000), 60)
  s = dismissTimer(s, 'b')
  assert.deepEqual(Object.keys(s), ['a'])
  assert.equal(dismissTimer(s, 'zzz'), s)
})

test('the tray order: soonest running first, then finished, then paused', () => {
  let s = {}
  s = startTimer(s, 'slow', 'Roast', 3600, T0)
  s = startTimer(s, 'fast', 'Eggs', 300, T0)
  s = startTimer(s, 'done', 'Rice', 60, T0)
  s = markRang(s, ['done'])
  s = startTimer(s, 'paused', 'Dough', 900, T0)
  s = toggleTimer(s, 'paused', T0 + 1000)
  assert.deepEqual(sortedBySoonest(s, T0 + 2000).map(t => t.id), ['fast', 'slow', 'done', 'paused'])
  assert.equal(runningCount(s, T0 + 2000), 2)
})

test('restoring after the app was closed keeps live timers and drops old finished ones', () => {
  let s = startTimer({}, 'live', 'Stew', 7200, T0)
  s = startTimer(s, 'old', 'Rice', 60, T0)
  s = markRang(s, ['old'])
  const restored = restoreTimers(s, T0 + 600_000)
  assert.equal(Object.keys(restored).length, 2)
  assert.deepEqual(dueIds(restored, T0 + 7_300_000), ['live']) // finished while the app was closed: rings on next open
  const later = restoreTimers(s, T0 + TIMER_KEEP_MS + 7_300_000)
  assert.deepEqual(Object.keys(later), [])
  assert.deepEqual(restoreTimers(null), {})
  assert.deepEqual(restoreTimers({ x: { id: 5 } }), {})
})
