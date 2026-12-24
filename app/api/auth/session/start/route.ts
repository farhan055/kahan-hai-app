import { NextResponse } from 'next/server'
import { USER_SESSION_COOKIE, createUserSessionToken, userSessionCookieOptions } from '@/lib/auth/session-policy'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ ok: false, error: 'Not signed in.' }, { status: 401 })

  const token = createUserSessionToken(user.id)
  if (!token) {
    return NextResponse.json({ ok: false, error: 'Could not start your session.' }, { status: 503 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(USER_SESSION_COOKIE, token, userSessionCookieOptions())
  return response
}
