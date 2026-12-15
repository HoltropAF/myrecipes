// Optional birthday in the profile (Settings > General > account card). Day and
// month are enough. Kept on this device only; nothing is sent to the database.

import { useState } from 'react'
import { useT } from '../lib/i18n'
import { loadBirthday, saveBirthday, clearBirthday, normalizeBirthday } from '../lib/birthday'
import { announce } from '../lib/secrets'
import '../fun/seasons.css'

export default function BirthdayField() {
  const { t } = useT()
  const initial = loadBirthday()
  const [day, setDay] = useState(initial ? String(initial.day) : '')
  const [month, setMonth] = useState(initial ? String(initial.month) : '')
  const [year, setYear] = useState(initial?.year ? String(initial.year) : '')
  const [error, setError] = useState(false)
  const monthNames = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleString(undefined, { month: 'long' }))

  const save = () => {
    const clean = normalizeBirthday({ day, month, year })
    if (!clean) { setError(true); return }
    setError(false)
    saveBirthday(clean)
    announce(t('fun.seasons.saved'))
  }
  const remove = () => { clearBirthday(); setDay(''); setMonth(''); setYear(''); setError(false); announce(t('fun.seasons.removed')) }

  return (
    <div className="mr-birthday-form">
      <div className="settings-footer-signature" style={{ font: '600 14px var(--font-body)' }}>🎂 {t('fun.seasons.birthdayTitle')}</div>
      <div className="mr-birthday-form__row">
        <label>{t('fun.seasons.day')}
          <input type="number" inputMode="numeric" min="1" max="31" value={day} onChange={event => setDay(event.target.value)} />
        </label>
        <label>{t('fun.seasons.month')}
          <select value={month} onChange={event => setMonth(event.target.value)}>
            <option value="" />
            {monthNames.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
          </select>
        </label>
        <label>{t('fun.seasons.year')}
          <input type="number" inputMode="numeric" min="1900" max={new Date().getFullYear()} value={year} onChange={event => setYear(event.target.value)} />
        </label>
      </div>
      {error && <p className="mr-birthday-form__hint" role="alert" style={{ color: 'var(--tomato-deep)' }}>{t('fun.seasons.invalid')}</p>}
      <div className="mr-birthday-form__actions">
        <button type="button" onClick={save}>{t('fun.seasons.save')}</button>
        {initial && <button type="button" onClick={remove}>{t('fun.seasons.remove')}</button>}
      </div>
      <p className="mr-birthday-form__hint">{t('fun.seasons.birthdayHint')}</p>
    </div>
  )
}
