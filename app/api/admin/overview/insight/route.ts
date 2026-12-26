import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import {
  listInsightEmails,
  listInsightItems,
  listInsightSupport,
  listInsightUsers,
} from '@/lib/admin/insights'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const STATUS_VALUES = ['pending', 'sent', 'failed'] as const
type EmailStatus = (typeof STATUS_VALUES)[number]

export async function GET(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  const params = new URL(request.url).searchParams
  const type = params.get('type') ?? ''

  try {
    if (type === 'users') {
      return NextResponse.json({ ok: true, type, rows: await listInsightUsers() })
    }
    if (type === 'items') {
      return NextResponse.json({ ok: true, type, rows: await listInsightItems() })
    }
    if (type === 'support') {
      return NextResponse.json({ ok: true, type, rows: await listInsightSupport() })
    }
    if (type === 'emails') {
      const rawStatus = params.get('status') ?? 'sent'
      const status = (STATUS_VALUES as readonly string[]).includes(rawStatus) ? (rawStatus as EmailStatus) : 'sent'
      return NextResponse.json({ ok: true, type, rows: await listInsightEmails(status) })
    }
    return NextResponse.json({ ok: false, error: 'Unknown insight type.' }, { status: 400 })
  } catch (error) {
    console.error('[v0] Admin insight query failed', type, error instanceof Error ? error.message : error)
    return NextResponse.json({ ok: false, error: 'Could not load these details. Try again.' }, { status: 500 })
  }
}
