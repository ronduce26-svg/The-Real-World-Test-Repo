import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'
import { supabaseEnv } from './env'

// Server-only client with the secret key. It bypasses RLS: use it only for
// actions no user may do themselves (writing login history, for example),
// never with input you have not checked. `server-only` makes any import from a
// Client Component fail the build.
export function createAdminClient() {
  const { url } = supabaseEnv()
  const secretKey = process.env.SUPABASE_SECRET_KEY
  if (!secretKey) {
    throw new Error('SUPABASE_SECRET_KEY is not set (server only, see .env.example).')
  }
  return createSupabaseClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
