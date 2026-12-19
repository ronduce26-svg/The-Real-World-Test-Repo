import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { AVATAR_BUCKET, AVATAR_URL_SECONDS, summarize, type AccountSummary } from './account'
import type { CurrentProfile } from './profile'

// Signed link to a picture, or null. RLS decides who may read it.
export async function avatarUrl(path: string | null): Promise<string | null> {
  if (!path) return null
  const supabase = await createClient()
  const { data } = await supabase.storage.from(AVATAR_BUCKET).createSignedUrl(path, AVATAR_URL_SECONDS)
  return data?.signedUrl ?? null
}

export async function accountSummary(profile: CurrentProfile): Promise<AccountSummary> {
  return summarize(profile, await avatarUrl(profile.avatar_path))
}
