import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

/** Public pages are indexable; the operator workspace, sign-in and API are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/app', '/api', '/login', '/drill-fixture'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
