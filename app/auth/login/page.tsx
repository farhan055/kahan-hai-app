import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/auth/auth-shell'
import { LoginForm } from '@/components/auth/login-form'
import { FormMessage } from '@/components/ui/field'
import { isGoogleAuthEnabled } from '@/lib/auth/providers'
import { safeNextPath } from '@/lib/auth/redirect-url'
import { USER_SESSION_COOKIE, verifyUserSessionToken } from '@/lib/auth/session-policy'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to Kahan Hai? to find everything you own in seconds.',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    verified?: string | string[]
    reset?: string | string[]
    next?: string | string[]
    expired?: string | string[]
  }>
}) {
  const params = await searchParams
  const nextPath = safeNextPath(typeof params.next === 'string' ? params.next : null)

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const cookieStore = await cookies()

  if (user && verifyUserSessionToken(cookieStore.get(USER_SESSION_COOKIE)?.value, user.id)) {
    redirect(nextPath ?? '/home')
  }

  const googleEnabled = await isGoogleAuthEnabled()
  const notice =
    params.expired === '1'
      ? 'Your session ended after 1 hour for security. Log in again to continue.'
      : params.verified === 'success'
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
      <LoginForm googleEnabled={googleEnabled} nextPath={nextPath ?? undefined} />
    </AuthShell>
  )
}
