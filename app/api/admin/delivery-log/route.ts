import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import {
  deleteDeliveryLogsByIds,
  deleteDeliveryLogsMatching,
  listDeliveryLogs,
  parseDeleteDeliveryLogsBody,
  parseDeliveryLogQuery,
} from '@/lib/admin/delivery-log'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  const parsed = parseDeliveryLogQuery(new URL(request.url).searchParams)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 })

  try {
    const result = await listDeliveryLogs(parsed.data)
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    console.error('[v0] Delivery log query failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ ok: false, error: 'Could not load the delivery log. Try again.' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  const parsed = parseDeleteDeliveryLogsBody(body)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 })

  try {
    const deleted =
      parsed.data.mode === 'ids'
        ? await deleteDeliveryLogsByIds(parsed.data.ids)
        : await deleteDeliveryLogsMatching(parsed.data.filters)

    return NextResponse.json({ ok: true, deleted })
  } catch (error) {
    console.error('[v0] Delivery log deletion failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ ok: false, error: 'Could not delete the delivery log records. Try again.' }, { status: 500 })
  }
}
