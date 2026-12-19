import type { Database } from '@/lib/database.types'

type AppRole = Database['public']['Enums']['app_role']
type AccountStatus = Database['public']['Enums']['account_status']

// Claims added by the Custom Access Token Hook (issue #15). Absent from tokens
// issued before the hook was enabled: callers then fall back to profiles.
export function roleFromClaims(claims: Record<string, unknown> | null | undefined): { role: AppRole; status: AccountStatus } | null {
  const role = claims?.app_role
  const status = claims?.account_status
  if (typeof role !== 'string' || typeof status !== 'string') return null
  return { role: role as AppRole, status: status as AccountStatus }
}

// The hook refuses tokens for banned or suspended accounts with this error.
export function isAccountBlockedError(error: { status?: number; message?: string } | null | undefined): boolean {
  return error?.status === 403 && error.message === 'account_blocked'
}
