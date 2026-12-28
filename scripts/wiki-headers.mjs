// Draws the header of each wiki page: a page of the notebook, with something from the kitchen.
//   npm install --no-save puppeteer-core @fontsource/gelasio @fontsource/kalam
//   CHROME_PATH=/path/to/chrome node scripts/wiki-headers.mjs
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), need = createRequire(path.join(process.env.PUPPETEER_FROM || root, 'x.js')), fonts = createRequire(path.join(process.env.FONTS_FROM || root, 'x.js'))
const puppeteer = need('puppeteer-core')
const font = (name, file) => `@font-face{font-family:${name};font-weight:700;src:url(data:font/woff2;base64,${fs.readFileSync(fonts.resolve(file), 'base64')})}`
const css = `<style>*{margin:0}svg{display:block}${font('Gel', '@fontsource/gelasio/files/gelasio-latin-700-normal.woff2')}${font('Kalam', '@fontsource/kalam/files/kalam-latin-700-normal.woff2')}</style>`
const dumpling = `data:image/svg+xml;base64,${fs.readFileSync(path.join(root, 'public/favicon.svg'), 'base64')}`
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="340" viewBox="0 0 1600 340"><defs><clipPath id="r"><rect width="1600" height="340" rx="36"/></clipPath></defs><g clip-path="url(#r)">${body}</g></svg>`

// Title, line, and the drawing around 0,0 on the table.
const pages = {
 using:['Using the app','From an empty cookbook to your first dinner','<path d="M96-52h120" stroke="#2a2420" stroke-width="18" stroke-linecap="round"/><path d="M-110-62h220v18a52 44 0 0 1-52 44H-58a52 44 0 0 1-52-44Z" fill="#3b332d"/><rect x="-120" y="-72" width="240" height="18" rx="9" fill="#584c43"/><path d="M-62-76c0-34 28-46 62-46s66 12 66 46Z" fill="#fffdf8"/><ellipse cx="4" cy="-92" rx="26" ry="18" fill="#f4b23c"/><path d="M-30-146q-14-18 0-34t0-34M34-146q-14-18 0-34t0-34" stroke="#d8c9b0" stroke-width="8" fill="none" stroke-linecap="round"/>'],
 features:['Features','Everything in the kitchen, tab by tab','<path d="M-96-128H96v104a24 24 0 0 1-24 24H-72a24 24 0 0 1-24-24Z" fill="#c1432f"/><path d="M-96-98h-26v34h26M96-98h26v34H96" fill="none" stroke="#9c3325" stroke-width="13" stroke-linejoin="round"/><rect x="-108" y="-144" width="216" height="20" rx="10" fill="#9c3325"/><path d="M-40-150l-16-86" stroke="#a8794a" stroke-width="13" stroke-linecap="round"/><path d="M2-150c-10-40 0-62 22-84 14 30 14 54 6 84Z" fill="#6d8a5b"/><path d="M50-150c0-24 10-44 34-52 4 24-4 42-14 52Z" fill="#87a372"/><path d="M-64-90v52" stroke="#e58a74" stroke-width="11" stroke-linecap="round"/>'],
 troubleshooting:['Troubleshooting','For when something burns','<path d="M94-34h124" stroke="#2a2420" stroke-width="18" stroke-linecap="round"/><path d="M-110-44h220v6a46 38 0 0 1-46 38H-64a46 38 0 0 1-46-38Z" fill="#3b332d"/><rect x="-120" y="-54" width="240" height="18" rx="9" fill="#584c43"/><path d="M-58-58c4-22 26-28 56-28s60 6 62 28Z" fill="#241d19"/><g fill="#b9aea2"><circle cx="-24" cy="-126" r="25"/><circle cx="16" cy="-146" r="33"/><circle cx="58" cy="-128" r="23"/><circle cx="40" cy="-190" r="26"/><circle cx="70" cy="-226" r="17"/></g>'],
 setup:['Setup guide','A kitchen of your own','<path d="M-74-84h148v66a18 18 0 0 1-18 18H-56a18 18 0 0 1-18-18Z" fill="#fffdf8" stroke="#d8c9b0" stroke-width="6"/><path d="M-78-86c-54-6-60-82-4-90 6-60 90-72 112-28 50-18 100 20 74 66-6 32-20 48-30 52Z" fill="#fffdf8" stroke="#d8c9b0" stroke-width="6"/><path d="M-74-46H74" stroke="#c1432f" stroke-width="13"/><path d="M-30-100v-34M8-100v-46M44-100v-34" stroke="#e6dac4" stroke-width="7" stroke-linecap="round"/>'],
 developer:['Developer guide','The recipe behind the recipes','<rect x="-104" y="-156" width="208" height="136" rx="12" fill="#2a2420"/><rect x="-92" y="-144" width="184" height="112" rx="5" fill="#fffdf8"/><path d="M-36-116l-28 28 28 28M36-116l28 28-28 28M12-128L-12-50" fill="none" stroke="#c1432f" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M-142-20h284l-14 20h-256Z" fill="#584c43"/>'],
}

const draw = ([t,l,d])=>svg(`<rect width="1600" height="340" fill="#fdf7ee"/>${[70,116,162,208,254,300].map(y=>`<path d="M0 ${y}H1600" stroke="#e9dfcb" stroke-width="2.5"/>`).join('')}<path d="M120 0V340" stroke="#e6a79b" stroke-width="4"/><rect width="1600" height="16" fill="#c1432f"/>${[70,170,270].map(y=>`<circle cx="62" cy="${y}" r="14" fill="#9c3325"/>`).join('')}<text x="172" y="162" font-size="92" font-family="Gel" font-weight="700" fill="#9c3325" letter-spacing="-1">${t}</text><text x="178" y="228" font-size="38" font-family="Kalam" font-weight="700" fill="#4d443c">${l}</text><ellipse cx="1165" cy="302" rx="130" ry="12" fill="#eadfcb"/><g transform="translate(1165 300) scale(.84)">${d}</g><image href="${dumpling}" x="1380" y="108" width="190" height="190"/>`)

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true })
const page = await browser.newPage()
await page.setViewport({ width: 1600, height: 340 })
for (const [name, header] of Object.entries(pages)) {
  await page.setContent(css + draw(header))
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(root, `docs/wiki/images/header-${name}.png`), omitBackground: true })
}
await browser.close()
