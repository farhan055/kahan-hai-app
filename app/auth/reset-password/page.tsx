import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { PasswordResetFlow } from '@/components/auth/password-reset-flow'

export const metadata: Metadata = {
  title: 'Set a new password',
  description: 'Verify your 6-digit code and choose a new password for your Kahan Hai? account.',
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[]; sent?: string | string[] }>
}) {
  const params = await searchParams
  const email = typeof params.email === 'string' ? params.email : undefined
  const sent = params.sent === '1'

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Enter the 6-digit code from your email, then choose a password you'll remember."
    >
      <PasswordResetFlow initialEmail={email} startAtCode={sent} />
    </AuthShell>
  )
}
