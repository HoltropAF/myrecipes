import ModalSheet from './ModalSheet'
// A single recipe: photo header, binder tabs (Info, Ingredients, Steps, Log,
// Storage), scaling, units, the favourite heart, collections and adding to the
// shopping list.

import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { scaleAmount } from '../lib/ingredientParser'
import { DEMO_COOK_LOG } from '../lib/demoData'
import { useT } from '../lib/i18n'
import CookingMode from './CookingMode'
import CookLogSection from './CookLogSection'
import InfoTab from './recipe_tabs/InfoTab'
import IngredientsTab from './recipe_tabs/IngredientsTab'
import StepsTab from './recipe_tabs/StepsTab'
import StorageTab from './recipe_tabs/StorageTab'
import BinderTabs from './BinderTabs'
import { useCompact } from '../lib/useCompact'
import CollectionForm from './CollectionForm'
import { DEFAULT_COLLECTION_EMOJI } from '../lib/collectionEmojis'
import { useBackLayer } from '../lib/useBackLayer'
import { rememberRecipesForPlanning } from '../lib/mealPlanning'

const RECIPE_TABS = new Set(['info', 'ingredients', 'steps', 'cooklog', 'storage'])
const readLastRecipeTab = () => {
  const urlTab = new URLSearchParams(location.search).get('recipeTab')
  if (RECIPE_TABS.has(urlTab)) return urlTab
  return RECIPE_TABS.has(history.state?.mrRecipeTab) ? history.state.mrRecipeTab : 'info'
}

function recipeRoute(tab) {
  const url = new URL(location.href)
  url.searchParams.set('recipeTab', tab)
  return `${url.pathname}${url.search}${url.hash}`
}

export default function RecipeDetail({ recipe, onClose, onEdit, onDelete, unitSystem = 'metric', onToggleUnitSystem, isGuest = false, collections = [], collectionRecipeMap = {}, onCollectionsChanged, onCookLogged, onFavouriteChanged }) {
  const { t } = useT()
  // Favourites are stored in the recipes.wishlist column (its name predates the
  // feature) and drive the "Favourites only" filter on the Recipes tab.
  const [favourite, setFavourite] = useState(!!recipe.wishlist)
  const toggleFavourite = async () => {
    const next = !favourite
    setFavourite(next)
    const { error } = await supabase.from('recipes').update({ wishlist: next }).eq('id', recipe.id)
    if (error) setFavourite(!next)
    else onFavouriteChanged?.(recipe.id, next)
  }

  const TABS = [
    { id: 'info',        label: t('recipeTabs.info') },
    { id: 'ingredients', label: t('recipeTabs.ingredients') },
    { id: 'steps',       label: t('recipeTabs.steps') },
    { id: 'cooklog',     label: t('recipeTabs.log') },
    { id: 'storage',     label: t('recipeTabs.storage') },
  ]

  // A few imported/newly-created rows can arrive as JSON text or as a flat
  // list instead of the grouped JSON shape used by the detail tabs. Normalize
  // at this boundary so one unusual recipe cannot take down the whole screen.
  const ingredients = normalizeGroups(recipe.ingredients, 'ingredient')
  const steps = normalizeGroups(recipe.steps, 'step')
  const variants = normalizeList(recipe.variants).map(variant => ({
    ...variant,
    ingredients: normalizeGroups(variant?.ingredients, 'ingredient'),
    steps: normalizeGroups(variant?.steps, 'step'),
  }))
  const [activeTab, setActiveTab] = useState(readLastRecipeTab)
  const [activeVariant, setActiveVariant] = useState('main')
  const [servings, setServings] = useState(recipe.servings || null)
  const [addedToList, setAddedToList] = useState(false)
  const [swappedIngredients, setSwappedIngredients] = useState(new Set())
  const [showCollectionPicker, setShowCollectionPicker] = useState(false)
  const [showPlanPicker, setShowPlanPicker] = useState(false)
  // Read once on mount. App keys this component on the recipe id, so opening a
  // different recipe remounts and re-reads rather than correcting state in an
  // effect after the first render has already shown the wrong ticks.
  const [checkedIngredients, setCheckedIngredients] = useState(() => {
    try {
      const raw = localStorage.getItem(`recipe_check_${recipe.id}`)
      return raw ? new Set(JSON.parse(raw)) : new Set()
    } catch { return new Set() }
  })
  const [showCookingMode, setShowCookingMode] = useState(false)
  const compact = useCompact()

  useBackLayer(showCollectionPicker, () => setShowCollectionPicker(false), 'collection-picker')
  useBackLayer(showPlanPicker, () => setShowPlanPicker(false), 'plan-picker')
  useBackLayer(showCookingMode, () => setShowCookingMode(false), 'cooking-mode')

  useEffect(() => {
    history.replaceState({ ...history.state, mrRecipeTab: readLastRecipeTab() }, '')
    const handlePopState = event => {
      if (event.state?.mrRecipeTab) setActiveTab(event.state.mrRecipeTab)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [recipe.id])

  const selectRecipeTab = tab => {
    if (tab === activeTab) return
    history.pushState({ ...history.state, mrRecipeTab: tab }, '', recipeRoute(tab))
    setActiveTab(tab)
  }

  const toggleIngredientChecked = (id) => {
    setCheckedIngredients(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      try {
        localStorage.setItem(`recipe_check_${recipe.id}`, JSON.stringify([...next]))
      } catch { /* storage disabled — ticks last for this visit only */ }
      return next
    })
  }

  const active = activeVariant === 'main'
    ? { ingredients, steps }
    : (variants.find(v => v.id === activeVariant) || { ingredients: [], steps: [] })

  const baseServings = recipe.servings || null

  const handleAddToShoppingList = async () => {
    const rows = active.ingredients.flatMap(group =>
      group.items
        .filter(item => item.name.trim() && !checkedIngredients.has(item.id))
        .map(item => {
          if (swappedIngredients.has(item.id) && /serrano/i.test(item.name)) {
            return { name: 'halloumi', amount: 200, unit: 'g', checked: false }
          }
          const scaled = baseServings && servings ? scaleAmount(item.amount, baseServings, servings) : item.amount
          return { name: item.name, amount: scaled, unit: item.unit, checked: false }
        })
    )
    if (rows.length === 0) return

    if (isGuest) {
      setAddedToList(true)
      setTimeout(() => setAddedToList(false), 2000)
      return
    }

    const { data: userData } = await supabase.auth.getUser()
    const user_id = userData?.user?.id
    if (!user_id) return
    await supabase.from('shopping_list').insert(rows.map(r => ({ ...r, user_id, recipe_id: recipe.id })))
    await rememberRecipesForPlanning([recipe.id])
    setAddedToList(true)
    setTimeout(() => setAddedToList(false), 2000)
  }

  if (showCookingMode) {
    return (
      <CookingMode
        recipe={recipe}
        steps={active.steps}
        unitSystem={unitSystem}
        onClose={() => setShowCookingMode(false)}
        onLogged={onCookLogged}
      />
    )
  }

  return (
    <div style={{ height: '100dvh', maxHeight: '100dvh', overflow: 'hidden', background: 'color-mix(in srgb, var(--tomato) 7%, var(--parchment))', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ flexShrink: 0, zIndex: 5, background: 'var(--card)', borderBottom: '1px solid var(--line)', padding: '10px 14px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <button onClick={onClose} style={navBtnStyle}>{t('recipeDetail.back')}</button>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            {onToggleUnitSystem && (
              <button
                onClick={onToggleUnitSystem}
                title={t('collections.switchUnits')}
                style={{
                  background: 'var(--parchment-dim)', border: '1px solid var(--line)', borderRadius: 99,
                  cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700,
                  color: 'var(--tomato-deep)', padding: '5px 10px',
                }}
              >{unitSystem === 'metric' ? 'g / ml' : 'cup / oz'}</button>
            )}
            {!isGuest && (
              <button
                onClick={toggleFavourite}
                aria-pressed={favourite}
                title={favourite ? t('recipeDetail.removeFavourite') : t('recipeDetail.addFavourite')}
                aria-label={favourite ? t('recipeDetail.removeFavourite') : t('recipeDetail.addFavourite')}
                style={{ ...navBtnStyle, lineHeight: 0, padding: '4px 6px', color: 'var(--tomato)' }}
              >
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={favourite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>
              </button>
            )}
            {!isGuest && (
              <button onClick={() => setShowCollectionPicker(true)} aria-label={t('collections.title')} title={t('collections.title')} style={{ ...navBtnStyle, fontSize: 18, lineHeight: 1, padding: '4px 6px' }}>
                {collections.some(c => (collectionRecipeMap[c.id] || new Set()).has(recipe.id)) ? '📚' : '🔖'}
              </button>
            )}
            {!isGuest && (
              <button onClick={() => setShowPlanPicker(true)} aria-label={t('collections.addToPlan')} title={t('collections.addToPlan')} style={{ ...navBtnStyle, fontSize: 18, lineHeight: 1, padding: '4px 6px' }}>📅</button>
            )}
            {onEdit && <button onClick={() => onEdit(recipe, activeTab)} style={navBtnStyle}>{t('recipeDetail.edit')}</button>}
            {onDelete && <button onClick={() => onDelete(recipe)} style={{ ...navBtnStyle, color: 'var(--tomato)' }}>{t('recipeDetail.delete')}</button>}
          </div>
        </div>

        {/* Title — always visible, independent of active tab */}
        <div style={{ paddingTop: 24, marginBottom: 9 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 23, color: 'var(--tomato-deep)', lineHeight: 1.15 }}>
            {recipe.title}
          </h1>
          {recipe.tagline && (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--charcoal-soft)', marginTop: 3 }}>{recipe.tagline}</div>
          )}
        </div>

        {/* Cookbook-divider style tab bar */}
        <BinderTabs
          tabs={TABS}
          activeId={activeTab}
          onSelect={selectRecipeTab}
          compact={compact}
          recipeStyle
          style={{ height: 28, paddingBottom: 0, display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', gap: 2 }}
        />
      </div>

      <div style={{
        flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 14px 28px',
        background: 'linear-gradient(165deg, color-mix(in srgb, var(--tomato) 30%, var(--parchment)) 0 20%, color-mix(in srgb, var(--tomato) 7%, var(--parchment)) 20.3% 100%)',
      }}>
        {activeTab === 'info' && (
          <InfoTab
            recipe={recipe} variants={variants} activeVariant={activeVariant} onVariantChange={setActiveVariant}
            isGuest={isGuest}
          />
        )}
        {activeTab === 'ingredients' && (
          <IngredientsTab
            ingredients={active.ingredients} baseServings={baseServings} servings={servings} unitSystem={unitSystem}
            onServingsChange={setServings}
            variants={variants} activeVariant={activeVariant} onVariantChange={setActiveVariant}
            checkedIngredients={checkedIngredients} onToggleChecked={toggleIngredientChecked}
            onAddToShoppingList={handleAddToShoppingList} addedToList={addedToList}
            recipeNotes={recipe.notes} swappedIngredients={swappedIngredients} onSwappedIngredientsChange={setSwappedIngredients}
          />
        )}
        {activeTab === 'steps' && (
          <StepsTab steps={active.steps} unitSystem={unitSystem} onStartCooking={() => setShowCookingMode(true)} />
        )}
        {activeTab === 'cooklog' && (
          <CookLogSection
            recipeId={recipe.id} variants={variants} isGuest={isGuest}
            demoEntries={isGuest ? DEMO_COOK_LOG.filter(e => e.recipe_id === recipe.id) : null}
            onLogged={onCookLogged}
          />
        )}
        {activeTab === 'storage' && (
          <StorageTab recipe={recipe} isGuest={isGuest} />
        )}
      </div>

      {showCollectionPicker && (
        <CollectionPicker
          recipeId={recipe.id}
          collections={collections}
          collectionRecipeMap={collectionRecipeMap}
          onChanged={onCollectionsChanged}
          onClose={() => setShowCollectionPicker(false)}
        />
      )}
      {showPlanPicker && (
        <PlanPicker
          recipeId={recipe.id}
          onClose={() => setShowPlanPicker(false)}
        />
      )}
    </div>
  )
}

function CollectionPicker({ recipeId, collections, collectionRecipeMap, onChanged, onClose }) {
  const { t } = useT()
  const [busy, setBusy] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmoji, setNewEmoji] = useState(DEFAULT_COLLECTION_EMOJI)

  const toggle = async (col) => {
    if (busy) return
    setBusy(true)
    const inCollection = (collectionRecipeMap[col.id] || new Set()).has(recipeId)
    if (inCollection) {
      await supabase.from('collection_recipes').delete()
        .eq('collection_id', col.id).eq('recipe_id', recipeId)
    } else {
      await supabase.from('collection_recipes').insert({ collection_id: col.id, recipe_id: recipeId })
    }
    await onChanged?.()
    setBusy(false)
  }

  const handleCreate = async () => {
    const name = newName.trim()
    if (!name || busy) return
    setBusy(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: newCol } = await supabase.from('collections')
        .insert({ user_id: user.id, name, emoji: newEmoji }).select().single()
      if (newCol) {
        await supabase.from('collection_recipes').insert({ collection_id: newCol.id, recipe_id: recipeId })
      }
      await onChanged?.()
    }
    setCreating(false)
    setNewName('')
    setBusy(false)
  }

  return (
    <ModalSheet label={t('collections.title')} onClose={onClose} backdropStyle={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(42,36,32,0.6)', display: 'flex', alignItems: 'flex-end' }}>
      <div style={{ background: 'var(--card)', width: '100%', borderRadius: '16px 16px 0 0', padding: '20px 20px 40px', maxHeight: '70dvh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, color: 'var(--charcoal)' }}>{t('collections.title')}</div>
          <button onClick={onClose} aria-label={t('common.close')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--charcoal-soft)' }}>✕</button>
        </div>

        {collections.length === 0 && !creating && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--charcoal-soft)', marginBottom: 14 }}>{t('collections.empty')}</div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {collections.map(col => {
            const checked = (collectionRecipeMap[col.id] || new Set()).has(recipeId)
            return (
              <label key={col.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', cursor: 'pointer', borderBottom: '1px solid var(--line)' }}>
                <input type="checkbox" checked={checked} onChange={() => toggle(col)} style={{ width: 18, height: 18, accentColor: 'var(--tomato)', flexShrink: 0 }} />
                <span style={{ fontSize: 18 }}>{col.emoji}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--charcoal)', flex: 1 }}>{col.name}</span>
              </label>
            )
          })}
        </div>

        {creating ? (
          <div style={{ marginTop: 14 }}>
            <CollectionForm
              name={newName} setName={setNewName}
              emoji={newEmoji} setEmoji={setNewEmoji}
              onCreate={handleCreate}
              onCancel={() => setCreating(false)}
              busy={busy}
            />
          </div>
        ) : (
          <button onClick={() => setCreating(true)} style={{ marginTop: 14, padding: '10px 0', borderRadius: 9, border: '1px dashed var(--line)', background: 'none', color: 'var(--charcoal-soft)', fontFamily: 'var(--font-mono)', fontSize: 12, cursor: 'pointer', width: '100%' }}>
            {t('collections.newCollection')}
          </button>
        )}
      </div>
    </ModalSheet>
  )
}

function PlanPicker({ recipeId, onClose }) {
  const { t } = useT()
  const [groups, setGroups] = useState(null)
  const [adding, setAdding] = useState(null)
  const [added, setAdded] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saveError, setSaveError] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) throw authError || new Error('Sign in before choosing a plan')
        const { data, error } = await supabase.from('meal_groups').select('id, name, recipe_ids').eq('user_id', user.id).order('created_at', { ascending: false })
        if (error) throw error
        if (active) setGroups(data)
      } catch {
        if (active) setLoadError(true)
      }
    }
    load()
    return () => { active = false }
  }, [loadAttempt])

  const addToGroup = async (group) => {
    if (adding) return
    setAdding(group.id)
    setSaveError(false)
    setAdded(null)
    try {
      const { data: fresh, error: readError } = await supabase
        .from('meal_groups').select('recipe_ids').eq('id', group.id).single()
      if (readError) throw readError
      const current = fresh.recipe_ids || []
      if (!current.includes(recipeId)) {
        const next = [...current, recipeId]
        const { error } = await supabase.from('meal_groups').update({ recipe_ids: next }).eq('id', group.id).select('id').single()
        if (error) throw error
        setGroups(prev => prev.map(item => item.id === group.id ? { ...item, recipe_ids: next } : item))
      }
      setAdded(group.id)
    } catch {
      setSaveError(true)
    } finally {
      setAdding(null)
    }
  }

  return (
    <ModalSheet label={t('collections.addToPlan')} onClose={onClose} backdropStyle={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(42,36,32,0.6)', display: 'flex', alignItems: 'flex-end' }}>
      <div style={{ background: 'var(--card)', width: '100%', borderRadius: '16px 16px 0 0', padding: '20px 20px 40px', maxHeight: '60dvh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, color: 'var(--charcoal)' }}>{t('collections.addToPlan')}</div>
          <button onClick={onClose} aria-label={t('common.close')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--charcoal-soft)' }}>✕</button>
        </div>

        {saveError && <p role="alert" style={{ color: 'var(--tomato-deep)' }}>{t('collections.planSaveError')}</p>}
        {added && <p role="status">{t('collections.planAdded')}</p>}
        {loadError ? (
          <div>
            <p role="alert">{t('collections.planLoadError')}</p>
            <button type="button" onClick={() => { setLoadError(false); setLoadAttempt(attempt => attempt + 1) }}>{t('shopping.retry')}</button>
          </div>
        ) : !groups ? (
          <p role="status">{t('collections.planLoading')}</p>
        ) : groups.length === 0 ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--charcoal-soft)' }}>
            {t('collections.planEmpty')}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {groups.map(group => (
              <button
                key={group.id}
                onClick={() => addToGroup(group)}
                disabled={!!adding}
                style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '12px 14px', borderRadius: 10, border: '1px solid var(--line)',
                  background: added === group.id ? 'var(--sage-light)' : 'var(--parchment)',
                  cursor: adding ? 'default' : 'pointer', textAlign: 'left',
                }}
              >
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--charcoal)', fontWeight: 600 }}>{group.name}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)' }}>
                  {added === group.id ? t('collections.planAdded') : t('collections.planRecipeCount')((group.recipe_ids || []).length)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </ModalSheet>
  )
}

const navBtnStyle = {
  background: 'none', border: 'none', cursor: 'pointer', color: 'var(--tomato-deep)',
  fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
}

function normalizeList(value) {
  if (Array.isArray(value)) return value
  if (typeof value !== 'string' || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

function normalizeGroups(value, kind) {
  const rows = normalizeList(value)
  if (rows.length === 0) return []
  const itemKey = kind === 'ingredient' ? 'name' : 'content'
  const looksFlat = rows.every(row => row && typeof row === 'object' && itemKey in row)
  const groups = looksFlat ? [{ group: null, items: rows }] : rows
  return groups
    .filter(group => group && typeof group === 'object')
    .map(group => ({
      ...group,
      group: group.group ?? group.name ?? group.title ?? null,
      items: normalizeList(group.items).filter(item => item && typeof item === 'object'),
    }))
}
