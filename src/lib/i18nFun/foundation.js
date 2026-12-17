// Texts for the "Fun & motion" foundation. Each feature adds its own file next
// to this one; i18n.js merges them under t('fun.<file name>.…').

const en = {
  group: 'Fun & motion',
  groupHint: 'Small touches that make the app feel alive. All of them are optional.',
  animations: 'Animations',
  animationsHint: 'Soft fades, slides and presses.',
  haptics: 'Haptics',
  hapticsHint: 'A short buzz on a tick, save, delete or favourite. Not on every phone.',
  celebrations: 'Celebrations',
  celebrationsHint: 'Confetti and cheerful messages for milestones.',
  seasonal: 'Seasonal touches',
  seasonalHint: 'Gentle snow from December through January.',
  reduceMotion: 'Reduce motion',
  reduceMotionHint: 'Everything fades instead of moving, and confetti, snow and haptics stay off.',
  systemReduced: 'Your device already asks for reduced motion, so nothing here moves.',
  empty: {
    recipes: 'A blank page, a hungry cook',
    collection: 'An empty shelf, for now',
    search: ['Nothing found. Not even a dumpling.', 'The gyoza looked everywhere.', 'No luck. The gyoza is still searching.'],
    shopping: 'Nothing to buy. Lovely.',
    cook: 'No cooks yet',
  },
  loading: ['Stirring the pot…', 'Warming up the kitchen…', 'Folding the dumplings…', 'Sharpening the knives…', 'Tasting for salt…'],
  milestone: {
    recipes: {
      1: 'Your first recipe! The cookbook has begun. 🥟',
      10: '10 recipes. A proper collection is forming.',
      25: '25 recipes. This is a real cookbook now.',
      50: '50 recipes. Impressive shelf you have there.',
      100: '100 recipes! A whole library of dinners. 🎉',
    },
    collections: { 1: 'Your first collection. Nicely sorted.' },
    streak: (weeks) => `${weeks} weeks in a row of cooking. Keep the flame going! 🔥`,
  },
  secret: {
    unlocked: 'Secret accent unlocked: Truffle. Find it under Settings → App.',
    already: 'You already found the secret accent.',
    konami: 'Konami code! Here are some dumplings. 🥟',
    logo: ['Hello there!', 'Careful, it is hot!', 'Dinner is served.'],
  },
  accentTruffle: 'Truffle',
}

const nl = {
  group: 'Plezier & beweging',
  groupHint: 'Kleine details waardoor de app levendiger voelt. Alles is optioneel.',
  animations: 'Animaties',
  animationsHint: 'Zachte overgangen, glijders en indrukken.',
  haptics: 'Trillingen',
  hapticsHint: 'Een kort tikje bij afvinken, opslaan, verwijderen of favoriet maken. Niet op elke telefoon.',
  celebrations: 'Feestjes',
  celebrationsHint: 'Confetti en vrolijke berichten bij mijlpalen.',
  seasonal: 'Seizoenstouches',
  seasonalHint: 'Zachte sneeuw van december tot en met januari.',
  reduceMotion: 'Minder beweging',
  reduceMotionHint: 'Alles verschijnt met een fade in plaats van te bewegen, en confetti, sneeuw en trillingen blijven uit.',
  systemReduced: 'Je apparaat vraagt al om minder beweging, dus hier beweegt niets.',
  empty: {
    recipes: 'Een leeg blad, een hongerige kok',
    collection: 'Een lege plank, voor nu',
    search: ['Niets gevonden. Zelfs geen dumpling.', 'De gyoza heeft overal gezocht.', 'Geen geluk. De gyoza zoekt nog.'],
    shopping: 'Niets te kopen. Heerlijk.',
    cook: 'Nog niet gekookt',
  },
  loading: ['De pot roeren…', 'De keuken warmt op…', 'De dumplings vouwen…', 'De messen slijpen…', 'Proeven of er zout bij moet…'],
  milestone: {
    recipes: {
      1: 'Je eerste recept! Het kookboek is begonnen. 🥟',
      10: '10 recepten. Er ontstaat een mooie verzameling.',
      25: '25 recepten. Dit is nu een echt kookboek.',
      50: '50 recepten. Wat een mooie plank heb je.',
      100: '100 recepten! Een hele bibliotheek aan diners. 🎉',
    },
    collections: { 1: 'Je eerste collectie. Netjes gesorteerd.' },
    streak: (weeks) => `${weeks} weken achter elkaar gekookt. Hou het vuurtje brandend! 🔥`,
  },
  secret: {
    unlocked: 'Geheime accentkleur ontgrendeld: Truffel. Je vindt hem bij Instellingen → App.',
    already: 'Je hebt de geheime accentkleur al gevonden.',
    konami: 'Konami-code! Hier zijn wat dumplings. 🥟',
    logo: ['Hallo daar!', 'Voorzichtig, het is heet!', 'Het eten is klaar.'],
  },
  accentTruffle: 'Truffel',
}

export default { en, nl }
