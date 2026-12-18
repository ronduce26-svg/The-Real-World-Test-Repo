'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'

// One-off messages carried in the URL (after logout, email link, etc.).
export function Notice({ code, confirmed, loggedOut }: { code?: string; confirmed?: boolean; loggedOut?: boolean }) {
  useEffect(() => {
    // Deferred: on first load the Toaster subscribes after this effect runs,
    // and a toast fired before that would be lost.
    const timer = setTimeout(() => {
      if (loggedOut) toast.success('Vous êtes déconnecté.')
      if (confirmed) toast.success('Courriel confirmé. Vous pouvez vous connecter.')
      if (code === 'lien') toast.error('Ce lien est invalide ou expiré. Connectez-vous ou réinscrivez-vous.')
    }, 0)
    return () => clearTimeout(timer)
  }, [code, confirmed, loggedOut])
  return null
}
