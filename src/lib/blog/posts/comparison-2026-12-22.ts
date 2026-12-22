import type { BlogPost } from '../types';

// Head-to-head comparison, checked against each vendor pricing page
// on 2026-12-22. SlatePDF is our own product, so we say so plainly
// and list where the other tools are the better pick.
export const comparison20261222Posts: BlogPost[] = [
  {
    slug: 'slatepdf-vs-ilovepdf-vs-smallpdf',
    title: 'SlatePDF vs iLovePDF vs Smallpdf vs Sejda: Upload, Limits and Price Compared',
    description: 'A sourced head-to-head of four PDF toolkits, checked 22 December 2026. SlatePDF runs most tools in your browser for free. iLovePDF, Smallpdf and Sejda upload files and sell paid tiers to lift free limits.',
    keyword: 'slatepdf vs ilovepdf vs smallpdf',
    category: 'Security & Privacy',
    published: '2026-12-22',
    updated: '2026-12-22',
    reviewed: '2026-12-22',
    tool: 'merge-pdf',
    related: ['best-free-pdf-tools-2026', 'ilovepdf-alternative-no-upload', 'pdf-tools-no-upload-privacy'],
    blocks: [
      { type: 'p', text: 'Short answer: if you want to merge, split, compress, rotate or convert a PDF without uploading it, without an account, and without a watermark, SlatePDF is the only one of these four built that way. iLovePDF, Smallpdf and Sejda are good tools with deeper paid features, but their web tools upload your file to their servers, and their free plans cap how much you can do before you pay. We make SlatePDF, so read this with that in mind. Every price and limit below comes from the vendor pricing page, checked on 22 December 2026, and we list where each rival beats us.' },
      { type: 'h2', text: 'The four tools at a glance' },
      { type: 'table', head: ['Tool', 'Uploads your file?', 'Free plan', 'Paid price checked 2026-12-22'], rows: [
        ['SlatePDF', 'No. Tools run in your browser. Translate PDF is the exception: it sends extracted text to an online translation service. OCR downloads its language model once, then runs on the device.', '60 tools, no account, no watermark, no daily cap', '$0. There is no paid tier.'],
        ['iLovePDF', 'Yes, files are uploaded for processing', 'Limited tasks', 'Premium $5 per month billed annually ($60 per year)'],
        ['Smallpdf', 'Yes, files are uploaded for processing', '30+ tools, limited downloads per day', 'Varies by region. Check smallpdf.com/pricing'],
        ['Sejda', 'Yes on the web. The desktop app works offline.', 'Limited tasks per hour and file size', 'Web $7.50 per month, or $63 per year for web plus desktop'],
      ] },
      { type: 'h2', text: 'How to check the no-upload claim yourself' },
      { type: 'p', text: 'Do not take our word for it. Open a local SlatePDF tool such as Merge PDF, then open your browser developer tools and watch the Network tab while you process a file. You should see the page load, then no request carrying your document. You can also load the tool, turn on airplane mode, and finish the job offline. Our verify page walks through both tests: https://slatepdf.space/verify-no-upload . Try the same test on an upload-based tool and you will see the file go out. That difference is the whole point of SlatePDF, and it matters most for contracts, ID scans, bank statements and medical records.' },
      { type: 'h2', text: 'Where the other three are better' },
      { type: 'list', items: [
        'Pick iLovePDF if you want mature mobile and desktop apps, team seats, and a long track record. It is the safest default for a company that needs vendor paperwork.',
        'Pick Smallpdf if you live in its apps already or want its e-sign and document workflow features. The interface is the most polished of the four.',
        'Pick Sejda if you need its deeper text editing or form tools, or you want an offline desktop app with the same toolset as the web version.',
        'Pick SlatePDF if the file is sensitive, you do not want an account, or you are tired of hitting a free limit halfway through a job. There is no paid tier to upsell you into.',
      ] },
      { type: 'h2', text: 'What SlatePDF does not do well' },
      { type: 'p', text: 'Honesty helps nobody if we hide the weak spots. SlatePDF has no desktop or mobile app, no team accounts, and no support desk with a response-time promise. Conversion quality for complex Word documents can trail the paid tools, which run heavier server-side engines. Very large files depend on your device memory, because your browser does the work. If you process hundreds of files a day in a team, a paid plan elsewhere will fit better.' },
      { type: 'h2', text: 'Method and sources' },
      { type: 'p', text: 'We checked each vendor pricing page on 22 December 2026 and quoted only what the page showed: https://www.ilovepdf.com/pricing, https://smallpdf.com/pricing, https://www.sejda.com/pricing and https://slatepdf.space/pricing . Smallpdf did not display a price in our region, so we did not guess one. Free limits change often, so treat the numbers here as a dated snapshot and confirm on the pricing page before you buy. If you spot an error, write to us through https://slatepdf.space/contact and we will fix the page and note the change.' },
    ],
    faqs: [
      { q: 'Which of these PDF tools does not upload your files?', a: 'SlatePDF runs most of its 60 tools in your browser, so files stay on your device. iLovePDF, Smallpdf and Sejda web tools upload files to their servers for processing. Sejda also offers a desktop app that works offline. On SlatePDF, Translate PDF is the exception: it sends extracted text to an online translation service. OCR downloads its language model once, then runs on the device.' },
      { q: 'Which one is fully free with no account?', a: 'SlatePDF. It has no paid tier, no account, no watermark and no daily task cap. iLovePDF, Smallpdf and Sejda all have free plans, but each limits tasks or downloads and sells a paid plan to lift the limit.' },
      { q: 'How much do iLovePDF and Sejda cost?', a: 'Checked on 22 December 2026: iLovePDF Premium was $5 per month billed annually ($60 per year). Sejda Web was $7.50 per month, or $63 per year for web plus desktop. Smallpdf pricing varies by region, so check smallpdf.com/pricing. SlatePDF costs $0.' },
      { q: 'Is SlatePDF a good iLovePDF alternative?', a: 'For everyday jobs like merge, split, compress, rotate, sign and convert to images, yes, and your files stay local. If you need team seats, desktop and mobile apps, or vendor support paperwork, iLovePDF is the better fit.' },
    ],
  },
];
