import { requireProfile } from '@/lib/auth/guard'

export default async function SpaceLayout({ children }: { children: React.ReactNode }) {
  await requireProfile('/espace')
  return children
}
