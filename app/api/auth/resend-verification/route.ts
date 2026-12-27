import { NextResponse } from 'next/server'
import { isValidEmail } from '@/lib/auth/messages'
import { countRecentAuthEmails } from '@/lib/auth/rate-limit'
import { createSecureToken, getClientIp, hashClientIp } from '@/lib/auth/tokens'
import { resolveUserFirstName } from '@/lib/auth/user-name'
import { getAppUrl } from '@/lib/email/config'
import { createAdminClient, sendEmailVerificationLink } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VERIFY_TTL_MINUTES = 24 * 60
const VERIFY_IP_WINDOW_MS = 60 * 60_000
const VERIFY_IP_LIMIT = 10
const VERIFY_EMAIL_COOLDOWN_MS = 60_000

type FoundUser = { id: string; email: string; first_name: string | null; email_confirmed: boolean }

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
      kind: 'email_verification',
      sinceIso: new Date(Date.now() - VERIFY_IP_WINDOW_MS).toISOString(),
      requestIpHash,
    })
    if (recentFromIp >= VERIFY_IP_LIMIT) {
      return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
    }

    const admin = createAdminClient()
    const { data, error } = await admin.rpc('find_user_by_email', { p_email: email })
    if (error) {
      console.error('[v0] Verification lookup failed', error.message)
      return NextResponse.json({ ok: true })
    }

    const rows = (Array.isArray(data) ? data : data ? [data] : []) as FoundUser[]
    const user = rows[0]
    if (!user || user.email_confirmed) return NextResponse.json({ ok: true })

    const recentForInbox = await countRecentAuthEmails({
      kind: 'email_verification',
      sinceIso: new Date(Date.now() - VERIFY_EMAIL_COOLDOWN_MS).toISOString(),
      toEmail: user.email,
    })
    if (recentForInbox > 0) return NextResponse.json({ ok: true })

    const nowIso = new Date().toISOString()
    await admin.from('email_verification_tokens').update({ used_at: nowIso }).eq('user_id', user.id).is('used_at', null)

    const { token, tokenHash } = createSecureToken()
    const expiresAt = new Date(Date.now() + VERIFY_TTL_MINUTES * 60_000).toISOString()
    const { error: insertError } = await admin.from('email_verification_tokens').insert({
      user_id: user.id,
      email: user.email,
      token_hash: tokenHash,
      expires_at: expiresAt,
      request_ip_hash: requestIpHash,
    })

    if (insertError) {
      console.error('[v0] Failed to create replacement verification token', insertError.message)
      return NextResponse.json({ ok: true })
    }

    const verifyUrl = `${getAppUrl()}/auth/verify-email?token=${encodeURIComponent(token)}`
    const firstName = await resolveUserFirstName(admin, user.id, user.first_name ?? '')
    const sent = await sendEmailVerificationLink({
      userId: user.id,
      email: user.email,
      firstName,
      verifyUrl,
      expiresInMinutes: VERIFY_TTL_MINUTES,
      requestIpHash,
    })

    if (!sent.ok) console.error('[v0] Replacement verification email failed to send', sent.error)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[v0] Resend-verification request failed', error)
    return NextResponse.json({ ok: true })
  }
}
