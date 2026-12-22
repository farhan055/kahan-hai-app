'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { describeAuthError, passwordProblem } from '@/lib/auth/messages'
import { createClient } from '@/lib/supabase/client'

export function ResetPasswordForm({ hasSession }: { hasSession: boolean }) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  if (!hasSession) {
    return (
      <div className="flex flex-col gap-4">
        <FormMessage tone="info">
          This reset link is invalid or has expired. Request a new one and try again.
        </FormMessage>
        <Link
          href="/auth/forgot-password"
          className="flex h-12 items-center justify-center rounded-2xl bg-primary text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
        >
          Request a new link
        </Link>
        <Link href="/auth/login" className="text-center text-sm font-bold text-primary hover:underline">
          Back to log in
        </Link>
      </div>
    )
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <FormMessage tone="success">Your password has been updated. You can log in with it now.</FormMessage>
        <Button
          type="button"
          onClick={() => {
            router.replace('/home')
            router.refresh()
          }}
          className="h-12 w-full rounded-2xl text-[15px] font-bold"
        >
          Go to dashboard
        </Button>
      </div>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const nextErrors: { password?: string; confirmPassword?: string } = {}
    const problem = passwordProblem(password)
    if (problem) nextErrors.password = problem
    if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.'
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setPending(true)
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setFormError(describeAuthError(error, 'signup'))
      setPending(false)
      return
    }

    setPending(false)
    setDone(true)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

      <Field
        id="reset-password"
        label="New password"
        error={errors.password}
        hint={errors.password ? undefined : 'At least 8 characters with uppercase, lowercase and a number.'}
      >
        <PasswordInput
          id="reset-password"
          autoComplete="new-password"
          placeholder="New password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'reset-password-error' : 'reset-password-hint'}
        />
      </Field>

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
    </form>
  )
}
