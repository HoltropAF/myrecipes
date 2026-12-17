# MyRecipes maintainer quickstart

Use Node.js 22. In a clean clone, run `npm ci`, `npm test`, and `npm run build`. Use `npm run dev` for development or `npm run preview` to check a production build.

Copy `.env.example` to `.env.local` and set the public Supabase URL and anon key for a disposable project. Use the setup guide linked from the README and the checked-in schema when provisioning it. Keep service keys out of the browser. Common checks run in GitHub Actions on pushes and pull requests.

Run npm run lint before opening a PR. Settings imports merge backups by record ID. A JSON backup contains data and photo references. Keep separate copies of the original photos.

`src/` contains the app, `api/` hosts server-side routes, `public/` holds static assets, and `tests/` contains automated checks and fixtures. Use sample data to test sign-in, save, reload, backup and restore on a preview deployment before releasing.

## Whole-app verification

Use separate browser profiles for guest and account coverage. In the demo, check recipe browsing, Cooking Mode, meal planning and list navigation. With a disposable signed-in account, also test the first-run wizard, create and delete a recipe, log a cook, edit the plan and list, save preferences, and reload. For shopping-list recovery, reject a read and retry it, reject an add and verify the draft stays, and reject a check or delete and verify the saved row is still shown.

For a hosted restore, follow the setup guide on two disposable Supabase projects and configure a separate preview for each. Create a recipe group, recipe, cook entry and list item at the source. Export JSON and merge it into the target account twice. Compare record counts, group links and ownership, and confirm any unrelated destination rows survive. Photo references depend on the original location. Keep original photo files and check access from the target app before retiring the source.

The local regression pass uses synthetic browser sessions and stubbed Supabase responses. Hosted authentication, database policies and cross-project restore require the disposable deployment checks above.

### JSON backup contents

The version 3 file contains recipes, groups, cooking history, list items, meal-plan groups, collections and their recipe links, preferences, and personal ingredient words. A `local_preferences` object also carries settings that live only on the device (today: the optional birthday); a restore applies it only where the device has none. It reads ordered pages across the server row limit and aborts on a failed page. Pause edits during export so the paged reads see a stable library. Photo URLs and paths are references. Keep separate copies of original image files and verify access before retiring the source deployment.

## Releasing

Work flows feature branch → `dev` → `main`:

1. Branch from `dev`, make the change, open a pull request **into `dev`**. CI (lint, tests, build) runs on every pull request and every push, whatever branch it targets.
2. A release is one pull request `dev` → `main`, merged with a **merge commit** (not squash), so the individual commits stay in `main`'s history. Each release gets a version bump in `package.json` and `package-lock.json`, one entry at the top of `changelog.md` and a matching line in `src/lib/releaseNotes.js` (shown under Settings → What's new).
3. After the release merges, bring `dev` back level with `main` (fast-forward).

Vercel only builds `main`: `vercel.json` has an `ignoreCommand` that exits 0 (skip) for every branch other than `main`, so branches and pull requests do not use up the free plan's deployment limit. Collect changes into larger releases and merge to `main` at most about once a day.
