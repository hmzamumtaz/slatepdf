import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DeferredThirdParty from '@/components/DeferredThirdParty';
import { getNav } from '@/i18n/nav';
import { generateOrganizationSchema, generateWebSiteSchema } from '@/lib/schema';
import { rootMetadata } from '@/lib/root-metadata';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = rootMetadata;

/**
 * Root layout for the English pages, which keep their original URLs.
 * Renders the <html> element with lang="en".
 */
export default async function EnglishLayout({ children }: { children: React.ReactNode }) {
  const nav = await getNav('en');
  const orgSchema = generateOrganizationSchema();
  const webSiteSchema = generateWebSiteSchema();

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#ffffff" />
        {/* AdSense publisher verification stays in the static HTML, together
            with /ads.txt. The adsbygoogle.js and gtm.js scripts themselves
            load late, from DeferredThirdParty (idle or first interaction),
            so they no longer compete with first paint. */}
        <meta name="google-adsense-account" content="ca-pub-9961398183326941" />
        {/* Tiny eager stub only: queues gtag/dataLayer events fired before
            GTM arrives, so tool events are not lost while GTM is deferred. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());",
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteSchema) }}
        />
        <Header nav={nav} />
        <main className="flex-1">{children}</main>
        <Footer nav={nav} />
        <DeferredThirdParty />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
