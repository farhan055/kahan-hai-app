import type { Metadata } from 'next'
import Link from 'next/link'
import { Bell } from 'lucide-react'
import { DeviceNotificationsCard } from '@/components/settings/device-notifications-card'
import { NotificationPreferencesForm } from '@/components/settings/notification-preferences-form'
import { buttonVariants } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Notifications',
  description:
    'Choose which emails Kahan Hai? sends you about product updates, the Privacy Policy and the Terms of Service, and manage optional browser alerts on this device.',
}

export default async function NotificationsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return (
      <div className="fade-up mx-auto flex w-full max-w-3xl flex-col gap-5">
        <header>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Choose which emails Kahan Hai? sends you, and control optional browser alerts on this device.
          </p>
        </header>

        <section className="flex flex-col items-start gap-4 rounded-3xl border border-border bg-card p-6 shadow-soft">
          <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-primary">
            <Bell className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-foreground">Sign in to manage emails</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Email notifications are tied to your Kahan Hai? account. Guest mode keeps everything on this device and
              doesn&apos;t send any emails. Log in to choose what lands in your inbox.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <Link href="/auth/login" className={cn(buttonVariants(), 'h-11 rounded-2xl px-5 font-bold')}>
              Log in
            </Link>
            <Link
              href="/auth/sign-up"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-11 rounded-2xl border-border bg-card px-5 font-bold text-foreground hover:bg-muted',
              )}
            >
              Create an account
            </Link>
          </div>
        </section>

        <DeviceNotificationsCard />
      </div>
    )
  }

  const { data } = await supabase
    .from('notification_preferences')
    .select('product_updates, policy_updates, terms_updates, updated_at')
    .eq('user_id', user.id)
    .maybeSingle()

  return (
    <div className="fade-up mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Notifications</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          Pick what lands in your inbox and whether this device shows browser alerts — you can change this anytime.
        </p>
      </header>

      <NotificationPreferencesForm
        email={user.email ?? ''}
        updatedAt={data?.updated_at ?? null}
        initial={{
          productUpdates: data?.product_updates ?? true,
          policyUpdates: data?.policy_updates ?? true,
          termsUpdates: data?.terms_updates ?? true,
        }}
      />

      <DeviceNotificationsCard />
    </div>
  )
}
