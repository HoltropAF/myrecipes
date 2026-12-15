// All the seasonal touches in one place, behind the one "Seasonal touches" switch
// (and never under Reduce Motion): snow, tints, the Halloween bat, the Easter egg,
// the New Year fireworks, the greeting days and the birthday. Dates live in
// lib/seasons.js; the favourite hearts are in lib/seasonFx.js.

import { useEffect, useState } from 'react'
import SnowLayer from './SnowLayer'
import { useActiveSeasons } from '../lib/seasonState'
import { burstConfetti } from '../lib/confetti'
import { announce, unlockSecretTheme } from '../lib/secrets'
import { loadBirthday, isBirthday, ageToday } from '../lib/birthday'
import { useT } from '../lib/i18n'
import { isPreviewing } from '../lib/seasonState'
import '../fun/seasons.css'

// Warm, a little muted: the app's own tomato, mustard and sage, not neon.
const FIREWORK_COLORS = ['#c1432f', '#e8a33d', '#6b7c5e', '#f3b6a8', '#9c3525']
const once = (key, value) => {
  try { if (localStorage.getItem(key) === value) return false; localStorage.setItem(key, value) } catch { /* storage off: may repeat */ }
  return true
}

function Bat() {
  const [flight, setFlight] = useState(null)
  useEffect(() => {
    let timer
    const schedule = delay => { timer = setTimeout(fly, delay) }
    const fly = () => {
      if (!document.hidden) {
        setFlight({ id: Math.random(), top: 8 + Math.random() * 22, rtl: Math.random() < 0.5 })
        setTimeout(() => setFlight(null), 7000)
      }
      schedule(25000 + Math.random() * 25000)
    }
    schedule(2500)
    return () => clearTimeout(timer)
  }, [])
  if (!flight) return null
  return <span key={flight.id} aria-hidden="true" className={'mr-bat' + (flight.rtl ? ' mr-bat--rtl' : '')} style={{ top: flight.top + '%' }}>🦇</span>
}

function EasterEgg() {
  const { t } = useT()
  const year = new Date().getFullYear()
  const key = 'mr_easter_found_v1'
  const [found, setFound] = useState(() => { try { return localStorage.getItem(key) === String(year) } catch { return false } })
  if (found && !isPreviewing()) return null
  // Tucked in a different corner each day, small and faint.
  const spots = [{ left: '3%', bottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }, { right: '3%', bottom: 'calc(150px + env(safe-area-inset-bottom, 0px))' }, { left: '6%', top: '38%' }, { right: '5%', top: '55%' }]
  const spot = spots[new Date().getDate() % spots.length]
  return (
    <button type="button" className="mr-egg" style={spot} aria-label={t('fun.seasons.eggLabel')}
      onClick={() => {
        burstConfetti({ count: 40, shapes: ['🥚', '🐣', '🌷'] })
        unlockSecretTheme()
        announce(t('fun.seasons.eggFound'))
        try { localStorage.setItem(key, String(year)) } catch { /* ignore */ }
        setFound(true)
      }}>🥚</button>
  )
}

export default function SeasonLayer() {
  const { t } = useT()
  const seasons = useActiveSeasons()
  const key = seasons.join(' ')
  const has = name => seasons.includes(name)

  useEffect(() => {
    const root = document.documentElement
    if (key) root.setAttribute('data-season', key); else root.removeAttribute('data-season')
    return () => root.removeAttribute('data-season')
  }, [key])

  useEffect(() => {
    const year = String(new Date().getFullYear())
    const previewing = isPreviewing()
    const timers = []
    if (has('newyear') && (previewing || once('mr_newyear_shown_v1', year))) {
      ;[[0.25, 0.35], [0.7, 0.3], [0.5, 0.5], [0.15, 0.55], [0.85, 0.5]].forEach(([x, y], i) => timers.push(setTimeout(() => burstConfetti({ count: 34, duration: 1300, radial: true, origin: { x, y }, colors: FIREWORK_COLORS }), i * 350)))
      announce(t('fun.seasons.newyear'))
    }
    if (has('kingsday') && (previewing || once('mr_kingsday_shown_v1', year))) announce(t('fun.seasons.kingsday'))
    if (has('sinterklaas') && (previewing || once('mr_sinterklaas_shown_v1', year))) announce(t('fun.seasons.sinterklaas'))
    const birthday = loadBirthday()
    const today = new Date()
    if (has('birthday') || isBirthday(birthday, today)) {
      const today_ = today.toISOString().slice(0, 10)
      if (previewing || once('mr_birthday_shown_v1', today_)) {
        timers.push(setTimeout(() => burstConfetti({ count: 80, duration: 1900 }), 400))
        const age = ageToday(birthday, today)
        announce(age ? t('fun.seasons.birthdayAge')(age) : t('fun.seasons.birthday'))
      }
    }
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return (
    <>
      <SnowLayer enabled={has('snow')} />
      {has('halloween') && <Bat />}
      {has('easter') && <EasterEgg />}
    </>
  )
}
