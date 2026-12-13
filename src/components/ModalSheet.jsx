import { useLayoutEffect, useRef } from 'react'

export default function ModalSheet({ label, onClose, backdropStyle, children }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    const trigger = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger?.isConnected) trigger.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={event => {
        event.preventDefault()
        onClose()
      }}
      style={{ position: 'fixed', inset: 0, margin: 0, width: '100%', height: '100%', maxWidth: 'none', maxHeight: 'none', padding: 0, border: 0, background: 'transparent', boxSizing: 'border-box' }}
    >
      <div style={backdropStyle} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
        {children}
      </div>
    </dialog>
  )
}
