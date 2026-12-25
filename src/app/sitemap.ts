import type { MetadataRoute } from 'next';
import { COLLECTIONS } from '@/lib/collections';
import { getDb, initDb } from '@/lib/db';

// Crawlers (Googlebot etc.) hit /sitemap.xml far more often than a normal page,
// so cache this for an hour instead of querying Turso on every request.
export const revalidate = 3600;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://billy-store.vercel.app';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = ['', ...COLLECTIONS.map(c => `/${c.slug}`), '/products', '/about', '/faq'].map(path => ({
    url: `${SITE_URL}${path}`,
  }));

  // A DB failure throws: Next keeps the last good sitemap instead of caching one without products for an hour
  await initDb();
  const result = await getDb().execute('SELECT id, updated_at FROM products WHERE deleted_at IS NULL');
  const productRoutes: MetadataRoute.Sitemap = result.rows.map(r => ({
    url: `${SITE_URL}/products/${r['id']}`,
    lastModified: String(r['updated_at'] ?? '').slice(0, 10) || undefined, // YYYY-MM-DD is a valid W3C date
  }));
  return [...staticRoutes, ...productRoutes];
}
