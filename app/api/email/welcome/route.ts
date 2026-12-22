import { NextResponse } from 'next/server'
import { sendWelcomeOnce } from '@/lib/email/send'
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

    const metadata = (user.user_metadata ?? {}) as { first_name?: unknown }
    const firstName = typeof metadata.first_name === 'string' ? metadata.first_name : ''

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
