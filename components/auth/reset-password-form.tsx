'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { PasswordRequirements } from '@/components/auth/password-requirements'
import { passwordProblem } from '@/lib/auth/messages'
import { formatVerificationCode, isPlausibleVerificationCode } from '@/lib/auth/verification-code-format'

const PASSWORD_REQUIREMENTS_ID = 'reset-password-requirements'

type ResetErrors = { code?: string; password?: string; confirmPassword?: string }

export function ResetPasswordForm({ token }: { token: string | null }) {
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<ResetErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  const usingEmailToken = Boolean(token)

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <FormMessage tone="success">
          Your password has been updated. Log in with your new password to continue.
        </FormMessage>
        <Link
          href="/auth/login?reset=success"
          className="flex h-12 items-center justify-center rounded-2xl bg-primary text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
        >
          Go to log in
        </Link>
      </div>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const nextErrors: ResetErrors = {}
    if (!usingEmailToken) {
      if (!code.trim()) nextErrors.code = 'Enter the verification token from your email.'
      else if (!isPlausibleVerificationCode(code)) {
        nextErrors.code = 'Enter the 8-character verification token exactly as it appears in the email.'
      }
    }
    if (!password) {
      nextErrors.password = 'Password is required.'
    } else {
      const problem = passwordProblem(password)
      if (problem) nextErrors.password = problem
    }
    if (!confirmPassword) nextErrors.confirmPassword = 'Please confirm your password.'
    else if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.'

    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setPending(true)
    try {
      const submittedToken = usingEmailToken && token ? token : formatVerificationCode(code)
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: submittedToken, password }),
      })

      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; message?: string }
        | null

      if (!response.ok || !payload?.ok) {
        if (payload?.error === 'invalid_token') {
          setFormError('This verification token is invalid or has expired. Request a new one and try again.')
        } else if (payload?.error === 'weak_password' && payload.message) {
          setFormError(payload.message)
        } else {
          setFormError('Something went wrong while updating your password. Please try again.')
        }
        setPending(false)
        return
      }

      setPending(false)
      setDone(true)
    } catch {
      setFormError('Could not update your password right now. Check your connection and try again.')
      setPending(false)
    }
  }

  const passwordError = errors.password
  const passwordDescribedBy = [passwordError ? 'reset-password-error' : null, PASSWORD_REQUIREMENTS_ID]
    .filter(Boolean)
    .join(' ')
  const tokenProblem = Boolean(formError?.includes('invalid or has expired'))

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

      {usingEmailToken ? null : (
        <Field
          id="reset-token"
          label="Verification token"
          required
          error={errors.code}
          hint="Check your email for the 8-character token we sent from our support inbox."
        >
          <Input
            id="reset-token"
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="K7QM-2XPD"
            value={code}
            maxLength={12}
            onChange={(event) => {
              setCode(event.target.value.toUpperCase())
              setFormError(null)
            }}
            aria-invalid={Boolean(errors.code)}
            aria-describedby={errors.code ? 'reset-token-error' : 'reset-token-hint'}
            className="h-12 text-center font-mono text-[17px] font-bold uppercase tracking-[0.28em] placeholder:text-muted-foreground/50"
          />
        </Field>
      )}

      <Field id="reset-password" label="New password" error={passwordError}>
        <PasswordInput
          id="reset-password"
          autoComplete="new-password"
          placeholder="Create a new password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(passwordError)}
          aria-describedby={passwordDescribedBy}
        />
      </Field>

      <PasswordRequirements password={password} id={PASSWORD_REQUIREMENTS_ID} />

      <Field id="reset-confirm-password" label="Confirm new password" error={errors.confirmPassword}>
        <PasswordInput
          id="reset-confirm-password"
          autoComplete="new-password"
          placeholder="Type it again"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby={errors.confirmPassword ? 'reset-confirm-password-error' : undefined}
        />
      </Field>

      <Button type="submit" disabled={pending} className="h-12 w-full rounded-2xl text-[15px] font-bold">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Updating password…
          </>
        ) : (
          'Update password'
        )}
      </Button>

      {tokenProblem ? (
        <Link href="/auth/forgot-password" className="text-center text-sm font-bold text-primary hover:underline">
          Request a new verification token
        </Link>
      ) : null}
    </form>
  )
}
