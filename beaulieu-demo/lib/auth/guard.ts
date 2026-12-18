import 'server-only'
import { redirect } from 'next/navigation'
import { getCurrentProfile, isBlocked, type CurrentProfile } from './profile'

// Server-side checks for layouts and pages. The proxy redirects too, but it is
// only a convenience: these checks, and RLS behind them, are the real barrier.

export async function requireProfile(nextPath: string): Promise<CurrentProfile> {
  const profile = await getCurrentProfile()
  if (!profile) redirect(`/connexion?next=${encodeURIComponent(nextPath)}`)
  if (isBlocked(profile)) redirect('/compte-suspendu')
  return profile
}

export async function requireStaff(nextPath: string): Promise<CurrentProfile> {
  const profile = await requireProfile(nextPath)
  if (profile.role !== 'admin' && profile.role !== 'staff') redirect('/acces-refuse')
  return profile
}
