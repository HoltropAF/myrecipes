// The top of Settings > Data: what is stored where, in plain words and numbers,
// and a way to clear what only lives on this device. Nothing here ever deletes
// anything in your account; recipes are deleted in the cookbook, one by one.

import { useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import { useT } from '../lib/i18n'
import { isOnDevice } from '../lib/supabase'
import { readNotebook } from '../lib/notebookPreferences'
import { loadBirthday, clearBirthday } from '../lib/birthday'
import { getTimersSnapshot, timerActions } from '../lib/timerStore'
import '../fun/data.css'

const DEVICE_KEYS = ['mr_fun_v1', 'mr_card_hint_v1', 'mr_wakelock_v1', 'mr_timer_notify_v1', 'mr_cook_pos_v1', 'mr_secret_theme_v1', 'mr_easter_found_v1']

export default function DataOverview({ recipes = [], scope }) {
  const { t } = useT()
  const [confirm, setConfirm] = useState(false)
  const notebook = readNotebook(scope)
  const listItems = notebook.recipeIds.length + notebook.foodItems.length + notebook.almostReady.length
  const timers = Object.keys(getTimersSnapshot().timers).length

  const clearDevice = () => {
    clearBirthday()
    for (const id of Object.keys(getTimersSnapshot().timers)) timerActions.dismiss(id)
    try {
      localStorage.removeItem('mr-notebook-v1:' + scope)
      localStorage.removeItem('mr-tonight-figure-v1:' + scope)
      DEVICE_KEYS.forEach(key => localStorage.removeItem(key))
    } catch { /* storage off: nothing was kept */ }
    window.location.reload()
  }

  return (
    <div className="mr-data">
      <div className="mr-data__tiles">
        <div><b>{recipes.length}</b><span>{t('fun.data.recipes')}</span></div>
        <div><b>{recipes.filter(recipe => recipe.photo_url).length}</b><span>{t('fun.data.photos')}</span></div>
        <div><b>{listItems}</b><span>{t('fun.data.listItems')}</span></div>
      </div>
      {isOnDevice() ? <p>{t('fun.data.allOnDevice')}</p> : <>
        <h3>{t('fun.data.inAccount')}</h3>
        <p>{t('fun.data.inAccountText')}</p>
        <h3>{t('fun.data.onDevice')}</h3>
        <p>{t('fun.data.onDeviceText')(loadBirthday() !== null, timers)}</p>
        <p className="mr-data__note">{t('fun.data.neverCloud')}</p>
        <button type="button" className="mr-data__clear" onClick={() => setConfirm(true)}>{t('fun.data.clearDevice')}</button>
      </>}
      {confirm && (
        <ConfirmDialog title={t('fun.data.clearTitle')} body={t('fun.data.clearBody')} confirmLabel={t('fun.data.clearConfirm')} cancelLabel={t('fun.dialogs.cancel')} danger
          onConfirm={clearDevice} onCancel={() => setConfirm(false)} />
      )}
    </div>
  )
}
