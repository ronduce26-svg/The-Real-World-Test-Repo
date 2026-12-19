import { AppHeader } from '@/components/app/app-header'
import { requireProfile } from '@/lib/auth/guard'

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile('/compte')
  return (
    <>
      <AppHeader profile={profile} />
      {children}
    </>
  )
}
