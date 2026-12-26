// 32 unambiguous characters (no 0/O/1/I/L) keep emailed codes easy to read and type.
export const VERIFICATION_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const VERIFICATION_CODE_LENGTH = 8

export function normalizeVerificationCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function formatVerificationCode(input: string): string {
  const normalized = normalizeVerificationCode(input)
  if (normalized.length <= 4) return normalized
  return `${normalized.slice(0, 4)}-${normalized.slice(4, VERIFICATION_CODE_LENGTH)}`
}

export function isPlausibleVerificationCode(input: string): boolean {
  const normalized = normalizeVerificationCode(input)
  if (normalized.length !== VERIFICATION_CODE_LENGTH) return false
  for (const character of normalized) {
    if (!VERIFICATION_CODE_ALPHABET.includes(character)) return false
  }
  return true
}
