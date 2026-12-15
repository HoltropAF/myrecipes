const en = {
  done: (name) => `${name} is done`,
  dismiss: 'Dismiss',
  startTimer: (text) => `Start a timer for ${text}`,
  running: (text) => `Timer for ${text} is running`,
  background: 'Timers follow the clock, so they stay right even if your phone sleeps. A locked phone may still stay silent until you wake it, so keep an eye on the screen. Cooking mode keeps the screen on to help.',
}
const nl = {
  done: (name) => `${name} is klaar`,
  dismiss: 'Sluiten',
  startTimer: (text) => `Start een timer voor ${text}`,
  running: (text) => `Timer voor ${text} loopt`,
  background: 'Timers volgen de klok, dus ze kloppen ook als je telefoon slaapt. Een vergrendelde telefoon kan toch stil blijven tot je hem wakker maakt, dus houd het scherm in de gaten. De kookmodus houdt het scherm aan om te helpen.',
}
export default { en, nl }
