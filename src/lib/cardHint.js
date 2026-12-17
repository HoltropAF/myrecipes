// Remembers that the card-menu tip has been seen (or its menu used), on this device.

const KEY = 'mr_card_hint_v1'
export const CARD_HINT_EVENT = 'mr-card-hint-seen'

export function cardHintSeen() {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

export function markCardHintSeen() {
  try { localStorage.setItem(KEY, '1') } catch { /* storage off: the tip may return */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CARD_HINT_EVENT))
}
