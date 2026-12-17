// A small drawn illustration and a friendly line for an empty list. The drawing
// uses currentColor and the theme variables, so it follows light, dark and the
// accent. It floats gently only when motion is allowed (CSS decides).

import { useState } from 'react'
import { useT } from '../lib/i18n'
import { SearchGyozaShapes } from './Gyoza'

const DRAWINGS = {
  recipes: (
    <>
      <path d="M14 46h68c0 16-12 28-34 28S14 62 14 46Z" fill="var(--parchment-dim)" />
      <path d="M10 46h76M30 74l-3 8m39-8 3 8" />
      <path d="M36 36c-4-6 4-8 0-14m12 14c-4-6 4-8 0-14m12 14c-4-6 4-8 0-14" opacity=".6" />
    </>
  ),
  collection: (
    <>
      <path d="M12 30h26l8 9h38v38H12Z" fill="var(--parchment-dim)" />
      <path d="M30 54h36M30 64h22" opacity=".6" />
    </>
  ),
  // The mascot looking for your recipe: a gyoza with a magnifying glass.
  search: <SearchGyozaShapes />,
  shopping: (
    <>
      <path d="M18 38h60l-7 38H25Z" fill="var(--parchment-dim)" />
      <path d="M32 38c0-14 8-22 16-22s16 8 16 22" />
      <path d="M38 54v12m10-12v12m10-12v12" opacity=".6" />
    </>
  ),
  cook: (
    <>
      <circle cx="48" cy="52" r="26" fill="var(--parchment-dim)" />
      <path d="M48 36v16l10 6" />
      <path d="M40 14h16" />
    </>
  ),
}

export default function EmptyState({ kind = 'recipes', titleKey, children }) {
  const { t } = useT()
  const drawing = DRAWINGS[kind] || DRAWINGS.recipes
  // A title can be a list of playful variants: one is picked per screen visit.
  const [pick] = useState(() => Math.random())
  const rawTitle = t(titleKey || 'fun.foundation.empty.' + kind)
  const title = Array.isArray(rawTitle) ? rawTitle[Math.floor(pick * rawTitle.length)] : rawTitle
  return (
    <div className="mr-empty mr-pop">
      <svg className="mr-bob" viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {drawing}
      </svg>
      <div className="mr-empty__title">{title}</div>
      <div className="mr-empty__body">{children}</div>
    </div>
  )
}
