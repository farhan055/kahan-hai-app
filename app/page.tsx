import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { SplashScreen } from '@/components/splash/splash-screen'
import { GUEST_COOKIE } from '@/lib/auth/guest'
import { HOME_DESCRIPTION, HOME_TITLE, publicPageMetadata, SITE_ORIGIN } from '@/lib/seo'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = publicPageMetadata(HOME_TITLE, HOME_DESCRIPTION, '/')

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      name: 'Kahan Hai?',
      url: SITE_ORIGIN,
      description: HOME_DESCRIPTION,
      inLanguage: 'en',
    },
    {
      '@type': 'WebApplication',
      '@id': `${SITE_ORIGIN}/#webapplication`,
      name: 'Kahan Hai?',
      url: SITE_ORIGIN,
      description: HOME_DESCRIPTION,
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Any',
      image: `${SITE_ORIGIN}/images/logo-full.webp`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
  ],
}

export default async function SplashPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const cookieStore = await cookies()
  const isGuest = cookieStore.get(GUEST_COOKIE)?.value === '1'

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
      />
      <SplashScreen nextHref={user || isGuest ? '/home' : '/onboarding'} />
    </>
  )
}
