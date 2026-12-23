'use client'

import { useState, type FormEvent } from 'react'
import { Loader2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { isValidEmail } from '@/lib/auth/messages'

export function ResendVerificationForm({ defaultEmail = '' }: { defaultEmail?: string }) {
  const [email, setEmail] = useState(defaultEmail)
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
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })

      if (response.status === 429) {
        setFormError('Too many attempts right now. Please wait a moment and try again.')
        setPending(false)
        return
      }

      if (!response.ok) {
        setFormError('Could not send the confirmation email right now. Please try again.')
        setPending(false)
        return
      }

      setSent(true)
      setPending(false)
    } catch {
      setFormError('Could not send the confirmation email right now. Check your connection and try again.')
      setPending(false)
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-3">
        <FormMessage tone="success">
          If this account still needs confirming, we sent a fresh link to{' '}
          <span className="font-bold">{email.trim()}</span>. It expires in 24 hours.
        </FormMessage>
        <Button
          type="button"
          variant="outline"
          onClick={() => setSent(false)}
          className="h-12 w-full rounded-2xl border-border bg-card text-[15px] font-bold text-foreground hover:bg-muted"
        >
          Use a different email
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

      <Field id="resend-email" label="Email address" error={fieldError}>
        <Input
          id="resend-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={fieldError ? 'resend-email-error' : undefined}
        />
      </Field>

      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        className="h-12 w-full rounded-2xl border-border bg-card text-[15px] font-bold text-foreground hover:bg-muted"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Sending link…
          </>
        ) : (
          <>
            <Send className="size-4" aria-hidden />
            Resend confirmation email
          </>
        )}
      </Button>
    </form>
  )
}
