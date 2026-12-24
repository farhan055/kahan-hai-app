'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { AuthDivider, GoogleButton } from '@/components/auth/google-button'
import { clearGuestMode, markGuestMode } from '@/lib/auth/guest'
import { describeAuthError, isValidEmail } from '@/lib/auth/messages'
import { createClient } from '@/lib/supabase/client'

type LoginField = 'email' | 'password'
type LoginErrors = Partial<Record<LoginField, string>>

type LoginFormProps = {
  googleEnabled: boolean
  nextPath?: string
}

export function LoginForm({ googleEnabled, nextPath }: LoginFormProps) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState<Partial<Record<LoginField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  function validate(): LoginErrors {
    const next: LoginErrors = {}
    if (!email.trim()) next.email = 'Email address is required.'
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address, like you@example.com.'
    if (!password) next.password = 'Password is required.'
    return next
  }

  const liveErrors = validate()

  function shownError(name: LoginField) {
    return submitted || touched[name] ? liveErrors[name] : undefined
  }

  function markTouched(name: LoginField) {
    setTouched((current) => (current[name] ? current : { ...current, [name]: true }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setSubmitted(true)
    setFormError(null)

    const nextErrors = validate()
    const firstInvalid = nextErrors.email ? 'login-email' : nextErrors.password ? 'login-password' : null
    if (firstInvalid) {
      const target = document.getElementById(firstInvalid)
      window.requestAnimationFrame(() => target?.focus())
      return
    }

    setPending(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })

      if (error) {
        setFormError(describeAuthError(error, 'login'))
        setPending(false)
        return
      }

      // Starts the 1-hour session timer the app checks on every visit.
      const sessionResponse = await fetch('/api/auth/session/start', { method: 'POST' })
      if (!sessionResponse.ok) {
        await supabase.auth.signOut().catch(() => {})
        setFormError('Could not start your session right now. Please try again.')
        setPending(false)
        return
      }

      clearGuestMode()
      // Sends the welcome email once per account; the endpoint ignores repeat calls.
      void fetch('/api/email/welcome', { method: 'POST' }).catch(() => {})
      router.replace(nextPath ?? '/home')
      router.refresh()
    } catch {
      setFormError('Could not log you in right now. Check your connection and try again.')
      setPending(false)
    }
  }

  function handleGuest() {
    if (pending) return
    markGuestMode()
    router.replace('/home')
  }

  return (
    <div className="flex flex-col gap-5">
      {googleEnabled ? (
        <>
          <GoogleButton nextPath={nextPath} />
          <AuthDivider />
        </>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError ? (
          <div className="flex flex-col gap-2">
            <FormMessage tone="error">{formError}</FormMessage>
            {formError.includes('not confirmed') ? (
              <Link
                href={`/auth/sign-up-success?email=${encodeURIComponent(email.trim())}`}
                className="text-sm font-bold text-primary hover:underline"
              >
                Resend confirmation email
              </Link>
            ) : null}
          </div>
        ) : null}

        <Field id="login-email" label="Email address" required error={shownError('email')}>
          <Input
            id="login-email"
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
            aria-describedby={shownError('email') ? 'login-email-error' : undefined}
          />
        </Field>

        <Field id="login-password" label="Password" required error={shownError('password')}>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            required
            onChange={(event) => {
              setPassword(event.target.value)
              setFormError(null)
            }}
            onBlur={() => markTouched('password')}
            aria-invalid={Boolean(shownError('password'))}
            aria-describedby={shownError('password') ? 'login-password-error' : undefined}
          />
        </Field>

        <div className="-mt-1 flex justify-end">
          <Link href="/auth/forgot-password" className="rounded-md text-sm font-semibold text-primary hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" disabled={pending} className="h-12 w-full rounded-2xl text-[15px] font-bold">
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Logging in…
            </>
          ) : (
            'Log in'
          )}
        </Button>
      </form>

      <AuthDivider />

      <Button
        type="button"
        variant="outline"
        onClick={handleGuest}
        disabled={pending}
        className="h-12 w-full rounded-2xl border-border bg-card text-[15px] font-bold text-foreground hover:bg-muted"
      >
        <UserRound className="size-[18px]" aria-hidden />
        Continue without an account
      </Button>
    </div>
  )
}
