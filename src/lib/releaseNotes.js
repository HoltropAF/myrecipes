// What's new, shown in Settings > What's new. One entry per release; each
// feature line is its own key so parallel changes touch different lines.
// A null line is a feature that has not shipped yet and is simply not shown.

const RELEASE_NOTES = [
  {
    version: '1.1.0',
    date: '2026-12-29',
    items: {
      onDevice: { en: 'A cookbook without an account: tap Use it on this device on the sign-in screen. It stays in that browser, photos too, and a backup brings it to your own copy later.', nl: 'Een kookboek zonder account: tik op het inlogscherm op Gebruik het op dit apparaat. Het blijft in die browser, ook je foto’s, en met een back-up neem je het later mee naar je eigen exemplaar.' },
      language: { en: 'The language you choose for a new cookbook stays the way you chose it.', nl: 'De taal die je voor een nieuw kookboek kiest, blijft voortaan staan.' },
    },
  },
  {
    version: '1.0.56',
    date: '2026-12-29',
    items: {
      ownCopy: { en: 'This site no longer takes new accounts. New here? Look around as a guest, or make your own free copy with your own database. Existing accounts keep working.', nl: 'Op deze site kun je geen nieuw account meer maken. Nieuw hier? Kijk rond als gast, of maak je eigen gratis exemplaar met je eigen database. Bestaande accounts blijven werken.' },
    },
  },
  {
    version: '1.0.55',
    date: '2026-12-29',
    items: {
      password: { en: 'Sign in with a password. Choose one in Settings, under your account. An email link still works too.', nl: 'Log in met een wachtwoord. Kies er een bij Instellingen, onder je account. Een link per e-mail werkt ook nog.' },
    },
  },
  {
    version: '1.0.54',
    date: '2026-12-28',
    items: {
      scenes: { en: 'New moving drawings: a food truck when you sign in, dumplings in a steamer when dinner is ready, a recipe tin in an empty cookbook, and hopping ingredients on Home during the food seasons, such as asparagus and pumpkin.', nl: 'Nieuwe bewegende tekeningen: een foodtruck als je inlogt, dumplings in een stoommandje als het eten klaar is, een receptenblik in een leeg kookboek, en huppelende ingrediënten op Home in de eetseizoenen, zoals asperges en pompoen.' },
    },
  },
  {
    version: '1.0.53',
    date: '2026-12-23',
    items: {
      copyPrompt: { en: 'Import recipe: copy one prompt for your own AI chat, with several links at once. It now asks for servings, time, category and amounts, so imports are not half empty.', nl: 'Recept importeren: kopieer één prompt voor je eigen AI-chat, met meerdere links tegelijk. Hij vraagt nu om porties, tijd, categorie en hoeveelheden, zodat een import niet half leeg is.' },
    },
  },
  {
    version: '1.0.52',
    date: '2026-12-21',
    items: {
      sourceLink: { en: 'A source link with extra words after it no longer breaks: the link opens the page again.', nl: 'Een bronlink met extra woorden erachter werkt weer: de link opent de pagina.' },
      fridgeSuggest: { en: 'Adding to "In the fridge": typing now shows matching recipes from your cookbook. Tap one to put it on the list, or press Add for plain words.', nl: 'Toevoegen aan "In de koelkast": als je typt zie je passende recepten uit je kookboek. Tik er een aan om hem op de lijst te zetten, of druk op Toevoegen voor gewone woorden.' },
    },
  },
  {
    version: '1.0.51',
    date: '2026-12-21',
    items: {
      recipeSource: { en: 'A recipe now shows where it came from: the website name on the Info tab, tap to open the page. You can add or change it when you edit a recipe.', nl: 'Een recept laat nu zien waar het vandaan komt: de naam van de website op het tabblad Info, tik om de pagina te openen. Je kunt het toevoegen of aanpassen als je een recept bewerkt.' },
      fridgeSearch: { en: 'Searching for a recipe to add to "In the fridge" no longer closes the list when you press Enter.', nl: 'Zoeken naar een recept om aan "In de koelkast" toe te voegen sluit de lijst niet meer als je op Enter drukt.' },
    },
  },
  {
    version: '1.0.50',
    date: '2026-12-21',
    items: {
      zipImport: { en: 'Import recipe takes a .zip with recipes.txt and a photos folder: several recipes and their pictures in one go. Plain .txt files and links work as before.', nl: 'Recept importeren neemt een .zip met recipes.txt en een map photos: meerdere recepten en hun foto\'s in één keer. Gewone .txt-bestanden en links werken zoals voorheen.' },
    },
  },
  {
    version: '1.0.49',
    date: '2026-12-17',
    items: {
      cookingDark: { en: 'Dark mode: Cooking mode and its end screen stay dark and readable.', nl: 'Donkere modus: de kookmodus en het eindscherm blijven donker en leesbaar.' },
    },
  },
  {
    version: '1.0.48',
    date: '2026-12-17',
    items: {
      surprises: { en: 'A few new little surprises. They follow your Fun & motion switches.', nl: 'Een paar nieuwe kleine verrassingen. Ze volgen je Plezier & beweging-schakelaars.' },
    },
  },
  {
    version: '1.0.47',
    date: '2026-12-17',
    items: {
      figure: { en: 'Home: tapping the little picture works again after tonight is cooked, and it is no longer squashed on small screens.', nl: 'Home: tikken op het plaatje werkt weer nadat vanavond gekookt is, en het wordt niet meer platgedrukt op kleine schermen.' },
    },
  },
  {
    version: '1.0.46',
    date: '2026-12-17',
    items: {
      description: { en: 'Linked recipes can have a short description, edited with the pencil.', nl: 'Gekoppelde recepten kunnen een korte beschrijving krijgen, via het potlood.' },
      decide: { en: 'Can\'t decide? opens on top again instead of behind Kitchen tools.', nl: 'Kun je niet kiezen? opent weer bovenop in plaats van achter de keukenhulpjes.' },
    },
  },
  {
    version: '1.0.45',
    date: '2026-12-17',
    items: {
      home: { en: 'Home is written straight on the paper again. Tap the little drawing for another one; it starts as an onigiri.', nl: 'Home staat weer direct op het papier. Tik op het tekeningetje voor een ander; het begint als een onigiri.' },
      fridge: { en: 'In the fridge: add anything, like "pizza", from the edit list. These lists are now in your backup.', nl: 'In de koelkast: voeg van alles toe, zoals "pizza", via de bewerklijst. Deze lijsten zitten nu in je back-up.' },
      cards: { en: 'Recipe cards: long-press (or right-click) for the menu.', nl: 'Receptkaarten: houd ingedrukt (of klik rechts) voor het menu.' },
      header: { en: 'Recipes and shopping list: a tidier header, Filters inside the search field and much lower buttons.', nl: 'Recepten en boodschappen: een rustiger kop, Filters in het zoekveld en veel lagere knoppen.' },
      linked: { en: 'Linked recipes open in a roomier sheet, with a small pencil to edit.', nl: 'Gekoppelde recepten openen in een ruimer venster, met een klein potlood om te bewerken.' },
      data: { en: 'Settings → Data shows what is stored where and asks before clearing anything.', nl: 'Instellingen → Gegevens laat zien wat waar staat en vraagt eerst voordat er iets wordt gewist.' },
    },
  },
  {
    version: '1.0.44',
    date: '2026-12-15',
    items: {
      foundation: { en: 'Fun & motion: soft animations, haptics, confetti for milestones, drawn empty states, December snow and a few hidden surprises. Each can be switched off in Settings, and nothing moves when Reduce Motion is on.', nl: 'Plezier & beweging: zachte animaties, trillingen, confetti bij mijlpalen, getekende lege schermen, sneeuw in december en een paar verborgen verrassingen. Alles kan uit bij Instellingen, en niets beweegt als Minder beweging aan staat.' },
      cookingMode: { en: 'Cooking mode: swipe or use the arrow keys to change step, see all ingredients in one tap, and pick up where you left off if you leave and come back.', nl: 'Kookmodus: veeg of gebruik de pijltjestoetsen om van stap te wisselen, zie alle ingrediënten met één tik en ga verder waar je was als je weggaat en terugkomt.' },
      timers: { en: 'Timers in cooking mode: tap a time in a step (like 25 min or 1 hour 10 min) to start a timer, run several at once and see them all in a small bar on every screen, even after leaving Cooking mode or reloading. Timers follow the clock; a locked phone may still stay silent.', nl: 'Timers in de kookmodus: tik op een tijd in een stap (zoals 25 min of 1 uur 10 min) om een timer te starten, laat er meerdere tegelijk lopen en zie ze allemaal in een smalle balk op elk scherm, ook nadat je de kookmodus verlaat of de pagina herlaadt. Timers volgen de klok; een vergrendelde telefoon kan toch stil blijven.' },
      scaler: { en: 'Serving scaler: a slider next to the stepper, amounts rounded the way you measure them (½, ⅓, 5 g steps) and a quick way back to the original. Your saved recipe never changes.', nl: 'Porties omrekenen: een schuifregelaar naast de knoppen, hoeveelheden afgerond zoals je ze afmeet (½, ⅓, stappen van 5 g) en snel terug naar het origineel. Je opgeslagen recept verandert nooit.' },
      surprise: { en: 'Surprise me: a dice button on the Recipes tab rolls a random recipe, optionally from one collection, category or tag, with a reroll. With Reduce Motion the pick just appears.', nl: 'Verras me: een dobbelsteenknop op het tabblad Recepten gooit een willekeurig recept, eventueel uit één collectie, categorie of tag, met opnieuw gooien. Met Minder beweging verschijnt de keuze gewoon.' },
      streak: { en: 'Cooking streak: Stats shows a flame with how many weeks in a row you have cooked, plus the last eight weeks as dots. It uses the cooks you already log; nothing new is stored.', nl: 'Kookreeks: Statistieken toont een vlammetje met hoeveel weken achter elkaar je hebt gekookt, plus de afgelopen acht weken als stippen. Het gebruikt de kookbeurten die je al noteert; er wordt niets nieuws opgeslagen.' },
      swipe: { en: 'Recipe cards: swipe right to favourite, left for collections, or use the ⋯ button on the card. Every change has an Undo.', nl: 'Receptkaarten: veeg naar rechts voor favoriet, naar links voor collecties, of gebruik de ⋯-knop op de kaart. Elke wijziging heeft Ongedaan maken.' },
      shopping: { en: 'Shopping list: a pop when you tick an item, Undo after removing items (or clearing the checked ones), and a Share list button that sends the unchecked items as text.', nl: 'Boodschappenlijst: een plopje als je iets afvinkt, Ongedaan maken na het verwijderen van items (of het wissen van afgevinkte) en een knop Lijst delen die de niet-afgevinkte items als tekst verstuurt.' },
      stats: { en: 'Stats: when you cook (a weekday chart), cooked vs saved, and the ingredients you use most, next to your streak.', nl: 'Statistieken: wanneer je kookt (weekdagen), gekookt of bewaard en de ingrediënten die je het vaakst gebruikt, naast je reeks.' },
      header: { en: 'Recipes: one search field, All / Favourites / Collections and a Filters sheet; a once-only tip about the card menu; deleting a recipe or collection asks first.', nl: 'Recepten: één zoekveld, Alles / Favorieten / Collecties en een filterblad; een eenmalige tip over het kaartmenu; een recept of collectie verwijderen vraagt eerst.' },
      flip: { en: 'Recipe cards flip: tap the ↻ button to see the ingredients on the back of a card. With Reduce Motion it fades instead of turning.', nl: 'Receptkaarten draaien om: tik op de ↻-knop om de ingrediënten op de achterkant te zien. Met Minder beweging vervaagt het in plaats van te draaien.' },
      seasons: { en: 'Seasons: a list in Settings with a switch and a preview for each, snow through January, new food seasons (pepernoten, oliebollen, pumpkin, BBQ summer, asparagus), and quiet greeting lines on Home. All behind the Seasonal switch, off in Reduce Motion.', nl: 'Seizoenen: een lijst in Instellingen met een schakelaar en voorbeeld per seizoen, sneeuw tot en met januari, nieuwe eetseizoenen (pepernoten, oliebollen, pompoen, barbecuezomer, asperge) en rustige groetregels op Home. Alles achter de schakelaar Seizoenstouches, uit bij Minder beweging.' },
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
