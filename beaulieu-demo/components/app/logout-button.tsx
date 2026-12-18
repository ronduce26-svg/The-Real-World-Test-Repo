import { LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'

// Plain form POST: works without JavaScript and cannot be triggered by a link.
export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action="/deconnexion" method="post">
      <button type="submit" className={cn('inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-secondary', className)}>
        <LogOut className="size-4" /> Se déconnecter
      </button>
    </form>
  )
}
