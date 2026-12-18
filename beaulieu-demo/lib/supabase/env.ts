// Public Supabase settings, safe in the browser. Read once and checked, so a
// missing variable fails with a clear message instead of a vague network error.
// Next inlines NEXT_PUBLIC_ variables only when they are read by their full name.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

export function supabaseEnv() {
  if (!url || !publishableKey) {
    throw new Error(
      'Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see .env.example).',
    )
  }
  return { url, publishableKey }
}
