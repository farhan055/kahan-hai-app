import { NextResponse } from 'next/server'
import { isValidEmail } from '@/lib/auth/messages'
import {
  RESET_MAX_VERIFY_ATTEMPTS,
  RESET_SESSION_TTL_SECONDS,
} from '@/lib/auth/password-reset'
import {
  createResetSession,
  RESET_SESSION_COOKIE,
  resetSessionCookieOptions,
} from '@/lib/auth/reset-session'
import { hashVerificationCode, isPlausibleVerificationCode } from '@/lib/auth/verification-code'
import { createAdminClient } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

type TokenRow = {
  id: string
  token_hash: string
  expires_at: string
  attempts: number
}

function respond(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE })
}

export async function POST(request: Request) {
  let email = ''
  let code = ''
  try {
    const body = (await request.json()) as { email?: unknown; code?: unknown }
    if (typeof body.email === 'string') email = body.email.trim().toLowerCase()
    if (typeof body.code === 'string') code = body.code
  } catch {
    return respond({ ok: false, error: 'invalid_request' }, 400)
  }

  if (!email || email.length > 254 || !isValidEmail(email)) {
    return respond({ ok: false, error: 'invalid_email' }, 400)
  }
  if (!isPlausibleVerificationCode(code)) {
    return respond({ ok: false, error: 'invalid_code', attemptsRemaining: RESET_MAX_VERIFY_ATTEMPTS }, 400)
  }

  const admin = createAdminClient()
  const nowIso = new Date().toISOString()

  try {
    const { data, error } = await admin
      .from('password_reset_tokens')
      .select('id, token_hash, expires_at, attempts')
      .eq('email', email)
      .is('used_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error('[v0] Reset code lookup failed', error.message)
      return respond({ ok: false, error: 'unexpected' }, 500)
    }

    const row = data as TokenRow | null
    if (!row) return respond({ ok: false, error: 'invalid_code', attemptsRemaining: 0 }, 400)
    if (row.expires_at <= nowIso) return respond({ ok: false, error: 'expired_code' }, 400)
    if (row.attempts >= RESET_MAX_VERIFY_ATTEMPTS) return respond({ ok: false, error: 'too_many_attempts' }, 429)

    if (hashVerificationCode(code) !== row.token_hash) {
      const nextAttempts = row.attempts + 1
      // Optimistic update: a parallel guess that already moved the counter wins, and this attempt is rejected.
      const { error: attemptError } = await admin
        .from('password_reset_tokens')
        .update({ attempts: nextAttempts, last_attempt_at: nowIso })
        .eq('id', row.id)
        .eq('attempts', row.attempts)
        .is('used_at', null)

      if (attemptError) console.error('[v0] Could not record reset attempt', attemptError.message)

      const attemptsRemaining = Math.max(0, RESET_MAX_VERIFY_ATTEMPTS - nextAttempts)
      return respond(
        attemptsRemaining === 0
          ? { ok: false, error: 'too_many_attempts', attemptsRemaining: 0 }
          : { ok: false, error: 'invalid_code', attemptsRemaining },
        400,
      )
    }

    const session = await createResetSession(admin, row.id)
    if (!session) return respond({ ok: false, error: 'unexpected' }, 500)

    const response = respond({ ok: true, expiresInSeconds: RESET_SESSION_TTL_SECONDS })
    response.cookies.set(RESET_SESSION_COOKIE, session.ticket, resetSessionCookieOptions())
    return response
  } catch (error) {
    console.error('[v0] Reset code verification failed', error)
    return respond({ ok: false, error: 'unexpected' }, 500)
  }
}
