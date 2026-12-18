import { requireStaff } from '@/lib/auth/guard'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireStaff('/admin')
  return children
}
