import { NextResponse, type NextRequest } from 'next/server'
import { findResetSession, maskEmail, RESET_SESSION_COOKIE } from '@/lib/auth/reset-session'
import { createAdminClient } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

// Lets the reset page restore the password step after a refresh. The HttpOnly ticket
// stays the source of truth, so a URL alone can never unlock the password fields.
export async function GET(request: NextRequest) {
  const ticket = request.cookies.get(RESET_SESSION_COOKIE)?.value
  if (!ticket) return NextResponse.json({ ok: true, verified: false }, { headers: NO_STORE })

  try {
    const session = await findResetSession(createAdminClient(), ticket)
    if (!session) {
      const response = NextResponse.json({ ok: true, verified: false }, { headers: NO_STORE })
      response.cookies.delete(RESET_SESSION_COOKIE)
      return response
    }
    return NextResponse.json(
      { ok: true, verified: true, expiresAt: session.expiresAt, emailHint: maskEmail(session.email) },
      { headers: NO_STORE },
    )
  } catch (error) {
    console.error('[v0] Reset session check failed', error)
    return NextResponse.json({ ok: true, verified: false }, { headers: NO_STORE })
  }
}
