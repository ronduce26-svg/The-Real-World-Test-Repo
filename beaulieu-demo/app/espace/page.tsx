import type { Metadata } from 'next'
import { AreaPlaceholder } from '@/components/app/area-placeholder'
import { requireProfile } from '@/lib/auth/guard'

export const metadata: Metadata = { title: 'Mon espace | Beaulieu' }

export default async function SpacePage() {
  const profile = await requireProfile('/espace')
  return <AreaPlaceholder profile={profile} eyebrow="Mon espace" title="Bienvenue" />
}
