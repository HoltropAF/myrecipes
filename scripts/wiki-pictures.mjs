// Takes every screenshot in docs/wiki/images: the built app with its demo cookbook, signed in
// to a pretend database, on a Saturday in September. All pictures have the same size, 360 by
// 640 with 8 clear at both sides, so that they line up in rows of three.
//   VITE_SUPABASE_URL=https://example.supabase.co VITE_SUPABASE_ANON_KEY=x npm run build
//   npm install --no-save puppeteer-core
//   CHROME_PATH=/path/to/chrome node scripts/wiki-pictures.mjs [names…]
// Add --out=<folder> or --dist=<folder> for other places.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2), option = name => args.find(arg => arg.startsWith(`--${name}=`))?.split('=')[1]
const out = option('out') || path.join(root, 'docs/wiki/images'), dist = option('dist') || path.join(root, 'dist')
const puppeteer = createRequire(path.join(process.env.PUPPETEER_FROM || root, 'x.js'))('puppeteer-core')
const NOW = new Date('2026-09-19T17:10:00').getTime()

// The demo builds its week and its cook log around today, so today is moved first.
const RealDate = Date
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])) } static now() { return NOW } }
const { DEMO_RECIPES, DEMO_COOK_LOG, DEMO_SHOPPING_LIST, DEMO_MEAL_GROUPS } = await import('../src/lib/demoData.js')
globalThis.Date = RealDate

const USER = '00000000-0000-4000-8000-000000000001'
const bowls = { id: 'group-bowls', user_id: USER, name: 'Quick bowls', description: 'Two easy ones for busy evenings. Swap the noodles for rice and it still works.', created_at: '2026-05-01' }
const recipes = DEMO_RECIPES.map(recipe => ({ ...recipe, user_id: USER, group_id: ['demo-ramenbowl', 'demo-kimchirice'].includes(recipe.id) ? bowls.id : null, wishlist: recipe.wishlist || recipe.id === 'demo-shakshuka' }))
const collections = [['dopamine', 'Dopamine Menu', '✨'], ['weeknight', 'Weeknight', '🍜'], ['guests', 'For guests', '🎉']].map(([id, name, emoji], i) => ({ id, name, emoji, user_id: USER, created_at: `2026-04-0${i + 1}` }))
const tables = {
  recipes, collections, recipe_groups: [bowls], shopping_list: DEMO_SHOPPING_LIST.map(item => ({ ...item, user_id: USER })),
  cook_log: DEMO_COOK_LOG, meal_groups: DEMO_MEAL_GROUPS.map(group => ({ ...group, user_id: USER, created_at: '2026-09-14' })),
  collection_recipes: [['weeknight', 'demo-shakshuka'], ['weeknight', 'demo-ramenbowl'], ['weeknight', 'demo-kimchirice'], ['dopamine', 'demo-shakshuka'], ['guests', 'demo-tiramisu']].map(([collection_id, recipe_id]) => ({ collection_id, recipe_id })),
  recipe_computed_tags: [{ recipe_id: 'demo-shakshuka', allergen_tags: ['egg'], is_vegan: false, is_vegetarian: true, is_pescatarian_or_better: true }],
  user_preferences: [{ user_id: USER, unit_system: 'metric', theme: 'light', language: 'en', recipe_search_mode: 'title', compact_mode: false }],
}
const session = { access_token: 'x.x.x', refresh_token: 'x', token_type: 'bearer', expires_in: 360000, expires_at: Math.floor(NOW / 1000) + 360000, user: { id: USER, email: 'robin@example.com', aud: 'authenticated', role: 'authenticated' } }
const pasted = `--- RECIPE ---
Name: Green shakshuka
Short description: With spinach and feta
Servings: 2
Total time (minutes): 30
Category: Main dishes
Source (link or description): https://example.com/green-shakshuka

INGREDIENTS
4 | | eggs
400 | g | spinach
100 | g | feta
1 | | onion
0.5 | tsp | cumin

STEPS
1. Fry the onion for 8 minutes.
2. Add the spinach and simmer for 5 minutes.
3. Make four wells, crack in the eggs and cook until set.
--- END RECIPE ---`

const recipe = (tab, more = {}) => ({ url: '/?tab=recipes', ...more, do: ['=Shakshuka', `[role=tab][id$=${tab}]`, ...(more.do || [])] })
const settings = (tab, more = {}) => ({ url: '/?tab=settings', ...more, do: [`=${tab}`, ...(more.do || [])] })
// `do` lists what to tap (a CSS selector, or "=Text" for a button), or [selector, text to type].
// `card` shows an open sheet by itself; `marks` numbers what the text talks about.
export const pictures = {
  start: { signedOut: true, url: '/', marks: ['input[type=email]', '=Email me a link instead', '=Use it on this device', '=Continue as guest'], scroll: 330 },
  welcome: { url: '/', fresh: true, do: ['=English'] },
  'tab-bar': { url: '/?tab=home', marks: ['nav button:nth-of-type(1)', 'nav button:nth-of-type(2)', 'nav button:nth-of-type(3)', 'nav button:nth-of-type(4)', 'nav button:nth-of-type(5)'] },
  'add-menu': { url: '/?tab=recipes', do: ['=+'] },
  wizard: { url: '/?tab=recipes', do: ['=+', '=Add recipe'] },
  import: { url: '/?tab=recipes', do: ['=+', '=Import recipe'] },
  'import-preview': { url: '/?tab=recipes', do: ['=+', '=Import recipe', ['textarea', pasted], '=Preview pasted recipe'], scroll: 5000 },
  'import-chat': { url: '/?tab=recipes', do: ['=+', '=Import recipe'], scroll: 330 },
  home: { url: '/?tab=home', marks: ['.notebook-tonight', '.notebook-fridge', '.notebook-almost', '.notebook-tools-trigger', '.notebook-art'] },
  'kitchen-tools': { url: '/?tab=home', do: ['.notebook-tools-trigger'], card: '.home-tools' },
  'decide-pick': { url: '/?tab=home', do: ['.notebook-tools-trigger', '=Can\'t decide', '=Dinner'], wait: 3500 },
  fridge: { url: '/?tab=home', do: ['.notebook-tools-trigger', '=What can I make', ['[role=dialog] input', 'eieren, ui, paprika, tomatenblokjes, tomatenpuree, knoflook, brood']], wait: 900 },
  recipes: { url: '/?tab=recipes', marks: ['=Surprise me', 'input[aria-label*=Search]', '[aria-label*=Filters]', '.mr-rtabs'] },
  flip: { url: '/?tab=recipes', do: ['.mr-flip__btn[aria-label*=ramenbowl]'] },
  surprise: { url: '/?tab=recipes', do: ['=Surprise me', '=Roll'], wait: 3500 },
  filters: { url: '/?tab=recipes', do: ['[aria-label*=Filters]'] },
  collections: { url: '/?tab=recipes', do: ['=Collections', '=Weeknight'] },
  'collection-edit': { url: '/?tab=recipes', do: ['=Collections', '=Weeknight', '=Edit collection'] },
  linked: { url: '/?tab=recipes', store: { mr_recipes_grouped_v1: 'true' }, do: ['=Quick bowls'] },
  info: recipe('info'), ingredients: recipe('ingredients', { marks: ['=g / ml', 'input[type=range]', '=+ Add to list'] }), steps: recipe('steps'), log: recipe('cooklog'), storage: recipe('storage'),
  cooking: recipe('steps', { do: ['=Start cooking'], marks: ['=Exit', '.mr-cook-ingredients', '.mr-awake', '=Next'] }),
  'cooking-timer': recipe('steps', { do: ['=Start cooking', '=Next', '=Next', '.mr-timer-chip'] }),
  'cooking-ingredients': recipe('steps', { do: ['=Start cooking', '.mr-cook-ingredients'] }),
  timers: recipe('steps', { do: ['=Start cooking', '=Next', '=Next', '.mr-timer-chip', '=Exit', '.mr-tray'] }),
  list: { url: '/?tab=shopping', marks: ['input:not([type=checkbox])', '=By type', 'label', '=Share list'] },
  plan: { url: '/?tab=mealprep', marks: ['.meal-planner__day-strip', '=Add a recipe', '=Other plan'] },
  'plan-other': { url: '/?tab=mealprep', do: ['=Other plan'] },
  stats: { url: '/?tab=stats' },
  settings: settings('General'), 'settings-app': settings('App'), 'settings-data': settings('Data'),
}

const sleep = ms => new Promise(done => setTimeout(done, ms))
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' }
const server = http.createServer((request, response) => {
  const name = new URL(request.url, 'http://x').pathname, file = path.join(dist, name === '/' ? 'index.html' : name)
  if (!file.startsWith(dist) || !fs.existsSync(file)) { response.writeHead(404); return response.end() }
  response.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }); response.end(fs.readFileSync(file))
})

function answer(request) {
  const url = new URL(request.url()), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' }
  if (request.method() === 'OPTIONS') return { status: 204, headers }
  if (url.pathname.startsWith('/auth/')) return { status: 200, headers, body: JSON.stringify(url.pathname.endsWith('/user') ? session.user : session) }
  let rows = tables[url.pathname.split('/').pop()] || []
  for (const [key, value] of url.searchParams) if (value.startsWith('eq.')) rows = rows.filter(row => String(row[key]) === value.slice(3))
  const one = (request.headers().accept || '').includes('vnd.pgrst.object')
  return { status: 200, headers: { ...headers, 'content-range': `0-${rows.length}/${rows.length}`, 'access-control-expose-headers': '*' }, body: JSON.stringify(one ? rows[0] ?? null : rows) }
}

// In the page: finds a selector, or the last visible button or link that starts with a text.
const find = what => {
  const visible = element => element.checkVisibility?.({ checkOpacity: true }) && element.getBoundingClientRect().width > 0
  if (!what.startsWith('=')) return [...document.querySelectorAll(what)].filter(visible).at(-1)
  const clean = text => (text || '').replace(/^[^\p{L}\p{N}+]+/u, '').trim(), all = [...document.querySelectorAll('button,a,summary,[role=button],[role=tab]')].filter(visible)
  return all.filter(element => clean(element.textContent) === what.slice(1)).at(-1) || all.filter(element => clean(element.textContent).startsWith(what.slice(1))).at(-1) || all.filter(element => element.textContent.includes(what.slice(1))).at(-1)
}

async function take(browser, origin, name) {
  const { url, do: actions = [], marks = [], card, signedOut, fresh, store = {}, scroll, wait = 700 } = pictures[name]
  const context = await browser.createBrowserContext(), page = await context.newPage()
  page.setDefaultTimeout(9000)
  await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.emulateTimezone('Europe/Amsterdam')
  await page.setBypassServiceWorker(true)
  await page.setRequestInterception(true)
  page.on('request', request => {
    if (request.url().startsWith(origin) || request.url().startsWith('data:') || request.url().startsWith('blob:')) return request.continue()
    if (fresh && request.url().includes('user_preferences')) return request.respond({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' }, body: 'null' })
    if (request.url().includes('.supabase.co/')) return request.respond(answer(request))
    return request.abort()
  })
  await page.evaluateOnNewDocument((now, stored, looking) => {
    const Real = Date, shift = now - Real.now()
    window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [Real.now() + shift])) } static now() { return Real.now() + shift } }
    for (const [key, value] of Object.entries(stored)) localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value))
    window.sqFind = (0, eval)(`(${looking})`)
  }, NOW, {
    ...(signedOut ? {} : { 'sb-example-auth-token': session }),
    [`mr_language_reset_en_20260825_${USER}`]: 'true', mr_allergen_disclaimer_seen_v1: 'true', mr_card_hint_v1: '1',
    mr_fun_v1: { animations: false, celebrations: false, haptics: false, seasonal: false },
    [`mr-notebook-v1:${USER}`]: { recipeIds: ['demo-ramenbowl'], foodItems: [{ id: 'pizza', title: 'half a pizza' }], almostReady: [{ recipeId: 'demo-gyoza', missing: ['bosui'] }] },
    ...store,
  }, find.toString())
  await page.goto(origin + url, { waitUntil: 'networkidle2' })
  await page.evaluate(() => document.fonts.ready)
  await sleep(500)
  for (const action of actions) {
    const [what, text] = [].concat(action)
    const handle = await page.waitForFunction(target => window.sqFind(target), {}, what).catch(() => { throw new Error(`cannot find ${what}`) })
    if (text) await handle.evaluate((field, value) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, value); field.dispatchEvent(new Event('input', { bubbles: true })) }, text)
    else await handle.evaluate(element => element.click())
    await sleep(600)
  }
  await sleep(wait)
  if (scroll) { await page.evaluate(top => { for (const element of [document.scrollingElement, ...document.querySelectorAll('*')]) if (element.scrollHeight > element.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(element).overflowY)) element.scrollTop = top; scrollTo(0, top) }, scroll); await sleep(400) }
  await page.evaluate(() => document.activeElement?.blur())
  await page.addStyleTag({ content: '*{caret-color:transparent!important}::-webkit-scrollbar{display:none}' })
  const missing = await page.evaluate(targets => targets.filter((target, index) => {
    const element = window.sqFind(target)
    if (!element) return true
    const box = element.getBoundingClientRect(), left = Math.max(3, box.left - 3), top = Math.max(3, box.top - 3), right = Math.min(innerWidth - 3, box.right + 3), bottom = Math.min(innerHeight - 3, box.bottom + 3)
    const layer = document.createElement('div')
    layer.innerHTML = `<i style="position:fixed;box-sizing:border-box;left:${left}px;top:${top}px;width:${right - left}px;height:${bottom - top}px;border:2px solid #e39a26;border-radius:10px;z-index:99998"></i><b style="position:fixed;left:${Math.max(2, left - 7)}px;top:${Math.max(2, top - 9)}px;width:18px;height:18px;border-radius:50%;background:#e39a26;color:#2a2420;font:700 11px/18px sans-serif;text-align:center;z-index:99999">${index + 1}</b>`
    ;(document.querySelector('dialog[open]') || document.body).append(layer)
    return false
  }), marks)
  if (missing.length) throw new Error(`cannot mark ${missing}`)
  const clip = await page.evaluate(selector => {
    if (!selector) return { x: 0, y: scrollY, width: 360, height: 640 }
    const box = window.sqFind(selector).getBoundingClientRect(), x = Math.max(0, box.left), y = Math.max(0, box.top)
    return { x, y: y + scrollY, width: Math.min(360, box.right) - x, height: Math.min(innerHeight, box.bottom) - y }
  }, card)
  const shot = await page.screenshot({ clip, encoding: 'base64', captureBeyondViewport: false }), frame = await context.newPage(), size = card ? Math.min(324 / clip.width, 600 / clip.height) : 1
  await frame.setViewport({ width: 376, height: 640, deviceScaleFactor: 2 })
  await frame.setContent(`<style>*{margin:0;box-sizing:border-box}div{position:relative;width:360px;height:640px;margin:0 8px;display:grid;place-items:center;border-radius:22px;overflow:hidden;background:linear-gradient(166deg,#d9958a 0 34%,#e8bcb2 34.1% 66%,#f6e3db 66.1%)}img{width:${clip.width * size}px;height:${clip.height * size}px;${card ? 'border-radius:18px;box-shadow:0 10px 30px #5a1f1640' : ''}}div:after{content:"";position:absolute;inset:0;border:1.5px solid #dcc3b6;border-radius:22px}</style><div><img src="data:image/png;base64,${shot}"></div>`)
  await sleep(150)
  fs.writeFileSync(path.join(out, `${name}.png`), await frame.screenshot({ omitBackground: true }))
  await context.close()
}

await new Promise(done => server.listen(0, '127.0.0.1', done))
const origin = `http://127.0.0.1:${server.address().port}`, names = args.filter(arg => !arg.startsWith('--')), queue = names.length ? names : Object.keys(pictures)
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true })
fs.mkdirSync(out, { recursive: true })
await Promise.all([1, 2, 3, 4].map(async () => { for (let name; (name = queue.shift());) await take(browser, origin, name).catch(error => { console.error(`${name}: ${error.message}`); process.exitCode = 1 }) }))
await browser.close(); server.close()
