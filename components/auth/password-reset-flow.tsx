'use client'

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Clock3, Loader2, MailCheck, ShieldCheck } from 'lucide-react'
import { OtpInput } from '@/components/auth/otp-input'
import { PasswordRequirements } from '@/components/auth/password-requirements'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { isValidEmail, passwordProblem } from '@/lib/auth/messages'
import {
  RESET_EMAIL_COOLDOWN_SECONDS,
  RESET_SESSION_TTL_SECONDS,
  RESET_TTL_SECONDS,
} from '@/lib/auth/reset-constants'
import { isPlausibleVerificationCode } from '@/lib/auth/verification-code-format'
import { cn } from '@/lib/utils'

type Step = 'email' | 'code' | 'password' | 'success'

const CODE_LENGTH = 6
const PASSWORD_REQUIREMENTS_ID = 'reset-password-requirements'

type CodeWindow = { expiresAt: number; resendAt: number }

function windowKey(email: string) {
  return `kh-reset-code:${email.trim().toLowerCase()}`
}

function rememberCodeWindow(email: string, codeWindow: CodeWindow) {
  try {
    window.sessionStorage.setItem(windowKey(email), JSON.stringify(codeWindow))
  } catch {
    // Private browsing may block sessionStorage; the countdown simply starts from now.
  }
}

function readCodeWindow(email: string): CodeWindow | null {
  try {
    const raw = window.sessionStorage.getItem(windowKey(email))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CodeWindow>
    if (typeof parsed.expiresAt !== 'number' || typeof parsed.resendAt !== 'number') return null
    return { expiresAt: parsed.expiresAt, resendAt: parsed.resendAt }
  } catch {
    return null
  }
}

function forgetCodeWindow(email: string) {
  try {
    window.sessionStorage.removeItem(windowKey(email))
  } catch {
    // Ignore storage errors.
  }
}

function formatCountdown(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds)
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

function initialExpiry(email: string | undefined) {
  const stored = email ? readCodeWindow(email) : null
  return {
    expiresAt: stored?.expiresAt ?? Date.now() + RESET_TTL_SECONDS * 1000,
    resendAt: stored?.resendAt ?? Date.now() + RESET_EMAIL_COOLDOWN_SECONDS * 1000,
  }
}

type FlowProps = {
  initialEmail?: string
  startAtCode?: boolean
}

type ResetErrors = { password?: string; confirmPassword?: string }

export function PasswordResetFlow({ initialEmail, startAtCode = false }: FlowProps) {
  const normalizedInitialEmail = initialEmail?.trim() ?? ''
  const startsAtCode = startAtCode && Boolean(normalizedInitialEmail)

  const [step, setStep] = useState<Step>(startsAtCode ? 'code' : 'email')
  const [restoring, setRestoring] = useState(true)
  const [now, setNow] = useState(() => Date.now())

  const [email, setEmail] = useState(normalizedInitialEmail)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const [initialWindow] = useState(() => (startsAtCode ? initialExpiry(normalizedInitialEmail) : null))
  const [expiresAt, setExpiresAt] = useState<number | null>(initialWindow?.expiresAt ?? null)
  const [resendAt, setResendAt] = useState<number | null>(initialWindow?.resendAt ?? null)

  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState<string | null>(null)
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null)
  const [verifying, setVerifying] = useState(false)

  const [emailHint, setEmailHint] = useState<string | null>(null)
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<ResetErrors>({})
  const [updating, setUpdating] = useState(false)

  const verifyingRef = useRef(false)

  // A refresh on the password step is safe: the HttpOnly reset cookie decides whether the
  // password fields may be shown, never the URL.
  useEffect(() => {
    let cancelled = false

    async function restore() {
      try {
        const response = await fetch('/api/auth/reset-session', { cache: 'no-store' })
        const payload = (await response.json().catch(() => null)) as
          | { verified?: boolean; expiresAt?: string; emailHint?: string }
          | null
        if (cancelled || !payload?.verified) return

        const nextExpiry = payload.expiresAt ? new Date(payload.expiresAt).getTime() : Date.now() + RESET_SESSION_TTL_SECONDS * 1000
        if (Number.isFinite(nextExpiry) && nextExpiry > Date.now()) {
          setSessionExpiresAt(nextExpiry)
          setEmailHint(payload.emailHint || null)
          setStep('password')
        }
      } catch {
        // No verified session: keep the current step.
      } finally {
        if (!cancelled) {
          setNow(Date.now())
          setRestoring(false)
        }
      }
    }

    void restore()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (step !== 'code' && step !== 'password') return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [step])

  const codeSecondsLeft = expiresAt === null ? 0 : Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const resendSecondsLeft = resendAt === null ? 0 : Math.max(0, Math.ceil((resendAt - now) / 1000))
  const codeExpired = step === 'code' && expiresAt !== null && codeSecondsLeft <= 0
  const sessionSecondsLeft =
    sessionExpiresAt === null ? null : Math.max(0, Math.ceil((sessionExpiresAt - now) / 1000))
  const sessionExpired = sessionSecondsLeft === 0

  const requestCode = useCallback(async (targetEmail: string) => {
    setSending(true)
    setFormError(null)
    setCodeError(null)
    setAttemptsRemaining(null)

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      })

      if (response.status === 400) {
        setEmailError('Enter a valid email address.')
        setStep('email')
        setSending(false)
        return
      }
      if (response.status === 429) {
        setFormError('Too many attempts right now. Please wait a moment and try again.')
        setSending(false)
        return
      }
      if (!response.ok) {
        setFormError('Could not send the verification code right now. Please try again.')
        setSending(false)
        return
      }

      const payload = (await response.json().catch(() => null)) as
        | { expiresInSeconds?: number; retryAfterSeconds?: number }
        | null
      const expiresInSeconds =
        typeof payload?.expiresInSeconds === 'number' ? payload.expiresInSeconds : RESET_TTL_SECONDS
      const retryAfterSeconds =
        typeof payload?.retryAfterSeconds === 'number' ? payload.retryAfterSeconds : RESET_EMAIL_COOLDOWN_SECONDS

      const startedAt = Date.now()
      const nextExpiresAt = startedAt + expiresInSeconds * 1000
      const nextResendAt = startedAt + Math.max(1, retryAfterSeconds) * 1000

      setEmail(targetEmail)
      setEmailError(null)
      setCode('')
      setExpiresAt(nextExpiresAt)
      setResendAt(nextResendAt)
      setNow(startedAt)
      rememberCodeWindow(targetEmail, { expiresAt: nextExpiresAt, resendAt: nextResendAt })
      setStep('code')
    } catch {
      setFormError('Could not send the verification code right now. Check your connection and try again.')
    }

    setSending(false)
  }, [])

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return

    const trimmed = email.trim()
    if (!isValidEmail(trimmed)) {
      setEmailError('Enter a valid email address.')
      return
    }

    setEmailError(null)
    await requestCode(trimmed)
  }

  async function handleResend() {
    if (sending || resendSecondsLeft > 0) return
    setCode('')
    await requestCode(email)
  }

  const verifyCode = useCallback(
    async (submitted: string) => {
      if (verifyingRef.current) return
      if (!isPlausibleVerificationCode(submitted)) {
        setCodeError('Enter the 6-digit code from your email.')
        return
      }

      verifyingRef.current = true
      setVerifying(true)
      setCodeError(null)
      setFormError(null)

      try {
        const response = await fetch('/api/auth/verify-reset-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code: submitted }),
        })
        const payload = (await response.json().catch(() => null)) as
          | { ok?: boolean; error?: string; attemptsRemaining?: number; expiresInSeconds?: number }
          | null

        if (response.ok && payload?.ok) {
          const sessionTtl =
            typeof payload.expiresInSeconds === 'number' ? payload.expiresInSeconds : RESET_SESSION_TTL_SECONDS
          verifyingRef.current = false
          setVerifying(false)
          setSessionExpiresAt(Date.now() + sessionTtl * 1000)
          setCode('')
          setAttemptsRemaining(null)
          setPassword('')
          setConfirmPassword('')
          setPasswordErrors({})
          setStep('password')
          setNow(Date.now())
          return
        }

        if (payload?.error === 'expired_code') {
          setCode('')
          setCodeError('This code has expired. Request a new code to continue.')
        } else if (payload?.error === 'too_many_attempts') {
          setCode('')
          setAttemptsRemaining(0)
          setCodeError('Too many incorrect attempts. Request a new code to continue.')
        } else if (payload?.error === 'invalid_code' || payload?.error === 'invalid_email') {
          const remaining = typeof payload.attemptsRemaining === 'number' ? payload.attemptsRemaining : null
          setAttemptsRemaining(remaining)
          setCode('')
          setCodeError(
            remaining && remaining > 0
              ? `That code is not correct. ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} left.`
              : 'That code is not correct. Check the email and try again.',
          )
        } else {
          setCodeError('Could not verify the code right now. Please try again.')
        }
      } catch {
        setCodeError('Could not verify the code right now. Check your connection and try again.')
      }

      verifyingRef.current = false
      setVerifying(false)
    },
    [email],
  )

  function handleVerifySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (codeExpired) {
      setCodeError('This code has expired. Request a new code to continue.')
      return
    }
    void verifyCode(code)
  }

  function handleCodeComplete(completed: string) {
    if (codeExpired) return
    void verifyCode(completed)
  }

  function resetToEmailStep() {
    setStep('email')
    setCode('')
    setCodeError(null)
    setAttemptsRemaining(null)
    setExpiresAt(null)
    setResendAt(null)
    setSessionExpiresAt(null)
    setEmailHint(null)
    setPassword('')
    setConfirmPassword('')
    setPasswordErrors({})
    setFormError(null)
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (updating) return

    const nextErrors: ResetErrors = {}
    if (!password) {
      nextErrors.password = 'Password is required.'
    } else {
      const problem = passwordProblem(password)
      if (problem) nextErrors.password = problem
    }
    if (!confirmPassword) nextErrors.confirmPassword = 'Please confirm your password.'
    else if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.'

    setPasswordErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setUpdating(true)
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; message?: string }
        | null

      if (response.ok && payload?.ok) {
        setPassword('')
        setConfirmPassword('')
        setSessionExpiresAt(null)
        setCode('')
        setFormError(null)
        forgetCodeWindow(email)
        setStep('success')
        setUpdating(false)
        return
      }

      if (payload?.error === 'invalid_session' || payload?.error === 'verification_required') {
        setFormError('Your verification has expired. Verify your code again to continue.')
        setSessionExpiresAt(null)
        setStep('code')
        setExpiresAt(Date.now() + RESET_TTL_SECONDS * 1000)
        setResendAt(Date.now() + RESET_EMAIL_COOLDOWN_SECONDS * 1000)
        setNow(Date.now())
      } else if (payload?.error === 'weak_password' && payload.message) {
        setPasswordErrors({ password: payload.message })
      } else {
        setFormError('Something went wrong while updating your password. Please try again.')
      }
    } catch {
      setFormError('Could not update your password right now. Check your connection and try again.')
    }

    setUpdating(false)
  }

  if (restoring) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl bg-muted px-4 py-8 text-sm font-semibold text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Checking your reset session…
      </div>
    )
  }

  if (step === 'success') {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-secondary px-4 py-6 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-card text-primary shadow-soft">
            <CheckCircle2 className="size-6" aria-hidden />
          </span>
          <p role="status" className="text-[15px] font-bold leading-relaxed text-foreground">
            Your password has been successfully updated.
          </p>
          <p className="text-sm leading-relaxed text-foreground/80">
            You can now log in with your new password.
          </p>
        </div>
        <Link
          href="/auth/login"
          className="flex h-12 w-full items-center justify-center rounded-2xl bg-primary text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
        >
          Back to Login
        </Link>
      </div>
    )
  }

  if (step === 'password') {
    const passwordError = passwordErrors.password
    const passwordDescribedBy = [passwordError ? 'reset-password-error' : null, PASSWORD_REQUIREMENTS_ID]
      .filter(Boolean)
      .join(' ')

    return (
      <div className="flex flex-col gap-4">
        <StepTrail current={3} />

        <div className="flex items-start gap-2.5 rounded-2xl bg-secondary px-4 py-3 text-[13px] leading-relaxed text-foreground/85">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p>
            Code verified{emailHint ? <> for <span className="font-bold text-foreground">{emailHint}</span></> : null}.
            Choose a new password for your account.
            {sessionSecondsLeft !== null && !sessionExpired ? (
              <span className="mt-1 block font-semibold text-foreground/70">
                This verified session expires in {formatCountdown(sessionSecondsLeft)}.
              </span>
            ) : null}
          </p>
        </div>

        {sessionExpired ? (
          <FormMessage tone="error">
            This verified session has expired. Request a new code to continue.
          </FormMessage>
        ) : null}

        <form onSubmit={handlePasswordSubmit} noValidate className="flex flex-col gap-4">
          {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

          <Field id="reset-password" label="New password" error={passwordError}>
            <PasswordInput
              id="reset-password"
              autoComplete="new-password"
              placeholder="Create a new password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (passwordErrors.password) setPasswordErrors((prev) => ({ ...prev, password: undefined }))
              }}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordDescribedBy}
              disabled={updating}
            />
          </Field>

          <PasswordRequirements password={password} id={PASSWORD_REQUIREMENTS_ID} />

          <Field id="reset-confirm-password" label="Confirm new password" error={passwordErrors.confirmPassword}>
            <PasswordInput
              id="reset-confirm-password"
              autoComplete="new-password"
              placeholder="Type it again"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                if (passwordErrors.confirmPassword) {
                  setPasswordErrors((prev) => ({ ...prev, confirmPassword: undefined }))
                }
              }}
              aria-invalid={Boolean(passwordErrors.confirmPassword)}
              aria-describedby={passwordErrors.confirmPassword ? 'reset-confirm-password-error' : undefined}
              disabled={updating}
            />
          </Field>

          <Button
            type="submit"
            disabled={updating || sessionExpired}
            className="h-12 w-full rounded-2xl text-[15px] font-bold"
          >
            {updating ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Updating password…
              </>
            ) : (
              'Update password'
            )}
          </Button>
        </form>

        <button
          type="button"
          onClick={resetToEmailStep}
          className="inline-flex items-center justify-center gap-1.5 text-center text-sm font-bold text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Start over
        </button>
      </div>
    )
  }

  if (step === 'code') {
    const verifyDisabled = verifying || code.length !== CODE_LENGTH || codeExpired

    return (
      <div className="flex flex-col gap-4">
        <StepTrail current={2} />

        <div className="flex flex-col items-center gap-2 rounded-2xl bg-secondary px-4 py-5 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-card text-primary shadow-soft">
            <MailCheck className="size-6" aria-hidden />
          </span>
          <p className="text-sm leading-relaxed text-foreground/85">
            If an account exists for <span className="font-bold text-foreground break-all">{email}</span>, a 6-digit
            verification code is on its way. Enter the code below to continue.
          </p>
          <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground">
            <Clock3 className="size-3.5" aria-hidden />
            {codeExpired ? 'Code expired' : `Code expires in ${formatCountdown(codeSecondsLeft)}`}
          </p>
        </div>

        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

        <form onSubmit={handleVerifySubmit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-bold text-foreground">Verification code</p>
            <OtpInput
              value={code}
              length={CODE_LENGTH}
              disabled={verifying}
              invalid={Boolean(codeError)}
              autoFocus
              label="6-digit verification code"
              onChange={(next) => {
                setCode(next)
                if (codeError) setCodeError(null)
              }}
              onComplete={handleCodeComplete}
            />
            {codeError ? (
              <p id="reset-code-error" role="alert" className="text-[13px] leading-snug text-destructive">
                {codeError}
              </p>
            ) : null}
            {attemptsRemaining !== null && attemptsRemaining > 0 && !codeError ? (
              <p className="text-[13px] leading-snug text-muted-foreground">
                {attemptsRemaining} {attemptsRemaining === 1 ? 'attempt' : 'attempts'} left for this code.
              </p>
            ) : null}
          </div>

          <Button type="submit" disabled={verifyDisabled} className="h-12 w-full rounded-2xl text-[15px] font-bold">
            {verifying ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Verifying…
              </>
            ) : (
              'Verify code'
            )}
          </Button>
        </form>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => void handleResend()}
            disabled={sending || resendSecondsLeft > 0}
            className={cn(
              'text-sm font-bold text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline',
            )}
          >
            {sending
              ? 'Sending a new code…'
              : resendSecondsLeft > 0
                ? `Resend code in ${formatCountdown(resendSecondsLeft)}`
                : 'Resend code'}
          </button>
          <button
            type="button"
            onClick={resetToEmailStep}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Use a different email
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <StepTrail current={1} />

      <form onSubmit={handleEmailSubmit} noValidate className="flex flex-col gap-4">
        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

        <Field id="forgot-email" label="Email" error={emailError}>
          <Input
            id="forgot-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (emailError) setEmailError(null)
            }}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? 'forgot-email-error' : undefined}
            disabled={sending}
          />
        </Field>

        <Button type="submit" disabled={sending} className="h-12 w-full rounded-2xl text-[15px] font-bold">
          {sending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Sending code…
            </>
          ) : (
            'Send verification code'
          )}
        </Button>
      </form>

      <Link href="/auth/login" className="text-center text-sm font-bold text-primary hover:underline">
        Back to log in
      </Link>
    </div>
  )
}

function StepTrail({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    { number: 1, label: 'Email' },
    { number: 2, label: 'Verify' },
    { number: 3, label: 'New password' },
  ] as const

  return (
    <ol className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.05em] text-muted-foreground sm:gap-2 sm:text-[11px] sm:tracking-[0.08em]">
      {steps.map((item, index) => (
        <li key={item.number} className="flex flex-1 items-center gap-1.5 sm:gap-2">
          <span
            aria-current={current === item.number ? 'step' : undefined}
            className={cn(
              'inline-flex items-center gap-1 whitespace-nowrap sm:gap-1.5',
              current === item.number && 'text-primary',
              current > item.number && 'text-primary-strong',
            )}
          >
            <span
              className={cn(
                'grid size-5 shrink-0 place-items-center rounded-full text-[11px]',
                current === item.number && 'bg-primary text-primary-foreground',
                current > item.number && 'bg-secondary text-primary-strong',
                current < item.number && 'bg-muted text-muted-foreground',
              )}
            >
              {item.number}
            </span>
            <span>{item.label}</span>
          </span>
          {index < steps.length - 1 ? <span aria-hidden className="h-px min-w-2 flex-1 bg-border" /> : null}
        </li>
      ))}
    </ol>
  )
}
