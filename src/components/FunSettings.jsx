// The contents of Settings > App > "Fun & motion": one switch per kind of
// flourish, plus the app's own Reduce Motion. Saved on this device only.

import { useId, useState } from 'react'
import { useT } from '../lib/i18n'
import { useFunPrefs, setFunPrefs } from '../lib/funPrefs'
import { haptic } from '../lib/haptics'
import { announce, createTapCounter, isSecretThemeUnlocked, unlockSecretTheme } from '../lib/secrets'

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
      <SwitchRow label={t('fun.foundation.reduceMotion')} hint={t('fun.foundation.reduceMotionHint')} checked={prefs.reduceMotion || systemReduced} disabled={systemReduced} onChange={set('reduceMotion')} />
    </div>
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
  return (
    <button type="button" className="mr-quiet-button" aria-label="myrecipes" style={{ fontSize: 28, lineHeight: 1, minHeight: 44, minWidth: 44, cursor: 'pointer' }}
      onClick={() => {
        setWiggle(true)
        setTimeout(() => setWiggle(false), 650)
        if (Array.isArray(lines) && lines.length) announce(lines[Math.floor(Math.random() * lines.length)])
      }}>
      <span aria-hidden="true" className={wiggle ? 'mr-wiggle' : undefined} style={{ display: 'inline-block' }}>🥟</span>
    </button>
  )
}
