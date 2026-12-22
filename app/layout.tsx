import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { ServiceWorkerRegister } from '@/components/pwa/service-worker-register'
import { SITE_ORIGIN, SOCIAL_IMAGE } from '@/lib/seo'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const DESCRIPTION =
  'Kahan Hai? remembers where every household item is kept. Save a photo, room and exact location for your cheezein, then find them in seconds — even offline.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  alternates: { canonical: '/' },
  title: {
    default: 'Kahan Hai? — Dhoondhna choro, KAHAN HAI SE POUCHO!',
    template: '%s · Kahan Hai?',
  },
  description: DESCRIPTION,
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
  openGraph: {
    title: 'Kahan Hai? — Dhoondhna choro, Kahan Hai se poucho!',
    description: DESCRIPTION,
    url: SITE_ORIGIN,
    siteName: 'Kahan Hai?',
    type: 'website',
    images: [{ url: SOCIAL_IMAGE, alt: 'Kahan Hai? — household item finder' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kahan Hai? — Dhoondhna choro, Kahan Hai se poucho!',
    description: DESCRIPTION,
    images: [{ url: SOCIAL_IMAGE, alt: 'Kahan Hai? — household item finder' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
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
        <ServiceWorkerRegister />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
