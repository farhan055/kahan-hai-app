'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Loader2, MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { describeAuthError, isValidEmail } from '@/lib/auth/messages'
import { authCallbackUrl } from '@/lib/auth/redirect-url'
import { createClient } from '@/lib/supabase/client'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    if (!isValidEmail(email)) {
      setFieldError('Enter a valid email address.')
      setFormError(null)
      return
    }

    setFieldError(null)
    setFormError(null)
    setPending(true)

    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: authCallbackUrl('/auth/reset-password'),
    })

    setPending(false)

    // Rate-limit errors are shown; everything else gets the neutral confirmation
    // so the form never reveals whether an account exists.
    if (error && (error.status === 429 || error.message.toLowerCase().includes('rate limit'))) {
      setFormError(describeAuthError(error, 'reset'))
      return
    }

    setSent(true)
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-secondary px-4 py-6 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-card text-primary shadow-soft">
            <MailCheck className="size-6" aria-hidden />
          </span>
          <p className="text-sm leading-relaxed text-foreground/85">
            If an account exists for <span className="font-bold text-foreground">{email.trim()}</span>, we&apos;ve sent
            a password reset link. Check your inbox and spam folder.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setSent(false)}
          className="h-12 w-full rounded-2xl border-border bg-card text-[15px] font-bold text-foreground hover:bg-muted"
        >
          Use a different email
        </Button>
        <Link href="/auth/login" className="text-center text-sm font-bold text-primary hover:underline">
          Back to log in
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

      <Field id="forgot-email" label="Email" error={fieldError}>
        <Input
          id="forgot-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={fieldError ? 'forgot-email-error' : undefined}
        />
      </Field>

      <Button type="submit" disabled={pending} className="h-12 w-full rounded-2xl text-[15px] font-bold">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Sending link…
          </>
        ) : (
          'Send reset link'
        )}
      </Button>

      <Link href="/auth/login" className="text-center text-sm font-bold text-primary hover:underline">
        Back to log in
      </Link>
    </form>
  )
}
