import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { ResetPasswordForm } from '@/components/auth/reset-password-form'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Set a new password',
  description: 'Choose a new password for your Kahan Hai? account.',
}

export default async function ResetPasswordPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <AuthShell title="Set a new password" subtitle="Choose a password you'll remember. You'll use it to log in next time.">
      <ResetPasswordForm hasSession={Boolean(user)} />
    </AuthShell>
  )
}
