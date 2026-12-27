// The Plan tab: a week of meals, the planner inbox, and recipes waiting on the
// shopping list. A switch at the top leads to Explore (seasons, herbs, cuisines).

import './meal-prep.css'
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useT } from '../../lib/i18n'
import DopamineShelf from '../DopamineShelf'
import { useBackLayer } from '../../lib/useBackLayer'
import { PLANNER_BACKLOG_NAME, PLANNER_BACKLOG_NOTE, rememberRecipesForPlanning } from '../../lib/mealPlanning'
import { addDays, assignmentDates, dateKey, isPlannerWeek, mealOnDay, readAssignments, readDayNotes, startOfWeek, weekName, WEEK_PREFIX } from '../../lib/mealAssignments'
import MealDayPicker from '../MealDayPicker'
import MealNotePicker from '../MealNotePicker'
import ExploreTab, { ExploreSheet, HerbTip } from './ExploreTab'
import { herbTip, indexRecipes } from '../../lib/explore'

export default function MealPrepView({ recipes, onSelectRecipe, isGuest = false, demoMealGroups = null, demoShoppingRecipeIds = [], cookStats = {}, collections = [], collectionRecipeMap = {}, onCollectionsChanged, initialRecipe, onInitialRecipeOpened, onGuestMealGroupsChanged }) {
  const { t, lang } = useT()
  const [weekStart, setWeekStart] = useState(startOfWeek)
  const [focusedDayIndex, setFocusedDayIndex] = useState(() => (new Date().getDay() + 6) % 7)
  const [groups, setGroups] = useState(() => isGuest ? (demoMealGroups || []) : [])
  const [shoppingIds, setShoppingIds] = useState(() => new Set(isGuest ? demoShoppingRecipeIds : []))
  const [pickerRecipe, setPickerRecipe] = useState(() => initialRecipe?.id ? initialRecipe : null)
  const [includeToday, setIncludeToday] = useState(Boolean(initialRecipe?.id))
  const [plannerReady, setPlannerReady] = useState(isGuest)
  const [pickerDay, setPickerDay] = useState(() => initialRecipe?.foodTitle ? new Date() : null)
  const [initialNote, setInitialNote] = useState(initialRecipe?.foodTitle || '')
  const [recipePickerOpen, setRecipePickerOpen] = useState(false)
  const [mode, setMode] = useState('week')
  // What the Explore sheet shows: the last item, with the ones before it to go back to.
  const [trail, setTrail] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { if (initialRecipe) onInitialRecipeOpened?.() }, [initialRecipe, onInitialRecipeOpened])
  function closeRecipePicker() {
    setPickerRecipe(null)
    setIncludeToday(false)
  }
  useBackLayer(!!pickerRecipe && plannerReady, closeRecipePicker, 'day-picker')
  function closeNotePicker() {
    setPickerDay(null)
    setInitialNote('')
  }
  useBackLayer(!!pickerDay && plannerReady, closeNotePicker, 'meal-note')
  useBackLayer(recipePickerOpen, () => setRecipePickerOpen(false), 'recipe-picker')

  const stepBack = () => setTrail(old => old.slice(0, -1))
  useBackLayer(trail.length > 0, () => {
    stepBack()
    return trail.length === 1
  }, 'explore')

  // Read outside the effect so the effect depends on the text (which changes with the language), not on t.
  const planLoadError = t('inline.your_meal_plan_could_not')

  useEffect(() => {
    let cancelled = false
    if (isGuest) {
      Promise.resolve().then(() => { if (!cancelled) setGroups(demoMealGroups || []) })
      return () => { cancelled = true }
    }
    Promise.all([
      supabase.from('meal_groups').select('id, user_id, name, notes, recipe_ids, created_at').order('created_at', { ascending: false }),
      supabase.from('shopping_list').select('recipe_id').not('recipe_id', 'is', null),
    ]).then(([groupResult, shoppingResult]) => {
      if (cancelled) return
      if (groupResult.error || shoppingResult.error) {
        setError(planLoadError)
        return
      }
      const loadedGroups = groupResult.data || []
      const loadedShoppingIds = [...new Set((shoppingResult.data || []).map(row => row.recipe_id).filter(Boolean))]
      setGroups(loadedGroups)
      setPlannerReady(true)
      setShoppingIds(new Set(loadedShoppingIds))
      // A recipe is planning intent, not disposable shopping-list state. Remember
      // every recipe encountered on the list in a small persistent planner inbox.
      const knownIds = new Set(loadedGroups.flatMap(group => group.recipe_ids || []))
      const newlySeen = loadedShoppingIds.filter(id => !knownIds.has(id))
      if (newlySeen.length) rememberForLater(newlySeen, loadedGroups, setGroups)
    })
    return () => { cancelled = true }
  }, [isGuest, demoMealGroups, planLoadError])

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart])
  const weekGroup = groups.find(group => group.name === weekName(weekStart) && isPlannerWeek(group))
  const assignments = useMemo(() => readAssignments(weekGroup?.notes), [weekGroup?.notes])
  const dayNotes = useMemo(() => readDayNotes(weekGroup?.notes), [weekGroup?.notes])
  const recipesById = useMemo(() => new Map(recipes.map(recipe => [recipe.id, recipe])), [recipes])
  const assignedAnywhereIds = useMemo(() => {
    const ids = new Set()
    groups.filter(isPlannerWeek).forEach(group => Object.keys(readAssignments(group.notes)).forEach(id => ids.add(id)))
    return ids
  }, [groups])
  const plannedIds = useMemo(() => {
    const ids = new Set()
    groups.forEach(group => (group.recipe_ids || []).forEach(id => ids.add(id)))
    return ids
  }, [groups])
  const waiting = useMemo(() => [...new Set([...shoppingIds, ...plannedIds])]
    .filter(id => !assignedAnywhereIds.has(id) && recipesById.has(id)).map(id => recipesById.get(id)),
  [shoppingIds, plannedIds, assignedAnywhereIds, recipesById])
  const shoppingToPlan = recipes.filter(recipe => shoppingIds.has(recipe.id) && !assignmentDates(assignments[recipe.id]).length)
  const otherWaiting = waiting.filter(recipe => !shoppingToPlan.some(shoppingRecipe => shoppingRecipe.id === recipe.id))

  const exploreIndex = useMemo(() => indexRecipes(recipes), [recipes])
  const month = new Date().getMonth() + 1

  // Closing the sheet consumes its history entry asynchronously. Wait for that
  // before opening a recipe or the day picker, or their new entry is popped.
  const leaveSheet = next => {
    if (!trail.length) { next(); return }
    let done = false
    const go = () => { if (!done) { done = true; next() } }
    window.addEventListener('popstate', () => setTimeout(go, 0), { once: true })
    setTimeout(go, 300)
    setTrail([])
  }
  const planFromExplore = recipe => leaveSheet(() => { setError(''); startPlanning(recipe) })
  const openFromExplore = target => {
    if (target.recipe) onSelectRecipe?.(target.recipe)
    else if (target.plan) planFromExplore(target.plan)
    else setTrail(old => [...old, target])
  }

  const startPlanning = async recipe => {
    setRecipePickerOpen(false)
    // Closing this useBackLayer-managed picker calls history.back()
    // asynchronously to consume its history entry; opening the day picker
    // (also useBackLayer) pushes its own entry synchronously, so without
    // this delay the deferred back() pops that entry right back off.
    setTimeout(() => setPickerRecipe(recipe), 0)
    if (isGuest) {
      const backlog = groups.find(group => group.notes === PLANNER_BACKLOG_NOTE)
      if (!(backlog?.recipe_ids || []).includes(recipe.id)) {
        const next = { ...(backlog || { id: 'guest-planner-backlog', name: PLANNER_BACKLOG_NAME, notes: PLANNER_BACKLOG_NOTE }), recipe_ids: [...(backlog?.recipe_ids || []), recipe.id] }
        setGroups(old => backlog ? old.map(group => group.id === backlog.id ? next : group) : [next, ...old])
      }
      return
    }
    await rememberForLater([recipe.id], groups, setGroups)
  }

  const saveWeek = async (next, nextDayNotes = dayNotes) => {
    if (saving || !plannerReady) return
    setSaving(true); setError('')
    const recipe_ids = Object.keys(next)
    const notes = `${WEEK_PREFIX}${JSON.stringify({ assignments: next, dayNotes: nextDayNotes })}`
    if (isGuest) {
      const row = { ...(weekGroup || { id: `guest-week-${dateKey(weekStart)}`, name: weekName(weekStart) }), recipe_ids, notes }
      const updatedGroups = weekGroup ? groups.map(group => group.id === weekGroup.id ? row : group) : [row, ...groups]
      setGroups(updatedGroups)
      onGuestMealGroupsChanged?.(updatedGroups)
      closeRecipePicker(); closeNotePicker(); setSaving(false); return
    }
    let result
    if (weekGroup) {
      result = await supabase.from('meal_groups').update({ recipe_ids, notes }).eq('id', weekGroup.id).select('id, user_id, name, notes, recipe_ids, created_at').single()
    } else {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setError(t('mealPrep.saveError')); setSaving(false); return }
      result = await supabase.from('meal_groups').insert({ user_id: user.id, name: weekName(weekStart), recipe_ids, notes }).select('id, user_id, name, notes, recipe_ids, created_at').single()
    }
    if (result.error) { setError(t('mealPrep.saveError')); setSaving(false); return }
    else setGroups(old => weekGroup ? old.map(group => group.id === weekGroup.id ? result.data : group) : [result.data, ...old])
    closeRecipePicker(); closeNotePicker(); setSaving(false)
  }

  const saveAssignment = (recipe, selectedDates) => {
    const next = { ...assignments }, dates = assignmentDates(selectedDates)
    if (dates.length) next[recipe.id] = dates; else delete next[recipe.id]
    return saveWeek(next)
  }

  const today = dateKey(new Date())
  const scheduled = days.flatMap(day => [...Object.entries(assignments)
    .filter(([, value]) => assignmentDates(value).includes(dateKey(day)))
    .map(([id]) => ({ day, recipe: recipesById.get(id), leftover: mealOnDay(assignments, id, dateKey(day)).leftover })),
    ...(dayNotes[dateKey(day)] ? [{ day, note: dayNotes[dateKey(day)] }] : [])]).filter(item => item.recipe || item.note)
  const weekLabel = `${weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${days[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
  const focusedDay = days[focusedDayIndex]
  const focusedMeals = scheduled.filter(item => dateKey(item.day) === dateKey(focusedDay))
    .map(item => ({ ...item, tip: item.recipe && !item.leftover ? herbTip(item.recipe, month) : null }))

  return <div className="meal-planner cookbook-page">
    <div className={`meal-planner__hero${mode === 'explore' ? ' meal-planner__hero--explore' : ''}`}>
    <header className="meal-planner__heading"><div><h1 className="cookbook-heading">{t("mealPrep.title")}</h1></div></header>
    <div className="meal-planner__switch" role="group" aria-label={t('fun.explore.view')}>{['week', 'explore'].map(id => <button type="button" key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{t(`fun.explore.${id}`)}</button>)}</div>
    {mode === 'week' && <>
    <div className="meal-planner__week">
      <button type="button" className="meal-planner__arrow" aria-label={t('mealPrep.previousWeek')} onClick={() => setWeekStart(addDays(weekStart, -7))}>‹</button>
      <div><strong>{dateKey(weekStart) === dateKey(startOfWeek()) ? t('mealPrep.thisWeek') : (t('inline.your_week'))}</strong><small>{weekLabel}</small></div>
      <button type="button" className="meal-planner__arrow" aria-label={t('mealPrep.nextWeek')} onClick={() => setWeekStart(addDays(weekStart, 7))}>›</button>
    </div>
    <div className="meal-planner__day-strip" aria-label={t('inline.choose_a_day')}>{days.map((day, index) => <button type="button" key={dateKey(day)} aria-pressed={focusedDayIndex === index} onClick={() => setFocusedDayIndex(index)}><span>{day.toLocaleDateString(t('inline.en_gb'), { weekday: 'narrow' })}</span><strong>{day.getDate()}</strong><i aria-hidden="true" style={{ opacity: scheduled.some(item => dateKey(item.day) === dateKey(day)) ? 1 : 0 }} /></button>)}</div>
    </>}
    </div>
    {mode === 'explore' && <ExploreTab index={exploreIndex} month={month} onOpen={openFromExplore} />}
    {mode === 'week' && <>
    <div className="meal-planner__actions"><button type="button" onClick={() => setRecipePickerOpen(true)}>＋ {t('inline.add_a_recipe')}</button><button type="button" onClick={() => { setError(''); setPickerDay(focusedDay) }}>＋ {t('inline.other_plan')}</button></div>
    {error && <div role="alert" className="meal-planner__error">{error}</div>}
    <div className="meal-planner__focus-label">{focusedDay.toLocaleDateString(t('inline.en_gb'), { weekday: 'long', month: 'long', day: 'numeric' })}</div>
    <section className="meal-planner__focus">
      {focusedMeals.length ? focusedMeals.map(({ recipe, leftover, note, tip }) => <div key={recipe?.id || 'note'} className="meal-planner__focus-meal">
        <span className="meal-planner__eyebrow">{note ? (t('inline.other_plan_2')) : leftover ? (t('inline.leftovers_no_cooking')) : (t('inline.cook_today'))}</span>
        <h2>{note || recipe.title}</h2>
        <p>{note ? (t('inline.a_night_away_from_the')) : leftover ? (t('inline.dinner_is_already_taken_care')) : (t('inline.make_enough_for_your_planned'))}</p>
        <div className="meal-planner__focus-buttons">{recipe && <button type="button" onClick={() => onSelectRecipe?.(recipe)}>{t('inline.view_recipe')}</button>}<button type="button" onClick={() => { setError(''); if (recipe) setPickerRecipe(recipe); else setPickerDay(focusedDay) }}>{t('inline.change_this_plan')}</button></div>
        {tip && <HerbTip tip={tip} onOpen={openFromExplore} />}
      </div>) : <div className="meal-planner__focus-meal"><span className="meal-planner__eyebrow">{t('inline.not_planned')}</span><h2>{t('inline.room_for_something_good')}</h2><p>{t('inline.choose_a_recipe_or_add')}</p><button type="button" onClick={() => { setError(''); setPickerDay(focusedDay) }}>{t('inline.plan_this_day')}</button></div>}
    </section>
    <details className="meal-planner__fold"><summary>{t('inline.the_rest_of_your_week')}</summary>
    <div className="meal-planner__agenda">{days.filter(day => dateKey(day) !== dateKey(focusedDay)).map(day => {
      const key = dateKey(day), meals = scheduled.filter(item => dateKey(item.day) === key), isToday = key === today
      const openDay = () => { setError(''); setPickerDay(day) }
      return <section key={key} className={`meal-planner__day${isToday ? ' meal-planner__day--today' : ''}`} aria-label={day.toLocaleDateString(t('inline.en_gb'), { weekday: 'long', month: 'short', day: 'numeric' })}>
        <button type="button" className="meal-planner__date" onClick={openDay} aria-label={lang === 'nl' ? `Plan voor ${day.toLocaleDateString('nl-NL')}` : `Plan for ${day.toLocaleDateString('en-GB')}`}><small>{day.toLocaleDateString(t('inline.en_gb'), { weekday: 'short' })}</small><strong>{day.getDate()}</strong></button>
        <div className="meal-planner__day-content">
          {isToday && <div className="meal-planner__day-label">{t('inline.today')}</div>}
          {!meals.length ? <button type="button" className="meal-planner__empty-day" onClick={openDay}><span>{t('inline.leave_a_little_room')}</span><span aria-hidden="true">＋</span></button> : <>
            {meals.map(({ recipe, leftover, note }) => note ? <button key="note" type="button" className="meal-planner__note" onClick={openDay}><span aria-hidden="true">↗</span><span><strong>{note}</strong><small>{t('inline.other_plan_tap_to_edit')}</small></span></button> : <div key={recipe.id} className={`meal-planner__meal${leftover ? ' meal-planner__meal--leftover' : ''}`}><span className="meal-planner__meal-type">{leftover ? (t('inline.leftovers_no_cooking')) : (t('inline.cook_today'))}</span><RecipeCard recipe={recipe} shopping={shoppingIds.has(recipe.id)} onOpen={() => onSelectRecipe?.(recipe)} onPlan={() => setPickerRecipe(recipe)} t={t} /></div>)}
            {!dayNotes[key] && <div className="meal-planner__day-label"><span /><button type="button" onClick={openDay}>{t('inline.other_plan_3')}</button></div>}
          </>}
        </div>
      </section>
    })}</div>
    </details>
    {shoppingToPlan.length > 0 && <details className="meal-planner__inbox"><summary><span><strong>{t('inline.from_your_shopping_list')}</strong><small>{t('inline.these_recipes_are_ready_to')}</small></span><b className="meal-planner__count">{shoppingToPlan.length}</b></summary><div className="meal-planner__inbox-items">{shoppingToPlan.map(recipe => <div className="meal-planner__inbox-item" key={recipe.id}><RecipeCard compact recipe={recipe} shopping onOpen={() => onSelectRecipe?.(recipe)} onPlan={() => startPlanning(recipe)} t={t} /></div>)}</div></details>}
    <details className="meal-planner__fold"><summary>{t('mealPrep.waiting')} <span>{otherWaiting.length}</span></summary><div className="meal-planner__fold-body">{!otherWaiting.length ? <p style={monoStyle}>{t('mealPrep.nothingWaiting')}</p> : otherWaiting.map(recipe => <div className="meal-planner__waiting-row" key={recipe.id}><RecipeCard compact recipe={recipe} shopping={shoppingIds.has(recipe.id)} onOpen={() => onSelectRecipe?.(recipe)} onPlan={() => setPickerRecipe(recipe)} t={t} /></div>)}</div></details>
    <details className="meal-planner__fold"><summary>{t('inline.inspiration_favourites')}</summary><div className="meal-planner__fold-body"><DopamineShelf recipes={recipes} cookStats={cookStats} collections={collections} collectionRecipeMap={collectionRecipeMap} onSelect={onSelectRecipe} onCreateCollection={null} isGuest={isGuest} onCollectionsChanged={onCollectionsChanged} /></div></details>
    </>}
    {trail.length > 0 && <ExploreSheet trail={trail} onOpen={openFromExplore} onBack={stepBack} index={exploreIndex} month={month} onClose={() => setTrail([])} onOpenRecipe={recipe => leaveSheet(() => onSelectRecipe?.(recipe))} onPlan={planFromExplore} />}
    {pickerRecipe && plannerReady && <MealDayPicker recipe={pickerRecipe} days={days} assignedDate={assignments[pickerRecipe.id]} initialDate={includeToday ? today : dateKey(focusedDay)} includeInitialDate={includeToday} saving={saving} onChoose={selected => saveAssignment(pickerRecipe, selected)} onClose={closeRecipePicker} error={error} />}
    {pickerDay && plannerReady && <MealNotePicker key={dateKey(pickerDay)} day={pickerDay} days={days} onDayChange={setPickerDay} initialText={initialNote} value={dayNotes[dateKey(pickerDay)] || ''} saving={saving} error={error} onClose={closeNotePicker} onSave={text => {
      const nextNotes = { ...dayNotes }
      if (text) nextNotes[dateKey(pickerDay)] = text; else delete nextNotes[dateKey(pickerDay)]
      return saveWeek(assignments, nextNotes)
    }} />}
    {recipePickerOpen && <RecipePicker recipes={recipes} plannedIds={plannedIds} onChoose={startPlanning} onClose={() => setRecipePickerOpen(false)} />}
  </div>
}

async function rememberForLater(recipeIds, currentGroups, setGroups) {
  const backlog = currentGroups.find(group => group.notes === PLANNER_BACKLOG_NOTE)
  const nextIds = [...new Set([...(backlog?.recipe_ids || []), ...recipeIds])]
  if (nextIds.length === (backlog?.recipe_ids || []).length) return
  const result = await rememberRecipesForPlanning(recipeIds)
  if (!result.error) setGroups(old => backlog ? old.map(group => group.id === backlog.id ? result.data : group) : [result.data, ...old])
}

function RecipePicker({ recipes, plannedIds, onChoose, onClose }) {
  const [query, setQuery] = useState('')
  const shown = recipes.filter(recipe => !query.trim() || `${recipe.title} ${recipe.category || ''}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 40)
  return <div onMouseDown={event => event.target === event.currentTarget && onClose()} style={sheetBackdropStyle}>
    <section style={pickerSheetStyle} className="cookbook-sheet" role="dialog" aria-modal="true" aria-labelledby="recipe-picker-title">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ flex: 1 }}><h2 id="recipe-picker-title" style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--tomato-deep)' }}>Add a recipe</h2><p style={{ margin: '4px 0 12px', ...monoStyle }}>Tap one, then choose its day.</p></div><button onClick={onClose} aria-label="Close" style={closeButtonStyle}>×</button></div>
      <input aria-label="Search recipes…" autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Search recipes…" style={searchStyle} />
      <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>
        {shown.map(recipe => <button key={recipe.id} onClick={() => onChoose(recipe)} style={pickerRecipeStyle}>
          {recipe.photo_url ? <img src={recipe.photo_url} alt="" style={{ width: 46, height: 46, borderRadius: 8, objectFit: 'cover' }} /> : <span style={{ width: 46, height: 46, display: 'grid', placeItems: 'center', borderRadius: 8, background: 'var(--parchment-dim)' }}><FoodIcon /></span>}
          <span style={{ minWidth: 0, textAlign: 'left' }}><b style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-display)', fontSize: 14 }}>{recipe.title}</b><small style={monoStyle}>{plannedIds.has(recipe.id) ? 'Already saved · choose or change day' : (recipe.total_minutes ? `${recipe.total_minutes} min` : 'Save to meal plan')}</small></span><span style={{ marginLeft: 'auto', color: 'var(--tomato-deep)', fontSize: 20 }}>&gt;</span>
        </button>)}
        {!shown.length && <div style={emptyStyle}>No recipes found.</div>}
      </div>
    </section>
  </div>
}

function RecipeCard({ recipe, shopping, compact, onOpen, onPlan, t }) {
  return <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, padding: compact ? 0 : 8, background: compact ? 'transparent' : 'var(--card)', border: compact ? 'none' : '1px solid var(--line)', borderRadius: compact ? 0 : 11 }}>
    <button onClick={onOpen} style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, border: 0, background: 'none', textAlign: 'left', cursor: 'pointer', padding: 0 }}>
      {recipe.photo_url ? <img src={recipe.photo_url} alt="" style={{ width: compact ? 44 : 50, height: compact ? 44 : 50, borderRadius: 9, objectFit: 'cover', flexShrink: 0 }} /> : <span style={{ width: compact ? 44 : 50, height: compact ? 44 : 50, borderRadius: 9, background: 'var(--parchment-dim)', display: 'grid', placeItems: 'center', color: 'var(--sage)', flexShrink: 0 }}><FoodIcon /></span>}
      <span style={{ minWidth: 0 }}><span style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: 13.5, fontWeight: 650, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{recipe.title}</span><span style={{ display: 'flex', gap: 5, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>{shopping && <Badge>{t('mealPrep.groceriesAdded')}</Badge>}{!!recipe.total_minutes && <span style={{ ...monoStyle, fontSize: 9.5 }}>{recipe.total_minutes} min</span>}</span></span>
    </button>
    <button onClick={onPlan} style={planButtonStyle}>{compact ? t('mealPrep.plan') : t('mealPrep.change')}</button>
  </div>
}

const Badge = ({ children }) => <span style={{ padding: '3px 6px', borderRadius: 99, background: 'color-mix(in srgb, var(--mustard) 16%, var(--card))', fontFamily: 'var(--font-mono)', fontSize: 8.5, fontWeight: 650 }}>{children}</span>

const FoodIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 11h16M5 11a7 7 0 0 1 14 0M3 11h18v2H3zM12 4V2M6 17h12M8 13l-2 4M16 13l2 4" /></svg>
const monoStyle = { fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--charcoal-soft)', marginTop: 2 }
const emptyStyle = { padding: 16, border: '1px dashed var(--line)', borderRadius: 12, textAlign: 'center', background: 'var(--card)', fontSize: 13, color: 'var(--charcoal-soft)', lineHeight: 1.5 }
const planButtonStyle = { border: '1px solid var(--tomato)', borderRadius: 8, padding: '6px 9px', background: 'none', color: 'var(--tomato-deep)', fontWeight: 650, fontSize: 11.5, cursor: 'pointer', flexShrink: 0 }
const sheetBackdropStyle = { position: 'fixed', inset: 0, zIndex: 80, display: 'flex', alignItems: 'flex-end', background: 'rgba(42,36,32,.58)' }
const pickerSheetStyle = { width: '100%', maxHeight: '78dvh', overflowY: 'auto', boxSizing: 'border-box', padding: '18px 20px 32px', borderRadius: '18px 18px 0 0', background: 'var(--card)' }
const closeButtonStyle = { width: 34, height: 34, border: 0, background: 'none', color: 'var(--charcoal-soft)', fontSize: 23, cursor: 'pointer' }
const searchStyle = { width: '100%', boxSizing: 'border-box', minHeight: 42, padding: '9px 11px', border: '1px solid var(--line)', borderRadius: 9, background: 'var(--parchment)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontSize: 14 }
const pickerRecipeStyle = { width: '100%', display: 'grid', gridTemplateColumns: '46px minmax(0,1fr) 16px', alignItems: 'center', gap: 10, padding: 7, border: '1px solid var(--line)', borderRadius: 10, background: 'var(--parchment)', color: 'var(--charcoal)', cursor: 'pointer' }
