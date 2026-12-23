import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { ResetPasswordForm } from '@/components/auth/reset-password-form'

export const metadata: Metadata = {
  title: 'Set a new password',
  description: 'Choose a new password for your Kahan Hai? account.',
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const params = await searchParams
  const token = typeof params.token === 'string' ? params.token : null

  return (
    <AuthShell title="Set a new password" subtitle="Choose a password you'll remember. You'll use it to log in next time.">
      <ResetPasswordForm token={token} />
    </AuthShell>
  )
}
