import { NextResponse } from 'next/server'
import { isValidEmail, passwordProblem } from '@/lib/auth/messages'
import { countRecentAuthEmails } from '@/lib/auth/rate-limit'
import { createSecureToken, getClientIp, hashClientIp } from '@/lib/auth/tokens'
import { LIMITS } from '@/lib/defaults'
import { getAppUrl } from '@/lib/email/config'
import { createAdminClient, sendEmailVerificationLink } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VERIFY_TTL_MINUTES = 24 * 60
const SIGNUP_IP_WINDOW_MS = 60 * 60_000
const SIGNUP_IP_LIMIT = 10

export async function POST(request: Request) {
  let firstName = ''
  let lastName = ''
  let email = ''
  let password = ''

  try {
    const body = (await request.json()) as Record<string, unknown>
    if (typeof body.firstName === 'string') firstName = body.firstName.trim()
    if (typeof body.lastName === 'string') lastName = body.lastName.trim()
    if (typeof body.email === 'string') email = body.email.trim().toLowerCase()
    if (typeof body.password === 'string') password = body.password
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_request' }, { status: 400 })
  }

  if (!firstName || firstName.length > LIMITS.personName) {
    return NextResponse.json({ ok: false, error: 'invalid_first_name' }, { status: 400 })
  }
  if (!lastName || lastName.length > LIMITS.personName) {
    return NextResponse.json({ ok: false, error: 'invalid_last_name' }, { status: 400 })
  }
  if (!email || email.length > 254 || !isValidEmail(email)) {
    return NextResponse.json({ ok: false, error: 'invalid_email' }, { status: 400 })
  }
  if (password.length > 72) {
    return NextResponse.json(
      { ok: false, error: 'weak_password', message: 'Password must be 72 characters or fewer.' },
      { status: 400 },
    )
  }
  const passwordIssue = passwordProblem(password)
  if (passwordIssue) {
    return NextResponse.json({ ok: false, error: 'weak_password', message: passwordIssue }, { status: 400 })
  }

  const requestIpHash = hashClientIp(getClientIp(request.headers))
  const admin = createAdminClient()

  try {
    const recentFromIp = await countRecentAuthEmails({
      kind: 'email_verification',
      sinceIso: new Date(Date.now() - SIGNUP_IP_WINDOW_MS).toISOString(),
      requestIpHash,
    })
    if (recentFromIp >= SIGNUP_IP_LIMIT) {
      return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: false,
      user_metadata: { first_name: firstName, last_name: lastName },
    })

    if (createError || !created.user) {
      const message = (createError?.message ?? '').toLowerCase()
      if (
        createError?.code === 'email_exists' ||
        message.includes('already been registered') ||
        message.includes('already exists') ||
        message.includes('already registered')
      ) {
        return NextResponse.json({ ok: false, error: 'email_exists' }, { status: 409 })
      }
      console.error('[v0] Sign-up failed', createError?.message)
      return NextResponse.json({ ok: false, error: 'unexpected' }, { status: 500 })
    }

    const userId = created.user.id
    const nowIso = new Date().toISOString()
    await admin.from('email_verification_tokens').update({ used_at: nowIso }).eq('user_id', userId).is('used_at', null)

    const { token, tokenHash } = createSecureToken()
    const expiresAt = new Date(Date.now() + VERIFY_TTL_MINUTES * 60_000).toISOString()
    const { error: tokenError } = await admin.from('email_verification_tokens').insert({
      user_id: userId,
      email,
      token_hash: tokenHash,
      expires_at: expiresAt,
      request_ip_hash: requestIpHash,
    })

    if (tokenError) {
      console.error('[v0] Failed to create verification token', tokenError.message)
      return NextResponse.json({ ok: true, emailSent: false })
    }

    const verifyUrl = `${getAppUrl()}/auth/verify-email?token=${encodeURIComponent(token)}`
    const sent = await sendEmailVerificationLink({
      userId,
      email,
      firstName,
      verifyUrl,
      expiresInMinutes: VERIFY_TTL_MINUTES,
      requestIpHash,
    })

    if (!sent.ok) console.error('[v0] Verification email failed to send', sent.error)

    return NextResponse.json({ ok: true, emailSent: sent.ok })
  } catch (error) {
    console.error('[v0] Sign-up request failed', error)
    return NextResponse.json({ ok: false, error: 'unexpected' }, { status: 500 })
  }
}
