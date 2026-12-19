'use client'

import { useActionState, useEffect } from 'react'
import { toast } from 'sonner'
import { Field, SubmitButton } from '@/app/(auth)/field'
import { updateProfile, type ProfileFormState } from './actions'

type Initial = { firstName: string; lastName: string; phone: string; email: string }

export function ProfileForm({ initial }: { initial: Initial }) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(updateProfile, {})

  useEffect(() => {
    if (state.ok) toast.success('Profil enregistré.')
    else if (state.error) toast.error(state.error)
  }, [state])

  const value = (key: 'firstName' | 'lastName' | 'phone') => state.values?.[key] ?? initial[key]

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Prénom" name="firstName" autoComplete="given-name" defaultValue={value('firstName')} error={state.fieldErrors?.firstName} key={`f-${value('firstName')}`} />
        <Field label="Nom" name="lastName" autoComplete="family-name" defaultValue={value('lastName')} error={state.fieldErrors?.lastName} key={`l-${value('lastName')}`} />
      </div>
      <Field label="Téléphone" name="phone" type="tel" autoComplete="tel" placeholder="514 555-0123" defaultValue={value('phone')} error={state.fieldErrors?.phone} key={`p-${value('phone')}`} />
      <Field label="Courriel" name="email" type="email" value={initial.email} readOnly disabled aria-readonly="true" />
      <p className="-mt-3 text-xs text-muted-foreground">Le changement de courriel viendra avec la page Sécurité.</p>
      <div className="sm:w-56"><SubmitButton pending={pending} pendingLabel="Enregistrement…">Enregistrer</SubmitButton></div>
    </form>
  )
}
