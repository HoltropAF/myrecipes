import ModalSheet from '../ModalSheet'
// The Recipes tab: cookbook, list and grid views with search, filters
// (including Favourites only), collections and linked recipe groups.

import { Fragment, useState, useMemo } from 'react'
import LoadingGyoza from '../LoadingGyoza'
import EmptyState from '../EmptyState'
import { ingredientSummary } from '../../lib/flipText'
import '../../fun/flip.css'
import SwipeActions from '../SwipeActions'
import QuickActionsSheet from '../QuickActionsSheet'
import UndoToast from '../UndoToast'
import { haptic } from '../../lib/haptics'
import { floatHearts } from '../../lib/seasonFx'
import SurpriseSheet, { SurpriseButton } from '../SurpriseMe'
import { CATEGORY_ICONS } from '../../lib/categories'
import { MEAL_TYPES, ALLERGEN_LABELS, DIET_TAGS } from '../../lib/recipeTags'
import { useT } from '../../lib/i18n'
import { relativeDayLabel } from '../../lib/dateUtils'
import { supabase } from '../../lib/supabase'
import CollectionForm from '../CollectionForm'
import { DEFAULT_COLLECTION_EMOJI } from '../../lib/collectionEmojis'
import { useBackLayer } from '../../lib/useBackLayer'
import MergeRecipesSheet from '../MergeRecipesSheet'
import { pressable } from '../../lib/pressable'
import { validateCollectionName, collectionChanges, collectionRecipeCount, isDopamineMenu } from '../../lib/collectionEdit'
import { buildSections, SORT_KEYS } from '../../lib/recipeSort'



// dateUtils formats the shape; i18n supplies the words.
const relativeLabels = (t) => ({
  today: t('relative.today'),
  yesterday: t('relative.yesterday'),
  days: (n) => t('relative.days')(n),
  weeks: (n) => t('relative.weeks')(n),
  months: (n) => t('relative.months')(n),
  years: (n) => t('relative.years')(n),
})

export default function AllRecipesView({ recipes, loading, onSelect, searchMode: defaultSearchMode = 'title', compactMode = false, cookCounts = {}, collections = [], collectionRecipeMap = {}, onCollectionsChanged, onRecipesChanged, recipeGroups = [], groupedView = false, onGroupedViewChange, sortBy = 'recent', onSortChange, linkedFirst = false, onLinkedFirstChange, mergeMode = false, onMergeModeChange, isGuest = false, onFavouriteChanged }) {
  const { t, lang } = useT()
  const [query, setQuery] = useState('')
  const [searchOverride, setSearchOverride] = useState(null)
  const searchMode = searchOverride || defaultSearchMode
  const [mealTypeFilter, setMealTypeFilter] = useState(null)
  const [tagFilter, setTagFilter] = useState(null)
  const [dietFilter, setDietFilter] = useState(null)
  const [showFilters, setShowFilters] = useState(false)
  const [wishlistOnly, setWishlistOnly] = useState(false)
  const [activeCollection, setActiveCollection] = useState(null)
  // Quick actions on a card (swipe or the ⋯ button): favourite, collections, Undo.
  const [quickTarget, setQuickTarget] = useState(null)
  const [quickToast, setQuickToast] = useState(null)
  useBackLayer(!!quickTarget, () => setQuickTarget(null), 'recipe-quick-actions')
  const tell = (message, undo) => setQuickToast({ id: Date.now(), message, undo })
  const applyFavourite = async (recipe, value) => {
    if (!isGuest) {
      const { error } = await supabase.from('recipes').update({ wishlist: value }).eq('id', recipe.id)
      if (error) { tell(t('fun.swipe.failed')); return false }
    }
    onFavouriteChanged?.(recipe.id, value)
    haptic('favourite')
    if (value) floatHearts()
    return true
  }
  const toggleFavourite = async recipe => {
    const next = !recipe.wishlist
    if (await applyFavourite(recipe, next)) tell(t(next ? 'fun.swipe.favAdded' : 'fun.swipe.favRemoved')(recipe.title), () => applyFavourite(recipe, !next))
  }
  const applyCollection = async (recipe, col, member) => {
    if (isGuest) return false
    const query = member
      ? supabase.from('collection_recipes').insert({ collection_id: col.id, recipe_id: recipe.id })
      : supabase.from('collection_recipes').delete().eq('collection_id', col.id).eq('recipe_id', recipe.id)
    const { error } = await query
    if (error) { tell(t('fun.swipe.failed')); return false }
    await onCollectionsChanged?.()
    haptic('save')
    return true
  }
  const toggleCollection = async (recipe, col) => {
    const member = !(collectionRecipeMap[col.id] || new Set()).has(recipe.id)
    if (await applyCollection(recipe, col, member)) tell(t(member ? 'fun.swipe.colAdded' : 'fun.swipe.colRemoved')(recipe.title, col.name), () => applyCollection(recipe, col, !member))
  }
  const [showSurprise, setShowSurprise] = useState(false)
  const [targetGroupId, setTargetGroupId] = useState(null)
  const [mergeSelectedIds, setMergeSelectedIds] = useState(new Set())
  const [showMergeSheet, setShowMergeSheet] = useState(false)
  const [openGroupId, setOpenGroupId] = useState(null)
  useBackLayer(showFilters, () => setShowFilters(false), 'recipe-filters')
  useBackLayer(showMergeSheet, () => setShowMergeSheet(false), 'merge-recipes')
  useBackLayer(showSurprise, () => setShowSurprise(false), 'surprise-me')
  useBackLayer(!!openGroupId, () => setOpenGroupId(null), 'group-members')

  const toggleMergeMode = () => {
    setTargetGroupId(null)
    onMergeModeChange?.(!mergeMode)
    setMergeSelectedIds(new Set())
  }
  const toggleMergeSelected = (id) => {
    setMergeSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }
  const mergeSelectedRecipes = recipes.filter(r => !r.group_id && mergeSelectedIds.has(r.id))

  const allTags = useMemo(
    () => [...new Set(recipes.flatMap(r => Array.isArray(r.tags) ? r.tags : []))].sort(),
    [recipes]
  )

  const filtered = useMemo(() => {
    let base = recipes
    if (mealTypeFilter) {
      const mt = MEAL_TYPES.find(m => m.key === mealTypeFilter)
      if (mt) base = base.filter(r => mt.match(r))
    }
    if (tagFilter) {
      base = base.filter(r => (r.tags || []).includes(tagFilter))
    }
    if (dietFilter) {
      const dt = DIET_TAGS.find(d => d.key === dietFilter)
      if (dt) base = base.filter(r => r[dt.field])
    }
    if (wishlistOnly) base = base.filter(r => r.wishlist)
    if (query.trim()) {
      const q = query.trim().toLowerCase()
      if (searchMode === 'ingredient') {
        base = base.filter(r => {
          const allIngredients = [
            ...(Array.isArray(r.ingredients) ? r.ingredients : []),
            ...(Array.isArray(r.variants) ? r.variants : []).flatMap(v => Array.isArray(v.ingredients) ? v.ingredients : []),
          ]
          return allIngredients.some(group => (Array.isArray(group?.items) ? group.items : []).some(item => String(item?.name || '').toLowerCase().includes(q)))
        })
      } else {
        base = base.filter(r =>
          String(r.title || '').toLowerCase().includes(q) ||
          (r.tagline || '').toLowerCase().includes(q) ||
          (r.category || '').toLowerCase().includes(q) ||
          (r.subcategory || '').toLowerCase().includes(q) ||
          (r.notes || '').toLowerCase().includes(q) ||
          (Array.isArray(r.tags) ? r.tags : []).some(tag => String(tag).toLowerCase().includes(q))
        )
      }
    }
    return base
  }, [recipes, query, searchMode, mealTypeFilter, tagFilter, dietFilter, wishlistOnly])

  function clearRecipeFilters() {
    setMealTypeFilter(null); setTagFilter(null); setDietFilter(null); setWishlistOnly(false); setActiveCollection(null)
  }

  const activeFilterCount = [mealTypeFilter, tagFilter, dietFilter, wishlistOnly].filter(Boolean).length

  // Apply collection filter on top of the search/sort filtered list
  const visibleRecipes = activeCollection
    ? filtered.filter(r => (collectionRecipeMap[activeCollection] || new Set()).has(r.id))
    : filtered

  const showGrouped = groupedView || linkedFirst || sortBy === 'category' || mergeMode
  const groupMap = new Map(recipeGroups.map(group => [group.id, group]))
  const groupedMembers = new Map()
  for (const recipe of recipes) {
    if (!recipe.group_id) continue
    const members = groupedMembers.get(recipe.group_id) || []
    members.push(recipe)
    groupedMembers.set(recipe.group_id, members)
  }
  const { sections: displaySections, existingGroups } = buildSections({
    visibleRecipes, allRecipes: recipes, recipeGroups, sortBy, cookCounts, showGrouped, linkedFirst, mergeMode,
  })
  const targetGroup = groupMap.get(targetGroupId)
  const minimumSelected = targetGroup ? 1 : 2
  const activeGroup = groupMap.get(openGroupId)
  const openGroup = activeGroup ? { group: activeGroup, members: groupedMembers.get(openGroupId) || [] } : null

  const translatedMealTypes = MEAL_TYPES.map(m => ({ ...m, label: t(`mealTypes.${m.key}`) }))
  const translatedDietTags = DIET_TAGS.map(d => ({ ...d, label: t(`diet.${d.key}`) }))

  return (
    <div className='cookbook-page recipe-library' style={{ paddingBottom: mergeMode ? 180 : undefined }}>
      <div style={{ marginBottom: 14 }}>
        <h1 className="cookbook-heading">{t('recipesView.title')}</h1>
      </div>

      <CollectionsBar
        collections={collections}
        collectionRecipeMap={collectionRecipeMap}
        activeId={activeCollection}
        onSelect={setActiveCollection}
        onChanged={onCollectionsChanged}
      />

      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '5px 6px 5px 13px',
        border: '1px solid var(--line)', borderRadius: 99, background: 'var(--card)',
        minHeight: 48, marginBottom: 8,
      }}>
        <SearchIcon />
        <input aria-label={searchMode === 'ingredient' ? t('recipesView.searchIngredientPlaceholder') : t('recipesView.searchPlaceholder')}
          type="text" value={query} onChange={e => setQuery(e.target.value)}
          placeholder={searchMode === 'ingredient' ? t('recipesView.searchIngredientPlaceholder') : t('recipesView.searchPlaceholder')}
          style={{ minWidth: 0, flex: 1, padding: '8px 0', border: 0, background: 'transparent', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontSize: 15 }}
        />
        {query && <button onClick={() => setQuery('')} aria-label={t('recipesView.clearSearch')} style={iconButtonStyle}><CloseIcon /></button>}
        <button onClick={() => setShowFilters(true)} style={{ ...filterButtonStyle, background: activeFilterCount ? 'var(--tomato-deep)' : 'var(--parchment-dim)', color: activeFilterCount ? 'var(--card)' : 'var(--charcoal)' }}>
          <FilterIcon />
          <span>{t('recipesView.filtersBtn')}</span>
          {activeFilterCount > 0 && <span style={{ minWidth: 18, height: 18, borderRadius: 99, display: 'grid', placeItems: 'center', background: '#fffdf9', color: 'var(--tomato-deep)', fontSize: 10 }}>{activeFilterCount}</span>}
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {[['title', t('inline.name')], ['ingredient', t('inline.ingredient')]].map(([mode, label]) => (
          <button type="button" key={mode} aria-pressed={searchMode === mode} onClick={() => setSearchOverride(mode)}
            style={{ ...toolbarButtonStyle, width: 'auto', padding: '4px 10px', height: 'auto', minHeight: 36, background: searchMode === mode ? 'var(--sage-light)' : 'var(--card)' }}>{label}</button>
        ))}
        {(activeFilterCount > 0 || activeCollection) && <button type="button" style={filterButtonStyle} onClick={clearRecipeFilters}>
          {t('inline.clear_filters')}
        </button>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8, position: 'relative' }}>
        <select value={sortBy} onChange={e => onSortChange?.(e.target.value)} style={sortSelectStyle} aria-label={t('recipesView.sortLabel')}>
          {SORT_KEYS.map(key => <option key={key} value={key}>{t('recipesView.sort.' + key)}</option>)}
        </select>
        <button type="button" onClick={() => onLinkedFirstChange?.(!linkedFirst)} aria-pressed={linkedFirst} disabled={mergeMode}
          aria-label={t('recipesView.linkedFirst')} title={t('recipesView.linkedFirstHint')}
          style={{ ...toolbarButtonStyle, opacity: mergeMode ? 0.5 : 1, background: linkedFirst ? 'var(--tomato)' : 'var(--card)', color: linkedFirst ? '#fffdf9' : 'var(--charcoal-soft)' }}>
          <LinkedFirstIcon />
        </button>
        <button type="button" onClick={() => onGroupedViewChange?.(!groupedView)} aria-label={t('inline.grouped_view')} title={groupedView ? (t('inline.show_recipes_separately')) : (t('inline.show_recipes_grouped'))} aria-pressed={groupedView} disabled={mergeMode}
          style={{ ...toolbarButtonStyle, opacity: mergeMode ? 0.5 : 1, background: groupedView ? 'var(--tomato)' : 'var(--card)', color: groupedView ? '#fffdf9' : 'var(--charcoal-soft)' }}>
          <GroupViewIcon grouped={groupedView} />
        </button>
        <SurpriseButton onClick={() => setShowSurprise(true)} disabled={mergeMode || recipes.length === 0} />
      </div>
      {showSurprise && <SurpriseSheet recipes={recipes} collections={collections} collectionRecipeMap={collectionRecipeMap}
        onSelect={recipe => { setShowSurprise(false); onSelect(recipe) }} onClose={() => setShowSurprise(false)} />}
      {mergeMode && (
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--charcoal-soft)', lineHeight: 1.5,
          border: '1px solid var(--line)', borderRadius: 10, padding: '10px 12px', marginBottom: 10, background: 'var(--card)',
        }}>
          {t('recipesView.mergeHint')}
        </div>
      )}
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--charcoal-soft)', margin: '0 2px 12px' }}>
        {t('recipesView.resultCount')(visibleRecipes.length, recipes.length)}
      </div>

      {showFilters && (
        <ModalSheet label={t('recipesView.filtersBtn')} onClose={() => setShowFilters(false)} backdropStyle={sheetBackdropStyle}>
          <div className="cookbook-sheet" style={sheetStyle}>
            <div style={{ width: 38, height: 4, borderRadius: 99, background: 'var(--line)', margin: '0 auto 16px' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--tomato-deep)', fontSize: 22 }}>{t('recipesView.filtersBtn')}</h2>
              <button onClick={() => setShowFilters(false)} aria-label={t('recipesView.closeFilters')} style={iconButtonStyle}><CloseIcon /></button>
            </div>
          <FilterGroup
            label={t('recipesView.filterMealType')}
            options={translatedMealTypes}
            active={mealTypeFilter}
            onSelect={setMealTypeFilter}
          />
          {allTags.length > 0 && (
            <FilterGroup
              label={t('recipesView.filterTags')}
              options={allTags.map(tag => ({ key: tag, label: tag }))}
              active={tagFilter}
              onSelect={setTagFilter}
            />
          )}
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--charcoal-soft)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
              {t('recipesView.filterDiet')}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button
                onClick={() => setWishlistOnly(v => !v)} aria-pressed={wishlistOnly}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 99,
                  border: `1px solid ${wishlistOnly ? 'var(--tomato)' : 'var(--line)'}`,
                  background: wishlistOnly ? 'var(--tomato-deep)' : 'var(--parchment-dim)',
                  color: wishlistOnly ? 'var(--card)' : 'var(--charcoal)',
                  fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                }}
              ><HeartIcon filled={wishlistOnly} /> {t('recipesView.wishlistOnly')}</button>
              {translatedDietTags.map(opt => (
                <button
                  key={opt.key}
                  onClick={() => setDietFilter(dietFilter === opt.key ? null : opt.key)} aria-pressed={dietFilter === opt.key}
                  style={{
                    padding: '5px 11px', borderRadius: 99,
                    border: `1px solid ${dietFilter === opt.key ? 'var(--tomato)' : 'var(--line)'}`,
                    background: dietFilter === opt.key ? 'var(--tomato-deep)' : 'var(--parchment-dim)',
                    color: dietFilter === opt.key ? 'var(--card)' : 'var(--charcoal)',
                    fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}
                >{opt.label}</button>
              ))}
            </div>
          </div>
            <div style={{ display: 'flex', gap: 10, position: 'sticky', bottom: 0, paddingTop: 12, background: 'var(--card)' }}>
              <button onClick={() => { setMealTypeFilter(null); setTagFilter(null); setDietFilter(null); setWishlistOnly(false) }} style={clearButtonStyle}>{t('recipesView.clearAll')}</button>
              <button onClick={() => setShowFilters(false)} style={showButtonStyle}>{t('recipesView.showResults')(visibleRecipes.length)}</button>
            </div>
          </div>
        </ModalSheet>
      )}

      {!mergeMode && !query && !activeFilterCount && !activeCollection && recipes.some(recipe => recipe.wishlist) && (
        <details style={{ color: 'var(--tomato-deep)', marginBottom: 12 }}>
          <summary style={{ cursor: 'pointer', paddingBlock: 8, fontWeight: 650 }}>{t('inline.favorites_nearby')}</summary>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {recipes.filter(recipe => recipe.wishlist).slice(0, 6).map(recipe => (
              <button key={recipe.id} type="button" className="cookbook-recipe-link" onClick={() => onSelect(recipe)}>{recipe.title}</button>
            ))}
          </div>
        </details>
      )}
      {quickToast && <UndoToast key={quickToast.id} message={quickToast.message} duration={5000}
        onUndo={quickToast.undo ? async () => { const undo = quickToast.undo; setQuickToast(null); await undo() } : undefined}
        onDismiss={() => setQuickToast(null)} />}
      {quickTarget && <QuickActionsSheet recipe={recipes.find(r => r.id === quickTarget.id) || quickTarget} collections={collections} collectionRecipeMap={collectionRecipeMap}
        onToggleFavourite={toggleFavourite} onToggleCollection={toggleCollection} onClose={() => setQuickTarget(null)} />}
      {loading ? (
        <LoadingGyoza label={t('recipesView.loadingLabel')} />
      ) : visibleRecipes.length === 0 ? (
        <EmptyState kind={query || activeFilterCount > 0 ? 'search' : activeCollection ? 'collection' : 'recipes'}>{query || activeFilterCount > 0 || activeCollection ? t('recipesView.noMatch') : t('recipesView.noRecipes')}
          {(query || activeFilterCount > 0 || activeCollection) && <button type="button" onClick={() => { setQuery(''); clearRecipeFilters() }} style={filterButtonStyle}>
            {t('inline.clear_search_and_filters')}
          </button>}
        </EmptyState>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {existingGroups.length > 0 && <section style={{ display: 'grid', gap: 10 }}>
            <h2 style={{ margin: '8px 0 0', color: 'var(--tomato-deep)', fontFamily: 'var(--font-display)', fontSize: 17 }}>
              {t('inline.already_grouped')}
            </h2>
            {existingGroups.map(({ group, members }) => (
              <GroupCard key={group.id} group={group} members={members} showMembers selected={targetGroupId === group.id} onOpen={() => setTargetGroupId(current => current === group.id ? null : group.id)} />
            ))}
          </section>}
          {sortBy === 'category' && !mergeMode && displaySections.some(([category]) => category) && (
            <nav aria-label={t('inline.jump_to_category')}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '0 0 6px' }}>
              {displaySections.map(([category], index) => {
                if (!category) return null
                return <button key={category} type="button" onClick={() => {
                  const heading = document.getElementById('recipe-category-' + index)
                  heading?.focus({ preventScroll: true })
                  heading?.scrollIntoView({ block: 'start' })
                }} style={{ minHeight: 36, padding: '4px 11px', borderRadius: 99, border: '1px solid var(--line)',
                  background: 'var(--card)', color: 'var(--tomato-deep)', fontFamily: 'var(--font-body)', fontSize: 13, cursor: 'pointer' }}>
                  {category}
                </button>
              })}
            </nav>
          )}
          {displaySections.map(([category, items], index) => <section key={category} style={{ display: 'grid', gap: 10 }}>
            {sortBy === 'category' && <h2 id={'recipe-category-' + index} tabIndex={-1} className='cookbook-section-title' style={{ scrollMarginTop: 12, margin: '8px 0 0', color: 'var(--tomato-deep)', fontFamily: 'var(--font-display)', fontSize: 17 }}>
              {category || (t('inline.uncategorized'))}
            </h2>}
            {items.map((item, itemIndex) => <Fragment key={item.group ? 'g' + item.group.id : item.recipe.id}>
              {linkedFirst && !mergeMode && sortBy !== 'category' && items[0]?.group && (itemIndex === 0 || (!item.group && itemIndex === items.findIndex(entry => !entry.group))) && (
                <h2 className='cookbook-section-title' style={{ margin: itemIndex ? '10px 0 0' : '0', color: 'var(--tomato-deep)', fontSize: 15 }}>
                  {item.group ? t('recipesView.linkedSection') : t('recipesView.otherSection')}
                </h2>
              )}
              {item.group ? (
              <GroupCard group={item.group} members={item.members} matched={item.matched}
                onOpen={() => setOpenGroupId(item.group.id)} />
            ) : (
              <SwipeActions title={item.recipe.title} disabled={mergeMode}
                onFavourite={() => toggleFavourite(item.recipe)} onCollections={() => setQuickTarget(item.recipe)} onMenu={() => setQuickTarget(item.recipe)}>
              <RecipeCard recipe={item.recipe}
                onClick={() => {
                  if (!mergeMode) onSelect(item.recipe)
                  else if (!item.recipe.group_id) toggleMergeSelected(item.recipe.id)
                }}
                highlightIngredient={searchMode === 'ingredient' ? query : null}
                compactMode={compactMode} cookStat={cookCounts[item.recipe.id]}
                mergeMode={mergeMode} mergeSelected={mergeSelectedIds.has(item.recipe.id)} />
              </SwipeActions>
            )}
            </Fragment>)}
          </section>)}
        </div>
      )}

      {mergeMode && (
        <div role="group" aria-label={t('inline.recipe_selection')} style={selectionBarStyle}>
          <div role="status" style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--charcoal-soft)', marginBottom: 8 }}>
            {targetGroup
              ? (t('inline.link_to')) + targetGroup.name
              : mergeSelectedRecipes.length < minimumSelected
              ? (t('inline.select_at_least_2_recipes'))
              : (lang === 'nl' ? `${mergeSelectedRecipes.length} recepten geselecteerd` : `${mergeSelectedRecipes.length} recipes selected`)}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={toggleMergeMode} style={selectionCancelStyle}>{t('recipesView.cancelMerge')}</button>
            <button type="button" disabled={mergeSelectedRecipes.length < minimumSelected} onClick={() => setShowMergeSheet(true)}
              style={{ ...selectionConfirmStyle, opacity: mergeSelectedRecipes.length < minimumSelected ? 0.5 : 1, cursor: mergeSelectedRecipes.length < minimumSelected ? 'default' : 'pointer' }}>
              {targetGroup ? (t('inline.link_recipes_2')) : (t('inline.group_or_merge'))} ({mergeSelectedRecipes.length})
            </button>
          </div>
        </div>
      )}

      {showMergeSheet && (
        <MergeRecipesSheet
          recipes={mergeSelectedRecipes}
          targetGroup={targetGroup}
          existingGroups={recipeGroups.map(group => ({ ...group, members: groupedMembers.get(group.id) || [] })).filter(group => group.members.length > 0)}
          onClose={() => setShowMergeSheet(false)}
          onMerged={async () => {
            setShowMergeSheet(false)
            setTargetGroupId(null)
            onMergeModeChange?.(false)
            setMergeSelectedIds(new Set())
            await onRecipesChanged?.()
          }}
        />
      )}

      {openGroup && (
        <GroupMembersSheet
          group={openGroup.group}
          members={openGroup.members}
          allRecipes={recipes}
          onClose={() => setOpenGroupId(null)}
          onOpenRecipe={onSelect}
          onUngrouped={async () => { setOpenGroupId(null); await onRecipesChanged?.() }}
          onMembersAdded={onRecipesChanged}
        />
      )}
    </div>
  )
}

function SearchIcon() { return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg> }
function FilterIcon() { return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M7 12h10M10 18h4"/></svg> }
function LinkedFirstIcon() { return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 9l5-5 5 5"/><path d="M5 20h14"/></svg> }
function GroupViewIcon({ grouped }) { return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{grouped ? <><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M6 4h12M5 6h14" /></> : <><rect x="3" y="4" width="7" height="16" rx="1.5" /><rect x="14" y="4" width="7" height="16" rx="1.5" /></>}</svg> }
function CloseIcon() { return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 6 12 12M18 6 6 18"/></svg> }
function HeartIcon({ filled }) { return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg> }
function MergeCheckbox({ selected }) {
  return (
    <span style={{
      width: 22, height: 22, borderRadius: 99, flexShrink: 0, display: 'grid', placeItems: 'center',
      border: `1.5px solid ${selected ? 'var(--tomato)' : 'var(--line)'}`,
      background: selected ? 'var(--tomato)' : 'transparent', color: '#fffdf9', fontSize: 12, fontWeight: 700,
    }}>{selected ? '✓' : ''}</span>
  )
}

function FilterGroup({ label, options, active, onSelect }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--charcoal-soft)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {options.map(opt => (
          <button
            key={opt.key}
            onClick={() => onSelect(active === opt.key ? null : opt.key)}
            aria-pressed={active === opt.key}
            style={{
              padding: '5px 11px', borderRadius: 99,
              border: `1px solid ${active === opt.key ? 'var(--tomato)' : 'var(--line)'}`,
              background: active === opt.key ? 'var(--tomato-deep)' : 'var(--parchment-dim)',
              color: active === opt.key ? 'var(--card)' : 'var(--charcoal)',
              fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, cursor: 'pointer',
            }}
          >{opt.label}</button>
        ))}
      </div>
    </div>
  )
}

export function RecipeCard({ recipe: r, onClick, highlightIngredient, compactMode = false, cookStat, mergeMode = false, mergeSelected = false }) {
  const { t } = useT()
  const [flipped, setFlipped] = useState(false)
  const cookCount = cookStat?.count || 0
  // How long ago beats how many times when you're deciding what to cook —
  // "3 weeks ago" tells you something "7x" does not.
  const lastCooked = relativeDayLabel(cookStat?.lastCooked, relativeLabels(t))
  const ingredientGroups = Array.isArray(r.ingredients) ? r.ingredients : []
  const recipeTags = Array.isArray(r.tags) ? r.tags : []
  const matchedIngredient = highlightIngredient
    ? ingredientGroups.flatMap(g => Array.isArray(g?.items) ? g.items : []).find(item => String(item?.name || '').toLowerCase().includes(highlightIngredient.trim().toLowerCase()))
    : null

  if (compactMode) {
    return (
      <div {...pressable(onClick)} className="mr-card mr-in" style={{
        background: 'var(--card)', borderRadius: 8, padding: '8px 12px', cursor: 'pointer',
        border: `1px solid ${mergeSelected ? 'var(--tomato)' : 'var(--line)'}`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8,
      }}>
        {mergeMode && <MergeCheckbox selected={mergeSelected} />}
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--charcoal)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {r.title}
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--tomato-deep)', fontWeight: 600 }}>
            {cookCount > 0 ? t('recipesView.cookedCount')(cookCount) : t('recipesView.notYetCooked')}
          </div>
          {lastCooked && (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--charcoal-soft)', marginTop: 1 }}>
              {lastCooked}
            </div>
          )}
        </div>
      </div>
    )
  }

  const summary = ingredientSummary(ingredientGroups)
  return (
    <div className="mr-flip-wrap">
    <div {...pressable(onClick)} className={'mr-card mr-in mr-flip' + (flipped ? ' is-flipped' : '')} style={{
      background: 'var(--card)', borderRadius: 10, padding: '14px 16px', cursor: 'pointer',
      border: `1px solid ${mergeSelected ? 'var(--tomato)' : 'var(--line)'}`,
    }}>
      <div className="mr-flip__face mr-flip__front" inert={flipped} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      {mergeMode && <MergeCheckbox selected={mergeSelected} />}
      {r.photo_url ? (
        <img src={r.photo_url} alt="" style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
      ) : (
        <div style={{
          width: 48, height: 48, borderRadius: 8, flexShrink: 0, background: 'var(--parchment-dim)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
        }}>{CATEGORY_ICONS[r.category] || '🍽'}</div>
      )}
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600, color: 'var(--charcoal)' }}>
          {r.title}
        </div>
        {r.tagline && <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--charcoal-soft)', marginTop: 2 }}>{r.tagline}</div>}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', marginTop: 5 }}>
          {matchedIngredient
            ? t('recipesView.contains')(matchedIngredient.name)
            : <>
                {ingredientGroups.reduce((s, g) => s + (Array.isArray(g?.items) ? g.items.length : 0), 0)} {t('recipesView.ingredients')} · {(Array.isArray(r.steps) ? r.steps : []).reduce((s, g) => s + (Array.isArray(g?.items) ? g.items.length : 0), 0)} {t('recipesView.steps')}
                {r.variants?.length > 0 ? ` · ${t('recipesView.variants')(r.variants.length)}` : ''}
              </>
          }
        </div>
        {(r.category || lastCooked) && !matchedIngredient && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', marginTop: 2 }}>
            {[r.category, lastCooked ? t('recipesView.lastCooked')(lastCooked) : null].filter(Boolean).join(' · ')}
          </div>
        )}
        {recipeTags.length > 0 && (
          <div style={{ display: 'flex', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>
            {recipeTags.map(tag => (
              <span key={tag} style={{
                fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--sage)',
                background: 'var(--sage-light)', borderRadius: 99, padding: '1px 6px',
              }}>{tag}</span>
            ))}
          </div>
        )}
        {(r.allergen_tags?.length > 0 || r.is_vegan || r.is_vegetarian || r.is_pescatarian_or_better) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
            {r.is_vegan && <AllergenBadge diet>{t('diet.vegan')}</AllergenBadge>}
            {!r.is_vegan && r.is_vegetarian && <AllergenBadge diet>{t('diet.vegetarian')}</AllergenBadge>}
            {!r.is_vegan && !r.is_vegetarian && r.is_pescatarian_or_better && <AllergenBadge diet>{t('diet.pescatarian')}</AllergenBadge>}
            {(r.allergen_tags || []).map(tag => (
              <AllergenBadge key={tag}>{t(`allergens.${tag}`, ALLERGEN_LABELS[tag] || tag)}</AllergenBadge>
            ))}
          </div>
        )}
      </div>
      </div>
      <div className="mr-flip__face mr-flip__back" inert={!flipped} aria-hidden={!flipped}>
        <div className="mr-flip__label">{t('fun.flip.ingredients')}</div>
        <div className="mr-flip__text">{summary || t('fun.flip.none')}</div>
      </div>
    </div>
    {!mergeMode && (
      <button type="button" className="mr-flip__btn" aria-pressed={flipped} aria-label={flipped ? t('fun.flip.hide')(r.title) : t('fun.flip.show')(r.title)}
        onClick={() => { haptic('tick'); setFlipped(value => !value) }}>
        <span aria-hidden="true">↻</span>
      </button>
    )}
    </div>
  )
}

function GroupCard({ group, members, matched, onOpen, showMembers = false, selected }) {
  const { t } = useT()
  const photoMembers = members.filter(m => m.photo_url).slice(0, 3)
  return (
    <div {...pressable(onOpen)} className="cookbook-stack" aria-pressed={selected} style={{
      background: selected ? 'var(--sage-light)' : 'var(--card)', border: selected ? '1px solid var(--tomato)' : '1px solid var(--line)', borderRadius: 10, padding: '14px 16px', cursor: 'pointer',
      display: 'flex', gap: 12, alignItems: 'center',
    }}>
      <div style={{ position: 'relative', width: 48, height: 48, flexShrink: 0 }}>
        {photoMembers.length > 0 ? photoMembers.map((m, i) => (
          <img key={m.id} src={m.photo_url} alt="" style={{
            position: 'absolute', width: 40, height: 40, borderRadius: 8, objectFit: 'cover',
            border: '2px solid var(--card)', left: i * 6, top: i * 6, zIndex: photoMembers.length - i,
          }} />
        )) : (
          <div style={{ width: 48, height: 48, borderRadius: 8, background: 'var(--parchment-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}><span className="cookbook-stack-icon" aria-hidden="true" /></div>
        )}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600, color: 'var(--charcoal)' }}>{group.name}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', marginTop: 4 }}>
          {t('recipesView.groupCount')(members.length)}
          {matched > 0 && matched < members.length && t('recipesView.groupMatched')(matched, members.length)}
        </div>
        {showMembers && <ul style={{ margin: '6px 0 0', paddingInlineStart: 16, color: 'var(--charcoal-soft)', fontSize: 13, overflowWrap: 'anywhere' }}>
          {members.map(member => <li key={member.id}>{member.title}</li>)}
        </ul>}
      </div>
      {selected === undefined ? <span style={{ color: 'var(--tomato-deep)', fontSize: 20 }}>&gt;</span> : <MergeCheckbox selected={selected} />}
    </div>
  )
}

function GroupMembersSheet({ group, members, allRecipes = [], onClose, onOpenRecipe, onUngrouped, onMembersAdded }) {
  const { t } = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [showAddPicker, setShowAddPicker] = useState(false)
  const [addQuery, setAddQuery] = useState('')
  const [addSelectedIds, setAddSelectedIds] = useState(new Set())

  const [name, setName] = useState(group.name)
  const addCandidates = allRecipes
    .filter(r => !r.group_id)
    .filter(r => !addQuery.trim() || r.title.toLowerCase().includes(addQuery.trim().toLowerCase()))
    .slice(0, 60)

  async function editGroup(change) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const { error: editError } = await change()
      if (editError) throw editError
      await onMembersAdded?.()
    } catch (issue) {
      setError(issue.message || (t('inline.could_not_save_your_change')))
    } finally {
      setBusy(false)
    }
  }

  const handleUngroup = async () => {
    setBusy(true)
    setError('')
    try {
      const { error: deleteError } = await supabase.from('recipe_groups').delete().eq('id', group.id)
      if (deleteError) throw deleteError
      await onUngrouped?.()
    } catch (err) {
      setError(err.message || t('recipesView.ungroupError'))
      setBusy(false)
    }
  }

  const toggleAddSelected = (id) => {
    setAddSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleAddMembers = async () => {
    if (!addSelectedIds.size) return
    setBusy(true)
    setError('')
    try {
      const { error: updateError } = await supabase.from('recipes').update({ group_id: group.id }).in('id', [...addSelectedIds]).is('group_id', null)
      if (updateError) throw updateError
      setShowAddPicker(false)
      setAddQuery('')
      setAddSelectedIds(new Set())
      await onMembersAdded?.()
    } catch (err) {
      setError(err.message || t('recipesView.addToGroupError'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div onMouseDown={e => e.target === e.currentTarget && onClose()} style={sheetBackdropStyle}>
      <section style={sheetStyle} className="cookbook-sheet" role="dialog" aria-modal="true" aria-labelledby="group-members-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <h2 id="group-members-title" style={{ margin: 0, flex: 1, fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--tomato-deep)' }}>{group.name}</h2>
          {!showAddPicker && <button type="button" disabled={busy} aria-pressed={editing} style={ungroupButtonStyle}
            onClick={() => { setEditing(value => !value); setError('') }}>
            {editing ? (t('inline.done')) : (t('inline.edit'))}
          </button>}
          <button onClick={onClose} aria-label={t('recipesView.closeFilters')} style={iconButtonStyle}><CloseIcon /></button>
        </div>

        {editing && !showAddPicker && <form onSubmit={event => {
          event.preventDefault()
          if (name.trim()) editGroup(() => supabase.from('recipe_groups').update({ name: name.trim() }).eq('id', group.id))
        }} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input aria-label={t('inline.group_name')} value={name} onChange={event => setName(event.target.value)} style={groupSearchInputStyle} />
          <button type="submit" disabled={busy || !name.trim() || name.trim() === group.name} style={confirmAddButtonStyle}>{t('inline.save_name')}</button>
        </form>}
        {showAddPicker ? (
          <>
            <input aria-label={t('recipesView.addToGroupSearch')}
              autoFocus type="text" value={addQuery} onChange={e => setAddQuery(e.target.value)}
              placeholder={t('recipesView.addToGroupSearch')}
              style={groupSearchInputStyle}
            />
            <div style={{ display: 'grid', gap: 6, marginTop: 10, marginBottom: 14 }}>
              {addCandidates.map(r => {
                const selected = addSelectedIds.has(r.id)
                return (
                  <button key={r.id} onClick={() => toggleAddSelected(r.id)} style={{ ...groupMemberButtonStyle, borderColor: selected ? 'var(--tomato)' : 'var(--line)' }}>
                    <MergeCheckbox selected={selected} />
                    {r.photo_url ? (
                      <img src={r.photo_url} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
                    ) : (
                      <span style={{ width: 40, height: 40, display: 'grid', placeItems: 'center', borderRadius: 8, background: 'var(--parchment-dim)', fontSize: 18 }}>🍽</span>
                    )}
                    <b style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--charcoal)' }}>{r.title}</b>
                  </button>
                )
              })}
              {!addCandidates.length && <div style={{ textAlign: 'center', padding: 16, fontFamily: 'var(--font-mono)', fontSize: 12.5, color: 'var(--charcoal-soft)' }}>{t('recipesView.noMatch')}</div>}
            </div>
            {error && <div role="alert" style={{ fontSize: 12.5, color: 'var(--tomato-deep)', marginBottom: 10 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => { setShowAddPicker(false); setAddQuery(''); setAddSelectedIds(new Set()) }} disabled={busy} style={{ ...ungroupButtonStyle, flex: 1 }}>
                {t('recipesView.cancelMerge')}
              </button>
              <button onClick={handleAddMembers} disabled={busy || !addSelectedIds.size} style={{ ...confirmAddButtonStyle, flex: 2, opacity: busy || !addSelectedIds.size ? 0.5 : 1 }}>
                {busy ? t('mergeRecipes.merging') : t('recipesView.addToGroupConfirm')(addSelectedIds.size)}
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
              {members.map(m => (
                <div key={m.id} style={{ display: 'flex', gap: 6 }}>
                  <button type="button" onClick={() => onOpenRecipe(m)} style={{ ...groupMemberButtonStyle, flex: 1, minWidth: 0, minHeight: 54, textAlign: 'start' }}>
                    {m.photo_url ? (
                      <img src={m.photo_url} alt="" style={{ width: 46, height: 46, borderRadius: 8, objectFit: 'cover' }} />
                    ) : (
                      <span style={{ width: 46, height: 46, display: 'grid', placeItems: 'center', borderRadius: 8, background: 'var(--parchment-dim)', fontSize: 20 }}>🍽</span>
                    )}
                    <b style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--charcoal)' }}>{m.title}</b>
                    <span aria-hidden="true" style={{ color: 'var(--tomato-deep)', fontSize: 20 }}>›</span>
                  </button>
                  {editing && <button type="button" disabled={busy} style={ungroupButtonStyle}
                    aria-label={(t('inline.remove_2')) + m.title}
                    onClick={() => editGroup(() => supabase.from('recipes').update({ group_id: null }).eq('id', m.id).eq('group_id', group.id))}>
                    {t('inline.unlink')}
                  </button>}
                </div>
              ))}
            </div>
            {editing && <button onClick={() => setShowAddPicker(true)} style={{ ...groupMemberButtonStyle, justifyContent: 'center', color: 'var(--tomato-deep)', fontWeight: 700, marginBottom: 14 }}>
              {t('recipesView.addToGroupBtn')}
            </button>}
            {error && <div role="alert" style={{ fontSize: 12.5, color: 'var(--tomato-deep)', marginBottom: 10 }}>{error}</div>}
            {editing && <button onClick={handleUngroup} disabled={busy} style={{ ...ungroupButtonStyle, opacity: busy ? 0.6 : 1 }}>
              {busy ? t('recipesView.ungrouping') : t('recipesView.ungroupBtn')}
            </button>}
          </>
        )}
      </section>
    </div>
  )
}

function CollectionsBar({ collections, collectionRecipeMap, activeId, onSelect, onChanged }) {
  const { t } = useT()
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmoji, setNewEmoji] = useState(DEFAULT_COLLECTION_EMOJI)
  const [busy, setBusy] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editEmoji, setEditEmoji] = useState(DEFAULT_COLLECTION_EMOJI)
  const [editError, setEditError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const activeCollection = collections.find(col => col.id === activeId)
  const editing = activeCollection && editingId === activeCollection.id ? activeCollection : null

  const openEditor = () => {
    setEditingId(activeCollection.id)
    setEditName(activeCollection.name)
    setEditEmoji(activeCollection.emoji || DEFAULT_COLLECTION_EMOJI)
    setEditError('')
    setConfirmingDelete(false)
    setCreating(false)
  }
  const closeEditor = () => { setEditingId(null); setConfirmingDelete(false); setEditError('') }

  // Renaming only touches the collection row: recipes are linked by id, so
  // every recipe in it follows automatically.
  const handleSave = async () => {
    if (!editing || busy) return
    const check = validateCollectionName(editName, collections, editing)
    if (!check.ok) { setEditError(t('collections.error.' + check.error)); return }
    const patch = collectionChanges(editing, { name: check.name, emoji: editEmoji })
    if (!patch) { closeEditor(); return }
    setBusy(true)
    const { error } = await supabase.from('collections').update(patch).eq('id', editing.id)
    setBusy(false)
    if (error) { setEditError(t('collections.error.save')); return }
    closeEditor()
    onChanged?.()
  }

  // Deleting removes the collection and its links only (the link rows cascade);
  // the recipes themselves stay in the cookbook.
  const handleDelete = async () => {
    if (!editing || busy) return
    setBusy(true)
    const { error } = await supabase.from('collections').delete().eq('id', editing.id)
    setBusy(false)
    if (error) { setEditError(t('collections.error.delete')); setConfirmingDelete(false); return }
    closeEditor()
    onSelect(null)
    onChanged?.()
  }

  const handleCreate = async () => {
    const name = newName.trim()
    if (!name || busy) return
    setBusy(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('collections').insert({ user_id: user.id, name, emoji: newEmoji })
      onChanged?.()
    }
    setCreating(false)
    setNewName('')
    setNewEmoji(DEFAULT_COLLECTION_EMOJI)
    setBusy(false)
  }

  if (collections.length === 0 && !creating) {
    return (
      <div style={{ marginBottom: 14 }}>
        <button
          onClick={() => { setCreating(true); setNewName(t('collections.dopamineMenu')); setNewEmoji('✨') }}
          style={{
            padding: '7px 14px', borderRadius: 99, border: '1px dashed var(--line)',
            background: 'none', color: 'var(--charcoal-soft)', fontFamily: 'var(--font-mono)',
            fontSize: 12, cursor: 'pointer',
          }}
        >✨ {t('collections.dopamineMenu')}</button>
      </div>
    )
  }

  return (
    <div style={{ marginBottom: 14 }}>
      {collections.length > 0 && <h2 className="cookbook-collection-title">{t("collections.title")}</h2>}{collections.length > 0 && (
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8 }}>
          {collections.map(col => {
            const count = (collectionRecipeMap[col.id] || new Set()).size
            const isActive = activeId === col.id
            return (
              <button
                key={col.id}
                aria-pressed={isActive} onClick={() => onSelect(isActive ? null : col.id)}
                style={{
                  flexShrink: 0, padding: '6px 12px', borderRadius: 99, cursor: 'pointer',
                  border: `1px solid ${isActive ? 'var(--tomato)' : 'var(--line)'}`,
                  background: isActive ? 'var(--tomato)' : 'var(--card)',
                  color: isActive ? '#fffdf9' : 'var(--charcoal)',
                  fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600,
                  display: 'flex', gap: 5, alignItems: 'center',
                }}
              >
                <span>{col.emoji}</span>
                <span>{col.name}</span>
                {count > 0 && <span style={{ opacity: 0.6, fontSize: 10, fontFamily: 'var(--font-mono)' }}>{count}</span>}
              </button>
            )
          })}
          <button
            onClick={() => { closeEditor(); setCreating(true); setNewName(''); setNewEmoji('📚') }}
            style={{
              flexShrink: 0, padding: '6px 12px', borderRadius: 99,
              border: '1px dashed var(--line)', background: 'none',
              color: 'var(--charcoal-soft)', fontFamily: 'var(--font-mono)', fontSize: 12, cursor: 'pointer',
            }}
          >+</button>
        </div>
      )}

      {activeCollection && !editing && !creating && (
        <button type="button" onClick={openEditor} style={{
          padding: '4px 4px', border: 'none', background: 'none', cursor: 'pointer',
          color: 'var(--tomato-deep)', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
        }}>✎ {t('collections.edit')}</button>
      )}

      {editing && (
        <div role="group" aria-label={t('collections.edit')} style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 10, padding: 12 }}>
          <CollectionForm
            name={editName} setName={value => { setEditName(value); setEditError('') }}
            emoji={editEmoji} setEmoji={setEditEmoji}
            onCreate={handleSave}
            onCancel={closeEditor}
            busy={busy}
            compactPadding
            submitLabel={t('collections.save')}
            nameDisabled={isDopamineMenu(editing)}
          />
          {isDopamineMenu(editing) && <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--charcoal-soft)' }}>{t('collections.dopamineLocked')}</p>}
          {editError && <p role="alert" style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--tomato-deep)' }}>{editError}</p>}
          {!confirmingDelete ? (
            <button type="button" onClick={() => setConfirmingDelete(true)} style={{
              marginTop: 10, padding: '7px 12px', borderRadius: 8, border: '1px solid var(--tomato)',
              background: 'none', color: 'var(--tomato-deep)', fontFamily: 'var(--font-body)', fontSize: 13, cursor: 'pointer',
            }}>{t('collections.delete')}</button>
          ) : (
            <div role="alertdialog" aria-label={t('collections.delete')} style={{ marginTop: 10, padding: 10, borderRadius: 8, background: 'var(--parchment)' }}>
              <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--charcoal)' }}>
                {t('collections.deleteConfirm')(editing.name, collectionRecipeCount(editing, collectionRecipeMap))}
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" disabled={busy} onClick={handleDelete} style={{
                  padding: '7px 12px', borderRadius: 8, border: 'none', background: 'var(--tomato)', color: '#fffdf9',
                  fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 13, cursor: 'pointer', opacity: busy ? 0.6 : 1,
                }}>{t('collections.deleteYes')}</button>
                <button type="button" disabled={busy} onClick={() => setConfirmingDelete(false)} style={{
                  padding: '7px 12px', borderRadius: 8, border: '1px solid var(--line)', background: 'none', color: 'var(--charcoal-soft)',
                  fontFamily: 'var(--font-body)', fontSize: 13, cursor: 'pointer',
                }}>{t('collections.deleteNo')}</button>
              </div>
            </div>
          )}
        </div>
      )}

      {creating && (
        <div style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 10, padding: 12 }}>
          <CollectionForm
            name={newName} setName={setNewName}
            emoji={newEmoji} setEmoji={setNewEmoji}
            onCreate={handleCreate}
            onCancel={() => setCreating(false)}
            busy={busy}
            compactPadding
          />
        </div>
      )}
    </div>
  )
}

const GRID_PLACEHOLDER_COLORS = ['#fde8d8','#e8f3e0','#e0eaf8','#f8e8f0','#f8f3e0','#e8f0f8','#f0e8f8']

export function GridCard({ recipe: r, onClick, cookStat }) {
  const cookCount = cookStat?.count || 0
  const placeholderColor = GRID_PLACEHOLDER_COLORS[r.title.charCodeAt(0) % GRID_PLACEHOLDER_COLORS.length]
  return (
    <div {...pressable(onClick)} style={{ cursor: 'pointer', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--line)', background: 'var(--card)' }}>
      {r.photo_url ? (
        <img src={r.photo_url} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block' }} />
      ) : (
        <div style={{
          width: '100%', aspectRatio: '1', background: placeholderColor,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32,
        }}>{CATEGORY_ICONS[r.category] || '🍽'}</div>
      )}
      <div style={{ padding: '7px 9px 9px' }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 12, color: 'var(--charcoal)',
          overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.3,
        }}>{r.title}</div>
        {cookCount > 0 && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--tomato-deep)', marginTop: 3, fontWeight: 600 }}>×{cookCount}</div>
        )}
      </div>
    </div>
  )
}

function AllergenBadge({ children, diet = false }) {
  return (
    <span style={{
      fontFamily: 'var(--font-mono)', fontSize: 9, borderRadius: 99, padding: '1px 6px',
      color: diet ? 'var(--sage)' : 'var(--charcoal-soft)',
      background: diet ? 'var(--sage-light)' : 'var(--parchment-dim)',
    }}>{children}</span>
  )
}

const iconButtonStyle = { width: 34, height: 34, border: 0, borderRadius: 99, background: 'transparent', color: 'var(--charcoal-soft)', display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0 }
const filterButtonStyle = { minHeight: 38, padding: '0 11px', border: 0, borderRadius: 99, display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }
const sortSelectStyle = { minWidth: 0, flex: 1, height: 36, padding: '0 10px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--charcoal-soft)', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600 }
const toolbarButtonStyle = { width: 44, height: 44, padding: 0, borderRadius: 99, border: '1px solid var(--line)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }
const sheetBackdropStyle = { position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(38, 25, 22, 0.38)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingTop: 40 }
const sheetStyle = { width: '100%', maxWidth: 480, maxHeight: '82dvh', overflowY: 'auto', boxSizing: 'border-box', background: 'var(--card)', borderRadius: '22px 22px 0 0', padding: '10px 20px calc(18px + env(safe-area-inset-bottom))', boxShadow: '0 -12px 40px rgba(55, 23, 18, 0.18)' }
const clearButtonStyle = { flex: 1, minHeight: 44, borderRadius: 12, border: '1px solid var(--line)', background: 'var(--parchment-dim)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontWeight: 700, cursor: 'pointer' }
const showButtonStyle = { flex: 1.5, minHeight: 44, borderRadius: 12, border: 0, background: 'var(--tomato)', color: '#fffdf9', fontFamily: 'var(--font-body)', fontWeight: 700, cursor: 'pointer' }
const selectionBarStyle = {
  position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 'calc(78px + env(safe-area-inset-bottom, 0px))',
  width: 'calc(100% - 32px)', maxWidth: 448, boxSizing: 'border-box', zIndex: 90,
  padding: 12, borderRadius: 14, border: '1px solid var(--line)', background: 'var(--card)', boxShadow: '0 8px 24px rgba(42,36,32,0.18)',
}
const selectionCancelStyle = { minHeight: 46, padding: '8px 14px', borderRadius: 9, border: '1px solid var(--line)', background: 'var(--parchment)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 13, cursor: 'pointer', flexShrink: 0 }
const selectionConfirmStyle = { flex: 1, minWidth: 0, minHeight: 46, padding: '8px 10px', borderRadius: 9, border: 0, background: 'var(--tomato)', color: '#fffdf9', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 13 }
const groupMemberButtonStyle = { width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: 7, border: '1px solid var(--line)', borderRadius: 10, background: 'var(--parchment)', color: 'var(--charcoal)', cursor: 'pointer', boxSizing: 'border-box' }
const ungroupButtonStyle = { width: '100%', minHeight: 44, border: '1px solid var(--tomato)', borderRadius: 10, background: 'none', color: 'var(--tomato-deep)', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 14, cursor: 'pointer' }
const groupSearchInputStyle = { width: '100%', boxSizing: 'border-box', minHeight: 42, padding: '9px 11px', border: '1px solid var(--line)', borderRadius: 9, background: 'var(--parchment)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontSize: 14 }
const confirmAddButtonStyle = { minHeight: 44, border: 0, borderRadius: 10, background: 'var(--tomato)', color: '#fffdf9', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 14, cursor: 'pointer' }
