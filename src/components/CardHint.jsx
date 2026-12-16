// A one-time friendly tip above the recipe list about the card menu and the
// swipes. Dismissible, remembered on the device, and it goes away by itself once
// the menu has been used.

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
    <div className="mr-card-hint mr-pop" role="note">
      <span aria-hidden="true" style={{ fontSize: 18 }}>👋</span>
      <div>{t('fun.swipe.tip')}</div>
      <button type="button" onClick={markCardHintSeen}>{t('fun.swipe.gotIt')}</button>
    </div>
  )
}
