const en = {
  tray: { open: 'Show all timers', title: 'Timers', close: 'Close', more: (n) => `+${n} more`, pause: 'Pause', resume: 'Resume', plus: '+1 min', stop: 'Stop', doneTitle: 'Timer done', notify: 'Notify me when a timer ends', notifyOn: 'Notifications on (tap to turn off)', addPhone: 'Add to phone timer', copy: 'Copy', copied: 'Copied', notifyBlocked: 'Notifications are blocked in your browser settings.', note: 'A web app can only show a notification or make a sound while its page is still alive in the background. If the phone locks and the page is closed you may hear nothing until you open the app again. For long timers, also set one in your phone’s clock app.' },
  done: (name) => `${name} is done`,
  dismiss: 'Dismiss',
  startTimer: (text) => `Start a timer for ${text}`,
  running: (text) => `Timer for ${text} is running`,
  background: 'Timers follow the clock, so they stay right even if your phone sleeps. A locked phone may still stay silent until you wake it, so keep an eye on the screen. Cooking mode keeps the screen on to help.',
}
const nl = {
  tray: { open: 'Toon alle timers', title: 'Timers', close: 'Sluiten', more: (n) => `+${n} meer`, pause: 'Pauze', resume: 'Hervatten', plus: '+1 min', stop: 'Stop', doneTitle: 'Timer klaar', notify: 'Meld het als een timer afloopt', notifyOn: 'Meldingen aan (tik om uit te zetten)', addPhone: 'Zet in telefoontimer', copy: 'Kopieer', copied: 'Gekopieerd', notifyBlocked: 'Meldingen zijn geblokkeerd in de instellingen van je browser.', note: 'Een web-app kan alleen een melding tonen of geluid maken zolang de pagina nog op de achtergrond leeft. Als de telefoon vergrendelt en de pagina wordt gesloten, hoor je misschien niets tot je de app weer opent. Zet bij lange timers er ook een in de klok-app van je telefoon.' },
  done: (name) => `${name} is klaar`,
  dismiss: 'Sluiten',
  startTimer: (text) => `Start een timer voor ${text}`,
  running: (text) => `Timer voor ${text} loopt`,
  background: 'Timers volgen de klok, dus ze kloppen ook als je telefoon slaapt. Een vergrendelde telefoon kan toch stil blijven tot je hem wakker maakt, dus houd het scherm in de gaten. De kookmodus houdt het scherm aan om te helpen.',
}
export default { en, nl }
