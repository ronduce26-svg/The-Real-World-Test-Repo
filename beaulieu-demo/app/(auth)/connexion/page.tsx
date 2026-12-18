import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentProfile } from '@/lib/auth/profile'
import { landingFor, safeNext } from '@/lib/auth/redirects'
import { LoginForm } from './login-form'
import { Notice } from './notice'

export const metadata: Metadata = { title: 'Connexion | Beaulieu' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams
  const next = safeNext(params.next) ?? undefined
  const profile = await getCurrentProfile()
  if (profile) redirect(landingFor(profile.role, next ?? null))

  return (
    <>
      <p className="text-sm font-semibold uppercase tracking-[.18em] text-accent">Espace Beaulieu</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">Connexion</h1>
      <p className="mt-2 text-muted-foreground">Accédez à vos rendez-vous et à votre profil.</p>
      <div className="mt-8"><LoginForm next={next} /></div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Pas encore de compte ? <Link href={next ? `/inscription?next=${encodeURIComponent(next)}` : '/inscription'} className="font-medium text-foreground underline-offset-4 hover:underline">Créer un compte</Link>
      </p>
      <Notice code={params.erreur} confirmed={params.confirme === '1'} loggedOut={params.deconnecte === '1'} />
    </>
  )
}
