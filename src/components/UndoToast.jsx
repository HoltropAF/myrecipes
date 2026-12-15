// Small toast with an Undo button that disappears after a few seconds.

import { useEffect, useRef } from 'react'
import { useT } from '../lib/i18n'

export default function UndoToast({ message, onUndo, onDismiss, duration = 5000 }) {
  const { t } = useT()
  // Held in a ref so a new onDismiss identity from the parent doesn't restart
  // the auto-dismiss timer — the toast used to outlive the 5s undo window.
  const dismissRef = useRef(onDismiss)
  useEffect(() => { dismissRef.current = onDismiss }, [onDismiss])

  useEffect(() => {
    const timer = setTimeout(() => dismissRef.current?.(), duration)
    return () => clearTimeout(timer)
  }, [duration])

  return (
    <div role="status" className="mr-toast" style={{
      position: 'fixed', bottom: 'calc(78px + env(safe-area-inset-bottom, 0px))', left: 16, right: 16, zIndex: 70,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      background: 'var(--charcoal)', color: 'var(--parchment)', borderRadius: 12, padding: '12px 16px',
      boxShadow: '0 6px 20px rgba(0,0,0,0.25)', maxWidth: 480, margin: '0 auto',
    }}>
      <span style={{ fontFamily: 'var(--font-body)', fontSize: 14 }}>{message}</span>
      {onUndo && (
        <button
          onClick={onUndo}
          style={{ background: 'none', border: 'none', color: 'var(--tomato-deep)', fontWeight: 700, fontFamily: 'var(--font-body)', fontSize: 14, cursor: 'pointer', flexShrink: 0 }}
        >{t('app.undo')}</button>
      )}
    </div>
  )
}
