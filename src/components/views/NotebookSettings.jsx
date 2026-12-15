import { useState } from 'react'
import { useT } from '../../lib/i18n'
import { readNotebook, saveNotebook } from '../../lib/notebookPreferences'

export default function NotebookSettings({ scope }) {
  const { t } = useT()
  const [saved, setSaved] = useState(() => {
    const { heading, almostReadyHeading } = readNotebook(scope)
    return { heading, almostReadyHeading }
  })
  const [draft, setDraft] = useState(saved)
  const [status, setStatus] = useState('')
  const titles = { heading: draft.heading.trim(), almostReadyHeading: draft.almostReadyHeading.trim() }
  const hasChanges = titles.heading !== saved.heading || titles.almostReadyHeading !== saved.almostReadyHeading
  const fields = [
    ['heading', t('inline.in_the_fridge')],
    ['almostReadyHeading', t('inline.almost_ready')],
  ]

  return <form className="notebook-settings" onSubmit={event => {
    event.preventDefault()
    if (!hasChanges) return
    if (saveNotebook(scope, titles)) {
      setSaved(titles)
      setDraft(titles)
      setStatus(t('inline.saved'))
    } else {
      setStatus(t('inline.could_not_save'))
    }
  }}>
    <h2>{t('inline.titles_on_the_main_page')}</h2>
    {fields.map(([key, label]) => <input key={key} aria-label={label} maxLength={28} placeholder={label}
      value={draft[key]} onChange={event => {
        setDraft({ ...draft, [key]: event.target.value })
        setStatus('')
      }} />)}
    {hasChanges && <button type="submit">{t('inline.save')}</button>}
    <span role="status">{status}</span>
  </form>
}
