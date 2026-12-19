'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { recordLoginEvent } from '@/lib/auth/history'
import { isBlocked } from '@/lib/auth/profile'
import { landingFor, safeNext } from '@/lib/auth/redirects'
import { isAccountBlockedError } from '@/lib/auth/claims'

export type FormState = {
  error?: string
  fieldErrors?: Record<string, string | undefined>
  values?: Record<string, string>
}

const loginSchema = z.object({
  email: z.email({ error: 'Entrez une adresse courriel valide.' }),
  password: z.string().min(1, { error: 'Entrez votre mot de passe.' }),
})

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get('email') ?? '').trim()
  const parsed = loginSchema.safeParse({ email, password: formData.get('password') })
  if (!parsed.success) {
    const fe = z.flattenError(parsed.error).fieldErrors
    return { values: { email }, fieldErrors: { email: fe.email?.[0], password: fe.password?.[0] } }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
  // Right password, but the hook refused the token: banned or suspended.
  if (isAccountBlockedError(error)) {
    await recordLoginEvent('login_failed', { email })
    redirect('/compte-suspendu')
  }
  if (error || !data.user) {
    await recordLoginEvent('login_failed', { email })
    if (error?.code === 'email_not_confirmed') {
      return { values: { email }, error: 'Confirmez d’abord votre courriel : le lien vous a été envoyé à l’inscription.' }
    }
    // Same message whether the account exists or not.
    return { values: { email }, error: 'Courriel ou mot de passe incorrect.' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, account_status, status_until')
    .eq('id', data.user.id)
    .single()

  if (!profile || isBlocked(profile)) {
    await recordLoginEvent('login_failed', { userId: data.user.id, email })
    await supabase.auth.signOut()
    redirect('/compte-suspendu')
  }

  await recordLoginEvent('login', { userId: data.user.id, email })
  redirect(landingFor(profile.role, safeNext(formData.get('next'))))
}

const signupSchema = z.object({
  firstName: z.string().trim().min(1, { error: 'Entrez votre prénom.' }).max(80),
  lastName: z.string().trim().min(1, { error: 'Entrez votre nom.' }).max(80),
  email: z.email({ error: 'Entrez une adresse courriel valide.' }),
  password: z
    .string()
    .min(8, { error: 'Au moins 8 caractères.' })
    .max(72, { error: '72 caractères au maximum.' }),
  privacy: z.literal('on', { error: 'Vous devez accepter la politique de confidentialité.' }),
  marketing: z.literal('on').optional(),
})

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    firstName: String(formData.get('firstName') ?? ''),
    lastName: String(formData.get('lastName') ?? ''),
    email: String(formData.get('email') ?? '').trim(),
  }
  const parsed = signupSchema.safeParse({
    ...values,
    password: formData.get('password'),
    privacy: formData.get('privacy') ?? undefined,
    marketing: formData.get('marketing') ?? undefined,
  })
  if (!parsed.success) {
    const fe = z.flattenError(parsed.error).fieldErrors
    return {
      values,
      fieldErrors: {
        firstName: fe.firstName?.[0],
        lastName: fe.lastName?.[0],
        email: fe.email?.[0],
        password: fe.password?.[0],
        privacy: fe.privacy?.[0],
      },
    }
  }

  const h = await headers()
  const origin = h.get('origin') ?? `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`
  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        first_name: parsed.data.firstName,
        last_name: parsed.data.lastName,
        privacy_consent: true,
        marketing_consent: parsed.data.marketing === 'on',
      },
    },
  })

  if (error) {
    if (error.code === 'weak_password') {
      return { values, fieldErrors: { password: 'Mot de passe trop faible : choisissez-en un plus long ou moins courant.' } }
    }
    if (error.code === 'over_email_send_rate_limit') {
      return { values, error: 'Trop de courriels envoyés. Réessayez dans quelques minutes.' }
    }
    console.error('signUp failed', error.code, error.message)
    return { values, error: 'L’inscription a échoué. Réessayez dans un instant.' }
  }

  // Supabase answers the same way when the email is already registered, so the
  // page never reveals which addresses have an account.
  redirect(`/verifier-courriel?courriel=${encodeURIComponent(parsed.data.email)}`)
}
