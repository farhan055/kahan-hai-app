'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { OtpVerificationForm } from '@/components/auth/otp-verification-form'
import { isValidEmail } from '@/lib/auth/messages'

export function ForgotPasswordForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [codeSent, setCodeSent] = useState(false)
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
      const response = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flow: 'recovery', email: email.trim() }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) {
        setFormError(result.error || 'Could not send a code right now. Please try again later.')
        setPending(false)
        return
      }
      setCodeSent(true)
    } catch {
      setFormError('Could not send a code right now. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  if (codeSent) {
    return (
      <OtpVerificationForm
        flow="recovery"
        email={email.trim()}
        onBack={() => {
          setCodeSent(false)
          setFormError(null)
        }}
        onVerified={() => {
          router.replace('/auth/reset-password')
          router.refresh()
        }}
      />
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
            Sending code…
          </>
        ) : (
          'Send verification code'
        )}
      </Button>
    </form>
  )
}
