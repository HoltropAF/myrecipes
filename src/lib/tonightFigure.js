// The little drawing under "Tonight": onigiri by default. Tapping it moves to the
// next figure; the choice is kept (on this device) for that dish until it is
// cooked or replaced. The pictures are the app's own, in src/assets/notebook/.

export const FIGURES = ['onigiri', 'gyoza', 'tacos', 'pancakes', 'pasta', 'focaccia', 'rolls', 'bramble']

const key = scope => 'mr-tonight-figure-v1:' + scope

export function nextFigure(current, figures = FIGURES) {
  return figures[(figures.indexOf(current) + 1) % figures.length]
}

// The saved pick counts for the same dish in the same state: cooking it (or
// planning another) brings the onigiri back, and a tap after that counts again.
// While the plan is still loading, keep showing the pick instead of flashing.
export function shownFigure(saved, item, cooked, loading) {
  if (!saved) return FIGURES[0]
  if (loading) return saved.art
  return saved.item === item && Boolean(saved.cooked) === cooked ? saved.art : FIGURES[0]
}

export function readFigure(scope) {
  try {
    const saved = JSON.parse(localStorage.getItem(key(scope)))
    return saved && FIGURES.includes(saved.art) && typeof saved.item === 'string' ? saved : null
  } catch { return null }
}

export function saveFigure(scope, value) {
  try { localStorage.setItem(key(scope), JSON.stringify(value)) } catch { /* storage off: onigiri next time */ }
}
