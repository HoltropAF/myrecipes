import { useState, useRef, useEffect } from 'react'

/**
 * Wraps scrollable content with a pull-to-refresh gesture. Only triggers when
 * the wrapped content is scrolled to the very top, so it doesn't fight normal scrolling.
 */
export default function PullToRefresh({ onRefresh, children, style, className, fadeKey }) {
  const [pullDistance, setPullDistance] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const startY = useRef(null)
  const containerRef = useRef(null)
  const THRESHOLD = 70

  // Cross-fade when the screen changes (opacity only, so nothing moves). The
  // first render does not fade; the app is already loading.
  const firstFade = useRef(true)
  useEffect(() => {
    if (firstFade.current) { firstFade.current = false; return }
    const el = containerRef.current
    if (!el) return
    el.classList.remove('mr-screen')
    el.getBoundingClientRect()
    el.classList.add('mr-screen')
  }, [fadeKey])

  const handleTouchStart = (e) => {
    if (containerRef.current && containerRef.current.scrollTop <= 0) {
      startY.current = e.touches[0].clientY
    } else {
      startY.current = null
    }
  }

  const handleTouchMove = (e) => {
    if (startY.current === null || refreshing) return
    const delta = e.touches[0].clientY - startY.current
    if (delta > 0) {
      setPullDistance(Math.min(delta * 0.5, 100))
    }
  }

  const handleTouchEnd = async () => {
    if (pullDistance > THRESHOLD && !refreshing) {
      setRefreshing(true)
      setPullDistance(50)
      // A rejected refresh used to leave the spinner stuck on screen forever
      // and surface as an unhandled promise rejection.
      try {
        await onRefresh()
      } catch { /* the caller reports its own errors; just stop spinning */ }
      setRefreshing(false)
    }
    setPullDistance(0)
    startY.current = null
  }

  return (
    <div
      ref={containerRef}
      className={className}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ position: 'relative', ...style }}
    >
      <div className="pull-refresh-indicator" aria-hidden="true" style={{
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        height: pullDistance, overflow: 'hidden', transition: refreshing ? 'none' : 'height 0.2s ease',
      }}>
        <div className={refreshing ? 'loading-gyoza loading-gyoza--spin' : undefined} style={{
          fontSize: 20,
          transform: refreshing ? 'none' : `rotate(${pullDistance * 3}deg)`,
          opacity: Math.min(pullDistance / THRESHOLD, 1),
        }}>🥟</div>
      </div>
      {children}
    </div>
  )
}
