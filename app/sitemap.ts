import type { MetadataRoute } from 'next'
import { SITE_ORIGIN } from '@/lib/seo'

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()
  const pages = [
    { path: '/', changeFrequency: 'weekly' as const, priority: 1 },
    { path: '/onboarding', changeFrequency: 'monthly' as const, priority: 0.9 },
    { path: '/contact', changeFrequency: 'monthly' as const, priority: 0.7 },
    { path: '/privacy-policy', changeFrequency: 'yearly' as const, priority: 0.3 },
    { path: '/terms-of-service', changeFrequency: 'yearly' as const, priority: 0.3 },
  ]

  return pages.map(({ path, changeFrequency, priority }) => ({
    url: new URL(path, SITE_ORIGIN).toString(),
    lastModified,
    changeFrequency,
    priority,
  }))
}
