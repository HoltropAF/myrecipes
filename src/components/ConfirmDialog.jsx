// The one small pop-up style: a centred card with side margins (the page stays
// visible around it), a title, one short line and one row of buttons. Used for
// confirmations; anything lighter uses an Undo bar or a quiet banner instead.

import ModalSheet from './ModalSheet'
import '../fun/dialog.css'

export default function ConfirmDialog({ title, body, confirmLabel, cancelLabel, danger = false, onConfirm, onCancel, busy = false, children }) {
  return (
    <ModalSheet label={title} onClose={onCancel} backdropStyle={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(42,36,32,0.45)', display: 'grid', placeItems: 'center', padding: '0 22px' }}>
      <div className="mr-dialog mr-pop">
        <h2 className="mr-dialog__title">{title}</h2>
        {body && <p className="mr-dialog__body">{body}</p>}
        {children}
        <div className="mr-dialog__actions">
          <button type="button" className="mr-dialog__btn" onClick={onCancel} disabled={busy}>{cancelLabel}</button>
          <button type="button" className={'mr-dialog__btn mr-dialog__btn--primary' + (danger ? ' is-danger' : '')} onClick={onConfirm} disabled={busy}>{confirmLabel}</button>
        </div>
      </div>
    </ModalSheet>
  )
}
