import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin/auth'
import { getEmailConfig } from '@/lib/email/config'
import {
  buildNotificationDraftPreviewData,
  emailKindForDocument,
  type NotificationDraftPreview,
} from '@/lib/email/draft-preview'
import { buildPreviewData, renderEmail } from '@/lib/email/templates'
import type { EmailKind } from '@/lib/email/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const PREVIEWABLE_KINDS: EmailKind[] = [
  'welcome',
  'privacy_update',
  'terms_update',
  'announcement',
  'support_notification',
  'support_acknowledgement',
  'password_reset',
  'email_verification',
  'test',
]

const previewDraftSchema = z.object({
  documentType: z.enum(['privacy_policy', 'terms_of_service', 'announcement']),
  sender: z.enum(['noreply', 'support', 'team']).optional(),
  version: z.string().max(60).optional(),
  title: z.string().max(300).optional(),
  summary: z.string().max(4000).optional(),
  changes: z.array(z.string().max(600)).max(30).optional(),
  changeLevel: z.enum(['routine', 'material']).optional(),
  effectiveDate: z.string().max(20).optional(),
  body: z.string().max(8000).optional(),
  ctaLabel: z.string().max(100).optional(),
  ctaUrl: z.string().max(1000).optional(),
})

const previewRequestSchema = z.object({
  kind: z.enum([
    'welcome',
    'privacy_update',
    'terms_update',
    'announcement',
    'support_notification',
    'support_acknowledgement',
    'password_reset',
    'email_verification',
    'test',
  ]),
  draft: previewDraftSchema.optional(),
})

function htmlResponse(html: string) {
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}

function renderPreview(kind: EmailKind, origin: string, draft?: NotificationDraftPreview) {
  let data = buildPreviewData(kind)
  if (draft && kind === emailKindForDocument(draft.documentType)) {
    data = buildNotificationDraftPreviewData(data, draft)
  }
  return renderEmail(kind, data, { ...getEmailConfig(), appUrl: origin }).html
}

// Kind-only preview of sample data, kept for direct links to a template.
export async function GET(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const requested = searchParams.get('kind') ?? ''
  const kind = PREVIEWABLE_KINDS.find((entry) => entry === requested)

  if (!kind) {
    return NextResponse.json({ ok: false, error: 'Unknown email template.' }, { status: 400 })
  }

  // Point links and the logo at the current origin so the preview renders from the same deployment.
  const origin = new URL(request.url).origin
  return htmlResponse(renderPreview(kind, origin))
}

// Live preview: renders the current form draft with the real template.
export async function POST(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  const parsed = previewRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Unknown email template.' }, { status: 400 })
  }

  const origin = new URL(request.url).origin
  return htmlResponse(renderPreview(parsed.data.kind, origin, parsed.data.draft))
}
