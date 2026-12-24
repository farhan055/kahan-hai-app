import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

export const USER_SESSION_COOKIE = 'kh_session'
export const USER_SESSION_TTL_MS = 1000 * 60 * 60

type UserSessionPayload = {
  sub: string
  exp: number
}

function getSigningSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim()
  if (explicit) return createHash('sha256').update(`kh-user-session:${explicit}`).digest('hex')

  const supabaseSecret = process.env.SUPABASE_JWT_SECRET?.trim()
  if (supabaseSecret) return createHash('sha256').update(`kh-user-session:${supabaseSecret}`).digest('hex')

  // Derived from the admin credentials so rotating the password also invalidates signed sessions.
  const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD ?? ''
  if (email && password) {
    return createHash('sha256').update(`kh-user-session:${email}:${password}`).digest('hex')
  }
  return null
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b)
}

function safeEqualText(a: string, b: string): boolean {
  return safeEqual(Buffer.from(a), Buffer.from(b))
}

export function userSessionCookieOptions(maxAge?: number) {
  // Preview deployments are embedded in the v0 preview iframe, where a Lax cookie is not sent.
  const isPreview = process.env.VERCEL_ENV === 'preview'
  // No maxAge by default keeps this a browser-session cookie, so closing the browser ends the login.
  return {
    httpOnly: true,
    sameSite: isPreview ? ('none' as const) : ('lax' as const),
    secure: isPreview || process.env.NODE_ENV === 'production',
    path: '/',
    ...(maxAge !== undefined ? { maxAge } : {}),
  }
}

export function createUserSessionToken(userId: string, now = Date.now()): string | null {
  const secret = getSigningSecret()
  if (!secret || !userId) return null

  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: now + USER_SESSION_TTL_MS } satisfies UserSessionPayload),
  ).toString('base64url')
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function verifyUserSessionToken(token: string | null | undefined, userId: string, now = Date.now()): boolean {
  if (!token || !userId) return false
  const secret = getSigningSecret()
  if (!secret) return false

  const [payload, signature, ...rest] = token.split('.')
  if (!payload || !signature || rest.length > 0) return false

  const expected = createHmac('sha256', secret).update(payload).digest('base64url')
  if (!safeEqualText(signature, expected)) return false

  let parsed: Partial<UserSessionPayload>
  try {
    parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<UserSessionPayload>
  } catch {
    return false
  }

  if (typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') return false
  if (parsed.exp <= now) return false
  return parsed.sub === userId
}
