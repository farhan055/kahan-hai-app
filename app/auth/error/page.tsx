import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthShell } from '@/components/auth/auth-shell'
import { FormMessage } from '@/components/ui/field'

export const metadata: Metadata = {
  title: 'Link problem',
  description: 'The confirmation or reset link could not be used.',
}

export default function AuthErrorPage() {
  return (
    <AuthShell
      title="That link didn't work"
      subtitle="Confirmation and reset links expire after a short time and can only be used once."
      footer={
        <>
          Need a fresh link?{' '}
          <Link href="/auth/forgot-password" className="font-bold text-primary hover:underline">
            Request a password reset
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <FormMessage tone="info">
          The link may have expired or already been used. Try logging in, or create a new account.
        </FormMessage>
        <Link
          href="/auth/login"
          className="flex h-12 items-center justify-center rounded-2xl bg-primary text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
        >
          Go to log in
        </Link>
        <Link
          href="/auth/sign-up"
          className="flex h-12 items-center justify-center rounded-2xl border border-border bg-card text-[15px] font-bold text-foreground transition-colors hover:bg-muted"
        >
          Create a new account
        </Link>
      </div>
    </AuthShell>
  )
}
