// "Log it", tapped three times. The first tap saves the cook (once). The screen
// then stays for a moment so further taps can count; they never save or undo
// anything. With surprises switched off the screen closes at once, as before.

import { useEffect, useRef, useState } from 'react'
import { eggsAllowed, playEgg } from './eggs'

const WINDOW_MS = 1200

export function useThiefTaps(save, detail) {
  const [logged, setLogged] = useState(false)
  const state = useRef({ taps: 0, busy: false, finish: null, timer: null })

  // Closing the screen some other way still runs what had to happen after saving.
  useEffect(() => {
    const s = state.current
    return () => { clearTimeout(s.timer); const finish = s.finish; s.finish = null; finish?.() }
  }, [])

  function wait() {
    const s = state.current
    clearTimeout(s.timer)
    s.timer = setTimeout(() => {
      const finish = s.finish
      s.finish = null
      s.taps = 0
      setLogged(false)
      finish?.()
    }, WINDOW_MS)
  }

  function steal() {
    if (state.current.taps === 3) playEgg('thief', detail())
  }

  async function tap() {
    const s = state.current
    s.taps += 1
    if (s.finish) { steal(); wait(); return }
    if (s.busy) return
    s.busy = true
    const finish = await save()
    s.busy = false
    if (!finish) { s.taps = 0; return }
    if (!eggsAllowed()) { s.taps = 0; finish(); return }
    s.finish = finish
    setLogged(true)
    steal()
    wait()
  }

  return { tap, logged }
}
