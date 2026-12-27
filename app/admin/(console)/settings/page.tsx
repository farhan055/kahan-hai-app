import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { CircleCheck, CircleAlert, KeyRound, Mail, Settings, ShieldCheck } from 'lucide-react'
import { AdminLogoutButton } from '@/components/admin/admin-logout-button'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { getAdminSession } from '@/lib/admin/auth'
import { getEmailConfig } from '@/lib/email/config'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Settings · Admin',
  description: 'Check admin access, sender accounts and environment configuration.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminSettingsPage() {
  const admin = await getAdminSession()
  if (!admin) redirect('/admin/login')

  const config = getEmailConfig()

  const checks: Array<{ label: string; env: string; ok: boolean; detail: string; optional?: boolean }> = [
    {
      label: 'Admin email',
      env: 'ADMIN_EMAIL',
      ok: Boolean(process.env.ADMIN_EMAIL?.trim()),
      detail: 'Email accepted on the admin sign-in page.',
    },
    {
      label: 'Admin password',
      env: 'ADMIN_PASSWORD',
      ok: Boolean(process.env.ADMIN_PASSWORD),
      detail: 'Password checked on every admin sign-in. Changing it signs out existing sessions.',
    },
    {
      label: 'Admin session secret',
      env: 'ADMIN_SESSION_SECRET',
      ok: Boolean(process.env.ADMIN_SESSION_SECRET?.trim()),
      detail: 'Optional. When unset, the session key is derived from the admin credentials.',
      optional: true,
    },
    {
      label: 'Supabase service role key',
      env: 'SUPABASE_SERVICE_ROLE_KEY',
      ok: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      detail: 'Lets the console read accounts, items, support messages and email logs.',
    },
    {
      label: 'No-reply inbox',
      env: 'NOREPLY_EMAIL + NOREPLY_APP_PASSWORD',
      ok: config.noreplyConfigured,
      detail: config.noreplyEmail,
    },
    {
      label: 'Support inbox',
      env: 'SUPPORT_EMAIL + SUPPORT_APP_PASSWORD',
      ok: config.supportConfigured,
      detail: config.supportEmail,
    },
    {
      label: 'Team inbox',
      env: 'TEAM_EMAIL + TEAM_APP_PASSWORD',
      ok: config.teamConfigured,
      detail: config.teamEmail,
    },
  ]

  return (
    <div className="fade-up flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Settings"
        icon={<Settings className="size-3.5" aria-hidden />}
        title="Console settings"
        description="Review the admin sign-in, sender inboxes and environment checks for this deployment."
      />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section aria-labelledby="admin-access-title" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
              <ShieldCheck className="size-5" aria-hidden />
            </span>
            <div>
              <h2 id="admin-access-title" className="text-lg font-extrabold tracking-tight text-foreground">
                Admin access
              </h2>
              <p className="text-sm text-muted-foreground">Signed in with environment credentials.</p>
            </div>
          </div>

          <dl className="mt-5 flex flex-col gap-3">
            <div className="rounded-2xl bg-muted/70 px-4 py-3">
              <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
                Signed in as
              </dt>
              <dd className="mt-1 break-all text-sm font-bold text-foreground">{admin.email}</dd>
            </div>
            <div className="rounded-2xl bg-muted/70 px-4 py-3">
              <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">Method</dt>
              <dd className="mt-1 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                <KeyRound className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span>
                  Credentials saved as <span className="font-bold text-foreground">ADMIN_EMAIL</span> and{' '}
                  <span className="font-bold text-foreground">ADMIN_PASSWORD</span> in the project environment. Sessions
                  are signed, HTTP-only cookies that last 8 hours.
                </span>
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <AdminLogoutButton />
          </div>
        </section>

        <section aria-labelledby="sender-inboxes-title" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
              <Mail className="size-5" aria-hidden />
            </span>
            <div>
              <h2 id="sender-inboxes-title" className="text-lg font-extrabold tracking-tight text-foreground">
                Sender accounts
              </h2>
              <p className="text-sm text-muted-foreground">Accounts used to send app email.</p>
            </div>
          </div>

          <ul className="mt-5 flex flex-col gap-3">
            {[
              {
                label: 'No-reply',
                email: config.noreplyEmail,
                ok: config.noreplyConfigured,
                note: 'Welcome emails, product announcements and tests.',
              },
              {
                label: 'Support',
                email: config.supportEmail,
                ok: config.supportConfigured,
                note: 'Contact alerts, auth emails, Privacy Policy and Terms updates.',
              },
              {
                label: 'Team Kahan Hai?',
                email: config.teamEmail,
                ok: config.teamConfigured,
                note: 'Product announcements and launch updates.',
              },
            ].map((account) => (
              <li key={account.label} className="rounded-2xl border border-border bg-background p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
                      {account.label}
                    </p>
                    <p className="mt-0.5 break-all text-sm font-bold text-foreground">{account.email}</p>
                  </div>
                  <span
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold',
                      account.ok ? 'bg-secondary text-primary-deep' : 'bg-destructive/10 text-destructive',
                    )}
                  >
                    {account.ok ? (
                      <CircleCheck className="size-3.5" aria-hidden />
                    ) : (
                      <CircleAlert className="size-3.5" aria-hidden />
                    )}
                    {account.ok ? 'Configured' : 'Missing password'}
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{account.note}</p>
              </li>
            ))}
          </ul>

          <p className="mt-4 break-all rounded-2xl bg-muted/70 px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
            App URL: <span className="font-bold text-foreground">{config.appUrl}</span>
          </p>
          <p className="mt-3 break-all rounded-2xl bg-muted/70 px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
            The Team Kahan Hai? account uses the fixed address{' '}
            <span className="font-bold text-foreground">{config.teamEmail}</span> unless{' '}
            <span className="font-mono text-[12px] font-bold text-foreground">TEAM_EMAIL</span> overrides it. Only its
            Gmail app password{' '}
            <span className="font-mono text-[12px] font-bold text-foreground">TEAM_APP_PASSWORD</span> is required to
            enable it.
          </p>
        </section>
      </div>

      <section aria-labelledby="env-checks-title" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 id="env-checks-title" className="text-lg font-extrabold tracking-tight text-foreground">
          Environment checks
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          A quick read-only look at the variables the admin console depends on. Values are never shown.
        </p>

        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {checks.map((check) => (
            <li
              key={check.label}
              className={cn(
                'flex items-start gap-3 rounded-2xl border p-4',
                check.ok ? 'border-border bg-background' : 'border-destructive/25 bg-destructive/5',
              )}
            >
              <span
                className={cn(
                  'mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl',
                  check.ok ? 'bg-secondary text-primary' : 'bg-destructive/10 text-destructive',
                )}
              >
                {check.ok ? <CircleCheck className="size-4" aria-hidden /> : <CircleAlert className="size-4" aria-hidden />}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground">
                  {check.label}
                  {check.ok ? (
                    <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-deep">
                      Ready
                    </span>
                  ) : (
                    <span className="ml-2 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive">
                      {check.optional ? 'Optional' : 'Missing'}
                    </span>
                  )}
                </p>
                <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">{check.env}</p>
                <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{check.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
