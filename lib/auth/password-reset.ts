import type { SupabaseClient } from '@supabase/supabase-js'
import { sendPasswordResetToken } from '@/lib/email/send'
import {
  RESET_EMAIL_COOLDOWN_SECONDS,
  RESET_MAX_VERIFY_ATTEMPTS,
  RESET_SESSION_TTL_MINUTES,
  RESET_SESSION_TTL_SECONDS,
  RESET_TTL_MINUTES,
  RESET_TTL_SECONDS,
} from './reset-constants'
import { resolveUserFirstName } from './user-name'
import { createVerificationCode } from './verification-code'

export {
  RESET_MAX_VERIFY_ATTEMPTS,
  RESET_SESSION_TTL_MINUTES,
  RESET_SESSION_TTL_SECONDS,
  RESET_TTL_MINUTES,
  RESET_TTL_SECONDS,
}

export const RESET_EMAIL_COOLDOWN_MS = RESET_EMAIL_COOLDOWN_SECONDS * 1000
export const RESET_IP_WINDOW_MS = 15 * 60_000
export const RESET_IP_LIMIT = 5

export type IssueResetResult = { ok: true } | { ok: false; error: string }

/** Creates a fresh single-use 6-digit code and emails it from the no-reply account. */
export async function issuePasswordResetToken(input: {
  admin: SupabaseClient
  user: { id: string; email: string; firstName?: string | null }
  requestIpHash: string
}): Promise<IssueResetResult> {
  const { admin, user, requestIpHash } = input
  const now = new Date()
  const nowIso = now.toISOString()

  // Only the newest verification code for an account stays usable, and any earlier
  // verified session is invalidated so a fresh code always starts from step one.
  await admin
    .from('password_reset_tokens')
    .update({ used_at: nowIso, session_hash: null, session_expires_at: null })
    .eq('user_id', user.id)
    .is('used_at', null)

  const { code, tokenHash } = createVerificationCode()
  const expiresAt = new Date(now.getTime() + RESET_TTL_MINUTES * 60_000).toISOString()
  const { error: insertError } = await admin.from('password_reset_tokens').insert({
    user_id: user.id,
    email: user.email,
    token_hash: tokenHash,
    expires_at: expiresAt,
    request_ip_hash: requestIpHash,
  })

  if (insertError) {
    console.error('[v0] Failed to create password reset code', insertError.message)
    return { ok: false, error: 'Could not create a verification code right now.' }
  }

  const firstName = await resolveUserFirstName(admin, user.id, user.firstName ?? '')
  const sent = await sendPasswordResetToken({
    userId: user.id,
    email: user.email,
    firstName,
    code,
    expiresInMinutes: RESET_TTL_MINUTES,
    requestIpHash,
  })

  if (!sent.ok) {
    console.error('[v0] Password reset email failed to send', sent.error)
    return { ok: false, error: sent.error }
  }

  return { ok: true }
}
