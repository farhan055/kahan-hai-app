'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Loader2, MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'

type OtpVerificationFormProps = {
  email: string
  flow: 'signup' | 'recovery'
  onVerified: () => void
  onBack?: () => void
}

export function OtpVerificationForm({ email, flow, onVerified, onBack }: OtpVerificationFormProps) {
  const [code, setCode] = useState('')
  const [verificationType, setVerificationType] = useState<'signup' | 'recovery' | 'magiclink'>(
    flow === 'signup' ? 'signup' : 'recovery',
  )
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [resending, setResending] = useState(false)

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const normalizedCode = code.replace(/\s/g, '')
    if (!/^\d{6}$/.test(normalizedCode)) {
      setError('Enter the 6-digit code from your email.')
      return
    }

    setPending(true)
    setError(null)
    setNotice(null)

    try {
      const supabase = createClient()
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: normalizedCode,
        type: verificationType,
      })
      if (verifyError) {
        setError('That code is invalid or expired. Request a new code and try again.')
        setPending(false)
        return
      }
      onVerified()
    } catch {
      setError('Could not verify the code right now. Check your connection and try again.')
      setPending(false)
    }
  }

  async function handleResend() {
    if (resending || pending) return
    setResending(true)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flow, email, resend: true }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) {
        setError(result.error || 'Could not send a new code. Please try again later.')
      } else {
        setCode('')
        if (flow === 'signup') setVerificationType('magiclink')
        setNotice('If this address is eligible, a new code has been sent.')
      }
    } catch {
      setError('Could not send a new code. Check your connection and try again.')
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-secondary px-4 py-5 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-card text-primary shadow-soft">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <p className="text-sm leading-relaxed text-foreground/85">
          Enter the 6-digit code sent to <span className="font-bold text-foreground">{email}</span>. If an account is
          eligible, you&apos;ll receive a message from Kahan Hai? Support.
        </p>
      </div>
      {error ? <FormMessage tone="error">{error}</FormMessage> : null}
      {notice ? <FormMessage tone="success">{notice}</FormMessage> : null}

      <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
        <Field id="auth-otp" label="6-digit code" required error={undefined}>
          <Input
            id="auth-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(event) => {
              setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
              setError(null)
            }}
            aria-label="6-digit email verification code"
            aria-invalid={Boolean(error)}
            className="h-12 text-center font-mono text-lg tracking-[0.35em]"
          />
        </Field>
        <Button type="submit" disabled={pending || code.length !== 6} className="h-12 w-full rounded-2xl text-[15px] font-bold">
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Verifying code…
            </>
          ) : (
            'Verify code'
          )}
        </Button>
      </form>

      <button
        type="button"
        onClick={handleResend}
        disabled={resending || pending}
        className="min-h-11 text-sm font-bold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60"
      >
        {resending ? 'Sending a new code…' : 'Resend code'}
      </button>
      {onBack ? (
        <button type="button" onClick={onBack} className="min-h-11 text-sm font-bold text-muted-foreground hover:text-foreground">
          Use a different email
        </button>
      ) : null}
      <Link href="/auth/login" className="text-center text-sm font-bold text-primary hover:underline">
        Back to log in
      </Link>
    </div>
  )
}
