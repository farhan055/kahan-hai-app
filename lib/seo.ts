import type { Metadata } from 'next'

export const SITE_ORIGIN = 'https://v0-kahanhai.vercel.app'
export const SOCIAL_IMAGE = '/images/logo-full.webp'

export function publicPageMetadata(title: string, description: string, path: string): Metadata {
  const url = new URL(path, SITE_ORIGIN)
  const pageTitle = `${title} · Kahan Hai?`

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: pageTitle,
      description,
      url,
      siteName: 'Kahan Hai?',
      type: 'website',
      images: [{ url: SOCIAL_IMAGE, alt: 'Kahan Hai? — household item finder' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description,
      images: [{ url: SOCIAL_IMAGE, alt: 'Kahan Hai? — household item finder' }],
    },
  }
}
