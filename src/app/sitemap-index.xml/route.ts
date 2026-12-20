import { generateSitemaps, sitemapSectionLastModified } from '../sitemap';
import { SITE_URL } from '@/lib/site';

/**
 * Sitemap index for the split sitemaps.
 *
 * Next.js `generateSitemaps` builds the four section files
 * (/sitemap/static.xml, /sitemap/tools.xml, /sitemap/guides.xml,
 * /sitemap/locales.xml) but generates NO index file linking them,
 * so /sitemap.xml 404s. This route handler builds that index from
 * the same `generateSitemaps` list, so it always matches the sections.
 * robots.txt points at this URL (/sitemap-index.xml), and
 * public/_redirects 301s /sitemap.xml here for tools that try the
 * conventional path first.
 *
 * Each child now carries a lastmod: the newest real change date inside
 * that section (see sitemap.ts for the date policy), so crawlers can
 * tell which section moved without fetching all four.
 */
export const dynamic = 'force-static';

export async function GET() {
  const ids = await generateSitemaps();
  const items = ids
    .map(({ id }) => {
      const lastModified = sitemapSectionLastModified(id);
      const lastmod = lastModified ? `<lastmod>${lastModified.toISOString()}</lastmod>` : '';
      return `<sitemap><loc>${SITE_URL}/sitemap/${id}.xml</loc>${lastmod}</sitemap>`;
    })
    .join('');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items}</sitemapindex>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
