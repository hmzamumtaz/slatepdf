import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { ORG_ID, WEBSITE_ID } from '@/lib/schema';

export const metadata: Metadata = {
  title: `Add ${SITE_NAME} to your site`,
  description: `Put the free ${SITE_NAME} badge on your site and give your visitors 60 free PDF tools that run entirely in their browser. No sign-up, no uploads, no watermark.`,
  alternates: { canonical: '/embed' },
  openGraph: {
    type: 'website',
    title: `Add ${SITE_NAME} to your site`,
    description: `Give your visitors 60 free PDF tools that run entirely in the browser. Paste one small badge on your site.`,
    url: '/embed',
    siteName: SITE_NAME,
    images: [{ url: `${SITE_URL}/og-home.png`, width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: 'summary', title: `Add ${SITE_NAME} to your site`, description: 'One small badge, 60 free PDF tools for your visitors.' },
};

const LIGHT_BADGE = `<a href="https://slatepdf.space/" style="display:inline-flex;align-items:center;gap:8px;background:#ffffff;border:1px solid #e5e7eb;border-radius:9999px;padding:6px 14px 6px 6px;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:14px;font-weight:600;color:#111827;text-decoration:none;line-height:1;"><span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:9999px;background:#111827;color:#ffffff;font-size:13px;font-weight:700;">S</span>Free PDF tools by SlatePDF</a>`;

const DARK_BADGE = `<a href="https://slatepdf.space/" style="display:inline-flex;align-items:center;gap:8px;background:#111827;border:1px solid #374151;border-radius:9999px;padding:6px 14px 6px 6px;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:14px;font-weight:600;color:#f9fafb;text-decoration:none;line-height:1;"><span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:9999px;background:#ffffff;color:#111827;font-size:13px;font-weight:700;">S</span>Free PDF tools by SlatePDF</a>`;

export default function EmbedPage() {
  const pageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `Add ${SITE_NAME} to your site`,
    url: `${SITE_URL}/embed`,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': ORG_ID },
  };

  return (
    <div className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }} />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">For site owners</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground mb-4">
          Add SlatePDF to your site
        </h1>
        <p className="text-lg text-gray-600 leading-relaxed mb-4">
          Your visitors often need to merge two PDFs, shrink a file before emailing it, or turn a
          scan into a searchable document. {SITE_NAME} gives them 60 free PDF tools that run
          entirely in the browser. Nothing is uploaded, no account is needed, and there is no
          watermark.
        </p>
        <p className="text-lg text-gray-600 leading-relaxed mb-10">
          Paste the badge below anywhere on your site and your readers get one-click access to
          those tools. It is a plain link: no JavaScript, no tracking, and no images to host.
          Pick the version that fits your design, light for light sites and dark for dark sites.
        </p>

        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-4">Light badge</h2>
          <div className="rounded-2xl border border-border bg-white p-6 sm:p-8 mb-4">
            <div dangerouslySetInnerHTML={{ __html: LIGHT_BADGE }} />
          </div>
          <pre className="rounded-2xl bg-gray-950 text-gray-100 text-sm leading-relaxed p-5 overflow-x-auto whitespace-pre">
            <code>{LIGHT_BADGE}</code>
          </pre>
        </div>

        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-4">Dark badge</h2>
          <div className="rounded-2xl border border-border bg-gray-950 p-6 sm:p-8 mb-4">
            <div dangerouslySetInnerHTML={{ __html: DARK_BADGE }} />
          </div>
          <pre className="rounded-2xl bg-gray-950 text-gray-100 text-sm leading-relaxed p-5 overflow-x-auto whitespace-pre">
            <code>{DARK_BADGE}</code>
          </pre>
        </div>

        <p className="text-[17px] leading-[1.75] text-gray-700">
          The badge links to {SITE_URL} with the text &ldquo;Free PDF tools by SlatePDF&rdquo;. You
          are free to use it on any site. Questions? See the{' '}
          <Link href="/about" className="font-medium underline underline-offset-2">about page</Link>{' '}
          or browse all{' '}
          <Link href="/tools" className="font-medium underline underline-offset-2">60 tools</Link>.
        </p>
      </div>
    </div>
  );
}
