import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin/auth'
import { retryEmailLog } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const bodySchema = z.object({ id: z.string().uuid() })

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
    return NextResponse.json({ ok: false, error: 'Invalid email log entry.' }, { status: 400 })
  }

  const result = await retryEmailLog(parsed.data.id)
  const ok = result.status === 'sent' || result.status === 'already_sent'

  return NextResponse.json(
    { ok, ...result },
    { status: result.status === 'not_found' ? 404 : ok ? 200 : 502 },
  )
}
