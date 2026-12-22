import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Kahan Hai? — Dhoondhna choro, KAHAN HAI SE POUCHO!',
    template: '%s · Kahan Hai?',
  },
  description:
    'Kahan Hai? remembers where every household item is kept. Save a photo, room and location for your things, then find them in seconds.',
  applicationName: 'Kahan Hai?',
  generator: 'v0.app',
  appleWebApp: {
    title: 'Kahan Hai?',
    capable: true,
    statusBarStyle: 'default',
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
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
