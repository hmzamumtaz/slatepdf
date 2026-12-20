import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, Wrench, BookOpenText } from 'lucide-react';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { ORG_ID, WEBSITE_ID } from '@/lib/schema';

const CONTACT_EMAIL = 'danielwilson6171@gmail.com';

export const metadata: Metadata = {
  // Plain title: the root template appends "| Slate PDF".
  title: 'Contact',
  description:
    `Contact ${SITE_NAME} about a tool problem, a correction to a guide, or a guide you would like to see. Email ${CONTACT_EMAIL}.`,
  alternates: { canonical: '/contact' },
  openGraph: {
    type: 'website',
    title: `Contact | ${SITE_NAME}`,
    description: `Questions, corrections and guide suggestions for ${SITE_NAME}.`,
    url: '/contact',
    siteName: SITE_NAME,
    images: [{ url: `${SITE_URL}/og-home.png`, width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Contact | ${SITE_NAME}`,
    description: `Questions, corrections and guide suggestions for ${SITE_NAME}.`,
  },
};

export default function ContactPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: `Contact | ${SITE_NAME}`,
    url: `${SITE_URL}/contact`,
    inLanguage: 'en',
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: {
      '@id': ORG_ID,
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: CONTACT_EMAIL,
        areaServed: 'Worldwide',
        availableLanguage: 'English',
      },
    },
  };

  return (
    <div className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Contact</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground mb-4">
          Contact {SITE_NAME}
        </h1>
        <p className="text-lg text-gray-600 leading-relaxed mb-10">
          Email is the way to reach us. There is no phone line, live chat or support
          ticket system, so please use the address below and include enough detail for
          us to reproduce the problem or check the claim.
        </p>

        <div className="rounded-2xl bg-black text-white p-6 sm:p-8 mb-12">
          <div className="flex items-start gap-4">
            <Mail className="w-6 h-6 text-gray-300 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-bold mb-1">Email us</h2>
              <p className="text-gray-300 leading-relaxed">
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-white font-medium underline underline-offset-2">
                  {CONTACT_EMAIL}
                </a>
              </p>
              <p className="text-gray-300 leading-relaxed mt-2">
                Messages are read by a person. We aim to reply within three working
                days. That is a target rather than a guarantee, and some messages, such
                as a correction that needs testing, can take longer to close out.
                Support is in English.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-8 text-[17px] leading-[1.75] text-gray-700">
          <section>
            <h2 className="text-xl font-bold text-foreground mb-2 flex items-center gap-2">
              <Wrench className="w-5 h-5" /> A tool is not working
            </h2>
            <p>
              Tell us which tool you used, what you expected to happen, what happened
              instead, and which browser and device you were on. If an error message
              appeared, quote it exactly. Please do not attach confidential documents
              or send passwords: the tools run on your device, and we do not need your
              file to investigate. A small test file that shows the same problem is
              welcome if it contains nothing private.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-2 flex items-center gap-2">
              <BookOpenText className="w-5 h-5" /> Corrections and guide suggestions
            </h2>
            <p>
              If a guide or tool page is wrong, out of date or unclear, send the page
              address and the claim you are querying. We check it against the live
              tool, fix the page if it is wrong, and update its Reviewed date. Where a
              correction changes the advice, the guide says what changed. You can read
              the full policy, and who writes the guides, on the{' '}
              <Link href="/about" className="font-medium underline underline-offset-2">About page</Link>.
              Suggestions for new guides are welcome too, especially tasks you had to
              solve the hard way.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-2">What happens to your email</h2>
            <p>
              Your message and address are used only to reply to you and to fix the
              issue you raised. We do not add you to a mailing list. The{' '}
              <Link href="/privacy" className="font-medium underline underline-offset-2">privacy policy</Link>{' '}
              covers the site itself, and{' '}
              <Link href="/verify-no-upload" className="font-medium underline underline-offset-2">this page</Link>{' '}
              shows how to check that your files are never uploaded.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
