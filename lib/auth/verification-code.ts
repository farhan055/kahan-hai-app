import { createHash, randomInt } from 'node:crypto'
import {
  formatVerificationCode,
  normalizeVerificationCode,
  VERIFICATION_CODE_ALPHABET,
  VERIFICATION_CODE_LENGTH,
} from './verification-code-format'

export { formatVerificationCode, isPlausibleVerificationCode, normalizeVerificationCode } from './verification-code-format'

const CODE_HASH_PREFIX = 'kh-verify:'

export function hashVerificationCode(input: string): string {
  return createHash('sha256').update(`${CODE_HASH_PREFIX}${normalizeVerificationCode(input)}`).digest('hex')
}

export function createVerificationCode(): { code: string; tokenHash: string } {
  let raw = ''
  for (let index = 0; index < VERIFICATION_CODE_LENGTH; index += 1) {
    raw += VERIFICATION_CODE_ALPHABET[randomInt(VERIFICATION_CODE_ALPHABET.length)]
  }
  return { code: formatVerificationCode(raw), tokenHash: hashVerificationCode(raw) }
}
