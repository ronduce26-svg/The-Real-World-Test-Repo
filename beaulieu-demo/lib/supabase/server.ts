import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/lib/database.types'
import { supabaseEnv } from './env'

// Supabase client for Server Components, Server Actions and Route Handlers.
// Acts as the logged-in user, with the publishable key: RLS decides access.
export async function createClient() {
  const cookieStore = await cookies()
  const { url, publishableKey } = supabaseEnv()

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session on the next request.
        }
      },
    },
  })
}
