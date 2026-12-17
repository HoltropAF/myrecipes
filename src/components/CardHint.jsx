// A quiet one-line tip under the search field about the card menu and the swipes.
// It shows only until it is dismissed (✕) or the menu has been used once; after
// that it is gone for good (remembered on the device).

import { useEffect, useState } from 'react'
import { useT } from '../lib/i18n'
import { cardHintSeen, markCardHintSeen, CARD_HINT_EVENT } from '../lib/cardHint'
import '../fun/swipe.css'

export default function CardHint() {
  const { t } = useT()
  const [hidden, setHidden] = useState(cardHintSeen)
  useEffect(() => {
    const onSeen = () => setHidden(true)
    window.addEventListener(CARD_HINT_EVENT, onSeen)
    return () => window.removeEventListener(CARD_HINT_EVENT, onSeen)
  }, [])
  if (hidden) return null
  return (
    <div className="mr-card-hint" role="note">
      <span>{t('fun.swipe.tip')}</span>
      <button type="button" onClick={markCardHintSeen} aria-label={t('fun.swipe.gotIt')}>✕</button>
    </div>
  )
}
