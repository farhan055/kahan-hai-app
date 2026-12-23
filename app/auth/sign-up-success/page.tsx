import type { Metadata } from 'next'
import Link from 'next/link'
import { MailCheck } from 'lucide-react'
import { AuthShell } from '@/components/auth/auth-shell'
import { ResendVerificationForm } from '@/components/auth/resend-verification-form'
import { FormMessage } from '@/components/ui/field'

export const metadata: Metadata = {
  title: 'Check your email',
  description: 'Confirm your email address to finish creating your Kahan Hai? account.',
}

export default async function SignUpSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[]; sent?: string | string[] }>
}) {
  const params = await searchParams
  const email = typeof params.email === 'string' ? params.email.trim().slice(0, 254) : ''
  const sendFailed = params.sent === '0'

  return (
    <AuthShell
      title="Check your inbox"
      subtitle="One quick step before you start saving your cheezein."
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
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-secondary px-4 py-6 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-card text-primary shadow-soft">
            <MailCheck className="size-6" aria-hidden />
          </span>
          <p className="text-sm leading-relaxed text-foreground/85">
            We sent a confirmation link from our support inbox
            {email ? (
              <>
                {' '}
                to <span className="font-bold text-foreground">{email}</span>
              </>
            ) : null}
            . Open it to activate your account — the link expires in 24 hours.
          </p>
        </div>

        {sendFailed ? (
          <FormMessage tone="error">
            Your account was created, but we couldn&apos;t send the confirmation email just now. Use the form below to
            try again.
          </FormMessage>
        ) : null}

        <ResendVerificationForm defaultEmail={email} />

        <p className="text-sm leading-relaxed text-muted-foreground">
          Can&apos;t find it? Check your spam folder. If this email already has an account, just log in instead.
        </p>

        <Link
          href="/auth/login"
          className="flex h-12 items-center justify-center rounded-2xl bg-primary text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
        >
          Go to log in
        </Link>
      </div>
    </AuthShell>
  )
}
