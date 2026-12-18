import type { Database } from '@/lib/database.types'

export type AppRole = Database['public']['Enums']['app_role']

// Where each role lands after logging in.
export function homeFor(role: AppRole | null | undefined): string {
  return role === 'admin' || role === 'staff' ? '/admin' : '/espace'
}

// Accept only internal paths for ?next=, to block open redirects
// (//evil.com, /\evil.com, https://evil.com).
export function safeNext(value: unknown): string | null {
  if (typeof value !== 'string') return null
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null
  if (/[\r\n]/.test(value)) return null
  return value
}

// After login: honour ?next= unless it points to an area the role cannot open.
export function landingFor(role: AppRole | null | undefined, next: string | null): string {
  if (!next) return homeFor(role)
  const isStaffArea = next === '/admin' || next.startsWith('/admin/')
  if (isStaffArea && role !== 'admin' && role !== 'staff') return homeFor(role)
  return next
}
