import type { SupabaseClient } from '@supabase/supabase-js'
import { RESET_SESSION_TTL_SECONDS } from './password-reset'
import { createSecureToken, hashToken } from './tokens'

/**
 * Short-lived, HttpOnly cookie that proves the emailed code was verified server-side.
 * The browser never gets to read the ticket, and only its hash is stored in Postgres.
 */
export const RESET_SESSION_COOKIE = 'kh_reset_session'

export function resetSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: RESET_SESSION_TTL_SECONDS,
  }
}

export type VerifiedResetSession = {
  tokenId: string
  userId: string
  email: string
  expiresAt: string
}

export async function createResetSession(
  admin: SupabaseClient,
  tokenId: string,
  now = new Date(),
): Promise<{ ticket: string; expiresAt: Date } | null> {
  const { token, tokenHash } = createSecureToken()
  const expiresAt = new Date(now.getTime() + RESET_SESSION_TTL_SECONDS * 1000)

  const { error } = await admin
    .from('password_reset_tokens')
    .update({
      verified_at: now.toISOString(),
      session_hash: tokenHash,
      session_expires_at: expiresAt.toISOString(),
    })
    .eq('id', tokenId)
    .is('used_at', null)

  if (error) {
    console.error('[v0] Could not start reset session', error.message)
    return null
  }

  return { ticket: token, expiresAt }
}

export async function findResetSession(
  admin: SupabaseClient,
  ticket: string | null | undefined,
): Promise<VerifiedResetSession | null> {
  if (!ticket || ticket.length < 20) return null

  const { data, error } = await admin
    .from('password_reset_tokens')
    .select('id, user_id, email, session_expires_at')
    .eq('session_hash', hashToken(ticket))
    .is('used_at', null)
    .not('verified_at', 'is', null)
    .gt('session_expires_at', new Date().toISOString())
    .maybeSingle()

  if (error) {
    console.error('[v0] Could not read reset session', error.message)
    return null
  }
  if (!data) return null

  const row = data as { id: string; user_id: string; email: string; session_expires_at: string }
  return { tokenId: row.id, userId: row.user_id, email: row.email, expiresAt: row.session_expires_at }
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!local || !domain) return ''
  const visible = local.slice(0, 1)
  return `${visible}${'•'.repeat(Math.max(1, Math.min(4, local.length - 1)))}@${domain}`
}
