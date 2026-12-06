// Info tab of a recipe: description, time, servings, tags, allergens and cook stats.

import { useEffect, useState } from 'react'
import { ALLERGEN_LABELS, DIET_TAGS } from '../../lib/recipeTags'
import { useT } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'
import { DEMO_COOK_LOG } from '../../lib/demoData'
import { useBackLayer } from '../../lib/useBackLayer'

export default function InfoTab({ recipe, variants, activeVariant, onVariantChange, isGuest = false }) {
  const { t, lang } = useT()
  const nl = lang === 'nl'
  const [record, setRecord] = useState(null)
  const [logCount, setLogCount] = useState(() => isGuest ? DEMO_COOK_LOG.filter(entry => entry.recipe_id === recipe.id).length : 0)
  const isLogged = logCount > 0
  const allergens = Array.isArray(recipe.allergen_tags) ? recipe.allergen_tags : []
  const allergenNames = allergens.map(tag => t('allergens.' + tag, ALLERGEN_LABELS[tag] || tag))
  const diets = DIET_TAGS.filter(diet => recipe[diet.field] === true)
  const halloumiSwap = /halloumi/i.test(recipe.notes || '') && Array.isArray(recipe.ingredients)
    && recipe.ingredients.some(group => group?.items?.some(item => /serrano/i.test(item?.name || '')))
  const activeVariantPhoto = activeVariant !== 'main' ? (variants || []).find(v => v.id === activeVariant)?.photo_url : null
  const photoUrl = activeVariantPhoto || recipe.photo_url
  useBackLayer(!!record, () => setRecord(null), 'recipe-record')

  useEffect(() => {
    if (isGuest) return
    let cancelled = false
    supabase.from('cook_log').select('*', { count: 'exact', head: true }).eq('recipe_id', recipe.id).then(({ count }) => {
      if (!cancelled) setLogCount(count || 0)
    })
    return () => { cancelled = true }
  }, [recipe.id, isGuest])

  return (
    <div>
      {photoUrl ? (
        <div style={{ position: 'relative', marginBottom: 12 }}>
          <img src={photoUrl} alt="" style={{ display: 'block', width: '100%', height: 185, borderRadius: 12, objectFit: 'cover' }} />
          {isLogged && <LoggedStamp />}
        </div>
      ) : (
        <div style={{ width: '100%', height: 140, borderRadius: 12, marginBottom: 16, background: 'var(--parchment-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, color: 'var(--charcoal-soft)' }}>🍽</div>
      )}

      <section style={summaryCardStyle}>
        <h2 style={summaryTitleStyle}>{recipe.title}</h2>
        <p style={summaryDescriptionStyle}>{recipe.tagline || 'A saved recipe from your cookbook.'}</p>
        <div style={factsStyle}>
          <Fact value={recipe.total_minutes || '—'} label="min total" />
          <Fact value={recipe.servings || '—'} label="servings" />
          <Fact value={logCount} label={logCount === 1 ? 'time logged' : 'times logged'} />
        </div>
        <details style={dietDetailsStyle}>
          <summary style={dietSummaryStyle}>
            <strong>{nl ? 'Dieet en allergenen' : 'Diet & allergens'}</strong>
            <span style={dietSummaryTagsStyle}>{allergenNames.length ? allergenNames.join(' · ') : (nl ? 'Geen gedetecteerd' : 'None detected')}</span>
          </summary>
          {activeVariant !== 'main' && <p style={sheetCopyStyle}>{nl ? 'Deze informatie hoort bij het originele recept.' : 'These tags describe the original recipe.'}</p>}
          <p style={sheetCopyStyle}><strong>{nl ? 'Gedetecteerd' : 'Detected'}</strong>{' '}{allergenNames.length ? allergenNames.join(', ') : (nl ? 'Geen allergenen gedetecteerd' : 'No allergens detected')}</p>
          {diets.length > 0 && <p style={sheetCopyStyle}><strong>{nl ? 'Dieet' : 'Diet'}</strong>{' '}{diets.map(diet => t('diet.' + diet.key, diet.label)).join(', ')}</p>}
          <p style={sheetCopyStyle}>{nl ? 'Tags worden automatisch bepaald. Controleer bij allergieën altijd de ingrediënten en etiketten.' : 'Tags are detected automatically. For allergies, always check ingredients and package labels.'}</p>
          {halloumiSwap && <p style={sheetCopyStyle}><strong>{nl ? 'Makkelijke vervanging' : 'Easy swap'}</strong>{' '}{nl ? 'Vervang serrano door halloumi via Ingrediënten.' : 'Replace serrano with halloumi in Ingredients.'}</p>}
        </details>
        {variants.length > 0 && <RecordButton onClick={() => setRecord('variants')} icon={<VariantCluster />}>
          {variants.length} {nl ? (variants.length === 1 ? 'variant' : 'varianten') : (variants.length === 1 ? 'variant' : 'variants')} ›
        </RecordButton>}
      </section>

      {record && (
        <RecordSheet title={nl ? 'Receptvarianten' : 'Recipe variants'} onClose={() => setRecord(null)}>
              <p style={sheetCopyStyle}>Complete alternative versions with their own ingredients and steps.</p>
              <div style={{ display: 'grid', gap: 8 }}>
                <VersionButton active={activeVariant === 'main'} onClick={() => { onVariantChange('main'); setRecord(null) }}>Original recipe</VersionButton>
                {variants.map(v => <VersionButton key={v.id} active={activeVariant === v.id} onClick={() => { onVariantChange(v.id); setRecord(null) }}>{v.label}</VersionButton>)}
                {variants.length === 0 && <p style={sheetCopyStyle}>No recipe variants are currently recorded.</p>}
              </div>
        </RecordSheet>
      )}
    </div>
  )
}

function RecordButton({ icon, onClick, children }) {
  return <button onClick={onClick} style={recordButtonStyle}>{icon}<b>{children}</b></button>
}

function LoggedStamp() {
  return <span aria-label="Logged" style={stampStyle}>
    <i style={{ ...stampStarsStyle, top: 9 }}>★ ★ ★</i>
    <b style={stampBannerStyle}>LOGGED</b>
    <i style={{ ...stampStarsStyle, bottom: 8 }}>★ ★ ★</i>
  </span>
}

function VariantCluster() { return <span style={{ ...clusterStyle, width: 49, height: 37 }} aria-hidden="true"><span style={{ ...sealStyle, width: 26, height: 26, left: 1, top: 7 }}><ForkIcon /></span><span style={{ ...sealStyle, width: 26, height: 26, left: 21, top: 1, background: 'var(--parchment-dim)' }}><LeafIcon /></span></span> }
const Icon = ({ children }) => <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
function ForkIcon() { return <Icon><path d="M7 4v5c0 2 2 3 5 3s5 1 5 3v5"/><path d="m14 17 3 3 3-3M17 4v4"/></Icon> }
function LeafIcon() { return <Icon><path d="M5 18C5 9 11 5 20 5c0 9-5 14-13 14"/><path d="M7 17c3-3 6-5 10-7"/></Icon> }

function RecordSheet({ title, onClose, children }) {
  return (
    <div onClick={e => e.target === e.currentTarget && onClose()} style={sheetOverlayStyle}>
      <section style={sheetStyle}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ margin: 0, color: 'var(--tomato-deep)', fontFamily: 'var(--font-display)', fontSize: 20 }}>{title}</h2>
          <button aria-label="Close record" onClick={onClose} style={closeStyle}>×</button>
        </header>
        {children}
      </section>
    </div>
  )
}

function VersionButton({ active, onClick, children }) {
  return <button onClick={onClick} style={{ ...versionButtonStyle, background: active ? 'var(--tomato)' : 'var(--parchment-dim)', color: active ? '#fffdf9' : 'var(--charcoal)' }}>{children}</button>
}

function Fact({ value, label }) {
  return <div style={factStyle}><b style={{ color: 'var(--tomato-deep)', fontFamily: 'var(--font-display)', fontSize: 17 }}>{value}</b><small style={{ color: 'var(--charcoal-soft)', fontFamily: 'var(--font-mono)', fontSize: 8, textTransform: 'uppercase' }}>{label}</small></div>
}

const summaryCardStyle = { padding: 14, border: '1px solid var(--line)', borderRadius: 12, background: 'var(--card)', boxShadow: '0 4px 14px rgba(70,35,35,.06)' }
const summaryTitleStyle = { margin: 0, color: 'var(--tomato-deep)', fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600 }
const summaryDescriptionStyle = { margin: '5px 0 0', color: 'var(--charcoal-soft)', fontFamily: 'var(--font-mono)', fontSize: 11, lineHeight: 1.45 }
const factsStyle = { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 7, marginTop: 12 }
const factStyle = { minHeight: 48, padding: '8px 5px', borderRadius: 9, background: 'var(--parchment-dim)', display: 'grid', placeItems: 'center', alignContent: 'center' }
const recordButtonStyle = { height: 54, minWidth: 0, padding: '6px 8px', border: 0, borderRadius: 9, background: 'var(--parchment-dim)', color: 'var(--tomato-deep)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, cursor: 'pointer', fontFamily: 'var(--font-display)', fontSize: 13, whiteSpace: 'nowrap' }
const sheetOverlayStyle = { position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'flex-end', padding: 14, background: 'rgba(48,30,31,.38)', backdropFilter: 'blur(2px)' }
const sheetStyle = { width: '100%', maxHeight: '72dvh', overflowY: 'auto', padding: 18, borderRadius: '17px 17px 11px 11px', background: 'var(--card)', boxShadow: '0 15px 40px rgba(50,25,26,.3)' }
const closeStyle = { width: 30, height: 30, border: 0, background: 'transparent', color: 'var(--tomato-deep)', fontSize: 24, cursor: 'pointer' }
const sheetCopyStyle = { margin: '0 0 12px', color: 'var(--charcoal-soft)', fontFamily: 'var(--font-mono)', fontSize: 11, lineHeight: 1.5 }
const versionButtonStyle = { width: '100%', padding: '11px 13px', border: '1px solid var(--line)', borderRadius: 9, cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600 }
const stampStyle = { position: 'absolute', zIndex: 2, right: 22, bottom: -18, width: 62, height: 62, display: 'grid', placeItems: 'center', border: '3px solid var(--tomato-deep)', borderRadius: '50%', background: 'rgba(255,253,249,.86)', boxShadow: 'inset 0 0 0 2px #fffaf3, inset 0 0 0 4px var(--tomato-deep), 0 4px 12px rgba(64,27,31,.18)', color: 'var(--tomato-deep)', transform: 'rotate(-11deg)', opacity: .9 }
const stampStarsStyle = { position: 'absolute', left: 12, right: 12, display: 'flex', justifyContent: 'space-around', fontFamily: 'Georgia, serif', fontSize: 7, lineHeight: 1, fontWeight: 700 }
const stampBannerStyle = { position: 'absolute', zIndex: 3, left: -7, right: -7, top: 20, height: 20, display: 'grid', placeItems: 'center', borderTop: '2px solid var(--tomato-deep)', borderBottom: '2px solid var(--tomato-deep)', background: '#fffaf3', boxShadow: '0 -2px 0 #fffaf3, 0 2px 0 #fffaf3', fontFamily: 'var(--font-mono)', fontSize: 10.5, lineHeight: 1, fontWeight: 900, letterSpacing: '.035em', maskImage: 'linear-gradient(90deg, transparent 0, #000 16%, #000 84%, transparent 100%)' }
const clusterStyle = { position: 'relative', display: 'block', width: 48, height: 36, flex: '0 0 auto', transform: 'scale(.72)', transformOrigin: 'center' }
const sealStyle = { position: 'absolute', width: 23, height: 23, display: 'grid', placeItems: 'center', padding: 3, boxSizing: 'border-box', border: '1px solid var(--tomato-deep)', borderRadius: '50%', background: 'var(--card)' }

const dietDetailsStyle = { margin: '18px 0 8px', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }
const dietSummaryStyle = { cursor: 'pointer', padding: '10px 0', color: 'var(--charcoal)', fontSize: 13, overflowWrap: 'anywhere' }
const dietSummaryTagsStyle = { marginInlineStart: 8, color: 'var(--charcoal-soft)', fontWeight: 400 }
