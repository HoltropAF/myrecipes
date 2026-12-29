// Lint rules: recommended JS plus React hooks and fast-refresh checks.

import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  { files: ['scripts/**/*.mjs', 'tests/**/*.js'], languageOptions: { globals: globals.node } },
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      // __BUILD_DATE__ is injected by vite.config.js at build time.
      globals: { ...globals.browser, __BUILD_DATE__: 'readonly', __AUTHORS_SITE__: 'readonly', __BUILD_COMMIT__: 'readonly', __APP_VERSION__: 'readonly' },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
])
