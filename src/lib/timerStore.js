// The one place running timers live, so they survive leaving Cooking mode, moving
// between screens and reloading the page. State is kept in memory and mirrored to
// localStorage with end timestamps; the maths is in timerLogic.js.

import { startTimer, toggleTimer, addTimeTo, dismissTimer, dueIds, markRang, restoreTimers } from './timerLogic.js'

const KEY = 'mr_timers_v1'
const listeners = new Set()

function load() {
  try { return restoreTimers(JSON.parse(localStorage.getItem(KEY))) } catch { return {} }
}

let state = load()
let snapshot = { timers: state }

function persist() {
  try {
    if (Object.keys(state).length) localStorage.setItem(KEY, JSON.stringify(state))
    else localStorage.removeItem(KEY)
  } catch { /* storage off: timers still run until the page closes */ }
}

function set(next) {
  if (next === state) return
  state = next
  snapshot = { timers: state }
  persist()
  listeners.forEach(listener => listener())
}

export const timerActions = {
  start: (id, label, seconds) => set(startTimer(state, id, label, seconds)),
  toggle: id => set(toggleTimer(state, id)),
  addTime: (id, seconds) => set(addTimeTo(state, id, seconds)),
  dismiss: id => set(dismissTimer(state, id)),
  /** Marks timers that reached zero as rung and returns them, so the caller rings once. */
  checkDue() {
    const ids = dueIds(state)
    if (!ids.length) return []
    const due = ids.map(id => state[id])
    set(markRang(state, ids))
    return due
  },
}

export function subscribeTimers(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function getTimersSnapshot() { return snapshot }
