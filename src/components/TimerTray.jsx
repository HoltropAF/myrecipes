// A slim bar that shows while any timer exists, on every main screen: the soonest
// timer and how many more. Tap it for the full list (name, time left, pause, +1
// minute, stop). It also drives the ringing, so a timer rings wherever you are in
// the app, not only inside Cooking mode.

import { useEffect, useState } from 'react'
import ModalSheet from './ModalSheet'
import { useT } from '../lib/i18n'
import { useBackLayer } from '../lib/useBackLayer'
import { useTimers, remainingOf, ringAlarm } from '../lib/useTimers'
import { timerActions } from '../lib/timerStore'
import { sortedBySoonest } from '../lib/timerLogic'
import { formatDuration } from '../lib/durationParser'
import { isAndroid, androidTimerLink, timerSentence } from '../lib/phoneTimer'
import { notificationsSupported, notifyPermission, notifyEnabled, enableNotifications, disableNotifications, notifyTimerDone } from '../lib/timerNotify'
import '../fun/timers.css'

export default function TimerTray() {
  const { t, lang } = useT()
  const { timers, toggle, addTime, dismiss } = useTimers()
  const [copied, setCopied] = useState('')
  const android = isAndroid()
  const copySentence = async timer => {
    try { await navigator.clipboard.writeText(timerSentence(timer.label, remainingOf(timer), lang)); setCopied(timer.id) } catch { setCopied('') }
  }
  const [open, setOpen] = useState(false)
  const [notifyOn, setNotifyOn] = useState(notifyEnabled)
  const list = sortedBySoonest(timers)
  const sheetOpen = open && list.length > 0
  useBackLayer(sheetOpen, () => setOpen(false), 'timer-tray')

  // Ring (and optionally notify) for timers that just reached zero. Runs on every
  // tick while a timer counts; checkDue marks them so each rings only once.
  useEffect(() => {
    const due = timerActions.checkDue()
    if (!due.length) return
    ringAlarm()
    for (const timer of due) notifyTimerDone(t('fun.timers.tray.doneTitle'), t('fun.timers.done')(timer.label))
  })

  if (list.length === 0) return null

  const first = list[0]
  const finished = remainingOf(first) === 0 && !first.running
  const more = list.length - 1

  const toggleNotify = async () => {
    if (notifyOn) { disableNotifications(); setNotifyOn(false) } else setNotifyOn(await enableNotifications())
  }

  return (
    <>
      <button type="button" className={'mr-tray' + (finished ? ' is-done' : '')} onClick={() => setOpen(true)} aria-label={t('fun.timers.tray.open')}>
        <span aria-hidden="true">{finished ? '⏰' : '⏱'}</span>
        <span className="mr-tray__label">{first.label}</span>
        <b className="mr-tray__time">{finished ? t('cookingMode.timerDone') : formatDuration(remainingOf(first))}</b>
        {more > 0 && <span className="mr-tray__more">{t('fun.timers.tray.more')(more)}</span>}
      </button>
      {sheetOpen && (
        <ModalSheet label={t('fun.timers.tray.title')} onClose={() => setOpen(false)} backdropStyle={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(42,36,32,0.45)', display: 'flex', alignItems: 'flex-end' }}>
          <div className="mr-tray-sheet">
            <div className="mr-tray-sheet__head">
              <h2>{t('fun.timers.tray.title')}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={t('fun.timers.tray.close')}>✕</button>
            </div>
            {notificationsSupported() && notifyPermission() !== 'denied' && (
              <button type="button" className="mr-tray-sheet__notify" aria-pressed={notifyOn} onClick={toggleNotify}>
                <span aria-hidden="true">🔔</span> {notifyOn ? t('fun.timers.tray.notifyOn') : t('fun.timers.tray.notify')}
              </button>
            )}
            {notifyPermission() === 'denied' && <p className="mr-tray-sheet__note">{t('fun.timers.tray.notifyBlocked')}</p>}
            <ul>
              {list.map(timer => {
                const left = remainingOf(timer)
                const done = left === 0 && !timer.running
                return (
                  <li key={timer.id} className={done ? 'is-done' : undefined}>
                    <div className="mr-tray-sheet__name">{timer.label}</div>
                    <b className="mr-tray-sheet__time">{done ? t('cookingMode.timerDone') : formatDuration(left)}</b>
                    <div className="mr-tray-sheet__acts">
                      <button type="button" onClick={() => toggle(timer.id)}>{timer.running ? t('fun.timers.tray.pause') : t('fun.timers.tray.resume')}</button>
                      <button type="button" onClick={() => addTime(timer.id, 60)}>{t('fun.timers.tray.plus')}</button>
                      <button type="button" onClick={() => { dismiss(timer.id); if (list.length === 1) setOpen(false) }}>{t('fun.timers.tray.stop')}</button>
                    </div>
                    {!done && (android
                      ? <a className="mr-tray-sheet__phone" href={androidTimerLink(timer.label, left)}>⏰ {t('fun.timers.tray.addPhone')}</a>
                      : <div className="mr-tray-sheet__phonetext"><span>{timerSentence(timer.label, left, lang)}</span><button type="button" onClick={() => copySentence(timer)}>{copied === timer.id ? t('fun.timers.tray.copied') : t('fun.timers.tray.copy')}</button></div>)}
                  </li>
                )
              })}
            </ul>
            <p className="mr-tray-sheet__note">{t('fun.timers.tray.note')}</p>
          </div>
        </ModalSheet>
      )}
    </>
  )
}
