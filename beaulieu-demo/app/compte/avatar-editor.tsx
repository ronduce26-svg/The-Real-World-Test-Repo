'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { AVATAR_BUCKET, AVATAR_MAX_BYTES, AVATAR_TYPES } from '@/lib/auth/account'
import { UserAvatar } from '@/components/app/user-avatar'
import { removeAvatar, setAvatar } from './actions'

const buttonClass =
  'inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent/10 disabled:opacity-60'

export function AvatarEditor({ userId, url, initials }: { userId: string; url: string | null; initials: string }) {
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [pending, startTransition] = useTransition()
  const working = busy || pending

  async function upload(file: File) {
    const ext = AVATAR_TYPES[file.type]
    if (!ext) return toast.error('Formats acceptés : JPEG, PNG ou WebP.')
    if (file.size > AVATAR_MAX_BYTES) return toast.error('La photo doit faire 5 Mo au plus.')

    setBusy(true)
    try {
      const path = `${userId}/${crypto.randomUUID()}.${ext}`
      const supabase = createClient()
      const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, file, { contentType: file.type, upsert: false })
      if (error) return toast.error('Échec du téléversement. Réessayez.')
      const result = await setAvatar(path)
      if (result.error) {
        await supabase.storage.from(AVATAR_BUCKET).remove([path])
        return toast.error(result.error)
      }
      toast.success('Photo mise à jour.')
      startTransition(() => router.refresh())
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  async function remove() {
    setBusy(true)
    try {
      const result = await removeAvatar()
      if (result.error) return toast.error(result.error)
      toast.success('Photo retirée.')
      startTransition(() => router.refresh())
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <UserAvatar url={url} initials={initials} className="size-20 text-2xl" />
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonClass} disabled={working} onClick={() => input.current?.click()}>
            {working ? 'Envoi…' : url ? 'Changer la photo' : 'Ajouter une photo'}
          </button>
          {url ? <button type="button" className={buttonClass} disabled={working} onClick={remove}>Retirer</button> : null}
        </div>
        <p className="text-xs text-muted-foreground">JPEG, PNG ou WebP, 5 Mo au plus.</p>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Choisir une photo de profil"
        data-testid="avatar-input"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void upload(file)
        }}
      />
    </div>
  )
}
