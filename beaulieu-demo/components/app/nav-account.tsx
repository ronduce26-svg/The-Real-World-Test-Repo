'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { AVATAR_BUCKET, AVATAR_URL_SECONDS, summarize, type AccountSummary } from '@/lib/auth/account'
import { AccountMenu } from './account-menu'

// For the public pages, which are static: reads the session in the browser.
// Shows the account menu when logged in, the "Connexion" link otherwise.
export function NavAccount({ onNavigate }: { onNavigate?: () => void }) {
  const [account, setAccount] = useState<AccountSummary | null | undefined>(undefined)

  useEffect(() => {
    let cancelled = false
    const supabase = createClient()
    async function load() {
      const { data: claims } = await supabase.auth.getClaims()
      const userId = claims?.claims.sub
      if (!userId) return setAccount(null)
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, first_name, last_name, role, avatar_path')
        .eq('id', userId)
        .maybeSingle()
      if (!profile) return setAccount(null)
      let url: string | null = null
      if (profile.avatar_path) {
        const { data } = await supabase.storage.from(AVATAR_BUCKET).createSignedUrl(profile.avatar_path, AVATAR_URL_SECONDS)
        url = data?.signedUrl ?? null
      }
      if (!cancelled) setAccount(summarize(profile, url))
    }
    load().catch(() => !cancelled && setAccount(null))
    return () => { cancelled = true }
  }, [])

  // Keeps the space while loading so the bar does not jump.
  if (account === undefined) return <span className="inline-block size-9" aria-hidden="true" />
  if (account === null) {
    return <Link href="/connexion" onClick={onNavigate} className="text-sm text-muted-foreground hover:text-foreground">Connexion</Link>
  }
  return <AccountMenu account={account} />
}
