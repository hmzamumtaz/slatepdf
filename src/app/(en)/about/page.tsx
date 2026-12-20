import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield, Lock, BookOpenText, Mail } from 'lucide-react';
import { SITE_NAME, SITE_STANDARD_DESCRIPTION, SITE_URL } from '@/lib/site';
import { SITE_AUTHOR, PERSON_ID } from '@/lib/author';
import { ORG_ID, WEBSITE_ID } from '@/lib/schema';

export const metadata: Metadata = {
  // Plain title: the root template appends the brand.
  title: 'About',
  description: SITE_STANDARD_DESCRIPTION,
  alternates: { canonical: '/about' },
  openGraph: {
    type: 'website',
    title: `About ${SITE_NAME}`,
    description: SITE_STANDARD_DESCRIPTION,
    url: '/about',
    siteName: SITE_NAME,
    images: [{ url: `${SITE_URL}/og-home.png`, width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: 'summary', title: `About ${SITE_NAME}`, description: SITE_STANDARD_DESCRIPTION },
};

export default function AboutPage() {
  const aboutSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: `About ${SITE_NAME}`,
    url: `${SITE_URL}/about`,
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: { '@id': ORG_ID },
  };

  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': PERSON_ID,
    name: SITE_AUTHOR.name,
    jobTitle: SITE_AUTHOR.role,
    description: SITE_AUTHOR.bio,
    url: `${SITE_URL}/about`,
    sameAs: SITE_AUTHOR.sameAs,
    knowsAbout: ['PDF', 'Document management', 'File formats', 'Digital signatures', 'Prepress'],
    worksFor: { '@id': ORG_ID },
  };

  return (
    <div className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">About {SITE_NAME}</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground mb-4">
          A free PDF toolkit that never touches your files
        </h1>
        <p className="text-lg text-gray-600 leading-relaxed mb-6">
          {SITE_STANDARD_DESCRIPTION} Merge, split, compress, convert, sign, redact, OCR and
          edit PDFs without an account, a watermark or a paid tier. See{' '}
          <Link href="/pricing" className="font-medium underline underline-offset-2">pricing</Link>{' '}
          for the full answer on cost. If you run a website of your own, you can{' '}
          <Link href="/embed" className="font-medium underline underline-offset-2">add SlatePDF to your site</Link>{' '}
          with a free badge that gives your visitors the same tools.
        </p>

        <div className="mb-12 rounded-2xl border border-border bg-gray-50 p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-foreground mb-3">Which SlatePDF is this?</h2>
          <p className="text-[17px] leading-[1.75] text-gray-700 mb-4">
            SlatePDF at slatepdf.space is a free web toolkit that runs in your browser. It is
            not the iOS scanner app sold under a similar name by another publisher, and it has
            no subscription, premium pass or in-app purchase. If a price is quoted for
            SlatePDF, it is not describing this site: every tool here costs 0 USD.
          </p>
          <p className="text-[17px] leading-[1.75] text-gray-700">
            The name is written SlatePDF, one word. You may also see the spaced spelling
            Slate PDF in older mentions; both refer to this site, slatepdf.space.
          </p>
        </div>

        <div className="mb-12" id="hamza-m">
          <h2 className="text-2xl font-bold text-foreground mb-4">Who writes our guides</h2>
          <div className="rounded-2xl border border-border bg-gray-50 p-6 sm:p-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-full bg-black text-white flex items-center justify-center font-bold text-xl shrink-0">
                {SITE_AUTHOR.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
              </div>
              <div>
                <p className="font-bold text-foreground text-lg">{SITE_AUTHOR.name}</p>
                <p className="text-sm text-muted-foreground">{SITE_AUTHOR.role}</p>
              </div>
            </div>
            <p className="text-[17px] leading-[1.75] text-gray-700">{SITE_AUTHOR.bio}</p>
            <p className="text-[17px] leading-[1.75] text-gray-700 mt-4">
              Every guide on this site is written from direct experience with the tools and
              workflows described. Where a method has real trade-offs, such as file size
              limits, quality loss, or when a document will not compress as hoped, we say
              so plainly instead of pretending there is a magic fix.
            </p>
            <p className="text-[17px] leading-[1.75] text-gray-700 mt-4">
              You can verify Hamza M. on{' '}
              <a href="https://www.linkedin.com/in/m-hamza-mumtaz" target="_blank" rel="noopener" className="font-medium underline underline-offset-2">LinkedIn</a>.
              Guides are written and reviewed by the same person, so a Reviewed date means
              the steps were re-tested against the current tools. It does not mean a
              separate fact-checker was involved.
            </p>
          </div>
        </div>

        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-4">Our editorial standards</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl border border-border bg-white">
              <BookOpenText className="w-5 h-5 text-foreground mb-3" />
              <h3 className="font-semibold text-foreground mb-1">Experience first</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Guides are written by someone who has actually done the task, and call out
                honest limits rather than overselling.
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-border bg-white">
              <Shield className="w-5 h-5 text-foreground mb-3" />
              <h3 className="font-semibold text-foreground mb-1">Reviewed, not copied</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Articles carry a Reviewed date. That is when the author last re-tested the
                steps against the current tools and corrected anything that had changed.
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-border bg-white">
              <Lock className="w-5 h-5 text-foreground mb-3" />
              <h3 className="font-semibold text-foreground mb-1">Private by default</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Our processing runs in your browser. The only exception is the optional
                Translate tool, which contacts an online translation service by design.
              </p>
            </div>
          </div>
        </div>

        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-4">Corrections policy</h2>
          <p className="text-[17px] leading-[1.75] text-gray-700 mb-4">
            If a guide or tool page is wrong, out of date or unclear, tell us through the{' '}
            <Link href="/contact" className="font-medium underline underline-offset-2">contact page</Link>{' '}
            with the page address and the claim you are querying. We check the claim against
            the live tool, fix the page if it is wrong, and update its Reviewed date. Where
            a correction changes the advice in a guide, the guide itself says what changed.
            We do not quietly rewrite a claim and leave the old date on it.
          </p>
        </div>

        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-4">Privacy, plainly</h2>
          <p className="text-[17px] leading-[1.75] text-gray-700 mb-4">
            Files passed through the vast majority of our tools are processed locally in your
            browser and never leave your device. We do not require an account, we do not sell
            data, and the only online dependency is the optional Translate tool. You can read
            the full details in our <Link href="/privacy" className="font-medium underline underline-offset-2">privacy policy</Link>.
          </p>
        </div>

        <div className="rounded-2xl bg-black text-white p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <Mail className="w-6 h-6 text-gray-300 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-lg font-bold mb-1">Questions or corrections?</h3>
              <p className="text-gray-300 leading-relaxed">
                If you spot something inaccurate or want to suggest a guide, use the{' '}
                <Link href="/contact" className="text-white font-medium underline underline-offset-2">contact page</Link>{' '}
                or email <a href="mailto:danielwilson6171@gmail.com" className="text-white font-medium underline underline-offset-2">danielwilson6171@gmail.com</a>.
                Messages are read by a person. We aim to reply within three working days,
                although that is a target rather than a guarantee.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            ← Explore all PDF guides
          </Link>
        </div>
      </div>
    </div>
  );
}
