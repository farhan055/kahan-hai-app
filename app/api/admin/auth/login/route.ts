import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_MS,
  adminCookieOptions,
  createAdminSessionToken,
  isAdminConfigured,
  verifyAdminCredentials,
} from '@/lib/admin/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_ATTEMPTS = 6
const WINDOW_MS = 10 * 60 * 1000

type AttemptState = { failures: number; resetAt: number }

const globalStore = globalThis as typeof globalThis & {
  __khAdminLoginAttempts?: Map<string, AttemptState>
}
const attempts = (globalStore.__khAdminLoginAttempts ??= new Map<string, AttemptState>())

function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const ip = forwarded || request.headers.get('x-real-ip')?.trim() || 'unknown'
  return createHash('sha256').update(ip).digest('hex')
}

function currentAttempt(key: string): AttemptState {
  const existing = attempts.get(key)
  if (!existing || existing.resetAt <= Date.now()) {
    const fresh: AttemptState = { failures: 0, resetAt: Date.now() + WINDOW_MS }
    attempts.set(key, fresh)
    return fresh
  }
  return existing
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Admin login is not configured yet. Add ADMIN_EMAIL and ADMIN_PASSWORD to the project environment.' },
      { status: 503 },
    )
  }

  const key = clientKey(request)
  const state = currentAttempt(key)
  if (state.failures >= MAX_ATTEMPTS) {
    const minutes = Math.max(1, Math.ceil((state.resetAt - Date.now()) / 60000))
    return NextResponse.json(
      { ok: false, error: `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.` },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  const email = typeof (body as { email?: unknown })?.email === 'string' ? (body as { email: string }).email.trim() : ''
  const password = typeof (body as { password?: unknown })?.password === 'string' ? (body as { password: string }).password : ''

  if (!email || !password) {
    return NextResponse.json({ ok: false, error: 'Enter your admin email and password.' }, { status: 400 })
  }

  if (!verifyAdminCredentials(email, password)) {
    state.failures += 1
    attempts.set(key, state)
    // Slow down brute-force guessing without blocking the response for long.
    await new Promise((resolve) => setTimeout(resolve, 350))
    const remaining = Math.max(0, MAX_ATTEMPTS - state.failures)
    return NextResponse.json(
      {
        ok: false,
        error: remaining > 0 ? 'Incorrect admin email or password.' : 'Too many failed attempts. Try again in 10 minutes.',
      },
      { status: remaining > 0 ? 401 : 429 },
    )
  }

  attempts.delete(key)
  const token = createAdminSessionToken(email)
  if (!token) {
    return NextResponse.json({ ok: false, error: 'Admin login is not configured yet.' }, { status: 503 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE_NAME, token, adminCookieOptions(Math.floor(ADMIN_SESSION_TTL_MS / 1000)))
  return response
}
