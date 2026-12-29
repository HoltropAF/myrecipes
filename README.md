<p align="center">
  <img src="docs/headers/notepaper.svg" alt="A page from a recipe notebook: a pencil ticks off the cooking list, next to a dumpling chef. myrecipes: your cookbook, shopping list and week of dinners, all in your pocket" width="760">
</p>

<p align="center">
  <a href="https://myrecipes-pi.vercel.app/"><img src="https://img.shields.io/badge/open_the-app-c1432f?style=for-the-badge&labelColor=2a2420" alt="Open the app"></a>
  <a href="https://github.com/HoltropAF/myrecipes/wiki"><img src="https://img.shields.io/badge/read_the-wiki-c1432f?style=for-the-badge&labelColor=2a2420" alt="Read the wiki"></a>
  <a href="https://github.com/HoltropAF/myrecipes/actions/workflows/check.yml"><img src="https://img.shields.io/github/actions/workflow/status/HoltropAF/myrecipes/check.yml?style=for-the-badge&label=checks&labelColor=2a2420" alt="Check status"></a>
</p>

<p align="center">
  Every recipe you love in one place, and an answer to "what are we eating tonight?"<br>
  Cook from your phone, fill the shopping list in one tap, and plan the week without a spreadsheet.
</p>

<p align="center">
  myrecipes is free. If you enjoy it, a coffee keeps it going.<br><br>
  <a href="https://buymeacoffee.com/annuhfloor"><img src="https://img.shields.io/badge/Buy_me_a_coffee-%E2%98%95-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>
</p>

<p align="center">
  <img src="docs/readme/home.png" alt="The Home tab: a notebook-style recipe index with Tonight, In the fridge and Almost ready" width="150">
  <img src="docs/readme/recipes.png" alt="The Recipes tab with the search field and its Filters icon, All, Favourites and Collections, and recipe cards" width="150">
  <img src="docs/readme/ingredients.png" alt="A recipe's ingredients, with servings you can scale and a button to add them to the shopping list" width="150">
  <img src="docs/readme/cooking.png" alt="Cooking mode: one step at a time in big letters" width="150">
  <img src="docs/readme/list.png" alt="The shopping list, sorted by supermarket aisle" width="150">
</p>

## What it does

- **Keep your cookbook**: link versions of a dish with a short note, import a recipe from a website link in one tap, from a video with your own AI chatbot, drop in a zip of several recipes with their pictures, or type or paste it yourself, and see which website each recipe came from
- **Cook without the mess**: big-letter cooking mode, timers found in the steps, scaling and metric or US units
- **Shop smarter**: add a recipe's ingredients to one list, merged and sorted by supermarket aisle
- **Plan the week**: a calm week planner, with room for "eating out" and leftovers too
- **Stop deciding**: let the app pick a dinner, roll the dice with Surprise me, see what you can make from what's in the fridge, or open your Dopamine Menu of sure-fire favourites
- **Remember what worked**: heart your favourites (swipe a card, or long-press it for more), log each cook with a thumbs up and a note, keep a weekly cooking streak and spot forgotten gems
- **A little fun**: soft animations, a bit of confetti for milestones, drawn empty states, and seasonal touches like December snow. All optional, and all off when Reduce motion is on
- **Take it with you**: installs on your phone like an app, in English or Dutch, light or dark

## Start cooking

There are three ways to use myrecipes, and all of them are free.

| | What you get | Where your recipes are |
| --- | --- | --- |
| **Continue as guest** | A demo cookbook, to look around in | Example recipes; nothing is saved |
| **On this device** | An empty cookbook of your own, right away. No email, no account | Only in that browser, on that one device |
| **Your own copy** | The same on all your devices, with your own web address | In your own [Supabase](https://supabase.com) database, which only you manage |

**The first two** are at **[myrecipes-pi.vercel.app](https://myrecipes-pi.vercel.app/)**: tap **Continue as guest** or **Use it on this device**. Then tap **+** to add your first recipe. Everything works, photos and allergen labels too.

**Your own copy** takes about twenty minutes and no coding: one button and a few things to copy. The [Setup guide](https://github.com/HoltropAF/myrecipes/wiki/Setup-guide) walks you through it. Did you start on one device? A backup brings your recipes along. My site takes no new accounts, so your recipes are only ever with you.

Don't feel like typing? Tap **Import recipe** and paste a link. Most recipe websites come in with one tap; for videos and Instagram the app hands the work to your own AI chatbot. You always check a preview before it's saved.

To keep the app on your phone, choose **Add to Home screen** from your browser's menu.

## Copy or fork?

1. **Your own copy.** The easiest: one click on a Deploy button. You keep your own free database awake.
2. **Your own fork.** The same, but it can also pull in updates with one click, and you can change it however you like.

The [Setup guide](https://github.com/HoltropAF/myrecipes/wiki/Setup-guide) walks through both. Want to work on the code or help build it? Head to the [Developer guide](https://github.com/HoltropAF/myrecipes/wiki/Developer-guide). myrecipes is open source under the [MIT licence](LICENSE).

## Learn more

What changed in each release is in the [changelog](changelog.md), and inside the app under Settings → What's new.

The [wiki](https://github.com/HoltropAF/myrecipes/wiki) has the rest: [getting started and backups](https://github.com/HoltropAF/myrecipes/wiki/Using-the-app), everything the app can do in [Features](https://github.com/HoltropAF/myrecipes/wiki/Features), and [troubleshooting](https://github.com/HoltropAF/myrecipes/wiki/Troubleshooting).

Found a bug or have an idea? [Open an issue](https://github.com/HoltropAF/myrecipes/issues).

---

<p align="center">
  Built by <a href="https://instagram.com/AnnuhFloor">@annuhfloor</a> with React, Vite, Supabase and Vercel. 🥟
</p>
