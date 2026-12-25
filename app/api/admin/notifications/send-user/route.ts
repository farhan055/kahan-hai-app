import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import { publishDraftSchema } from '@/lib/email/draft-schema'
import { sendNotificationToRegisteredUser } from '@/lib/email/send'
import { isValidEmail } from '@/lib/auth/messages'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  const values = body as { recipientEmail?: unknown; draft?: unknown }
  const recipientEmail = typeof values.recipientEmail === 'string' ? values.recipientEmail.trim().toLowerCase() : ''
  if (recipientEmail.length > 254 || !isValidEmail(recipientEmail)) {
    return NextResponse.json({ ok: false, error: 'Enter a valid recipient email.' }, { status: 400 })
  }

  const parsed = publishDraftSchema.safeParse(values.draft)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the update draft.' },
      { status: 400 },
    )
  }

  try {
    const result = await sendNotificationToRegisteredUser({
      recipientEmail,
      requestedBy: admin.email,
      draft: { ...parsed.data, changes: parsed.data.changes.filter(Boolean) },
    })
    return NextResponse.json(result, { status: result.ok ? 200 : 422 })
  } catch (error) {
    console.error('[v0] Targeted notification failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ ok: false, error: 'The update could not be sent. Try again.' }, { status: 500 })
  }
}
