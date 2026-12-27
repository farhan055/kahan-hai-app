import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { PasswordResetFlow } from '@/components/auth/password-reset-flow'

export const metadata: Metadata = {
  title: 'Forgot password',
  description: 'Request a 6-digit verification code to reset the password for your Kahan Hai? account.',
}

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[]; sent?: string | string[] }>
}) {
  const params = await searchParams
  const email = typeof params.email === 'string' ? params.email : undefined
  const sent = params.sent === '1'

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your account email and we'll send you a 6-digit verification code to set a new password."
    >
      <PasswordResetFlow initialEmail={email} startAtCode={sent} />
    </AuthShell>
  )
}
