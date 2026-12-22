import { cookies } from 'next/headers'
import { SplashScreen } from '@/components/splash/splash-screen'
import { GUEST_COOKIE } from '@/lib/auth/guest'
import { createClient } from '@/lib/supabase/server'

export default async function SplashPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const cookieStore = await cookies()
  const isGuest = cookieStore.get(GUEST_COOKIE)?.value === '1'

  return <SplashScreen nextHref={user || isGuest ? '/home' : '/onboarding'} />
}
