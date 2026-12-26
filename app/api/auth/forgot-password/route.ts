import { NextResponse } from 'next/server'
import { isValidEmail } from '@/lib/auth/messages'
import {
  issuePasswordResetToken,
  RESET_EMAIL_COOLDOWN_MS,
  RESET_IP_LIMIT,
  RESET_IP_WINDOW_MS,
} from '@/lib/auth/password-reset'
import { countRecentAuthEmails } from '@/lib/auth/rate-limit'
import { getClientIp, hashClientIp } from '@/lib/auth/tokens'
import { createAdminClient } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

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

    await issuePasswordResetToken({
      admin,
      user: { id: user.id, email: user.email, firstName: user.first_name },
      requestIpHash,
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[v0] Forgot-password request failed', error)
    return NextResponse.json({ ok: true })
  }
}
