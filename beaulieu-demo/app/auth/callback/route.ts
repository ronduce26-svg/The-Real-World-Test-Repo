import { type NextRequest, NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { recordLoginEvent } from '@/lib/auth/history'
import { isBlocked } from '@/lib/auth/profile'
import { landingFor, safeNext } from '@/lib/auth/redirects'
import { requestOrigin } from '@/lib/auth/origin'
import { isAccountBlockedError } from '@/lib/auth/claims'

// Target of the links in Supabase emails (signup confirmation for now).
// Handles both forms: ?code= (PKCE, default template) and ?token_hash=&type=.
export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const code = url.searchParams.get('code')
  const tokenHash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as EmailOtpType | null
  const next = safeNext(url.searchParams.get('next'))
  const to = (path: string) => NextResponse.redirect(new URL(path, requestOrigin(request)))

  const supabase = await createClient()
  let error: { status?: number; message?: string } | null = { message: 'missing' }
  if (code) {
    error = (await supabase.auth.exchangeCodeForSession(code)).error
  } else if (tokenHash && type) {
    error = (await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error
  }

  if (isAccountBlockedError(error)) return to('/compte-suspendu')
  if (error) return to('/connexion?erreur=lien')

  const { data } = await supabase.auth.getUser()
  if (!data.user) return to('/connexion?confirme=1')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, account_status, status_until')
    .eq('id', data.user.id)
    .single()
  if (!profile || isBlocked(profile)) {
    await supabase.auth.signOut()
    return to('/compte-suspendu')
  }

  await recordLoginEvent('login', { userId: data.user.id, email: data.user.email })
  return to(landingFor(profile.role, next))
}
