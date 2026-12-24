import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { NativeAdBanner } from '@/components/native/native-ad-banner'
import { NativeAppBridge } from '@/components/native/native-app-bridge'
import { ServiceWorkerRegister } from '@/components/pwa/service-worker-register'
import { PressFeedback } from '@/components/ui/press-feedback'
import { HOME_DESCRIPTION, HOME_TITLE, SITE_ORIGIN, SOCIAL_IMAGE } from '@/lib/seo'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${inter.variable} bg-background`}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        {children}
        <PressFeedback />
        <ServiceWorkerRegister />
        <NativeAppBridge />
        <NativeAdBanner />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
