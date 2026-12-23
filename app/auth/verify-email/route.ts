import { NextResponse, type NextRequest } from 'next/server'
import { hashToken, isPlausibleToken } from '@/lib/auth/tokens'
import { createAdminClient } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const token = searchParams.get('token') ?? ''
  const failureUrl = new URL('/auth/error?reason=verification', origin)

  if (!isPlausibleToken(token)) return NextResponse.redirect(failureUrl)

  try {
    const admin = createAdminClient()
    const nowIso = new Date().toISOString()

    const { data, error: claimError } = await admin
      .from('email_verification_tokens')
      .update({ used_at: nowIso })
      .eq('token_hash', hashToken(token))
      .is('used_at', null)
      .gt('expires_at', nowIso)
      .select('id, user_id')
      .maybeSingle()

    if (claimError) {
      console.error('[v0] Verification token claim failed', claimError.message)
      return NextResponse.redirect(failureUrl)
    }

    const claimed = data as { id: string; user_id: string } | null
    if (!claimed) return NextResponse.redirect(failureUrl)

    const { error: confirmError } = await admin.auth.admin.updateUserById(claimed.user_id, { email_confirm: true })
    if (confirmError) {
      await admin.from('email_verification_tokens').update({ used_at: null }).eq('id', claimed.id)
      console.error('[v0] Email confirmation failed', confirmError.message)
      return NextResponse.redirect(failureUrl)
    }

    await admin.from('email_verification_tokens').update({ used_at: nowIso }).eq('user_id', claimed.user_id).is('used_at', null)

    return NextResponse.redirect(new URL('/auth/login?verified=success', origin))
  } catch (error) {
    console.error('[v0] Verify-email route failed', error)
    return NextResponse.redirect(failureUrl)
  }
}
