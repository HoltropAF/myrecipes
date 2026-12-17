// A few soft things drifting down: snowflakes, pepernoten or autumn leaves. SeasonLayer decides when (1 Dec to 31 Jan, never under
// Reduce Motion or with Seasonal off). Own canvas, no library; it ignores the
// pointer, sits under sheets and menus, and stops when the tab is hidden.

import { useEffect, useRef } from 'react'

const LOOKS = {
  snow: { light: ['rgba(110,140,185,0.5)'], dark: ['rgba(255,255,255,0.7)'], r: [1.2, 3.2], speed: [14, 36], leaf: false },
  pepernoten: { light: ['rgba(138,90,43,0.55)'], dark: ['rgba(214,170,110,0.65)'], r: [1.6, 3.4], speed: [12, 28], leaf: false },
  leaves: { light: ['rgba(217,130,43,0.6)', 'rgba(180,83,42,0.55)', 'rgba(201,162,39,0.55)'], dark: ['rgba(235,150,70,0.65)', 'rgba(200,100,60,0.6)', 'rgba(220,180,60,0.6)'], r: [2.6, 4.6], speed: [16, 34], leaf: true },
}

export default function SnowLayer({ enabled, kind = 'snow' }) {
  const look = LOOKS[kind] || LOOKS.snow
  const canvasRef = useRef(null)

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
      r: look.r[0] + Math.random() * (look.r[1] - look.r[0]), speed: look.speed[0] + Math.random() * (look.speed[1] - look.speed[0]),
      drift: Math.random() * 6.28, sway: 6 + Math.random() * 10, shade: Math.floor(Math.random() * 3), turn: Math.random() * 3,
    }))

    const draw = now => {
      frame = requestAnimationFrame(draw)
      if (now - last < 33) return // about 30 frames a second is plenty for snow
      const dt = Math.min((now - last) / 1000, 0.1) || 0.033
      last = now
      const dark = document.documentElement.getAttribute('data-theme') === 'dark'
      ctx.clearRect(0, 0, width, height)
      const palette = dark ? look.dark : look.light
      for (const flake of flakes) {
        flake.y += flake.speed * dt
        flake.drift += dt
        if (flake.y > height + 4) { flake.y = -4; flake.x = Math.random() * width }
        ctx.fillStyle = palette[flake.shade % palette.length]
        ctx.beginPath()
        if (look.leaf) ctx.ellipse(flake.x + Math.sin(flake.drift) * flake.sway, flake.y, flake.r * 1.5, flake.r * 0.8, flake.turn + flake.drift * 0.6, 0, 6.2832)
        else ctx.arc(flake.x + Math.sin(flake.drift) * flake.sway, flake.y, flake.r, 0, 6.2832)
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
  }, [enabled, kind]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!enabled) return null
  return <canvas ref={canvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 30 }} />
}
