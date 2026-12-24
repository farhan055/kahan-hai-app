'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, LogIn } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'

type AdminLoginFormProps = {
  nextPath: string
}

export function AdminLoginForm({ nextPath }: AdminLoginFormProps) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setFormError(null)
    if (!email.trim() || !password) {
      setFormError('Enter your admin email and password.')
      return
    }

    setPending(true)
    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null

      if (!response.ok || !data?.ok) {
        setFormError(data?.error ?? 'Could not sign you in right now. Please try again.')
        setPending(false)
        return
      }

      router.replace(nextPath)
      router.refresh()
    } catch {
      setFormError('Could not reach the server. Check your connection and try again.')
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

      <Field id="admin-email" label="Admin email" required>
        <Input
          id="admin-email"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder="admin@example.com"
          value={email}
          required
          disabled={pending}
          onChange={(event) => {
            setEmail(event.target.value)
            setFormError(null)
          }}
        />
      </Field>

      <Field id="admin-password" label="Password" required>
        <PasswordInput
          id="admin-password"
          autoComplete="current-password"
          placeholder="Enter your admin password"
          value={password}
          required
          disabled={pending}
          onChange={(event) => {
            setPassword(event.target.value)
            setFormError(null)
          }}
        />
      </Field>

      <Button type="submit" disabled={pending} className="mt-1 h-12 w-full rounded-2xl text-[15px] font-bold">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Signing in…
          </>
        ) : (
          <>
            <LogIn className="size-4" aria-hidden />
            Sign in to admin console
          </>
        )}
      </Button>
    </form>
  )
}
