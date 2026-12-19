'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getCurrentProfile } from '@/lib/auth/profile'
import { AVATAR_BUCKET } from '@/lib/auth/account'

export type ProfileFormState = {
  ok?: boolean
  error?: string
  fieldErrors?: Record<string, string | undefined>
  values?: Record<string, string>
}

const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, { error: message }).transform((value) => value || null)

const profileSchema = z.object({
  firstName: optionalText(80, '80 caractères au plus.'),
  lastName: optionalText(80, '80 caractères au plus.'),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || /^[+()0-9 .-]{7,25}$/.test(value), { error: 'Entrez un numéro valide, par exemple 514 555-0123.' })
    .transform((value) => value || null),
})

export async function updateProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const values = {
    firstName: String(formData.get('firstName') ?? ''),
    lastName: String(formData.get('lastName') ?? ''),
    phone: String(formData.get('phone') ?? ''),
  }
  const parsed = profileSchema.safeParse(values)
  if (!parsed.success) {
    const fe = z.flattenError(parsed.error).fieldErrors
    return { values, fieldErrors: { firstName: fe.firstName?.[0], lastName: fe.lastName?.[0], phone: fe.phone?.[0] } }
  }

  const profile = await getCurrentProfile()
  if (!profile) return { values, error: 'Votre session a expiré. Reconnectez-vous.' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('profiles')
    .update({ first_name: parsed.data.firstName, last_name: parsed.data.lastName, phone: parsed.data.phone })
    .eq('id', profile.id)
  if (error) return { values, error: 'Impossible d’enregistrer pour le moment. Réessayez.' }

  revalidatePath('/', 'layout')
  return { ok: true, values }
}

export type AvatarResult = { error?: string }

// Called after the browser uploaded the file to <user id>/<file>. Points the
// profile to it and removes the previous picture.
export async function setAvatar(path: string): Promise<AvatarResult> {
  const profile = await getCurrentProfile()
  if (!profile) return { error: 'Votre session a expiré. Reconnectez-vous.' }
  if (typeof path !== 'string' || !path.startsWith(`${profile.id}/`) || path.includes('..')) {
    return { error: 'Fichier invalide.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', profile.id)
  if (error) return { error: 'Impossible d’enregistrer la photo. Réessayez.' }

  if (profile.avatar_path && profile.avatar_path !== path) {
    await supabase.storage.from(AVATAR_BUCKET).remove([profile.avatar_path])
  }
  revalidatePath('/', 'layout')
  return {}
}

export async function removeAvatar(): Promise<AvatarResult> {
  const profile = await getCurrentProfile()
  if (!profile) return { error: 'Votre session a expiré. Reconnectez-vous.' }
  if (!profile.avatar_path) return {}

  const supabase = await createClient()
  const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', profile.id)
  if (error) return { error: 'Impossible de retirer la photo. Réessayez.' }
  await supabase.storage.from(AVATAR_BUCKET).remove([profile.avatar_path])
  revalidatePath('/', 'layout')
  return {}
}
