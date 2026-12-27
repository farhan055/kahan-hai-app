import { NextResponse, type NextRequest } from 'next/server'
import { passwordProblem } from '@/lib/auth/messages'
import { findResetSession, RESET_SESSION_COOKIE, resetSessionCookieOptions } from '@/lib/auth/reset-session'
import { hashToken, isPlausibleToken } from '@/lib/auth/tokens'
import {
  hashLegacyVerificationCode,
  isLegacyVerificationCode,
  isPlausibleVerificationCode,
} from '@/lib/auth/verification-code'
import { createAdminClient } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

function respond(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE })
}

function clearResetCookie(response: NextResponse) {
  response.cookies.set(RESET_SESSION_COOKIE, '', { ...resetSessionCookieOptions(), maxAge: 0 })
  return response
}

async function updatePassword(userId: string, password: string) {
  const admin = createAdminClient()
  // Supabase Auth stays authoritative for the password itself; the recovery step only proves inbox control.
  const { error } = await admin.auth.admin.updateUserById(userId, { password, email_confirm: true })
  return { admin, error }
}

export async function POST(request: NextRequest) {
  let password = ''
  let token = ''
  try {
    const body = (await request.json()) as { token?: unknown; password?: unknown }
    if (typeof body.token === 'string') token = body.token
    if (typeof body.password === 'string') password = body.password
  } catch {
    return respond({ ok: false, error: 'invalid_request' }, 400)
  }

  if (password.length > 72) {
    return respond({ ok: false, error: 'weak_password', message: 'Password must be 72 characters or fewer.' }, 400)
  }

  const problem = passwordProblem(password)
  if (problem) return respond({ ok: false, error: 'weak_password', message: problem }, 400)

  const admin = createAdminClient()
  const nowIso = new Date().toISOString()

  try {
    // Step 3 of the flow: only a verified recovery session (set by /api/auth/verify-reset-code)
    // can reach the password update. A 6-digit code on its own is never accepted here.
    const session = await findResetSession(admin, request.cookies.get(RESET_SESSION_COOKIE)?.value)
    if (session) {
      const { error: updateError } = await updatePassword(session.userId, password)
      if (updateError) {
        console.error('[v0] Password update failed', updateError.message)
        return respond({ ok: false, error: 'unexpected' }, 500)
      }

      await admin
        .from('password_reset_tokens')
        .update({ used_at: nowIso, session_hash: null, session_expires_at: null })
        .eq('id', session.tokenId)

      return clearResetCookie(respond({ ok: true }))
    }

    // Compatibility for reset emails sent before the 6-digit code upgrade: a 43-character
    // URL token or an 8-character alphanumeric token is still honoured until it expires.
    const tokenIsLegacyToken = isPlausibleToken(token)
    const tokenIsLegacyCode = !tokenIsLegacyToken && isLegacyVerificationCode(token)
    if (!tokenIsLegacyToken && !tokenIsLegacyCode) {
      const legacyCodeShape = isPlausibleVerificationCode(token)
      return respond({ ok: false, error: legacyCodeShape ? 'verification_required' : 'invalid_session' }, 400)
    }

    const tokenHash = tokenIsLegacyCode ? hashLegacyVerificationCode(token) : hashToken(token)
    const { data, error: claimError } = await admin
      .from('password_reset_tokens')
      .update({ used_at: nowIso })
      .eq('token_hash', tokenHash)
      .is('used_at', null)
      .gt('expires_at', nowIso)
      .select('id, user_id')
      .maybeSingle()

    if (claimError) {
      console.error('[v0] Password reset token claim failed', claimError.message)
      return respond({ ok: false, error: 'unexpected' }, 500)
    }

    const claimed = data as { id: string; user_id: string } | null
    if (!claimed) return respond({ ok: false, error: 'invalid_token' }, 400)

    const { error: updateError } = await updatePassword(claimed.user_id, password)
    if (updateError) {
      await admin.from('password_reset_tokens').update({ used_at: null }).eq('id', claimed.id)
      console.error('[v0] Password update failed', updateError.message)
      return respond({ ok: false, error: 'unexpected' }, 500)
    }

    await admin
      .from('password_reset_tokens')
      .update({ used_at: nowIso })
      .eq('user_id', claimed.user_id)
      .is('used_at', null)

    return clearResetCookie(respond({ ok: true }))
  } catch (error) {
    console.error('[v0] Reset-password request failed', error)
    return respond({ ok: false, error: 'unexpected' }, 500)
  }
}
