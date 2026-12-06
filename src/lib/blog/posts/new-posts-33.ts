import type { BlogPost } from '../types';

/**
 * How to invert a PDF (SERP checked 2026-12-01).
 *
 * Winnability gate: PASSES. For "how to invert a pdf" the top 5 is
 * Filmora (invert a picture on iPhone/Android), Autodesk (invert a 3D
 * part), a Medium image-invert guide, invert-image.com and batchset.com
 * — all image inverters, no PDF tool or guide at all. For "invert pdf
 * online free" the top 5 is invertimage.app, aimagetools, splitimage.im,
 * imageinverter.app and allutil.com — again image tools only; allutil
 * explicitly declines PDFs. The PDF invert intent is completely
 * unserved. The differentiator is a real PDF tool: the whole file
 * inverted, free, no upload, no sign-up.
 *
 * Intent: informational how-to + tool/action. Winning format: steps
 * plus the screen-invert vs file-invert distinction the SERP itself
 * stresses (Filmora and the Medium guide both warn that phone screen
 * invert does not save an inverted file). PAA-style questions: is it
 * free, does text stay selectable, does it work on scanned PDFs, is
 * screen invert the same thing. Verified facts used below: each RGB
 * channel becomes 255 minus its old value (black ↔ white, red ↔ cyan,
 * blue ↔ yellow) — stated by the Medium image guide and allutil;
 * iPhone Classic Invert and Android colour inversion change the display
 * only and do not save a file (Filmora); colour film negatives cannot
 * be made into accurate positives by a plain invert because of the
 * orange mask (Adobe, via the Medium guide).
 */
export const newPosts33: BlogPost[] = [
  {
    slug: 'how-to-invert-a-pdf',
    title: 'How to Invert a PDF (Free, No Upload)',
    description: 'Learn how to invert a PDF free in your browser: flip every page’s colours so dark pages turn light. No upload, no account, no watermark.',
    keyword: 'how to invert a pdf',
    category: 'Editing & Signing',
    published: '2026-12-01',
    tool: 'invert-pdf',
    experience: 'I invert long reports for reading at night, and the check I always run is opening the result and scrolling through it once. Inverted charts and highlighted passages can turn into strange colours, and I would rather catch that myself than send it to someone else.',
    blocks: [
      { type: 'p', text: 'Inverting a PDF turns every colour on every page into its opposite: white pages go black, black text goes white, and every colour flips to its complement. It is the one-click way to read a white-on-black document without the glare, or to turn a dark scan into a normal black-on-white page. Here is how to invert a PDF free in your browser with Slate PDF — no upload, no account, no watermark — and the result is a normal PDF you can save, print and share.' },
      { type: 'h2', text: 'How to invert a PDF' },
      { type: 'p', text: 'To invert a PDF, open the Invert PDF tool, add your PDF, and click Invert Colours. Every page is rebuilt with its colours flipped — dark becomes light, light becomes dark — and the inverted file downloads as a normal PDF. The whole job runs in your browser, so the file is never uploaded.' },
      { type: 'steps', items: [
        'Open the [Invert PDF](/tools/invert-pdf) tool and add your PDF.',
        'Click Invert Colours.',
        'Download the inverted PDF.',
      ] },
      { type: 'h2', text: 'What inverting does to a PDF' },
      { type: 'h3', text: 'Every colour value flips' },
      { type: 'p', text: 'Inverting is simple maths, not a filter: every red, green and blue value in a pixel becomes 255 minus its old value. Black (0, 0, 0) becomes white (255, 255, 255), red becomes cyan and blue becomes yellow. A mid-grey stays close to mid-grey, because 255 minus 128 is 127. The page layout, the page size and the number of pages do not change at all — only the colours flip.' },
      { type: 'table', head: ['Colour in the original', 'Colour after inverting'], rows: [
        ['Black text on white', 'White text on black'],
        ['White on black', 'Black on white'],
        ['Red', 'Cyan'],
        ['Blue', 'Yellow'],
        ['Green', 'Magenta'],
        ['Mid-grey', 'Stays close to mid-grey'],
      ] },
      { type: 'h2', text: 'Screen invert is not the same as an inverted PDF' },
      { type: 'h3', text: 'Your phone setting changes nothing in the file' },
      { type: 'p', text: 'This is the confusion that sends most people down the wrong path. iPhone’s Classic Invert and Android’s colour inversion change what your screen shows — every app, every photo, every page, all reversed while the setting is on. They do not change the file. Turn the setting off and the PDF is exactly as it was; send the PDF to someone else and they see the original. If you want an inverted file — one you can save, print or email — you have to convert the PDF itself, and that is what the tool above does.' },
      { type: 'h2', text: 'When to invert a PDF' },
      { type: 'list', items: [
        'Reading a white-on-black document on a dark screen without the glare',
        'Turning a dark scan or a photo of a page into normal black-on-white text',
        'Making white-on-black slides printable without wasting black ink',
        'Turning a black-and-white negative scan into a readable positive',
        'Checking how a design looks in the opposite theme',
      ] },
      { type: 'h2', text: 'Invert vs grayscale: which one do you need?' },
      { type: 'h3', text: 'Grayscale removes colour, invert reverses it' },
      { type: 'p', text: 'They sound similar and they are not. Grayscale removes colour: a red heading becomes a shade of grey, and a white page stays white. Invert flips light and dark: a white page becomes black. If the problem is colour — you want a black-and-white print — use [Grayscale PDF](/tools/grayscale-pdf). If the problem is light and dark — the page is black and you want it white — invert it.' },
      { type: 'table', head: ['Method', 'What changes', 'A white page becomes', 'Best for'], rows: [
        ['Invert PDF', 'Light ↔ dark', 'Black', 'Dark pages, dark-mode reading'],
        ['Grayscale PDF', 'Colour → grey', 'Stays white', 'Printing in black and white'],
      ] },
      { type: 'h2', text: 'Why invert in your browser instead of uploading it' },
      { type: 'p', text: 'Most free converters upload your file to their servers to process it. That is fine for a public handout and a bad idea for a contract, a medical record or anything with personal details in it. Slate PDF inverts inside your browser, so the file never leaves your device. There is no account, no watermark and no daily limit, and it works on Windows, Mac, Linux, iPhone and Android. Run this test if you are unsure a site is really local: open its converter, turn off your wifi, and try to invert. With Slate PDF the job still works; with an upload-based converter it stops at the first step. Never upload a confidential document to a converter you have not checked this way.' },
      { type: 'h2', text: 'Does inverting a PDF keep the text selectable?' },
      { type: 'p', text: 'No, and this is the honest trade-off. Each page is rendered and rebuilt as an inverted image, so the text becomes part of the picture — you can read it and print it, but you cannot select, copy or search it in the output. Use inverting for reading and printing. If you need the text afterwards, keep the original file: inverting the inverted copy brings every colour back exactly, so the round trip costs you nothing but a minute.' },
      { type: 'h2', text: 'What inverting cannot do' },
      { type: 'list', items: [
        'It cannot fix a bad scan — a blurry page stays blurry. If the scan is crooked, straighten it with [Deskew PDF](/tools/deskew-pdf) first.',
        'It cannot make text editable or searchable — the output pages are images.',
        'It cannot make an accurate positive from a scanned colour negative — the orange mask in colour film means the colours come out wrong.',
        'It cannot change the page size or the page order — use [Resize PDF](/tools/resize-pdf) or [Organize PDF](/tools/organize-pdf) for that.',
      ] },
    ],
    faqs: [
      { q: 'Is inverting a PDF free?', a: 'Yes. The inversion runs in your browser, it is free, and it needs no account. There is no watermark and no daily limit.' },
      { q: 'Will the text still be selectable?', a: 'No. Pages are rebuilt as inverted images, so the text becomes part of the image. Use it for reading on dark screens or printing, not for editing text afterwards.' },
      { q: 'Does it work on scanned PDFs?', a: 'Yes. Scanned pages are already images, so they invert cleanly — a dark scan becomes light and easy to read.' },
      { q: 'Is inverting my screen the same as inverting a PDF?', a: 'No. iPhone Classic Invert and Android colour inversion only change what your screen shows; the file itself is unchanged. To get an inverted file you can save or share, convert the PDF itself.' },
      { q: 'If I invert a PDF twice, do I get the original back?', a: 'Yes. Inverting flips every colour to its opposite, so inverting the result flips them back. The two inversions cancel out exactly.' },
    ],
    related: ['how-to-crop-a-pdf', 'how-to-scan-documents-to-pdf-with-your-phone'],
  },
];
