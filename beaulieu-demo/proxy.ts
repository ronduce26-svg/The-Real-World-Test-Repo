import { type NextRequest } from 'next/server'
import { redirectWithCookies, updateSession } from '@/lib/supabase/proxy'
import { isBlocked } from '@/lib/auth/profile-status'
import { roleFromClaims } from '@/lib/auth/claims'

// Areas that need a session, and the roles allowed in each.
const AREAS = [
  { prefix: '/admin', roles: ['staff', 'admin'] },
  { prefix: '/espace', roles: null },
  { prefix: '/compte', roles: null },
] as const

export async function proxy(request: NextRequest) {
  const { response, supabase, userId, claims } = await updateSession(request)

  const path = request.nextUrl.pathname
  const area = AREAS.find((a) => path === a.prefix || path.startsWith(a.prefix + '/'))
  if (!area) return response

  if (!userId) {
    const next = encodeURIComponent(path + request.nextUrl.search)
    return redirectWithCookies(request, response, '/connexion', `?next=${next}`)
  }

  // Role from the token when the hook added it (no query). The hook already
  // refused tokens of blocked accounts; a block set during the token's life is
  // caught by the page guards, which read profiles.
  let role = roleFromClaims(claims)?.role
  if (!role) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, account_status, status_until')
      .eq('id', userId)
      .single()
    if (!profile || isBlocked(profile)) return redirectWithCookies(request, response, '/compte-suspendu')
    role = profile.role
  }

  if (area.roles && !(area.roles as readonly string[]).includes(role)) {
    return redirectWithCookies(request, response, '/acces-refuse')
  }
  return response
}

export const config = {
  matcher: [
    // Every route except static files and images.
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
