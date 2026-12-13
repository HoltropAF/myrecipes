// The Home tab: "what am I making tonight", "what can I make?", shortcuts and the feedback form
// (saved to app_feedback).

import { useState } from 'react'
import { createPortal } from 'react-dom'
import DecideCard from '../DecideCard'
import RecipeNotebook from './RecipeNotebook'
import WhatCanIMake from '../WhatCanIMake'
import { useT } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'
import { useBackLayer } from '../../lib/useBackLayer'
import { readNotebook, saveNotebook } from '../../lib/notebookPreferences'
import './home-view.css'

export default function HomeView({ recipes, cookStats, onSelectRecipe, onAddRecipe, onCreateFridgeRecipe, onImportRecipe, onLogCook, onOpenStats, onOpenPlanner, isGuest, scope, demoMealGroups }) {
  const { t, lang } = useT()
  const [ingredientText, setIngredientText] = useState(() => readNotebook(scope).ingredients)
  function updateIngredients(text) {
    setIngredientText(text)
    return saveNotebook(scope, { ingredients: text })
  }
  const [reportOpen, setReportOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [fridgeOpen, setFridgeOpen] = useState(false)
  useBackLayer(toolsOpen, () => setToolsOpen(false), 'kitchen-tools')
  function fromTools(action) {
    setToolsOpen(false)
    setTimeout(action, 0)
  }
  useBackLayer(reportOpen, () => setReportOpen(false), 'feedback')
  useBackLayer(fridgeOpen, () => setFridgeOpen(false), 'fridge')
  return (
    <div className="recipe-home">
      <div className="recipe-home__landscape" aria-hidden="true"><i /><i /><i /></div>
      <section className="recipe-home__index recipe-home__notebook" aria-labelledby="recipe-index-title">
        <RecipeNotebook key={scope} recipes={recipes} scope={scope} demoMealGroups={demoMealGroups}
          onSelectRecipe={onSelectRecipe} onOpenPlanner={onOpenPlanner} onCreateFridgeRecipe={onCreateFridgeRecipe} />
      </section>
      <button className="notebook-tools-trigger" type="button" onClick={() => setToolsOpen(true)} aria-label={lang === 'nl' ? 'Keukenopties' : 'Kitchen tools'}>⋯</button>
      {toolsOpen && createPortal(
        <div className="feedback-sheet" onMouseDown={event => event.target === event.currentTarget && setToolsOpen(false)}>
          <div className="feedback-sheet__panel home-tools" role="dialog" aria-modal="true" aria-labelledby="home-tools-title">
            <button type="button" className="feedback-sheet__close" onClick={() => setToolsOpen(false)} aria-label={lang === 'nl' ? 'Sluiten' : 'Close'} autoFocus>×</button>
            <h3 id="home-tools-title">{lang === 'nl' ? 'Keukenopties' : 'Kitchen tools'}</h3>
            <HomeRow icon={<DinnerBellIcon />} label={lang === 'nl' ? 'Maaltijdplanner' : 'Meal planner'} onClick={() => fromTools(onOpenPlanner)} />
            <DecideCard recipes={recipes} cookStats={cookStats} onSelect={recipe => fromTools(() => onSelectRecipe(recipe))} homeCompact isGuest={isGuest} />
            {!isGuest && <>
              <HomeRow icon={<RecipeAddIcon />} label={t('fab.addRecipe')} onClick={() => fromTools(onAddRecipe)} />
              <HomeRow icon={<ImportIcon />} label={lang === 'nl' ? 'Recept importeren' : 'Import recipe'} onClick={() => fromTools(onImportRecipe)} />
              <HomeRow icon={<LogIcon />} label={t('fab.logCook')} onClick={() => fromTools(onLogCook)} />
            </>}
            <HomeRow icon={<FridgeIcon />} label={t('whatCanIMake.homeLabel', 'What can I make?')} onClick={() => fromTools(() => setFridgeOpen(true))} />
            <HomeRow icon={<StatsIcon />} label={t('home.stats', 'Kitchen stats')} onClick={() => fromTools(onOpenStats)} />
            {!isGuest && <HomeRow icon={<ReportIcon />} label={lang === 'nl' ? 'Meld iets' : 'Report something'} onClick={() => fromTools(() => setReportOpen(true))} />}
          </div>
        </div>, document.body
      )}
      {reportOpen && createPortal(<FeedbackSheet onClose={() => setReportOpen(false)} />, document.body)}
      {fridgeOpen && createPortal(
        <div className="feedback-sheet" role="presentation" onMouseDown={event => event.target === event.currentTarget && setFridgeOpen(false)}>
          <div className="feedback-sheet__panel cookbook-sheet" role="dialog" aria-modal="true" aria-label={lang === "nl" ? "Koelkastlijst" : "Fridge list"} style={{ maxHeight: '82dvh', overflowY: 'auto' }}>
            <button className="feedback-sheet__close" type="button" onClick={() => setFridgeOpen(false)} aria-label="Close">×</button>
            <div style={{ height: 22 }} />
            <WhatCanIMake
              recipes={recipes}
              ingredients={ingredientText}
              onIngredientsChange={updateIngredients}
              defaultOpen
              onSelect={recipe => {
                setFridgeOpen(false)
                // Same history race as DecideCard: let the sheet's deferred
                // history.back() run before the recipe pushes its own entry.
                setTimeout(() => onSelectRecipe(recipe), 0)
              }}
            />
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

function HomeRow({ icon, label, onClick }) {
  return <button type="button" className="recipe-home__row" onClick={onClick}>
    <span className="recipe-home__row-icon">{icon}</span>
    <span>{label}</span>
    <span className="recipe-home__arrow" aria-hidden="true">›</span>
  </button>
}

function FeedbackSheet({ onClose }) {
  const [kind, setKind] = useState('bug')
  const [message, setMessage] = useState('')
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    if (!message.trim() || state === 'saving') return
    setState('saving')
    setError('')
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      setError('Please sign in again before saving this report.')
      setState('idle')
      return
    }
    const { error: insertError } = await supabase.from('app_feedback').insert({
      user_id: user.id,
      kind,
      message: message.trim(),
      page: 'home',
      app_version: __APP_VERSION__,
      context: {
        path: window.location.pathname,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        standalone: window.matchMedia('(display-mode: standalone)').matches,
        online: navigator.onLine,
      },
    })
    if (insertError) {
      setError('Could not save this yet. Please try again.')
      setState('idle')
      return
    }
    setState('saved')
  }

  return <div className="feedback-sheet" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <form className="feedback-sheet__panel" onSubmit={save} aria-labelledby="feedback-title">
      <button className="feedback-sheet__close" type="button" onClick={onClose} aria-label="Close">×</button>
      <h3 id="feedback-title">Report something</h3>
      <p>Leave it here so we can come back to it later.</p>
      <div className="feedback-sheet__types" aria-label="Report type">
        {[['bug', 'Bug'], ['looks_wrong', 'Looks wrong'], ['idea', 'Idea']].map(([value, label]) => <button key={value} type="button" className={kind === value ? 'is-active' : ''} onClick={() => setKind(value)}>{label}</button>)}
      </div>
      <label htmlFor="feedback-message">What happened, or what would you like?</label>
      <textarea id="feedback-message" value={message} onChange={event => setMessage(event.target.value)} maxLength="4000" placeholder="Write a short note…" required />
      <small>Page: Home · screen and app details are included</small>
      {error && <div className="feedback-sheet__error" role="alert">{error}</div>}
      {state === 'saved' ? <div className="feedback-sheet__saved" role="status">Saved — we can look at it later.</div> : <button className="feedback-sheet__save" type="submit" disabled={!message.trim() || state === 'saving'}>{state === 'saving' ? 'Saving…' : 'Save report'}</button>}
    </form>
  </div>
}

export function DinnerBellIcon({ size = 24 }) { return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 22h20M9 21c.4-6 3-9.5 7-10 4 .5 6.6 4 7 10M14 8h4M16 8V5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/><path d="M4.5 24.5h23" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg> }
function RecipeAddIcon() { return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 3h10a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8"/><path d="M9 9h6M12 6v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg> }
function ImportIcon() { return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg> }
function LogIcon() { return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg> }
function FridgeIcon() { return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM6 10h12M9 6v2M9 13v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg> }
function StatsIcon() { return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg> }
function ReportIcon() { return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4h14v12H9l-4 4V4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M12 7v4m0 2.5v.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg> }
