import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import { getLogDetail } from '@/lib/admin/insights'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  const { id } = await params

  try {
    const detail = await getLogDetail(id)
    if (!detail) return NextResponse.json({ ok: false, error: 'Delivery log record not found.' }, { status: 404 })
    return NextResponse.json({ ok: true, detail })
  } catch (error) {
    console.error('[v0] Delivery log detail failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ ok: false, error: 'Could not load this delivery log record.' }, { status: 500 })
  }
}
