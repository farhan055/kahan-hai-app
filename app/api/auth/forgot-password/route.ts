import { NextResponse } from 'next/server'
import { issuePasswordResetToken } from '@/lib/auth/password-reset'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  let email = ''
  try {
    const body = (await request.json()) as { email?: unknown }
    if (typeof body.email === 'string') email = body.email.trim().toLowerCase()
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_request' }, { status: 400 })
  }

  const result = await issuePasswordResetToken(email, request.headers)
  if (result === 'invalid') return NextResponse.json({ ok: false, error: 'invalid_email' }, { status: 400 })
  if (result === 'rate_limited') return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })

  // Keep account existence and delivery failures indistinguishable to unauthenticated callers.
  return NextResponse.json({ ok: true })
}
