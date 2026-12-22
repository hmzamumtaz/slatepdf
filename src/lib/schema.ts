import { SITE_NAME, SITE_STANDARD_DESCRIPTION, SITE_TAGLINE, SITE_URL } from './site';
import { SITE_AUTHOR, SITE_EMAIL, PERSON_ID } from './author';
import { ALL_LOCALES } from '@/i18n/config';

/**
 * Stable node ids. Every page's structured data points at the same
 * Organization and WebSite nodes, so search and answer engines resolve
 * "SlatePDF" to one entity rather than a loose name on each page.
 */
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const APP_ID = `${SITE_URL}/#softwareapplication`;

/**
 * Verifiable profiles that publish as, or for, SlatePDF. Only profiles
 * confirmed in workspace records are listed; nothing is guessed. The
 * spaced spelling "Slate PDF" is kept as an alternateName below, not as
 * the brand, so older mentions still resolve to this entity.
 */
export const SITE_SAME_AS = [
  'https://www.facebook.com/slatepdf',
  'https://www.pinterest.com/slatepdf/',
  'https://github.com/hmzamumtaz/slatepdf',
  'https://slate-pdf.hashnode.dev',
  'https://dev.to/daniel_wilson_b13115108c6',
  'https://slatepdf.wordpress.com',
  'https://medium.com/@danielwilson6171',
  'https://mywordtopdfconverter.blogspot.com',
];

/** Organization schema, emitted on every page by the root layout. */
export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE_NAME,
    alternateName: ['Slate PDF', 'slatepdf.space'],
    url: SITE_URL,
    logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png`, width: 512, height: 512 },
    slogan: SITE_TAGLINE,
    description: SITE_STANDARD_DESCRIPTION,
    knowsAbout: ['PDF', 'PDF editing', 'PDF conversion', 'PDF compression', 'OCR', 'Electronic signatures', 'Document privacy', 'Client-side file processing'],
    sameAs: SITE_SAME_AS,
    founder: { '@type': 'Person', '@id': PERSON_ID, name: SITE_AUTHOR.name, jobTitle: SITE_AUTHOR.role, url: `${SITE_URL}/about`, sameAs: SITE_AUTHOR.sameAs },
    employee: { '@id': PERSON_ID },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: SITE_EMAIL,
      areaServed: 'Worldwide',
      availableLanguage: 'English',
    },
  };
}

export function generateWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE_NAME,
    alternateName: 'Slate PDF',
    url: SITE_URL,
    description: SITE_STANDARD_DESCRIPTION,
    inLanguage: ALL_LOCALES,
    publisher: { '@id': ORG_ID },
  };
}

/** The WebPage node every page type shares; `extra` adds type-specific fields. */
export function generateWebPageSchema(page: { name: string; description: string; url: string; inLanguage: string; dateModified?: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': page.url,
    name: page.name,
    description: page.description,
    url: page.url,
    inLanguage: page.inLanguage,
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORG_ID },
    ...(page.dateModified ? { dateModified: page.dateModified } : {}),
  };
}

/**
 * HowTo schema mirroring the visible how-to steps on a tool page. Google no
 * longer shows HowTo rich results, but answer engines still read the steps.
 */
export function generateHowToSchema(howTo: { title: string; intro: string; steps: string[] }, url: string, inLanguage: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: howTo.title,
    description: howTo.intro,
    inLanguage,
    estimatedCost: { '@type': 'MonetaryAmount', currency: 'USD', value: '0' },
    tool: { '@type': 'HowToTool', name: `${SITE_NAME} (web browser)` },
    step: howTo.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text, url: `${url}#how-to` })),
  };
}

/**
 * WebPage schema for a tool page. The application node itself is emitted by
 * ToolPageSEO via generateSoftwareApplicationSchema (or the rating variant
 * once a tool has enough genuine votes).
 */
export function generateToolPageSchema(tool: {
  name: string;
  description: string;
  slug: string;
  category: string;
}) {
  return generateWebPageSchema({
    name: `${tool.name} | ${SITE_NAME}`,
    description: tool.description,
    url: `${SITE_URL}/tools/${tool.slug}`,
    inLanguage: 'en',
  });
}

/**
 * SoftwareApplication schema with the tool's real visitor rating. Only call
 * it once the tool has enough genuine votes (see MIN_PUBLIC_VOTES): Google
 * requires aggregateRating for this type, and the figure must match the
 * rating shown on the page.
 */
export function generateToolRatingSchema(
  tool: { name: string; description: string; slug: string },
  rating: { count: number; average: number },
) {
  return {
    '@context': 'https://schema.org',
    '@type': ['SoftwareApplication', 'WebApplication'],
    name: tool.name,
    description: tool.description,
    url: `${SITE_URL}/tools/${tool.slug}`,
    applicationCategory: 'UtilitiesApplication',
    publisher: { '@id': ORG_ID },
    operatingSystem: 'Any (runs in a web browser)',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: rating.average.toFixed(1),
      ratingCount: rating.count,
      bestRating: '5',
      worstRating: '1',
    },
  };
}

/**
 * SoftwareApplication schema: the homepage toolkit node and, via
 * ToolPageSEO, one node per tool page. Price is 0 USD in offers, matching
 * the visible pricing page. No aggregateRating is added here: ratings are
 * only emitted by generateToolRatingSchema once a tool has enough genuine
 * votes, and inventing a figure would be dishonest. Note Google may still
 * flag SoftwareApplication items without a rating in Search Console; that
 * is a rich-result eligibility warning, not a page error, and the explicit
 * price 0 node is what answer engines need to quote the cost correctly.
 */
export function generateSoftwareApplicationSchema(app?: {
  name: string;
  description: string;
  url: string;
}) {
  const isToolkit = !app;
  return {
    '@context': 'https://schema.org',
    '@type': ['SoftwareApplication', 'WebApplication'],
    ...(isToolkit ? { '@id': APP_ID } : {}),
    name: app?.name ?? SITE_NAME,
    ...(isToolkit ? { alternateName: 'Slate PDF' } : {}),
    description: app?.description ?? SITE_STANDARD_DESCRIPTION,
    url: app?.url ?? SITE_URL,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any (runs in a web browser)',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
    publisher: { '@id': ORG_ID },
    ...(isToolkit ? { sameAs: SITE_SAME_AS } : {}),
  };
}

/** Backwards-compatible alias: tool pages now emit SoftwareApplication. */
export function generateWebApplicationSchema(tool: {
  name: string;
  description: string;
  url: string;
}) {
  return generateSoftwareApplicationSchema(tool);
}

/** FAQPage schema for tool pages. */
export function generateFAQSchema(faqs: { q: string; a: string }[]) {
  if (!faqs.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

/** BreadcrumbList schema. */
export function generateBreadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
