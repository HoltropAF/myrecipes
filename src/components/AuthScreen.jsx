// Sign-in screen: password or email link (Supabase Auth) or "look around" guest mode.
// Says so in plain words when the database is asleep or unreachable.

import { useState } from 'react'
import { supabase, ownSite, openOnDevice, hasDeviceCookbook } from '../lib/supabase'
import { useT } from '../lib/i18n'
import Scene from './Scene'

export default function AuthScreen({ onGuest }) {
  const { t } = useT()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState(null) // { type: 'error'|'info', text }
  const [loading, setLoading] = useState(false)

  // A sleeping or unreachable Supabase project answers with no status or a 5xx;
  // say so in plain words instead of showing a raw fetch error.
  const showError = (error) => setStatus({ type: 'error', text: navigator.onLine && (!error.status || error.status >= 500) ? t('auth.napping') : /invalid login/i.test(error.message) ? t('auth.wrongPassword') : /signups? not allowed/i.test(error.message) ? t('auth.noAccount') : error.message })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (e.nativeEvent.submitter?.value === 'link') return sendLink()
    if (!password) return setStatus({ type: 'error', text: t('auth.needPassword') })
    setLoading(true)
    setStatus(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) showError(error)
  }

  const sendLink = async () => {
    setLoading(true)
    setStatus(null)
    // Send the link back to this app's own address. Supabase only accepts it when the
    // address is in Authentication → URL Configuration; otherwise it uses the Site URL.
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin, shouldCreateUser: ownSite } })
    setLoading(false)
    if (error) showError(error)
    else setStatus({ type: 'info', text: t('auth.linkSent')(email) })
  }

  return (
    <div style={{
      minHeight: '100dvh', background: 'var(--parchment)', display: 'flex',
      flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24,
    }}>
      <div style={{
        width: '100%', maxWidth: 360, background: 'var(--card)',
        border: '1px solid var(--line)', borderRadius: '2px 2px 10px 10px',
        boxShadow: '0 1px 0 var(--line), 0 18px 40px -20px rgba(42,36,32,0.25)',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          height: 14, width: '100%',
          backgroundImage: 'radial-gradient(circle at 8px 7px, var(--parchment) 4px, transparent 4.5px)',
          backgroundSize: '16px 14px', backgroundPosition: '0 0',
        }} />

        <Scene name="truck" style={{ borderRadius: 10, maxWidth: 'calc(100% - 28px)' }} />

        <div style={{ padding: '16px 28px 32px' }}>
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <div style={{
              fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 30,
              color: 'var(--tomato-deep)', letterSpacing: '-0.01em',
            }}>myrecipes</div>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)',
              marginTop: 4, letterSpacing: '0.02em',
            }}>{t('auth.subtitle')}</div>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--charcoal-soft)' }}>{t('auth.emailLabel')}</span>
              <input
                type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={{
                  padding: '11px 12px', borderRadius: 8, border: '1px solid var(--line)',
                  background: 'var(--parchment)', color: 'var(--charcoal)',
                  fontFamily: 'var(--font-body)', fontSize: 15,
                }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--charcoal-soft)' }}>{t('auth.passwordLabel')}</span>
              <input
                type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)}
                style={{
                  padding: '11px 12px', borderRadius: 8, border: '1px solid var(--line)',
                  background: 'var(--parchment)', color: 'var(--charcoal)',
                  fontFamily: 'var(--font-body)', fontSize: 15,
                }}
              />
            </label>

            {status && (
              <div style={{
                fontSize: 13, fontFamily: 'var(--font-body)', lineHeight: 1.5,
                color: status.type === 'error' ? 'var(--tomato-deep)' : 'var(--sage)',
                background: status.type === 'error' ? '#fbeae6' : 'var(--sage-light)',
                borderRadius: 8, padding: '9px 12px',
              }}>{status.text}</div>
            )}

            <button
              type="submit" disabled={loading}
              style={{
                marginTop: 6, padding: '12px 0', borderRadius: 8, border: 'none', cursor: loading ? 'default' : 'pointer',
                background: 'var(--tomato)', color: 'var(--card)', fontFamily: 'var(--font-body)',
                fontWeight: 700, fontSize: 15, opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? t('auth.busyBtn') : t('auth.signInBtn')}
            </button>
            <button
              type="submit" value="link" disabled={loading}
              style={{
                padding: '11px 0', borderRadius: 8, border: '1px solid var(--line)', cursor: loading ? 'default' : 'pointer',
                background: 'none', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14,
              }}
            >{t('auth.sendBtn')}</button>

            <div style={{
              fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--charcoal-soft)',
              textAlign: 'center', marginTop: 2, lineHeight: 1.5,
            }}>
              {t('auth.hint')}
              {!ownSite && <><br />{t('auth.closed')} <a href="/setup.html" style={{ color: 'var(--tomato-deep)' }}>{t('auth.ownCopy')}</a></>}
            </div>
          </form>

          {onGuest && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '18px 0' }}>
                <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--charcoal-soft)' }}>{t('auth.or')}</span>
                <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
              </div>
              <button
                onClick={openOnDevice}
                style={{
                  width: '100%', padding: '11px 0', borderRadius: 8, border: '1px solid var(--line)',
                  background: 'none', color: 'var(--charcoal)', fontFamily: 'var(--font-body)',
                  fontWeight: 600, fontSize: 14, cursor: 'pointer',
                }}
              >{hasDeviceCookbook() ? t('auth.deviceOpenBtn') : t('auth.deviceBtn')}</button>
              <div style={{
                fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--charcoal-soft)',
                textAlign: 'center', margin: '8px 0 14px', lineHeight: 1.5,
              }}>
                {t('auth.deviceHint')}
              </div>
              <button
                onClick={onGuest}
                style={{
                  width: '100%', padding: '11px 0', borderRadius: 8, border: '1px solid var(--line)',
                  background: 'none', color: 'var(--charcoal-soft)', fontFamily: 'var(--font-body)',
                  fontWeight: 600, fontSize: 14, cursor: 'pointer',
                }}
              >{t('auth.guestBtn')}</button>
              <div style={{
                fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--charcoal-soft)',
                textAlign: 'center', marginTop: 8, lineHeight: 1.5,
              }}>
                {t('auth.guestHint')}
              </div>
            </>
          )}
        </div>
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <a href="https://buymeacoffee.com/annuhfloor" target="_blank" rel="noopener noreferrer"
            style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--tomato-deep)', textDecoration: 'none' }}
          >{t('auth.coffee')}</a>
        </div>
      </div>
    </div>
  )
}
