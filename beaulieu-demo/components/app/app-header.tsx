import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { accountSummary } from '@/lib/auth/account-server'
import type { CurrentProfile } from '@/lib/auth/profile'
import { AccountMenu } from './account-menu'

// Top bar for the logged-in areas: logo back to the site, account menu.
export async function AppHeader({ profile }: { profile: CurrentProfile }) {
  const account = await accountSummary(profile)
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-lg">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-foreground"><MapPin className="size-4" /></span>
          <span>Beaulieu<span className="text-accent">.</span></span>
        </Link>
        <AccountMenu account={account} />
      </div>
    </header>
  )
}
