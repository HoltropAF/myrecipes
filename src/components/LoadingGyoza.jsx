// The spinning-gyoza loading indicator.

import { useState } from 'react'
import { useT } from '../lib/i18n'
import { useFunPrefs } from '../lib/funPrefs'
import { isSeasonActiveNow } from '../lib/seasonState'
import { SEASON_LOADING } from '../lib/seasonLoading'
import '../fun/seasons.css'

export default function LoadingGyoza({ label = 'loading…' }) {
  const { t } = useT()
  const { prefs } = useFunPrefs()
  // A playful line instead of the plain label, one per mount. The plain label
  // stays as the accessible name, so screen readers still hear what is loading.
  const [pick] = useState(() => Math.random())
  // In some seasons the loading text is about the food of the day (dates in lib/seasons.js).
  const [seasonal] = useState(() => SEASON_LOADING.find(entry => isSeasonActiveNow(entry.season)) || null)
  const variants = t(seasonal ? 'fun.seasons.' + seasonal.season : 'fun.foundation.loading', [])
  const shown = prefs.celebrations && Array.isArray(variants) && variants.length ? variants[Math.floor(pick * variants.length)] : label
  return (
    <div role="status" aria-label={label} style={{ textAlign: 'center', padding: '40px 0' }}>
      {seasonal
        ? <div className={seasonal.flip ? 'mr-pancake' : 'mr-bob'} aria-hidden="true" style={{ fontSize: 28 }}>{seasonal.emoji}</div>
        : <div className="loading-gyoza loading-gyoza--spin" aria-hidden="true" style={{ fontSize: 28, display: 'inline-block' }}>🥟</div>}
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--charcoal-soft)', marginTop: 8 }}>{shown}</div>
    </div>
  )
}
