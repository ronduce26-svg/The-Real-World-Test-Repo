import type { Metadata } from 'next'
import Link from 'next/link'
import { LogoutButton } from '@/components/app/logout-button'
import { SystemPage, secondaryLink } from '@/components/app/system-page'
import { getCurrentProfile } from '@/lib/auth/profile'

export const metadata: Metadata = { title: 'Compte suspendu | Beaulieu' }

const dateFormat = new Intl.DateTimeFormat('fr-CA', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Toronto' })

export default async function SuspendedPage() {
  const profile = await getCurrentProfile()
  const banned = profile?.account_status === 'banned'
  const until = profile?.account_status === 'suspended' && profile.status_until ? dateFormat.format(new Date(profile.status_until)) : null
  return (
    <SystemPage
      eyebrow={banned ? 'Compte fermé' : 'Compte suspendu'}
      title={banned ? 'Ce compte a été fermé.' : 'Votre compte est suspendu.'}
      actions={<>{profile ? <LogoutButton className="px-5 py-3 text-base" /> : null}<Link href="/" className={secondaryLink}>Accueil</Link></>}
    >
      {until ? <>La suspension prend fin le {until}. </> : null}
      Pour toute question, écrivez à marcus@beaulieugestion.ca.
    </SystemPage>
  )
}
