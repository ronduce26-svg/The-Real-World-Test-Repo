import { AppHeader } from '@/components/app/app-header'
import { requireProfile } from '@/lib/auth/guard'

export default async function SpaceLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile('/espace')
  return (
    <>
      <AppHeader profile={profile} />
      {children}
    </>
  )
}
