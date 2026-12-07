import { useState } from 'react'
import { useT } from '../../lib/i18n'
import { readNotebook, saveNotebook } from '../../lib/notebookPreferences'

export default function NotebookSettings({ scope }) {
  const { lang } = useT()
  const nl = lang === 'nl'
  const [savedHeading, setSavedHeading] = useState(() => readNotebook(scope).heading)
  const [heading, setHeading] = useState(savedHeading)
  const hasChanges = heading.trim() !== savedHeading
  const [status, setStatus] = useState('')
  return <form className="notebook-settings" onSubmit={event => {
    event.preventDefault()
    if (!hasChanges) return
    const value = heading.trim()
    if (saveNotebook(scope, { heading: value })) {
      setSavedHeading(value)
      setHeading(value)
      setStatus(nl ? 'Opgeslagen' : 'Saved')
    } else {
      setStatus(nl ? 'Opslaan is niet gelukt.' : 'Could not save.')
    }
  }}>
    <label>{nl ? 'Naam koelkastlijst' : 'Fridge list name'}
      <input maxLength={28} placeholder={nl ? 'In de koelkast' : 'In the fridge'} value={heading}
        onChange={event => { setHeading(event.target.value); setStatus('') }} />
    </label>
    {hasChanges && <button type="submit">{nl ? 'Opslaan' : 'Save'}</button>}
    <span role="status">{status}</span>
  </form>
}
