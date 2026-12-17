// Draws one gyoza surprise at a time, on top of the page. It takes no taps and
// is hidden from screen readers: it is decoration, never information.

import { useEffect, useRef, useState } from 'react'
import { EGG_EVENT } from '../lib/eggs'
import { Gyoza } from './Gyoza'
import '../fun/eggs.css'

const LENGTH = { thief: 4800, highfive: 2600, peek: 3600 }

const at = (x = 0, y = 0, r = 0) => `translate(${x}px, ${y}px) rotate(${r}deg)`
const move = (element, frames, duration) => element?.animate(frames, { duration, fill: 'both', easing: 'ease-in-out' })

function thief(stage) {
  const hero = stage.querySelector('[data-egg="hero"]')
  const card = stage.querySelector('[data-egg="card"]')
  const width = stage.clientWidth
  const middle = (width - 74) / 2
  const hop = [{ transform: at(-90), offset: 0 }]
  for (let i = 1; i <= 5; i++) hop.push({ transform: at((-90) + (middle + 90) * i / 5, i % 2 ? -7 : 0, i % 2 ? 6 : -6), offset: i * 0.05 })
  hop.push({ transform: at(middle), offset: 0.4 }, { transform: at(middle, -74, -6), offset: 0.52 }, { transform: at(middle, -70, 4), offset: 0.58 })
  for (let j = 1; j <= 6; j++) hop.push({ transform: at(middle + (width + 40 - middle) * j / 6, -70 - (j % 2 ? 5 : 0), j % 2 ? 7 : -5), offset: 0.58 + j * 0.05 })
  hop.push({ transform: at(width + 40, -70), offset: 1 })
  move(hero, hop, 4200)
  move(card, [
    { transform: at(), offset: 0 }, { transform: at(), offset: 0.45 }, { transform: at(0, 4, -1), offset: 0.51 },
    { transform: at(width, 4, 7), offset: 0.77 }, { transform: at(-width, 0, -4), offset: 0.78 }, { transform: at(), offset: 0.9 }, { transform: at(), offset: 1 },
  ], 4600)
  move(stage.querySelector('[data-egg="say"]'), [{ opacity: 0 }, { opacity: 1, offset: 0.45 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], 4200)
}

function highfive(stage) {
  const [left, right] = stage.querySelectorAll('[data-egg="hero"]')
  const width = stage.clientWidth
  const middle = width / 2
  const bump = (from, side) => [
    { transform: at(from), offset: 0 }, { transform: at(middle + (side < 0 ? -72 : 0), 0, side * 6), offset: 0.45 },
    { transform: at(middle + (side < 0 ? -82 : 10), -16, side * 14), offset: 0.6 }, { transform: at(middle + (side < 0 ? -62 : -10), -22, -side * 12), offset: 0.72 },
    { transform: at(middle + (side < 0 ? -72 : 0)), offset: 0.86 }, { transform: at(middle + (side < 0 ? -72 : 0)), offset: 1 },
  ]
  move(left, bump(-90, -1), 2200)
  move(right, bump(width + 20, 1), 2200)
  stage.querySelectorAll('[data-egg="spark"]').forEach(spark => move(spark, [
    { opacity: 0, transform: 'scale(.3)', offset: 0 }, { opacity: 0, transform: 'scale(.3)', offset: 0.7 },
    { opacity: 1, transform: 'scale(1.4)', offset: 0.82 }, { opacity: 0, transform: 'scale(1)', offset: 1 },
  ], 2400))
  move(stage.querySelector('[data-egg="say"]'), [{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], 2400)
}

function peek(stage) {
  const middle = 18 // left of the raised Home button
  const frame = (y, r, offset) => ({ transform: at(middle, y, r), offset })
  move(stage.querySelector('[data-egg="hero"]'), [
    frame(70, 0, 0), frame(12, 0, 0.18), frame(12, -9, 0.32), frame(12, -9, 0.46), frame(12, 9, 0.6), frame(12, 9, 0.74), frame(4, 0, 0.82), frame(70, 0, 1),
  ], 3600)
}

const PLAY = { thief, highfive, peek }

export default function EggStage() {
  const [egg, setEgg] = useState(null)
  const stage = useRef(null)

  useEffect(() => {
    const onEgg = event => setEgg(current => current || { ...event.detail, id: Date.now() })
    window.addEventListener(EGG_EVENT, onEgg)
    return () => window.removeEventListener(EGG_EVENT, onEgg)
  }, [])

  useEffect(() => {
    if (!egg || !stage.current) return
    PLAY[egg.kind]?.(stage.current)
    const done = setTimeout(() => setEgg(null), LENGTH[egg.kind] || 3000)
    return () => clearTimeout(done)
  }, [egg])

  if (!egg) return null
  // Peeking starts from the top edge of the bottom bar.
  const bar = egg.kind === 'peek' ? document.querySelector('nav')?.getBoundingClientRect() : null

  return (
    <div key={egg.id} ref={stage} className={'mr-eggs mr-eggs--' + egg.kind} aria-hidden="true" style={bar ? { bottom: window.innerHeight - bar.top } : undefined}>
      {egg.kind === 'thief' && <>
        <div className="mr-eggs__card" data-egg="card"><b>{egg.title}</b></div>
        <span className="mr-eggs__say" data-egg="say">{egg.text}</span>
        <Gyoza className="mr-eggs__hero" data-egg="hero" />
      </>}
      {egg.kind === 'highfive' && <>
        {[[44, 34], [36, 52], [56, 48]].map(([x, y]) => <span key={x} className="mr-eggs__spark" data-egg="spark" style={{ left: x + '%', top: y }}>✦</span>)}
        <span className="mr-eggs__say" data-egg="say">{egg.text}</span>
        <Gyoza className="mr-eggs__hero" data-egg="hero" />
        <Gyoza className="mr-eggs__hero" data-egg="hero" />
      </>}
      {egg.kind === 'peek' && <Gyoza glass className="mr-eggs__hero" data-egg="hero" />}
    </div>
  )
}
