import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

// The logged-in person's profile, or null. Cached for one request.
export const getCurrentProfile = cache(async () => {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (!userId) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, first_name, last_name, avatar_path, role, account_status, status_until')
    .eq('id', userId)
    .single()
  return profile
})

export type CurrentProfile = NonNullable<Awaited<ReturnType<typeof getCurrentProfile>>>

// Suspended (until its end date, if any) and banned accounts cannot use the app.
export function isBlocked(profile: Pick<CurrentProfile, 'account_status' | 'status_until'>): boolean {
  if (profile.account_status === 'banned') return true
  if (profile.account_status === 'suspended') {
    return !profile.status_until || new Date(profile.status_until) > new Date()
  }
  return false
}
