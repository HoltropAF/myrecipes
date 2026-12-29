// The single client the whole app shares: Supabase, or this device for someone who
// keeps their cookbook here without an account (see deviceStore.js). URL and anon key come from
// VITE_ env variables; they are public by design, row-level security keeps
// each person's data private.

import { createClient } from '@supabase/supabase-js'
import { createDeviceClient, openDeviceDb, shrinkPhoto, DEVICE_USER } from './deviceStore'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Your own copy makes accounts; the author's site takes no new ones (see vite.config.js).
export const ownSite = !(typeof __AUTHORS_SITE__ !== 'undefined' && __AUTHORS_SITE__)

const DEVICE_MODE = 'mr-device-mode' // 'on', or 'off' once there is a cookbook here but it is closed
const read = () => { try { return localStorage.getItem(DEVICE_MODE) } catch { return null } }
const remember = value => { try { localStorage.setItem(DEVICE_MODE, value) } catch { /* storage disabled */ } }
// Someone who taps a sign-in link wants their account, not the cookbook on this device.
if (read() === 'on' && /[#&?](access_token|code)=/.test(location.href)) remember('off')
let onDevice = read() === 'on'

export const isOnDevice = () => onDevice
export const hasDeviceCookbook = () => read() !== null

const device = createDeviceClient({
  db: openDeviceDb(), shrink: shrinkPhoto,
  loadSchema: () => import('../../supabase-schema.sql?raw').then(file => file.default),
})

const cloud = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

const deviceSession = { user: DEVICE_USER }
const listeners = new Set()
const store = () => onDevice ? device : cloud

/** Open the cookbook on this device. Asks the browser not to clear it when space runs low. */
export function openOnDevice() {
  remember('on')
  onDevice = true
  navigator.storage?.persist?.().catch(() => {})
  for (const listener of listeners) listener('SIGNED_IN', deviceSession)
}

export const supabase = {
  from: table => store().from(table),
  rpc: (...args) => store().rpc(...args),
  storage: { from: bucket => store().storage.from(bucket) },
  auth: {
    getSession: async () => onDevice ? { data: { session: deviceSession }, error: null } : cloud.auth.getSession(),
    getUser: async () => onDevice ? { data: { user: DEVICE_USER }, error: null } : cloud.auth.getUser(),
    onAuthStateChange(listener) {
      listeners.add(listener)
      const { data } = cloud.auth.onAuthStateChange((event, session) => { if (!onDevice) listener(event, session) })
      return { data: { subscription: { unsubscribe() { listeners.delete(listener); data.subscription.unsubscribe() } } } }
    },
    // On the device this only closes the cookbook; it stays where it is.
    async signOut(options) {
      if (!onDevice) return cloud.auth.signOut(options)
      remember('off')
      onDevice = false
      for (const listener of listeners) listener('SIGNED_OUT', null)
      return { error: null }
    },
    signInWithPassword: credentials => cloud.auth.signInWithPassword(credentials),
    signInWithOtp: credentials => cloud.auth.signInWithOtp(credentials),
    updateUser: changes => cloud.auth.updateUser(changes),
  },
}

// `%` and `_` are wildcards in an ILIKE pattern. An ingredient called
// "100% pure cocoa" would otherwise match far more rows than intended.
export function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, m => `\\${m}`)
}
