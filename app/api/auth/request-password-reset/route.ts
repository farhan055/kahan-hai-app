import { NextResponse } from 'next/server'
import { issuePasswordResetToken } from '@/lib/auth/password-reset'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user?.email) {
    return NextResponse.json({ ok: false, error: 'Sign in to request a password reset token.' }, { status: 401 })
  }

  const result = await issuePasswordResetToken(user.email, request.headers)
  if (result === 'rate_limited') {
    return NextResponse.json({ ok: false, error: 'Too many attempts. Wait a few minutes and try again.' }, { status: 429 })
  }
  if (result !== 'sent' && result !== 'neutral') {
    return NextResponse.json({ ok: false, error: 'Could not send a password reset token. Try again later.' }, { status: 503 })
  }

  return NextResponse.json({ ok: true })
}
