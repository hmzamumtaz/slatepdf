import type { Metadata } from 'next';
import { SITE_NAME, SITE_TAGLINE, SITE_DESCRIPTION, SITE_URL } from '@/lib/site';
import { languageAlternates } from '@/i18n/alternates';

/**
 * Default metadata shared by the English and locale root layouts.
 * Moved here from src/app/layout.tsx when the root layouts were split per
 * locale so each locale page can render its own <html lang>. All values are
 * unchanged, including the toolradar-verify meta.
 */
export const rootMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    'pdf tools', 'merge pdf', 'split pdf', 'compress pdf', 'edit pdf',
    'sign pdf', 'convert pdf', 'pdf editor', 'pdf compressor', 'free pdf tools',
    'online pdf editor', 'pdf to word', 'word to pdf', 'pdf to jpg', 'jpg to pdf',
    'protect pdf', 'unlock pdf', 'rotate pdf', 'add watermark', 'pdf to excel',
  ],
  verification: {
    google: 'Hvb5bTrA4ZW9NqtbgrZMqJBkKencFn9NE8hOKR8XAnU',
    other: {
      'p:domain_verify': 'ef1ccaaba4d29161002a4877b7b8fc33',
      'toolradar-verify': 'toolradar-verify-nVmm3_AmZLWXoOXJLkjMM-',
    },
  },
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  // The homepage is a client component, so its hreflang set lives here.
  alternates: { canonical: '/', languages: languageAlternates({ kind: 'home' }) },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: '/',
    images: [
      {
        url: `${SITE_URL}/og-home.png`,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — Free PDF Toolkit`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [`${SITE_URL}/og-home.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};
