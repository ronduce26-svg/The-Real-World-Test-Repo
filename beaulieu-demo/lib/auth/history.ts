import 'server-only'
import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Database } from '@/lib/database.types'

type LoginEvent = Database['public']['Enums']['login_event_kind']

// Writes login history with the secret key. Best effort: a logging failure
// must never block a login or a logout, so it is reported and swallowed.
export async function recordLoginEvent(event: LoginEvent, who: { userId?: string | null; email?: string | null }) {
  try {
    const h = await headers()
    const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim()
    const ip = forwarded || h.get('x-real-ip') || null
    const { error } = await createAdminClient().rpc('record_login_event', {
      p_event: event,
      p_user_id: who.userId ?? undefined,
      p_email: who.email ?? undefined,
      p_ip: ip && /^[0-9a-fA-F:.]+$/.test(ip) ? ip : undefined,
      p_user_agent: h.get('user-agent') ?? undefined,
    })
    if (error) console.error('record_login_event failed', error.message)
  } catch (error) {
    console.error('record_login_event failed', error)
  }
}
