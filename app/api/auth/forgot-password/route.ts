import { NextResponse } from 'next/server'
import { isValidEmail } from '@/lib/auth/messages'
import { countRecentAuthEmails } from '@/lib/auth/rate-limit'
import { createSecureToken, getClientIp, hashClientIp } from '@/lib/auth/tokens'
import { getAppUrl } from '@/lib/email/config'
import { createAdminClient, sendPasswordResetLink } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RESET_TTL_MINUTES = 30
const RESET_IP_WINDOW_MS = 15 * 60_000
const RESET_IP_LIMIT = 5
const RESET_EMAIL_COOLDOWN_MS = 60_000

type FoundUser = { id: string; email: string; first_name: string | null }

export async function POST(request: Request) {
  let email = ''
  try {
    const body = (await request.json()) as { email?: unknown }
    if (typeof body.email === 'string') email = body.email.trim().toLowerCase()
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_request' }, { status: 400 })
  }

  if (!email || email.length > 254 || !isValidEmail(email)) {
    return NextResponse.json({ ok: false, error: 'invalid_email' }, { status: 400 })
  }

  const requestIpHash = hashClientIp(getClientIp(request.headers))

  try {
    const recentFromIp = await countRecentAuthEmails({
      kind: 'password_reset',
      sinceIso: new Date(Date.now() - RESET_IP_WINDOW_MS).toISOString(),
      requestIpHash,
    })
    if (recentFromIp >= RESET_IP_LIMIT) {
      return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
    }

    const admin = createAdminClient()
    const { data, error } = await admin.rpc('find_user_by_email', { p_email: email })
    if (error) {
      console.error('[v0] Password reset lookup failed', error.message)
      return NextResponse.json({ ok: true })
    }

    const rows = (Array.isArray(data) ? data : data ? [data] : []) as FoundUser[]
    const user = rows[0]
    if (!user) return NextResponse.json({ ok: true })

    const recentForInbox = await countRecentAuthEmails({
      kind: 'password_reset',
      sinceIso: new Date(Date.now() - RESET_EMAIL_COOLDOWN_MS).toISOString(),
      toEmail: user.email,
    })
    if (recentForInbox > 0) return NextResponse.json({ ok: true })

    const now = new Date()
    const nowIso = now.toISOString()

    // Only the newest link for an account stays usable.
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
      return NextResponse.json({ ok: true })
    }

    const resetUrl = `${getAppUrl()}/auth/reset-password?token=${encodeURIComponent(token)}`
    const sent = await sendPasswordResetLink({
      userId: user.id,
      email: user.email,
      firstName: user.first_name ?? '',
      resetUrl,
      expiresInMinutes: RESET_TTL_MINUTES,
      requestIpHash,
    })

    if (!sent.ok) console.error('[v0] Password reset email failed to send', sent.error)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[v0] Forgot-password request failed', error)
    return NextResponse.json({ ok: true })
  }
}
