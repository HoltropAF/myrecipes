// The weekly cooking streak: a flame, the number of weeks in a row, and eight
// dots for the last eight weeks. Computed from the cook log already on the
// Stats screen; nothing new is stored.

import { useMemo } from 'react'
import { useT } from '../lib/i18n'
import { weeklyStreak, recentWeeks } from '../lib/streak'
import { todayLocalISO } from '../lib/dateUtils'
import '../fun/streak.css'

export default function StreakCard({ dates }) {
  const { t } = useT()
  const { streak, best, thisWeekDone, atRisk } = useMemo(() => weeklyStreak(dates, todayLocalISO()), [dates])
  const weeks = useMemo(() => recentWeeks(dates, todayLocalISO(), 8), [dates])
  const cookedCount = weeks.filter(week => week.cooked).length
  const line = streak === 0 ? t('fun.streak.start') : thisWeekDone ? t('fun.streak.done') : atRisk ? t('fun.streak.risk') : ''
  return (
    <section className="mr-streak" aria-label={t('fun.streak.title')}>
      <span className={'mr-streak__flame' + (streak > 0 ? ' mr-bob' : '')} aria-hidden="true">{streak > 0 ? '🔥' : '🕯️'}</span>
      <div className="mr-streak__text">
        <div className="mr-streak__count">{t('fun.streak.weeks')(streak)}</div>
        <div className="mr-streak__line">{line}{best > streak ? ` ${t('fun.streak.best')(best)}` : ''}</div>
        <div className="mr-streak__dots" role="img" aria-label={t('fun.streak.dotsLabel')(cookedCount, weeks.length)}>
          {weeks.map(week => <span key={week.weekStart} className={'mr-streak__dot' + (week.cooked ? ' is-cooked' : '') + (week.current ? ' is-current' : '')} />)}
        </div>
      </div>
    </section>
  )
}
