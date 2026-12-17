// The dashboard cards on Stats: when you cook (weekday chart), cooked vs saved
// (a ring) and the ingredients you use most (pantry staples left out). All from
// the cook log and recipes the screen already has.

import { useMemo } from 'react'
import { useT } from '../lib/i18n'
import { weekdayCounts, busiestWeekday, weekendShare, cookedVsSaved, topIngredients } from '../lib/statsExtra'
import '../fun/stats.css'

export default function StatsExtras({ recipes, cookLog }) {
  const { t } = useT()
  const days = t('fun.stats.days', [])
  const counts = useMemo(() => weekdayCounts(cookLog.map(entry => entry.cooked_date)), [cookLog])
  const max = Math.max(1, ...counts)
  const busiest = busiestWeekday(counts)
  const { cooked, total } = useMemo(() => cookedVsSaved(recipes, cookLog), [recipes, cookLog])
  const top = useMemo(() => topIngredients(recipes, cookLog, 6), [recipes, cookLog])
  const share = Math.round((cooked / Math.max(1, total)) * 100)
  if (cookLog.length === 0) return null
  return (
    <>
      <section className="mr-stat-card" aria-label={t('fun.stats.when')}>
        <h2>{t('fun.stats.when')}</h2>
        <div className="mr-stat-bars" role="img" aria-label={days.map((day, i) => `${day}: ${counts[i]}`).join(', ')}>
          {counts.map((count, i) => <span key={i} className={i === busiest ? 'is-top' : undefined} style={{ height: Math.max(4, Math.round((count / max) * 100)) + '%' }} />)}
        </div>
        <div className="mr-stat-days" aria-hidden="true">{days.map(day => <span key={day}>{day}</span>)}</div>
        {busiest >= 0 && <p>{t('fun.stats.busiest')(days[busiest], weekendShare(counts))}</p>}
      </section>
      <section className="mr-stat-card mr-stat-ring" aria-label={t('fun.stats.cookedVsSaved')}>
        <div className="mr-ring" style={{ '--p': share + '%' }}><span>{cooked}/{total}</span></div>
        <div><h2>{t('fun.stats.cookedVsSaved')}</h2><p>{t('fun.stats.cookedLine')(cooked, total, total - cooked)}</p></div>
      </section>
      {top.length >= 3 && (
        <section className="mr-stat-card" aria-label={t('fun.stats.ingredients')}>
          <h2>{t('fun.stats.ingredients')}</h2>
          <div className="mr-stat-chips">{top.map(item => <span key={item.name}>{item.name} · {item.count}</span>)}</div>
        </section>
      )}
    </>
  )
}
