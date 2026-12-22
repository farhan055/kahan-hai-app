type AuthErrorLike = { message?: string; status?: number; code?: string } | null | undefined
type AuthFlow = 'login' | 'signup' | 'reset'

const RATE_LIMIT = 'Too many attempts right now. Please wait a moment and try again.'
const UNEXPECTED = 'Something went wrong on our side. Please try again.'

function text(error: AuthErrorLike) {
  return (error?.message ?? '').toLowerCase()
}

export function describeAuthError(error: AuthErrorLike, flow: AuthFlow): string {
  if (!error) return UNEXPECTED

  const message = text(error)

  if (error.status === 429 || message.includes('rate limit') || message.includes('too many')) {
    return RATE_LIMIT
  }

  if (message.includes('email not confirmed')) {
    return 'Your email is not confirmed yet. Open the confirmation link we emailed you, then log in.'
  }

  if (flow === 'login' && (error.status === 400 || message.includes('invalid login credentials'))) {
    return 'Invalid email or password.'
  }

  if (flow === 'signup') {
    if (message.includes('already registered') || message.includes('already exists')) {
      return 'An account with this email already exists. Log in instead.'
    }
    if (error.code === 'weak_password' || message.includes('weak') || message.includes('password should')) {
      return 'Choose a stronger password with at least 8 characters.'
    }
    if (message.includes('signups not allowed') || message.includes('signup is disabled')) {
      return 'New sign-ups are currently disabled.'
    }
  }

  if (
    error.code === 'email_address_invalid' ||
    message.includes('invalid email') ||
    message.includes('unable to validate email') ||
    (message.includes('email address') && message.includes('invalid'))
  ) {
    return 'Enter a valid email address.'
  }

  return UNEXPECTED
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

export type PasswordRule = {
  id: 'length' | 'uppercase' | 'lowercase' | 'number'
  label: string
  met: boolean
}

export function passwordRules(password: string): PasswordRule[] {
  return [
    { id: 'length', label: '8+ characters', met: password.length >= 8 },
    { id: 'uppercase', label: 'Uppercase letter', met: /[A-Z]/.test(password) },
    { id: 'lowercase', label: 'Lowercase letter', met: /[a-z]/.test(password) },
    { id: 'number', label: 'At least one number', met: /\d/.test(password) },
  ]
}

export type PasswordStrength = {
  score: 0 | 1 | 2 | 3 | 4
  label: 'Empty' | 'Weak' | 'Fair' | 'Good' | 'Strong'
}

const STRENGTH_LABELS: PasswordStrength['label'][] = ['Empty', 'Weak', 'Fair', 'Good', 'Strong']

export function passwordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: 'Empty' }

  const met = passwordRules(password).filter((rule) => rule.met).length
  const score = Math.min(4, met) as PasswordStrength['score']
  return { score, label: STRENGTH_LABELS[score] }
}

export function passwordProblem(password: string): string | null {
  const [length, uppercase, lowercase, number] = passwordRules(password)
  if (!length.met) return 'Password must be at least 8 characters long.'
  if (!uppercase.met) return 'Password must include at least one uppercase letter.'
  if (!lowercase.met) return 'Password must include at least one lowercase letter.'
  if (!number.met) return 'Password must include at least one number.'
  return null
}
