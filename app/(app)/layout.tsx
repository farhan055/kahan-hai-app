import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/app-shell/app-shell'
import { AppDataProvider } from '@/components/providers/app-data-provider'
import { GUEST_COOKIE } from '@/lib/auth/guest'
import { USER_SESSION_COOKIE, verifyUserSessionToken } from '@/lib/auth/session-policy'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  robots: { index: false, follow: false, noarchive: true },
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const cookieStore = await cookies()
  const isGuest = cookieStore.get(GUEST_COOKIE)?.value === '1'

  if (user && !verifyUserSessionToken(cookieStore.get(USER_SESSION_COOKIE)?.value, user.id)) {
    redirect('/auth/login?expired=1')
  }

  if (!user && !isGuest) redirect('/auth/login')

  const metadata = (user?.user_metadata ?? {}) as { first_name?: unknown; last_name?: unknown }
  const firstName = typeof metadata.first_name === 'string' ? metadata.first_name : ''
  const lastName = typeof metadata.last_name === 'string' ? metadata.last_name : ''

  return (
    <AppDataProvider
      mode={user ? 'cloud' : 'guest'}
      user={user ? { id: user.id, email: user.email ?? '', firstName, lastName } : null}
    >
      <AppShell>{children}</AppShell>
    </AppDataProvider>
  )
}
