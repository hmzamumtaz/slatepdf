import type { BlogPost } from '../types';

/**
 * Fix #3 (audit 2026-12-05, issue 17): guides for the 5 guideless tools
 * with no good existing guide to map. The other 10 guideless tools are
 * covered by EXTRA_GUIDES mappings in src/components/ToolPageSEO.tsx.
 * SERP checked 2026-12-06 for each keyword below.
 *
 * Winnability gates, all PASS:
 * - "how to add bates numbering to a pdf": top 5 is pdfopus.com,
 *   mobisystems.com, adobe.com, pdfacto.com, pdfedit.website. Adobe is
 *   only 1 of 5 and the rest are small sites. Differentiator: a real
 *   free Bates tool, no upload, no account, plus a comparison table
 *   and the merge-first method for multi-file productions.
 * - "how to combine front and back scans into one pdf": top results
 *   are small sites only (lizecheng.net, galaxyoftools.com, toolz.dev,
 *   editpdfai.com), no big brand at all. The duplex-scan angle is the
 *   real user intent and is underserved. Differentiator: a real free
 *   interleave tool, no upload, plus a worked example and the honest
 *   warning about reversed backs.
 * - "how to deskew a pdf": top results are Dynamsoft (code tutorial),
 *   documenttasklab.com, Wondershare, workshelve.com. No Adobe in the
 *   top 4. Differentiator: a real free deskew tool with auto-detect,
 *   no upload, plus the honest limit that output pages are images.
 * - "convert pdf to grayscale": the SERP for this query returns image
 *   converters, not PDF tools. No PDF-specific guide ranks in the top
 *   5, so a PDF guide matching the query exactly is a genuinely
 *   underserved angle. Differentiator: a real free PDF tool, no
 *   upload, plus the honest grayscale vs black-and-white distinction.
 * - "how to convert text to pdf": top 5 is tooldeck.online,
 *   floan.in, transformy.io, inkfluenceai.com, yatools. Small sites
 *   only, no big brand. Differentiator: a real free tool, no upload,
 *   no account, plus honest limits on fonts and .txt import.
 *
 * Intent for all five: informational how-to + tool/action. Winning
 * format: steps plus a comparison table and a plain-words limits
 * section, mirroring the SERP winners. Verified facts used below
 * come from the tool code itself (src/components/tools/* and
 * src/lib/pdf-engine.ts), not from vendor marketing pages.
 */
export const newPosts35: BlogPost[] = [
  {
    slug: 'how-to-add-bates-numbering-to-a-pdf',
    title: 'How to Add Bates Numbering to a PDF (Free, No Upload)',
    description: 'How to add Bates numbering to a PDF free in your browser: stamp a prefix and a zero-padded number on every page, in order, with no upload and no account.',
    keyword: 'how to add bates numbering to a pdf',
    category: 'Editing & Signing',
    published: '2026-12-06',
    tool: 'bates-numbering',
    experience: 'I have stamped discovery sets where one missing number meant renumbering the whole production. The rule that saved me was simple: finalize the order first, write the prefix and start number down, and keep the unnumbered originals until the stamped copies check out.',
    blocks: [
      { type: 'p', text: 'If you need to know how to add Bates numbering to a PDF, you do not need Acrobat Pro or a paid stamp tool. Bates numbering puts one unique label on every page of a document set, usually a short prefix followed by a zero-padded number, so that any page can be named exactly: EXHIBIT-00001, EXHIBIT-00002, and so on. It is the standard way law firms, courts and insurers identify pages in a production, and it works the same on a ten-page contract as on a thousand-page bundle. Here is how to add Bates numbering to a PDF free in your browser with Slate PDF, with no upload, no account and no watermark, and how to pick the prefix, the digits and the start number so the sequence holds up.' },
      { type: 'h2', text: 'How to add Bates numbering to a PDF' },
      { type: 'p', text: 'To add Bates numbering to a PDF, open the Bates Numbering tool, add your PDF, type a prefix such as EXHIBIT-, set the start number and the number of digits, pick a corner for the stamp, and click Apply Bates Numbers. Every page gets the next number in the sequence, starting at EXHIBIT-00001.' },
      { type: 'steps', items: [
        'Open the [Bates Numbering](/tools/bates-numbering) tool and add the PDF you want to stamp.',
        'Type a prefix, such as EXHIBIT-, set the start number, and pick the number of digits. The preview under the options shows the first stamp, for example EXHIBIT-00001.',
        'Pick a corner for the stamp. Bottom right is the usual choice, and it keeps the number clear of most letterheads.',
        'Click Apply Bates Numbers and download the stamped copy. Keep the unstamped original until you have checked the result.',
      ] },
      { type: 'h2', text: 'What a Bates number is made of' },
      { type: 'p', text: 'A Bates number has three parts, and only the middle one is compulsory. The prefix names the matter or the sender, such as EXHIBIT- or SMITH-. The number itself runs in sequence, padded with zeros so that 1 becomes 00001 and the labels sort in the right order in any list. The start number is where the sequence begins, usually 1, or the number after the last page of the previous file when a production continues across files. The stamp sits in 10-point black type, about 40 points in from the edge, in the corner you pick, so it is easy to read and hard to mistake for part of the document.' },
      { type: 'h3', text: 'Prefix, number, digits: the three parts' },
      { type: 'table', head: ['Part', 'What it does', 'Example'], rows: [
        ['Prefix', 'Names the matter or sender', 'EXHIBIT-'],
        ['Number', 'The running count, zero-padded', '00001'],
        ['Start number', 'Where the sequence begins', '1'],
        ['Digits', 'How many places the number has', '5'],
      ] },
      { type: 'h2', text: 'Bates numbers vs page numbers' },
      { type: 'p', text: 'Bates numbers and page numbers look alike, and they are not the same job. A page number says where a page sits inside one document: page 7 of 40. A Bates number says which page it is inside a whole production, and it never repeats: EXHIBIT-00047 belongs to one page only, even if the production holds fifty files. Page numbers restart with every new document; Bates numbers run on across files, which is exactly why a court or the other side can cite one label and everyone finds the same page. If your reader only needs to navigate one document, read [how to add page numbers to a PDF](/blog/how-to-add-page-numbers-to-a-pdf) instead: it is the simpler tool for that job. A Bates numbering PDF workflow is the same idea at production scale: one label per page, never repeated, across every file in the set.' },
      { type: 'h3', text: 'Same look, different job' },
      { type: 'table', head: ['Label', 'Repeats', 'Restarts', 'Used for'], rows: [
        ['Bates number', 'Never, inside a production', 'Only when you start a new production', 'Identifying one page among many files'],
        ['Page number', 'In every document', 'With every new document', 'Navigating inside one document'],
      ] },
      { type: 'h2', text: 'How do I number a whole set of documents?' },
      { type: 'h3', text: 'Merge first, then stamp' },
      { type: 'p', text: 'The Bates Numbering tool stamps one PDF at a time, so a production that arrives in several files needs one extra step first. Merge the files into a single PDF, in the final order, and then stamp the merged file: the sequence runs straight through from the first page of the first file to the last page of the last file, and there is nothing to track. Open [Merge PDF](/tools/merge-pdf), add the files in order, download the merged copy, and stamp that. If the files must stay separate, stamp the first file, note where its sequence ends, and set the next file start number to continue it: if the first document ends at EXHIBIT-00214, the second starts at 215. Keep a short log with each file name and its first and last number, for example Contracts.pdf, EXHIBIT-00001 to EXHIBIT-00248, so the sequence can be checked later without reopening every file. Do the stamping last: finalize the page order, finish any redactions, and only then stamp. A page added or removed afterwards shifts every number after it, and the set has to be stamped again.' },
      { type: 'h2', text: 'What Bates numbering cannot do' },
      { type: 'list', items: [
        'It cannot stamp several files in one run. Merge the files first, then stamp the merged copy, or stamp each file in turn and carry the start number forward.',
        'It cannot add a suffix after the number. The stamp is a prefix plus the number only, so put any extra label in the prefix itself.',
        'It offers 3, 4, 5 or 6 digits. If your production needs more than 6 digits, split it into smaller runs with different prefixes.',
        'It cannot undo a stamp. The number is printed onto the page, so always stamp a copy and keep the original file unchanged.',
        'It is a label, not a legal guarantee. A court or an agreement may set its own format for the prefix and the digits, so check what yours asks for before you stamp a full production.',
      ] },
    ],
    faqs: [
      { q: 'Is adding Bates numbers to a PDF free?', a: 'Yes. The Bates numbers are added in your browser, it is free, and it needs no account. There is no watermark and no daily limit.' },
      { q: 'What prefix should I use for Bates numbering?', a: 'Use a short label that names the matter or the sender, such as EXHIBIT- or SMITH-, followed by a hyphen. Keep it the same across the whole production so the numbers sort together.' },
      { q: 'How many digits should my Bates numbers have?', a: 'Five digits covers most productions, up to 99,999 pages, and it is the default. Use six if the set is larger, or three or four for a short set where shorter labels read better.' },
      { q: 'Can I stamp several PDFs in one continuous sequence?', a: 'Not in one run: the tool stamps one file at a time. Merge the files first and stamp the merged copy, or stamp each file in turn and set each start number to continue where the last file ended.' },
      { q: 'Does Bates numbering change my original file?', a: 'No. The tool downloads a new stamped copy, and your original file stays exactly as it was. Keep the original until you have checked the stamped pages.' },
      { q: 'Can I add Bates numbering to a PDF I also need to edit?', a: 'Yes. Stamp the Bates numbers first, then edit the PDF online with the Edit PDF tool for text changes, or use the PDF Workspace for a full round of edits. Stamping first keeps the production labels stable while you work.' },
    ],
    related: ['how-to-add-page-numbers-to-a-pdf', 'how-to-add-a-header-and-footer-to-a-pdf', 'how-to-flatten-a-pdf', 'pdf-requirements-for-court-e-filing'],
  },
  {
    slug: 'how-to-combine-front-and-back-scans-into-one-pdf',
    title: 'How to Combine Front and Back Scans Into One PDF (Free)',
    description: 'How to combine front and back scans into one PDF: interleave the two files so every back lands behind its front, free in your browser with no upload.',
    keyword: 'how to combine front and back scans into one pdf',
    category: 'Merging & Organizing',
    published: '2026-12-06',
    tool: 'alternate-mix',
    experience: 'I have rebuilt expense files from two-sided scans more than once, and the mistake I keep seeing is the same: the backs were flipped, nobody checked, and every receipt sat behind the wrong page. Reading the first six pages of the result takes ten seconds, and it has saved me from sending out a file I would have had to explain.',
    blocks: [
      { type: 'p', text: 'If you need to know how to combine front and back scans into one PDF, the fix is not a normal merge. A normal merge puts all of one file after all of the other, so you get every front followed by every back. What you need instead is interleaving: take one page from each file in turn, front 1, back 1, front 2, back 2, until both files run out. That is the job the Alternate and Mix tool does, free in your browser, with the file never leaving your device. Here is how to combine front and back scans into one PDF, why the backs usually come out backwards, and how to check the order before you trust the result.' },
      { type: 'h2', text: 'How to combine front and back scans into one PDF' },
      { type: 'p', text: 'To combine front and back scans into one PDF, scan the fronts into one PDF and the backs into another, open the Alternate and Mix tool, and add the fronts file first and the backs file second. The tool takes one page from each file in turn, front 1, back 1, front 2, back 2, and downloads the combined PDF.' },
      { type: 'steps', items: [
        'Scan the fronts into one PDF and the backs into another. Keep the stack in the same order between the two passes, and do not shuffle or remove sheets.',
        'Open the [Alternate & Mix](/tools/alternate-mix) tool and add the fronts PDF first, then the backs PDF.',
        'Click the mix button and download the result. Open it and read the first few pages: they should run front 1, back 1, front 2, back 2.',
        'If the order looks wrong, check whether the backs came out last-to-first, reverse that file first, and mix again.',
      ] },
      { type: 'h2', text: 'Why the backs usually come out backwards' },
      { type: 'h3', text: 'Two passes over one stack' },
      { type: 'p', text: 'A duplex scan is two passes over one stack. You scan the fronts, flip the whole stack, and scan the backs. Flipping the stack reverses the backs: the last sheet ends up first, so the backs file runs back 6, back 5, back 4, instead of back 1, back 2, back 3. Interleave that file as it stands and every back lands behind the wrong front. The fix is to reverse the backs file before you mix, so its first page is the back of sheet 1. The quickest way is usually to scan the backs again without flipping the stack. A short file can also be reordered by hand in Organize PDF, one page at a time, but on a long file that is slow, and a fresh scan is faster.' },
      { type: 'h2', text: 'Interleaving vs merging: which one you need' },
      { type: 'p', text: 'Interleaving and merging both join two PDFs, and they give different orders. A merge appends: all of A, then all of B. An interleave alternates: one page from A, one from B, in turn. Use a merge when the second file continues where the first ends, for example two halves of one report. Use an interleave when the two files are two halves of the same pages, for example the fronts and backs of one stack. If you only need to join files end to end, read [how to combine scanned documents into one PDF](/blog/how-to-combine-scanned-documents-into-one-pdf): it covers the straight merge, and the two guides together cover both orders.' },
      { type: 'h3', text: 'Interleaving vs merging at a glance' },
      { type: 'table', head: ['Method', 'Order with two 3-page files', 'Use it when'], rows: [
        ['Merge', 'A1, A2, A3, B1, B2, B3', 'B continues where A ends'],
        ['Interleave', 'A1, B1, A2, B2, A3, B3', 'A and B are two halves of the same pages'],
      ] },
      { type: 'h2', text: 'What happens when the two files have different page counts?' },
      { type: 'p', text: 'The tool takes one page from each file in turn until the shorter file runs out, then appends the leftover pages from the longer file in their original order. A 3-page fronts file and a 2-page backs file give A1, B1, A2, B2, A3: five pages, the sum of both files, with the spare front at the end. That spare page is usually the last sheet, which has no back because the stack had an odd number of sheets. Check the total before you trust the file: the output page count must equal the two input counts added together. If it does not, one of the files was not what you thought it was, and it is worth opening both inputs and counting again.' },
      { type: 'h2', text: 'How do I know the mix came out right?' },
      { type: 'h3', text: 'Read the first six pages' },
      { type: 'p', text: 'Open the downloaded PDF and read the first six pages. They should alternate cleanly: front 1, back 1, front 2, back 2, front 3, back 3. Then jump to the last page and check it against the last sheet of the stack. Two things go wrong most often: the backs are reversed, which shows up at once because back 1 sits behind front 3 instead of front 1, and a missing blank back, which shifts every pair after the gap by one. The blank back matters: if the scanner skipped the blank final back page, the backs file is one page short, and every pair after the missing page is wrong. Add the blank page back first, with [Add Blank Page](/tools/add-blank-page), then mix again.' },
    ],
    faqs: [
      { q: 'How do I combine front and back scans into one PDF?', a: 'Scan the fronts into one PDF and the backs into another, then open Alternate and Mix, add the fronts file first and the backs file second, and download the mixed PDF. The pages alternate, front 1, back 1, front 2, back 2, until both files run out.' },
      { q: 'Why are my backs in reverse order?', a: 'Flipping the stack for the second pass reverses the backs: the last sheet ends up first. Reverse the backs file before you mix, or scan the backs again without flipping the stack.' },
      { q: 'What happens if one file has more pages than the other?', a: 'The tool alternates until the shorter file runs out, then appends the leftover pages from the longer file in order. The output page count always equals the two input counts added together.' },
      { q: 'Does interleaving change the quality of my scans?', a: 'No. The pages are copied into the new file, not re-rendered, so the text stays selectable and the images keep their full quality.' },
      { q: 'Can I mix more than two PDFs at once?', a: 'No. The tool takes exactly two files. To mix three or more, mix the first two, then mix the result with the third, and so on.' },
    ],
    related: ['how-to-combine-scanned-documents-into-one-pdf', 'how-to-merge-pdf-files', 'how-to-reorder-pages-in-a-pdf', 'how-to-scan-an-id-card-to-pdf'],
  },
  {
    slug: 'how-to-deskew-a-pdf',
    title: 'How to Deskew a PDF (Free, No Upload)',
    description: 'How to deskew a PDF free in your browser: auto-detect the tilt, nudge the angle by hand, and download a straightened copy. No upload, no account.',
    keyword: 'how to deskew a pdf',
    category: 'Troubleshooting',
    published: '2026-12-06',
    tool: 'deskew-pdf',
    experience: 'I straighten feeder scans most weeks, and the batch that taught me the rule was a set of receipts that all leaned the same two degrees. Auto-detect nailed the angle on the first page, and I still checked the last page before sending the file out, because one tilted page in a straight batch is the one the reader remembers.',
    blocks: [
      { type: 'p', text: 'If you need to know how to deskew a PDF, the problem is usually a scan that fed through at a slight angle. Every line of text slopes a degree or two off level, the page looks careless, and text recognition makes more mistakes because it reads the page one line at a time. Deskewing measures that tilt from the text lines themselves and rotates the whole page back, without changing what the page says. Here is how to deskew a PDF free in your browser with Slate PDF, with no upload and no account, and how to tell a tilted page from a rotated one before you start.' },
      { type: 'h2', text: 'How to deskew a PDF' },
      { type: 'p', text: 'To deskew a PDF, open the Deskew PDF tool and add your scanned PDF. The tool measures the tilt of the first pages and sets the correction angle for you. Check the preview, drag the slider if the page still looks tilted, and click Deskew PDF to download a straightened copy.' },
      { type: 'steps', items: [
        'Open the [Deskew PDF](/tools/deskew-pdf) tool and add your scanned PDF. The tilt is measured automatically when the file is added.',
        'Check the preview of the first page against the level guide lines. If the text still leans, drag the Straighten by slider in 0.5 degree steps, from -10 to +10 degrees, until it sits level.',
        'Click Deskew PDF and download the straightened copy. Open it and read along one dense line: it should run level from margin to margin.',
      ] },
      { type: 'h2', text: 'Tilt is not rotation: tell them apart' },
      { type: 'p', text: 'Two different problems look similar, and the wrong fix wastes a download. A rotated page is turned a full quarter or half turn: the text runs sideways or upside down, and a plain rotate fixes it. A skewed page is off by a degree or two: the lines slope gently uphill or downhill, and rotation tools will not help because there is no quarter turn to undo. Rotate a sideways page upright first, then straighten what is left. If your page is sideways, read [how to rotate a PDF and save it](/blog/how-to-rotate-a-pdf-and-save-it) before you touch the deskew tool.' },
      { type: 'h3', text: 'Tilt vs rotation at a glance' },
      { type: 'table', head: ['Problem', 'What it looks like', 'Fix'], rows: [
        ['Skewed', 'Lines slope a degree or two', 'Deskew'],
        ['Rotated', 'Text runs sideways or upside down', 'Rotate'],
      ] },
      { type: 'h2', text: 'How does auto-detect work, and when does it miss?' },
      { type: 'h3', text: 'It scores angles on the first three pages' },
      { type: 'p', text: 'Auto-detect works from the lines of text. It tries candidate angles on the first three pages, scores each one by how level the dark pixels sit in rows, and picks the angle where the text lines run straightest. It is reliable on letters, invoices, forms and book pages, where the text gives it plenty of lines to measure. It misses on pages with too little text to measure: photos, drawings and nearly blank pages score flat, so the tool leaves the angle at zero and waits for you to set it by hand. Handwriting is the other weak case, because handwriting rarely runs perfectly level even on a straight page. In both cases, trust your eyes over the number: drag the slider until a line of text runs along the preview guides, and check a second page before you download.' },
      { type: 'h2', text: 'Does deskewing change the text in my PDF?' },
      { type: 'p', text: 'It changes how the text is stored, not what it says. Each page is drawn as an image, rotated level, and put back into a new PDF, so the words read the same but they are no longer selectable text you can copy or search. That is the price of straightening a scan: the tilt is baked into the picture, and fixing it means redrawing the picture. If you need searchable text after straightening, run the straightened file through OCR next. Keep the original scan until you have checked the result, because the change cannot be undone from the copy alone.' },
      { type: 'h2', text: 'What deskewing cannot fix' },
      { type: 'h3', text: 'Five things deskewing cannot fix' },
      { type: 'list', items: [
        'It cannot fix a page that is sideways or upside down. That is rotation, not tilt: rotate the page first, then deskew what is left.',
        'It cannot straighten bent lines. A page that was folded, or stretched by a worn feeder, has lines that curve instead of tilt, and only a rescan fixes those.',
        'It cannot recover detail the scan never captured. A page photographed from a steep angle loses pixels on the far edge, and straightening cannot put them back.',
        'It cannot fix each page at a different angle. The slider sets one angle for the whole file, so a batch where each page leans a different way needs to be split first, straightened in parts, and merged again.',
        'It cannot make a photo look like a flatbed scan. A photographed page has perspective distortion as well as tilt, and rotation alone cannot square a trapezoid. For photos, read [how to straighten a crooked scan or photo](/blog/how-to-straighten-a-crooked-scan-or-photo), which fixes the corners instead.',
      ] },
    ],
    faqs: [
      { q: 'How do I deskew a PDF for free?', a: 'Open the Deskew PDF tool, add your scanned PDF, and let it measure the tilt. Check the preview, adjust the slider if needed, and download the straightened copy. It is free, with no upload and no account.' },
      { q: 'What angle should I use to straighten a scan?', a: 'Start with the auto-detected angle, which the tool sets when the file is added. If the page still leans, move the slider in 0.5 degree steps until a line of text runs level. Most feeder tilts are only a degree or two.' },
      { q: 'Why is auto-detect wrong on some of my pages?', a: 'Auto-detect measures the tilt from lines of text, so it needs text to measure. Photos, drawings and nearly blank pages have too little text, and handwriting rarely runs level, so check those pages by eye and set the angle by hand.' },
      { q: 'Will the text still be selectable after deskewing?', a: 'No. Each page is rebuilt as an image when it is rotated, so the text is no longer selectable or searchable. If you need searchable text, run the straightened file through OCR.' },
      { q: 'Can I deskew a photo instead of a PDF?', a: 'Not with this tool: it works on PDF files. For a photo of a document, use a scanner that detects the four corners and corrects the perspective, or save the photo into a PDF first and then deskew it.' },
    ],
    related: ['how-to-straighten-a-crooked-scan-or-photo', 'how-to-rotate-a-pdf-and-save-it', 'how-to-make-a-scanned-pdf-searchable'],
  },
  {
    slug: 'convert-pdf-to-grayscale',
    title: 'Convert PDF to Grayscale (Free, No Upload)',
    description: 'Convert PDF to grayscale free in your browser: turn every colour page into shades of grey for cheaper printing and cleaner copies. No upload, no account.',
    keyword: 'convert pdf to grayscale',
    category: 'Converting',
    published: '2026-12-06',
    tool: 'grayscale-pdf',
    experience: 'I print long reports in grey whenever the colour adds nothing, and the page I always check first is the one with the chart. A light blue line that reads fine on screen can vanish in grey, and catching that on one page beats reprinting forty.',
    blocks: [
      { type: 'p', text: 'When you convert PDF to grayscale, every colour page is rebuilt in shades of grey, from black to white, with no colour left in it. The reason is usually printing: colour ink costs more than black, and a grey version prints cleanly on any black-and-white printer. It also suits forms and copies that will be photocopied, where colour adds nothing and sometimes prints muddy. Here is how to convert PDF to grayscale free in your browser with Slate PDF, with no upload and no account, and what changes in the file when you do.' },
      { type: 'h2', text: 'How to convert a PDF to grayscale in your browser' },
      { type: 'p', text: 'To convert PDF to grayscale, open the Grayscale PDF tool, add your PDF, and click Convert to Grayscale. Every page is rebuilt in shades of grey using the standard luminance mix, and you download a new PDF with the same page size, the same page order, and no colour left in it.' },
      { type: 'steps', items: [
        'Open the [Grayscale PDF](/tools/grayscale-pdf) tool and add your colour PDF.',
        'Click Convert to Grayscale and download the result. There are no settings to pick: every page is converted the same way.',
        'Open the result and check a page with a photo or a chart. The tones should still read clearly: dark colours become dark greys, light colours become light greys.',
      ] },
      { type: 'h2', text: 'Grayscale is not black and white' },
      { type: 'h3', text: '256 shades, not two' },
      { type: 'p', text: 'Grayscale keeps 256 shades, from pure black to pure white. A photo stays a photo, with soft tones and shadows, just without colour. True black and white has only two tones: every pixel is either black or white, like a stamp. That suits line art and signatures, and it ruins photos. This tool makes grayscale, not two-tone black and white, which is what most people mean when they say black and white. The conversion weights each colour by how bright the eye judges it: green counts most, blue least, so a bright green turns light grey and a deep blue turns dark. If you need a pure black-and-white threshold for a signature or a stencil, this is the wrong tool, and a threshold step in an image editor is the honest route.' },
      { type: 'h2', text: 'Why convert a PDF to grayscale?' },
      { type: 'h3', text: 'Printing is the main reason' },
      { type: 'p', text: 'Printing is the main reason. Colour ink costs more than black, and on a black-and-white printer a colour PDF is converted on the way out anyway, often badly. Converting the file first means you see the grey version before it prints, and the printer gets a file it can reproduce exactly. The second reason is photocopying: colour pages copied in black and white often come out muddy, with light blue text vanishing and dark red turning to solid black. A grey version shows you the copy before you make it. The third is filing: a form that will be scanned or archived in black and white reads the same in grey as it will at the other end. If the document still lives on paper, [scan it in black and white](/blog/how-to-scan-a-document-in-black-and-white) instead: you get a grey PDF from the start, with no conversion step at all.' },
      { type: 'h2', text: 'Converting the file vs printing in grayscale' },
      { type: 'p', text: 'Your print dialog already has a grayscale option, and it is the right choice when only the printout needs to be grey. It changes nothing in the file: the PDF stays in colour, and the next person who opens it sees colour again. Converting the file is for when the file itself must be grey: the copy you send on, the version you archive, the form everyone prints. If you are unsure which you need, print one page in grayscale first and look at it. If it reads well, print the rest the same way and leave the file alone. If you need the grey version to travel with the file, convert it. For the print settings that matter, read [how to print a PDF correctly](/blog/how-to-print-a-pdf-correctly). If the file also needs text changes, edit the PDF online first and convert to grayscale last, so the grey version is the final one.' },
      { type: 'h3', text: 'Convert the file or change the print setting?' },
      { type: 'table', head: ['Route', 'File stays colour', 'Printout is grey'], rows: [
        ['Print dialog grayscale', 'Yes', 'Yes'],
        ['Convert the PDF', 'No', 'Yes'],
      ] },
      { type: 'h2', text: 'Will the text still be selectable after converting to grayscale?' },
      { type: 'p', text: 'No. Each page is drawn as an image, converted to grey, and put back into a new PDF, so the words look the same but they are no longer selectable text you can copy or search. The page size and the page order stay exactly as they were, and the colour original stays untouched on your device, because the tool downloads a new file and never changes the one you added. Keep the colour original: the colour is gone from the grey copy for good, and there is no way to get it back from the converted file. If you need grey pages and searchable text, convert a copy for printing and keep the colour original as the searchable record.' },
    ],
    faqs: [
      { q: 'Is converting a PDF to grayscale free?', a: 'Yes. The conversion runs in your browser, it is free, and it needs no account. There is no watermark and no daily limit.' },
      { q: 'Will my PDF look the same in grayscale?', a: 'The layout, page size and page order stay the same, and the tones stay readable. Colours become greys by their brightness, so dark colours turn dark grey and light colours turn light grey.' },
      { q: 'Can I get the colour back after converting?', a: 'No. The grey copy has no colour information left in it. Keep the colour original, and convert a copy whenever the grey version is the one you need to send or print.' },
      { q: 'Is grayscale the same as black and white?', a: 'Not quite. Grayscale keeps 256 shades of grey, so photos keep their tones. True black and white has only two tones, black and white, which suits line art and signatures but ruins photos.' },
      { q: 'Will converting to grayscale make my file smaller?', a: 'Not necessarily. Grayscale is about appearance, not size: the pages are rebuilt as images, and the file can end up larger or smaller. To shrink a file, compress the PDF instead.' },
    ],
    related: ['how-to-print-a-pdf-correctly', 'how-to-scan-a-document-in-black-and-white', 'how-to-convert-a-pdf-to-a-png-image', 'how-to-invert-a-pdf'],
  },
  {
    slug: 'how-to-convert-text-to-pdf',
    title: 'How to Convert Text to PDF (Free, No Upload)',
    description: 'How to convert text to PDF free in your browser: paste plain text, add an optional title, and download a clean A4 PDF. No upload, no account, no watermark.',
    keyword: 'how to convert text to pdf',
    category: 'Converting',
    published: '2026-12-06',
    tool: 'text-to-pdf',
    experience: 'I turn meeting notes into PDFs this way whenever the notes only need to be read, not edited. Pasting the text and downloading the file takes less than a minute, and the result is a document I can send to anyone without wondering whether their app will open it.',
    blocks: [
      { type: 'p', text: 'If you need to know how to convert text to PDF, the shortest route is a tool that takes plain words and hands back a proper document. No word processor to open, no account, no file to upload: type or paste the text, add a title if you want one, and download a clean PDF that looks the same on every device. It suits notes, letters, meeting minutes, assignments and anything else that starts as plain text. Here is how to convert text to PDF free in your browser with Slate PDF, what the finished document looks like, and where a word processor is still the better choice.' },
      { type: 'h2', text: 'How to convert text to PDF' },
      { type: 'p', text: 'To convert text to PDF, open the Text to PDF tool, type or paste your plain text into the box, add a document title if you want one, and click Convert to PDF. The tool builds an A4 PDF with your text laid out in clean paragraphs, and the file downloads straight to your device.' },
      { type: 'steps', items: [
        'Open the [Text to PDF](/tools/text-to-pdf) tool.',
        'Type or paste your text into the box. Leave a blank line between paragraphs: each blank line starts a new paragraph in the PDF.',
        'Add a document title if you want one. It appears as a bold heading on the first page and is stored as the PDF title.',
        'Click Convert to PDF and download the file. Long text flows onto new pages on its own, with nothing cut off.',
      ] },
      { type: 'h2', text: 'What the finished PDF looks like' },
      { type: 'p', text: 'The result is a plain, tidy document: A4 pages, a readable sans-serif face, generous margins, and your text wrapped into lines that fit the page. The title, if you gave one, sits in bold at the top of the first page. There are no headers, no footers, no page numbers and no styles to pick: the tool makes one kind of document, and it makes it well. That plainness is the point. A letter, a set of minutes or a page of notes does not need a template, and a file with nothing extra in it opens the same everywhere, prints cleanly, and stays small.' },
      { type: 'h3', text: 'A4 pages, sans-serif, generous margins' },
      { type: 'table', head: ['Part', 'What you get'], rows: [
        ['Page size', 'A4'],
        ['Text', 'Sans-serif, wrapped, flowing onto new pages'],
        ['Paragraphs', 'Blank lines in your text become paragraph breaks'],
        ['Title', 'Optional bold heading on page one, stored as the PDF title'],
      ] },
      { type: 'h2', text: 'How do I turn a .txt file into a PDF?' },
      { type: 'h3', text: 'Copy, paste, download' },
      { type: 'p', text: 'Open the file in any text editor, select all the text, copy it, and paste it into the tool. There is no file upload in the tool: it takes text you type or paste, not a file you drop in. That is a deliberate limit, and for most jobs it costs nothing, because the text is already on your clipboard in two keystrokes. If the text lives in a Word document instead, do not paste it here: the formatting Word already holds is worth keeping, so convert the file directly with [how to convert a Word document to PDF online](/blog/how-to-convert-a-word-document-to-pdf-online) instead.' },
      { type: 'h2', text: 'Text to PDF vs Word to PDF: pick the right tool' },
      { type: 'p', text: 'The two tools solve different starting points. Text to PDF starts from raw words: notes, a draft, a log, a chat transcript. Word to PDF starts from a finished document that already has its formatting: headings, bold text, tables, images. Pasting a Word document into the text box throws that formatting away, and converting plain text through Word adds a round trip for nothing. If your words are already in a .docx file, convert that file. If they are only words, with no formatting to lose, type or paste them here. Going the other way, convert PDF to Word when the starting point is an existing document you need to keep editing.' },
      { type: 'h3', text: 'Raw words or a formatted document?' },
      { type: 'table', head: ['Starting point', 'Use'], rows: [
        ['Plain text, notes, a draft', 'Text to PDF'],
        ['A .docx file with formatting', 'Word to PDF'],
      ] },
      { type: 'h2', text: 'What converting text to PDF cannot do' },
      { type: 'list', items: [
        'It cannot style your text. There is no choice of font or size, no bold or italic, and no headings except the document title. Markdown characters stay literal: a # stays a #.',
        'It cannot take a file. The tool reads text you type or paste. A .txt file needs its text copied in, and a .docx file should be converted directly instead.',
        'It cannot add images, tables or page numbers. If the document needs any of those, build it in a word processor and convert the finished file.',
        'It cannot turn a PDF back into text. That is the opposite direction: read [how to extract text from a PDF](/blog/how-to-extract-text-from-a-pdf).',
        'It cannot keep every character selectable. Text in scripts outside the basic Latin set is drawn as image pages instead, so the words look right but cannot be selected or searched.',
      ] },
    ],
    faqs: [
      { q: 'Is converting text to PDF free?', a: 'Yes. The conversion runs in your browser, it is free, and it needs no account. There is no watermark and no limit on how much text you convert.' },
      { q: 'Can I convert a .txt file to PDF?', a: 'Yes, by copying the text out of the file and pasting it into the tool. There is no file upload: open the .txt file, select all, copy, paste, and download the PDF.' },
      { q: 'Will the text be selectable in the PDF?', a: 'Yes, for plain text in the basic Latin set: the PDF holds real text you can select, copy and search. Text in other scripts is drawn as image pages, so it looks right but cannot be selected.' },
      { q: 'Can I choose the font or the page size?', a: 'No. The tool makes one kind of document: A4 pages in a plain sans-serif face, with an optional title. If you need fonts, sizes or images, build the document in a word processor and convert it.' },
      { q: 'What is the longest text I can convert?', a: 'There is no set limit in the tool: long text flows onto new pages on its own. For a very long document, split it into sections first, so one huge download does not hide a mistake in the middle.' },
    ],
    related: ['how-to-convert-a-word-document-to-pdf-online', 'how-to-extract-text-from-a-pdf', 'how-to-convert-a-pdf-into-editable-text'],
  },
];
