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
      shopping: { en: 'Shopping list: a pop when you tick an item, Undo after removing items (or clearing the checked ones), and a Share list button that sends the unchecked items as text.', nl: 'Boodschappenlijst: een plopje als je iets afvinkt, Ongedaan maken na het verwijderen van items (of het wissen van afgevinkte) en een knop Lijst delen die de niet-afgevinkte items als tekst verstuurt.' },
      flip: null,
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
