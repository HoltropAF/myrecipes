import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { dateKey, isPlannerWeek, mealOnDay, readAssignments, readDayNotes, startOfWeek, weekName } from '../../lib/mealAssignments'
import { MAX_ALMOST_READY_RECIPES, MAX_FRIDGE_RECIPES, readNotebook, saveNotebook } from '../../lib/notebookPreferences'
import { recipeArt } from '../../lib/recipeArt'
import { supabase } from '../../lib/supabase'

const recentPlans = new Map()
const illustrations = import.meta.glob('../../assets/notebook/*.png', { eager: true, import: 'default' })

export default function RecipeNotebook({ recipes, scope, demoMealGroups, onSelectRecipe, onOpenPlanner, onCreateFridgeRecipe }) {
  const { t, lang } = useT()
  const nl = lang === 'nl'
  const [linkedIds, setLinkedIds] = useState(() => readNotebook(scope).recipeIds)
  const [foodItems, setFoodItems] = useState(() => readNotebook(scope).foodItems)
  const [fridgeMode, setFridgeMode] = useState('')
  const [almostReadyEntries, setAlmostReadyEntries] = useState(() => readNotebook(scope).almostReady)
  const [dinnerOpen, setDinnerOpen] = useState(false)
  const now = new Date()
  const today = dateKey(now)
  const week = weekName(startOfWeek(now))
  const planKey = scope + ":" + week
  const [planResult, setPlanResult] = useState(() => {
    const cached = recentPlans.get(planKey)
    const notes = cached?.group?.notes
    const assignments = readAssignments(notes)
    const hasPlan = readDayNotes(notes)[today] || recipes.some(recipe => mealOnDay(assignments, recipe.id, today))
    return hasPlan ? cached : undefined
  })

  useEffect(() => {
    if (demoMealGroups) return undefined
    let cancelled = false
    async function loadPlan() {
      const { data, error } = await supabase.from('meal_groups').select('name, notes')
        .eq('user_id', scope).eq('name', week).order('created_at', { ascending: false })
      if (cancelled) return
      const result = error ? { key: planKey, error: true } : { key: planKey, group: (data || []).find(isPlannerWeek) }
      if (!error) recentPlans.set(planKey, result)
      setPlanResult(result)
    }
    loadPlan()
    return () => { cancelled = true }
  }, [scope, week, planKey, demoMealGroups])

  const currentPlan = planResult?.key === planKey ? planResult : undefined
  const planLoading = !demoMealGroups && !currentPlan
  const group = demoMealGroups ? demoMealGroups.find(item => item.name === week && isPlannerWeek(item)) : currentPlan?.group
  const planNote = readDayNotes(group?.notes)[today]
  const assignments = group?.name === week ? readAssignments(group.notes) : {}
  const planned = Object.keys(assignments)
    .map(id => ({ recipe: recipes.find(recipe => recipe.id === id), meal: mealOnDay(assignments, id, today) }))
    .filter(item => item.recipe && item.meal)
  const tonight = (planned.find(item => !item.meal.leftover) || planned[0])?.recipe
  const fridge = linkedIds.map(id => recipes.find(recipe => recipe.id === id)).filter(Boolean)
  const entries = [...fridge, ...foodItems].slice(0, MAX_FRIDGE_RECIPES)
  const almostReady = almostReadyEntries
    .map(({ recipeId, missing }) => ({ recipe: recipes.find(recipe => recipe.id === recipeId), missing }))
    .filter(item => item.recipe)
  const notebook = readNotebook(scope)
  const heading = notebook.heading || (nl ? 'In de koelkast' : 'In the fridge')
  const almostReadyHeading = notebook.almostReadyHeading || (nl ? 'Bijna klaar' : 'Almost ready')
  const art = illustrations['../../assets/notebook/' + recipeArt(tonight) + '.png']

  function saveFridge(ids, foods) {
    if (ids.length + foods.length > MAX_FRIDGE_RECIPES) return false
    if (!saveNotebook(scope, { recipeIds: ids, foodItems: foods })) return false
    setLinkedIds(ids)
    setFoodItems(foods)
    setFridgeMode('')
    return true
  }

  return <>
    <h1 className="notebook-title" id="recipe-index-title"><span>{t('home.indexTitle', 'Recipe index')}</span></h1>
    <div className="notebook-content">
      <h3 className="notebook-label">{nl ? 'Vanavond' : 'Tonight'}</h3>
      <button className="notebook-tonight" type="button" disabled={planLoading} aria-busy={planLoading} onClick={() => { if (tonight) onSelectRecipe(tonight); else if (planNote || currentPlan?.error) onOpenPlanner(); else setDinnerOpen(true) }}>
        <span>{tonight?.title || planNote || (planLoading ? '' : currentPlan?.error ? (nl ? 'Open maaltijdplanner' : 'Open meal planner') : (nl ? 'Kies iets om te koken' : 'Pick something to cook'))}</span>{!planLoading && <span aria-hidden="true">›</span>}
      </button>
      <div className="notebook-section-heading notebook-fridge-heading">
        <h3 className="notebook-label">{heading} <span className="notebook-fridge-count">({entries.length})</span></h3>
        {entries.length > 0 && <NotebookEditButton label={nl ? 'Lijst bewerken' : 'Edit list'} onClick={() => setFridgeMode('edit')} />}
      </div>
      {entries.length ? <ol className="notebook-fridge" role="list">
        {entries.slice(0, 3).map((recipe, index) => <li key={recipe.id}>
          {index < fridge.length ? <button type="button" onClick={() => onSelectRecipe(recipe)}>
            <span aria-hidden="true">{index + 1}.</span><span>{recipe.title}</span><span aria-hidden="true">›</span>
          </button> : <div className="notebook-food-row"><span aria-hidden="true">{index + 1}.</span><span>{recipe.title}</span></div>}
        </li>)}
        {entries.length > 3 && <li><button type="button" onClick={() => setFridgeMode('full')}>
          <span aria-hidden="true">4.</span><span>{nl ? 'Open volledige lijst' : 'Open full list'}</span><span aria-hidden="true">›</span>
        </button></li>}
      </ol> : <p className="notebook-fridge notebook-empty">{nl ? 'Nog niets gekoppeld' : 'Nothing linked yet'}</p>}
      <div className="notebook-links">
        <button type="button" onClick={() => setFridgeMode('choose')}>{nl ? '+ Recept toevoegen' : '+ Add recipe'}</button>
      </div>
      <div className="notebook-section-heading notebook-almost-heading">
        <h3 className="notebook-label">{almostReadyHeading}</h3>
        <NotebookEditButton label={nl ? 'Bijna klaar bewerken' : 'Edit almost ready'} onClick={() => setFridgeMode('almost')} />
      </div>
      {almostReady.length ? <ul className="notebook-almost">
        {almostReady.map(({ recipe, missing }) => <li key={recipe.id}>
          <button type="button" onClick={() => onSelectRecipe(recipe)}>
            <span>{recipe.title}</span><small title={missing.join(', ')}>+ {missing.join(', ')}</small><span aria-hidden="true">›</span>
          </button>
        </li>)}
      </ul> : <p className="notebook-fridge notebook-empty">{nl ? 'Nog geen recepten ingevuld.' : 'No recipes added yet.'}</p>}
      <div className="notebook-footer">
        <div className="notebook-art" aria-hidden="true"><img src={art} alt="" /></div>
      </div>
    </div>
    {fridgeMode === 'almost' && <AlmostReadyEditor recipes={recipes} entries={almostReady}
      onSave={items => {
        if (!saveNotebook(scope, { almostReady: items })) return false
        setAlmostReadyEntries(items)
        setFridgeMode('')
        return true
      }} onClose={() => setFridgeMode('')} nl={nl} />}
    {fridgeMode === 'full' && <DinnerPicker entries={entries} recipeCount={fridge.length} title={heading}
      onChoose={onSelectRecipe} onClose={() => setFridgeMode('')} readonly nl={nl} />}
    {dinnerOpen && <DinnerPicker entries={entries} recipeCount={fridge.length} almostReady={almostReady.filter(({ recipe }) => !linkedIds.includes(recipe.id))} onChoose={onOpenPlanner} onAdd={() => { setDinnerOpen(false); setFridgeMode('choose') }} onClose={() => setDinnerOpen(false)} nl={nl} />}
    {fridgeMode === 'choose' && <FridgeAddMenu full={entries.length >= MAX_FRIDGE_RECIPES} onChoose={setFridgeMode}
      onCreateRecipe={onCreateFridgeRecipe} onClose={() => setFridgeMode('')} nl={nl} />}
    {(fridgeMode === 'link' || fridgeMode === 'edit') && <FridgePicker editing={fridgeMode === 'edit'} recipes={fridgeMode === 'edit' ? fridge : recipes} selected={fridge.map(recipe => recipe.id)}
      foods={foodItems} onSave={saveFridge} onClose={() => setFridgeMode('')} nl={nl} />}
    {fridgeMode === 'food' && <FridgeFoodForm onSave={title => saveFridge(fridge.map(recipe => recipe.id),
      [...foodItems, { id: crypto.randomUUID(), title }])} onClose={() => setFridgeMode('')} nl={nl} />}
  </>
}

function NotebookEditButton({ label, onClick }) {
  return <button className="notebook-edit" type="button" onClick={onClick} aria-label={label} title={label}>
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.1"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 10.1-.7 3.6 3.6-.7 7-7a1.5 1.5 0 0 0 0-2.1l-.8-.8a1.5 1.5 0 0 0-2.1 0zM9 4.1 11.9 7" />
    </svg>
  </button>
}

function DinnerPicker({ entries, recipeCount, onChoose, onAdd, onClose, nl, title, readonly = false, almostReady = [] }) {
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])

  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog" aria-labelledby="dinner-picker-title">
    <h2 id="dinner-picker-title">{title || (nl ? 'Wat eet je vanavond?' : 'What are you having tonight?')}</h2>
    {entries.length ? <ul className="notebook-dinner-list">
      {entries.map((item, index) => <li key={item.id}>
        {readonly && index >= recipeCount ? <p>{item.title}</p> : <button type="button" onClick={() => onChoose(index < recipeCount ? item : { foodTitle: item.title })}>
          <span>{item.title}</span><span aria-hidden="true">›</span>
        </button>}
      </li>)}
    </ul> : <p>{nl ? 'Er staat nog niets op je koelkastlijst.' : 'Your fridge list is empty.'}</p>}
    {almostReady.length > 0 && <>
      <h3>{nl ? 'Bijna klaar' : 'Almost ready'}</h3>
      <ul className="notebook-dinner-list">
        {almostReady.map(({ recipe, missing }) => <li key={recipe.id}>
          <button type="button" onClick={() => onChoose(recipe)}>
            <span>{recipe.title} <small>+ {missing.join(', ')}</small></span><span aria-hidden="true">›</span>
          </button>
        </li>)}
      </ul>
    </>}
    <div className="notebook-dialog-actions">
      <button type="button" onClick={onClose}>{nl ? 'Sluiten' : 'Close'}</button>
      {!entries.length && <button type="button" onClick={onAdd}>{nl ? 'Recept toevoegen' : 'Add recipe'}</button>}
    </div>
  </dialog>
}

function FridgePicker({ recipes, selected, foods, onSave, onClose, nl, editing }) {
  const dialog = useRef(null)
  const [ids, setIds] = useState(selected)
  const [keptFoods, setKeptFoods] = useState(foods)
  const count = ids.length + keptFoods.length
  const [query, setQuery] = useState('')
  const [saveError, setSaveError] = useState(false)
  useEffect(() => { dialog.current.showModal() }, [])

  const visibleRecipes = recipes.filter(recipe => recipe.title.toLowerCase().includes(query.trim().toLowerCase()))
  function toggle(id) {
    setIds(current => {
      if (current.includes(id)) return current.filter(value => value !== id)
      return current.length + keptFoods.length < MAX_FRIDGE_RECIPES ? [...current, id] : current
    })
  }

  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog" aria-labelledby="fridge-picker-title">
    <form onSubmit={event => { event.preventDefault(); setSaveError(!onSave(ids, keptFoods)) }}>
      <h2 id="fridge-picker-title">{editing ? (nl ? 'Lijst bewerken' : 'Edit list') : (nl ? 'Recepten koppelen' : 'Link recipes')}</h2>
      {editing && <p>{nl ? 'Vink uit wat weg mag.' : 'Uncheck anything you want to remove.'}</p>}
      <p role="status">{count} / {MAX_FRIDGE_RECIPES}</p>
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label={nl ? 'Zoek recepten' : 'Search recipes'} placeholder={nl ? 'Zoek recepten' : 'Search recipes'} />
      <div className="notebook-picker-list">
        {foods.map(food => {
          const chosen = keptFoods.some(item => item.id === food.id)
          return <label key={food.id}><input type="checkbox" checked={chosen} disabled={!chosen && count >= MAX_FRIDGE_RECIPES}
            onChange={() => setKeptFoods(current => chosen ? current.filter(item => item.id !== food.id) : [...current, food])} />{food.title}</label>
        })}
        {visibleRecipes.map(recipe => {
          const chosen = ids.includes(recipe.id)
          return <label key={recipe.id}><input type="checkbox" checked={chosen} disabled={!chosen && count >= MAX_FRIDGE_RECIPES} onChange={() => toggle(recipe.id)} />{recipe.title}</label>
        })}
      </div>
      {saveError && <p role="alert">{nl ? 'Opslaan is niet gelukt.' : 'The list could not be saved.'}</p>}
      <div className="notebook-dialog-actions">
        <button type="button" onClick={() => dialog.current.close()}>{nl ? 'Annuleren' : 'Cancel'}</button>
        <button type="submit">{nl ? 'Opslaan' : 'Save list'}</button>
      </div>
    </form>
  </dialog>
}

function FridgeAddMenu({ full, onChoose, onCreateRecipe, onClose, nl }) {
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])
  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog notebook-action-sheet" aria-labelledby="fridge-add-title">
    <h2 id="fridge-add-title">{nl ? 'Recept toevoegen' : 'Add recipe'}</h2>
    {full && <p>{nl ? 'Haal eerst iets uit de lijst. Er passen maximaal zes items in.' : 'Remove an item first. The list has room for six.'}</p>}
    <div className="notebook-action-menu">
      <button type="button" onClick={() => onChoose('link')}><span>{nl ? 'Bestaand recept koppelen' : 'Link an existing recipe'}</span><span aria-hidden="true">›</span></button>
      {onCreateRecipe && <button type="button" disabled={full} onClick={onCreateRecipe}><span>{nl ? 'Nieuw recept maken' : 'Create a new recipe'}</span><span aria-hidden="true">›</span></button>}
      <button type="button" disabled={full} onClick={() => onChoose('food')}><span>{nl ? 'Los item toevoegen' : 'Add a food item'}</span><span aria-hidden="true">›</span></button>
    </div>
    <div className="notebook-dialog-actions"><button type="button" onClick={onClose}>{nl ? 'Sluiten' : 'Close'}</button></div>
  </dialog>
}

function FridgeFoodForm({ onSave, onClose, nl }) {
  const dialog = useRef(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => { dialog.current.showModal() }, [])
  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog" aria-labelledby="fridge-food-title">
    <form onSubmit={event => {
      event.preventDefault()
      if (title.trim()) setError(!onSave(title.trim()))
    }}>
      <h2 id="fridge-food-title">{nl ? 'Los item toevoegen' : 'Add a food item'}</h2>
      <label>{nl ? 'Wat heb je in huis?' : 'What do you have?'}
        <input type="text" maxLength={120} required value={title} onChange={event => setTitle(event.target.value)}
          placeholder={nl ? 'Bijvoorbeeld noedels' : 'For example, noodles'} />
      </label>
      {error && <p role="alert">{nl ? 'Opslaan is niet gelukt.' : 'The item could not be saved.'}</p>}
      <div className="notebook-dialog-actions">
        <button type="button" onClick={onClose}>{nl ? 'Annuleren' : 'Cancel'}</button>
        <button type="submit" disabled={!title.trim()}>{nl ? 'Toevoegen' : 'Add'}</button>
      </div>
    </form>
  </dialog>
}
function AlmostReadyEditor({ recipes, entries, onSave, onClose, nl }) {
  const dialog = useRef(null)
  const [slots, setSlots] = useState(() => Array.from({ length: MAX_ALMOST_READY_RECIPES }, (_, index) => ({
    recipeId: entries[index]?.recipe.id || '',
    first: entries[index]?.missing[0] || '',
    second: entries[index]?.missing[1] || '',
  })))
  const [error, setError] = useState('')
  useEffect(() => { dialog.current.showModal() }, [])

  function patch(index, changes) {
    setSlots(current => current.map((slot, position) => position === index ? { ...slot, ...changes } : slot))
    setError('')
  }

  function save(event) {
    event.preventDefault()
    const items = slots.filter(slot => slot.recipeId).map(slot => ({
      recipeId: slot.recipeId,
      missing: [slot.first.trim(), slot.second.trim()].filter(Boolean),
    }))
    if (items.some(item => !item.missing.length)) {
      setError(nl ? 'Vul minstens één ontbrekend ingrediënt in.' : 'Enter at least one missing ingredient for each recipe.')
      return
    }
    if (!onSave(items)) setError(nl ? 'Opslaan is niet gelukt.' : 'Could not save your recipes.')
  }

  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog notebook-action-sheet" aria-labelledby="almost-ready-title">
    <form onSubmit={save}>
      <h2 id="almost-ready-title">{nl ? 'Bijna klaar bewerken' : 'Edit almost ready'}</h2>
      <p>{nl ? 'Kies maximaal twee recepten en vul per recept in wat je nog mist.' : 'Choose up to two recipes and enter what you still need for each one.'}</p>
      {slots.map((slot, index) => <fieldset key={index} className="notebook-almost-slot">
        <legend>{nl ? 'Recept' : 'Recipe'} {index + 1}</legend>
        <select aria-label={(nl ? 'Recept ' : 'Recipe ') + (index + 1)} value={slot.recipeId}
          onChange={event => patch(index, { recipeId: event.target.value, first: '', second: '' })}>
          <option value="">{nl ? 'Kies een recept' : 'Choose a recipe'}</option>
          {recipes.filter(recipe => !slots.some((other, position) => position !== index && other.recipeId === recipe.id))
            .map(recipe => <option value={recipe.id} key={recipe.id}>{recipe.title}</option>)}
        </select>
        {slot.recipeId && <>
          <label>{nl ? 'Ontbrekend ingrediënt' : 'Missing ingredient'}
            <input type="text" maxLength={70} value={slot.first} onChange={event => patch(index, { first: event.target.value })} />
          </label>
          <label>{nl ? 'Tweede ingrediënt (optioneel)' : 'Second ingredient (optional)'}
            <input type="text" maxLength={70} value={slot.second} onChange={event => patch(index, { second: event.target.value })} />
          </label>
          <button type="button" onClick={() => patch(index, { recipeId: '', first: '', second: '' })}>{nl ? 'Verwijderen' : 'Remove'}</button>
        </>}
      </fieldset>)}
      {error && <p role="alert">{error}</p>}
      <div className="notebook-dialog-actions">
        <button type="button" onClick={onClose}>{nl ? 'Annuleren' : 'Cancel'}</button>
        <button className="notebook-action-primary" type="submit">{nl ? 'Opslaan' : 'Save list'}</button>
      </div>
    </form>
  </dialog>
}
