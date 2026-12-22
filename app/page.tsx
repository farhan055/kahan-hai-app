import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { SplashScreen } from '@/components/splash/splash-screen'
import { GUEST_COOKIE } from '@/lib/auth/guest'
import { publicPageMetadata, SITE_ORIGIN } from '@/lib/seo'
import { createClient } from '@/lib/supabase/server'

const DESCRIPTION =
  'Kahan Hai? remembers where every household item is kept. Save a photo, room and exact location for your cheezein, then find them in seconds — even offline.'

export const metadata: Metadata = publicPageMetadata(
  'Kahan Hai? — Dhoondhna choro, Kahan Hai se poucho!',
  DESCRIPTION,
  '/',
)

export default async function SplashPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const cookieStore = await cookies()
  const isGuest = cookieStore.get(GUEST_COOKIE)?.value === '1'

  const softwareApplication = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Kahan Hai?',
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Any',
    description: DESCRIPTION,
    url: SITE_ORIGIN,
    image: `${SITE_ORIGIN}/images/logo-full.webp`,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplication).replace(/</g, '\\u003c') }}
      />
      <SplashScreen nextHref={user || isGuest ? '/home' : '/onboarding'} />
    </>
  )
}
