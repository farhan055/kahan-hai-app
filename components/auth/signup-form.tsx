'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { AuthDivider, GoogleButton } from '@/components/auth/google-button'
import { clearGuestMode } from '@/lib/auth/guest'
import { describeAuthError, isValidEmail, passwordProblem } from '@/lib/auth/messages'
import { authCallbackUrl } from '@/lib/auth/redirect-url'
import { createClient } from '@/lib/supabase/client'

type FieldErrors = {
  firstName?: string
  lastName?: string
  email?: string
  password?: string
  confirmPassword?: string
}

export function SignupForm() {
  const router = useRouter()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  function validate(): FieldErrors {
    const next: FieldErrors = {}
    if (!firstName.trim()) next.firstName = 'Enter your first name.'
    if (!lastName.trim()) next.lastName = 'Enter your last name.'
    if (!isValidEmail(email)) next.email = 'Enter a valid email address.'
    const problem = passwordProblem(password)
    if (problem) next.password = problem
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.'
    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const nextErrors = validate()
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setPending(true)
    const supabase = createClient()
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { first_name: firstName.trim(), last_name: lastName.trim() },
        emailRedirectTo: authCallbackUrl(),
      },
    })

    if (error) {
      setFormError(describeAuthError(error, 'signup'))
      setPending(false)
      return
    }

    if (data.session) {
      clearGuestMode()
      router.replace('/home')
      router.refresh()
      return
    }

    router.replace('/auth/sign-up-success')
  }

  return (
    <div className="flex flex-col gap-5">
      <GoogleButton />
      <AuthDivider />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

        <div className="grid grid-cols-2 gap-3">
          <Field id="signup-first-name" label="First name" error={errors.firstName}>
            <Input
              id="signup-first-name"
              autoComplete="given-name"
              placeholder="Ali"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              aria-invalid={Boolean(errors.firstName)}
              aria-describedby={errors.firstName ? 'signup-first-name-error' : undefined}
            />
          </Field>
          <Field id="signup-last-name" label="Last name" error={errors.lastName}>
            <Input
              id="signup-last-name"
              autoComplete="family-name"
              placeholder="Raza"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              aria-invalid={Boolean(errors.lastName)}
              aria-describedby={errors.lastName ? 'signup-last-name-error' : undefined}
            />
          </Field>
        </div>

        <Field id="signup-email" label="Email" error={errors.email}>
          <Input
            id="signup-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'signup-email-error' : undefined}
          />
        </Field>

        <Field
          id="signup-password"
          label="Password"
          error={errors.password}
          hint={errors.password ? undefined : 'At least 8 characters. Mix letters, numbers and a symbol.'}
        >
          <PasswordInput
            id="signup-password"
            autoComplete="new-password"
            placeholder="Create a password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'signup-password-error' : 'signup-password-hint'}
          />
        </Field>

        <Field id="signup-confirm-password" label="Confirm password" error={errors.confirmPassword}>
          <PasswordInput
            id="signup-confirm-password"
            autoComplete="new-password"
            placeholder="Type it again"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? 'signup-confirm-password-error' : undefined}
          />
        </Field>

        <Button type="submit" disabled={pending} className="mt-1 h-12 w-full rounded-2xl text-[15px] font-bold">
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
