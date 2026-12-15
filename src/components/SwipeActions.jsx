// Swipe a recipe card: right to favourite, left to open its collections. Both
// also live behind a visible "⋯" button, so nothing depends on a gesture. The
// card follows the finger while dragging; in Reduce Motion it does not move at
// all and the swipe just triggers its action.

import { useRef, useState } from 'react'
import { useT } from '../lib/i18n'
import { useFunPrefs } from '../lib/funPrefs'
import { swipeIntent, dragOffset } from '../lib/swipe'
import '../fun/swipe.css'

export default function SwipeActions({ title, disabled, onFavourite, onCollections, onMenu, children }) {
  const { t } = useT()
  const { mode } = useFunPrefs()
  const start = useRef(null)
  const [dx, setDx] = useState(0)
  const move = mode === 'full'

  const onTouchStart = event => { if (!disabled) start.current = { x: event.touches[0].clientX, y: event.touches[0].clientY } }
  const onTouchMove = event => {
    if (!start.current || !move) return
    const deltaX = event.touches[0].clientX - start.current.x
    const deltaY = event.touches[0].clientY - start.current.y
    if (Math.abs(deltaX) > Math.abs(deltaY) * 1.5) setDx(dragOffset(deltaX))
  }
  const onTouchEnd = event => {
    if (!start.current) return
    const deltaX = event.changedTouches[0].clientX - start.current.x
    const deltaY = event.changedTouches[0].clientY - start.current.y
    start.current = null
    setDx(0)
    const intent = swipeIntent(deltaX, deltaY)
    if (intent === 'favourite') onFavourite()
    else if (intent === 'collection') onCollections()
  }

  return (
    <div className="mr-swipe">
      {move && dx > 0 && <div className="mr-swipe__bg mr-swipe__bg--fav" aria-hidden="true">♥</div>}
      {move && dx < 0 && <div className="mr-swipe__bg mr-swipe__bg--col" aria-hidden="true">🗂</div>}
      <div className="mr-swipe__card" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={() => { start.current = null; setDx(0) }}
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: dx || mode !== 'full' ? 'none' : 'transform 160ms ease' }}>
        {children}
      </div>
      {!disabled && <button type="button" className="mr-swipe__menu" aria-label={t('fun.swipe.menuFor')(title)} title={t('fun.swipe.menu')} onClick={onMenu}>⋯</button>}
    </div>
  )
}
