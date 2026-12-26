import { NextResponse } from 'next/server'
import { firstNameFromMetadata } from '@/lib/auth/user-name'
import { createAdminClient, resolveRecipientFirstName, sendWelcomeOnce } from '@/lib/email/send'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user || !user.email) {
      return NextResponse.json({ ok: false, status: 'unauthenticated' }, { status: 401 })
    }

    let firstName = firstNameFromMetadata(user.user_metadata)
    try {
      firstName = await resolveRecipientFirstName(createAdminClient(), user.id, user.user_metadata)
    } catch {
      // Keep the sign-up metadata name when the profile lookup is unavailable.
    }

    const result = await sendWelcomeOnce({ userId: user.id, email: user.email, firstName })

    return NextResponse.json({
      ok: result.status === 'sent' || result.status === 'already_sent' || result.status === 'in_progress',
      status: result.status,
      error: result.error,
    })
  } catch (error) {
    console.error('[v0] Welcome email route failed', error)
    return NextResponse.json({ ok: false, status: 'error' }, { status: 500 })
  }
}
