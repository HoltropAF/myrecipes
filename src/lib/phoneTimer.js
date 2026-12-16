// Helpers for handing a timer to the phone's own clock app. Only Android can open
// the clock with a time already set (an intent link); everywhere else we give a
// plain sentence to copy. A web app cannot start the phone's timer by itself.

export function isAndroid(userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  return /Android/i.test(userAgent || '')
}

/** "8 minutes", "1 hour 10 minutes", "45 seconds" (English) or the Dutch equivalents. */
export function durationWords(totalSeconds, lang = 'en') {
  const seconds = Math.max(1, Math.round(totalSeconds))
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60
  const nl = lang === 'nl'
  const unit = (n, one, many) => `${n} ${n === 1 ? one : many}`
  const parts = []
  if (h) parts.push(unit(h, nl ? 'uur' : 'hour', nl ? 'uur' : 'hours'))
  if (m) parts.push(unit(m, nl ? 'minuut' : 'minute', nl ? 'minuten' : 'minutes'))
  if (!h && !m) parts.push(unit(s, nl ? 'seconde' : 'second', nl ? 'seconden' : 'seconds'))
  else if (s && !h) parts.push(unit(s, nl ? 'seconde' : 'second', nl ? 'seconden' : 'seconds'))
  return parts.join(' ')
}

/** The sentence shown (and copied) where the clock app cannot be opened directly. */
export function timerSentence(label, seconds, lang = 'en') {
  const words = durationWords(seconds, lang)
  return lang === 'nl' ? `Zet deze timer in je klok-app: ${words}` : `Set this timer in your clock app: ${words}`
}

/** An Android intent link that opens the clock app's timer screen with the time and name filled in. */
export function androidTimerLink(label, seconds) {
  const length = Math.min(86400, Math.max(1, Math.round(seconds)))
  const message = encodeURIComponent(String(label || '').slice(0, 60))
  return `intent:#Intent;action=android.intent.action.SET_TIMER;i.android.intent.extra.alarm.LENGTH=${length};S.android.intent.extra.alarm.MESSAGE=${message};B.android.intent.extra.alarm.SKIP_UI=false;end`
}
