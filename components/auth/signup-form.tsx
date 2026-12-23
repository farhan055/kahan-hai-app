'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { AuthDivider, GoogleButton } from '@/components/auth/google-button'
import { PasswordRequirements } from '@/components/auth/password-requirements'
import { isValidEmail, passwordProblem } from '@/lib/auth/messages'
import { LIMITS } from '@/lib/defaults'

type FieldErrors = {
  firstName?: string
  lastName?: string
  email?: string
  password?: string
  confirmPassword?: string
  terms?: string
}

type FieldName = keyof FieldErrors

const FIELD_IDS: Record<FieldName, string> = {
  firstName: 'signup-first-name',
  lastName: 'signup-last-name',
  email: 'signup-email',
  password: 'signup-password',
  confirmPassword: 'signup-confirm-password',
  terms: 'signup-terms',
}

const FIELD_ORDER: FieldName[] = ['firstName', 'lastName', 'email', 'password', 'confirmPassword', 'terms']

const PASSWORD_REQUIREMENTS_ID = 'signup-password-requirements'

export function SignupForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  function validate(): FieldErrors {
    const next: FieldErrors = {}
    const cleanFirst = firstName.trim()
    const cleanLast = lastName.trim()

    if (!cleanFirst) next.firstName = 'First name is required.'
    else if (cleanFirst.length > LIMITS.personName) {
      next.firstName = `First name must be ${LIMITS.personName} characters or fewer.`
    }

    if (!cleanLast) next.lastName = 'Last name is required.'
    else if (cleanLast.length > LIMITS.personName) {
      next.lastName = `Last name must be ${LIMITS.personName} characters or fewer.`
    }

    if (!email.trim()) next.email = 'Email address is required.'
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address, like you@example.com.'

    if (!password) next.password = 'Password is required.'
    else {
      const problem = passwordProblem(password)
      if (problem) next.password = problem
    }

    if (!confirmPassword) next.confirmPassword = 'Please confirm your password.'
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.'

    if (!agreed) next.terms = 'You must agree to the Terms of Service and Privacy Policy to create an account.'

    return next
  }

  const liveErrors = validate()

  function shownError(name: FieldName) {
    if (name === 'terms') return submitted ? liveErrors.terms : undefined
    return submitted || touched[name] ? liveErrors[name] : undefined
  }

  function markTouched(name: FieldName) {
    setTouched((current) => (current[name] ? current : { ...current, [name]: true }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setSubmitted(true)
    setFormError(null)

    const nextErrors = validate()
    const firstInvalid = FIELD_ORDER.find((name) => nextErrors[name])
    if (firstInvalid) {
      const target = document.getElementById(FIELD_IDS[firstInvalid])
      window.requestAnimationFrame(() => target?.focus())
      return
    }

    setPending(true)
    try {
      const response = await fetch('/api/auth/sign-up', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      })

      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; message?: string; emailSent?: boolean }
        | null

      if (!response.ok || !payload?.ok) {
        if (response.status === 409 || payload?.error === 'email_exists') {
          setFormError('An account with this email already exists. Log in instead.')
        } else if (response.status === 429 || payload?.error === 'rate_limited') {
          setFormError('Too many attempts right now. Please wait a moment and try again.')
        } else if (payload?.error === 'weak_password' && payload.message) {
          setFormError(payload.message)
        } else if (payload?.error === 'invalid_email') {
          setFormError('Enter a valid email address, like you@example.com.')
        } else {
          setFormError('Something went wrong while creating your account. Please try again.')
        }
        setPending(false)
        return
      }

      const query = new URLSearchParams({ email: email.trim().toLowerCase() })
      if (payload.emailSent === false) query.set('sent', '0')
      router.replace(`/auth/sign-up-success?${query.toString()}`)
    } catch {
      setFormError('Something went wrong while creating your account. Please try again.')
      setPending(false)
    }
  }

  const passwordError = shownError('password')
  const passwordDescribedBy = [passwordError ? 'signup-password-error' : null, PASSWORD_REQUIREMENTS_ID]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="flex flex-col gap-5">
      {googleEnabled ? (
        <>
          <GoogleButton context="signup" />
          <AuthDivider />
        </>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

        <p className="text-xs leading-relaxed text-muted-foreground">
          Fields marked with <span className="font-bold text-destructive">*</span> are required.
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            id="signup-first-name"
            label="First name"
            required
            error={shownError('firstName')}
          >
            <Input
              id="signup-first-name"
              autoComplete="given-name"
              placeholder="Ali"
              value={firstName}
              required
              onChange={(event) => {
                setFirstName(event.target.value)
                setFormError(null)
              }}
              onBlur={() => markTouched('firstName')}
              aria-invalid={Boolean(shownError('firstName'))}
              aria-describedby={shownError('firstName') ? 'signup-first-name-error' : undefined}
            />
          </Field>
          <Field id="signup-last-name" label="Last name" required error={shownError('lastName')}>
            <Input
              id="signup-last-name"
              autoComplete="family-name"
              placeholder="Raza"
              value={lastName}
              required
              onChange={(event) => {
                setLastName(event.target.value)
                setFormError(null)
              }}
              onBlur={() => markTouched('lastName')}
              aria-invalid={Boolean(shownError('lastName'))}
              aria-describedby={shownError('lastName') ? 'signup-last-name-error' : undefined}
            />
          </Field>
        </div>

        <Field id="signup-email" label="Email address" required error={shownError('email')}>
          <Input
            id="signup-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            required
            onChange={(event) => {
              setEmail(event.target.value)
              setFormError(null)
            }}
            onBlur={() => markTouched('email')}
            aria-invalid={Boolean(shownError('email'))}
            aria-describedby={shownError('email') ? 'signup-email-error' : undefined}
          />
        </Field>

        <Field
          id="signup-password"
          label="Password"
          required
          error={passwordError}
          hint={passwordError ? undefined : 'Use a strong password you do not use on other sites.'}
        >
          <PasswordInput
            id="signup-password"
            autoComplete="new-password"
            placeholder="Create a password"
            value={password}
            required
            onChange={(event) => {
              setPassword(event.target.value)
              setFormError(null)
            }}
            onBlur={() => markTouched('password')}
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordDescribedBy}
          />
        </Field>

        <PasswordRequirements password={password} id={PASSWORD_REQUIREMENTS_ID} />

        <Field id="signup-confirm-password" label="Confirm password" required error={shownError('confirmPassword')}>
          <PasswordInput
            id="signup-confirm-password"
            autoComplete="new-password"
            placeholder="Type it again"
            value={confirmPassword}
            required
            onChange={(event) => {
              setConfirmPassword(event.target.value)
              setFormError(null)
            }}
            onBlur={() => markTouched('confirmPassword')}
            aria-invalid={Boolean(shownError('confirmPassword'))}
            aria-describedby={shownError('confirmPassword') ? 'signup-confirm-password-error' : undefined}
          />
        </Field>

        <div className="rounded-2xl border border-border bg-muted/60 p-3.5">
          <div className="flex items-start gap-3">
            <input
              id="signup-terms"
              type="checkbox"
              checked={agreed}
              required
              aria-label="I agree to the Terms of Service and Privacy Policy"
              onChange={(event) => {
                setAgreed(event.target.checked)
                setFormError(null)
              }}
              aria-invalid={Boolean(shownError('terms'))}
              aria-describedby={shownError('terms') ? 'signup-terms-error' : undefined}
              className="mt-0.5 size-[18px] shrink-0 cursor-pointer rounded border-input accent-primary outline-none focus-visible:ring-4 focus-visible:ring-primary/20 aria-invalid:ring-2 aria-invalid:ring-destructive/30"
            />
            <p className="text-sm leading-relaxed text-foreground/90">
              <label htmlFor="signup-terms" className="cursor-pointer">
                I agree to the{' '}
              </label>
              <Link
                href="/terms-of-service"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-primary underline-offset-2 hover:underline"
              >
                Terms of Service
                <span className="sr-only"> (opens in a new tab)</span>
              </Link>
              <label htmlFor="signup-terms" className="cursor-pointer">
                {' '}
                and{' '}
              </label>
              <Link
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-primary underline-offset-2 hover:underline"
              >
                Privacy Policy
                <span className="sr-only"> (opens in a new tab)</span>
              </Link>
              <span aria-hidden>.</span>
            </p>
          </div>
          {shownError('terms') ? (
            <p
              id="signup-terms-error"
              className="mt-2 flex items-start gap-1.5 text-[13px] leading-snug text-destructive"
            >
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {shownError('terms')}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="mt-1 h-12 w-full rounded-2xl text-[15px] font-bold"
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Creating account…
            </>
          ) : (
            'Create account'
          )}
        </Button>
      </form>
    </div>
  )
}
