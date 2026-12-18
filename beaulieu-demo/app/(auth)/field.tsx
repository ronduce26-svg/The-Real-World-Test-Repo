import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type FieldProps = React.ComponentProps<'input'> & { label: string; name: string; error?: string }

// Label, input and the error under it, wired for screen readers.
export function Field({ label, name, error, ...props }: FieldProps) {
  const errorId = `${name}-error`
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} aria-invalid={!!error} aria-describedby={error ? errorId : undefined} className="h-10" {...props} />
      {error ? <p id={errorId} className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}

export function SubmitButton({ pending, children, pendingLabel }: { pending: boolean; children: React.ReactNode; pendingLabel: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-foreground transition hover:brightness-110 disabled:opacity-60"
    >
      {pending ? pendingLabel : children}
    </button>
  )
}
