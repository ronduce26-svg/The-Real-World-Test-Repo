import type { CurrentProfile } from '@/lib/auth/profile'
import { LogoutButton } from './logout-button'

const roleLabels: Record<CurrentProfile['role'], string> = {
  user: 'Utilisateur',
  client: 'Client',
  staff: 'Équipe',
  admin: 'Administrateur',
}

// Temporary content for /espace and /admin until the mockup dashboards (#21).
export function AreaPlaceholder({ profile, eyebrow, title }: { profile: CurrentProfile; eyebrow: string; title: string }) {
  const name = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.email
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center px-4 py-16">
      <p className="text-sm font-semibold uppercase tracking-[.18em] text-accent">{eyebrow}</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">{title}</h1>
      <div className="glass mt-8 rounded-2xl p-6">
        <p className="text-muted-foreground">Connecté en tant que</p>
        <p className="mt-1 text-xl font-semibold">{name}</p>
        <p className="mt-1 text-sm text-muted-foreground">{profile.email}</p>
        <p className="mt-4 inline-flex rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-sm font-medium text-accent" data-testid="role">
          {roleLabels[profile.role]}
        </p>
      </div>
      <div className="mt-8"><LogoutButton /></div>
    </main>
  )
}
