// A few soft snowflakes in December (1 Dec to 6 Jan, see seasons.js). Own canvas,
// no library. It ignores the pointer, sits under sheets and menus, stops when the
// tab is hidden, and never starts when Reduce Motion is on or Seasonal is off.

import { useEffect, useRef } from 'react'
import { useFunPrefs } from '../lib/funPrefs'
import { canPlay } from '../lib/funRules'
import { isInSeason } from '../lib/seasons'

export default function SnowLayer() {
  const { prefs, systemReduced } = useFunPrefs()
  const canvasRef = useRef(null)
  const enabled = canPlay('seasonal', prefs, systemReduced) && isInSeason('snow')

  useEffect(() => {
    if (!enabled) return undefined
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return undefined

    let width = 0, height = 0, frame = 0, last = 0, running = false
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth; height = window.innerHeight
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    resize()
    const total = width < 400 ? 22 : 38
    const flakes = Array.from({ length: total }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: 1.2 + Math.random() * 2, speed: 14 + Math.random() * 22, drift: Math.random() * 6.28, sway: 6 + Math.random() * 10,
    }))

    const draw = now => {
      frame = requestAnimationFrame(draw)
      if (now - last < 33) return // about 30 frames a second is plenty for snow
      const dt = Math.min((now - last) / 1000, 0.1) || 0.033
      last = now
      const dark = document.documentElement.getAttribute('data-theme') === 'dark'
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.7)' : 'rgba(110,140,185,0.5)'
      for (const flake of flakes) {
        flake.y += flake.speed * dt
        flake.drift += dt
        if (flake.y > height + 4) { flake.y = -4; flake.x = Math.random() * width }
        ctx.beginPath()
        ctx.arc(flake.x + Math.sin(flake.drift) * flake.sway, flake.y, flake.r, 0, 6.2832)
        ctx.fill()
      }
    }
    const start = () => { if (!running && !document.hidden) { running = true; last = performance.now(); frame = requestAnimationFrame(draw) } }
    const stop = () => { running = false; cancelAnimationFrame(frame) }
    const onVisibility = () => (document.hidden ? stop() : start())

    start()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('resize', resize)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', resize)
    }
  }, [enabled])

  if (!enabled) return null
  return <canvas ref={canvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 30 }} />
}
