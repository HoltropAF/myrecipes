// Vite build config: React plugin, build date stamp and the PWA (manifest and
// service worker caching).

import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import packageInfo from './package.json'
import { VitePWA } from 'vite-plugin-pwa'

function buildCommit() {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return ''
  }
}

// The author's own site: built from the author's repository, not from someone's copy of it.
// It takes no new accounts, so nobody's data lands in the author's database.
function isAuthorsSite() {
  const { VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: slug } = process.env
  if (owner && slug) return `${owner}/${slug}`.toLowerCase() === 'holtropaf/myrecipes'
  return process.env.OWNER_BUILD === '1'
}

// https://vite.dev/config/
export default defineConfig({
  // Stamped into the bundle so Settings can show which build is running. The
  // update banner tells people a new version exists; this tells them which one
  // they're on, which is the other half of that conversation.
  define: {
    __APP_VERSION__: JSON.stringify(packageInfo.version),
    __BUILD_COMMIT__: JSON.stringify(buildCommit()),
    __AUTHORS_SITE__: JSON.stringify(isAuthorsSite()),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'myrecipes',
        short_name: 'myrecipes',
        description: 'Your personal recipe book',
        theme_color: '#fffdf9',
        background_color: '#fdf8f0',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // skipWaiting is deliberately OFF. With it on, a new service worker took
        // over an already-open tab and purged the old precache, so the lazily
        // loaded views in App.jsx 404'd with "Failed to fetch dynamically
        // imported module" — a blank screen, while the update banner was still
        // politely asking the user to click Update. The new worker now waits
        // until the user reloads via that banner.
        skipWaiting: false,
        clientsClaim: false,
        // Fonts live in public/fonts/ and are precached with the rest of the app.
        // Demo photos (public/demo/, 3 MB) are deliberately not: they are only
        // needed in guest mode and are cached by the browser when first shown.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
      },
    }),
  ],
})
