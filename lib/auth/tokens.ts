import { createHash, randomBytes } from 'node:crypto'

// 32 random bytes encoded as base64url always produce exactly 43 URL-safe characters.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

export function createSecureToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('base64url')
  return { token, tokenHash: hashToken(token) }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function isPlausibleToken(token: string): boolean {
  return TOKEN_PATTERN.test(token)
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return headers.get('x-real-ip')?.trim() || 'unknown'
}

export function hashClientIp(ip: string): string {
  const salt =
    process.env.SUPABASE_JWT_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    'kahan-hai-auth'
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex')
}
