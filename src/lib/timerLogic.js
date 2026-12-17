// Pure timer maths. A running timer stores the wall-clock time it ends at (not a
// counter), so it is right whenever you look again, even after the phone slept.
// State is a plain object { [id]: timer }; every function returns a new one.

export const TIMER_KEEP_MS = 12 * 60 * 60 * 1000 // forget finished timers after 12 hours

export function remainingOf(timer, now = Date.now()) {
  if (!timer) return 0
  if (!timer.running) return timer.paused ?? 0
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000))
}

export function startTimer(state, id, label, seconds, now = Date.now()) {
  if (!seconds || seconds <= 0) return state
  return { ...state, [id]: { id, label, total: seconds, endsAt: now + seconds * 1000, running: true, paused: null, rang: false, startedAt: now } }
}

export function toggleTimer(state, id, now = Date.now()) {
  const timer = state[id]
  if (!timer) return state
  if (timer.running) return { ...state, [id]: { ...timer, running: false, paused: remainingOf(timer, now) } }
  // Restarting one that already rang begins from its full duration again.
  const resume = timer.paused && timer.paused > 0 ? timer.paused : timer.total
  return { ...state, [id]: { ...timer, running: true, endsAt: now + resume * 1000, paused: null, rang: false } }
}

export function addTimeTo(state, id, seconds) {
  const timer = state[id]
  if (!timer) return state
  if (timer.running) return { ...state, [id]: { ...timer, endsAt: timer.endsAt + seconds * 1000, rang: false } }
  return { ...state, [id]: { ...timer, paused: Math.max(0, (timer.paused ?? 0) + seconds), rang: false } }
}

export function dismissTimer(state, id) {
  if (!(id in state)) return state
  const next = { ...state }
  delete next[id]
  return next
}

/** Running timers that have reached zero and have not rung yet. */
export function dueIds(state, now = Date.now()) {
  return Object.values(state).filter(timer => timer.running && !timer.rang && remainingOf(timer, now) === 0).map(timer => timer.id)
}

/** Mark timers as rung (stopped at zero). */
export function markRang(state, ids) {
  if (!ids.length) return state
  const next = { ...state }
  for (const id of ids) if (next[id]) next[id] = { ...next[id], running: false, paused: 0, rang: true, rangAt: next[id].rangAt ?? undefined }
  return next
}

/** Running timers first by soonest end, then finished ones, then paused ones. */
export function sortedBySoonest(state, now = Date.now()) {
  const rank = timer => (timer.running && remainingOf(timer, now) > 0 ? 0 : timer.rang || remainingOf(timer, now) === 0 ? 1 : 2)
  return Object.values(state).sort((a, b) => rank(a) - rank(b) || remainingOf(a, now) - remainingOf(b, now) || a.label.localeCompare(b.label))
}

export function runningCount(state, now = Date.now()) {
  return Object.values(state).filter(timer => timer.running && remainingOf(timer, now) > 0).length
}

/** Drop finished timers that are older than TIMER_KEEP_MS; ignore anything malformed. */
export function restoreTimers(saved, now = Date.now()) {
  if (!saved || typeof saved !== 'object') return {}
  const out = {}
  for (const timer of Object.values(saved)) {
    if (!timer || typeof timer.id !== 'string' || typeof timer.label !== 'string' || !Number.isFinite(timer.total)) continue
    const lastTouch = timer.running ? timer.endsAt : (timer.endsAt ?? timer.startedAt ?? now)
    if (!timer.running && now - lastTouch > TIMER_KEEP_MS) continue
    if (timer.running && now - timer.endsAt > TIMER_KEEP_MS) continue
    out[timer.id] = timer
  }
  return out
}
