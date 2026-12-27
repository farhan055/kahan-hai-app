import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import { searchRegisteredUsers } from '@/lib/admin/insights'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  const search = (new URL(request.url).searchParams.get('search') ?? '').trim().slice(0, 120)
  if (search.length < 2) return NextResponse.json({ ok: true, users: [] })

  try {
    const users = await searchRegisteredUsers(search)
    return NextResponse.json({ ok: true, users })
  } catch (error) {
    console.error('[v0] Admin user search failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ ok: false, error: 'Could not search registered users. Try again.' }, { status: 500 })
  }
}
