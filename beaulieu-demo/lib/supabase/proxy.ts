import { createServerClient } from '@supabase/ssr'
import { type NextRequest, NextResponse } from 'next/server'
import type { Database } from '@/lib/database.types'
import { supabaseEnv } from './env'

// Refreshes the Supabase session on every request and rewrites its cookies.
// Returns the response to send and the Supabase client and user, so the proxy
// can add redirects (route protection, issue #20).
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })
  const { url, publishableKey } = supabaseEnv()

  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // Nothing between createServerClient and this call: it triggers the refresh.
  const { data } = await supabase.auth.getClaims()
  const claims = (data?.claims ?? null) as Record<string, unknown> | null
  const userId = (claims?.sub as string | undefined) ?? null

  return { response, supabase, userId, claims }
}

// A redirect that keeps the refreshed session cookies.
export function redirectWithCookies(request: NextRequest, from: NextResponse, pathname: string, search = '') {
  const target = request.nextUrl.clone()
  target.pathname = pathname
  target.search = search
  const redirect = NextResponse.redirect(target)
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}
