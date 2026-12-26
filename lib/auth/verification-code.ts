import { createHash, randomInt } from 'node:crypto'
import {
  normalizeLegacyVerificationCode,
  VERIFICATION_CODE_DIGITS,
  VERIFICATION_CODE_LENGTH,
} from './verification-code-format'

export {
  formatVerificationCode,
  formatVerificationCodeForDisplay,
  isLegacyVerificationCode,
  isPlausibleVerificationCode,
  normalizeVerificationCode,
} from './verification-code-format'

const CODE_HASH_PREFIX = 'kh-verify:'

function hashSecret(): string {
  return process.env.SUPABASE_JWT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'kahan-hai-auth'
}

function digest(value: string): string {
  return createHash('sha256').update(`${CODE_HASH_PREFIX}${hashSecret()}:${value}`).digest('hex')
}

/** Hashes a 6-digit reset code before it is stored; the plain code only ever lives in the email. */
export function hashVerificationCode(input: string): string {
  return digest(input.replace(/\D/g, ''))
}

/** Hashes an 8-character legacy token until in-flight emails expire. */
export function hashLegacyVerificationCode(input: string): string {
  return digest(normalizeLegacyVerificationCode(input))
}

export function createVerificationCode(): { code: string; tokenHash: string } {
  let raw = ''
  for (let index = 0; index < VERIFICATION_CODE_LENGTH; index += 1) {
    raw += VERIFICATION_CODE_DIGITS[randomInt(VERIFICATION_CODE_DIGITS.length)]
  }
  return { code: raw, tokenHash: hashVerificationCode(raw) }
}
