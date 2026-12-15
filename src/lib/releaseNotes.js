// What's new, shown in Settings > What's new. One entry per release; each
// feature line is its own key so parallel changes touch different lines.
// A null line is a feature that has not shipped yet and is simply not shown.

export const RELEASE_NOTES = [
  {
    version: '1.0.44',
    date: '2026-12-15',
    items: {
      foundation: { en: 'Fun & motion: soft animations, haptics, confetti for milestones, drawn empty states, December snow and a few hidden surprises. Each can be switched off in Settings, and nothing moves when Reduce Motion is on.', nl: 'Plezier & beweging: zachte animaties, trillingen, confetti bij mijlpalen, getekende lege schermen, sneeuw in december en een paar verborgen verrassingen. Alles kan uit bij Instellingen, en niets beweegt als Minder beweging aan staat.' },
      cookingMode: null,
      timers: null,
      scaler: null,
      surprise: null,
      streak: null,
      swipe: null,
      shopping: null,
      flip: null,
      seasons: { en: 'Seasonal touches (all behind the Seasonal switch, off in Reduce Motion): snow, New Year fireworks, hearts for favourites in Valentine’s week, a Halloween bat, a hidden Easter egg, Pancake Day loading text, King’s Day and Sinterklaas greetings, and an optional birthday in your profile (kept on this device).', nl: 'Seizoenstouches (allemaal achter de schakelaar Seizoenstouches, uit bij Minder beweging): sneeuw, nieuwjaarsvuurwerk, hartjes bij favorieten in de Valentijnsweek, een Halloween-vleermuis, een verborgen paasei, pannenkoeken in de laadtekst, groeten op Koningsdag en Sinterklaas en een optionele verjaardag in je profiel (blijft op dit apparaat).' },
    },
  },
]

/** The notes for one language, newest release first, shipped lines only. */
export function releaseNotesFor(lang) {
  const key = lang === 'nl' ? 'nl' : 'en'
  return RELEASE_NOTES.map(release => ({
    version: release.version,
    date: release.date,
    lines: Object.values(release.items).filter(Boolean).map(item => item[key]),
  })).filter(release => release.lines.length > 0)
}
