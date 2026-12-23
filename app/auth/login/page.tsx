import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/auth/auth-shell'
import { LoginForm } from '@/components/auth/login-form'
import { FormMessage } from '@/components/ui/field'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to Kahan Hai? to find everything you own in seconds.',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ verified?: string | string[]; reset?: string | string[] }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) redirect('/home')

  const params = await searchParams
  const notice =
    params.verified === 'success'
      ? 'Your email is confirmed and your account is active. Log in to get started.'
      : params.reset === 'success'
        ? 'Your password has been updated. Log in with your new password.'
        : null

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to see where all your cheezein are kept."
      footer={
        <>
          New to Kahan Hai?{' '}
          <Link href="/auth/sign-up" className="font-bold text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {notice ? (
        <div className="mb-4">
          <FormMessage tone="success">{notice}</FormMessage>
        </div>
      ) : null}
      <LoginForm />
    </AuthShell>
  )
}
