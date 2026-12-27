'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Loader2, MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { isValidEmail } from '@/lib/auth/messages'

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

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })

      if (response.status === 429) {
        setFormError('Too many attempts right now. Please wait a moment and try again.')
        setPending(false)
        return
      }

      if (response.status === 400) {
        setFieldError('Enter a valid email address.')
        setPending(false)
        return
      }

      if (!response.ok) {
        setFormError('Could not send the verification token right now. Please try again.')
        setPending(false)
        return
      }

      // Every other response is a neutral confirmation so the form never reveals
      // whether an account exists for this email.
      setSent(true)
      setPending(false)
    } catch {
      setFormError('Could not send the verification token right now. Check your connection and try again.')
      setPending(false)
    }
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
            a password reset verification token from our support inbox. It expires in 30 minutes. Check your inbox and
            spam folder, then enter the token on the reset page.
          </p>
        </div>
        <Link
          href="/auth/reset-password"
          className="flex h-12 w-full items-center justify-center rounded-2xl bg-primary text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
        >
          Enter verification token
        </Link>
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
            Sending token…
          </>
        ) : (
          'Send verification token'
        )}
      </Button>

      <Link href="/auth/reset-password" className="text-center text-sm font-bold text-primary hover:underline">
        I already have a token
      </Link>

      <Link href="/auth/login" className="text-center text-sm font-bold text-primary hover:underline">
        Back to log in
      </Link>
    </form>
  )
}
