import type { Metadata } from 'next'
import Link from 'next/link'
import { MailCheck } from 'lucide-react'

export const metadata: Metadata = { title: 'Vérifiez votre courriel | Beaulieu' }

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ courriel?: string }> }) {
  const { courriel } = await searchParams
  return (
    <div className="flex flex-col items-center text-center">
      <MailCheck className="size-12 text-accent" />
      <h1 className="mt-6 text-3xl font-bold tracking-tight">Vérifiez votre courriel</h1>
      <p className="mt-3 text-muted-foreground">
        Nous avons envoyé un lien de confirmation{courriel ? <> à <span className="font-medium text-foreground">{courriel}</span></> : null}.
        Cliquez dessus pour activer votre compte, puis connectez-vous.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">Rien reçu après quelques minutes ? Vérifiez vos courriels indésirables.</p>
      <Link href="/connexion" className="mt-8 font-medium underline-offset-4 hover:underline">Aller à la connexion</Link>
    </div>
  )
}
