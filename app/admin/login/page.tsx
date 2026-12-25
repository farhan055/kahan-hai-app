import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'
import { AdminLoginForm } from '@/components/admin/admin-login-form'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { LanguageToggle } from '@/components/i18n/language-toggle'
import { FormMessage } from '@/components/ui/field'
import { getAdminSession, isAdminConfigured } from '@/lib/admin/auth'

export const metadata: Metadata = {
  title: 'Admin login',
  description: 'Sign in to the Kahan Hai? admin console.',
  robots: { index: false, follow: false, noarchive: true },
}

export const dynamic = 'force-dynamic'

function safeAdminNextPath(value: string | string[] | undefined): string {
  const candidate = typeof value === 'string' ? value : ''
  if (!candidate.startsWith('/admin')) return '/admin'
  if (candidate.startsWith('//') || candidate.startsWith('/admin/login')) return '/admin'
  return candidate
}

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; expired?: string | string[] }>
}) {
  const session = await getAdminSession()
  if (session) redirect('/admin')

  const params = await searchParams
  const nextPath = safeAdminNextPath(params.next)
  const configured = isAdminConfigured()
  const expired = params.expired === '1'

  return (
    <main className="screen-enter relative flex min-h-dvh flex-col overflow-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-secondary via-secondary/70 to-transparent"
      />

      <div className="absolute end-4 top-4 z-20 sm:end-6 sm:top-6">
        <LanguageToggle />
      </div>

      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10 sm:px-6">
        <div className="flex justify-center">
          <BrandLockup href="/" size="lg" />
        </div>

        <div className="mt-7 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-secondary px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
            <ShieldCheck className="size-3.5" aria-hidden />
            Admin console
          </p>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground text-balance">
            Sign in as administrator
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            Use the admin email and password configured for this deployment.
          </p>

          {expired ? (
            <div className="mt-5">
              <FormMessage tone="info">
                Your admin session ended. Sessions last up to 1 hour for security — sign in again to continue.
              </FormMessage>
            </div>
          ) : null}

          <div className="mt-6">
            {configured ? (
              <AdminLoginForm nextPath={nextPath} />
            ) : (
              <FormMessage tone="info">
                Admin login is not set up yet. Add <span className="font-bold text-foreground">ADMIN_EMAIL</span> and{' '}
                <span className="font-bold text-foreground">ADMIN_PASSWORD</span> to the project environment, then reload
                this page.
              </FormMessage>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link href="/" className="font-bold text-primary hover:underline">
            Back to Kahan Hai?
          </Link>
        </p>
      </div>
    </main>
  )
}
