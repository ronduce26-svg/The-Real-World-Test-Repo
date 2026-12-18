import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentProfile } from '@/lib/auth/profile'
import { homeFor } from '@/lib/auth/redirects'
import { SignupForm } from './signup-form'

export const metadata: Metadata = { title: 'Créer un compte | Beaulieu' }

export default async function SignupPage() {
  const profile = await getCurrentProfile()
  if (profile) redirect(homeFor(profile.role))

  return (
    <>
      <p className="text-sm font-semibold uppercase tracking-[.18em] text-accent">Espace Beaulieu</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">Créer un compte</h1>
      <p className="mt-2 text-muted-foreground">Un compte pour réserver un audit ou une visite et suivre vos rendez-vous.</p>
      <div className="mt-8"><SignupForm /></div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Déjà inscrit ? <Link href="/connexion" className="font-medium text-foreground underline-offset-4 hover:underline">Se connecter</Link>
      </p>
    </>
  )
}
