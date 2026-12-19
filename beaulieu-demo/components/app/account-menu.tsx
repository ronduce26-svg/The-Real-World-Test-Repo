'use client'

import Link from 'next/link'
import { Menu } from '@base-ui/react/menu'
import { LayoutDashboard, LogOut, UserRound } from 'lucide-react'
import type { AccountSummary } from '@/lib/auth/account'
import { UserAvatar } from './user-avatar'

const itemClass =
  'flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-sm outline-none data-[highlighted]:bg-accent/15 data-[highlighted]:text-foreground'

// Account button: picture or initials, opening Tableau de bord, Profil and Se déconnecter.
export function AccountMenu({ account }: { account: AccountSummary }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Menu du compte de ${account.name}`}
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <UserAvatar url={account.avatarUrl} initials={account.initials} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-50">
          <Menu.Popup className="min-w-56 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-xl outline-none">
            <div className="px-3 py-2">
              <p className="truncate text-sm font-semibold">{account.name}</p>
              <p className="truncate text-xs text-muted-foreground">{account.email}</p>
            </div>
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.LinkItem render={<Link href={account.homeHref} />} className={itemClass}>
              <LayoutDashboard className="size-4" aria-hidden="true" />Tableau de bord
            </Menu.LinkItem>
            <Menu.LinkItem render={<Link href="/compte" />} className={itemClass}>
              <UserRound className="size-4" aria-hidden="true" />Profil
            </Menu.LinkItem>
            <Menu.Separator className="my-1 h-px bg-border" />
            {/* Same POST as the existing logout button. */}
            <form action="/deconnexion" method="post">
              <Menu.Item render={<button type="submit" />} closeOnClick={false} className={itemClass}>
                <LogOut className="size-4" aria-hidden="true" />Se déconnecter
              </Menu.Item>
            </form>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
