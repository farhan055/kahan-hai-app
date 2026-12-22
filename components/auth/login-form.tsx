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

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const nextErrors: { email?: string; password?: string } = {}
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Enter your password.'
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setPending(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })

    if (error) {
      setFormError(describeAuthError(error, 'login'))
      setPending(false)
      return
    }

    clearGuestMode()
    router.replace('/home')
    router.refresh()
  }

  function handleGuest() {
    markGuestMode()
    router.replace('/home')
  }

  return (
    <div className="flex flex-col gap-5">
      <GoogleButton />
      <AuthDivider />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

        <Field id="login-email" label="Email" error={errors.email}>
          <Input
            id="login-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
          />
        </Field>

        <Field id="login-password" label="Password" error={errors.password}>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
          />
        </Field>

        <div className="-mt-1 flex justify-end">
          <Link href="/auth/forgot-password" className="text-sm font-semibold text-primary hover:underline">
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
        className="h-12 w-full rounded-2xl border-border bg-card text-[15px] font-bold text-foreground hover:bg-muted"
      >
        <UserRound className="size-[18px]" aria-hidden />
        Continue without an account
      </Button>
    </div>
  )
}
