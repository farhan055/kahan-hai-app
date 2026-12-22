import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { WelcomeScreen } from '@/components/welcome/welcome-screen'
import { GUEST_COOKIE } from '@/lib/auth/guest'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Welcome',
  description: 'Start using Kahan Hai? without an account — your things stay on your device.',
}

export default async function WelcomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const cookieStore = await cookies()

  if (user || cookieStore.get(GUEST_COOKIE)?.value === '1') redirect('/home')

  return <WelcomeScreen />
}
