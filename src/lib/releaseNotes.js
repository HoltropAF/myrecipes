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
      surprise: { en: 'Surprise me: a dice button on the Recipes tab rolls a random recipe, optionally from one collection, category or tag, with a reroll. With Reduce Motion the pick just appears.', nl: 'Verras me: een dobbelsteenknop op het tabblad Recepten gooit een willekeurig recept, eventueel uit één collectie, categorie of tag, met opnieuw gooien. Met Minder beweging verschijnt de keuze gewoon.' },
      streak: null,
      swipe: null,
      shopping: null,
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
