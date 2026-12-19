import { AppHeader } from '@/components/app/app-header'
import { requireStaff } from '@/lib/auth/guard'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireStaff('/admin')
  return (
    <>
      <AppHeader profile={profile} />
      {children}
    </>
  )
}
