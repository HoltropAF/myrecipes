# Troubleshooting

<p align="center"><img src="images/header-troubleshooting.png" width="100%" alt="Troubleshooting: for when something burns"></p>

Something not doing what you expected? Tap the sentence that sounds like your problem.

## In the app

<details>
<summary><b>My cookbook on this device is empty or gone</b></summary>
<br>

It lives in one browser, at one web address. Open the app in the same browser as before (a private window, or the app inside Instagram, counts as another one) and tap **Open my cookbook on this device**. If the browser's data was cleared, your recipes went with it, and a backup is the way to get them back: **Settings**, **Data**, restore.

</details>

<details>
<summary><b>The sign-in email doesn't arrive</b></summary>
<br>

Give it a minute and check your spam or promotions folder; it comes from Supabase, not from myrecipes. Supabase only sends a few of these emails per hour, so if you tapped the button several times, wait a while before trying again.

</details>

<details>
<summary><b>The link opens, but I'm not signed in</b></summary>
<br>

Open the link on the same device and browser where you asked for it. On iPhone, a link from the Mail app opens in Safari, so ask for the link from Safari too, or from the home-screen app.

</details>

<details>
<summary><b>I can't add or edit recipes</b></summary>
<br>

You're probably in guest mode; a bar at the top says "Exploring as guest". Guest mode is read-only. Go to Settings, tap **Exit guest mode** and choose **Use it on this device**, or sign in to your own copy.

</details>

<details>
<summary><b>The app shows an empty cookbook or "loading" for a long time</b></summary>
<br>

Pull down to refresh. If you're on a weak connection the app shows the recipes from last time and catches up when it can. If nothing ever loads, the database may be asleep (see below, for your own copy).

</details>

<details>
<summary><b>A 💤 bar says the recipe database isn't answering</b></summary>
<br>

The app can reach the internet but not the database behind it, usually because a free Supabase project has gone to sleep. Your recipes from last time stay visible; tap **Try again** in a minute, or wake the database as described below.

</details>

<details>
<summary><b>Get recipe says it can't read the site</b></summary>
<br>

Either the page doesn't carry the standard recipe data (common for Instagram, TikTok, YouTube, Pinterest and some smaller sites), or the site blocks automatic visits or sits behind a login. Use **Open in ChatGPT** or **Open in Claude** on the same screen instead, and paste the answer back.

</details>

<details>
<summary><b>I see "a new version is available"</b></summary>
<br>

Tap the banner; the app reloads with the update. If a screen ever goes blank right after an update, close the app fully and open it again.

</details>

<details>
<summary><b>A saved change disappeared</b></summary>
<br>

Saving needs a connection. If you were offline, the app shows an error rather than pretending; make the change again once you're back online.

</details>

<details>
<summary><b>There are no animations, confetti or snow</b></summary>
<br>

Look at Settings → App → **Fun & motion**: each flourish has its own switch, and **Reduce motion** (or your device's own reduced-motion setting) turns every effect into a plain fade and keeps confetti, snow and haptics off. Haptics also depend on the phone; iPhones don't support them in a web app.

</details>

<details>
<summary><b>A timer didn't ring while my phone was locked</b></summary>
<br>

Timers count against the clock, so they show the right time as soon as you look again, but a browser may keep a locked or backgrounded page silent. Your running timers are listed in the small bar at the top of every screen, and they are kept when you leave Cooking mode or reload. A web app cannot ring on a locked phone or after the page is closed, so for long timers also set one in your phone's clock app. In the timer list you can opt in to notifications, which only work while the app is still open in the background.

</details>

<details>
<summary><b>My birthday is gone after signing out</b></summary>
<br>

It is kept on the device only and is removed when you sign out, so it doesn't linger on a shared phone. Enter it again in Settings → General, or restore it from a backup file that contains it.

</details>

<details>
<summary><b>The allergen labels are wrong</b></summary>
<br>

They come from the shared ingredient dictionary. Fix the entry under Settings → Tags → allergen tags, and every recipe with that ingredient updates.

</details>

## Running your own copy

<details>
<summary><b>The app opens but sign-in links go to the wrong address</b></summary>
<br>

In Supabase, open **Authentication → URL Configuration**, set **Site URL** to your own Vercel address and add the same address with `/**` under **Redirect URLs**. See step 3 of the [Setup guide](Setup-guide.md).

</details>

<details>
<summary><b>The app shows the 💤 "isn't answering" bar, or sign-in says it isn't answering</b></summary>
<br>

Free Supabase projects go to sleep after a week without visits. Sign in at supabase.com, open your project and click **Restore project**; after a minute, reload the app. The [Setup guide](Setup-guide.md) explains how to keep it awake.

</details>

<details>
<summary><b>Saving a recipe fails with a message about a missing column or table</b></summary>
<br>

Your database is missing a newer part of the setup script. Run [supabase-schema.sql](https://github.com/HoltropAF/myrecipes/blob/main/supabase-schema.sql) again in Supabase's SQL Editor. It's safe to run on a database that's already in use: it only adds what's missing and never touches your recipes.

</details>

<details>
<summary><b>Photos don't upload</b></summary>
<br>

Check in Supabase under **Storage** that a bucket called `recipe-photos` exists and is public. If it isn't there, running `supabase-schema.sql` again creates it.

</details>

<details>
<summary><b>My Vercel deploy failed</b></summary>
<br>

Open the failed deployment in Vercel and read the last red lines of the build log. The usual cause is a missing `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY`; add them under **Settings → Environment Variables** and redeploy. The [Developer guide](Developer-guide.md) covers reading errors in more depth.

</details>

---

Still stuck? [Open an issue](https://github.com/HoltropAF/myrecipes/issues) and say what you tapped and what you expected. A screenshot helps a lot.

Back to [Using the app](Using-the-app.md) or [Home](Home.md).
