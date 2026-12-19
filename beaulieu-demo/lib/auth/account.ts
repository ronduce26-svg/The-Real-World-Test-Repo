import type { AppRole } from './redirects'
import { homeFor } from './redirects'

// Profile pictures live in the private "avatars" bucket, under <user id>/.
export const AVATAR_BUCKET = 'avatars'
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024
export const AVATAR_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
// Signed links last one hour: long enough for a page, short enough to expire.
export const AVATAR_URL_SECONDS = 60 * 60

export type AccountSummary = {
  name: string
  email: string
  initials: string
  avatarUrl: string | null
  homeHref: string
}

type ProfileBits = { email: string; first_name: string | null; last_name: string | null; role: AppRole }

export function summarize(profile: ProfileBits, avatarUrl: string | null): AccountSummary {
  const name = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim()
  const initials = name
    ? name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('')
    : profile.email.slice(0, 1)
  return {
    name: name || profile.email,
    email: profile.email,
    initials: initials.toUpperCase(),
    avatarUrl,
    homeHref: homeFor(profile.role),
  }
}
