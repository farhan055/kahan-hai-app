import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/auth/auth-shell'
import { SignupForm } from '@/components/auth/signup-form'
import { isGoogleAuthEnabled } from '@/lib/auth/providers'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create a free Kahan Hai? account and keep a private list of where everything is kept.',
}

export default async function SignUpPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) redirect('/home')

  const googleEnabled = await isGoogleAuthEnabled()

  return (
    <AuthShell
      title="Create your account"
      subtitle="One account, har cheez apni jagah par — private and ready on every device."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/auth/login" className="font-bold text-primary hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <SignupForm googleEnabled={googleEnabled} />
    </AuthShell>
  )
}
