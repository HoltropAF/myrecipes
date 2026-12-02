# MyRecipes maintainer quickstart

Use Node.js 22. In a clean clone, run `npm ci`, `npm test`, and `npm run build`. Use `npm run dev` for development or `npm run preview` to check a production build.

Copy `.env.example` to `.env.local` and set the public Supabase URL and anon key for a disposable project. Use the setup guide linked from the README and the checked-in schema when provisioning it. Keep service keys out of the browser. Common checks run in GitHub Actions on pushes and pull requests.

Run npm run lint before opening a PR. Settings imports merge backups by record ID. A JSON backup contains data and photo references. Keep separate copies of the original photos.

`src/` contains the app, `api/` hosts server-side routes, `public/` holds static assets, and `tests/` contains automated checks and fixtures. Use sample data to test sign-in, save, reload, backup and restore on a preview deployment before releasing.
