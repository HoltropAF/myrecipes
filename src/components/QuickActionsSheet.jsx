// The no-gesture path for a recipe card: favourite it or add it to collections.

import ModalSheet from './ModalSheet'
import { useT } from '../lib/i18n'
import '../fun/swipe.css'

export default function QuickActionsSheet({ recipe, collections, collectionRecipeMap, onToggleFavourite, onToggleCollection, onClose }) {
  const { t } = useT()
  return (
    <ModalSheet label={t('fun.swipe.menuFor')(recipe.title)} onClose={onClose} backdropStyle={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(42,36,32,0.6)', display: 'flex', alignItems: 'flex-end' }}>
      <div className="mr-quick-sheet">
        <h2>{recipe.title}</h2>
        <button type="button" className="mr-quick-row" onClick={() => { onToggleFavourite(recipe); onClose() }}>
          <span aria-hidden="true">♥</span>{recipe.wishlist ? t('fun.swipe.removeFav') : t('fun.swipe.addFav')}
        </button>
        <h3>{t('fun.swipe.collections')}</h3>
        {collections.length === 0 && <p style={{ font: '13px var(--font-body)', color: 'var(--charcoal-soft)' }}>{t('fun.swipe.noCollections')}</p>}
        {collections.map(col => (
          <button key={col.id} type="button" className="mr-quick-row" aria-pressed={(collectionRecipeMap[col.id] || new Set()).has(recipe.id)}
            onClick={() => { onToggleCollection(recipe, col); onClose() }}>
            <span aria-hidden="true">{col.emoji || '🗂'}</span>{col.name}
          </button>
        ))}
        <button type="button" className="mr-quick-row" onClick={onClose}>{t('fun.swipe.close')}</button>
      </div>
    </ModalSheet>
  )
}
