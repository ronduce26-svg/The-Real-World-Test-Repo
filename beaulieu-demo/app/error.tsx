'use client'

import Link from 'next/link'
import { SystemPage, primaryLink, secondaryLink } from '@/components/app/system-page'

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <SystemPage
      eyebrow="Erreur"
      title="Quelque chose s’est mal passé."
      actions={<><button onClick={reset} className={primaryLink}>Réessayer</button><Link href="/" className={secondaryLink}>Accueil</Link></>}
    >
      Réessayez dans un instant. Si le problème continue, écrivez à marcus@beaulieugestion.ca.
    </SystemPage>
  )
}
