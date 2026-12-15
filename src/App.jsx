// The app shell. Decides between sign-in, guest mode and the signed-in app,
// loads the recipe list (with an on-device cache for fast starts), keeps the
// user's preferences, and switches between the five bottom-nav tabs. Most
// screens are lazy-loaded from components/views/. Also shows the offline bar,
// the 💤 bar when the database doesn't answer, and the update banner.

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import { useBackLayer } from './lib/useBackLayer'

const RECIPE_CACHE_PREFIX = 'mr_recipes_v1'
const ENGLISH_LANGUAGE_RESET_PREFIX = 'mr_language_reset_en_20260825'
const APP_TABS = new Set(['home', 'recipes', 'shopping', 'stats', 'mealprep', 'settings'])

function readLastAppTab() {
  const urlTab = new URLSearchParams(location.search).get('tab')
  if (APP_TABS.has(urlTab)) return urlTab
  const historyTab = history.state?.mrTab
  if (APP_TABS.has(historyTab)) return historyTab
  try {
    const saved = sessionStorage.getItem('mr_active_tab_v1')
    return APP_TABS.has(saved) ? saved : 'home'
  } catch { return 'home' }
}

function readOpenRecipeId() {
  const urlId = new URLSearchParams(location.search).get('recipe')
  if (urlId) return urlId
  try { return sessionStorage.getItem('mr_open_recipe_v1') } catch { return null }
}

function appRoute(patch) {
  const url = new URL(location.href)
  for (const [key, value] of Object.entries(patch)) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  return `${url.pathname}${url.search}${url.hash}`
}

// The offline recipe cache is scoped per user. An unscoped key meant that on a
// shared device the next person to sign in saw the previous user's cookbook
// until their own fetch resolved.
const recipeCacheKey = (userId) => `${RECIPE_CACHE_PREFIX}_${userId}`

const resolveTheme = (theme) => theme === 'auto'
  ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  : theme

// Mirrors CSS's color-mix(in srgb, hexA weightA%, hexB) so the status-bar
// color can match a color-mix() background defined in CSS without duplicating
// the mix as a separate hardcoded value that would drift out of sync.
const hexToRgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const blendHex = (hexA, weightA, hexB) => {
  const [a, b] = [hexToRgb(hexA), hexToRgb(hexB)]
  return '#' + a.map((v, i) => Math.round(v * weightA + b[i] * (1 - weightA)).toString(16).padStart(2, '0')).join('')
}

function readCachedRecipes(userId) {
  if (!userId) return []
  try {
    const raw = localStorage.getItem(recipeCacheKey(userId))
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function writeCachedRecipes(userId, recipes) {
  if (!userId) return
  try {
    localStorage.setItem(recipeCacheKey(userId), JSON.stringify(recipes))
  } catch { /* quota full or storage disabled — the app works without a cache */ }
}

// Drop every user's cache (on sign-out), plus the legacy unscoped key.
function clearRecipeCaches() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(RECIPE_CACHE_PREFIX)) localStorage.removeItem(key)
    }
    // Per-recipe ingredient check state, which also grew without bound.
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('recipe_check_')) localStorage.removeItem(key)
    }
    // The optional birthday is personal and stays on the device only: signing out
    // removes it so it does not linger on a shared phone.
    clearBirthday()
  } catch { /* storage disabled — nothing was cached, so nothing to clear */ }
}

/**
 * Roll the cook log up per recipe: how many times, when last, and how it went.
 *
 * One pass over the log rather than a query per card. `count` keeps the shape
 * the recipe cards already expected, so nothing downstream had to change to
 * gain the rest.
 */
function buildCookStats(entries) {
  const stats = {}
  for (const entry of entries || []) {
    const id = entry?.recipe_id
    if (!id) continue
    if (!stats[id]) stats[id] = { count: 0, lastCooked: null, up: 0, down: 0 }
    const stat = stats[id]
    stat.count += 1
    if (entry.thumbs === 'up') stat.up += 1
    if (entry.thumbs === 'down') stat.down += 1
    // Dates are plain YYYY-MM-DD, so string comparison is date comparison.
    if (entry.cooked_date && (!stat.lastCooked || entry.cooked_date > stat.lastCooked)) {
      stat.lastCooked = entry.cooked_date
    }
  }
  return stats
}

// Read the Supabase session synchronously from localStorage so returning
// users skip the splash entirely. Returns null if not logged in, undefined
// if we can't tell (expired token or storage error — fall back to async getSession).
function readStoredSession() {
  try {
    const authKey = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'))
    if (!authKey) return null
    const data = JSON.parse(localStorage.getItem(authKey))
    if (!data?.access_token || !data?.user) return null
    // Return the session regardless of expiry. The Supabase SDK will auto-refresh
    // the access token on the first API call using the refresh_token. This avoids
    // showing the gyoza splash for the very common case where the token has simply
    // expired since the last visit (happens every hour).
    return data
  } catch { return undefined }
}
import { LanguageContext, useT } from './lib/i18n'
import { DEMO_RECIPES, DEMO_COOK_LOG, DEMO_MEAL_GROUPS, DEMO_SHOPPING_LIST } from './lib/demoData'
import AuthScreen from './components/AuthScreen'
import BottomNav from './components/BottomNav'
import FloatingActionButton from './components/FloatingActionButton'
import { loadSortPrefs, saveSortPrefs } from './lib/recipeSort'
import AllRecipesView from './components/views/AllRecipesView'
import HomeView from './components/views/HomeView'
import { MAX_FRIDGE_RECIPES, readNotebook, saveNotebook } from './lib/notebookPreferences'
import NotebookSettings from './components/views/NotebookSettings'
import UndoToast from './components/UndoToast'
import PullToRefresh from './components/PullToRefresh'
import FirstRunWizard from './components/FirstRunWizard'

// Lazy-load heavy views and overlays that aren't needed on the initial screen
const AddRecipeWizard  = lazy(() => import('./components/AddRecipeWizard'))
const RecipeImportScreen = lazy(() => import('./components/RecipeImportScreen'))
const RecipeDetail     = lazy(() => import('./components/RecipeDetail'))
const QuickLogCook     = lazy(() => import('./components/QuickLogCook'))
const ShoppingListView = lazy(() => import('./components/views/ShoppingListView'))
const StatsView        = lazy(() => import('./components/views/StatsView'))
const MealPrepView     = lazy(() => import('./components/views/MealPrepView'))
const SettingsView     = lazy(() => import('./components/views/SettingsView'))
import ErrorBoundary from './components/ErrorBoundary'
import { useOnline } from './lib/useOnline'
import SeasonLayer from './components/SeasonLayer'
import { clearBirthday } from './lib/birthday'
import { burstConfetti } from './lib/confetti'
import { canPlayEffect } from './lib/funPrefs'
import { haptic } from './lib/haptics'
import { evaluateMilestone } from './lib/milestones'
import { weeklyStreak, localISODate } from './lib/streak'
import { announce, createSequenceMatcher } from './lib/secrets'
import './App.css'
import './cookbook.css'

// Every lazily-loaded screen gets an error boundary as well as a Suspense
// boundary. Without one, a render error (or a chunk 404 after a deploy) leaves
// the user staring at a blank page with no way back.
const LazyScreen = ({ children }) => (
  <ErrorBoundary>
    <Suspense fallback={null}>{children}</Suspense>
  </ErrorBoundary>
)

function AppInner({ setLanguage }) {
  const { t, lang } = useT()
  const [session, setSession] = useState(readStoredSession)
  const [isGuest, setIsGuest] = useState(false)
  // `session` is already assigned by the time this initializer runs, so the
  // cache is read for the right user on the very first paint.
  const [recipes, setRecipes] = useState(() => readCachedRecipes(session?.user?.id))
  const [cookCounts, setCookCounts] = useState({})
  const [showWizard, setShowWizard] = useState(false)
  const wizardBack = useRef(null)
  const [addToFridge, setAddToFridge] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState(null)
  const [importDraft, setImportDraft] = useState(null)
  const [editInitialStep, setEditInitialStep] = useState(0)
  // True until the first fetch resolves. With a warm cache there is something
  // to read immediately, so the spinner is only for a genuinely empty screen.
  const [recipesLoaded, setRecipesLoaded] = useState(false)
  // True when Supabase itself doesn't answer while the device is online: a free
  // project that has gone to sleep, or an outage. Shown as a banner, not an error.
  const [dbAsleep, setDbAsleep] = useState(false)
  const [selectedRecipe, setSelectedRecipe] = useState(null)
  const [activeTab, setActiveTab] = useState(readLastAppTab)
  const [unitSystem, setUnitSystem] = useState('metric')
  const [showQuickLog, setShowQuickLog] = useState(false)
  const [recipeToPlan, setRecipeToPlan] = useState(null)
  const [guestMealGroups, setGuestMealGroups] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('mr-guest-meal-groups'))
      return Array.isArray(saved) && saved.length ? [...saved, ...DEMO_MEAL_GROUPS.filter(group => !saved.some(item => item.name === group.name))] : DEMO_MEAL_GROUPS
    } catch { return DEMO_MEAL_GROUPS }
  })
  const [showImport, setShowImport] = useState(false)
  const [theme, setTheme] = useState('auto') // 'light' | 'dark' | 'auto'
  const [palette, setPalette] = useState(() => {
    try { return localStorage.getItem('mr_palette_v1') || 'blush' } catch { return 'blush' }
  })
  const [defaultCategory, setDefaultCategory] = useState(null)
  const [recipeViewMode, setRecipeViewMode] = useState('folders') // 'folders' | 'list'
  const [recipeSearchMode, setRecipeSearchMode] = useState('title') // 'title' | 'ingredient'
  const [compactMode, setCompactMode] = useState(false)
  // Lifted out of AllRecipesView itself: that component fully unmounts
  // whenever a recipe is opened (App swaps to RecipeDetail), so state kept
  // there resets on every trip back from a recipe. Doesn't need to survive
  // a full reload the way compactMode does, just this mount/unmount cycle.
  // The sort, grouped view and "Linked first" choices are remembered on this
  // device (same lifting reason as above, plus they should survive a reload).
  const [sortPrefs, setSortPrefs] = useState(() => loadSortPrefs())
  const groupedView = sortPrefs.groupedView
  const updateSortPrefs = change => { saveSortPrefs(change); setSortPrefs(prev => ({ ...prev, ...change })) }
  const [mergeMode, setMergeMode] = useState(false)
  const [homeIcon, setHomeIcon] = useState(() => {
    try { return localStorage.getItem('mr_home_icon_v1') === 'cookbook' ? 'cookbook' : 'compass' } catch { return 'compass' }
  })
  const [prefillCategory, setPrefillCategory] = useState(null)
  const [collections, setCollections] = useState([])
  const [recipeGroups, setRecipeGroups] = useState([])
  const [collectionRecipeMap, setCollectionRecipeMap] = useState({})
  const [showAllergenDisclaimer, setShowAllergenDisclaimer] = useState(() => {
    try { return localStorage.getItem('mr_allergen_disclaimer_seen_v1') !== 'true' } catch { return true }
  })
  const dismissAllergenDisclaimer = () => {
    try {
      localStorage.setItem('mr_allergen_disclaimer_seen_v1', 'true')
    } catch { /* storage disabled — the disclaimer reappears next visit */ }
    setShowAllergenDisclaimer(false)
  }
  const [updateReady, setUpdateReady] = useState(false)
  // A small cheerful message (milestone, secret, logo). One at a time.
  const [funNotice, setFunNotice] = useState(null)
  const [cookDates, setCookDates] = useState(null)
  const [collectionsLoaded, setCollectionsLoaded] = useState(false)
  const [showFirstRun, setShowFirstRun] = useState(false)
  const online = useOnline()

  // A new service worker installs but waits (skipWaiting is off in vite.config,
  // so it can't purge the running tab's chunks out from under it). We show the
  // banner, and only activate it when the user says so.
  const waitingWorkerRef = useRef(null)
  const registrationRef = useRef(null)
  const updatingRef = useRef(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // Only reload for an update the user actually asked for; otherwise this
      // fires on first install and would reload the app out from under them.
      if (updatingRef.current) window.location.reload()
    })
    navigator.serviceWorker.ready.then(reg => {
      registrationRef.current = reg
      const markWaiting = (worker) => {
        waitingWorkerRef.current = worker
        setUpdateReady(true)
      }
      if (reg.waiting) markWaiting(reg.waiting)
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing
        if (!newWorker) return
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            markWaiting(newWorker)
          }
        })
      })
    })
  }, [])

  const checkForUpdate = async () => {
    const reg = registrationRef.current
    if (!reg) return { supported: false, found: false }
    try {
      await reg.update()
      const waiting = reg.waiting
      if (waiting) {
        waitingWorkerRef.current = waiting
        setUpdateReady(true)
      }
      return { supported: true, found: !!waiting }
    } catch {
      return { supported: true, found: false, failed: true }
    }
  }

  const applyUpdate = () => {
    const waiting = waitingWorkerRef.current
    if (waiting) {
      updatingRef.current = true
      waiting.postMessage({ type: 'SKIP_WAITING' })
      // If the worker never takes over, don't leave the user stuck on a dead
      // banner — reload anyway.
      setTimeout(() => window.location.reload(), 2000)
    } else {
      window.location.reload()
    }
  }

  // Apply the resolved theme (auto = follow system) to the document root
  useEffect(() => {
    const apply = () => document.documentElement.setAttribute('data-theme', resolveTheme(theme))
    apply()
    if (theme === 'auto') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      mq.addEventListener('change', apply)
      return () => mq.removeEventListener('change', apply)
    }
  }, [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette)
  }, [palette])

  // Status bar / notification tray color. Most screens sit on the plain
  // --card background, but Home has its own full-bleed "landscape" banner
  // (home-view.css) whose top band is --home-dark — a color-mix that uses a
  // *different* base color and ratio per theme (light blends --tomato-deep
  // with --charcoal at 78%; dark blends it with a fixed near-black at 55%,
  // since --charcoal itself flips to a light text color in dark mode). A
  // single static color, or one formula for both themes, can't be right.
  useEffect(() => {
    const style = getComputedStyle(document.documentElement)
    const card = style.getPropertyValue('--card').trim()
    const onHomeBanner = !selectedRecipe && activeTab === 'home'
    const tomatoDeep = style.getPropertyValue('--tomato-deep').trim()
    const color = onHomeBanner
      ? (resolveTheme(theme) === 'dark' ? blendHex(tomatoDeep, 0.55, '#171719') : blendHex(tomatoDeep, 0.78, style.getPropertyValue('--charcoal').trim()))
      : card
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta && color) meta.content = color
  }, [theme, palette, activeTab, selectedRecipe])

  const openRecipe = (recipe) => {
    try { sessionStorage.setItem('mr_open_recipe_v1', recipe.id) } catch { /* unavailable */ }
    setSelectedRecipe(recipe)
  }
  const openWizard = (prefill) => {
    // Guest mode is read-only for creating and editing. Refused here rather
    // than closed again afterwards, so no history entry is ever pushed.
    if (isGuest) return
    setEditingRecipe(null)
    setPrefillCategory(prefill || null)
    setShowWizard(true)
  }
  const TAB_TO_STEP = { info: 3, ingredients: 1, steps: 2, cooklog: 0, storage: 3 }
  const openEdit = (recipe, tab = 'info') => {
    setEditingRecipe(recipe)
    setEditInitialStep(TAB_TO_STEP[tab] ?? 0)
    setShowWizard(true)
  }
  const closeRecipe = () => {
    try { sessionStorage.removeItem('mr_open_recipe_v1') } catch { /* unavailable */ }
    setSelectedRecipe(null)
  }
  const closeWizard = () => {
    setImportDraft(null)
    setAddToFridge(false)
    setShowWizard(false)
    setEditingRecipe(null)
    setPrefillCategory(null)
  }

  useBackLayer(!!selectedRecipe, closeRecipe, 'recipe')
  useBackLayer(showWizard, () => wizardBack.current ? wizardBack.current() : closeWizard(), 'wizard')
  useBackLayer(showQuickLog, () => setShowQuickLog(false), 'quick-log')
  useBackLayer(showImport, () => setShowImport(false), 'recipe-import')
  useBackLayer(showFirstRun, () => setShowFirstRun(false), 'first-run')

  const selectedRecipeId = selectedRecipe?.id || null
  useEffect(() => {
    history.replaceState(
      { ...history.state },
      '',
      appRoute({ recipe: selectedRecipeId, recipeTab: selectedRecipeId ? (new URLSearchParams(location.search).get('recipeTab') || 'info') : null })
    )
  }, [selectedRecipeId])

  useEffect(() => {
    if (!history.state?.mrAppRoot) {
      const restoredTab = readLastAppTab()
      history.replaceState({ ...history.state, mrAppRoot: true, mrTab: restoredTab }, '')
      history.pushState({ ...history.state, mrAppRoot: true, mrTab: restoredTab }, '')
    }
    const handlePopState = event => {
      if (event.state?.mrTab) setActiveTab(event.state.mrTab)
      // Keep one same-page entry above the app root. On an installed PWA this
      // stops an accidental back gesture on Home from immediately closing it.
      if (event.state?.mrAppRoot && event.state?.mrTab === 'home' && !(event.state?.mrLayers || []).length) {
        history.pushState({ ...event.state }, '')
      }
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigateTab = (tab) => {
    if (tab === activeTab) return
    try { sessionStorage.setItem('mr_active_tab_v1', tab) } catch { /* unavailable */ }
    history.pushState({ ...history.state, mrTab: tab }, '', appRoute({ tab, recipe: null, recipeTab: null }))
    setActiveTab(tab)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') clearRecipeCaches()
      setSession(session)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const loadRecipes = async () => {
    if (isGuest) {
      setRecipes(DEMO_RECIPES)
      const recipeId = readOpenRecipeId()
      if (recipeId) setSelectedRecipe(current => current || DEMO_RECIPES.find(recipe => recipe.id === recipeId) || null)
      setCookCounts(buildCookStats(DEMO_COOK_LOG))
      return
    }
    const [{ data, error, status }, { data: logData }, { data: tagData }, { data: groupData }] = await Promise.all([
      supabase.from('recipes').select('*').order('created_at', { ascending: false }),
      // cooked_date and thumbs come along so cards can show "last cooked" and
      // Stats can surface loved-but-forgotten recipes, without a second query.
      supabase.from('cook_log').select('recipe_id, cooked_date, thumbs'),
      supabase.from('recipe_computed_tags').select('recipe_id, allergen_tags, is_vegan, is_vegetarian, is_pescatarian_or_better'),
      supabase.from('recipe_groups').select('id, name'),
    ])
    if (Array.isArray(groupData)) setRecipeGroups(groupData)
    // A failed fetch (offline, expired refresh token, 5xx) yields data === null.
    // Keep whatever is already on screen and in the cache rather than replacing
    // the cookbook with an empty list and destroying the offline copy.
    if (error || !Array.isArray(data)) {
      // No answer at all (status 0) or a server error, while the device says
      // it is online, means the database rather than the connection.
      if (navigator.onLine && (!status || status >= 500)) setDbAsleep(true)
      setRecipesLoaded(true)
      return
    }
    setDbAsleep(false)
    const tagMap = {}
    for (const row of (tagData || [])) tagMap[row.recipe_id] = row
    const freshRecipes = data.map(r => ({
      ...r,
      allergen_tags: tagMap[r.id]?.allergen_tags || [],
      is_vegan: tagMap[r.id]?.is_vegan ?? false,
      is_vegetarian: tagMap[r.id]?.is_vegetarian ?? false,
      is_pescatarian_or_better: tagMap[r.id]?.is_pescatarian_or_better ?? false,
    }))
    setRecipes(freshRecipes)
    const recipeId = readOpenRecipeId()
    // Prefer the freshly fetched copy over whatever's already selected — a
    // recipe left open across a reload or pull-to-refresh otherwise keeps
    // showing the state it had at the moment it opened forever, since it's
    // already non-null by the time this runs.
    if (recipeId) setSelectedRecipe(current => freshRecipes.find(recipe => recipe.id === recipeId) || current || null)
    writeCachedRecipes(session?.user?.id, freshRecipes)
    if (Array.isArray(logData)) { setCookCounts(buildCookStats(logData)); setCookDates(logData.map(entry => entry.cooked_date).filter(Boolean)) }
    setRecipesLoaded(true)
    return freshRecipes
  }

  const loadCollections = async () => {
    if (!session?.user?.id) return
    const [{ data: cols }, { data: links }] = await Promise.all([
      supabase.from('collections').select('*').order('created_at'),
      supabase.from('collection_recipes').select('collection_id, recipe_id'),
    ])
    setCollections(cols || [])
    setCollectionsLoaded(true)
    const map = {}
    for (const { collection_id, recipe_id } of links || []) {
      if (!map[collection_id]) map[collection_id] = new Set()
      map[collection_id].add(recipe_id)
    }
    setCollectionRecipeMap(map)
  }

  const enterGuestMode = () => {
    setIsGuest(true)
    setRecipes(DEMO_RECIPES)
    setCookCounts(buildCookStats(DEMO_COOK_LOG))
  }

  const exitGuestMode = () => {
    setIsGuest(false)
    setRecipes([])
    navigateTab('recipes')
  }

  // Keyed on the user id, not the session object. Supabase hands us a brand new
  // session object every time the access token rotates (hourly), which would
  // otherwise re-run these and clobber unsaved Settings edits.
  useEffect(() => {
    if (!session) return
    let cancelled = false
    ;(async () => {
      await Promise.all([loadRecipes(), loadCollections()])
      if (cancelled) return
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id])

  useEffect(() => {
    if (!session || isGuest) return
    supabase.from('user_preferences').select('*').eq('user_id', session.user.id).maybeSingle()
      .then(async ({ data }) => {
        if (!data) {
          setShowFirstRun(true)
          return
        }
        if (data.unit_system) setUnitSystem(data.unit_system)
        if (data.theme) setTheme(data.theme)
        if (data.default_category) setDefaultCategory(data.default_category)
        if (data.recipe_view_mode) setRecipeViewMode(data.recipe_view_mode)
        if (data.recipe_search_mode) setRecipeSearchMode(data.recipe_search_mode)
        if (data.compact_mode !== null && data.compact_mode !== undefined) setCompactMode(data.compact_mode)
        const languageResetKey = `${ENGLISH_LANGUAGE_RESET_PREFIX}_${session.user.id}`
        let shouldResetLanguage = false
        try {
          shouldResetLanguage = localStorage.getItem(languageResetKey) !== 'true'
        } catch { /* storage disabled — retain the saved account preference */ }

        if (shouldResetLanguage) {
          setLanguage('en')
          const { error } = await supabase.from('user_preferences').upsert({
            user_id: session.user.id,
            language: 'en',
            updated_at: new Date().toISOString(),
          })
          if (!error) {
            try { localStorage.setItem(languageResetKey, 'true') } catch { /* storage disabled */ }
          }
        } else if (data.language) {
          setLanguage(data.language)
        }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id, isGuest])

  const savePreferences = async (patch) => {
    if (!session || isGuest) return
    await supabase.from('user_preferences').upsert({
      user_id: session.user.id, updated_at: new Date().toISOString(), ...patch,
    })
  }

  const toggleUnitSystem = async () => {
    const next = unitSystem === 'metric' ? 'us' : 'metric'
    setUnitSystem(next)
    savePreferences({ unit_system: next })
  }

  // Settings apply immediately; each control sends the complete current
  // preference snapshot so local state and Supabase stay in step.
  const handleSaveSettings = async (draft) => {
    setTheme(draft.theme)
    setPalette(draft.palette || 'blush')
    try { localStorage.setItem('mr_palette_v1', draft.palette || 'blush') } catch { /* storage disabled */ }
    setDefaultCategory(draft.defaultCategory)
    setUnitSystem(draft.unitSystem)
    setRecipeViewMode(draft.recipeViewMode)
    setRecipeSearchMode(draft.recipeSearchMode)
    setCompactMode(draft.compactMode)
    setHomeIcon(draft.homeIcon)
    try { localStorage.setItem('mr_home_icon_v1', draft.homeIcon) } catch { /* storage disabled */ }
    if (draft.language) setLanguage(draft.language)
    await savePreferences({
      theme: draft.theme,
      default_category: draft.defaultCategory,
      unit_system: draft.unitSystem,
      recipe_view_mode: draft.recipeViewMode,
      recipe_search_mode: draft.recipeSearchMode,
      compact_mode: draft.compactMode,
      language: draft.language,
    })
  }

  // Messages announced from elsewhere (secret unlock, logo tap).
  useEffect(() => {
    const onAnnounce = event => setFunNotice({ id: Date.now(), text: event.detail?.message })
    window.addEventListener('mr-announce', onAnnounce)
    return () => window.removeEventListener('mr-announce', onAnnounce)
  }, [])

  // Konami code: harmless, keyboard only, and ignored while typing in a field.
  useEffect(() => {
    const match = createSequenceMatcher()
    const onKey = event => {
      const el = event.target
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (match(event.key)) {
        burstConfetti({ count: 36, shapes: ['🥟'] })
        setFunNotice({ id: Date.now(), text: t('fun.foundation.secret.konami') })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [t])

  // Milestones: shown once each, remembered on this device. The first look
  // only records where you already are (see milestones.js).
  useEffect(() => {
    if (isGuest || !session?.user?.id || !recipesLoaded) return
    const key = 'mr_milestones_v1_' + session.user.id
    let state
    try { state = JSON.parse(localStorage.getItem(key)) || {} } catch { state = {} }
    const checks = [['recipes', recipes.length]]
    if (collectionsLoaded) checks.push(['collections', collections.length])
    if (cookDates) checks.push(['streak', weeklyStreak(cookDates, localISODate()).streak])
    let message = null
    for (const [kind, count] of checks) {
      const result = evaluateMilestone(state, kind, count)
      state = result.state
      if (result.celebrate && !message) {
        message = kind === 'streak' ? t('fun.foundation.milestone.streak')(result.celebrate) : t('fun.foundation.milestone.' + kind + '.' + result.celebrate)
      }
    }
    try { localStorage.setItem(key, JSON.stringify(state)) } catch { /* storage disabled: may repeat next visit */ }
    if (message && canPlayEffect('celebration')) {
      burstConfetti()
      announce(message)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuest, session?.user?.id, recipesLoaded, recipes.length, collectionsLoaded, collections.length, cookDates])

  const [setupBannerDismissed, setSetupBannerDismissed] = useState(false)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleteNotice, setDeleteNotice] = useState(null)
  const deleteTimer = useRef(null)

  const handleDelete = (recipe) => {
    if (deleteTimer.current !== null) {
      setDeleteNotice('app.deleteBusy')
      return
    }
    setDeleteNotice(null)
    haptic('delete')
    closeRecipe()
    setPendingDelete(recipe)
    if (isGuest) setRecipes(prev => prev.filter(row => row.id !== recipe.id))

    deleteTimer.current = setTimeout(async () => {
      deleteTimer.current = -1
      setPendingDelete(null)
      try {
        if (isGuest) return
        const { data, error } = await supabase.from('recipes').delete().eq('id', recipe.id).select('id').maybeSingle()
        if (error || !data) throw error || new Error('Recipe was not deleted')
        setRecipes(prev => prev.filter(row => row.id !== recipe.id))
        setDeleteNotice(null)
      } catch {
        setDeleteNotice('app.deleteFailed')
      } finally {
        deleteTimer.current = null
      }
    }, 5000)
  }

  const undoDelete = () => {
    if (!pendingDelete || deleteTimer.current === null || deleteTimer.current === -1) return
    clearTimeout(deleteTimer.current)
    deleteTimer.current = null
    if (isGuest) setRecipes(prev => [pendingDelete, ...prev])
    setPendingDelete(null)
    setDeleteNotice(null)
  }

  if (session === undefined) {
    return (
      <div style={{
        minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'var(--parchment)', gap: 14,
      }}>
        <div className="loading-gyoza loading-gyoza--pulse" aria-hidden="true" style={{ fontSize: 56 }}>🥟</div>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, color: 'var(--tomato-deep)' }}>myrecipes</div>
        <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--charcoal-soft)', fontSize: 12 }}>{t('app.warmingUp')}</div>
      </div>
    )
  }

  if (!session && !isGuest) {
    return <AuthScreen onGuest={enterGuestMode} />
  }

  if (showWizard && isGuest) return null

  const importScreen = showImport && !isGuest ? <LazyScreen><RecipeImportScreen recipes={recipes} onImported={loadRecipes} onReview={draft => {
      const open = () => { openWizard(); setImportDraft(draft) }
      if (history.state?.mrLayers?.at(-1)?.startsWith('mr-recipe-import-')) window.addEventListener('popstate', open, { once: true })
      else open()
      setShowImport(false)
    }} onClose={() => setShowImport(false)} /></LazyScreen> : null

  const wizardScreen = showWizard ? (
      <LazyScreen>
        <AddRecipeWizard
          collections={collections}
          backHandlerRef={wizardBack}
          existingCategories={[...new Set(recipes.map(r => r.category).filter(Boolean))]}
          existingSubcategories={recipes.reduce((map, r) => {
            if (r.category && r.subcategory) {
              if (!map[r.category]) map[r.category] = []
              if (!map[r.category].includes(r.subcategory)) map[r.category].push(r.subcategory)
            }
            return map
          }, {})}
          existingGroups={[...new Set(recipes.flatMap(r => (r.ingredients || []).map(g => g.group).filter(Boolean)))]}
          existingTags={[...new Set(recipes.flatMap(r => r.tags || []))]}
          existingRecipe={editingRecipe}
          initialRecipe={importDraft}
          initialStep={editingRecipe ? editInitialStep : 0}
          prefillCategory={prefillCategory}
          onClose={closeWizard}
          onSwitchToImport={addToFridge ? null : () => {
            closeWizard()
            // Let the wizard's deferred history.back() run before the import
            // screen pushes its own history entry (same race as DecideCard).
            setTimeout(() => setShowImport(true), 0)
          }}
          onSaved={async (updated) => {
            if (addToFridge && updated?.id && session?.user?.id) {
              const scope = session.user.id
              const { recipeIds, foodItems } = readNotebook(scope)
              if (recipeIds.length + foodItems.length < MAX_FRIDGE_RECIPES) {
                saveNotebook(scope, { recipeIds: [...new Set([...recipeIds, updated.id])] })
              }
            }
            closeWizard()
            // The row returned by .select().single() has no allergen_tags/diet
            // flags — those are merged in from recipe_computed_tags during
            // loadRecipes. Re-select from the refreshed list so the Info tab
            // doesn't lose its badges after an edit.
            const [fresh] = await Promise.all([loadRecipes(), loadCollections()])
            if (selectedRecipe) {
              setSelectedRecipe(fresh?.find(r => r.id === updated?.id) || updated)
            }
          }}
        />
      </LazyScreen>
  ) : null

  const detailScreen = selectedRecipe ? (
      <LazyScreen>
        <RecipeDetail
          key={selectedRecipe.id}
          recipe={selectedRecipe}
          onClose={closeRecipe}
          onDelete={isGuest ? null : handleDelete}
          onEdit={isGuest ? null : openEdit}
          unitSystem={unitSystem}
          onToggleUnitSystem={toggleUnitSystem}
          isGuest={isGuest}
          collections={isGuest ? [] : collections}
          collectionRecipeMap={isGuest ? {} : collectionRecipeMap}
          onCollectionsChanged={loadCollections}
          onCookLogged={isGuest ? null : loadRecipes}
          onSchedule={recipe => {
            const open = () => { setRecipeToPlan(recipe); navigateTab('mealprep') }
            const recipeLayer = history.state?.mrLayers?.some(layer => layer.startsWith('mr-recipe-'))
            if (recipeLayer) window.addEventListener('popstate', open, { once: true })
            closeRecipe()
            if (!recipeLayer) open()
          }}
          catalog={recipes}
          onFavouriteChanged={(id, value) => setRecipes(prev => prev.map(r => r.id === id ? { ...r, wishlist: value } : r))}
        />
      </LazyScreen>
  ) : null

  return (
    <>
    <div inert={Boolean(importScreen || wizardScreen || detailScreen)} style={{ height: '100dvh', overflow: 'hidden', background: 'var(--parchment)', display: importScreen || wizardScreen || detailScreen ? 'none' : 'flex', flexDirection: 'column' }}>
      {showFirstRun && (
        <FirstRunWizard
          userId={session?.user?.id}
          setLanguage={setLanguage}
          onDone={() => {
            setShowFirstRun(false)
            loadRecipes()
          }}
        />
      )}
      {/* The allergen note asks for an explicit "got it" once, but as a card at the top
          rather than a pop-up, so it never blocks the cookbook behind it. */}
      {showAllergenDisclaimer && (
        <section role="note" aria-labelledby="allergen-note-title" style={{
          margin: '10px 12px 0', background: 'var(--card)', border: '1px solid var(--tomato)', borderRadius: 12,
          padding: '14px 16px',
        }}>
          <h2 id="allergen-note-title" style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 600, color: 'var(--tomato-deep)', margin: '0 0 6px' }}>
            {t('app.disclaimerTitle')}
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--charcoal)', lineHeight: 1.55, margin: '0 0 12px' }}>
            {t('app.disclaimerBody')}
          </p>
          <button
            onClick={dismissAllergenDisclaimer}
            style={{
              padding: '9px 14px', borderRadius: 9, border: 'none', cursor: 'pointer',
              background: 'var(--tomato)', color: '#fffdf9', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 13,
            }}
          >{t('app.disclaimerAck')}</button>
        </section>
      )}
      {/* Reading the cookbook still works offline — it is served from the
          cache. Saving does not. Say which, rather than letting a write fail
          silently and look like the app is broken. */}
      {!online && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          padding: '8px 16px', background: 'var(--parchment-dim)',
          borderBottom: '1px solid var(--tomato)',
          fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--tomato-deep)',
        }}>
          <span style={{
            width: 7, height: 7, borderRadius: 99, background: 'var(--tomato)', flexShrink: 0,
          }} />
          <span>{recipes.length > 0 ? t('app.offlineWithCache')(recipes.length) : t('app.offline')}</span>
        </div>
      )}

      {online && dbAsleep && !isGuest && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flexWrap: 'wrap',
          padding: '8px 16px', background: 'var(--parchment-dim)',
          borderBottom: '1px solid var(--mustard)', textAlign: 'center',
          fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal)',
        }}>
          <span aria-hidden="true">💤</span>
          <span>{t('app.napping')(recipes.length)}</span>
          <button
            onClick={() => loadRecipes()}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, fontWeight: 700, color: 'var(--tomato-deep)', textDecoration: 'underline' }}
          >{t('app.tryAgain')}</button>
        </div>
      )}

      {updateReady && (
        <div style={{
          position: 'fixed', bottom: 72, left: '50%', transform: 'translateX(-50%)',
          width: 'calc(100% - 32px)', maxWidth: 448,
          background: 'var(--card)', border: '1px solid var(--tomato)', borderRadius: 12,
          padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12,
          zIndex: 200, boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: 'var(--tomato-deep)' }}>
              {t('app.updateAvailable')}
            </div>
            <div style={{ fontSize: 11, color: 'var(--charcoal-soft)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
              {t('app.updateReady')}{' '}
              <a
                href="https://github.com/HoltropAF/myrecipes/blob/main/changelog.md"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--tomato-deep)', fontWeight: 600 }}
              >{t('app.updateChangelog')}</a>
            </div>
          </div>
          <button
            onClick={() => setUpdateReady(false)}
            style={{ background: 'none', border: 'none', color: 'var(--charcoal-soft)', cursor: 'pointer', fontSize: 18, padding: '0 4px', lineHeight: 1, flexShrink: 0 }}
          >×</button>
          <button
            onClick={applyUpdate}
            style={{ background: 'var(--tomato)', border: 'none', borderRadius: 8, color: '#fffdf9', fontSize: 12, fontWeight: 700, padding: '7px 14px', cursor: 'pointer', fontFamily: 'var(--font-body)', flexShrink: 0 }}
          >{t('app.updateBtn')}</button>
        </div>
      )}
      {isGuest && !setupBannerDismissed && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          padding: '9px 40px 9px 16px', position: 'relative',
          background: 'var(--sage-light)', borderBottom: '1px solid var(--line)',
          fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--sage)',
        }}>
          <span>{t('app.setupPrompt')}</span>
          <a
            href="/setup.html"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--tomato)', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}
          >{t('app.setupLink')}</a>
          <button
            onClick={() => setSetupBannerDismissed(true)}
            style={{
              position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
              background: 'none', border: 'none', color: 'var(--sage)',
              cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: '4px 6px',
              fontFamily: 'inherit',
            }}
          >×</button>
        </div>
      )}
      <PullToRefresh onRefresh={loadRecipes} fadeKey={activeTab} className={activeTab !== "home" && (activeTab !== "settings" || isGuest) ? "main-page-stripes" : undefined} style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingTop: activeTab === 'home' || (activeTab === 'settings' && !isGuest) ? 0 : 20, containerType: activeTab === 'home' ? 'size' : undefined }}>
        {activeTab === 'home' && (
          <HomeView recipes={recipes} cookStats={cookCounts} onSelectRecipe={openRecipe} onAddRecipe={openWizard} onImportRecipe={() => setShowImport(true)} onLogCook={() => setShowQuickLog(true)} onCreateFridgeRecipe={isGuest ? undefined : () => { openWizard(); setAddToFridge(true) }} onOpenStats={() => navigateTab('stats')} onOpenPlanner={(recipe = null) => { setRecipeToPlan(recipe); navigateTab('mealprep') }} isGuest={isGuest} scope={isGuest ? 'guest' : session?.user?.id} demoMealGroups={isGuest ? guestMealGroups : null} />
        )}
        {activeTab === 'recipes' && (
          <AllRecipesView
            recipes={recipes}
            loading={!isGuest && !recipesLoaded && recipes.length === 0}
            onSelect={openRecipe}
            searchMode={recipeSearchMode}
            compactMode={compactMode}
            onCompactModeChange={value => { setCompactMode(value); savePreferences({ compact_mode: value }) }}
            groupedView={groupedView}
            sortBy={sortPrefs.sortBy}
            onSortChange={sortBy => updateSortPrefs({ sortBy })}
            linkedFirst={sortPrefs.linkedFirst}
            onLinkedFirstChange={linkedFirst => updateSortPrefs({ linkedFirst })}
            mergeMode={mergeMode}
            onMergeModeChange={setMergeMode}
            onGroupedViewChange={groupedView => updateSortPrefs({ groupedView })}
            cookCounts={cookCounts}
            collections={isGuest ? [] : collections}
            collectionRecipeMap={isGuest ? {} : collectionRecipeMap}
            onCollectionsChanged={loadCollections}
            isGuest={isGuest}
            onRecipesChanged={loadRecipes}
            onFavouriteChanged={(id, value) => setRecipes(prev => prev.map(row => row.id === id ? { ...row, wishlist: value } : row))}
            recipeGroups={isGuest ? [] : recipeGroups}
          />
        )}
        {activeTab === 'shopping' && (
          <LazyScreen>
            <ShoppingListView userId={session?.user?.id} isGuest={isGuest} recipes={recipes} demoItems={isGuest ? DEMO_SHOPPING_LIST : []} />
          </LazyScreen>
        )}
        {activeTab === 'stats' && (
          <LazyScreen>
            <StatsView recipes={recipes} isGuest={isGuest} demoCookLog={isGuest ? DEMO_COOK_LOG : null} onSelectRecipe={openRecipe} />
          </LazyScreen>
        )}
        {activeTab === 'mealprep' && (
          <LazyScreen>
            <MealPrepView
              initialRecipe={recipeToPlan}
              onInitialRecipeOpened={() => setRecipeToPlan(null)}
              onGuestMealGroupsChanged={groups => {
                setGuestMealGroups(groups)
                try { localStorage.setItem('mr-guest-meal-groups', JSON.stringify(groups)) } catch { /* unavailable storage */ }
              }}
              recipes={recipes}
              onSelectRecipe={openRecipe}
              isGuest={isGuest}
              demoMealGroups={isGuest ? guestMealGroups : null}
              demoShoppingRecipeIds={isGuest ? [...new Set(DEMO_SHOPPING_LIST.map(item => item.recipe_id).filter(Boolean))] : []}
              cookStats={cookCounts}
              collections={isGuest ? [] : collections}
              collectionRecipeMap={isGuest ? {} : collectionRecipeMap}
              onCollectionsChanged={loadCollections}
            />
          </LazyScreen>
        )}
        {activeTab === 'settings' && (
          isGuest ? (
            <div style={{ padding: '0 20px 100px' }}>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 600, color: 'var(--tomato-deep)', marginBottom: 16 }}>{t('settings.title')}</h1>
              <div style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12, padding: '14px 16px', marginBottom: 14 }}>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--charcoal)', lineHeight: 1.6 }}>
                  {t('app.guestSettingsMsg')}
                </div>
              </div>
              <NotebookSettings scope="guest" />
              <button
                onClick={exitGuestMode}
                style={{
                  width: '100%', padding: '12px 0', borderRadius: 10, border: '1px solid var(--line)',
                  background: 'none', color: 'var(--tomato-deep)', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 15, cursor: 'pointer',
                }}
              >{t('app.exitGuestBtn')}</button>
            </div>
          ) : (
            <LazyScreen>
              <SettingsView
                notebookScope={session.user.id}
                userEmail={session.user.email}
                recipes={recipes}
                onRecipesChanged={loadRecipes}
                theme={theme}
                palette={palette}
                defaultCategory={defaultCategory}
                unitSystem={unitSystem}
                recipeViewMode={recipeViewMode}
                recipeSearchMode={recipeSearchMode}
                compactMode={compactMode}
                homeIcon={homeIcon}
                language={lang}
                onSavePreferences={handleSaveSettings}
                updateReady={updateReady}
                onApplyUpdate={applyUpdate}
                onCheckUpdate={checkForUpdate}
              />
            </LazyScreen>
          )
        )}
      </PullToRefresh>
      {!isGuest && activeTab !== 'home' && activeTab !== 'settings' && !(activeTab === 'recipes' && mergeMode) && <FloatingActionButton onAddRecipe={openWizard} onImportRecipe={() => setShowImport(true)} onGroupRecipes={() => { navigateTab('recipes'); setMergeMode(true) }} onLogCook={() => setShowQuickLog(true)} />}
      <BottomNav active={activeTab} onChange={navigateTab} homeIcon={homeIcon} />

      {showQuickLog && !isGuest && (
        <LazyScreen>
          <QuickLogCook
            recipes={recipes}
            onClose={() => setShowQuickLog(false)}
            onLogged={() => { setShowQuickLog(false); loadRecipes() }}
          />
        </LazyScreen>
      )}

      <SeasonLayer />
      {funNotice && !pendingDelete && !deleteNotice && (
        <UndoToast key={funNotice.id} message={funNotice.text} duration={4200} onDismiss={() => setFunNotice(null)} />
      )}
      {deleteNotice && !pendingDelete && (
        <UndoToast key={deleteNotice} message={t(deleteNotice)} onDismiss={() => setDeleteNotice(null)} />
      )}
      {pendingDelete && (
        <UndoToast
          message={t(isGuest ? 'app.deleted' : 'app.deleteScheduled')(pendingDelete.title)}
          onUndo={undoDelete}
        />
      )}
    </div>
    {importScreen || wizardScreen || detailScreen}
    </>
  )
}

function App() {
  const [language, setLanguage] = useState('en')
  return (
    <LanguageContext.Provider value={language}>
      <AppInner setLanguage={setLanguage} />
    </LanguageContext.Provider>
  )
}

export default App
