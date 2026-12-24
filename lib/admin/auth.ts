import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

export const ADMIN_COOKIE_NAME = 'kh_admin_session'
export const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60

export type AdminIdentity = {
  id: string
  email: string
}

type AdminSessionPayload = {
  email: string
  exp: number
}

function getConfiguredEmail(): string | null {
  const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
  return email || null
}

function getConfiguredPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD ?? ''
  return password ? password : null
}

export function isAdminConfigured(): boolean {
  return Boolean(getConfiguredEmail() && getConfiguredPassword())
}

export function adminCookieOptions(maxAge?: number) {
  // Preview deployments are embedded in the v0 preview iframe, where a Lax cookie is not sent.
  const isPreview = process.env.VERCEL_ENV === 'preview'
  // No maxAge by default keeps this a browser-session cookie, so closing the browser signs the admin out.
  return {
    httpOnly: true,
    sameSite: isPreview ? ('none' as const) : ('lax' as const),
    secure: isPreview || process.env.NODE_ENV === 'production',
    path: '/',
    ...(maxAge !== undefined ? { maxAge } : {}),
  }
}

function getSigningSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim()
  if (explicit) return explicit

  const email = getConfiguredEmail()
  const password = getConfiguredPassword()
  if (!email || !password) return null

  // Derived from the configured credentials so rotating the password signs existing sessions out.
  return createHash('sha256').update(`kh-admin:${email}:${password}`).digest('hex')
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest()
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b)
}

export function verifyAdminCredentials(emailInput: string, passwordInput: string): boolean {
  const email = getConfiguredEmail()
  const password = getConfiguredPassword()
  if (!email || !password) return false

  const emailMatches = safeEqual(sha256(emailInput.trim().toLowerCase()), sha256(email))
  const passwordMatches = safeEqual(sha256(passwordInput), sha256(password))
  return emailMatches && passwordMatches
}

export function createAdminSessionToken(email: string): string | null {
  const secret = getSigningSecret()
  if (!secret) return null

  const payload = Buffer.from(
    JSON.stringify({ email: email.trim().toLowerCase(), exp: Date.now() + ADMIN_SESSION_TTL_MS } satisfies AdminSessionPayload),
  ).toString('base64url')
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function verifyAdminSessionToken(token: string | null | undefined): AdminIdentity | null {
  if (!token) return null
  const secret = getSigningSecret()
  const configuredEmail = getConfiguredEmail()
  if (!secret || !configuredEmail) return null

  const [payload, signature, ...rest] = token.split('.')
  if (!payload || !signature || rest.length > 0) return null

  const expected = createHmac('sha256', secret).update(payload).digest('base64url')
  if (!safeEqual(sha256(signature), sha256(expected))) return null

  let parsed: Partial<AdminSessionPayload>
  try {
    parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<AdminSessionPayload>
  } catch {
    return null
  }

  if (typeof parsed.email !== 'string' || typeof parsed.exp !== 'number') return null
  if (parsed.exp <= Date.now()) return null
  if (!safeEqual(sha256(parsed.email), sha256(configuredEmail))) return null

  return { id: `env-admin:${configuredEmail}`, email: configuredEmail }
}

export async function getAdminSession(): Promise<AdminIdentity | null> {
  const store = await cookies()
  return verifyAdminSessionToken(store.get(ADMIN_COOKIE_NAME)?.value)
}

export async function requireAdmin(): Promise<AdminIdentity | null> {
  return getAdminSession()
}
