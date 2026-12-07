import type { Metadata } from "next";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_TAGLINE, SITE_DESCRIPTION, SITE_URL } from "@/lib/site";
import { generateOrganizationSchema, generateWebSiteSchema } from "@/lib/schema";
import { languageAlternates } from "@/i18n/alternates";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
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

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params?: Promise<{ lang?: string }>;
}) {
  const { lang } = (await params) ?? {};
  const orgSchema = generateOrganizationSchema();
  const webSiteSchema = generateWebSiteSchema();

  return (
    <html
      lang={lang ?? 'en'}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#ffffff" />
        {/* Google AdSense verification (pub-9961398183326941) */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9961398183326941"
          crossOrigin="anonymous"
        />
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-WNBP3XSD"
          strategy="afterInteractive"
        />
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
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
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
