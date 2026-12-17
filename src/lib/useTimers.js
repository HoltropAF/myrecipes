import { useState, useEffect, useSyncExternalStore } from 'react'
import { getFunPrefs } from './funPrefs'
import { timerActions, subscribeTimers, getTimersSnapshot } from './timerStore'

// Several timers at once — rice, oven and sauce — since one recipe step almost
// never maps to one thing you're waiting on. They live in timerStore.js, outside
// any screen, so they keep running when you leave Cooking mode, and each one
// stores the wall-clock time it ends at rather than a counter (see timerLogic.js).

export { remainingOf } from './timerLogic'

export function useTimers() {
  const { timers } = useSyncExternalStore(subscribeTimers, getTimersSnapshot, getTimersSnapshot)
  const [, tick] = useState(0)
  const anyRunning = Object.values(timers).some(timer => timer.running)
  // Re-render twice a second while something is counting, so clocks stay fresh.
  useEffect(() => {
    if (!anyRunning) return
    const interval = setInterval(() => tick(n => n + 1), 500)
    return () => clearInterval(interval)
  }, [anyRunning])
  return { timers, start: timerActions.start, toggle: timerActions.toggle, addTime: timerActions.addTime, dismiss: timerActions.dismiss }
}

// A short double beep plus a vibration. No audio file to ship, and it works
// from a user gesture chain because the timer was started by a tap.
export function ringAlarm() {
  try {
    // The alarm's buzz follows the Haptics switch (not Reduce Motion: it is a
    // reminder you asked for, not decoration). Sound is left to the phone's mute.
    if (getFunPrefs().haptics) navigator.vibrate?.([300, 150, 300])
  } catch { /* unsupported */ }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    for (const offset of [0, 0.45]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 880
      osc.type = 'sine'
      gain.gain.setValueAtTime(0.0001, now + offset)
      gain.gain.exponentialRampToValueAtTime(0.25, now + offset + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.35)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + offset)
      osc.stop(now + offset + 0.4)
    }
    setTimeout(() => ctx.close().catch(() => {}), 1200)
  } catch { /* audio blocked — the vibration and the visual state still fire */ }
}
