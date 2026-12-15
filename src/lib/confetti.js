// A small confetti burst on its own canvas: no library. Draws for about a second
// and a half, ignores the pointer, and removes itself. Does nothing when
// Celebrations are off or Reduce Motion is on.

import { canPlayEffect } from './funPrefs'

const COLORS = ['#c1432f', '#e8a33d', '#6b7c5e', '#f3b6a8', '#4f8995', '#8876b7']

export function burstConfetti({ count = 60, duration = 1500, shapes = null, origin = { x: 0.5, y: 0.72 }, radial = false, colors = COLORS } = {}) {
  if (typeof document === 'undefined' || !canPlayEffect('celebration')) return
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9000'
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const width = window.innerWidth, height = window.innerHeight
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(ratio, ratio)
  document.body.appendChild(canvas)

  const small = width < 400
  const total = small ? Math.round(count * 0.7) : count
  const pieces = Array.from({ length: total }, (_, i) => {
    const angle = radial ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * 1.5
    const speed = radial ? 3 + Math.random() * 6 : 7 + Math.random() * 7
    return {
      x: width * origin.x, y: height * origin.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      size: 5 + Math.random() * 5, spin: Math.random() * 6, spinSpeed: (Math.random() - 0.5) * 0.4,
      color: colors[i % colors.length], shape: shapes ? shapes[i % shapes.length] : null,
    }
  })

  const start = performance.now()
  let frame = 0
  const finish = () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', onHide); canvas.remove() }
  const onHide = () => { if (document.hidden) finish() }
  document.addEventListener('visibilitychange', onHide)

  const draw = now => {
    const elapsed = now - start
    if (elapsed > duration) return finish()
    ctx.clearRect(0, 0, width, height)
    const fade = Math.max(0, Math.min(1, (duration - elapsed) / 450))
    ctx.globalAlpha = fade
    for (const p of pieces) {
      p.vy += 0.32; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.spin += p.spinSpeed
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.spin)
      if (p.shape) { ctx.font = `${p.size * 3}px serif`; ctx.fillText(p.shape, 0, 0) }
      else { ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2) }
      ctx.restore()
    }
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
}
