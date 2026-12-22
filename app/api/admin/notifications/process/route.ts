import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin/auth'
import { processEmailQueue } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const bodySchema = z.object({ limit: z.number().int().min(1).max(25).optional().default(10) })

export async function POST(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  let limit = 10
  try {
    const body = await request.json()
    const parsed = bodySchema.safeParse(body)
    if (parsed.success) limit = parsed.data.limit
  } catch {
    // Empty body uses the default limit.
  }

  const result = await processEmailQueue(limit)
  return NextResponse.json(result, { status: result.ok ? 200 : 500 })
}
