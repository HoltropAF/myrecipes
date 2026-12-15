// The small cheerful messages of the Fun & motion features, kept out of App.jsx:
// anything announced from elsewhere (secret unlock, logo tap, seasons), the Konami
// code, and the milestone celebrations. Returns the message to show and a setter
// to clear it; App renders it as a toast.

import { useEffect, useState } from 'react'
import { burstConfetti } from './confetti'
import { canPlayEffect } from './funPrefs'
import { evaluateMilestone } from './milestones'
import { weeklyStreak } from './streak'
import { todayLocalISO } from './dateUtils'
import { announce, createSequenceMatcher } from './secrets'

export function useFunEvents({ t, isGuest, userId, recipesLoaded, recipeCount, collectionsLoaded, collectionCount, cookDates }) {
  // A small cheerful message (milestone, secret, logo). One at a time.
  const [funNotice, setFunNotice] = useState(null)

  // Messages announced from elsewhere (secret unlock, logo tap).
  useEffect(() => {
    const onAnnounce = event => setFunNotice({ id: Date.now(), text: event.detail?.message })
    window.addEventListener('mr-announce', onAnnounce)
    return () => window.removeEventListener('mr-announce', onAnnounce)
  }, [])

  // Konami code: harmless, keyboard only, and ignored while typing in a field.
  useEffect(() => {
    const match = createSequenceMatcher()
    const onKey = event => {
      const el = event.target
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (match(event.key)) {
        burstConfetti({ count: 36, shapes: ['🥟'] })
        setFunNotice({ id: Date.now(), text: t('fun.foundation.secret.konami') })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [t])

  // Milestones: shown once each, remembered on this device. The first look
  // only records where you already are (see milestones.js).
  useEffect(() => {
    if (isGuest || !userId || !recipesLoaded) return
    const key = 'mr_milestones_v1_' + userId
    let state
    try { state = JSON.parse(localStorage.getItem(key)) || {} } catch { state = {} }
    const checks = [['recipes', recipeCount]]
    if (collectionsLoaded) checks.push(['collections', collectionCount])
    if (cookDates) checks.push(['streak', weeklyStreak(cookDates, todayLocalISO()).streak])
    let message = null
    for (const [kind, count] of checks) {
      const result = evaluateMilestone(state, kind, count)
      state = result.state
      if (result.celebrate && !message) {
        message = kind === 'streak' ? t('fun.foundation.milestone.streak')(result.celebrate) : t('fun.foundation.milestone.' + kind + '.' + result.celebrate)
      }
    }
    try { localStorage.setItem(key, JSON.stringify(state)) } catch { /* storage disabled: may repeat next visit */ }
    if (message && canPlayEffect('celebration')) {
      burstConfetti()
      announce(message)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuest, userId, recipesLoaded, recipeCount, collectionsLoaded, collectionCount, cookDates])

  return [funNotice, setFunNotice]
}
