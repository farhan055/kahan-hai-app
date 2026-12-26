import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import { publishDraftSchema } from '@/lib/email/draft-schema'
import { publishNotification } from '@/lib/email/send'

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

  const parsed = publishDraftSchema.safeParse(body)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return NextResponse.json({ ok: false, error: issue?.message ?? 'Please check the form and try again.' }, { status: 400 })
  }

  const data = parsed.data
  const isAnnouncement = data.documentType === 'announcement'

  const result = await publishNotification({
    documentType: data.documentType,
    sender: data.sender,
    version: data.version,
    title: data.title,
    summary: data.summary,
    changes: data.changes.filter(Boolean),
    changeLevel: data.changeLevel,
    effectiveDate: data.effectiveDate,
    body: isAnnouncement ? data.body : undefined,
    ctaLabel: data.ctaLabel || undefined,
    ctaUrl: data.ctaUrl || undefined,
    publishedBy: null,
    recipientUserId: data.audience === 'single' ? data.recipientUserId : null,
  })

  if (!result.ok) {
    const conflict =
      result.error.toLowerCase().includes('already published') ||
      result.error.toLowerCase().includes('already received')
    return NextResponse.json({ ok: false, error: result.error }, { status: conflict ? 409 : 500 })
  }

  return NextResponse.json(result)
}
