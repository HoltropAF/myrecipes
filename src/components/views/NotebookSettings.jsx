import { useState } from 'react'
import { useT } from '../../lib/i18n'
import { readNotebook, saveNotebook } from '../../lib/notebookPreferences'

export default function NotebookSettings({ scope }) {
  const { lang } = useT()
  const nl = lang === 'nl'
  const [heading, setHeading] = useState(() => readNotebook(scope).heading)
  const [status, setStatus] = useState('')
  return <form className="notebook-settings" onSubmit={event => {
    event.preventDefault()
    const value = heading.trim()
    if (saveNotebook(scope, { heading: value })) {
      setHeading(value)
      setStatus(nl ? 'Opgeslagen' : 'Saved')
    } else {
      setStatus(nl ? 'Opslaan is niet gelukt.' : 'Could not save.')
    }
  }}>
    <label>{nl ? 'Kopje voor koelkastlijst' : 'Fridge list heading'}
      <input maxLength={28} placeholder={nl ? 'In de koelkast' : 'In the fridge'} value={heading}
        onChange={event => { setHeading(event.target.value); setStatus('') }} />
    </label>
    <button type="submit">{nl ? 'Opslaan' : 'Save'}</button>
    <span role="status">{status}</span>
  </form>
}
