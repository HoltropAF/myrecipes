// "Surprise me": a slot-machine roll that picks a recipe, optionally narrowed to
// a collection, category or tag. With Reduce Motion (or animations off) the pick
// appears at once with a fade instead of rolling.

import { useEffect, useMemo, useRef, useState } from 'react'
import ModalSheet from './ModalSheet'
import EmptyState from './EmptyState'
import { useT } from '../lib/i18n'
import { useFunPrefs } from '../lib/funPrefs'
import { haptic } from '../lib/haptics'
import { filterPool, pickOne, rollFrames, frameDelays, facetOptions } from '../lib/surprise'
import { CATEGORY_ICONS } from '../lib/categories'
import '../fun/surprise.css'

// The recipe's picture next to the result (or its category icon when there is none).
function SurprisePhoto({ recipe }) {
  return recipe.photo_url
    ? <img className="mr-surprise-photo" src={recipe.photo_url} alt="" referrerPolicy="no-referrer" onError={event => { event.currentTarget.style.display = 'none' }} />
    : <span className="mr-surprise-photo mr-surprise-photo--none" aria-hidden="true">{CATEGORY_ICONS[recipe.category] || '🍽'}</span>
}

export function SurpriseButton({ onClick, disabled }) {
  const { t } = useT()
  return (
    <button type="button" className="mr-surprise-open" onClick={onClick} disabled={disabled}
      aria-label={t('fun.surprise.open')} title={t('fun.surprise.open')}>
      <span aria-hidden="true">🎲</span> {t('fun.surprise.open')}
    </button>
  )
}

export default function SurpriseSheet({ recipes, collections = [], collectionRecipeMap = {}, onSelect, onClose }) {
  const { t } = useT()
  const { mode } = useFunPrefs()
  const [filters, setFilters] = useState({ collectionId: '', category: '', tag: '' })
  const [shown, setShown] = useState(null)   // what the reel currently displays
  const [result, setResult] = useState(null) // the settled pick
  const [rolling, setRolling] = useState(false)
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const pool = useMemo(() => filterPool(recipes, filters, collectionRecipeMap), [recipes, filters, collectionRecipeMap])
  const facets = useMemo(() => facetOptions(recipes), [recipes])

  const roll = () => {
    timers.current.forEach(clearTimeout)
    const winner = pickOne(pool, result?.id)
    if (!winner) return
    if (mode !== 'full') { setShown(winner); setResult(winner); setRolling(false); return }
    const frames = rollFrames(pool, winner, 12)
    const delays = frameDelays(frames.length)
    setRolling(true); setResult(null)
    let at = 0
    frames.forEach((frame, i) => {
      at += delays[i]
      timers.current.push(setTimeout(() => {
        setShown(frame)
        haptic('tick')
        if (i === frames.length - 1) { setResult(winner); setRolling(false); haptic('save') }
      }, at))
    })
  }

  const set = key => event => { setFilters(f => ({ ...f, [key]: event.target.value })); setResult(null); setShown(null) }

  return (
    <ModalSheet label={t('fun.surprise.title')} onClose={onClose} backdropStyle={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(42,36,32,0.6)', display: 'flex', alignItems: 'flex-end' }}>
      <div className="mr-surprise-sheet">
        <div className="mr-surprise-head">
          <h2>{t('fun.surprise.title')}</h2>
          <button type="button" onClick={onClose} aria-label={t('fun.surprise.close')}>✕</button>
        </div>
        <div className="mr-surprise-filters">
          {collections.length > 0 && (
            <label>{t('fun.surprise.collection')}
              <select value={filters.collectionId} onChange={set('collectionId')}>
                <option value="">{t('fun.surprise.any')}</option>
                {collections.map(col => <option key={col.id} value={col.id}>{col.emoji ? col.emoji + ' ' : ''}{col.name}</option>)}
              </select>
            </label>
          )}
          <label>{t('fun.surprise.category')}
            <select value={filters.category} onChange={set('category')}>
              <option value="">{t('fun.surprise.any')}</option>
              {facets.categories.map(category => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          {facets.tags.length > 0 && (
            <label>{t('fun.surprise.tag')}
              <select value={filters.tag} onChange={set('tag')}>
                <option value="">{t('fun.surprise.any')}</option>
                {facets.tags.map(tag => <option key={tag} value={tag}>{tag}</option>)}
              </select>
            </label>
          )}
        </div>

        {pool.length === 0 ? (
          <EmptyState kind="search" titleKey="fun.surprise.emptyTitle">{t('fun.surprise.emptyBody')}</EmptyState>
        ) : (
          <>
            <div className={'mr-surprise-reel' + (rolling ? ' is-rolling' : '')} aria-live="polite" aria-atomic="true">
              {shown
                ? (rolling
                  ? <div key="rolling"><span className="mr-surprise-title">{shown.title}</span></div>
                  : <div key={shown.id} className="mr-pop mr-surprise-result">
                      <SurprisePhoto recipe={shown} />
                      <div><span className="mr-surprise-title">{shown.title}</span>{shown.category && <span className="mr-surprise-meta">{shown.category}</span>}</div>
                    </div>)
                : <span className="mr-surprise-meta">{t('fun.surprise.ready')(pool.length)}</span>}
            </div>
            <div className="mr-surprise-actions">
              <button type="button" className="mr-surprise-roll" onClick={roll} disabled={rolling}>
                {rolling ? t('fun.surprise.rolling') : result ? t('fun.surprise.again') : t('fun.surprise.roll')}
              </button>
              {result && !rolling && <button type="button" className="mr-surprise-go" onClick={() => onSelect(result)}>{t('fun.surprise.open_recipe')}</button>}
            </div>
          </>
        )}
      </div>
    </ModalSheet>
  )
}
