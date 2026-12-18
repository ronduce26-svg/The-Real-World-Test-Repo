import Link from 'next/link'
import { MapPin } from 'lucide-react'

// Branded shell for system pages (access denied, suspended, maintenance, 404, error).
export function SystemPage({ eyebrow, title, children, actions }: { eyebrow: string; title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="grid-texture flex min-h-dvh flex-col items-center justify-center px-4 py-12 text-center">
      <Link href="/" className="mb-10 flex items-center gap-2 font-semibold">
        <span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground"><MapPin /></span>
        <span>Beaulieu<span className="text-accent">.</span></span>
      </Link>
      <main className="max-w-lg">
        <p className="text-sm font-semibold uppercase tracking-[.18em] text-accent">{eyebrow}</p>
        <h1 className="mt-3 text-balance text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        <div className="mt-5 text-lg leading-8 text-muted-foreground">{children}</div>
        {actions ? <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">{actions}</div> : null}
      </main>
    </div>
  )
}

export const primaryLink = 'inline-flex items-center justify-center rounded-lg bg-accent px-5 py-3 font-semibold text-accent-foreground transition hover:brightness-110'
export const secondaryLink = 'inline-flex items-center justify-center rounded-lg border border-border px-5 py-3 font-semibold transition hover:bg-secondary'
