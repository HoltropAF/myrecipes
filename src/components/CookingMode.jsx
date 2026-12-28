// Full-screen, step-by-step cooking mode with timers, temperature conversion
// and a wake lock so the screen stays on.

import { useState, useMemo, useCallback, useEffect } from 'react'
import ModalSheet from './ModalSheet'
import { useBackLayer } from '../lib/useBackLayer'
import { readPosition, writePosition } from '../lib/cookingPosition'
import { formatIngredientRow } from '../lib/ingredientParser'
import '../fun/cooking.css'
import { convertStepTemperatures } from '../lib/unitConverter'
import Scene from './Scene'
import { useT } from '../lib/i18n'
import { useThiefTaps } from '../lib/useThiefTaps'
import { playEgg } from '../lib/eggs'
import { supabase } from '../lib/supabase'
import { todayLocalISO } from '../lib/dateUtils'
import { detectDurationSeconds, findDurations, formatDuration } from '../lib/durationParser'
import '../fun/timers.css'
import { useTimers, remainingOf } from '../lib/useTimers'
import { useWakeLock } from '../lib/useWakeLock'
import { wakeLockPreferred, saveWakeLockPreferred } from '../lib/wakeLockPref'

const POSITION_KEY = 'mr_cook_pos_v1'
function loadPositions() { try { return JSON.parse(localStorage.getItem(POSITION_KEY)) || {} } catch { return {} } }
function savePosition(recipeId, index) { try { localStorage.setItem(POSITION_KEY, JSON.stringify(writePosition(loadPositions(), recipeId, index))) } catch { /* storage disabled */ } }

export default function CookingMode({ recipe, steps, ingredients = [], unitSystem, onClose, onLogged, initialIndex = 0, onProgress }) {
  const { t } = useT()

  const flatSteps = useMemo(() => {
    const out = []
    for (const group of steps || []) {
      for (const item of group.items || []) {
        out.push({ ...item, section: group.group })
      }
    }
    return out
  }, [steps])

  // Where you were: the position kept by the recipe screen, else the one saved on
  // this device (so leaving cooking mode or reloading does not lose your place).
  const [index, setIndex] = useState(() => {
    const start = initialIndex > 0 ? initialIndex : readPosition(loadPositions(), recipe.id, flatSteps.length)
    return Math.max(0, Math.min(start, flatSteps.length - 1))
  })
  function goTo(index) { setIndex(index); onProgress?.(index); savePosition(recipe.id, index) }
  const [showIngredients, setShowIngredients] = useState(false)
  useBackLayer(showIngredients, () => setShowIngredients(false), 'cooking-ingredients')

  // End-screen state
  const [showEndScreen, setShowEndScreen] = useState(false)
  const [endNotes, setEndNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // Nobody wants to wipe their hands to wake the screen mid-recipe.
  const [keepAwake, setKeepAwake] = useState(wakeLockPreferred)
  useWakeLock(!showEndScreen && keepAwake)

  const { timers, start, toggle, addTime, dismiss } = useTimers()

  // Tap a duration in the step text to time just that. Several can run at once.
  const startInlineTimer = (id, text, seconds) => {
    const label = (current?.section ? current.section + ' · ' : '') + text
    if (timers[id]) toggle(id)
    else start(id, label, seconds)
  }

  const current = flatSteps[index]
  const isLast = index === flatSteps.length - 1
  const isFirst = index === 0

  // A step's timer is either one the author set explicitly, or a duration we
  // spotted in the text. Most existing recipes have no timer_seconds at all —
  // the wizard only started writing it recently.
  const stepSeconds = useMemo(() => {
    if (!current) return null
    return current.timer_seconds || detectDurationSeconds(current.content) || null
  }, [current])

  const stepTimerId = current?.id ? `step_${current.id}` : `step_${index}`
  const stepTimer = timers[stepTimerId]
  const stepRemaining = stepTimer ? remainingOf(stepTimer) : stepSeconds

  const startStepTimer = useCallback(() => {
    const label = current?.section || `${t('cookingMode.stepLabel')} ${index + 1}`
    start(stepTimerId, label, stepSeconds)
    if (index < flatSteps.length - 1) { setIndex(index + 1); onProgress?.(index + 1) }
  }, [current, flatSteps.length, index, start, stepSeconds, stepTimerId, t, onProgress])

  // Timers from other steps that are still counting — the whole point of
  // running several at once.
  const activeTimers = Object.values(timers)

  const goNext = () => goTo(Math.min(index + 1, flatSteps.length - 1))
  const goBack = () => goTo(Math.max(index - 1, 0))

  // Arrow keys change step; Escape closes the ingredient list, else leaves.
  useEffect(() => {
    const onKey = event => {
      if (event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return
      if (event.key === 'ArrowRight') goTo(Math.min(index + 1, flatSteps.length - 1))
      else if (event.key === 'ArrowLeft') goTo(Math.max(index - 1, 0))
      else if (event.key === 'Escape' && !showIngredients) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, flatSteps.length, showIngredients])

  // A horizontal swipe on the step changes it; vertical scrolling is untouched.
  const [swipeStart, setSwipeStart] = useState(null)
  const onSwipeStart = event => setSwipeStart({ x: event.touches[0].clientX, y: event.touches[0].clientY })
  const onSwipeEnd = event => {
    if (!swipeStart) return
    const dx = event.changedTouches[0].clientX - swipeStart.x
    const dy = event.changedTouches[0].clientY - swipeStart.y
    setSwipeStart(null)
    if (Math.abs(dx) < 70 || Math.abs(dy) > 50) return
    if (dx < 0) goNext(); else goBack()
  }

  const getUserId = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    return user?.id || null
  }

  // Saves the cook and hands back what closes the screen, or null if it failed.
  const handleLogCook = async () => {
    setSaving(true)
    setError(null)
    const userId = await getUserId()
    if (!userId) {
      setError(t('cookLog.notSignedIn'))
      setSaving(false)
      return null
    }
    const { error: insertError } = await supabase.from('cook_log').insert({
      recipe_id: recipe.id,
      user_id: userId,
      notes: endNotes.trim() || null,
      cooked_date: todayLocalISO(),
    })
    setSaving(false)
    if (insertError) {
      setError(t('cookLog.saveError'))
      return null
    }
    savePosition(recipe.id, 0)
    onLogged?.()
    return onClose
  }
  const thief = useThiefTaps(handleLogCook, () => ({ title: recipe.title, text: t('fun.eggs.mine') }))

  const handleSaveToNotes = async () => {
    setSaving(true)
    setError(null)
    const existing = recipe.notes || ''
    const separator = existing ? '\n\n—\n' : ''
    const { error: updateError } = await supabase
      .from('recipes')
      .update({ notes: existing + separator + endNotes.trim(), updated_at: new Date().toISOString() })
      .eq('id', recipe.id)
    setSaving(false)
    if (updateError) {
      setError(t('cookLog.saveError'))
      return
    }
    onClose()
  }

  if (flatSteps.length === 0) {
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--parchment)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <div style={{ fontFamily: 'var(--font-body)', color: 'var(--charcoal-soft)' }}>{t('cookingMode.noSteps')}</div>
        <button onClick={onClose} style={closeBtnStyle}>{t('cookingMode.backToRecipe')}</button>
      </div>
    )
  }

  // End screen — shown after the last "Done" press
  if (showEndScreen) {
    return (
      <div style={{
        minHeight: '100dvh', background: 'var(--cook-bg)', colorScheme: 'dark', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '32px 24px', gap: 20,
      }}>
        <Scene name="steamer" size={230} />
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: 'var(--cook-ink)', textAlign: 'center' }}>
          {t('cookingMode.endTitle')}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'rgba(253,248,240,0.75)', textAlign: 'center' }}>
          {t('cookingMode.endHint')}
        </div>
        <textarea aria-label={t('cookingMode.notesPlaceholder')}
          value={endNotes}
          onChange={e => setEndNotes(e.target.value)}
          placeholder={t('cookingMode.notesPlaceholder')}
          rows={4}
          style={{
            width: '100%', maxWidth: 440, padding: '12px 14px', borderRadius: 10,
            border: '1px solid rgba(253,248,240,0.2)', background: 'rgba(253,248,240,0.07)',
            color: 'var(--cook-ink)', fontFamily: 'var(--font-body)', fontSize: 14,
            resize: 'none', lineHeight: 1.5,
          }}
        />
        {error && (
          <div style={{
            width: '100%', maxWidth: 440, padding: '10px 14px', borderRadius: 10,
            background: 'rgba(217,79,58,0.15)', border: '1px solid var(--tomato)',
            color: 'var(--cook-ink)', fontFamily: 'var(--font-body)', fontSize: 13, textAlign: 'center',
          }}>{error}</div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 440 }}>
          <button
            onClick={thief.tap} aria-disabled={saving || thief.logged}
            style={{
              padding: '14px 0', borderRadius: 12, border: 'none', cursor: saving ? 'default' : 'pointer',
              background: 'var(--tomato)', color: '#fffdf9', fontFamily: 'var(--font-body)',
              fontWeight: 700, fontSize: 15, opacity: saving ? 0.6 : 1,
            }}
          >{thief.logged ? t('fun.eggs.logged') : saving ? t('cookingMode.saving') : t('cookingMode.logCook')}</button>
          {endNotes.trim() && !thief.logged && (
            <button
              onClick={handleSaveToNotes} disabled={saving}
              style={{
                padding: '13px 0', borderRadius: 12, border: '1px solid rgba(253,248,240,0.25)', cursor: saving ? 'default' : 'pointer',
                background: 'none', color: 'var(--cook-ink)', fontFamily: 'var(--font-body)',
                fontWeight: 600, fontSize: 14, opacity: saving ? 0.6 : 1,
              }}
            >{saving ? t('cookingMode.saving') : t('cookingMode.saveToNotes')}</button>
          )}
          <button
            onClick={onClose} disabled={saving}
            style={{
              padding: '13px 0', borderRadius: 12, border: 'none', cursor: saving ? 'default' : 'pointer',
              background: 'none', color: 'rgba(253,248,240,0.75)', fontFamily: 'var(--font-body)',
              fontWeight: 600, fontSize: 14,
            }}
          >{t('cookingMode.skip')}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="cookbook-cooking">
      {/* Header */}
      <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--cook-ink)', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, cursor: 'pointer', opacity: 0.8 }}>
          {t('cookingMode.exit')}
        </button>
        <button type="button" className="mr-cook-ingredients" onClick={() => setShowIngredients(true)}>{t('fun.cooking.ingredients')}</button>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, opacity: 0.6 }} aria-live="polite">
          {index + 1} / {flatSteps.length}
        </div>
      </div>

      <div className="mr-awake">
        <span id="mr-awake-label">{t('fun.cooking.screenOn')}</span>
        <button type="button" role="switch" aria-checked={keepAwake} aria-labelledby="mr-awake-label" className="mr-awake__switch"
          onClick={() => { const next = !keepAwake; setKeepAwake(next); saveWakeLockPreferred(next) }}><span aria-hidden="true" /></button>
      </div>

      {/* Progress bar */}
      <div style={{ display: 'flex', gap: 4, padding: '0 20px 8px' }}>
        {flatSteps.map((_, i) => (
          <div key={i} style={{
            flex: 1, height: 4, borderRadius: 2,
            background: i <= index ? 'var(--tomato)' : 'rgba(253,248,240,0.15)',
          }} />
        ))}
      </div>

      {activeTimers.filter(timer => remainingOf(timer) === 0).map(timer => (
        <div key={timer.id} className="mr-timer-banner mr-toast" role="alert">
          <span aria-hidden="true" className="mr-wiggle" style={{ display: 'inline-block' }}>⏰</span>
          <span>{t('fun.timers.done')(timer.label)}</span>
          <button type="button" onClick={() => dismiss(timer.id)}>{t('fun.timers.dismiss')}</button>
        </div>
      ))}

      {activeTimers.length > 0 && (
        <div style={{ padding: '10px 20px 4px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(253,248,240,0.75)', marginBottom: 7 }}>Currently cooking</div>
          <div style={{ display: 'grid', gap: 7 }}>
            {activeTimers.map(timer => {
              const left = remainingOf(timer)
              const done = left === 0
              return <div key={timer.id} style={{ padding: '10px 12px', borderRadius: 12, border: `1px solid ${done ? 'var(--tomato)' : 'rgba(253,248,240,0.25)'}`, background: done ? 'rgba(193,67,47,.22)' : 'rgba(253,248,240,.06)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 13 }}>{timer.label}</span>
                <b style={{ fontFamily: 'var(--font-mono)', fontSize: 15 }}>{done ? t('cookingMode.timerDone') : formatDuration(left)}</b>
                <button onClick={() => toggle(timer.id)} style={timerActionStyle}>{timer.running ? t('cookingMode.pause') : 'Resume'}</button>
                <button onClick={() => addTime(timer.id, 60)} style={timerActionStyle}>+1</button>
                <button onClick={() => dismiss(timer.id)} aria-label={t('cookingMode.dismissTimer')} style={timerActionStyle}>×</button>
              </div>
            })}
          </div>
        </div>
      )}

      {activeTimers.length > 0 && <div className="mr-timer-note" style={{ padding: '0 20px' }}>{t('fun.timers.background')}</div>}

      {/* Step content */}
      <div className="cookbook-cooking-step mr-in" key={current.id || index} onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd}>
        {activeTimers.length > 0 && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase', opacity: .75, marginBottom: 10 }}>Next step</div>}
        {current.section && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#ee9a86', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
            {current.section}
          </div>
        )}
        <div className="cookbook-cooking-text" style={{ marginBottom: stepSeconds ? 28 : 0 }}>
          <StepText text={convertStepTemperatures(current.content, unitSystem)} stepKey={current.id || index} timers={timers} onTimer={startInlineTimer} t={t} />
        </div>
        {current.image_url && (
          // Step photos are links to the recipe site's own pictures: no referrer
          // is sent (some sites refuse hotlinked images otherwise), and a link
          // that no longer works simply hides.
          <img
            key={current.id} src={current.image_url} alt="" loading="lazy" referrerPolicy="no-referrer"
            onError={e => { e.currentTarget.style.display = 'none' }}
            style={{ display: 'block', width: '100%', maxWidth: 420, maxHeight: '32dvh', objectFit: 'cover', borderRadius: 12, marginTop: 18, marginBottom: stepSeconds ? 10 : 0 }}
          />
        )}

        {stepSeconds && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 44, fontWeight: 700,
              color: stepTimer && stepRemaining === 0 ? 'var(--tomato)' : 'var(--cook-ink)',
            }}>
              {formatDuration(stepRemaining ?? stepSeconds)}
            </div>

            {/* The timer wasn't set by the author — say so, so a wrong guess is
                obviously a guess rather than something the recipe promised. */}
            {!current.timer_seconds && !stepTimer && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'rgba(253,248,240,0.75)' }}>
                {t('cookingMode.detectedTimer')}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                onClick={() => (stepTimer ? toggle(stepTimerId) : startStepTimer())}
                style={{
                  padding: '10px 22px', borderRadius: 99, border: 'none', cursor: 'pointer',
                  background: stepTimer?.running ? 'rgba(253,248,240,0.15)' : 'var(--tomato)',
                  color: stepTimer?.running ? 'var(--cook-ink)' : '#fffdf9',
                  fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 14,
                }}
              >
                {stepTimer?.running
                  ? t('cookingMode.pause')
                  : stepTimer && stepRemaining === 0
                    ? t('cookingMode.restart')
                    : t('cookingMode.startTimer')}
              </button>
              {stepTimer && (
                <button
                  onClick={() => addTime(stepTimerId, 60)}
                  style={{
                    padding: '10px 14px', borderRadius: 99, cursor: 'pointer',
                    border: '1px solid rgba(253,248,240,0.25)', background: 'none',
                    color: 'var(--cook-ink)', fontFamily: 'var(--font-mono)', fontSize: 13,
                  }}
                >{t('cookingMode.addMinute')}</button>
              )}
            </div>
          </div>
        )}
      </div>

      {showIngredients && (
        <ModalSheet label={t('fun.cooking.ingredientsTitle')} onClose={() => setShowIngredients(false)} backdropStyle={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(42,36,32,0.6)', display: 'flex', alignItems: 'flex-end' }}>
          <div className="mr-cook-sheet">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>{t('fun.cooking.ingredientsTitle')}</h2>
              <button type="button" onClick={() => setShowIngredients(false)} aria-label={t('fun.cooking.close')} style={{ background: 'none', border: 0, minWidth: 44, minHeight: 44, fontSize: 18, color: 'var(--charcoal-soft)', cursor: 'pointer' }}>✕</button>
            </div>
            {ingredients.length === 0 && <p>{t('fun.cooking.noIngredients')}</p>}
            {ingredients.map((group, gi) => (
              <div key={gi}>
                {group.group && <h3>{group.group}</h3>}
                <ul>{(group.items || []).map((item, ii) => <li key={item.id || ii}>{formatIngredientRow(item)}</li>)}</ul>
              </div>
            ))}
          </div>
        </ModalSheet>
      )}

      {/* Nav buttons */}
      <div className="cookbook-cooking-nav">
        <button onClick={goBack} disabled={isFirst} style={{ ...navBtnStyle, opacity: isFirst ? 0.3 : 1 }}>{t('cookingMode.back')}</button>
        {isLast ? (
          <button onClick={() => { savePosition(recipe.id, 0); setShowEndScreen(true); playEgg('highfive', { text: t('fun.eggs.cooked') }) }} style={{ ...primaryNavBtnStyle, flex: 2 }}>{t('cookingMode.done')}</button>
        ) : (
          <button onClick={goNext} style={{ ...primaryNavBtnStyle, flex: 2 }}>{t('cookingMode.next')}</button>
        )}
      </div>
    </div>
  )
}

// Step text with each duration turned into a tappable timer chip.
function StepText({ text, stepKey, timers, onTimer, t }) {
  const parts = []
  let cursor = 0
  for (const found of findDurations(text)) {
    if (found.start < cursor) continue
    if (found.start > cursor) parts.push(text.slice(cursor, found.start))
    const id = `inline_${stepKey}_${found.start}`
    const timer = timers[id]
    const running = !!timer?.running
    parts.push(
      <button key={id} type="button" className="mr-timer-chip" aria-pressed={running}
        aria-label={running ? t('fun.timers.running')(found.text) : t('fun.timers.startTimer')(found.text)}
        onClick={() => onTimer(id, found.text, found.seconds)}>
        <span aria-hidden="true">⏱</span>{timer ? formatDuration(remainingOf(timer)) : found.text}
      </button>
    )
    cursor = found.end
  }
  if (cursor < text.length) parts.push(text.slice(cursor))
  return parts
}

const navBtnStyle = {
  flex: 1, padding: '14px 0', borderRadius: 12, border: '1px solid rgba(253,248,240,0.25)',
  background: 'none', color: 'var(--cook-ink)', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 15, cursor: 'pointer',
}
const primaryNavBtnStyle = {
  padding: '14px 0', borderRadius: 12, border: 'none',
  background: 'var(--tomato)', color: '#fffdf9', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 15, cursor: 'pointer',
}
const closeBtnStyle = {
  padding: '10px 18px', borderRadius: 10, border: '1px solid var(--line)', background: 'var(--card)',
  color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, cursor: 'pointer',
}
const timerActionStyle = { padding: '4px 5px', border: 0, background: 'transparent', color: 'var(--cook-ink)', fontFamily: 'var(--font-mono)', fontSize: 10, cursor: 'pointer' }
