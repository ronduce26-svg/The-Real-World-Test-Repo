// Suspended (until its end date, if any) and banned accounts cannot use the app.
export function isBlocked(profile: { account_status: string; status_until: string | null }): boolean {
  if (profile.account_status === 'banned') return true
  if (profile.account_status === 'suspended') {
    return !profile.status_until || new Date(profile.status_until) > new Date()
  }
  return false
}
