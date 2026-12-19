/* eslint-disable @next/next/no-img-element -- signed links change every hour */
import { cn } from '@/lib/utils'

// The profile picture, or the initials when there is none.
export function UserAvatar({ url, initials, className }: { url: string | null; initials: string; className?: string }) {
  return (
    <span className={cn('relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-accent/15 text-sm font-semibold text-accent ring-1 ring-accent/40', className)}>
      {url ? <img src={url} alt="" className="size-full object-cover" /> : <span aria-hidden="true">{initials}</span>}
    </span>
  )
}
