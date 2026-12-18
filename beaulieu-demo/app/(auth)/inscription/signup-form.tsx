'use client'

import { useActionState, useEffect } from 'react'
import { toast } from 'sonner'
import { signUp, type FormState } from '../actions'
import { Field, SubmitButton } from '../field'

export function SignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signUp, {})

  useEffect(() => {
    if (state.error) toast.error(state.error)
  }, [state])

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Prénom" name="firstName" autoComplete="given-name" defaultValue={state.values?.firstName} error={state.fieldErrors?.firstName} required />
        <Field label="Nom" name="lastName" autoComplete="family-name" defaultValue={state.values?.lastName} error={state.fieldErrors?.lastName} required />
      </div>
      <Field label="Courriel" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} error={state.fieldErrors?.email} required />
      <Field label="Mot de passe" name="password" type="password" autoComplete="new-password" minLength={8} error={state.fieldErrors?.password} required />
      <div className="flex flex-col gap-3 text-sm">
        <label className="flex items-start gap-3">
          <input type="checkbox" name="privacy" className="mt-0.5 size-4 accent-[var(--accent)]" aria-invalid={!!state.fieldErrors?.privacy} aria-describedby={state.fieldErrors?.privacy ? 'privacy-error' : undefined} />
          <span>J’accepte la politique de confidentialité et le traitement de mes renseignements pour gérer mes rendez-vous.</span>
        </label>
        {state.fieldErrors?.privacy ? <p id="privacy-error" className="text-destructive">{state.fieldErrors.privacy}</p> : null}
        <label className="flex items-start gap-3 text-muted-foreground">
          <input type="checkbox" name="marketing" className="mt-0.5 size-4 accent-[var(--accent)]" />
          <span>Je veux recevoir les nouvelles de Beaulieu par courriel (facultatif).</span>
        </label>
      </div>
      <SubmitButton pending={pending} pendingLabel="Création du compte…">Créer mon compte</SubmitButton>
    </form>
  )
}
