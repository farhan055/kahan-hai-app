import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import { resolveAdminFirstName } from '@/lib/admin/insights'
import { publishDraftSchema } from '@/lib/email/draft-schema'
import { sendNotificationDraftTest } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Sends the current update draft to the signed-in administrator only. Nothing is queued for users.
export async function POST(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  const parsed = publishDraftSchema.safeParse(body)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return NextResponse.json({ ok: false, error: issue?.message ?? 'Please check the form and try again.' }, { status: 400 })
  }

  const data = parsed.data
  const firstName = await resolveAdminFirstName(admin.email)
  const result = await sendNotificationDraftTest({
    recipient: admin.email,
    requestedBy: admin.email,
    firstName,
    draft: {
      documentType: data.documentType,
      sender: data.sender,
      version: data.version,
      title: data.title,
      summary: data.summary,
      changes: data.changes.filter(Boolean),
      changeLevel: data.changeLevel,
      effectiveDate: data.effectiveDate,
      body: data.body,
      ctaLabel: data.ctaLabel,
      ctaUrl: data.ctaUrl,
    },
  })

  return NextResponse.json({ ...result, recipient: admin.email }, { status: result.ok ? 200 : 502 })
}
