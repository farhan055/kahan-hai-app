import type { Metadata } from 'next'

export const SITE_ORIGIN = 'https://v0-kahanhai.vercel.app'
export const SOCIAL_IMAGE = '/images/logo-full.webp'
export const HOME_TITLE = 'Kahan Hai? — Dhoondhna choro. KAHAN HAI SE POUCHO!'
export const HOME_DESCRIPTION =
  'Kahan Hai? helps you organize household items, remember where you stored them, and find them quickly. Dhoondhna choro. KAHAN HAI SE POUCHO!'

export function canonicalUrl(path: string) {
  return path === '/' ? SITE_ORIGIN : new URL(path, SITE_ORIGIN).toString()
}

export function publicPageMetadata(title: string, description: string, path: string): Metadata {
  const url = canonicalUrl(path)
  const isHome = path === '/'
  const shareTitle = isHome ? HOME_TITLE : `${title} · Kahan Hai?`

  return {
    title: isHome ? { absolute: HOME_TITLE } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: shareTitle,
      description,
      url,
      siteName: 'Kahan Hai?',
      type: 'website',
      images: [{ url: SOCIAL_IMAGE, alt: 'Kahan Hai? — household item finder' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description,
      images: [{ url: SOCIAL_IMAGE, alt: 'Kahan Hai? — household item finder' }],
    },
  }
}
