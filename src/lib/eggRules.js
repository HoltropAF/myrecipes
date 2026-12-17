// When the gyoza may peek by itself: rarely, and at most once a day.

const PEEK_KEY = 'mr_peek_day_v1'
export const PEEK_CHANCE = 0.05

export function peekOnItsOwn(today, roll, storage = globalThis.localStorage) {
  try {
    if (roll >= PEEK_CHANCE || storage.getItem(PEEK_KEY) === today) return false
    storage.setItem(PEEK_KEY, today)
    return true
  } catch { return false }
}
