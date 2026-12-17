// All the seasonal touches in one place, behind the one "Seasonal touches" switch
// (and never under Reduce Motion): drifting snow, pepernoten and autumn leaves,
// soft tints, the Halloween bat, the Easter egg, the New Year fireworks and the
// birthday confetti. Greetings are quiet lines on Home (SeasonLine). Dates live in
// lib/seasons.js; the favourite hearts are in lib/seasonFx.js.

import { useEffect, useState } from 'react'
import SnowLayer from './SnowLayer'
import ConfirmDialog from './ConfirmDialog'
import { useActiveSeasons, useBirthdayToday, isPreviewing } from '../lib/seasonState'
import { burstConfetti } from '../lib/confetti'
import { unlockSecretTheme } from '../lib/secrets'
import { useT } from '../lib/i18n'
import { useBackLayer } from '../lib/useBackLayer'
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

// The hidden egg. Tapping it opens a small card with the prize: the secret accent.
function EasterEgg() {
  const { t } = useT()
  const year = new Date().getFullYear()
  const key = 'mr_easter_found_v1'
  const [found, setFound] = useState(() => { try { return localStorage.getItem(key) === String(year) } catch { return false } })
  const [prize, setPrize] = useState(false)
  useBackLayer(prize, () => setPrize(false), 'easter-prize')
  const close = () => { setPrize(false); setFound(true) }
  if (found && !isPreviewing() && !prize) return null
  // Tucked in a different corner each day, small and faint.
  const spots = [{ left: '3%', bottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }, { right: '3%', bottom: 'calc(150px + env(safe-area-inset-bottom, 0px))' }, { left: '6%', top: '38%' }, { right: '5%', top: '55%' }]
  const spot = spots[new Date().getDate() % spots.length]
  return (
    <>
      {!found && (
        <button type="button" className="mr-egg" style={spot} aria-label={t('fun.seasons.eggLabel')}
          onClick={() => {
            burstConfetti({ count: 40, shapes: ['🥚', '🐣', '🌷'] })
            unlockSecretTheme()
            try { localStorage.setItem(key, String(year)) } catch { /* ignore */ }
            setPrize(true)
          }}>🥚</button>
      )}
      {prize && (
        <ConfirmDialog title={t('fun.seasons.prizeTitle')} body={t('fun.seasons.prizeBody')} confirmLabel={t('fun.seasons.prizeUse')} cancelLabel={t('fun.seasons.prizeLater')}
          onConfirm={() => { window.dispatchEvent(new CustomEvent('mr-set-palette', { detail: 'truffle' })); close() }} onCancel={close}>
          <div className="mr-prize" aria-hidden="true"><i style={{ background: '#9a6b2f' }} /><i style={{ background: '#6f4a1c' }} /><i style={{ background: '#e0b44c' }} /></div>
        </ConfirmDialog>
      )}
    </>
  )
}

export default function SeasonLayer() {
  const seasons = useActiveSeasons()
  const birthday = useBirthdayToday()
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
    }
    if (birthday) {
      const day = new Date().toISOString().slice(0, 10)
      // One very soft burst, once a day; the greeting itself is a quiet line on Home.
      if (previewing || once('mr_birthday_shown_v1', day)) timers.push(setTimeout(() => burstConfetti({ count: 36, duration: 1500 }), 500))
    }
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, birthday])

  return (
    <>
      <SnowLayer enabled={has('snow') && !has('pepernoten')} kind="snow" />
      <SnowLayer enabled={has('pepernoten')} kind="pepernoten" />
      <SnowLayer enabled={has('pumpkin') && !has('halloween')} kind="leaves" />
      {has('halloween') && <Bat />}
      {has('easter') && <EasterEgg />}
    </>
  )
}
