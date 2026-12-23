import type { MetadataRoute } from 'next'
import { SITE_ORIGIN } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/auth/',
        '/home',
        '/categories',
        '/favourites',
        '/items/',
        '/rooms',
        '/search',
        '/recent',
        '/notifications',
        '/settings',
        '/admin/',
        '/api/',
        '/offline',
      ],
    },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
    host: SITE_ORIGIN,
  }
}
