import { useState } from 'react'
import { useT } from '../../lib/i18n'
import { readNotebook, saveNotebook } from '../../lib/notebookPreferences'

export default function NotebookSettings({ scope }) {
  const { lang } = useT()
  const nl = lang === 'nl'
  const [saved, setSaved] = useState(() => {
    const { heading, almostReadyHeading } = readNotebook(scope)
    return { heading, almostReadyHeading }
  })
  const [draft, setDraft] = useState(saved)
  const [status, setStatus] = useState('')
  const titles = { heading: draft.heading.trim(), almostReadyHeading: draft.almostReadyHeading.trim() }
  const hasChanges = titles.heading !== saved.heading || titles.almostReadyHeading !== saved.almostReadyHeading
  const fields = [
    ['heading', nl ? 'In de koelkast' : 'In the fridge'],
    ['almostReadyHeading', nl ? 'Bijna klaar' : 'Almost ready'],
  ]

  return <form className="notebook-settings" onSubmit={event => {
    event.preventDefault()
    if (!hasChanges) return
    if (saveNotebook(scope, titles)) {
      setSaved(titles)
      setDraft(titles)
      setStatus(nl ? 'Opgeslagen' : 'Saved')
    } else {
      setStatus(nl ? 'Opslaan is niet gelukt.' : 'Could not save.')
    }
  }}>
    <h2>{nl ? 'Titels op de hoofdpagina' : 'Titles on the main page'}</h2>
    {fields.map(([key, label]) => <label key={key}>{label}
      <input maxLength={28} placeholder={label} value={draft[key]} onChange={event => {
        setDraft({ ...draft, [key]: event.target.value })
        setStatus('')
      }} />
    </label>)}
    {hasChanges && <button type="submit">{nl ? 'Opslaan' : 'Save'}</button>}
    <span role="status">{status}</span>
  </form>
}
