import { NextResponse } from 'next/server'
import { passwordProblem } from '@/lib/auth/messages'
import { hashToken, isPlausibleToken } from '@/lib/auth/tokens'
import { hashVerificationCode, isPlausibleVerificationCode } from '@/lib/auth/verification-code'
import { createAdminClient } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function invalidToken() {
  return NextResponse.json({ ok: false, error: 'invalid_token' }, { status: 400 })
}

export async function POST(request: Request) {
  let token = ''
  let password = ''
  try {
    const body = (await request.json()) as { token?: unknown; password?: unknown }
    if (typeof body.token === 'string') token = body.token
    if (typeof body.password === 'string') password = body.password
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_request' }, { status: 400 })
  }

  // Emailed emails carry a short verification token; older links used a 43-character URL token.
  const tokenIsCode = isPlausibleVerificationCode(token)
  if (!tokenIsCode && !isPlausibleToken(token)) return invalidToken()

  if (password.length > 72) {
    return NextResponse.json(
      { ok: false, error: 'weak_password', message: 'Password must be 72 characters or fewer.' },
      { status: 400 },
    )
  }

  const problem = passwordProblem(password)
  if (problem) {
    return NextResponse.json({ ok: false, error: 'weak_password', message: problem }, { status: 400 })
  }

  const nowIso = new Date().toISOString()
  const admin = createAdminClient()
  const tokenHash = tokenIsCode ? hashVerificationCode(token) : hashToken(token)

  try {
    // Claiming the row atomically makes each reset token single-use even under concurrent requests.
    const { data, error: claimError } = await admin
      .from('password_reset_tokens')
      .update({ used_at: nowIso })
      .eq('token_hash', tokenHash)
      .is('used_at', null)
      .gt('expires_at', nowIso)
      .select('id, user_id')
      .maybeSingle()

    if (claimError) {
      console.error('[v0] Password reset token claim failed', claimError.message)
      return NextResponse.json({ ok: false, error: 'unexpected' }, { status: 500 })
    }

    const claimed = data as { id: string; user_id: string } | null
    if (!claimed) return invalidToken()

    // Owning the reset token proves control of the inbox, so an unconfirmed account is confirmed too.
    const { error: updateError } = await admin.auth.admin.updateUserById(claimed.user_id, {
      password,
      email_confirm: true,
    })

    if (updateError) {
      await admin.from('password_reset_tokens').update({ used_at: null }).eq('id', claimed.id)
      console.error('[v0] Password update failed', updateError.message)
      return NextResponse.json({ ok: false, error: 'unexpected' }, { status: 500 })
    }

    await admin.from('password_reset_tokens').update({ used_at: nowIso }).eq('user_id', claimed.user_id).is('used_at', null)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[v0] Reset-password request failed', error)
    return NextResponse.json({ ok: false, error: 'unexpected' }, { status: 500 })
  }
}
