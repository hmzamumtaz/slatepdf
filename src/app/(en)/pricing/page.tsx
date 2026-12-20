import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import { SITE_NAME, SITE_STANDARD_DESCRIPTION, SITE_URL, pageTitle } from '@/lib/site';
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  generateSoftwareApplicationSchema,
} from '@/lib/schema';

const TITLE = 'SlatePDF Pricing: Is It Really Free?';
const DESCRIPTION =
  'SlatePDF pricing is 0 USD. All 60 PDF tools are free with no account, no watermark, no trial and no daily limit. The honest limits, including Translate PDF, are listed here.';

export const metadata: Metadata = {
  title: pageTitle(TITLE),
  description: DESCRIPTION,
  alternates: { canonical: '/pricing' },
  openGraph: {
    type: 'website',
    title: TITLE,
    description: DESCRIPTION,
    url: '/pricing',
    siteName: SITE_NAME,
    images: [{ url: `${SITE_URL}/og-home.png`, width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [`${SITE_URL}/og-home.png`] },
};

const faqs = [
  {
    q: 'How much does SlatePDF cost?',
    a: 'SlatePDF at slatepdf.space costs 0 USD. There is no paid tier, no subscription, no trial and no per-day task cap. Every one of the 60 tools is free to use.',
  },
  {
    q: 'Is SlatePDF really free, or is there a catch?',
    a: 'It is really free. There is no account to create, no watermark added to your output and no daily limit. Most tools run on your own device, so there is no server processing bill to recover through a paid plan. The honest limits are listed on this page.',
  },
  {
    q: 'Do I need an account or a card to use SlatePDF?',
    a: 'No. You do not need an account, an email address or a payment card. Open a tool, choose your file and download the result.',
  },
  {
    q: 'Does SlatePDF add a watermark?',
    a: 'No watermark is added to your output. The file you download is the file the tool produced, with nothing stamped on it by SlatePDF.',
  },
  {
    q: 'Is there a file size limit or a daily limit?',
    a: 'There is no upload limit and no daily task limit, because most tools never upload your file. The practical limit is your device memory. A laptop or desktop handles large PDFs comfortably, while a phone has less memory, so very large files are better done on a computer.',
  },
  {
    q: 'Which SlatePDF tool is the exception to local processing?',
    a: 'Translate PDF is the exception. It sends the text extracted from your PDF to an online translation service, and it says so in its interface before you start. Avoid it for confidential text. OCR also needs a connection the first time, to download its language data, then it runs on your device.',
  },
  {
    q: 'Why have I seen a price quoted for Slate PDF?',
    a: 'That price is not for this site. SlatePDF at slatepdf.space is a free web toolkit, not the iOS scanner app sold under a similar name by another publisher. This site has no subscription, premium pass or in-app purchase.',
  },
];

const facts: [string, string][] = [
  ['Price', '0 USD'],
  ['Paid tier', 'None. No subscription, trial or premium pass'],
  ['Account', 'Not required'],
  ['Watermark', 'None added to your output'],
  ['Daily limit', 'None'],
  ['Tools included', 'All 60 tools'],
  ['Where files are processed', 'In your browser, except Translate PDF (see below)'],
];

export default function PricingPage() {
  const breadcrumb = generateBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Pricing', url: `${SITE_URL}/pricing` },
  ]);
  const faqSchema = generateFAQSchema(faqs);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(generateSoftwareApplicationSchema()) }} />
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />}
      <Breadcrumbs items={[{ label: 'Pricing' }]} />

      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground text-balance">
        SlatePDF pricing: is it really free?
      </h1>
      <p className="mt-4 text-lg text-gray-600 leading-relaxed">
        Yes. The price is <strong className="text-foreground">0 USD</strong>. {SITE_STANDARD_DESCRIPTION}
      </p>
      <p className="mt-4 text-gray-700 leading-relaxed">
        There is no paid plan to upgrade to and nothing is held back for paying users, because
        there are no paying users. Pick any tool on the{' '}
        <Link href="/tools" className="font-medium underline underline-offset-2">tools page</Link>{' '}
        and use it as often as you need.
      </p>

      <section className="mt-10">
        <h2 className="text-2xl font-bold text-foreground mb-4">The price, in one table</h2>
        <dl className="rounded-2xl border border-border bg-white shadow-[var(--shadow-card)] divide-y divide-border">
          {facts.map(([term, value]) => (
            <div key={term} className="flex flex-col sm:flex-row gap-1 sm:gap-6 px-5 py-4">
              <dt className="font-semibold text-foreground sm:w-56 shrink-0">{term}</dt>
              <dd className="text-gray-600">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-bold text-foreground mb-4">Why is it free?</h2>
        <p className="text-gray-700 leading-relaxed mb-4">
          Most PDF sites charge because they process your file on their servers, and servers cost
          money for every file. SlatePDF does the work with code running in your browser, on your
          device. With no upload and no server processing to pay for, there is no cost that has to
          be recovered through subscriptions or daily limits.
        </p>
        <p className="text-gray-700 leading-relaxed">
          You can check the local-processing claim yourself with the two-minute test on the{' '}
          <Link href="/verify-no-upload" className="font-medium underline underline-offset-2">verify no upload page</Link>.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-bold text-foreground mb-4">The honest limits</h2>
        <ul className="list-disc ps-6 space-y-3 text-gray-700 leading-relaxed">
          <li>
            <strong className="text-foreground">Translate PDF contacts a service.</strong> It sends
            the text extracted from your PDF to an online translation service, and says so before
            you start. It is the one exception to local processing, so avoid it for confidential
            text. See{' '}
            <Link href="/tools/translate-pdf" className="font-medium underline underline-offset-2">Translate PDF</Link>.
          </li>
          <li>
            <strong className="text-foreground">OCR downloads data once.</strong> Text recognition
            needs a connection the first time to download its language data, then it runs on your
            device.
          </li>
          <li>
            <strong className="text-foreground">Your device sets the size limit.</strong> There is
            no upload cap, but very large files on a phone can run out of memory. A computer is
            the better choice for large documents.
          </li>
          <li>
            <strong className="text-foreground">No cloud features.</strong> There are no
            cloud-storage integrations, shared links or team accounts. Files are opened from, and
            saved back to, your device.
          </li>
          <li>
            <strong className="text-foreground">Conversion has limits.</strong> PDF to Word
            extracts editable text page by page. It does not rebuild complex layouts the way
            server-side converters do, so check the result before you rely on it.
          </li>
          <li>
            <strong className="text-foreground">You need a connection to load the site.</strong>{' '}
            Once a tool has loaded it keeps working if your connection drops, apart from Translate
            PDF and the first OCR download.
          </li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-bold text-foreground mb-4">Not the iOS scanner app</h2>
        <p className="text-gray-700 leading-relaxed">
          SlatePDF at slatepdf.space is a free web toolkit that runs in your browser. It is not
          the iOS scanner app sold under a similar name by another publisher. If you see a
          subscription or premium pass price for a similar name, that is a different product.
          Nothing on this site costs anything. Read more{' '}
          <Link href="/about" className="font-medium underline underline-offset-2">about SlatePDF</Link>.
        </p>
      </section>

      <section className="mt-12 pb-4">
        <h2 className="text-2xl font-bold text-foreground mb-4">Pricing questions</h2>
        <div className="space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="group rounded-xl border border-border bg-white overflow-hidden open:bg-gray-50">
              <summary className="cursor-pointer list-none font-semibold text-foreground flex items-start justify-between gap-4 px-5 py-4 hover:bg-gray-50 transition-colors">
                {f.q}
                <span className="text-muted-foreground transition-transform group-open:rotate-45 text-xl leading-none">+</span>
              </summary>
              <p className="px-5 pb-5 text-gray-600 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </article>
  );
}
