import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthShell } from '@/components/auth/auth-shell'
import { ResendVerificationForm } from '@/components/auth/resend-verification-form'
import { FormMessage } from '@/components/ui/field'

export const metadata: Metadata = {
  title: 'Link problem',
  description: 'The confirmation or password reset token could not be used.',
}

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string | string[] }>
}) {
  const { reason } = await searchParams
  const isVerification = reason === 'verification'
  const isGoogleError = reason === 'google' || reason === 'google_denied' || reason === 'google_exists'

  if (isVerification) {
    return (
      <AuthShell
        title="That confirmation link didn't work"
        subtitle="Confirmation links expire after 24 hours and can only be used once."
        footer={
          <>
            Already confirmed?{' '}
            <Link href="/auth/login" className="font-bold text-primary hover:underline">
              Log in
            </Link>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <FormMessage tone="info">
            The link may have expired or already been used. Enter your email below and we&apos;ll send a fresh
            confirmation link.
          </FormMessage>
          <ResendVerificationForm />
          <Link
            href="/auth/sign-up"
            className="text-center text-sm font-bold text-primary hover:underline"
          >
            Back to sign up
          </Link>
        </div>
      </AuthShell>
    )
  }

  if (isGoogleError) {
    const title =
      reason === 'google_denied'
        ? 'Google sign-in was cancelled'
        : reason === 'google_exists'
          ? 'An account already exists'
          : "Google sign-in didn't finish"

    const message =
      reason === 'google_denied'
        ? 'Google sign-in was cancelled before it finished. You can try again, or use your email and password instead.'
        : reason === 'google_exists'
          ? 'An account with this email already exists. Log in with your email and password, then try Google again.'
          : "We couldn't complete Google sign-in. This can happen if the request expired or was opened in a different browser."

    return (
      <AuthShell
        title={title}
        subtitle="You can try again or use your email and password to log in."
        footer={
          <>
            Need help?{' '}
            <Link href="/auth/forgot-password" className="font-bold text-primary hover:underline">
              Reset your password
            </Link>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <FormMessage tone="info">{message}</FormMessage>
          <Link
            href="/auth/login"
            className="flex h-12 items-center justify-center rounded-2xl bg-primary text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
          >
            {reason === 'google_denied' ? 'Try Google again' : 'Back to log in'}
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

  return (
    <AuthShell
      title="That link didn't work"
      subtitle="Verification codes expire after a short time and can only be used once."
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
