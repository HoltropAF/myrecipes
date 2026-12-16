// The contents of Settings > App > "Fun & motion": one switch per kind of
// flourish, plus the app's own Reduce Motion. Saved on this device only.

import { useId, useState } from 'react'
import { useT } from '../lib/i18n'
import { useFunPrefs, setFunPrefs } from '../lib/funPrefs'
import { haptic } from '../lib/haptics'
import { announce, createTapCounter, isSecretThemeUnlocked, unlockSecretTheme } from '../lib/secrets'
import { getPreview, setPreview, useBirthdayToday } from '../lib/seasonState'
import { SEASON_GROUPS, isInSeason } from '../lib/seasons.js'
import '../fun/seasons.css'

function SwitchRow({ label, hint, checked, onChange, disabled }) {
  const id = useId()
  return (
    <div className="mr-switch-row">
      <div className="mr-switch-row__text">
        <div className="mr-switch-row__label" id={id}>{label}</div>
        {hint && <div className="mr-switch-row__hint">{hint}</div>}
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={id} disabled={disabled}
        className="mr-switch" onClick={() => onChange(!checked)}>
        <span className="mr-switch__track" aria-hidden="true" />
      </button>
    </div>
  )
}

export default function FunSettings() {
  const { t } = useT()
  const { prefs, systemReduced } = useFunPrefs()
  const set = key => value => { setFunPrefs({ [key]: value }); if (value && key === 'haptics') haptic('tick') }
  return (
    <div>
      <p className="mr-switch-row__hint" style={{ marginTop: 0 }}>{t('fun.foundation.groupHint')}</p>
      {systemReduced && <p className="mr-switch-row__hint" role="status">{t('fun.foundation.systemReduced')}</p>}
      <SwitchRow label={t('fun.foundation.animations')} hint={t('fun.foundation.animationsHint')} checked={prefs.animations} onChange={set('animations')} />
      <SwitchRow label={t('fun.foundation.haptics')} hint={t('fun.foundation.hapticsHint')} checked={prefs.haptics} onChange={set('haptics')} />
      <SwitchRow label={t('fun.foundation.celebrations')} hint={t('fun.foundation.celebrationsHint')} checked={prefs.celebrations} onChange={set('celebrations')} />
      <SwitchRow label={t('fun.foundation.seasonal')} hint={t('fun.foundation.seasonalHint')} checked={prefs.seasonal} onChange={set('seasonal')} />
      <SeasonsList />
      <SwitchRow label={t('fun.foundation.reduceMotion')} hint={t('fun.foundation.reduceMotionHint')} checked={prefs.reduceMotion || systemReduced} disabled={systemReduced} onChange={set('reduceMotion')} />
    </div>
  )
}

// Every season with its dates, an "active now" mark, its own switch and a Preview.
// The list is grouped by time of year. (?season=<name> in the address previews too.)
const SEASON_EMOJI = { snow: '❄️', newyear: '🎆', valentine: '💗', pancake: '🥞', easter: '🐣', kingsday: '🧡', halloween: '🦇', sinterklaas: '🎁', oliebollen: '🍩', pepernoten: '🍪', pumpkin: '🎃', bbq: '🔥', asparagus: '🌿' }

function SeasonsList() {
  const { t } = useT()
  const { prefs } = useFunPrefs()
  const [preview, setPreviewState] = useState(getPreview() || '')
  const now = new Date()
  const toggle = name => setFunPrefs({ seasonsOff: prefs.seasonsOff.includes(name) ? prefs.seasonsOff.filter(x => x !== name) : [...prefs.seasonsOff, name] })
  const togglePreview = name => { const next = preview === name ? '' : name; setPreviewState(next); setPreview(next) }
  return (
    <section className="mr-seasons" aria-label={t('fun.seasons.listTitle')}>
      <h3 className="mr-seasons__title">{t('fun.seasons.listTitle')}</h3>
      <p className="mr-switch-row__hint">{t('fun.seasons.listHint')}</p>
      {SEASON_GROUPS.map(([group, names]) => (
        <div key={group} className="mr-seasons__group">
          <div className="mr-seasons__label">{t('fun.seasons.groups.' + group)}</div>
          <ul>
            {names.map(name => {
              const on = !prefs.seasonsOff.includes(name)
              return (
                <li key={name}>
                  <span className="mr-seasons__emoji" aria-hidden="true">{SEASON_EMOJI[name]}</span>
                  <div className="mr-seasons__text">
                    <b>{t('fun.seasons.names.' + name)}</b>
                    <small>{t('fun.seasons.dates.' + name)}{isInSeason(name, now) ? ' · ' + t('fun.seasons.activeNow') : ''}</small>
                  </div>
                  <button type="button" className="mr-seasons__preview" aria-pressed={preview === name} onClick={() => togglePreview(name)}>{preview === name ? t('fun.seasons.stopPreview') : t('fun.seasons.preview')}</button>
                  <button type="button" role="switch" aria-checked={on} aria-label={t('fun.seasons.names.' + name)} className="mr-switch" onClick={() => toggle(name)}><span className="mr-switch__track" aria-hidden="true" /></button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}

// The installed-version text. Tapping it seven times quickly unlocks a secret
// accent. It is a real button, so the keyboard works too (Enter or Space), and
// it never does anything else, so it can't get in the way.
export function VersionTap({ children }) {
  const { t } = useT()
  const [tap] = useState(() => createTapCounter())
  return (
    <button type="button" className="mr-quiet-button" onClick={() => {
      if (!tap(Date.now())) return
      if (isSecretThemeUnlocked()) announce(t('fun.foundation.secret.already'))
      else { unlockSecretTheme(); announce(t('fun.foundation.secret.unlocked')) }
    }}>{children}</button>
  )
}

// The little gyoza above the credits. Tap it and it says something.
export function LogoButton() {
  const { t } = useT()
  const [wiggle, setWiggle] = useState(false)
  const lines = t('fun.foundation.secret.logo', [])
  // On the birthday (or in its preview) the logo wears a party hat.
  const hat = useBirthdayToday()
  return (
    <button type="button" className="mr-quiet-button" aria-label="myrecipes" style={{ position: 'relative', fontSize: 28, lineHeight: 1, minHeight: 44, minWidth: 44, cursor: 'pointer' }}
      onClick={() => {
        setWiggle(true)
        setTimeout(() => setWiggle(false), 650)
        if (Array.isArray(lines) && lines.length) announce(lines[Math.floor(Math.random() * lines.length)])
      }}>
      {hat && <span className="mr-hat" aria-hidden="true">🥳</span>}
      <span aria-hidden="true" className={wiggle ? 'mr-wiggle' : undefined} style={{ display: 'inline-block' }}>🥟</span>
    </button>
  )
}
