import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import { Inter, Noto_Sans_Arabic } from 'next/font/google'
import { LanguageProvider } from '@/components/i18n/language-provider'
import { NativeAdBanner } from '@/components/native/native-ad-banner'
import { NativeAppBridge } from '@/components/native/native-app-bridge'
import { ServiceWorkerRegister } from '@/components/pwa/service-worker-register'
import { PressFeedback } from '@/components/ui/press-feedback'
import { LOCALE_COOKIE, localeDir, normalizeLocale } from '@/lib/i18n/locale'
import { HOME_DESCRIPTION, HOME_TITLE, SITE_ORIGIN, SOCIAL_IMAGE } from '@/lib/seo'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const urdu = Noto_Sans_Arabic({
  subsets: ['arabic'],
  variable: '--font-urdu-src',
  display: 'swap',
})

const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim()

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: HOME_TITLE,
    template: '%s · Kahan Hai?',
  },
  description: HOME_DESCRIPTION,
  applicationName: 'Kahan Hai?',
  generator: 'v0.app',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    title: 'Kahan Hai?',
    capable: true,
    statusBarStyle: 'default',
  },
  formatDetection: { telephone: false },
  verification: googleSiteVerification ? { google: googleSiteVerification } : undefined,
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: SITE_ORIGIN,
    siteName: 'Kahan Hai?',
    type: 'website',
    images: [{ url: SOCIAL_IMAGE, alt: 'Kahan Hai? — household item finder' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [{ url: SOCIAL_IMAGE, alt: 'Kahan Hai? — household item finder' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light',
  themeColor: '#1769F5',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const cookieStore = await cookies()
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value)

  return (
    <html
      lang={locale}
      dir={localeDir(locale)}
      data-locale={locale}
      className={`${inter.variable} ${urdu.variable} bg-background`}
    >
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <LanguageProvider initialLocale={locale}>
          {children}
          <PressFeedback />
          <ServiceWorkerRegister />
          <NativeAppBridge />
          <NativeAdBanner />
          {process.env.NODE_ENV === 'production' && <Analytics />}
        </LanguageProvider>
      </body>
    </html>
  )
}