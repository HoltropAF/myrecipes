import { useState, useRef, useEffect } from 'react'
import { getMotionMode } from '../lib/funPrefs'
import { haptic } from '../lib/haptics'
import { useT } from '../lib/i18n'

/**
 * Wraps a row in swipe-to-delete behavior. Swipe left to reveal a delete action,
 * tap the revealed button or swipe far enough to trigger onDelete.
 */
export default function SwipeToDelete({ children, onDelete, deleteLabel, hasVisibleAction = false }) {
  const { t } = useT()
  const label = deleteLabel || t('common.delete')
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const startX = useRef(0)
  const startDragX = useRef(0)
  const rootRef = useRef(null)
  const leaveTimer = useRef(null)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => () => clearTimeout(leaveTimer.current), [])
  // The row fades (and in full motion shrinks) away before it is actually
  // deleted. With animations off, or Reduce Motion, it is just a fade.
  const commitDelete = () => {
    if (leaving) return
    haptic('delete')
    const mode = getMotionMode()
    if (mode === 'off') { onDelete(); return }
    const el = rootRef.current
    if (el && mode === 'full') { el.style.maxHeight = el.offsetHeight + 'px'; el.getBoundingClientRect() }
    setLeaving(true)
    leaveTimer.current = setTimeout(onDelete, 230)
  }
  const THRESHOLD = -70
  const MAX_DRAG = -90

  const handleStart = (clientX) => {
    startX.current = clientX
    startDragX.current = dragX
    setDragging(true)
  }
  const handleMove = (clientX) => {
    const delta = clientX - startX.current
    let next = startDragX.current + delta
    if (next > 0) next = 0
    if (next < MAX_DRAG) next = MAX_DRAG
    setDragX(next)
  }
  const handleEnd = () => {
    setDragging(false)
    setDragX(0)
    if (dragX < THRESHOLD) commitDelete()
  }

  return (
    <div ref={rootRef} className={leaving ? 'mr-leaving' : undefined} style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
        background: 'var(--tomato)', paddingRight: 18,
      }}>
        {hasVisibleAction ? <span aria-hidden="true" style={{ color: '#fffdf9', fontWeight: 700 }}>{label}</span> : <button
          onClick={commitDelete}
          style={{ background: 'none', border: 'none', color: '#fffdf9', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
        >{label}</button>}
      </div>
      <div
        className="swipe-delete-content"
        onTouchStart={e => handleStart(e.touches[0].clientX)}
        onTouchMove={e => handleMove(e.touches[0].clientX)}
        onTouchEnd={handleEnd}
        onMouseDown={e => handleStart(e.clientX)}
        onMouseMove={e => dragging && handleMove(e.clientX)}
        onMouseUp={handleEnd}
        onMouseLeave={() => dragging && handleEnd()}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: dragging ? 'none' : 'transform 0.2s ease',
          background: 'var(--card)', position: 'relative', touchAction: 'pan-y',
        }}
      >
        {children}
      </div>
    </div>
  )
}
