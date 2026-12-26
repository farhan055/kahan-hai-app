export const VERIFICATION_CODE_LENGTH = 6
export const VERIFICATION_CODE_DIGITS = '0123456789'

// Earlier reset emails used 8-character alphanumeric tokens. They are only accepted
// until they expire so in-flight emails keep working after the switch to 6-digit codes.
export const LEGACY_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const LEGACY_CODE_LENGTH = 8

export function normalizeVerificationCode(input: string): string {
  return input.replace(/\D/g, '')
}

export function formatVerificationCode(input: string): string {
  return normalizeVerificationCode(input)
}

export function formatVerificationCodeForDisplay(input: string): string {
  const digits = normalizeVerificationCode(input)
  if (digits.length !== VERIFICATION_CODE_LENGTH) return digits
  return `${digits.slice(0, 3)} ${digits.slice(3)}`
}

export function isPlausibleVerificationCode(input: string): boolean {
  const compact = input.replace(/[\s-]/g, '')
  return new RegExp(`^[0-9]{${VERIFICATION_CODE_LENGTH}}$`).test(compact)
}

export function normalizeLegacyVerificationCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function isLegacyVerificationCode(input: string): boolean {
  const normalized = normalizeLegacyVerificationCode(input)
  if (normalized.length !== LEGACY_CODE_LENGTH) return false
  for (const character of normalized) {
    if (!LEGACY_CODE_ALPHABET.includes(character)) return false
  }
  return true
}
