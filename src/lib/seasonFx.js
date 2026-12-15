// Small one-off seasonal effects triggered by something the user does.

import { isSeasonActiveNow } from './seasonState'

/** Valentine's week: a few hearts float up when a recipe is favourited. */
export function floatHearts() {
  if (typeof document === 'undefined' || !isSeasonActiveNow('valentine')) return
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.className = 'mr-hearts'
  for (let i = 0; i < 7; i++) {
    const heart = document.createElement('span')
    heart.textContent = i % 3 === 0 ? '💗' : '❤️'
    heart.style.left = 35 + Math.random() * 30 + '%'
    heart.style.animationDelay = i * 90 + 'ms'
    heart.style.fontSize = 16 + Math.random() * 14 + 'px'
    layer.appendChild(heart)
  }
  document.body.appendChild(layer)
  setTimeout(() => layer.remove(), 2400)
}
