import type { Metadata } from 'next'
import { requireProfile } from '@/lib/auth/guard'
import { accountSummary } from '@/lib/auth/account-server'
import { createClient } from '@/lib/supabase/server'
import { AvatarEditor } from './avatar-editor'
import { ProfileForm } from './profile-form'

export const metadata: Metadata = { title: 'Mon profil | Beaulieu' }

export default async function ProfilePage() {
  const profile = await requireProfile('/compte')
  const supabase = await createClient()
  const [account, { data: extra }] = await Promise.all([
    accountSummary(profile),
    supabase.from('profiles').select('phone').eq('id', profile.id).maybeSingle(),
  ])

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-[.18em] text-accent">Mon compte</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">Profil</h1>

      <section aria-labelledby="photo-title" className="glass mt-8 rounded-2xl p-6">
        <h2 id="photo-title" className="mb-5 text-lg font-semibold">Photo de profil</h2>
        <AvatarEditor userId={profile.id} url={account.avatarUrl} initials={account.initials} />
      </section>

      <section aria-labelledby="info-title" className="glass mt-6 rounded-2xl p-6">
        <h2 id="info-title" className="mb-5 text-lg font-semibold">Informations</h2>
        <ProfileForm
          initial={{
            firstName: profile.first_name ?? '',
            lastName: profile.last_name ?? '',
            phone: extra?.phone ?? '',
            email: profile.email,
          }}
        />
      </section>
    </main>
  )
}
