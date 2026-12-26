import { NextResponse } from 'next/server'
import {
  issuePasswordResetToken,
  RESET_EMAIL_COOLDOWN_MS,
  RESET_IP_LIMIT,
  RESET_IP_WINDOW_MS,
  RESET_TTL_SECONDS,
} from '@/lib/auth/password-reset'
import { countRecentAuthEmails, latestRecentAuthEmailAt } from '@/lib/auth/rate-limit'
import { getClientIp, hashClientIp } from '@/lib/auth/tokens'
import { resolveUserFirstName } from '@/lib/auth/user-name'
import { createAdminClient } from '@/lib/email/send'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Sends a password reset verification token to the signed-in user's own inbox.
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    const email = user?.email?.trim().toLowerCase()
    if (!user || !email) {
      return NextResponse.json({ ok: false, error: 'unauthenticated' }, { status: 401 })
    }

    const requestIpHash = hashClientIp(getClientIp(request.headers))

    const recentFromIp = await countRecentAuthEmails({
      kind: 'password_reset',
      sinceIso: new Date(Date.now() - RESET_IP_WINDOW_MS).toISOString(),
      requestIpHash,
    })
    if (recentFromIp >= RESET_IP_LIMIT) {
      return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
    }

    const recentForInbox = await countRecentAuthEmails({
      kind: 'password_reset',
      sinceIso: new Date(Date.now() - RESET_EMAIL_COOLDOWN_MS).toISOString(),
      toEmail: email,
    })
    if (recentForInbox > 0) {
      const lastSentAt = await latestRecentAuthEmailAt({
        kind: 'password_reset',
        sinceIso: new Date(Date.now() - RESET_EMAIL_COOLDOWN_MS).toISOString(),
        toEmail: email,
      })
      const elapsed = lastSentAt ? Date.now() - new Date(lastSentAt).getTime() : RESET_EMAIL_COOLDOWN_MS
      const retryAfterSeconds = Math.max(1, Math.ceil((RESET_EMAIL_COOLDOWN_MS - elapsed) / 1000))
      return NextResponse.json({ ok: true, email, throttled: true, expiresInSeconds: RESET_TTL_SECONDS, retryAfterSeconds })
    }

    const admin = createAdminClient()
    const metadata = (user.user_metadata ?? {}) as { first_name?: unknown }
    const firstName = await resolveUserFirstName(admin, user.id, metadata.first_name)

    const result = await issuePasswordResetToken({
      admin,
      user: { id: user.id, email, firstName },
      requestIpHash,
    })

    if (!result.ok) {
      return NextResponse.json({ ok: false, error: 'send_failed' }, { status: 502 })
    }

    return NextResponse.json({
      ok: true,
      email,
      expiresInSeconds: RESET_TTL_SECONDS,
      retryAfterSeconds: Math.ceil(RESET_EMAIL_COOLDOWN_MS / 1000),
    })
  } catch (error) {
    console.error('[v0] Account password-reset request failed', error)
    return NextResponse.json({ ok: false, error: 'unexpected' }, { status: 500 })
  }
}
