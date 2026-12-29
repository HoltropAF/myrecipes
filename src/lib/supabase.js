// The single Supabase client the whole app shares. URL and anon key come from
// VITE_ env variables; they are public by design, row-level security keeps
// each person's data private.

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Your own copy makes accounts; the author's site takes no new ones (see vite.config.js).
export const ownSite = !(typeof __AUTHORS_SITE__ !== 'undefined' && __AUTHORS_SITE__)

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

// `%` and `_` are wildcards in an ILIKE pattern. An ingredient called
// "100% pure cocoa" would otherwise match far more rows than intended.
export function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, m => `\\${m}`)
}
