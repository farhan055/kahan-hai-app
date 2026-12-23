import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import { getEmailConfig } from '@/lib/email/config'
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
  const rendered = renderEmail(kind, buildPreviewData(kind), { ...getEmailConfig(), appUrl: origin })

  return new Response(rendered.html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
