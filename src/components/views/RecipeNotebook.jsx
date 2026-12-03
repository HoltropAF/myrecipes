import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { dateKey, isPlannerWeek, mealOnDay, readAssignments, readDayNotes, startOfWeek, weekName } from '../../lib/mealAssignments'
import { MAX_FRIDGE_RECIPES, readNotebook, saveNotebook } from '../../lib/notebookPreferences'
import { recipeArt } from '../../lib/recipeArt'
import { shufflePick, suggestForNow } from '../../lib/suggest'
import { supabase } from '../../lib/supabase'

const illustrations = import.meta.glob('../../assets/notebook/*.png', { eager: true, import: 'default' })

export default function RecipeNotebook({ recipes, cookStats, scope, demoMealGroups, onSelectRecipe, onOpenPlanner, onCreateFridgeRecipe }) {
  const { t, lang } = useT()
  const nl = lang === 'nl'
  const [linkedIds, setLinkedIds] = useState(() => readNotebook(scope).recipeIds)
  const [foodItems, setFoodItems] = useState(() => readNotebook(scope).foodItems)
  const [fridgeMode, setFridgeMode] = useState('')
  const [dinnerOpen, setDinnerOpen] = useState(false)
  const [plannedGroup, setPlannedGroup] = useState(null)
  const now = new Date()
  const today = dateKey(now)
  const week = weekName(startOfWeek(now))

  useEffect(() => {
    if (demoMealGroups) return undefined
    let cancelled = false
    async function loadPlan() {
      const { data } = await supabase.from('meal_groups').select('name, notes')
        .eq('user_id', scope).eq('name', week).order('created_at', { ascending: false })
      if (!cancelled) setPlannedGroup((data || []).find(isPlannerWeek) || null)
    }
    loadPlan()
    return () => { cancelled = true }
  }, [scope, week, demoMealGroups])

  const group = demoMealGroups?.find(item => item.name === week && isPlannerWeek(item)) || plannedGroup
  const planNote = readDayNotes(group?.notes)[today]
  const assignments = group?.name === week ? readAssignments(group.notes) : {}
  const planned = Object.keys(assignments)
    .map(id => ({ recipe: recipes.find(recipe => recipe.id === id), meal: mealOnDay(assignments, id, today) }))
    .filter(item => item.recipe && item.meal)
  const tonight = (planned.find(item => !item.meal.leftover) || planned[0])?.recipe
  const fridge = linkedIds.map(id => recipes.find(recipe => recipe.id === id)).filter(Boolean)
  const entries = [...fridge, ...foodItems].slice(0, MAX_FRIDGE_RECIPES)
  const heading = readNotebook(scope).heading || (nl ? 'In de koelkast' : 'In the fridge')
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
      <button className="notebook-tonight" type="button" onClick={() => { if (tonight) onSelectRecipe(tonight); else if (planNote) onOpenPlanner(); else setDinnerOpen(true) }}>
        <span>{tonight?.title || planNote || (nl ? 'Kies iets om te koken' : 'Pick something to cook')}</span><span aria-hidden="true">›</span>
      </button>
      <h3 className="notebook-label notebook-fridge-heading">{heading}</h3>
      {entries.length ? <ol className="notebook-fridge" role="list">
        {entries.map((recipe, index) => <li key={recipe.id}>
          {index < fridge.length ? <button type="button" onClick={() => onSelectRecipe(recipe)}>
            <span aria-hidden="true">{index + 1}.</span><span>{recipe.title}</span><span aria-hidden="true">›</span>
          </button> : <div className="notebook-food-row"><span aria-hidden="true">{index + 1}.</span><span>{recipe.title}</span></div>}
        </li>)}
      </ol> : <p className="notebook-fridge notebook-empty">{nl ? 'Nog niets gekoppeld' : 'Nothing linked yet'}</p>}
      <div className="notebook-links">
        <button type="button" onClick={() => setFridgeMode('choose')}>{nl ? '+ Recept toevoegen' : '+ Add recipe'}</button>
      </div>
    </div>
    <div className="notebook-art" aria-hidden="true"><img src={art} alt="" /></div>
    {dinnerOpen && <DinnerPicker recipes={recipes} cookStats={cookStats} onChoose={onOpenPlanner} onClose={() => setDinnerOpen(false)} nl={nl} />}
    {fridgeMode === 'choose' && <FridgeAddMenu full={entries.length >= MAX_FRIDGE_RECIPES} onChoose={setFridgeMode}
      onCreateRecipe={onCreateFridgeRecipe} onClose={() => setFridgeMode('')} nl={nl} />}
    {fridgeMode === 'link' && <FridgePicker recipes={recipes} selected={fridge.map(recipe => recipe.id)}
      foods={foodItems} onSave={saveFridge} onClose={() => setFridgeMode('')} nl={nl} />}
    {fridgeMode === 'food' && <FridgeFoodForm onSave={title => saveFridge(fridge.map(recipe => recipe.id),
      [...foodItems, { id: crypto.randomUUID(), title }])} onClose={() => setFridgeMode('')} nl={nl} />}
  </>
}

function DinnerPicker({ recipes, cookStats, onChoose, onClose, nl }) {
  const dialog = useRef(null)
  const [pick, setPick] = useState(null)
  const [tried, setTried] = useState(false)
  useEffect(() => { dialog.current.showModal() }, [])

  function choose(mode) {
    let candidate
    if (mode === 'quick') {
      candidate = suggestForNow(recipes.filter(recipe => recipe.total_minutes > 0 && recipe.total_minutes <= 30), cookStats)?.recipe
    } else if (mode === 'comfort') {
      const favorites = recipes.filter(recipe => (cookStats[recipe.id]?.up || 0) > (cookStats[recipe.id]?.down || 0))
      candidate = suggestForNow(favorites.length ? favorites : recipes, cookStats)?.recipe
    } else {
      candidate = shufflePick(recipes, { exclude: pick?.id }).recipe
    }
    setPick(candidate || null)
    setTried(true)
  }

  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog" aria-labelledby="dinner-picker-title">
    <h2 id="dinner-picker-title">{nl ? 'Waar heb je zin in?' : 'What feels good today?'}</h2>
    <div className="notebook-dinner-choices">
      <button type="button" onClick={() => choose('quick')}>{nl ? 'Snel' : 'Quick'}</button>
      <button type="button" onClick={() => choose('comfort')}>Comfort</button>
      <button type="button" onClick={() => choose('surprise')}>{nl ? 'Verras me' : 'Surprise me'}</button>
    </div>
    <p role="status">{pick?.title || (tried && (nl ? 'Geen passend recept gevonden.' : 'No matching recipe found.'))}</p>
    <div className="notebook-dialog-actions">
      <button type="button" onClick={() => dialog.current.close()}>{nl ? 'Sluiten' : 'Close'}</button>
      {pick && <button type="button" onClick={() => onChoose(pick)}>{nl ? 'Plan voor vanavond' : 'Plan for tonight'}</button>}
    </div>
  </dialog>
}

function FridgePicker({ recipes, selected, foods, onSave, onClose, nl }) {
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
      <h2 id="fridge-picker-title">{nl ? 'Recepten koppelen' : 'Link recipes'}</h2>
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
  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog" aria-labelledby="fridge-add-title">
    <h2 id="fridge-add-title">{nl ? 'Recept toevoegen' : 'Add recipe'}</h2>
    {full && <p>{nl ? 'Haal eerst iets uit de lijst. Er passen maximaal zes items in.' : 'Remove an item first. The list has room for six.'}</p>}
    <div className="notebook-dinner-choices">
      <button type="button" onClick={() => onChoose('link')}>{nl ? 'Bestaand recept koppelen' : 'Link an existing recipe'}</button>
      {onCreateRecipe && <button type="button" disabled={full} onClick={onCreateRecipe}>{nl ? 'Nieuw recept maken' : 'Create a new recipe'}</button>}
      <button type="button" disabled={full} onClick={() => onChoose('food')}>{nl ? 'Los item toevoegen' : 'Add a food item'}</button>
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