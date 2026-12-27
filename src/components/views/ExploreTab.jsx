// The Explore side of Meal Prep: vegetables by month, herbs and what they suit,
// and cuisines with a bit of history. Tapping anything opens one shared sheet.

import './explore.css'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { CUISINES, HERBS, cuisineFor, inSeason, produceFor, produceInSeason, produceWithHerb } from '../../lib/explore'
import ModalSheet from '../ModalSheet'
import ProduceArt, { HerbLeaf } from '../ProduceArt'

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const SECTIONS = ['season', 'herbs', 'cuisines']
const monthName = (month, lang, style) => new Date(2026, month - 1, 1).toLocaleDateString(lang === 'nl' ? 'nl-NL' : 'en-GB', { month: style })

export default function ExploreTab({ index, month: thisMonth, onOpen }) {
  const { t, lang } = useT()
  const [section, setSection] = useState('season')
  const [month, setMonth] = useState(thisMonth)
  const [herb, setHerb] = useState('sage')
  const monthsRef = useRef(null)

  // Keep the chosen month in view; the row scrolls sideways on a phone.
  useEffect(() => {
    const row = monthsRef.current, button = row?.querySelector('[aria-pressed="true"]')
    if (button) row.scrollLeft = button.offsetLeft - row.offsetLeft - (row.clientWidth - button.clientWidth) / 2
  }, [section, month])

  return <div className="explore">
    <div className="explore__sections">{SECTIONS.map(id => <button type="button" key={id} aria-pressed={section === id} onClick={() => setSection(id)}>{t(`fun.explore.${id}`)}</button>)}</div>
    {section === 'season' && <>
      <div className="explore__months" ref={monthsRef} role="group" aria-label={t('fun.explore.month')}>{MONTHS.map(m => <button type="button" key={m} aria-pressed={m === month} aria-label={monthName(m, lang, 'long')} onClick={() => setMonth(m)}>{monthName(m, lang, 'short').replace('.', '')}</button>)}</div>
      <ProduceGrid items={produceInSeason(month)} index={index} onOpen={onOpen} />
      <p className="explore__note">{t('fun.explore.seasonNote')}</p>
    </>}
    {section === 'herbs' && <>
      <div className="explore__chips">{HERBS.map(({ key }) => <HerbChip key={key} herb={key} pressed={key === herb} onClick={() => setHerb(key)} />)}</div>
      <h2>{t('fun.explore.herbGoes')(t(`fun.explore.herb.${herb}`))}</h2>
      <ProduceGrid items={produceWithHerb(herb)} index={index} onOpen={onOpen} />
      <h2>{t('fun.explore.yourRecipes')}</h2>
      <RecipeRows recipes={index.get(herb)} onOpenRecipe={recipe => onOpen({ recipe })} onPlan={recipe => onOpen({ plan: recipe })} />
    </>}
    {section === 'cuisines' && CUISINES.map(cuisine => <button type="button" className="explore__cuisine" key={cuisine.key} onClick={() => onOpen({ type: 'cuisine', key: cuisine.key })}>
      <CuisineCover cuisine={cuisine} />
    </button>)}
  </div>
}

/** Bottom sheet for the last item of `trail`; tapping on inside it goes deeper. */
export function ExploreSheet({ trail, onOpen: open, onBack: goBack, index, month, onClose, onOpenRecipe, onPlan }) {
  const { t, lang } = useT()
  const bodyRef = useRef(null)
  const current = trail[trail.length - 1]
  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = 0 }, [current])

  const name = current.type === 'produce' ? t(`fun.explore.produce.${current.key}`)[0]
    : current.type === 'herb' ? t(`fun.explore.herb.${current.key}`)
      : t(`fun.explore.cuisine.${current.key}`).name
  const rows = <RecipeRows recipes={index.get(current.key)} empty={current.type === 'cuisine' ? t('fun.explore.noneCuisine')(name) : undefined} onOpenRecipe={onOpenRecipe} onPlan={onPlan} />
  const chips = herbs => <div className="explore__chips">{herbs.map(key => <HerbChip key={key} herb={key} onClick={() => open({ type: 'herb', key })} />)}</div>
  const grid = items => <ProduceGrid items={items} index={index} onOpen={open} />

  let head, body
  if (current.type === 'produce') {
    const item = produceFor(current.key), now = inSeason(item, month)
    const [, goesWith, goodToKnow] = t(`fun.explore.produce.${item.key}`)
    head = <div className="explore-sheet__head" style={{ background: item.colour }}><ProduceArt name={item.key} /><div><h2>{name}</h2><p>{!now ? t('fun.explore.back')(monthName(item.from, lang, 'long')) : item.to === month ? t('fun.explore.lastMonth') : t('fun.explore.until')(monthName(item.to, lang, 'long'))}</p></div></div>
    body = <>
      <div className="explore-sheet__year" role="img" aria-label={t('fun.explore.seasonMonths')(MONTHS.filter(m => inSeason(item, m)).map(m => monthName(m, lang, 'long')).join(', '))}>{MONTHS.map(m => <span key={m} className={`${inSeason(item, m) ? 'is-season' : ''}${m === month ? ' is-now' : ''}`}><i />{monthName(m, lang, 'narrow')}</span>)}</div>
      <h3>{t('fun.explore.herbTitle')}</h3>{chips(item.herbs)}
      <h3>{t('fun.explore.goesWith')}</h3><p>{goesWith}</p>
      <h3>{t('fun.explore.goodToKnow')}</h3><p>{goodToKnow}</p>
    </>
  } else if (current.type === 'herb') {
    const items = produceWithHerb(current.key), now = items.filter(item => inSeason(item, month)), later = items.filter(item => !inSeason(item, month))
    head = <div className="explore-sheet__head" style={{ background: '#dbe5cb' }}><HerbLeaf /><div><h2>{name}</h2><p>{t('fun.explore.herbCount')(items.length)}</p></div></div>
    body = <>
      {now.length > 0 && <><h3>{t('fun.explore.now')}</h3>{grid(now)}</>}
      {later.length > 0 && <><h3>{t('fun.explore.later')}</h3>{grid(later)}</>}
    </>
  } else {
    const cuisine = cuisineFor(current.key), text = t(`fun.explore.cuisine.${cuisine.key}`)
    const now = cuisine.produce.map(produceFor).filter(item => inSeason(item, month))
    head = <div className="explore__cuisine explore-sheet__cover"><CuisineCover cuisine={cuisine} heading /></div>
    body = <>
      <h3>{t('fun.explore.history')}</h3><p>{text.history}</p>
      <div className="explore-sheet__fun"><h3>{t('fun.explore.fun')}</h3><p>{text.fun}</p></div>
      <h3>{t('fun.explore.flavours')}</h3><p>{text.flavours}</p>
      <h3>{t('fun.explore.herbTitle')}</h3>{chips(cuisine.herbs)}
      {now.length > 0 && <><h3>{t('fun.explore.cuisineNow')}</h3>{grid(now)}</>}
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

/** "Also good with pumpkin": herb chips under a planned dish. */
export function HerbTip({ tip, onOpen }) {
  const { t } = useT()
  return <div className="explore-tip"><p>{t('fun.explore.tip')(t(`fun.explore.produce.${tip.produce}`)[0])}</p><div className="explore__chips">{tip.herbs.map(key => <HerbChip key={key} herb={key} onClick={() => onOpen({ type: 'herb', key })} />)}</div></div>
}

function HerbChip({ herb, pressed, onClick }) {
  const { t } = useT()
  return <button type="button" className="explore__chip" aria-pressed={pressed} onClick={onClick}><HerbLeaf />{t(`fun.explore.herb.${herb}`)}</button>
}

function ProduceGrid({ items, index, onOpen }) {
  const { t } = useT()
  return <div className="explore__grid">{items.map(item => <button type="button" className="explore__produce" key={item.key} style={{ background: item.colour }} onClick={() => onOpen({ type: 'produce', key: item.key })}>
    <ProduceArt name={item.key} /><strong>{t(`fun.explore.produce.${item.key}`)[0]}</strong><small>{t('fun.explore.count')((index.get(item.key) || []).length)}</small>
  </button>)}</div>
}

function CuisineCover({ cuisine, heading = false }) {
  const { t } = useT()
  const text = t(`fun.explore.cuisine.${cuisine.key}`), Name = heading ? 'h2' : 'strong'
  return <>{cuisine.photo ? <img src={cuisine.photo} alt="" loading="lazy" /> : <ProduceArt name="kale" />}<span><Name>{text.name}</Name><small>{text.teaser}</small></span></>
}

function RecipeRows({ recipes = [], empty, onOpenRecipe, onPlan }) {
  const { t } = useT()
  if (!recipes.length) return <p className="explore__none">{empty || t('fun.explore.none')}</p>
  return recipes.map(recipe => <div className="explore__recipe" key={recipe.id}>
    <button type="button" className="explore__recipe-open" onClick={() => onOpenRecipe(recipe)}>
      {recipe.photo_url ? <img src={recipe.photo_url} alt="" loading="lazy" /> : <i><HerbLeaf /></i>}
      <span>{recipe.title}{!!recipe.total_minutes && <small>{recipe.total_minutes} {t('fun.explore.min')}</small>}</span>
    </button>
    <button type="button" className="explore__plan" aria-label={t('fun.explore.planLabel')(recipe.title)} onClick={() => onPlan(recipe)}>{t('fun.explore.plan')}</button>
  </div>)
}
