import Link from 'next/link'
import { MapPin } from 'lucide-react'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid-texture flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2 font-semibold">
        <span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground"><MapPin /></span>
        <span>Beaulieu<span className="text-accent">.</span></span>
      </Link>
      <main className="glass w-full max-w-md rounded-2xl p-6 sm:p-8">{children}</main>
    </div>
  )
}
