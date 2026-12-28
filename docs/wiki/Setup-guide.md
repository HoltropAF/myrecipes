# Setup guide

<p align="center"><img src="images/header-setup.png" width="100%" alt="Setup guide: a kitchen of your own"></p>

You can use myrecipes without setting anything up: open [the shared app](https://myrecipes-pi.vercel.app/), sign in, and cook. But if you'd like your recipes in a database that only you manage, you can make a copy of your own. It takes about twenty minutes, it's free, and you only click, copy and paste.

There are three ways to use the app. They differ in who looks after what.

| | What you do | What depends on the maintainer |
|---|---|---|
| **1. The shared app** | Nothing: open [myrecipes-pi.vercel.app](https://myrecipes-pi.vercel.app/) and sign in with your email | Everything: the app, the database, keeping it awake, updates |
| **2. Your own copy** | Follow this guide once (about 20 minutes, no coding) and keep your own free database awake | Nothing day to day. New features only reach you if you update your copy |
| **3. Your own fork** | The same, but you start from a fork on GitHub, so you can pull in updates with one click and change the code | Nothing at all; you decide what changes and when |

**Level 1** is for most people. You don't need this page at all: everything is looked after for you. The one catch is that the shared app runs on a free database that can fall asleep when nobody has used it for a week, and then nobody can sign in until the maintainer wakes it.

**Level 2** is what the rest of this guide sets up. Your copy has its own database and its own web address, so it carries on whatever happens to the shared app, and your recipes are in a database only you manage. In return you keep your own free database awake (a five-minute job, described below). It costs nothing and involves no coding: you click through a few websites and copy two values from one to the other. If you'd like to be led through it one screen at a time, the app has a [setup wizard](https://myrecipes-pi.vercel.app/setup.html) covering the same ground, in English and Dutch.

**Level 3** is level 2 plus updates and changes. See [Your own fork](#your-own-fork) at the end of this page.

Moving between levels is easy: download a **Data backup** in Settings in one place and use **Import a backup** in the other.

The one thing to arrange first is a free **GitHub** account at [github.com/signup](https://github.com/signup). GitHub keeps your copy of the code, and Vercel needs it to put that copy online. For Supabase and Vercel you can then simply choose **Continue with GitHub**, so there are no extra passwords to remember.

## 1. Create your database

1. Go to **supabase.com**, sign in, and click **New project**. Name it `myrecipes`, choose any database password, and create it. It takes a couple of minutes.
2. Open [supabase-schema.sql](https://github.com/HoltropAF/myrecipes/blob/main/supabase-schema.sql), copy everything using the copy button at the top right, paste it into Supabase's **SQL Editor** and click **Run**. You should see "Success. No rows returned". This one script sets up everything: the tables, the privacy rules, the storage for recipe photos and a starter list of ingredients for the allergen labels.
3. Open **Project Settings → API** and keep that page open. You need the **Project URL** and the **anon public** key in a moment.

## 2. Put your app online

Click this button:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FHoltropAF%2Fmyrecipes&env=VITE_SUPABASE_URL,VITE_SUPABASE_ANON_KEY&envDescription=The%20Project%20URL%20and%20anon%20public%20key%20from%20your%20Supabase%20project&envLink=https%3A%2F%2Fgithub.com%2FHoltropAF%2Fmyrecipes%2Fwiki%2FSetup-guide&project-name=myrecipes&repository-name=myrecipes)

Vercel asks you to sign in with GitHub and makes your own copy of the code. When it asks for `VITE_SUPABASE_URL`, paste your Project URL, and for `VITE_SUPABASE_ANON_KEY`, your anon public key. Click **Deploy**. After about a minute you get an address like `myrecipes-xyz.vercel.app`. That's your app.

## 3. Connect sign-in

Sign-in works by emailing you a link, and Supabase needs to know where that link should lead. In Supabase, open **Authentication → URL Configuration**. Set **Site URL** to your new address, for example `https://myrecipes-xyz.vercel.app`, add the same address followed by `/**` under **Redirect URLs**, and save.

That's it. Open your address, enter your email and tap the link you receive. To put the app on your phone, open the address there and choose **Add to Home screen**.

Moving over from the shared app? In the shared app, go to **Settings → Data** and download a **Data backup**. In your own copy, use **Import a backup** on the same screen and choose that file.

## Sharing the project with another app

You can use one Supabase project for myrecipes and another personal app of yours; that is handy because the free plan only gives you a couple of projects. myrecipes keeps to its own tables and its own `recipe-photos` bucket, and its backup and restore never touch anything else.

A few things to keep in mind: the other app should use its own table prefix and its own storage bucket, because myrecipes uses plain names like `collections` and `user_preferences`. Sign-in is shared, so signing out in one app signs you out of the others, and deleting a user in the dashboard removes their data from every app. If the project goes to sleep, all apps on it do. The [Developer guide](Developer-guide.md) has the details.

## Keeping your database awake

A free Supabase project goes to sleep after seven days without visits. Nothing is deleted, but the app can't load your recipes until you wake it: sign in at **supabase.com**, open your project and click **Restore project**.

To stop it happening, a small automatic visit every few days is enough. [cron-job.org](https://cron-job.org) does this for free: create a cronjob with your Supabase Project URL and set it to run every five days.

## Locking the allergen dictionary

The ingredient dictionary behind the allergen labels is shared by everyone on your copy. As long as nobody is listed as its editor, every signed-in person can change it. If other people use your copy, make yourself the only editor: in Supabase open **Authentication → Users**, copy your own **User UID**, then run this in the **SQL Editor** with your id filled in. Everyone else can then still add words or set their own tags, but only for their own recipes.

```sql
insert into dictionary_editors (user_id) values ('your-user-uid-here');
```

## Making it yours

Your copy carries the original maker's links in the Settings footer. To change them, open your repository on GitHub, go to `src/components/views/SettingsView.jsx`, click the pencil icon, search for `settings-footer-links`, edit the links and click **Commit changes**. Vercel updates your app within a minute. The demo cookbook that guests see lives in `src/lib/demoData.js`, if you'd like to show your own recipes there.

When you want to change more than that, the [Developer guide](Developer-guide.md) is the place to go.

## Your own fork

A copy made with the Deploy button is yours to keep but stands on its own: improvements to myrecipes don't reach it. A **fork** stays linked to the original, so you can pull in updates whenever you like, and change the code if you want to.

1. Do step 1 above to create your database, if you haven't already.
2. Open [github.com/HoltropAF/myrecipes](https://github.com/HoltropAF/myrecipes) and click **Fork**, then **Create fork**.
3. Go to [vercel.com/new](https://vercel.com/new), choose your fork under **Import Git Repository**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Environment Variables**, and click **Deploy**.
4. Do step 3 above to connect sign-in.

To update later, open your fork on GitHub and click **Sync fork**. Vercel notices and publishes the new version within a minute. Sometimes an update also needs a database change; running `supabase-schema.sql` again in the SQL Editor brings your database up to date and never touches your recipes. The [Developer guide](Developer-guide.md) explains how to change the code itself.

---

**Next:** [Using the app](Using-the-app.md), to fill it with recipes. Did something go wrong? See [Troubleshooting](Troubleshooting.md). Want to change how it works? Read the [Developer guide](Developer-guide.md).
