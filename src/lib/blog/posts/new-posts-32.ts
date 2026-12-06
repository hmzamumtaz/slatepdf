import type { BlogPost } from '../types';

/**
 * How to convert PDF to EPUB (SERP checked 2026-12-01).
 *
 * Winnability gate: PASSES. For "how to convert pdf to epub" the top 5 is
 * OS X Daily (2010, Calibre desktop), Joey D'Urso (Pages/Calibre
 * self-publishing), markdowneditoronline (HTML to EPUB), HowToGeek (Calibre)
 * and Readwyn (Word to EPUB) — no big PDF brand, and the PDF-specific,
 * no-install, no-upload angle is underserved. For "convert pdf to epub
 * free online" the top 5 is localtools.io, ebook2edit, epub.studio,
 * designrr and aslitools — small sites, with the browser-local angle
 * already present at localtools and epub.studio. The differentiator is
 * the same promise, done as a real tool: free, no upload, no sign-up,
 * standard EPUB 3 with chapters and a table of contents.
 *
 * Intent: informational how-to + tool/action. Winning format: steps plus
 * an options comparison (Calibre vs online vs browser tool). PAA-style
 * questions on the SERP: is it free, does it work on Kindle, do images
 * survive, do I need to install software. Verified fact used below:
 * Amazon's Send to Kindle has accepted EPUB since 2022 (epub.studio).
 */
export const newPosts32: BlogPost[] = [
  {
    slug: 'how-to-convert-pdf-to-epub',
    title: 'How to Convert PDF to EPUB (Free, No Upload)',
    description: 'Learn how to convert PDF to EPUB free in your browser: a reflowable ebook for Kindle, Kobo and Apple Books. No upload, no account, no watermark.',
    keyword: 'how to convert pdf to epub',
    category: 'Converting',
    published: '2026-12-01',
    updated: '2026-12-06',
    tool: 'pdf-to-epub',
    experience: 'I convert long reports to EPUB before reading them on my phone, because a PDF on a small screen means endless pinching and sideways scrolling. The reflowed text reads like a bought ebook, and the table of contents is what makes a long document navigable.',
    blocks: [
      { type: 'p', text: 'Converting a PDF to EPUB turns a fixed page into a book that reflows: the text rearranges itself to fit the screen, the font size follows the reader, and a long document reads comfortably on a phone. Here is how to convert a PDF to EPUB free in your browser with Slate PDF — no upload, no account, no watermark — and the result is a standard EPUB 3 file that opens in Kindle (via Send to Kindle), Kobo, Apple Books and Google Play Books.' },
      { type: 'h2', text: 'How to convert PDF to EPUB' },
      { type: 'p', text: 'To convert a PDF to EPUB, open the PDF to EPUB tool, add your PDF, and click Convert to EPUB. Each page becomes one chapter with its text as paragraphs, and the chapters are listed in a table of contents. Download the .epub file and open it in your e-reader app — Kindle, Kobo, Apple Books or Google Play Books.' },
      { type: 'steps', items: [
        'Open the [PDF to EPUB](/tools/pdf-to-epub) tool and add your PDF.',
        'Click Convert to EPUB.',
        'Download the .epub file and open it in your e-reader app.',
      ] },
      { type: 'h2', text: 'What an EPUB does that a PDF cannot' },
      { type: 'p', text: 'A PDF is a photograph of a page: the words sit at fixed positions, so on a phone you pinch, zoom and scroll sideways to read a line. An EPUB is a reflowable book: the text flows to fit whatever screen it is on, the reader chooses the font and size, and the book remembers where you stopped. That is the whole point of converting — not a new file format for its own sake, but a document that is actually readable on a small screen.' },
      { type: 'h3', text: 'Four things an EPUB does better' },
      { type: 'list', items: [
        'Text reflows to any screen size — phone, tablet, e-reader',
        'Font, size and line spacing follow the reader, not the page',
        'Chapters and a table of contents, so you can jump instead of scroll',
        'Bookmarks and reading position are kept by the reading app',
      ] },
      { type: 'h2', text: 'The three ways to convert a PDF to EPUB' },
      { type: 'p', text: 'There are three honest ways to do this, and the right one depends on the file and on how much you trust the machine it runs on.' },
      { type: 'h3', text: 'Browser tool, Calibre or online converter' },
      { type: 'table', head: ['Method', 'Install', 'Upload', 'Best for'], rows: [
        ['Slate PDF (browser tool)', 'No', 'No — runs in your browser', 'A quick conversion of a normal PDF'],
        ['Calibre (desktop app)', 'Yes — free, Windows, Mac and Linux', 'No', 'A library of books, or a file that needs heavy editing'],
        ['An online converter', 'No', 'Yes — the file goes to a server', 'A one-off file with nothing sensitive in it'],
      ] },
      { type: 'p', text: 'Calibre does more than any browser tool: it edits metadata, builds covers and manages a library. It is also a large download you have to install. The online converters are the fastest route and the worst one for anything confidential — the file leaves your device, is converted on someone else’s server, and you have no way to know when it is deleted. The browser tool sits in the middle: no install, no upload, and the only thing it cannot do is the heavy editing Calibre does.' },
      { type: 'h2', text: 'Will the EPUB work on my Kindle?' },
      { type: 'p', text: 'Yes. Amazon’s Send to Kindle has accepted EPUB files since 2022, so a modern Kindle needs no conversion to MOBI or AZW3: send the .epub to your Kindle email address and it appears in your library. Kobo, Apple Books, Google Play Books and almost every reading app open EPUB natively — it is the open standard, and the file Slate PDF produces is a standard EPUB 3 book with a table of contents, so it behaves like any bought ebook.' },
      { type: 'h2', text: 'Does converting to EPUB keep the images?' },
      { type: 'p', text: 'Partly, and this is the honest limit. Pages that are real text keep their text — every word, in reading order, as paragraphs you can select, search and highlight. Embedded photos and figures are not carried over: a PDF stores them as separate objects at fixed positions, and a reflowable book has no fixed positions to put them in. If your document is mostly pictures — a photo book, a scanned magazine — the EPUB will be thinner than the PDF. What does carry over is the structure: one chapter per page and a table of contents, so the book is navigable even without the pictures.' },
      { type: 'h2', text: 'Can I convert a scanned PDF to EPUB?' },
      { type: 'p', text: 'Yes, with a trade-off. A scanned page has no text to reflow — it is a picture of words — so the tool keeps those pages as page images inside the EPUB instead of leaving them empty. The result reads like a book of photographs: you can turn the pages and zoom, but you cannot search the text or change the font. If you need searchable text from a scan, run [OCR PDF](/tools/ocr-pdf) on it first to add a text layer, then convert the searchable result to EPUB.' },
      { type: 'h2', text: 'Why convert in your browser instead of uploading it' },
      { type: 'p', text: 'Most free converters upload your file to their servers to process it. That is fine for a public report and a bad idea for a contract, a medical record or anything with personal details in it. Slate PDF converts inside your browser, so the file never leaves your device. There is no account, no watermark and no daily limit, and it works on Windows, Mac, Linux, iPhone and Android. Run this test if you are unsure a site is really local: open its converter, turn off your wifi, and try to convert. With Slate PDF the job still works; with an upload-based converter it stops at the first step. Never upload a confidential document to a converter you have not checked this way.' },
      { type: 'h2', text: 'What converting cannot do' },
      { type: 'h3', text: 'Four limits of converting to EPUB' },
      { type: 'list', items: [
        'It cannot keep the exact layout — an EPUB reflows by design, so columns, sidebars and fixed headers disappear.',
        'It cannot keep embedded images — see above.',
        'It cannot fix a bad PDF — if the text is garbled in the PDF (wrong encoding, missing fonts), it stays garbled in the EPUB.',
        'It cannot make a scanned book searchable — run OCR first.',
      ] },
    ],
    faqs: [
      { q: 'Is converting PDF to EPUB free?', a: 'Yes. The conversion runs in your browser, it is free, and it needs no account. There is no watermark and no daily limit.' },
      { q: 'Will the EPUB work on my Kindle?', a: 'Yes. Send to Kindle accepts EPUB files directly, and Kobo, Apple Books and Google Play Books read EPUB natively. The file is a standard EPUB 3 book.' },
      { q: 'Does converting keep the images?', a: 'Text pages keep their text; embedded photos and figures are not carried over. A scanned page with no text becomes a page image instead, so nothing comes out empty.' },
      { q: 'Can I convert a scanned PDF to EPUB?', a: 'Yes. Pages with no text become page images inside the EPUB, so the book still reads page by page. For searchable text, run OCR PDF on the scan first, then convert the result.' },
      { q: 'Will the text stay selectable?', a: 'Yes. The text in the EPUB is real, selectable text — you can search it, highlight it and copy from it in any reading app.' },
    ],
    related: ['how-to-convert-epub-to-pdf', 'how-to-extract-text-from-a-pdf', 'how-to-compress-a-scanned-pdf'],
  },
];
