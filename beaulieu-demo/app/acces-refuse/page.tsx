import type { Metadata } from 'next'
import Link from 'next/link'
import { SystemPage, primaryLink, secondaryLink } from '@/components/app/system-page'
import { getCurrentProfile } from '@/lib/auth/profile'
import { homeFor } from '@/lib/auth/redirects'

export const metadata: Metadata = { title: 'Accès refusé | Beaulieu' }

export default async function AccessDeniedPage() {
  const profile = await getCurrentProfile()
  return (
    <SystemPage
      eyebrow="Accès refusé"
      title="Cette page n’est pas accessible avec votre compte."
      actions={
        <>
          <Link href={profile ? homeFor(profile.role) : '/connexion'} className={primaryLink}>
            {profile ? 'Retour à mon espace' : 'Se connecter'}
          </Link>
          <Link href="/" className={secondaryLink}>Accueil</Link>
        </>
      }
    >
      Elle est réservée à l’équipe Beaulieu. Si vous pensez que c’est une erreur, écrivez à marcus@beaulieugestion.ca.
    </SystemPage>
  )
}
