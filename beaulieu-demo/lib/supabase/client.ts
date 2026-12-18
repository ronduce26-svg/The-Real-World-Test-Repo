import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/lib/database.types'
import { supabaseEnv } from './env'

// Supabase client for Client Components. Uses the publishable key: access is
// limited by RLS.
export function createClient() {
  const { url, publishableKey } = supabaseEnv()
  return createBrowserClient<Database>(url, publishableKey)
}
