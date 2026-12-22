import type { ReactNode } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/app-shell/app-shell'
import { AppDataProvider } from '@/components/providers/app-data-provider'
import { GUEST_COOKIE } from '@/lib/auth/guest'
import { createClient } from '@/lib/supabase/server'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const cookieStore = await cookies()
  const isGuest = cookieStore.get(GUEST_COOKIE)?.value === '1'

  if (!user && !isGuest) redirect('/auth/login')

  return (
    <AppDataProvider
      mode={user ? 'cloud' : 'guest'}
      user={user ? { id: user.id, email: user.email ?? '' } : null}
    >
      <AppShell>{children}</AppShell>
    </AppDataProvider>
  )
}
