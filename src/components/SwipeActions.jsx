// Swipe a recipe card: right to favourite, left to open its collections. A long
// press (or right-click) opens the card's menu. For keyboard and screen readers a
// hidden button does the same; it appears when it gets focus. The
// card follows the finger while dragging; in Reduce Motion it does not move at
// all and the swipe just triggers its action.

import { useEffect, useRef, useState } from 'react'
import { haptic } from '../lib/haptics'
import { useT } from '../lib/i18n'
import { useFunPrefs } from '../lib/funPrefs'
import { swipeIntent, dragOffset } from '../lib/swipe'
import '../fun/swipe.css'

export default function SwipeActions({ title, disabled, onFavourite, onCollections, onMenu, children }) {
  const { t } = useT()
  const { mode } = useFunPrefs()
  const start = useRef(null)
  const pressTimer = useRef(null)
  const longFired = useRef(false)
  const cancelPress = () => { clearTimeout(pressTimer.current); pressTimer.current = null }
  useEffect(() => cancelPress, [])
  // Long press: a finger or pen (or a held mouse button) resting on the card.
  const onPointerDown = event => {
    longFired.current = false
    if (disabled || event.button > 0 || event.target.closest('button')) return
    const origin = { x: event.clientX, y: event.clientY }
    pressTimer.current = setTimeout(() => { longFired.current = true; haptic('tick'); onMenu() }, 500)
    start.press = origin
  }
  const onPointerMove = event => {
    if (pressTimer.current && start.press && Math.hypot(event.clientX - start.press.x, event.clientY - start.press.y) > 10) cancelPress()
  }
  // Right-click (and Android's own long-press) opens the menu; never twice.
  const onContextMenu = event => {
    if (disabled) return
    event.preventDefault()
    cancelPress()
    if (!longFired.current) { longFired.current = true; onMenu() }
  }
  const onClickCapture = event => {
    if (!longFired.current) return
    longFired.current = false
    event.preventDefault()
    event.stopPropagation()
  }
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
      <div className="mr-swipe__card" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={cancelPress} onPointerCancel={cancelPress} onPointerLeave={cancelPress} onContextMenu={onContextMenu} onClickCapture={onClickCapture} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={() => { start.current = null; setDx(0) }}
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: dx || mode !== 'full' ? 'none' : 'transform 160ms ease' }}>
        {children}
      </div>
      {!disabled && <button type="button" className="mr-swipe__menu" onClick={onMenu}>{t('fun.swipe.menuFor')(title)}</button>}
    </div>
  )
}
