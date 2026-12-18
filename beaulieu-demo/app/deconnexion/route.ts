import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { recordLoginEvent } from '@/lib/auth/history'
import { requestOrigin } from '@/lib/auth/origin'

// POST only: a GET logout could be triggered by any image or link on another site.
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub as string | undefined
  if (userId) {
    await recordLoginEvent('logout', { userId, email: (data?.claims?.email as string | undefined) ?? null })
    await supabase.auth.signOut()
  }
  // 303 turns the POST into a GET on the target page.
  return NextResponse.redirect(new URL('/connexion?deconnecte=1', requestOrigin(request)), { status: 303 })
}
