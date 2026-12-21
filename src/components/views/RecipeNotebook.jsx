import SeasonLine from '../SeasonLine'
import { playEgg } from '../../lib/eggs'
import { peekOnItsOwn } from '../../lib/eggRules'
import { createTapCounter } from '../../lib/secrets'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { dateKey, isPlannerWeek, mealOnDay, readAssignments, readDayNotes, startOfWeek, weekName } from '../../lib/mealAssignments'
import { MAX_ALMOST_READY_RECIPES, MAX_FRIDGE_RECIPES, readNotebook, saveNotebook } from '../../lib/notebookPreferences'
import { readFigure, saveFigure, nextFigure, shownFigure } from '../../lib/tonightFigure'
import { supabase } from '../../lib/supabase'
import { matchRecipes } from '../../lib/recipeMatch'

const recentPlans = new Map()
const illustrations = import.meta.glob('../../assets/notebook/*.png', { eager: true, import: 'default' })

export default function RecipeNotebook({ recipes, scope, cookStats = {}, demoMealGroups, onSelectRecipe, onOpenPlanner, onCreateFridgeRecipe }) {
  const { t } = useT()
  const [linkedIds, setLinkedIds] = useState(() => readNotebook(scope).recipeIds)
  const [foodItems, setFoodItems] = useState(() => readNotebook(scope).foodItems)
  const [fridgeMode, setFridgeMode] = useState('')
  const [almostReadyEntries, setAlmostReadyEntries] = useState(() => readNotebook(scope).almostReady)
  const [dinnerOpen, setDinnerOpen] = useState(false)
  const now = new Date()
  const today = dateKey(now)
  // Three taps on the title and the gyoza peeks up; now and then it does so by itself.
  const [titleTaps] = useState(() => createTapCounter(3, 1500))
  useEffect(() => {
    const later = setTimeout(() => { if (peekOnItsOwn(dateKey(new Date()), Math.random())) playEgg('peek') }, 6000)
    return () => clearTimeout(later)
  }, [])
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
  const heading = notebook.heading || (t('inline.in_the_fridge'))
  const almostReadyHeading = notebook.almostReadyHeading || (t('inline.almost_ready'))
  // The figure on the page: onigiri until you tap it; your pick stays until tonight's
  // dish is cooked (ticked off) or a different dish is planned.
  const tonightKey = tonight?.id || planNote || ''
  const cookedToday = Boolean(tonight && cookStats[tonight.id]?.lastCooked === today)
  const [figure, setFigure] = useState(() => readFigure(scope))
  const picture = shownFigure(figure, tonightKey, cookedToday, planLoading)
  const art = illustrations['../../assets/notebook/' + picture + '.png']
  const switchFigure = () => {
    if (planLoading) return
    const next = { art: nextFigure(picture), item: tonightKey, cooked: cookedToday }
    setFigure(next)
    saveFigure(scope, next)
  }

  function saveFridge(ids, foods) {
    if (ids.length + foods.length > MAX_FRIDGE_RECIPES) return false
    if (!saveNotebook(scope, { recipeIds: ids, foodItems: foods })) return false
    setLinkedIds(ids)
    setFoodItems(foods)
    setFridgeMode('')
    return true
  }

  return <>
    <h1 className="notebook-title" id="recipe-index-title"><span onClick={() => { if (titleTaps(Date.now())) playEgg('peek') }}>{t('home.indexTitle', 'Recipe index')}</span></h1>
    <SeasonLine />
    <div className="notebook-content">
      <h3 className="notebook-label">{t('inline.tonight')}</h3>
      <button className="notebook-tonight" type="button" disabled={planLoading} aria-busy={planLoading} onClick={() => { if (tonight) onSelectRecipe(tonight); else if (planNote || currentPlan?.error) onOpenPlanner(); else setDinnerOpen(true) }}>
        <span>{tonight?.title || planNote || (planLoading ? '' : currentPlan?.error ? (t('inline.open_meal_planner')) : (t('inline.pick_something_to_cook')))}</span>{!planLoading && <span aria-hidden="true">›</span>}
      </button>
      <div className="notebook-section-heading notebook-fridge-heading">
        <h3 className="notebook-label">{heading} <span className="notebook-fridge-count">({entries.length})</span></h3>
        {entries.length > 0 && <NotebookEditButton label={t('inline.edit_list')} onClick={() => setFridgeMode('edit')} />}
      </div>
      {entries.length ? <ol className="notebook-fridge" role="list">
        {entries.slice(0, 3).map((recipe, index) => <li key={recipe.id}>
          {index < fridge.length ? <button type="button" onClick={() => onSelectRecipe(recipe)}>
            <span aria-hidden="true">{index + 1}.</span><span>{recipe.title}</span><span aria-hidden="true">›</span>
          </button> : <div className="notebook-food-row"><span aria-hidden="true">{index + 1}.</span><span>{recipe.title}</span></div>}
        </li>)}
        {entries.length > 3 && <li><button type="button" onClick={() => setFridgeMode('full')}>
          <span aria-hidden="true">4.</span><span>{t('inline.open_full_list')}</span><span aria-hidden="true">›</span>
        </button></li>}
      </ol> : <p className="notebook-fridge notebook-empty">{t('inline.nothing_linked_yet')}</p>}
      <div className="notebook-links">
        <button type="button" onClick={() => setFridgeMode('choose')}>{t('inline.add_recipe_2')}</button>
      </div>
      <div className="notebook-section-heading notebook-almost-heading">
        <h3 className="notebook-label">{almostReadyHeading}</h3>
        <NotebookEditButton label={t('inline.edit_almost_ready')} onClick={() => setFridgeMode('almost')} />
      </div>
      {almostReady.length ? <ul className="notebook-almost">
        {almostReady.map(({ recipe, missing }) => <li key={recipe.id}>
          <button type="button" onClick={() => onSelectRecipe(recipe)}>
            <span>{recipe.title}</span><small title={missing.join(', ')}>+ {missing.join(', ')}</small><span aria-hidden="true">›</span>
          </button>
        </li>)}
      </ul> : <p className="notebook-fridge notebook-empty">{t('inline.no_recipes_added_yet')}</p>}
      <div className="notebook-footer">
        <button type="button" className="notebook-art" onClick={switchFigure} aria-label={t('fun.home.figure')} title={t('fun.home.figure')}><img src={art} alt="" /></button>
      </div>
    </div>
    {fridgeMode === 'almost' && <AlmostReadyEditor recipes={recipes} entries={almostReady}
      onSave={items => {
        if (!saveNotebook(scope, { almostReady: items })) return false
        setAlmostReadyEntries(items)
        setFridgeMode('')
        return true
      }} onClose={() => setFridgeMode('')} />}
    {fridgeMode === 'full' && <DinnerPicker entries={entries} recipeCount={fridge.length} title={heading}
      onChoose={onSelectRecipe} onClose={() => setFridgeMode('')} readonly />}
    {dinnerOpen && <DinnerPicker entries={entries} recipeCount={fridge.length} almostReady={almostReady.filter(({ recipe }) => !linkedIds.includes(recipe.id))} onChoose={onOpenPlanner} onAdd={() => { setDinnerOpen(false); setFridgeMode('choose') }} onClose={() => setDinnerOpen(false)} />}
    {fridgeMode === 'choose' && <FridgeAddMenu full={entries.length >= MAX_FRIDGE_RECIPES} onChoose={setFridgeMode}
      onCreateRecipe={onCreateFridgeRecipe} onClose={() => setFridgeMode('')} />}
    {(fridgeMode === 'link' || fridgeMode === 'edit') && <FridgePicker editing={fridgeMode === 'edit'} recipes={fridgeMode === 'edit' ? fridge : recipes} selected={fridge.map(recipe => recipe.id)}
      foods={foodItems} allRecipes={recipes} onSave={saveFridge} onClose={() => setFridgeMode('')} />}
    {fridgeMode === 'food' && <FridgeFoodForm recipes={recipes} linkedIds={fridge.map(recipe => recipe.id)}
      onPick={recipe => saveFridge([...fridge.map(recipe => recipe.id), recipe.id], foodItems)} onSave={title => saveFridge(fridge.map(recipe => recipe.id),
      [...foodItems, { id: crypto.randomUUID(), title }])} onClose={() => setFridgeMode('')} />}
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

function DinnerPicker({ entries, recipeCount, onChoose, onAdd, onClose, title, readonly = false, almostReady = [] }) {
  const { t } = useT()
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])

  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog" aria-labelledby="dinner-picker-title">
    <h2 id="dinner-picker-title">{title || (t('inline.what_are_you_having_tonight'))}</h2>
    {entries.length ? <ul className="notebook-dinner-list">
      {entries.map((item, index) => <li key={item.id}>
        {readonly && index >= recipeCount ? <p>{item.title}</p> : <button type="button" onClick={() => onChoose(index < recipeCount ? item : { foodTitle: item.title })}>
          <span>{item.title}</span><span aria-hidden="true">›</span>
        </button>}
      </li>)}
    </ul> : <p>{t('inline.your_fridge_list_is_empty')}</p>}
    {almostReady.length > 0 && <>
      <h3>{t('inline.almost_ready')}</h3>
      <ul className="notebook-dinner-list">
        {almostReady.map(({ recipe, missing }) => <li key={recipe.id}>
          <button type="button" onClick={() => onChoose(recipe)}>
            <span>{recipe.title} <small>+ {missing.join(', ')}</small></span><span aria-hidden="true">›</span>
          </button>
        </li>)}
      </ul>
    </>}
    <div className="notebook-dialog-actions">
      <button type="button" onClick={onClose}>{t('inline.close')}</button>
      {!entries.length && <button type="button" onClick={onAdd}>{t('inline.add_recipe')}</button>}
    </div>
  </dialog>
}

function FridgeSuggestions({ matches, query, onPick }) {
  const { t } = useT()
  if (!matches.length) return null
  const typed = query.trim()
  return <div className="notebook-suggest" role="group" aria-label={t('inline.from_your_recipes')}>
    <small>{t('inline.from_your_recipes')}</small>
    {matches.map(recipe => <button type="button" key={recipe.id} onClick={() => onPick(recipe)}>
      <span>{recipe.title.toLowerCase().startsWith(typed.toLowerCase()) ? <><b>{recipe.title.slice(0, typed.length)}</b>{recipe.title.slice(typed.length)}</> : recipe.title}</span>
      <span aria-hidden="true">+</span>
    </button>)}
  </div>
}

function FridgePicker({ recipes, allRecipes = recipes, selected, foods, onSave, onClose, editing }) {
  const { t } = useT()
  const dialog = useRef(null)
  const [ids, setIds] = useState(selected)
  const [keptFoods, setKeptFoods] = useState(foods)
  const count = ids.length + keptFoods.length
  const [query, setQuery] = useState('')
  const [newItem, setNewItem] = useState('')
  const [added, setAdded] = useState([])
  // Recipes picked from the suggestions while editing: they join the list shown below.
  const [picked, setPicked] = useState([])
  const [saveError, setSaveError] = useState(false)
  useEffect(() => { dialog.current.showModal() }, [])
  // Anything can go on the list ("pizza"), not only linked recipes.
  const addItem = () => {
    const title = newItem.trim()
    if (!title || count >= MAX_FRIDGE_RECIPES) return
    const item = { id: crypto.randomUUID(), title }
    setAdded(current => [...current, item])
    setKeptFoods(current => [...current, item])
    setNewItem('')
  }

  const listed = [...recipes, ...picked.filter(item => !recipes.some(recipe => recipe.id === item.id))]
  const visibleRecipes = listed.filter(recipe => recipe.title.toLowerCase().includes(query.trim().toLowerCase()))
  const suggestions = editing ? matchRecipes(allRecipes, newItem, ids) : []
  const pickSuggestion = recipe => {
    if (count >= MAX_FRIDGE_RECIPES) return
    setPicked(current => [...current, recipe])
    setIds(current => current.includes(recipe.id) ? current : [...current, recipe.id])
    setNewItem('')
  }
  function toggle(id) {
    setIds(current => {
      if (current.includes(id)) return current.filter(value => value !== id)
      return current.length + keptFoods.length < MAX_FRIDGE_RECIPES ? [...current, id] : current
    })
  }

  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog" aria-labelledby="fridge-picker-title">
    <form onSubmit={event => { event.preventDefault(); setSaveError(!onSave(ids, keptFoods)) }}>
      <h2 id="fridge-picker-title">{editing ? (t('inline.edit_list')) : (t('inline.link_recipes_2'))}</h2>
      {editing && <p>{t('inline.uncheck_anything_you_want_to')}</p>}
      <p role="status">{count} / {MAX_FRIDGE_RECIPES}</p>
      {editing && <div className="notebook-add-row">
        <input type="text" maxLength={120} value={newItem} onChange={event => setNewItem(event.target.value)}
          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addItem() } }}
          aria-label={t('inline.add_a_food_item')} placeholder={t('inline.for_example_noodles')} />
        <button type="button" onClick={addItem} disabled={!newItem.trim() || count >= MAX_FRIDGE_RECIPES}>{t('inline.add')}</button>
      </div>}
      {editing && <FridgeSuggestions matches={suggestions} query={newItem} onPick={pickSuggestion} />}
      <input type="search" value={query} onChange={event => setQuery(event.target.value)}
        onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} enterKeyHint="search" aria-label={t('inline.search_recipes')} placeholder={t('inline.search_recipes')} />
      <div className="notebook-picker-list">
        {[...foods, ...added].map(food => {
          const chosen = keptFoods.some(item => item.id === food.id)
          return <label key={food.id}><input type="checkbox" checked={chosen} disabled={!chosen && count >= MAX_FRIDGE_RECIPES}
            onChange={() => setKeptFoods(current => chosen ? current.filter(item => item.id !== food.id) : [...current, food])} />{food.title}</label>
        })}
        {visibleRecipes.map(recipe => {
          const chosen = ids.includes(recipe.id)
          return <label key={recipe.id}><input type="checkbox" checked={chosen} disabled={!chosen && count >= MAX_FRIDGE_RECIPES} onChange={() => toggle(recipe.id)} />{recipe.title}</label>
        })}
      </div>
      {saveError && <p role="alert">{t('inline.the_list_could_not_be')}</p>}
      <div className="notebook-dialog-actions">
        <button type="button" onClick={() => dialog.current.close()}>{t('inline.cancel')}</button>
        <button type="submit">{t('inline.save_list')}</button>
      </div>
    </form>
  </dialog>
}

function FridgeAddMenu({ full, onChoose, onCreateRecipe, onClose, }) {
  const { t } = useT()
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])
  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog notebook-action-sheet" aria-labelledby="fridge-add-title">
    <h2 id="fridge-add-title">{t('inline.add_recipe')}</h2>
    {full && <p>{t('inline.remove_an_item_first_the')}</p>}
    <div className="notebook-action-menu">
      <button type="button" onClick={() => onChoose('link')}><span>{t('inline.link_an_existing_recipe')}</span><span aria-hidden="true">›</span></button>
      {onCreateRecipe && <button type="button" disabled={full} onClick={onCreateRecipe}><span>{t('inline.create_a_new_recipe')}</span><span aria-hidden="true">›</span></button>}
      <button type="button" disabled={full} onClick={() => onChoose('food')}><span>{t('inline.add_a_food_item')}</span><span aria-hidden="true">›</span></button>
    </div>
    <div className="notebook-dialog-actions"><button type="button" onClick={onClose}>{t('inline.close')}</button></div>
  </dialog>
}

function FridgeFoodForm({ onSave, onPick, recipes = [], linkedIds = [], onClose, }) {
  const { t } = useT()
  const dialog = useRef(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => { dialog.current.showModal() }, [])
  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog" aria-labelledby="fridge-food-title">
    <form onSubmit={event => {
      event.preventDefault()
      if (title.trim()) setError(!onSave(title.trim()))
    }}>
      <h2 id="fridge-food-title">{t('inline.add_a_food_item')}</h2>
      <label>{t('inline.what_do_you_have')}
        <input type="text" maxLength={120} required value={title} onChange={event => setTitle(event.target.value)}
          placeholder={t('inline.for_example_noodles')} />
      </label>
      <FridgeSuggestions matches={matchRecipes(recipes, title, linkedIds)} query={title} onPick={recipe => setError(!onPick(recipe))} />
      {error && <p role="alert">{t('inline.the_item_could_not_be')}</p>}
      <div className="notebook-dialog-actions">
        <button type="button" onClick={onClose}>{t('inline.cancel')}</button>
        <button type="submit" disabled={!title.trim()}>{t('inline.add')}</button>
      </div>
    </form>
  </dialog>
}
function AlmostReadyEditor({ recipes, entries, onSave, onClose, }) {
  const { t } = useT()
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
      setError(t('inline.enter_at_least_one_missing'))
      return
    }
    if (!onSave(items)) setError(t('inline.could_not_save_your_recipes'))
  }

  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog notebook-action-sheet" aria-labelledby="almost-ready-title">
    <form onSubmit={save}>
      <h2 id="almost-ready-title">{t('inline.edit_almost_ready')}</h2>
      <p>{t('inline.choose_up_to_two_recipes')}</p>
      {slots.map((slot, index) => <fieldset key={index} className="notebook-almost-slot">
        <legend>{t('inline.recipe')} {index + 1}</legend>
        <select aria-label={(t('inline.recipe_2')) + (index + 1)} value={slot.recipeId}
          onChange={event => patch(index, { recipeId: event.target.value, first: '', second: '' })}>
          <option value="">{t('inline.choose_a_recipe')}</option>
          {recipes.filter(recipe => !slots.some((other, position) => position !== index && other.recipeId === recipe.id))
            .map(recipe => <option value={recipe.id} key={recipe.id}>{recipe.title}</option>)}
        </select>
        {slot.recipeId && <>
          <label>{t('inline.missing_ingredient')}
            <input type="text" maxLength={70} value={slot.first} onChange={event => patch(index, { first: event.target.value })} />
          </label>
          <label>{t('inline.second_ingredient_optional')}
            <input type="text" maxLength={70} value={slot.second} onChange={event => patch(index, { second: event.target.value })} />
          </label>
          <button type="button" onClick={() => patch(index, { recipeId: '', first: '', second: '' })}>{t('inline.remove')}</button>
        </>}
      </fieldset>)}
      {error && <p role="alert">{error}</p>}
      <div className="notebook-dialog-actions">
        <button type="button" onClick={onClose}>{t('inline.cancel')}</button>
        <button className="notebook-action-primary" type="submit">{t('inline.save_list')}</button>
      </div>
    </form>
  </dialog>
}
