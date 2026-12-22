import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin/auth'
import { isTransportConfigured } from '@/lib/email/config'
import { sendTestEmail } from '@/lib/email/send'
import { describeTransportMissing } from '@/lib/email/transport'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const bodySchema = z.object({ transport: z.enum(['noreply', 'support']) })

export async function POST(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Choose the no-reply or support account.' }, { status: 400 })
  }

  const { transport } = parsed.data
  if (!isTransportConfigured(transport)) {
    return NextResponse.json({ ok: false, error: describeTransportMissing(transport) }, { status: 400 })
  }

  const result = await sendTestEmail({ transport, recipient: admin.email, requestedBy: admin.email })

  return NextResponse.json(
    { ...result, recipient: admin.email },
    { status: result.ok ? 200 : 502 },
  )
}
