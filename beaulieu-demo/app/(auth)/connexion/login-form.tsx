'use client'

import { useActionState, useEffect } from 'react'
import { toast } from 'sonner'
import { signIn, type FormState } from '../actions'
import { Field, SubmitButton } from '../field'

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {})

  useEffect(() => {
    if (state.error) toast.error(state.error)
  }, [state])

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Field label="Courriel" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} error={state.fieldErrors?.email} required />
      <Field label="Mot de passe" name="password" type="password" autoComplete="current-password" error={state.fieldErrors?.password} required />
      <SubmitButton pending={pending} pendingLabel="Connexion…">Se connecter</SubmitButton>
    </form>
  )
}
