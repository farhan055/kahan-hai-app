import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form'

export const metadata: Metadata = {
  title: 'Forgot password',
  description: 'Request a secure one-time code to reset your Kahan Hai? account password.',
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your account email and we'll send a one-time code to securely set a new password."
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
