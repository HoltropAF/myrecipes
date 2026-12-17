// Quick "I cooked this" sheet: pick a recipe, rate it and save to cook_log.

import { useState, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { todayLocalISO } from '../lib/dateUtils'
import CookLogForm from './CookLogForm'

export default function QuickLogCook({ recipes, onClose, onLogged }) {
  const { t } = useT()
  const [step, setStep] = useState('pick') // 'pick' | 'log'
  const [query, setQuery] = useState('')
  const [selectedRecipe, setSelectedRecipe] = useState(null)
  const [date, setDate] = useState(todayLocalISO)
  const [thumbs, setThumbs] = useState(null)
  const [notes, setNotes] = useState('')
  const [variantLabel, setVariantLabel] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const filtered = useMemo(() => {
    if (!query.trim()) return recipes.slice(0, 8)
    const q = query.trim().toLowerCase()
    return recipes.filter(r => r.title.toLowerCase().includes(q)).slice(0, 8)
  }, [recipes, query])

  const pickRecipe = (r) => {
    setSelectedRecipe(r)
    setStep('log')
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    const { data: userData } = await supabase.auth.getUser()
    const user_id = userData?.user?.id
    if (!user_id) {
      setError(t('cookLog.notSignedIn'))
      setSaving(false)
      return null
    }

    const { error: insertError } = await supabase.from('cook_log').insert({
      user_id,
      recipe_id: selectedRecipe.id,
      cooked_date: date,
      thumbs,
      notes: notes.trim() || null,
      variant_label: variantLabel || null,
    })
    setSaving(false)
    if (insertError) {
      setError(t('cookLog.saveError'))
      return null
    }
    return () => onLogged?.()
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(42,36,32,0.4)',
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    }} onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 480, background: 'var(--parchment)', borderRadius: '20px 20px 0 0',
          padding: '20px 20px calc(20px + env(safe-area-inset-bottom, 0px))', maxHeight: '85vh', overflowY: 'auto',
        }}
      >
        <div style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--line)', margin: '0 auto 16px' }} />

        {step === 'pick' && (
          <>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600, color: 'var(--tomato-deep)', marginBottom: 14 }}>
              {t('quickLog.whichRecipe')}
            </h2>
            <input aria-label={t('quickLog.searchPlaceholder')}
              autoFocus
              type="text" value={query} onChange={e => setQuery(e.target.value)}
              placeholder={t('quickLog.searchPlaceholder')}
              style={{
                width: '100%', padding: '11px 13px', borderRadius: 9, border: '1px solid var(--line)',
                background: 'var(--card)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontSize: 15,
                marginBottom: 14, boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filtered.length === 0 && (
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--charcoal-soft)', textAlign: 'center', padding: '20px 0' }}>
                  {t('quickLog.noMatch')}
                </div>
              )}
              {filtered.map(r => (
                <button
                  key={r.id} onClick={() => pickRecipe(r)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', borderRadius: 10,
                    border: '1px solid var(--line)', background: 'var(--card)', cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  {r.photo_url && <img src={r.photo_url} alt="" style={{ width: 36, height: 36, borderRadius: 7, objectFit: 'cover' }} />}
                  <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, color: 'var(--charcoal)' }}>{r.title}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 'log' && selectedRecipe && (
          <>
            <button onClick={() => setStep('pick')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--tomato-deep)', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 13, marginBottom: 10, display: 'block' }}>
              {t('quickLog.changeRecipe')}
            </button>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600, color: 'var(--tomato-deep)', marginBottom: 14 }}>
              {selectedRecipe.title}
            </h2>

            <CookLogForm
              date={date} setDate={setDate}
              variants={selectedRecipe.variants || []}
              variantLabel={variantLabel} setVariantLabel={setVariantLabel}
              thumbs={thumbs} setThumbs={setThumbs}
              notes={notes} setNotes={setNotes}
              onSave={handleSave} saving={saving} error={error}
              size="sheet"
              recipeTitle={selectedRecipe.title}
            />
          </>
        )}
      </div>
    </div>
  )
}

