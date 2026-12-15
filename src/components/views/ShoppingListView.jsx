// The List tab: shopping list grouped by supermarket aisle, with merging of
// duplicate items and a grace period before checked items vanish.

import { useState, useEffect, useMemo, useRef } from 'react'
import { haptic } from '../../lib/haptics'
import { supabase } from '../../lib/supabase'
import { normalizeName, formatAmount } from '../../lib/ingredientParser'
import { classifyAisle, isAlwaysStocked, AISLE_ORDER } from '../../lib/aisles'
import LoadingGyoza from '../LoadingGyoza'
import EmptyState from '../EmptyState'
import SwipeToDelete from '../SwipeToDelete'
import UndoToast from '../UndoToast'
import { buildShareText } from '../../lib/shareList'
import '../../fun/shopping.css'
import { useT } from '../../lib/i18n'
import { createCheckedItemGrace } from '../../lib/checkedItemGrace'

const GROUPING_KEY = 'mr_shopping_grouping_v1'
const AUTO_HIDE_KEY = 'mr_shopping_auto_hide_v1'
const readAutoHide = () => {
  try { return localStorage.getItem(AUTO_HIDE_KEY) === 'true' } catch { return false }
}

export default function ShoppingListView({ userId, isGuest = false, recipes = [], demoItems = [] }) {
  const { t, lang } = useT()
  const nl = lang === 'nl'
  const [autoHide, setAutoHide] = useState(readAutoHide)
  const [hideChecked, setHideChecked] = useState(autoHide)
  const [graceIds, setGraceIds] = useState(new Set())
  const [checkGrace] = useState(() => createCheckedItemGrace(setGraceIds))
  useEffect(() => () => checkGrace.dispose(), [checkGrace])
  const [items, setItems] = useState(() => isGuest ? demoItems.map(item => ({ ...item })) : [])
  const [loaded, setLoaded] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [writeFailed, setWriteFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const writePending = useRef(false)
  const [manualInput, setManualInput] = useState('')
  // Remembered because it's a standing preference about how you shop, not a
  // per-visit choice — but kept local rather than in user_preferences, which is
  // a draft+Save screen and would make this a two-step toggle.
  const [grouping, setGrouping] = useState(() => {
    try {
      const saved = localStorage.getItem(GROUPING_KEY)
      return saved === 'flat' ? 'alpha' : (saved || 'aisle')
    } catch { return 'aisle' }
  })

  const changeGrouping = (next) => {
    setGrouping(next)
    try { localStorage.setItem(GROUPING_KEY, next) } catch { /* storage disabled */ }
  }

  const loading = !isGuest && !loaded && !loadFailed

  useEffect(() => {
    if (isGuest) return
    let cancelled = false
    async function loadList() {
      try {
        const { data, error } = await supabase.from('shopping_list').select('*').order('created_at', { ascending: true })
        if (error) throw error
        if (cancelled) return
        setItems(data || [])
        setLoaded(true)
      } catch {
        if (!cancelled) setLoadFailed(true)
      }
    }
    loadList()
    return () => { cancelled = true }
  }, [isGuest, userId, loadAttempt])

  const saveChange = async (persist, apply) => {
    if (isGuest) {
      apply()
      return
    }
    if (!loaded || writePending.current) return
    writePending.current = true
    setSaving(true)
    setWriteFailed(false)
    try {
      const { data, error } = await persist()
      if (error) throw error
      apply(data)
    } catch {
      setWriteFailed(true)
    } finally {
      writePending.current = false
      setSaving(false)
    }
  }

  const addManualItem = () => {
    const name = manualInput.trim()
    if (!name) return
    const row = { name, amount: null, unit: null, recipe_id: null }
    return saveChange(
      () => supabase.from('shopping_list').insert({ ...row, user_id: userId }).select().single(),
      (data = { ...row, id: 'guest-' + Date.now(), checked: false }) => {
        setItems(prev => [...prev, data])
        setManualInput(current => current === manualInput ? '' : current)
      },
    )
  }

  // Removed rows are remembered for a few seconds so Undo can put them back.
  const [undoRows, setUndoRows] = useState(null)
  const [notice, setNotice] = useState(null)
  const noticeCount = useRef(0)
  const notify = text => setNotice({ id: ++noticeCount.current, text })
  const removeGroup = (ids) => {
    if (!ids.length) return
    const removed = items.filter(item => ids.includes(item.id))
    return saveChange(
      () => supabase.from('shopping_list').delete().in('id', ids),
      () => {
        checkGrace.cancel(ids)
        setItems(prev => prev.filter(item => !ids.includes(item.id)))
        haptic('delete')
        if (removed.length) setUndoRows({ id: Date.now(), rows: removed })
      },
    )
  }

  const undoRemove = () => {
    const rows = undoRows?.rows
    setUndoRows(null)
    if (!rows?.length) return
    return saveChange(
      () => supabase.from('shopping_list').insert(rows).select(),
      (data) => {
        setItems(prev => [...prev, ...(Array.isArray(data) && data.length ? data : rows)])
        notify(t('fun.shopping.restored'))
      },
    )
  }

  const clearChecked = () => { haptic('delete'); return removeGroup(items.filter(item => item.checked).map(item => item.id)) }

  // Share the unchecked items as plain text (the phone's share sheet, else the clipboard).
  const shareList = async () => {
    const text = buildShareText(visibleSections, t('fun.shopping.title'))
    if (!text) { notify(t('fun.shopping.shareEmpty')); return }
    try {
      if (navigator.share) { await navigator.share({ title: t('fun.shopping.title'), text }); notify(t('fun.shopping.shared')) }
      else { await navigator.clipboard.writeText(text); notify(t('fun.shopping.copied')) }
    } catch (error) {
      if (error?.name !== 'AbortError') notify(t('fun.shopping.shareFailed'))
    }
  }

  const setGroupChecked = (ids, checked) => {
    const affected = items.filter(item => ids.includes(item.id) && !!item.checked !== checked)
    if (!affected.length) return
    haptic('tick')
    return saveChange(
      () => supabase.from('shopping_list').update({ checked }).in('id', affected.map(item => item.id)),
      () => {
        if (checked && (autoHide || hideChecked)) {
          checkGrace.begin(ids)
          if (autoHide) setHideChecked(true)
        } else checkGrace.cancel(ids)
        setItems(prev => prev.map(item => ids.includes(item.id) ? { ...item, checked } : item))
      },
    )
  }
  // Group + merge by normalized name. Amounts are totalled *per unit* — mixing
  // "200 g ui" with "2 ui" used to drop the second one entirely.
  const mergedList = useMemo(() => {
    const grouped = {}
    for (const item of items) {
      const key = normalizeName(item.name)
      if (!grouped[key]) {
        grouped[key] = {
          key,
          displayName: item.name,
          byUnit: new Map(),
          ids: [],
          recipeIds: new Set(),
          checked: true,
          aisle: classifyAisle(item.name),
          staple: isAlwaysStocked(key),
          optional: false,
        }
      }
      const g = grouped[key]
      g.ids.push(item.id)
      if (item.recipe_id) g.recipeIds.add(item.recipe_id)
      if (item.recipe_id) {
        const sourceRecipe = recipes.find(recipe => recipe.id === item.recipe_id)
        const sourceIngredient = (sourceRecipe?.ingredients || [])
          .flatMap(group => (group.items || []).map(ingredient => ({ ingredient, groupName: group.name || group.title || '' })))
          .find(({ ingredient }) => normalizeName(ingredient.name) === key)
        const optionalText = `${sourceIngredient?.ingredient?.note || ''} ${sourceIngredient?.groupName || ''}`
        if (sourceIngredient?.ingredient?.optional || /\b(optional|optioneel|facultatief)\b/i.test(optionalText)) g.optional = true
      }
      if (!item.checked) g.checked = false
      const amount = Number(item.amount)
      if (item.amount !== null && Number.isFinite(amount)) {
        const unitKey = item.unit || ''
        g.byUnit.set(unitKey, (g.byUnit.get(unitKey) || 0) + amount)
      }
    }
    return Object.values(grouped).map(g => ({
      ...g,
      amountLabel: [...g.byUnit.entries()]
        .map(([unit, total]) => `${formatAmount(total)}${unit ? ` ${unit}` : ''}`)
        .join(' + '),
    }))
  }, [items, recipes])

  // Sections in the order you walk the shop. Pantry staples are pulled out of
  // their aisle into a dimmed group at the end — "zout" sitting between two
  // things you actually need to buy is noise.
  const sections = useMemo(() => {
    if (grouping === 'alpha') {
      return [{ key: 'all', label: null, rows: [...mergedList].sort((a, b) => a.displayName.localeCompare(b.displayName)), dimmed: false }]
    }
    if (grouping === 'recipe') {
      const byRecipe = new Map()
      for (const row of mergedList) {
        const names = [...row.recipeIds].map(id => recipes.find(recipe => recipe.id === id)?.title).filter(Boolean)
        const label = names.length === 0 ? t('shopping.manualItems') : names.length === 1 ? names[0] : t('shopping.multipleRecipes')
        if (!byRecipe.has(label)) byRecipe.set(label, [])
        byRecipe.get(label).push(row)
      }
      return [...byRecipe.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([label, rows]) => ({ key: label, label, rows: rows.sort((a, b) => a.displayName.localeCompare(b.displayName)), dimmed: false }))
    }
    const staples = mergedList.filter(row => row.staple)
    const rest = mergedList.filter(row => !row.staple)
    const byAisle = new Map()
    for (const row of rest) {
      if (!byAisle.has(row.aisle)) byAisle.set(row.aisle, [])
      byAisle.get(row.aisle).push(row)
    }
    const out = AISLE_ORDER
      .filter(key => byAisle.has(key))
      .map(key => ({ key, label: t(`shopping.aisle.${key}`, key), rows: byAisle.get(key).sort((a, b) => a.displayName.localeCompare(b.displayName)), dimmed: false }))
    if (staples.length > 0) {
      out.push({ key: 'staples', label: t('shopping.aisle.staples'), rows: staples.sort((a, b) => a.displayName.localeCompare(b.displayName)), dimmed: true })
    }
    return out
  }, [mergedList, grouping, recipes, t])

  const recipeTitle = (id) => recipes.find(r => r.id === id)?.title || null

  const checkedCount = items.filter(i => i.checked).length
  const visibleSections = sections
    .map(section => ({ ...section, rows: hideChecked ? section.rows.filter(row => !row.checked || row.ids.some(id => graceIds.has(id))) : section.rows }))
    .filter(section => section.rows.length > 0)

  return (
    <div className="cookbook-page cookbook-shopping">
      <h1 className="cookbook-heading">
        {t('shopping.title')}
      </h1>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input aria-label={t('shopping.addPlaceholder')}
          type="text" value={manualInput} onChange={e => setManualInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addManualItem()}
          placeholder={t('shopping.addPlaceholder')}
          style={{
            flex: 1, minWidth: 0, padding: '11px 13px', borderRadius: 9, border: '1px solid var(--line)',
            background: 'var(--card)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontSize: 15,
          }}
        />
        <button disabled={saving || loading || loadFailed} onClick={addManualItem} style={{
          padding: '0 16px', borderRadius: 9, border: 'none', background: 'var(--tomato-deep)',
          color: 'var(--card)', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 15, cursor: 'pointer',
        }}>{t('shopping.addBtn')}</button>
      </div>

      {writeFailed && <p role="alert">{t('shopping.writeFailed')}</p>}
      {saving && <p role="status">{t('shopping.saving')}</p>}

      {!loading && !loadFailed && (
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {['aisle', 'recipe', 'alpha'].map(mode => (
            <button
              key={mode}
              aria-pressed={grouping === mode} onClick={() => changeGrouping(mode)}
              style={{
                minHeight: 44, padding: '5px 8px', borderRadius: 99, cursor: 'pointer', whiteSpace: 'nowrap',
                border: `1px solid ${grouping === mode ? 'var(--tomato)' : 'var(--line)'}`,
                background: grouping === mode ? 'var(--tomato-deep)' : 'var(--card)',
                color: grouping === mode ? 'var(--card)' : 'var(--charcoal-soft)',
                fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600,
              }}
            >{t(`shopping.grouping.${mode}`)}</button>
          ))}
          <label title={nl ? 'Aangevinkte items na 3 seconden automatisch verbergen' : 'Automatically hide checked items after 3 seconds'} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 44, padding: '5px 6px', marginLeft: 'auto', border: '1px solid var(--line)', borderRadius: 99, background: 'var(--card)', fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--charcoal-soft)', whiteSpace: 'nowrap', cursor: 'pointer' }}>
            <input type="checkbox" checked={autoHide} aria-label={nl ? 'Aangevinkte items na 3 seconden automatisch verbergen' : 'Automatically hide checked items after 3 seconds'} onChange={e => {
              const enabled = e.target.checked
              setAutoHide(enabled); setHideChecked(enabled)
              if (enabled) checkGrace.begin(items.filter(item => item.checked).map(item => item.id))
              else checkGrace.cancel(items.map(item => item.id))
              try { localStorage.setItem(AUTO_HIDE_KEY, String(enabled)) } catch { /* preference remains for this visit */ }
            }} style={{ width: 16, height: 16, margin: 0, flexShrink: 0, accentColor: 'var(--sage)' }} />
            Auto-hide
          </label>
        </div>
      )}

      {loadFailed ? (
        <div>
          <p role="alert">{t('shopping.loadFailed')}</p>
          <button type="button" onClick={() => { setLoadFailed(false); setLoadAttempt(attempt => attempt + 1) }}>{t('shopping.retry')}</button>
        </div>
      ) : loading ? (
        <LoadingGyoza label={t('shopping.loading')} />
      ) : mergedList.length === 0 ? (
        <EmptyState kind="shopping">{t('shopping.emptyState')}</EmptyState>
      ) : (
        <>
          <div className="mr-share-row"><button type="button" onClick={shareList}>↗ {t('fun.shopping.share')}</button></div>
          {checkedCount > 0 && <button type="button" onClick={() => setHideChecked(value => !value)} aria-pressed={hideChecked} style={{ ...checkedActionStyle, marginBottom: 14 }}>
            {nl
              ? `${checkedCount} aangevinkte item${checkedCount === 1 ? '' : 's'} ${hideChecked ? 'tonen' : 'verbergen'}`
              : `${hideChecked ? 'Show' : 'Hide'} ${checkedCount} checked item${checkedCount === 1 ? '' : 's'}`}
          </button>}
          {hideChecked && visibleSections.length === 0 && <div role="status"><Empty>{nl ? 'Alles is aangevinkt. Toon de items om ze terug te zetten.' : 'Everything is checked. Show the items to bring them back.'}</Empty></div>}
          {visibleSections.map(section => (
            <section key={section.key} className="cookbook-shopping-section" style={{ marginBottom: 14 }}>
              {section.label && (
                <div style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10.5, textTransform: 'uppercase',
                  letterSpacing: '0.09em', color: 'var(--charcoal-soft)',
                  marginBottom: 6, opacity: section.dimmed ? 0.7 : 1,
                }}>
                  {section.label}
                  {section.dimmed && (
                    <span style={{ textTransform: 'none', letterSpacing: 0 }}> · {t('shopping.probablyHave')}</span>
                  )}
                </div>
              )}
              <div style={{
                borderTop: '1px solid var(--line)',
                overflow: 'hidden', opacity: section.dimmed ? 0.6 : 1,
              }}>
                {section.rows.map((g, i) => {
                  const sources = [...g.recipeIds].map(recipeTitle).filter(Boolean)
                  return (
                    <SwipeToDelete key={g.key} onDelete={() => removeGroup(g.ids)} hasVisibleAction>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0',
                        borderBottom: i < section.rows.length - 1 ? '1px solid var(--line)' : 'none',
                      }}>
                        <button
                          type="button" role="checkbox" className="cookbook-shopping-check" aria-checked={g.checked} aria-label={g.displayName}
                          disabled={saving}
                          onClick={() => setGroupChecked(g.ids, !g.checked)}
                          style={{
                            width: 44, height: 44, flexShrink: 0, cursor: 'pointer', border: 0, background: 'transparent',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--card)', fontSize: 13,
                          }}
                        ><span key={String(g.checked)} aria-hidden='true' className={'mr-tick' + (g.checked ? ' mr-tick--on' : '')}>{g.checked ? '✓' : ''}</span></button>
                        <div style={{
                          flex: 1, minWidth: 0, fontFamily: 'var(--font-body)', fontSize: 15,
                          color: g.checked ? 'var(--charcoal-soft)' : 'var(--charcoal)',
                          textDecoration: g.checked ? 'line-through' : 'none',
                        }}>
                          <div className="cookbook-shopping-row">
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--tomato-deep)', fontWeight: 600, minWidth: 44, flexShrink: 0, display: 'inline-block' }}>
                              {g.amountLabel || ' '}
                            </span>
                            <span className="cookbook-shopping-item">{g.displayName}{g.optional && <span style={optionalBadgeStyle}>{t("shopping.optional")}</span>}</span>
                          </div>
                          {/* Which recipe put this on the list. recipe_id has
                              been stored since the beginning and never shown. */}
                          {sources.length > 0 && !g.checked && (
                            <div style={{
                              fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--charcoal-soft)',
                              marginTop: 2, marginInlineStart: "calc(var(--shopping-quantity-width) + 8px)", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                              {sources.slice(0, 2).join(' · ')}
                              {sources.length > 2 && ` +${sources.length - 2}`}
                            </div>
                          )}
                        </div>
                        <button
                          type="button" disabled={saving} aria-label={t('shopping.removeItem')(g.displayName)}
                          onClick={() => removeGroup(g.ids)}
                          style={{ width: 44, minHeight: 44, flexShrink: 0, border: 0, background: 'none', color: 'var(--tomato-deep)', cursor: 'pointer' }}
                        ><span aria-hidden="true">×</span></button>
                      </div>
                    </SwipeToDelete>
                  )
                })}
              </div>
            </section>
          ))}

          {checkedCount > 0 && (
            <button type="button" disabled={saving} onClick={clearChecked} style={{ ...checkedActionStyle, color: 'var(--tomato-deep)' }}>
              {nl ? 'Alle aangevinkte items verwijderen' : 'Remove all checked items'}
            </button>
          )}
        </>
      )}
      {undoRows && <UndoToast key={undoRows.id} message={t('fun.shopping.removed')(undoRows.rows.length)} duration={6000} onUndo={undoRemove} onDismiss={() => setUndoRows(null)} />}
      {notice && !undoRows && <UndoToast key={notice.id} message={notice.text} duration={3000} onDismiss={() => setNotice(null)} />}
    </div>
  )
}

function Empty({ children }) {
  return (
    <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--charcoal-soft)', fontSize: 13, textAlign: 'center', padding: '40px 0', lineHeight: 1.6 }}>
      {children}
    </div>
  )
}

const optionalBadgeStyle = {
  flexShrink: 0, padding: '2px 7px', borderRadius: 99,
  border: '1px solid color-mix(in srgb, var(--tomato) 40%, var(--line))',
  background: 'color-mix(in srgb, var(--tomato) 8%, var(--card))',
  color: 'var(--tomato-deep)', fontFamily: 'var(--font-mono)', fontSize: 9.5, fontWeight: 600,
}
const checkedActionStyle = { width: '100%', minHeight: 44, padding: '11px 12px', borderRadius: 9, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--charcoal-soft)', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, cursor: 'pointer' }
