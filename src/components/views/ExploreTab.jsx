// The Explore side of Meal Prep: vegetables and fruit by month, herbs and spices,
// and cuisines with a bit of history. Tapping anything opens one shared sheet.

import './explore.css'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { CUISINES, HERBS, PRODUCE, cuisineFor, inSeason, produceFor, produceWithHerb, seasonGroups } from '../../lib/explore'
import CONTENT from '../../lib/exploreContent'
import ModalSheet from '../ModalSheet'

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const contentFor = lang => CONTENT[lang === 'nl' ? 'nl' : 'en']
const byName = (items, texts) => [...items].sort((a, b) => nameOf(texts[a.key]).localeCompare(nameOf(texts[b.key])))
const nameOf = text => Array.isArray(text) ? text[0] : text.name
const SECTIONS = ['season', 'herbs', 'cuisines']
const monthName = (month, lang, style) => new Date(2026, month - 1, 1).toLocaleDateString(lang === 'nl' ? 'nl-NL' : 'en-GB', { month: style })

export default function ExploreTab({ index, month: thisMonth, onOpen }) {
  const { t, lang } = useT()
  const [section, setSection] = useState('season')
  const [month, setMonth] = useState(thisMonth)
  const content = contentFor(lang)
  // Month 0 is "All": everything by name, whatever the season.
  const groups = month ? seasonGroups(month) : [
    { key: 'vegetables', items: byName(PRODUCE.filter(item => !item.fruit), content.produce) },
    { key: 'fruit', items: byName(PRODUCE.filter(item => item.fruit), content.produce) },
  ]
  const monthsRef = useRef(null)

  // Keep the chosen month in view; the row scrolls sideways on a phone.
  useEffect(() => {
    const row = monthsRef.current, button = row?.querySelector('[aria-pressed="true"]')
    if (button) row.scrollLeft = button.offsetLeft - row.offsetLeft - (row.clientWidth - button.clientWidth) / 2
  }, [section, month])

  return <div className="explore">
    <div className="explore__sections">{SECTIONS.map(id => <button type="button" key={id} aria-pressed={section === id} onClick={() => setSection(id)}>{t(`fun.explore.${id}`)}</button>)}</div>
    {section === 'season' && <>
      <div className="explore__months" ref={monthsRef} role="group" aria-label={t('fun.explore.month')}><button type="button" aria-pressed={!month} onClick={() => setMonth(0)}>{t('fun.explore.all')}</button>{MONTHS.map(m => <button type="button" key={m} aria-pressed={m === month} aria-label={monthName(m, lang, 'long')} onClick={() => setMonth(m)}>{monthName(m, lang, 'short').replace('.', '')}</button>)}</div>
      {groups.map(group => <section key={group.key}><h2>{t(`fun.explore.${group.key}`)}</h2><ProduceList items={group.items} index={index} onOpen={onOpen} /></section>)}
      <p className="explore__note">{t('fun.explore.seasonNote')}</p>
    </>}
    {section === 'herbs' && [['fresh', HERBS.filter(herb => !herb.spice)], ['spices', HERBS.filter(herb => herb.spice)]].map(([id, herbs]) => <section key={id}>
      <h2>{t(`fun.explore.${id}`)}</h2>
      <div className="explore__card">{byName(herbs, content.herbs).map(({ key }) => <Row key={key} name={content.herbs[key][0]} detail={content.herbs[key][1]} count={(index.get(key) || []).length} onClick={() => onOpen({ type: 'herb', key })} />)}</div>
    </section>)}
    {section === 'cuisines' && <div className="explore__card">{byName(CUISINES, content.cuisine).map(cuisine => {
      const text = content.cuisine[cuisine.key]
      return <button type="button" className="explore__row explore__row--cuisine" key={cuisine.key} onClick={() => onOpen({ type: 'cuisine', key: cuisine.key })}>
        <span><strong>{text.name}</strong><small>{text.teaser}</small></span>{cuisine.photo && <img src={cuisine.photo} alt="" loading="lazy" />}
      </button>
    })}</div>}
  </div>
}

/** Bottom sheet for the last item of `trail`; tapping on inside it goes deeper. */
export function ExploreSheet({ trail, onOpen: open, onBack: goBack, index, month, onClose, onOpenRecipe, onPlan }) {
  const { t, lang } = useT()
  const bodyRef = useRef(null)
  const current = trail[trail.length - 1]
  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = 0 }, [current])

  const content = contentFor(lang)
  const text = content[current.type === 'herb' ? 'herbs' : current.type][current.key], name = nameOf(text)
  const part = (id, body) => <><h3>{t(`fun.explore.${id}`)}</h3><p>{body}</p></>
  const rows = <RecipeRows recipes={index.get(current.key)} empty={current.type === 'cuisine' ? t('fun.explore.noneCuisine')(name) : undefined} onOpenRecipe={onOpenRecipe} onPlan={onPlan} />
  const chips = herbs => <div className="explore__chips">{herbs.map(key => <HerbChip key={key} herb={key} onClick={() => open({ type: 'herb', key })} />)}</div>
  const list = items => <ProduceList items={items} index={index} onOpen={open} />

  let head, body
  if (current.type === 'produce') {
    const item = produceFor(current.key), now = inSeason(item, month)
    const [, goesWith, choosing, keeping, cooking] = text
    head = <div className="explore-sheet__head"><h2>{name}</h2><p>{!now ? t('fun.explore.back')(monthName(item.from, lang, 'long')) : item.to === month ? t('fun.explore.lastMonth') : t('fun.explore.until')(monthName(item.to, lang, 'long'))}</p></div>
    body = <>
      <div className="explore-sheet__year" role="img" aria-label={t('fun.explore.seasonMonths')(MONTHS.filter(m => inSeason(item, m)).map(m => monthName(m, lang, 'long')).join(', '))}>{MONTHS.map(m => <span key={m} className={`${inSeason(item, m) ? 'is-season' : ''}${m === month ? ' is-now' : ''}`}><i />{monthName(m, lang, 'narrow')}</span>)}</div>
      <h3>{t('fun.explore.herbTitle')}</h3>{chips(item.herbs)}
      {part('goesWith', goesWith)}
      {part('choosing', choosing)}
      {part('keeping', keeping)}
      {part('cooking', cooking)}
    </>
  } else if (current.type === 'herb') {
    const items = produceWithHerb(current.key), now = items.filter(item => inSeason(item, month)), later = items.filter(item => !inSeason(item, month))
    head = <div className="explore-sheet__head"><h2>{name}</h2><p>{text[1]}</p></div>
    body = <>
      {part('using', text[2])}
      {part('keeping', text[3])}
      {now.length > 0 && <><h3>{t('fun.explore.now')}</h3>{list(now)}</>}
      {later.length > 0 && <><h3>{t('fun.explore.later')}</h3>{list(later)}</>}
    </>
  } else {
    const cuisine = cuisineFor(current.key)
    const now = cuisine.produce.map(produceFor).filter(item => inSeason(item, month))
    head = <>{cuisine.photo && <img className="explore-sheet__photo" src={cuisine.photo} alt="" />}<div className={`explore-sheet__head${cuisine.photo ? ' explore-sheet__head--photo' : ''}`}><h2>{name}</h2><p>{text.teaser}</p></div></>
    body = <>
      {part('history', text.history)}
      {part('table', text.table)}
      <h3>{t('fun.explore.dishes')}</h3>
      <dl className="explore-sheet__dishes">{text.dishes.map(([dish, what]) => <div key={dish}><dt>{dish}</dt><dd>{what}</dd></div>)}</dl>
      {part('fun', text.fun)}
      {part('flavours', text.flavours)}
      <h3>{t('fun.explore.herbTitle')}</h3>{chips(cuisine.herbs)}
      {now.length > 0 && <><h3>{t('fun.explore.cuisineNow')}</h3>{list(now)}</>}
    </>
  }

  return <ModalSheet label={name} onClose={onClose} backdropStyle={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'flex-end', background: 'rgba(42,36,32,.58)' }}>
    <section className="explore-sheet">
      {trail.length > 1 && <button type="button" className="explore-sheet__round explore-sheet__round--back" aria-label={t('fun.explore.goBack')} onClick={goBack}>‹</button>}
      <button type="button" className="explore-sheet__round" aria-label={t('fun.explore.close')} onClick={onClose}>×</button>
      <div className="explore-sheet__scroll" ref={bodyRef}>
        {head}
        <div className="explore-sheet__body">{body}<h3>{t('fun.explore.yourRecipes')}</h3>{rows}</div>
      </div>
    </section>
  </ModalSheet>
}

/** "Also good with pumpkin": herbs to consider, under a planned dish. */
export function HerbTip({ tip, onOpen }) {
  const { t, lang } = useT()
  const content = contentFor(lang)
  return <div className="explore-tip"><p>{t('fun.explore.tip')(content.produce[tip.produce][0])}</p><div>{tip.herbs.map(key => <button type="button" key={key} onClick={() => onOpen({ type: 'herb', key })}>{content.herbs[key][0]}</button>)}</div></div>
}

function HerbChip({ herb, onClick }) {
  const { lang } = useT()
  return <button type="button" className="explore__chip" onClick={onClick}>{contentFor(lang).herbs[herb][0]}</button>
}

function Row({ name, detail, count, onClick }) {
  const { t } = useT()
  return <button type="button" className="explore__row" onClick={onClick}><span><strong>{name}</strong><small>{detail}</small></span><em>{t('fun.explore.count')(count)}</em></button>
}

function ProduceList({ items, index, onOpen }) {
  const { lang } = useT()
  return <div className="explore__card">{items.map(({ key }) => {
    const [name, goesWith] = contentFor(lang).produce[key]
    return <Row key={key} name={name} detail={goesWith} count={(index.get(key) || []).length} onClick={() => onOpen({ type: 'produce', key })} />
  })}</div>
}

function RecipeRows({ recipes = [], empty, onOpenRecipe, onPlan }) {
  const { t } = useT()
  if (!recipes.length) return <p className="explore__none">{empty || t('fun.explore.none')}</p>
  return recipes.map(recipe => <div className="explore__recipe" key={recipe.id}>
    <button type="button" className="explore__recipe-open" onClick={() => onOpenRecipe(recipe)}>
      {recipe.photo_url && <img src={recipe.photo_url} alt="" loading="lazy" />}
      <span>{recipe.title}{!!recipe.total_minutes && <small>{recipe.total_minutes} {t('fun.explore.min')}</small>}</span>
    </button>
    <button type="button" className="explore__plan" aria-label={t('fun.explore.planLabel')(recipe.title)} onClick={() => onPlan(recipe)}>{t('fun.explore.plan')}</button>
  </div>)
}
