# Changelog

What changed in each release, in plain words. The newest release is first. The same
lines appear inside the app under Settings → What's new (from `src/lib/releaseNotes.js`).
Releases before 1.0.44 were not written down, so the history starts here.

## 1.1.0 — 29 December 2026

- **A cookbook without an account:** tap **Use it on this device** on the sign-in screen. It starts
  empty, works with photos and allergen labels, and stays in that browser. A backup brings it to
  your own copy later.
- **Dutch stays Dutch:** the language you choose for a new cookbook is no longer set back to English
  the next time you open it.

## 1.0.56 — 29 December 2026

- **No new accounts on this site:** new here? Look around as a guest, or make your own free copy
  with your own database. Existing accounts keep working.

## 1.0.55 — 29 December 2026

- **Sign in with a password:** choose one in Settings, under your account. An email link still
  works too, for the first time or when you forget it.

## 1.0.54 — 28 December 2026

- **New moving drawings:** a food truck when you sign in, dumplings in a steamer when dinner is
  ready, a recipe tin in an empty cookbook, and hopping ingredients on Home during the food
  seasons, such as asparagus and pumpkin. They stand still with Reduce motion on.

## 1.0.53 — 23 December 2026

- **Copy prompt for your own AI chat:** Import recipe now takes several links, one per line, or
  none (you can add them in the chat). The prompt now asks for complete recipes: servings, time,
  category and amounts, with guesses marked as estimated, and only the link as the source.

## 1.0.52 — 21 December 2026

- **Find your own recipes on Home:** when you add something to "In the fridge", typing in the box
  now shows matching recipes from your cookbook under it. Tap one to put that recipe on the list.
  This works in "Add a food item" and in the pencil "Edit list". What you typed can still be added
  as plain words with Add. Recipes already on the list are not suggested again.
- **Fix:** a source link followed by extra words (for example `https://example.com/pasta (Example
  Kitchen)`) no longer gives a broken link. The first web address in the text is used.
- **Import checks:** `pack-recipe-zip.mjs` and `validate-recipe-import.mjs` now list what is still
  empty in a recipe (servings, total time, category, a category the app does not use, amounts
  without a number, no picture, words after the source link). The `import-recipe` skill must fill
  these in, with estimates marked as such when the source has none.

## 1.0.51 — 21 December 2026

- **Where it came from:** the Info tab of a recipe now has a Source row. A web link shows as just
  the site name (for example `cafemaddy.com`) and opens the page when you tap it; a few words like
  "Oma" show as plain text. It never takes more than half the screen width.
- You can add or change the source when you edit a recipe, or in the new-recipe form. A source is
  saved up to 300 characters, also when it comes in through an import.
- **Fix:** on Home, typing in the search box when you add a recipe to "In the fridge" no longer
  closes the list when you press Enter (or the search key on your phone).

## 1.0.50 — 21 December 2026

- **Import with pictures:** Import recipe now takes a `.zip` with a `recipes.txt` and a `photos`
  folder, so several recipes and their pictures come in at once. The preview shows each picture,
  and the pictures are saved to your own storage when you import. Plain `.txt` files and web
  links work as before.
- The `import-recipe` skill now turns a list of links (websites, Instagram, TikTok) into one such
  zip, and `scripts/pack-recipe-zip.mjs` packs and checks it.

## 1.0.49 — 17 December 2026

- **Dark mode:** Cooking mode and its end screen stay dark and readable, instead of turning
  light with faint text.

## 1.0.48 — 17 December 2026

- A few new little surprises. They follow the Fun & motion switches.

## 1.0.47 — 17 December 2026

- **Home picture:** tapping it works again after tonight's dish is cooked, and it is no
  longer squashed behind the Home button on small screens.
- **README:** four screenshots that were saved as broken files show again.

## 1.0.46 — 17 December 2026

- **Linked recipes:** add a short description; it shows under the name and is edited with the
  pencil. It is included in backups.
- **Can't decide?** opens on top again; it was hidden behind the Kitchen tools sheet.
- Screenshots and instructions in the README and wiki match the app again.

## 1.0.45 — 17 December 2026

A tidier Home and Recipes tab.

- **Home:** Tonight, In the fridge and Almost ready are written straight on the paper again.
  The little drawing starts as an onigiri; tap it for another one, and it stays until
  tonight's dish is cooked or changes.
- **In the fridge:** the edit list lets you add anything, such as "pizza". These lists are
  now part of the backup file.
- **Recipe cards:** long-press (or right-click) a card for its menu; the ⋯ button is gone.
  Keyboard and screen reader users still have a button that appears on focus.
- **Recipes tab:** the recipe count and Surprise me sit above the search field, Filters is
  inside it, and All / Favourites / Collections are much lower. The shopping list buttons
  match them.
- **Linked recipes:** a roomier sheet with a quiet pencil for editing.
- **Settings → Data:** starts with what is stored where, can remove what is only on this
  device, and asks before clearing anything. Nothing in your account is deleted.

## 1.0.44 — 15 December 2026

A release about making the app more fun to use, without getting in the way. Every
flourish can be switched off in Settings → App → Fun & motion, and nothing moves,
buzzes or snows when Reduce motion is on or your device asks for reduced motion.

- **Fun & motion:** soft animations, haptics, confetti for milestones (recipes 1, 10,
  25, 50 and 100, your first collection, cooking streaks), drawn empty states, playful
  loading lines and a few hidden surprises. Four switches plus Reduce motion.
- **Seasonal touches:** a Seasons list in Settings → Fun & motion, grouped by time of year,
  with dates, an "active now" mark, a switch and a Preview for each. Snow now runs from
  December through January; New Year fireworks; hearts for favourites in Valentine's week;
  a Halloween bat; a hidden Easter egg (its prize is a small card with the secret accent);
  pancakes in the loading text around Shrove Tuesday. New food seasons: pepernoten weeks,
  oliebollen, pumpkin season, BBQ summer and asparagus season. Greetings (King's Day,
  Sinterklaas, New Year, the season of the moment) are one quiet line under the Home
  title, never a pop-up. One switch turns them all off.
- **Birthday:** an optional day and month in your profile. A small party hat on the
  gyoza logo, one quiet line on Home and one very soft confetti burst on the day. Kept on
  your device only, removed when you sign out.
- **Cooking mode:** swipe or use the arrow keys, see every ingredient in one tap, pick up
  where you left off, and a "Keep the screen on" switch (on by default, remembered).
- **Timers:** tap a time in a step (like 25 min or 1 hour 10 min) to start a timer; run
  several at once. A small bar on every screen shows the soonest one; tap it to see all
  running timers and pause, add a minute or stop them. They survive leaving Cooking mode
  and reloading. A web app cannot wake a locked phone, so the bar says so honestly, and
  you can opt in to notifications (a button at the top of the list) for when the app is
  open in the background. On Android an "Add to phone timer" button opens the clock app
  with the time set; elsewhere you get a sentence to copy.
- **Serving scaler:** a slider next to the stepper, amounts rounded the way you measure
  them (½, ⅓, steps of 5 g) and a quick way back to the original.
- **Surprise me:** a dice button on the Recipes tab rolls a random recipe, optionally
  from one collection, category or tag, and shows the recipe's picture with the result.
- **Stats:** three new cards: when you cook (a weekday chart), cooked vs saved (a ring)
  and the ingredients you use most (pantry staples like onion, garlic and oil left out),
  next to the cooking streak.
- **Recipe cards:** swipe right to favourite, left for collections, or use the ⋯ button
  (a one-time tip explains it); every change has an Undo. The ↻ button turns a card over to show its ingredients.
- **Shopping list:** a pop when you tick an item, Undo after removing items, and a
  Share list button that sends the unchecked items as text.
- **Settings:** the "Browse as" and "Default open category" pickers are gone; they had no
  effect any more. Your saved values are left untouched.
- **Recipes tab:** one search field, a row with All, Favourites and Collections and a
  Filters button; sorting, search-in, linked first and grouped moved into the Filters
  sheet. A quiet one-line tip about the card menu shows once. Surprise me shows the
  recipe's picture with a wide photo.
- **Deleting a recipe or a collection** now asks first ("Delete 'name'? This can't be
  undone"), in one small centred pop-up style. What's new is now a section in Settings,
  not a pop-up. The empty search result has a calmer "Clear search" button,
  the serving scaler's "Back to N" line now fits on narrow screens and with large text,
  and snow now runs until 31 January.
- **Behind the scenes:** the backup file now also carries your birthday if you set one,
  and about 120 unused texts and a handful of unused helpers were removed, with a few
  duplicated helpers merged. Nothing you see changed.
