import { countRecentAuthEmails } from '@/lib/auth/rate-limit'
import { createSecureToken, getClientIp, hashClientIp } from '@/lib/auth/tokens'
import { createAdminClient, sendPasswordResetToken } from '@/lib/email/send'
import { isValidEmail } from './messages'

const RESET_TTL_MINUTES = 30
const RESET_IP_WINDOW_MS = 15 * 60_000
const RESET_IP_LIMIT = 5
const RESET_EMAIL_COOLDOWN_MS = 60_000

type FoundUser = { id: string; email: string; first_name: string | null }

export type PasswordResetRequestStatus = 'sent' | 'neutral' | 'invalid' | 'rate_limited' | 'failed'

export async function issuePasswordResetToken(emailInput: string, headers: Headers): Promise<PasswordResetRequestStatus> {
  const email = emailInput.trim().toLowerCase()
  if (!email || email.length > 254 || !isValidEmail(email)) return 'invalid'

  const requestIpHash = hashClientIp(getClientIp(headers))

  try {
    const recentFromIp = await countRecentAuthEmails({
      kind: 'password_reset',
      sinceIso: new Date(Date.now() - RESET_IP_WINDOW_MS).toISOString(),
      requestIpHash,
    })
    if (recentFromIp >= RESET_IP_LIMIT) return 'rate_limited'

    const admin = createAdminClient()
    const { data, error } = await admin.rpc('find_user_by_email', { p_email: email })
    if (error) {
      console.error('[v0] Password reset lookup failed', error.message)
      return 'failed'
    }

    const rows = (Array.isArray(data) ? data : data ? [data] : []) as FoundUser[]
    const user = rows[0]
    if (!user) return 'neutral'

    const recentForInbox = await countRecentAuthEmails({
      kind: 'password_reset',
      sinceIso: new Date(Date.now() - RESET_EMAIL_COOLDOWN_MS).toISOString(),
      toEmail: user.email,
    })
    if (recentForInbox > 0) return 'neutral'

    const now = new Date()
    const nowIso = now.toISOString()
    await admin.from('password_reset_tokens').update({ used_at: nowIso }).eq('user_id', user.id).is('used_at', null)

    const { token, tokenHash } = createSecureToken()
    const expiresAt = new Date(now.getTime() + RESET_TTL_MINUTES * 60_000).toISOString()
    const { error: insertError } = await admin.from('password_reset_tokens').insert({
      user_id: user.id,
      email: user.email,
      token_hash: tokenHash,
      expires_at: expiresAt,
      request_ip_hash: requestIpHash,
    })

    if (insertError) {
      console.error('[v0] Failed to create password reset token', insertError.message)
      return 'failed'
    }

    const sent = await sendPasswordResetToken({
      userId: user.id,
      email: user.email,
      firstName: user.first_name ?? '',
      token,
      expiresInMinutes: RESET_TTL_MINUTES,
      requestIpHash,
    })

    if (!sent.ok) {
      console.error('[v0] Password reset email failed to send', sent.error)
      return 'failed'
    }

    return 'sent'
  } catch (error) {
    console.error('[v0] Forgot-password request failed', error)
    return 'failed'
  }
}
