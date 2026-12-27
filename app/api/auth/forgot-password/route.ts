import { NextResponse } from 'next/server'
import { isValidEmail } from '@/lib/auth/messages'
import {
  issuePasswordResetToken,
  RESET_EMAIL_COOLDOWN_MS,
  RESET_IP_LIMIT,
  RESET_IP_WINDOW_MS,
  RESET_TTL_SECONDS,
} from '@/lib/auth/password-reset'
import { countRecentAuthEmails, latestRecentAuthEmailAt, oldestRecentAuthEmailAt } from '@/lib/auth/rate-limit'
import { getClientIp, hashClientIp } from '@/lib/auth/tokens'
import { createAdminClient } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type FoundUser = { id: string; email: string; first_name: string | null }

const NO_STORE = { 'Cache-Control': 'no-store' }

function secondsUntil(iso: string | null, windowMs: number): number {
  if (!iso) return 0
  const elapsed = Date.now() - new Date(iso).getTime()
  if (!Number.isFinite(elapsed) || elapsed >= windowMs) return 0
  return Math.ceil((windowMs - elapsed) / 1000)
}

export async function POST(request: Request) {
  let email = ''
  try {
    const body = (await request.json()) as { email?: unknown }
    if (typeof body.email === 'string') email = body.email.trim().toLowerCase()
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_request' }, { status: 400, headers: NO_STORE })
  }

  if (!email || email.length > 254 || !isValidEmail(email)) {
    return NextResponse.json({ ok: false, error: 'invalid_email' }, { status: 400, headers: NO_STORE })
  }

  const requestIpHash = hashClientIp(getClientIp(request.headers))

  // Every response below says the same thing about the account, so this endpoint never
  // reveals whether an email address is registered.
  try {
    const windowStartIso = new Date(Date.now() - RESET_IP_WINDOW_MS).toISOString()
    const recentFromIp = await countRecentAuthEmails({ kind: 'password_reset', sinceIso: windowStartIso, requestIpHash })
    if (recentFromIp >= RESET_IP_LIMIT) {
      const oldest = await oldestRecentAuthEmailAt({ kind: 'password_reset', sinceIso: windowStartIso, requestIpHash })
      return NextResponse.json(
        { ok: false, error: 'rate_limited', retryAfterSeconds: Math.max(1, secondsUntil(oldest, RESET_IP_WINDOW_MS)) },
        { status: 429, headers: NO_STORE },
      )
    }

    const admin = createAdminClient()
    const { data, error } = await admin.rpc('find_user_by_email', { p_email: email })

    // Identical response for unknown emails, throttled inboxes and send failures so this
    // endpoint can never be used to check whether an address has an account.
    const neutral = () =>
      NextResponse.json(
        {
          ok: true,
          expiresInSeconds: RESET_TTL_SECONDS,
          retryAfterSeconds: Math.ceil(RESET_EMAIL_COOLDOWN_MS / 1000),
        },
        { headers: NO_STORE },
      )

    if (error) {
      console.error('[v0] Password reset lookup failed', error.message)
      return neutral()
    }

    const rows = (Array.isArray(data) ? data : data ? [data] : []) as FoundUser[]
    const user = rows[0]
    if (!user) return neutral()

    const lastSentAt = await latestRecentAuthEmailAt({
      kind: 'password_reset',
      sinceIso: new Date(Date.now() - RESET_EMAIL_COOLDOWN_MS).toISOString(),
      toEmail: user.email,
    })
    if (lastSentAt && secondsUntil(lastSentAt, RESET_EMAIL_COOLDOWN_MS) > 0) return neutral()

    await issuePasswordResetToken({
      admin,
      user: { id: user.id, email: user.email, firstName: user.first_name },
      requestIpHash,
    })

    return neutral()
  } catch (error) {
    console.error('[v0] Forgot-password request failed', error)
    return NextResponse.json(
      {
        ok: true,
        expiresInSeconds: RESET_TTL_SECONDS,
        retryAfterSeconds: Math.ceil(RESET_EMAIL_COOLDOWN_MS / 1000),
      },
      { headers: NO_STORE },
    )
  }
}
