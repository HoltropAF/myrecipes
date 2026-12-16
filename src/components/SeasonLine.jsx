// One quiet greeting line under the Home title: the birthday first, then the day or
// season of the moment. No banner, no pop-up, no sound. Nothing shows when
// Seasonal touches are off or Reduce motion is on.

import { useT } from '../lib/i18n'
import { useActiveSeasons, useBirthdayToday } from '../lib/seasonState'
import { loadBirthday, ageToday } from '../lib/birthday'
import '../fun/seasons.css'

const ORDER = ['sinterklaas', 'kingsday', 'newyear', 'oliebollen', 'pepernoten', 'easter', 'pancake', 'valentine', 'halloween', 'bbq', 'asparagus', 'pumpkin']

export default function SeasonLine() {
  const { t } = useT()
  const seasons = useActiveSeasons()
  const birthday = useBirthdayToday()
  let text = ''
  if (birthday) {
    const age = ageToday(loadBirthday(), new Date())
    text = age ? t('fun.seasons.birthdayAge')(age) : t('fun.seasons.line.birthday')
  } else {
    const name = ORDER.find(season => seasons.includes(season))
    if (name) text = t('fun.seasons.line.' + name)
  }
  if (!text) return null
  return <p className="mr-season-line mr-pop" role="status">{text}</p>
}
