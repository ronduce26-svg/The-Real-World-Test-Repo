import type { Metadata } from 'next'
import { AreaPlaceholder } from '@/components/app/area-placeholder'
import { requireStaff } from '@/lib/auth/guard'

export const metadata: Metadata = { title: 'Administration | Beaulieu' }

export default async function AdminPage() {
  const profile = await requireStaff('/admin')
  return <AreaPlaceholder profile={profile} eyebrow="Administration" title="Tableau de bord" />
}
