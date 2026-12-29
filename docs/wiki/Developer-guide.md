# Developer guide

<p align="center"><img src="images/header-developer.png" width="100%" alt="Developer guide: the recipe behind the recipes"></p>

This page is for people who want to know how myrecipes works under the surface, or who want to change the code, whether that's tweaking your own copy or helping improve the app. If you only want the app running, the [Setup guide](Setup-guide.md) is all you need.

The first half explains where everything runs and where your recipes live. The second half shows how to work on the code on your own computer.

## How myrecipes is built

![System map: the myrecipes app on your device, Supabase, Vercel, GitHub and the outside services it uses](images/system-map.png)

The app runs on your phone or in your browser. It's a web app that installs like a normal app; a service worker keeps its files on the device so it opens quickly and without a good connection. **Supabase** is the home of your account and your data: it signs you in by emailing a link, keeps your recipes, lists and plans in a Postgres database, and stores recipe photos. **Vercel** serves the built app and the setup wizard, and runs one small server function, `api/recipe-from-link.js`, that reads a recipe website for the import screen (a browser isn't allowed to read other sites itself). It needs no key, so there are no secrets to look after. The code lives on GitHub, where every push runs the checks and Vercel publishes the new version.

Everything else ships with the app itself: the fonts are in `public/fonts/` and the demo cookbook's photos in `public/demo/`, so opening the app or the guest demo contacts no one but Vercel and Supabase. The only outside sites are ones you choose: **Get recipe** on the import screen has the server function fetch the recipe page you pasted, and the photo button in the wizard starts a Google Images search in a new tab. The function reads the schema.org recipe data most sites embed for search engines (`src/lib/recipeFromPage.js`) and returns it as the plain-text import template, never the page itself. Photos are kept as links: the dish photo goes into `photo_url` and step photos into an `image_url` on the step, shown straight from the recipe site. `index.html` sets a no-referrer policy so sites that refuse pictures shown elsewhere still serve them. It only fetches public http(s) addresses, never private or internal ones, and gives up after 9 seconds or 3 MB. It says honestly who it is, so sites that block automatic visitors stay blocked; that's what the chatbot route is for. The chatbot import never talks to an AI service from the app: it opens ChatGPT or Claude with the prompt filled in, and you paste the answer back.

## Where your data lives

Each recipe is one row in the `recipes` table, with its ingredients, steps and variants kept inside it as JSON. Around it sit a handful of smaller tables: `cook_log` for every time you cooked something, `shopping_list`, `meal_groups` for the week planner (including the "Recipes to plan" inbox), `collections` and `collection_recipes`, `recipe_groups` for linked versions of a dish, `user_preferences`, and `app_feedback` for the Home tab's bug-and-idea notes. A recipe's favourite heart is the `wishlist` column on `recipes`; the name is older than the feature. Every one of these has row-level security that only lets the signed-in person read and write their own rows.

`ingredient_tags` is the exception: a shared dictionary that says which ingredient words mean dairy, gluten, meat and so on. Everyone can read it, but a trigger only lets people listed in `dictionary_editors` add, change or remove words (while that list is empty, everyone counts as an editor). Everyone else keeps their own words and overrides in `my_ingredient_tags`. Database triggers fill `recipe_computed_tags` from the recipe owner's own words first and the shared list for the rest, so a person's changes only ever affect their own recipes, and a change only recalculates the recipes containing that word. `src/lib/dictionary.js` is the app's side of this.

The app keeps a copy of your last recipe list in the browser's storage, per account, so it can show your cookbook straight away and survive a flaky connection. A few small preferences, like how the shopping list is grouped, live there too. Guest mode never touches the database: its demo cookbook comes from `src/lib/demoData.js`, its photos from `public/demo/`, and everything lives only in memory, so the demo keeps working even when the database is asleep.

## Sharing a Supabase project with other apps

A Supabase project can host more than one personal app, and myrecipes is written to be a polite guest. It only touches its own tables (`recipes`, `recipe_groups`, `cook_log`, `shopping_list`, `meal_groups`, `collections`, `collection_recipes`, `user_preferences`, `app_feedback`, `ingredient_tags`, `my_ingredient_tags`, `recipe_computed_tags`, `dictionary_editors`), its own functions and the `recipe-photos` storage bucket. A newer database also has a small `myrecipes_private` schema for one function.

**What is safe.** The app has no "delete my account" or "wipe everything" button and never removes users. A backup reads a fixed list of tables, only your own rows. A restore only adds or updates rows in that same list; it never deletes, and it never goes near other tables or buckets. `supabase-schema.sql` only creates or changes myrecipes' own tables, policies and bucket, and is safe to run again.

**What to be careful with.**
- **Sign-in is shared.** One login works in every app on the project. Signing out only signs you out of myrecipes on that device. A new password can sign you out of the other apps.
- **Deleting a user** in the Supabase dashboard also deletes their myrecipes data (it is linked to the user), and whatever your other apps keep for that user.
- **Table names are generic.** Names like `collections`, `user_preferences` and `app_feedback` could already exist in another app. Check before running the schema in a project that is in use, and give the other app's tables a prefix of its own.
- **Keep storage apart.** Give every app its own bucket. myrecipes never lists or empties other buckets, but your own scripts might.
- **One project, one sleep.** On the free plan a project that nobody opens for a week is paused, and that pauses every app on it.

## Under the hood

`src/lib/supabase.js` is the one door to the data. Signed in, it is Supabase. In a cookbook on this device it is `src/lib/deviceStore.js`, which answers the same calls from the browser's IndexedDB, works out the allergen labels and keeps photos inside the recipe. A new kind of database call has to be added there too, with a test in `tests/deviceStore.test.js`.

`src/App.jsx` is the shell. It decides between the sign-in screen, guest mode and your cookbook, loads your recipes and preferences, and switches between the tabs. Each tab is a file in `src/components/views/`, loaded only when you first open it: `AllRecipesView`, `ShoppingListView`, `HomeView`, `MealPrepView`, `StatsView` and `SettingsView`. A single recipe is `RecipeDetail.jsx`, with its tabs in `components/recipe_tabs/`; the add-recipe wizard is `AddRecipeWizard.jsx` with its steps in `components/wizard/`; cooking mode is `CookingMode.jsx`.

Logic without a screen of its own lives in `src/lib/`: parsing pasted ingredients and steps, unit conversion, supermarket aisles, the "what should I cook" suggestion, finding timers in step text, backups and the recipe template. Every file starts with a short comment saying what it does. `src/lib/i18n.js` holds all English and Dutch text; components fetch it with `useT()`. `src/lib/supabase.js` is the one Supabase client everything shares.

The playful parts live in their own small files so they are easy to find, change or switch off. `src/motion.css` holds the motion tokens and the micro-animations, all driven by one attribute on `<html>`: `data-motion` is `full`, `fade` (Reduce motion) or `off`, set by `src/lib/funPrefs.js` from the Settings switches and the system setting. `src/lib/funRules.js` decides what may play (Reduce motion silences confetti, snow and haptics), `src/lib/seasons.js` holds the date windows (Easter and Pancake Day are computed from the year), and `SeasonLayer.jsx` shows the seasonal touches. To try a season out of season, add `?season=halloween` (or `newyear`, `valentine`, `easter`, `pancake`, `kingsday`, `sinterklaas`, `birthday`) to the address, or `?season=off` to stop. Texts for these features live in `src/lib/i18nFun/<feature>.js`, one file per feature with English and Dutch side by side; `i18n.js` merges them under `t('fun.<feature>.…')`. The optional birthday is kept on the device only (`src/lib/birthday.js`) and travels in the backup file as `local_preferences`.

The whole database setup is one file, `supabase-schema.sql`: tables, row-level security, the tag triggers, the photo bucket and a starter dictionary. It is safe to run again on an existing database. When you change the database, update that file too. Tests are in `tests/` and use Node's built-in test runner. `public/setup.html` is the stand-alone setup wizard, and `docs/recipe-template.txt` is the template the AI import fills in.

The only configuration the app needs is `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Both end up inside the published app and are visible to anyone, which is fine: the anon key can only do what row-level security allows.

## Getting set up

First you need the code in a GitHub repository of your own. If you followed the Setup guide, Vercel already made one in your account. If you plan to send improvements back, make a **fork** instead: open [github.com/HoltropAF/myrecipes](https://github.com/HoltropAF/myrecipes) and click **Fork**. A fork stays linked to the original, so GitHub can offer **Sync fork** when there's something new, and you can propose changes with a pull request.

Install **Node.js** (the LTS version from nodejs.org) and **Git** (from git-scm.com) with the default options. Open Terminal on a Mac or PowerShell on Windows and download your repository:

```sh
git clone https://github.com/YOUR_GITHUB_USERNAME/myrecipes.git
cd myrecipes
npm install
```

In the project folder, copy `.env.example` to a new file called `.env` and fill in your two Supabase values. This file stays on your computer and is never uploaded.

```
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...your key here...
```

## Making a change

Start a branch, so your work stays apart from the live version until it's ready, and start the app:

```sh
git checkout -b my-change
npm run dev
```

It prints a local address, usually `http://localhost:5173/`. `npm run dev` doesn't run the server function, so **Get recipe** says it can't read the site; to try that part locally, run `npx vercel dev` instead. Open it, edit a file, save, and the page updates within a second. Commit as you go with `git add .` and `git commit -m "what you changed"`. Push the branch with `git push -u origin my-change` and Vercel gives it its own preview address, separate from your live app, which is the easiest way to try it on your phone.

Before you merge, run the same checks GitHub runs on every push:

```sh
npm run lint
npm test
npm run build
```

When you're happy, merge the branch into `main` and push. That updates your live app.

If you work on the main repository, changes flow feature branch → `dev` → `main`. Open your pull request into `dev`; CI (lint, tests, build) runs on every pull request whatever it targets. A release is one pull request `dev` → `main`, merged with a **merge commit** rather than a squash so the individual commits stay in the history, and it carries a version bump in `package.json`, one entry at the top of `changelog.md` and a matching line in `src/lib/releaseNotes.js` (what the app shows under Settings → What's new). Afterwards `dev` is fast-forwarded to `main`. Vercel only builds `main`: `vercel.json` has an `ignoreCommand` that tells Vercel to skip every other branch, because on the free plan every build counts against a deployment limit. So collect changes into larger releases rather than merging every small fix.

Careful: the app on your computer talks to the same database as your live app. That's fine for layout work, but anything you delete is really deleted. For a safe playground, make a second free Supabase project, set it up the same way, and put its values in your `.env`.

<details>
<summary><b>What to try before a release</b></summary>
<br>

The automatic tests use a stand-in for Supabase, so try the real thing now and then, with a spare account.

- **In the demo:** recipes, cooking mode, the week plan and the shopping list.
- **Signed in:** the first steps, adding and deleting a recipe, logging a cook, and reloading.
- **A backup, between two spare Supabase projects:** export it from one, restore it in the other, and do that twice. Nothing should double, and what was already there should still be there.

A JSON backup holds the photo links and not the photos themselves, so keep the original pictures.

</details>

## Contributing

Bug fixes, clearer wording, better Dutch, more supermarket words for the aisle sorter and more entries for the ingredient dictionary are always welcome. Open a pull request from your fork, or start with an [issue](https://github.com/HoltropAF/myrecipes/issues) to talk an idea through; for anything big, an issue first saves you building something that doesn't fit. Keep changes small and focused, and keep text in both languages in `i18n.js`.

## The headers

The drawings of myrecipes are in `docs/headers`. They are SVG files that move by themselves, with their fonts inside, and they stand still for people who have motion turned off.

| File | What it shows | Where it is used |
|---|---|---|
| `notepaper.svg` | A page from the notebook, with a list that ticks itself off | The README |
| `flip-it.svg` | The dumpling flips out of the pan | [Cook it](Using-the-app.md#cook-it) |
| `food-truck.svg` | A food truck with the dumpling chef | The front page of this wiki, and the sign-in screen |
| `steamer.svg` | Three dumplings in a steamer | [Cooking mode](Features.md#cooking-mode), and its last screen in the app |
| `recipe-tin.svg` | A tin with recipe cards | [Save your first recipe](Using-the-app.md#save-your-first-recipe), and an empty cookbook |
| `parade.svg` | Ingredients on their way to the pot | [Fun and motion](Features.md#fun-and-motion), and Home during the food seasons |
| `sushi-belt.svg` | The eight dishes on a belt | [When you can't decide](Features.md#when-you-cant-decide) |

The app has smaller versions without words, in `src/assets/scenes`, shown by `src/components/Scene.jsx`. The wiki has versions with their own words, in `docs/wiki/images` (`scene-*.svg`).

## The wiki

The pages are written in `docs/wiki`, and the wiki on GitHub is a copy. When they change on `main`, `.github/workflows/wiki.yml` copies them over with `scripts/wiki.mjs`, so don't edit the wiki itself: the next copy overwrites it. Every picture is linked by the commit that last changed it, so that nobody keeps seeing an old one.

`scripts/wiki-pictures.mjs` takes all the screenshots, from the demo cookbook and at one size. Its first lines say how to run it.

myrecipes is released under the MIT licence, so you're also free to take your copy in your own direction. If something breaks along the way, [Troubleshooting](Troubleshooting.md) covers failed deploys and the most common database hiccups.

---

Back to [Home](Home.md).
